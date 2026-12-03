import { Buffer } from "node:buffer";
import {
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { env } from "node:process";
import { jwtVerify, SignJWT } from "jose";
import postgres from "postgres";
import { z } from "zod";
import { createLoginEmail } from "./login-email";

const derive = (value: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(value, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
const expiresIn = 8 * 60 * 60;
const cookieName = "evopanel_session";
const issuer = "evopanel";
const audience = "evopanel-admin";
const uuid = z.uuid();
const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{1,64}$/);
const password = z.string().min(1).max(128);
const loginInput = z.object({ username: usernameSchema, password }).strict();
const codeInput = z
  .object({ challenge: z.uuid(), code: z.string().regex(/^\d{4}$/) })
  .strict();
const changeInput = z
  .object({ currentPassword: password, newPassword: password.min(6) })
  .strict();
const settings = z.object({
  EVOPANEL_USERNAME: usernameSchema.default("admin"),
  EVOPANEL_PASSWORD: password,
  EVOPANEL_EMAIL: z.email(),
  EVOPANEL_AUTH_DB_PASSWORD: z.string().min(32),
  EVOPANEL_SIGNING_SECRET: z.string().regex(/^[a-f0-9]{64}$/),
});

const hashPassword = async (value: string) => {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(value, salt);
  return `${salt}:${key.toString("hex")}`;
};
const matchesPassword = async (value: string, stored?: string) => {
  const [salt, hash] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(
    ":",
  );
  const key = await derive(value, salt);
  return timingSafeEqual(key, Buffer.from(hash, "hex")) && stored !== undefined;
};

export const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 4096) return null;
    chunks.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
};

type Send = (code: number, body: unknown) => void;

export const createAdminAuth = (publicOrigin: URL | null) => {
  const config = settings.parse(env);
  if (publicOrigin && config.EVOPANEL_PASSWORD.length < 12)
    throw new Error(
      "evopanel public seed password must be at least 12 characters",
    );
  const rootKey = Buffer.from(config.EVOPANEL_SIGNING_SECRET, "hex");
  const jwtKey = createHmac("sha256", rootKey).update("admin-jwt").digest();
  const codeKey = createHmac("sha256", rootKey)
    .update("admin-login-code")
    .digest();
  const sql = postgres({
    host: "postgres",
    database: "evopanel_local",
    username: "evopanel_auth",
    password: config.EVOPANEL_AUTH_DB_PASSWORD,
    max: 3,
    connect_timeout: 5,
    connection: { statement_timeout: 5000 },
  });
  const sendLoginEmail = createLoginEmail(Boolean(publicOrigin));
  const codeHash = (challenge: string, code: string) =>
    createHmac("sha256", codeKey).update(`${challenge}:${code}`).digest("hex");

  let seed: Promise<void> | undefined;
  const ensureSeed = () =>
    (seed ??= sql
      .begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(74213104)`;
        const [exists] = await tx`select 1 from admin_users limit 1`;
        if (!exists) {
          const digest = await hashPassword(config.EVOPANEL_PASSWORD);
          await tx`insert into admin_users(username,email,password_hash)
        values (${config.EVOPANEL_USERNAME},${config.EVOPANEL_EMAIL},${digest})`;
        }
      })
      .catch((error: unknown) => {
        seed = undefined;
        throw error;
      }));

  const writeCookie = (res: ServerResponse, value: string, age: number) =>
    res.setHeader(
      "Set-Cookie",
      `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${publicOrigin ? "; Secure" : ""}`,
    );

  const authenticate = async (req: IncomingMessage) => {
    const value = req.headers.cookie
      ?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${cookieName}=`))
      ?.slice(cookieName.length + 1);
    if (!value) return null;
    let subject: string | undefined;
    let sessionID: string | undefined;
    try {
      const result = await jwtVerify(value, jwtKey, {
        algorithms: ["HS256"],
        issuer,
        audience,
      });
      subject = result.payload.sub;
      sessionID = result.payload.jti;
    } catch {
      return null;
    }
    if (
      !subject ||
      !sessionID ||
      !uuid.safeParse(subject).success ||
      !uuid.safeParse(sessionID).success
    )
      return null;
    const [session] =
      await sql`select u.id, u.username, u.email, u.password_hash, s.id as session_id
      from admin_sessions s join admin_users u on u.id=s.admin_user_id
      where s.id=${sessionID} and u.id=${subject} and s.expires_at>now()`;
    return session ?? null;
  };

  let windowEnd = 0;
  const attempts = new Map<string, number>();
  const rateLimited = (req: IncomingMessage) => {
    const now = Date.now();
    if (now >= windowEnd) {
      windowEnd = now + 60_000;
      attempts.clear();
    }
    const forwarded = req.headers["x-real-ip"];
    const ip =
      (publicOrigin && typeof forwarded === "string"
        ? forwarded
        : req.socket.remoteAddress) ?? "local";
    const current = attempts.get(ip) ?? 0;
    if (current >= 20 || (attempts.size >= 1024 && current === 0)) return true;
    attempts.set(ip, current + 1);
    return false;
  };

  const start = async (body: unknown, send: Send) => {
    if (!sendLoginEmail) return send(503, { error: "login_disabled" });
    const input = loginInput.safeParse(body);
    if (!input.success) return send(400, { error: "invalid_input" });
    await ensureSeed();
    const [user] =
      await sql`select id, email, password_hash from admin_users where username=${input.data.username}`;
    if (
      !(await matchesPassword(input.data.password, user?.password_hash)) ||
      !user
    )
      return send(401, { error: "invalid_credentials" });
    const challenge = randomUUID();
    const code = String(randomInt(10_000)).padStart(4, "0");
    const issued = await sql.begin(async (tx) => {
      const [locked] = await tx`update admin_users set last_code_at=now()
        where id=${user.id} and password_hash=${user.password_hash}
          and (last_code_at is null or last_code_at <= now()-interval '45 seconds')
        returning id`;
      if (!locked) return false;
      await tx`insert into admin_login_challenges(id,admin_user_id,code_hash,expires_at,attempts_left)
        values (${challenge},${user.id},${codeHash(challenge, code)},now()+interval '5 minutes',5)
        on conflict (admin_user_id) do update set id=excluded.id,code_hash=excluded.code_hash,
          expires_at=excluded.expires_at,attempts_left=excluded.attempts_left`;
      return true;
    });
    if (!issued) return send(429, { error: "rate_limited" });
    try {
      await sendLoginEmail(
        user.email,
        "evopanel giriş kodunuz",
        `Giriş kodunuz: ${code}\nKod 5 dakika geçerlidir.`,
      );
    } catch {
      await sql.begin(async (tx) => {
        await tx`select id from admin_users where id=${user.id} for update`;
        const [removed] =
          await tx`delete from admin_login_challenges where id=${challenge} returning id`;
        if (removed)
          await tx`update admin_users set last_code_at=null where id=${user.id}`;
      });
      return send(503, { error: "email_unavailable" });
    }
    return send(200, { challenge });
  };

  const verify = async (body: unknown, res: ServerResponse, send: Send) => {
    const input = codeInput.safeParse(body);
    if (!input.success) return send(400, { error: "invalid_input" });
    const { challenge, code } = input.data;
    const sessionID = randomUUID();
    const result = await sql.begin(async (tx) => {
      const [linked] =
        await tx`select admin_user_id from admin_login_challenges where id=${challenge}`;
      if (!linked) return null;
      await tx`select id from admin_users where id=${linked.admin_user_id} for update`;
      const [pending] = await tx<
        { code_hash: string; admin_user_id: string }[]
      >`select code_hash, admin_user_id from admin_login_challenges
        where id=${challenge} and expires_at>now() and attempts_left>0 for update`;
      if (!pending) return null;
      if (
        !timingSafeEqual(
          Buffer.from(pending.code_hash, "hex"),
          Buffer.from(codeHash(challenge, code), "hex"),
        )
      ) {
        await tx`update admin_login_challenges set attempts_left=attempts_left-1 where id=${challenge}`;
        return null;
      }
      await tx`delete from admin_login_challenges where id=${challenge}`;
      await tx`delete from admin_sessions where admin_user_id=${pending.admin_user_id} and expires_at<=now()`;
      await tx`insert into admin_sessions(id,admin_user_id,expires_at)
        values (${sessionID},${pending.admin_user_id},now()+${expiresIn}*interval '1 second')`;
      return pending.admin_user_id;
    });
    if (!result) return send(401, { error: "invalid_code" });
    const jwt = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer(issuer)
      .setAudience(audience)
      .setSubject(result)
      .setJti(sessionID)
      .setIssuedAt()
      .setExpirationTime(`${expiresIn}s`)
      .sign(jwtKey);
    writeCookie(res, jwt, expiresIn);
    return send(200, { ok: true });
  };

  const handle = async (
    path: string,
    req: IncomingMessage,
    res: ServerResponse,
    send: Send,
  ) => {
    if (path === "/api/admin/session" && req.method === "GET") {
      const session = await authenticate(req);
      return session
        ? send(200, { username: session.username, email: session.email })
        : send(401, { error: "unauthorized" });
    }
    if (
      ![
        "/api/admin/login",
        "/api/admin/verify",
        "/api/admin/logout",
        "/api/admin/password",
      ].includes(path)
    )
      return send(404, { error: "not_found" });
    if (req.method !== "POST")
      return send(405, { error: "method_not_allowed" });
    if (
      req.headers.origin !==
        (publicOrigin?.origin ?? `http://${req.headers.host}`) ||
      req.headers["content-type"]?.split(";")[0] !== "application/json"
    )
      return send(403, { error: "forbidden" });
    if (
      !sendLoginEmail &&
      (path === "/api/admin/login" || path === "/api/admin/verify")
    )
      return send(503, { error: "login_disabled" });
    if (rateLimited(req)) return send(429, { error: "rate_limited" });
    const body = await readBody(req);
    if (path === "/api/admin/login") return start(body, send);
    if (path === "/api/admin/verify") return verify(body, res, send);
    const session = await authenticate(req);
    if (!session) return send(401, { error: "unauthorized" });
    if (path === "/api/admin/logout") {
      await sql`delete from admin_sessions where id=${session.session_id}`;
      writeCookie(res, "", 0);
      return send(200, { ok: true });
    }
    const parsed = changeInput.safeParse(body);
    if (
      !parsed.success ||
      parsed.data.currentPassword === parsed.data.newPassword
    )
      return send(400, { error: "invalid_password" });
    if (
      !(await matchesPassword(
        parsed.data.currentPassword,
        session.password_hash,
      ))
    )
      return send(401, { error: "invalid_credentials" });
    const next = await hashPassword(parsed.data.newPassword);
    const changed = await sql.begin(async (tx) => {
      const [updated] = await tx`update admin_users set password_hash=${next},
          password_changed_at=now(),last_code_at=null
        where id=${session.id} and password_hash=${session.password_hash}
          and exists (select from admin_sessions where id=${session.session_id} and expires_at>now())
        returning id`;
      if (!updated) return false;
      await tx`delete from admin_sessions where admin_user_id=${session.id}`;
      await tx`delete from admin_login_challenges where admin_user_id=${session.id}`;
      return true;
    });
    if (!changed) return send(401, { error: "unauthorized" });
    writeCookie(res, "", 0);
    return send(200, { ok: true });
  };
  const listApps = () =>
    sql<
      {
        id: string;
        label: string;
        database_name: string | null;
        resources: string[];
      }[]
    >`
      select id, label, database_name, resources from apps order by label, id
    `;

  const createApp = async (id: string, label: string, resources: string[]) => {
    const [row] = await sql`
      insert into apps (id, label, resources) values (${id}, ${label}, ${resources})
      on conflict (id) do nothing returning id
    `;
    return Boolean(row);
  };
  const updateApp = async (id: string, label: string, resources: string[]) => {
    const [row] = await sql`
      update apps set label = ${label}, resources = ${resources} where id = ${id} returning id
    `;
    return Boolean(row);
  };
  return {
    authenticate,
    handle,
    initialize: ensureSeed,
    listApps,
    createApp,
    updateApp,
  };
};
