import { z } from "zod";

const session = z.object({ username: z.string(), email: z.email() });
const result = z.object({ ok: z.literal(true) });
const challenge = z.object({ challenge: z.uuid() });
export type AdminSession = z.infer<typeof session>;
export const adminSessionKey = ["admin-session"] as const;
export const sessionExpired = "evopanel:session-expired";

export class AuthError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

const sessionRequest = async (signal: AbortSignal) => {
  const response = await fetch("/api/admin/session", { signal });
  if (response.status === 401) return null;
  if (!response.ok) throw new AuthError("unavailable");
  return session.parse(await response.json());
};

const post = async <T>(
  action: string,
  input: object,
  contract: z.ZodType<T>,
) => {
  const response = await fetch(`/api/admin/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ error: z.string() }).safeParse(data);
    throw new AuthError(error.success ? error.data.error : "unavailable");
  }
  return contract.parse(data);
};

export const auth = {
  session: sessionRequest,
  login: (username: string, password: string) =>
    post("login", { username, password }, challenge),
  verify: (id: string, code: string) =>
    post("verify", { challenge: id, code }, result),
  logout: () => post("logout", {}, result),
  changePassword: (currentPassword: string, newPassword: string) =>
    post("password", { currentPassword, newPassword }, result),
};
