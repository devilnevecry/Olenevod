import { NextResponse } from "next/server";
import { suggestCities, suggestStreets, findCity } from "@venison/core";

/** GET /api/cities?q=мос — bundled directory (150+ cities). DaData upgrades checkout separately. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const streetFor = url.searchParams.get("streetFor");
  if (streetFor) {
    return NextResponse.json({ streets: suggestStreets(streetFor, q) });
  }
  const city = findCity(q);
  return NextResponse.json({ cities: suggestCities(q, 12), exact: city ?? null });
}
