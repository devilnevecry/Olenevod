import { NextResponse } from "next/server";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { requireAdmin, unauthorized } from "../guard";

/** Upload product media: validates image, converts to WebP (max 1600px), stores in public/uploads. */
export async function POST(req: Request) {
  const session = await requireAdmin(req);
  if (!session) return unauthorized();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Файл не выбран" }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Нужен файл изображения" }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Файл больше 10 МБ" }, { status: 400 });
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const output = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.webp`;
    await writeFile(path.join(dir, name), output);
    return NextResponse.json({ ok: true, url: `/uploads/${name}` });
  } catch {
    return NextResponse.json({ error: "Не удалось обработать изображение" }, { status: 400 });
  }
}
