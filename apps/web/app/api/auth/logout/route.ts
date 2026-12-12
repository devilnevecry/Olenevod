import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { destroySession, CSRF_COOKIE, SESSION_COOKIE } from "@/lib/session";

export async function POST() {
  await destroySession();
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
  return NextResponse.json({ ok: true });
}
