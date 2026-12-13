import { NextResponse } from "next/server";
import { getSettings, getStore } from "@/lib/store";

function esc(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;");
}

/** Printable preliminary invoice (счёт) for a HoReCa lead, by secret token. */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const lead = getStore().getHorecaLeadByToken(token);
  if (!lead) return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });
  const s = getSettings();
  const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Счёт ${esc(lead.number)}</title>
<style>body{font-family:Inter,system-ui,sans-serif;margin:40px;color:#1D1D1F}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:8px 12px;text-align:left}</style></head>
<body>
<h1>Счёт на предварительный заказ № ${esc(lead.number)}</h1>
<p>Продавец: ${esc(s.legalName)}<br>ИНН ${esc(s.inn)} · ОГРН ${esc(s.ogrn)} · КПП ${esc(s.kpp)}<br>${esc(s.address)}<br>${esc(s.phone)} · ${esc(s.email)}</p>
<p>Покупатель: ${esc(lead.companyName)}<br>ИНН ${esc(lead.inn)}<br>Город: ${esc(lead.city)} · Контакт: ${esc(lead.contactName)} · ${esc(lead.phone)}</p>
<table>
<tr><th>Наименование</th><th>Объём</th><th>Условие</th></tr>
<tr><td>Оленина оптом (${esc(lead.cuts ?? "ассортимент уточняется")})</td><td>${lead.estimatedWeightKg} кг</td><td>Скидка от розницы: ${lead.discountPercent}%</td></tr>
</table>
<p>Договор поставки, ветеринарные документы (ФГИС «Меркурий», ВСД) и закрывающие документы (УПД / ТОРГ-12) направляются после подтверждения ассортимента и точной суммы менеджером.</p>
<p style="color:#6E6E73">Документ сформирован автоматически ${esc(lead.createdAt)}. Это предварительный расчёт по заявке: точная сумма счёта зависит от выбранных отрубов.</p>
</body></html>`;
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="invoice-${lead.number}.html"`
    }
  });
}
