import { NextResponse } from "next/server";
import { z } from "zod";
import { deliveryProviderByName } from "@venison/core";
import { DELIVERY_ZONES } from "@/lib/store";

const schema = z.object({
  zoneId: z.string().min(1),
  subtotalRub: z.number().int().min(0),
  weightGrams: z.number().int().min(0).default(1000),
  provider: z.enum(["zones", "pickup", "cdek"]).default("zones"),
  toCity: z.string().default("")
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  const zone = DELIVERY_ZONES.find((z) => z.id === parsed.data.zoneId);
  const provider = deliveryProviderByName(parsed.data.provider, process.env as Record<string, string | undefined>);
  const quote = await provider.quote({
    zone,
    toCity: parsed.data.toCity,
    weightGrams: parsed.data.weightGrams,
    subtotalRub: parsed.data.subtotalRub
  });
  return NextResponse.json({ ...quote, zoneId: parsed.data.zoneId });
}
