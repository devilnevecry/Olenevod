import { NextResponse } from "next/server";

/** Public healthcheck: intentionally minimal (no counters). */
export async function GET() {
  return NextResponse.json({ ok: true, service: "web" });
}
