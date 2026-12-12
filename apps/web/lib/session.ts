import { cookies } from "next/headers";
import { getState, type Session } from "./store";
import { randomToken, safeEqual } from "@venison/core";

export const SESSION_COOKIE = "taiga_session";
export const CSRF_COOKIE = "taiga_csrf";

export function createSession(email: string, role: "OWNER" | "MANAGER"): { session: Session; csrf: string } {
  const token = randomToken(32);
  const csrf = randomToken(24);
  const session: Session = { token, email, role, createdAt: Date.now() };
  getState().sessions.set(token, session);
  // store csrf alongside in a synthetic map entry keyed by token+csrf
  getState().sessions.set(`csrf:${token}`, { token: csrf, email, role, createdAt: Date.now() });
  return { session, csrf };
}

export async function getSession(): Promise<Session | undefined> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return undefined;
  return getState().sessions.get(token);
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    getState().sessions.delete(token);
    getState().sessions.delete(`csrf:${token}`);
  }
}

export async function checkCsrf(req: Request): Promise<boolean> {
  const jar = await cookies();
  const cookieCsrf = jar.get(CSRF_COOKIE)?.value;
  const headerCsrf = req.headers.get("x-csrf-token");
  if (!cookieCsrf || !headerCsrf) return false;
  return safeEqual(cookieCsrf, headerCsrf);
}

export async function requireRole(...roles: Array<"OWNER" | "MANAGER">): Promise<Session> {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
