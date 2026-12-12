import { NextResponse } from "next/server";
import { checkCsrf, getSession } from "@/lib/session";

export async function requireAdmin(req: Request, roles: Array<"OWNER" | "MANAGER"> = ["OWNER", "MANAGER"]) {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  if (req.method !== "GET") {
    const ok = await checkCsrf(req);
    if (!ok) return null;
  }
  return session;
}

export function unauthorized() {
  return NextResponse.json({ error: "Требуется вход администратора (или не совпал CSRF-токен)" }, { status: 401 });
}
