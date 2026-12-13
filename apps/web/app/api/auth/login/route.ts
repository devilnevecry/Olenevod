import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { verifyAnyPassword } from "@/lib/passwords";
import { getState, rateAllow } from "@/lib/store";
import { createSession, CSRF_COOKIE, SESSION_COOKIE } from "@/lib/session";
import { getClientIp } from "@/lib/client-ip";

const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Укажите email и пароль" }, { status: 400 });
  const state = getState();
  const emailKey = parsed.data.email.toLowerCase();
  const key = `${getClientIp(req)}:${emailKey}`;
  if (!rateAllow(state.loginAttempts, key, 5, 60000)) {
    return NextResponse.json({ error: "Слишком много попыток входа. Подождите минуту." }, { status: 429 });
  }
  const admin = state.admins.find((a) => a.email.toLowerCase() === emailKey);
  if (!admin || !(await verifyAnyPassword(parsed.data.password, admin.passwordHash))) {
    return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
  }
  state.loginAttempts.delete(key);
  const { session, csrf } = createSession(admin.email, admin.role);
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE, session.token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8, secure });
  jar.set(CSRF_COOKIE, csrf, { httpOnly: false, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8, secure });
  return NextResponse.json({ ok: true, email: admin.email, role: admin.role, name: admin.name });
}
