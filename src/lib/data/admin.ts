import { z } from "zod";
import { sessionExpired } from "./auth";

export const resources = ["users", "sessions", "saves"] as const;
export type Resource = (typeof resources)[number];
const game = z.object({ id: z.string(), label: z.string() });
export type Game = z.infer<typeof game>;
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
  games: (signal: AbortSignal) => read("/api/games", z.array(game), signal),
  list: (
    game: string,
    resource: Resource,
    options: Record<string, string>,
    signal: AbortSignal,
  ) =>
    read(
      `/api/games/${encodeURIComponent(game)}/${resource}?${new URLSearchParams(options)}`,
      page,
      signal,
    ),
  save: (game: string, record: string, signal: AbortSignal) =>
    read(
      `/api/games/${encodeURIComponent(game)}/saves/${encodeURIComponent(record)}`,
      z.object({ payload: z.unknown() }),
      signal,
    ),
};
