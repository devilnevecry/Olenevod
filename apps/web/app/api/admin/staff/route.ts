import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPasswordArgon2 } from "@/lib/passwords";
import { getState, addAudit, saveServerState } from "@/lib/store";
import { requireAdmin, unauthorized } from "../guard";

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  role: z.enum(["OWNER", "MANAGER"]),
  password: z.string().min(8).max(200)
});

export async function POST(req: Request) {
  const session = await requireAdmin(req, ["OWNER"]);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Проверьте email, имя, роль и пароль (от 8 символов)" }, { status: 400 });
  const state = getState();
  if (state.admins.some((a) => a.email.toLowerCase() === parsed.data.email.toLowerCase())) {
    return NextResponse.json({ error: "Пользователь с таким email уже есть" }, { status: 409 });
  }
  state.admins.push({
    email: parsed.data.email, name: parsed.data.name, role: parsed.data.role,
    passwordHash: await hashPasswordArgon2(parsed.data.password)
  });
  saveServerState();
  addAudit(session.email, "Сотрудник создан", parsed.data.email);
  return NextResponse.json({ ok: true }, { status: 201 });
}
