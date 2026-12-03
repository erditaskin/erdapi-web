import { env } from "node:process";
import postgres from "postgres";
import type { Connect, Plugin } from "vite";
import { z } from "zod";
import { createAdminAuth, readBody } from "./auth";

const appIdSchema = z
  .string()
  .max(63)
  .regex(/^[a-z0-9][a-z0-9-]*$/);
const appSettings = z.strictObject({
  label: z.string().trim().min(1).max(100),
  resources: z
    .array(z.enum(["users", "sessions", "saves"]))
    .max(3)
    .refine((items) => new Set(items).size === items.length),
});
const newApp = appSettings.extend({ id: appIdSchema });

const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  size: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().max(200).default(""),
  sort: z
    .enum(["id", "owner", "name", "status", "date", "expires", "revision"])
    .default("date"),
  direction: z.enum(["asc", "desc"]).default("desc"),
  filters: z.string().max(2800).default("[]"),
});
const uuid = z.uuid();
const filtersSchema = z
  .array(
    z.object({
      field: z.enum(["name", "email", "owner", "id", "status", "kind"]),
      operator: z.enum(["contains", "eq"]),
      value: z.string().min(1).max(200),
    }),
  )
  .max(6);

const adminMiddleware = async (): Promise<Connect.NextHandleFunction> => {
  const dbPassword = env.EVOPANEL_DB_PASSWORD;
  if (!dbPassword) throw new Error("Missing evopanel reader credentials");
  const publicOrigin = env.EVOPANEL_PUBLIC_ORIGIN
    ? new URL(env.EVOPANEL_PUBLIC_ORIGIN)
    : null;
  if (
    publicOrigin &&
    (publicOrigin.protocol !== "https:" ||
      publicOrigin.origin !== env.EVOPANEL_PUBLIC_ORIGIN)
  ) {
    throw new Error("evopanel public origin must be an HTTPS origin");
  }
  const auth = createAdminAuth(publicOrigin);
  await auth.initialize();
  const pools = new Map<string, ReturnType<typeof postgres>>();
  const poolFor = (database: string) => {
    const existing = pools.get(database);
    if (existing) return existing;
    const sql = postgres({
      host: "postgres",
      database,
      username: "evopanel_reader",
      password: dbPassword,
      max: 2,
      connect_timeout: 5,
      connection: {
        statement_timeout: 5000,
        default_transaction_read_only: true,
      },
    });
    pools.set(database, sql);
    return sql;
  };

  return async (req, res, next) => {
    const send = (code: number, data: unknown) => {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(data));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    const allowedHost = publicOrigin
      ? req.headers.host === publicOrigin.host
      : /^(127\.0\.0\.1|localhost):3212$/.test(req.headers.host ?? "");
    if (!allowedHost) return send(403, { error: "forbidden" });
    const url = new URL(req.url ?? "/", "http://localhost");
    if (!url.pathname.startsWith("/api/")) return next();
    try {
      if (url.pathname.startsWith("/api/admin/"))
        return await auth.handle(url.pathname, req, res, send);
      if (!(await auth.authenticate(req)))
        return send(401, { error: "unauthorized" });
    } catch {
      return send(503, { error: "unavailable" });
    }
    const [, , collection, appId, resource, record, ...rest] =
      url.pathname.split("/");
    if (collection !== "apps" && collection !== "games")
      return send(404, { error: "not_found" });

    try {
      if (req.method !== "GET") {
        const creating = req.method === "POST" && appId === undefined;
        const updating =
          req.method === "PATCH" &&
          resource === undefined &&
          appIdSchema.safeParse(appId).success;
        if (collection !== "apps" || (!creating && !updating))
          return send(405, { error: "method_not_allowed" });
        if (
          req.headers.origin !==
            (publicOrigin?.origin ?? `http://${req.headers.host}`) ||
          req.headers["content-type"]?.split(";")[0] !== "application/json"
        )
          return send(403, { error: "forbidden" });
        const input = await readBody(req);
        if (creating) {
          const parsed = newApp.safeParse(input);
          if (!parsed.success) return send(400, { error: "invalid_app" });
          const { id, label, resources } = parsed.data;
          return (await auth.createApp(id, label, resources))
            ? send(201, { ok: true })
            : send(409, { error: "app_exists" });
        }
        const parsed = appSettings.safeParse(input);
        if (!parsed.success || !appId)
          return send(400, { error: "invalid_app" });
        const { label, resources } = parsed.data;
        return (await auth.updateApp(appId, label, resources))
          ? send(200, { ok: true })
          : send(404, { error: "not_found" });
      }

      const apps = await auth.listApps();
      if (appId === undefined)
        return send(
          200,
          apps.map(({ id, label, resources, database_name }) => ({
            id,
            label,
            resources,
            connected: database_name !== null,
          })),
        );
      const app = apps.find(({ id }) => id === appId);
      if (!app || !resource || rest.length || !app.resources.includes(resource))
        return send(404, { error: "not_found" });
      if (!app.database_name) return send(409, { error: "app_data_unlinked" });
      const sql = poolFor(app.database_name);
      if (record !== undefined) {
        if (resource !== "saves" || !uuid.safeParse(record).success)
          return send(404, { error: "not_found" });
        const [save] =
          await sql`select payload from game_saves where user_id=${record}`;
        return save ? send(200, save) : send(404, { error: "not_found" });
      }
      const parsed = querySchema.safeParse(
        Object.fromEntries(url.searchParams),
      );
      if (!parsed.success) return send(400, { error: "invalid_query" });
      const { page, size, search, sort, direction } = parsed.data;
      let filterData: unknown;
      try {
        filterData = JSON.parse(parsed.data.filters);
      } catch {
        return send(400, { error: "invalid_query" });
      }
      const filters = filtersSchema.safeParse(filterData);
      const fields =
        resource === "users"
          ? ["name", "email", "id", "status", "kind"]
          : resource === "sessions"
            ? ["owner", "id", "status"]
            : ["owner"];
      if (
        !filters.success ||
        filters.data.some(({ field }) => !fields.includes(field))
      )
        return send(400, { error: "invalid_query" });
      const dataset =
        resource === "users"
          ? sql`select id, full_name as name, coalesce(provider_email, email) as email,
            kind, case when deleted then 'deleted' else status end as status, created_at as date,
            null::uuid as owner, null::timestamptz as expires, null::bigint as revision from users`
          : resource === "sessions"
            ? sql`select id, user_id as owner, last_seen_at as date, expires_at as expires,
              case when revoked_at is not null then 'revoked' when expires_at <= now() then 'expired'
                when exists (select from users where users.id=sessions.user_id and users.status='active' and not users.deleted) then 'valid'
                else 'inactive' end as status,
              null::text as name, null::text as email, null::bigint as revision from sessions`
            : sql`select user_id as id, user_id as owner, revision, updated_at as date,
              null::text as status, null::text as name, null::text as email, null::timestamptz as expires from game_saves`;
      let clauses = sql`strpos(lower(concat_ws(' ', id, owner, name, email, status)), lower(${search})) > 0`;
      for (const { field, operator, value } of filters.data) {
        const column = sql`lower(${sql(field)}::text)`;
        const condition =
          operator === "eq"
            ? sql`${column} = lower(${value})`
            : sql`strpos(${column}, lower(${value})) > 0`;
        clauses = sql`${clauses} and ${condition}`;
      }
      const matched = sql`select * from (${dataset}) as rows where ${clauses}`;
      const order = direction === "asc" ? sql`asc` : sql`desc`;
      const [result] = await sql`with matched as (${matched}), page as (
        select * from matched order by ${sql(sort)} ${order} nulls last, id
        limit ${size} offset ${(page - 1) * size}
      )
      select (select count(*)::int from matched) as total,
        coalesce(jsonb_agg(to_jsonb(page) order by ${sql(sort)} ${order} nulls last, id), '[]'::jsonb) as items
      from page`;
      return send(200, result);
    } catch {
      return send(503, { error: "unavailable" });
    }
  };
};

export const adminGateway = (): Plugin => ({
  name: "evopanel-local-admin",
  async configureServer(server) {
    server.middlewares.use(await adminMiddleware());
  },
  async configurePreviewServer(server) {
    server.middlewares.use(await adminMiddleware());
  },
});
