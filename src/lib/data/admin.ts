import { z } from "zod";
import { sessionExpired } from "./auth";

export const resources = ["users", "sessions", "saves"] as const;
export type Resource = (typeof resources)[number];
const app = z.object({
  id: z.string(),
  label: z.string(),
  resources: z.array(z.enum(resources)),
  connected: z.boolean(),
});
export type HubApp = z.infer<typeof app>;
const row = z.object({
  id: z.string(),
  owner: z.string().nullable(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  kind: z.string().optional(),
  status: z.string().nullable(),
  date: z.string(),
  expires: z.string().nullable(),
  revision: z.number().nullable(),
});
export type AdminRow = z.infer<typeof row>;
const page = z.object({ items: z.array(row), total: z.number() });

const read = async <T>(
  path: string,
  contract: z.ZodType<T>,
  signal: AbortSignal,
) => {
  const response = await fetch(path, { signal });
  if (response.status === 401) window.dispatchEvent(new Event(sessionExpired));
  if (!response.ok) throw new Error("evopanel request failed");
  return contract.parse(await response.json());
};

export const admin = {
  apps: (signal: AbortSignal) => read("/api/apps", z.array(app), signal),
  saveApp: async (
    data: Pick<HubApp, "id" | "label" | "resources">,
    creating: boolean,
  ) => {
    const { id, label, resources } = data;
    const response = await fetch(
      creating ? "/api/apps" : `/api/apps/${encodeURIComponent(id)}`,
      {
        method: creating ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creating ? data : { label, resources }),
      },
    );
    if (response.status === 401)
      window.dispatchEvent(new Event(sessionExpired));
    if (response.status === 409)
      throw new Error("Bu uygulama kimliği zaten kullanılıyor.");
    if (!response.ok) throw new Error("Uygulama kaydedilemedi.");
  },
  list: (
    appId: string,
    resource: Resource,
    options: Record<string, string>,
    signal: AbortSignal,
  ) =>
    read(
      `/api/apps/${encodeURIComponent(appId)}/${resource}?${new URLSearchParams(options)}`,
      page,
      signal,
    ),
  save: (appId: string, record: string, signal: AbortSignal) =>
    read(
      `/api/apps/${encodeURIComponent(appId)}/saves/${encodeURIComponent(record)}`,
      z.object({ payload: z.unknown() }),
      signal,
    ),
};
