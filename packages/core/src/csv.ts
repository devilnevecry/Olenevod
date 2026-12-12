export function stockToCsv(rows: { sku: string; onHand: number; reserved: number; available: number }[]): string {
  const head = "sku,onHand,reserved,available";
  const body = rows.map((r) => [r.sku, r.onHand, r.reserved, r.available].join(","));
  return [head, ...body].join("\n");
}

export function parseStockCsv(text: string): { sku: string; onHand: number }[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const skuIdx = header.indexOf("sku");
  const onHandIdx = header.indexOf("onhand");
  if (skuIdx < 0 || onHandIdx < 0) throw new Error("CSV должен содержать заголовки sku,onHand");
  const out: { sku: string; onHand: number }[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",");
    const sku = (cells[skuIdx] ?? "").trim();
    const onHand = Number((cells[onHandIdx] ?? "").trim());
    if (!sku || Number.isNaN(onHand) || onHand < 0) throw new Error(`Некорректная строка CSV: ${lines[i]}`);
    out.push({ sku, onHand });
  }
  return out;
}
