import { PrismaClient } from "@prisma/client";

/**
 * Production Postgres repository.
 *
 * Atomic reservation contract (mirrored by the in-memory demo store):
 * inside one transaction, for every line run a conditional update
 *
 *   UPDATE "Variant" SET reserved = reserved + $qty
 *   WHERE id = $id AND "onHand" - reserved >= $qty
 *
 * implemented below with Prisma `updateMany` (count === 1 means success).
 * If any line fails, the transaction rolls back — no partial reservations,
 * no negative stock. Commit/release mirror the in-memory store methods.
 */
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalThis.__prisma = prisma;

export interface ReserveLine { variantId: string; qty: number; sku: string; }

/**
 * Reserve stock atomically for all lines. Throws when any line lacks stock.
 * `variantId` here is the DB cuid; callers map SKU -> id before calling.
 */
export async function reserveStockAtomic(lines: ReserveLine[]): Promise<void> {
  await prisma.$transaction(async (tx) => {
    for (const line of lines) {
      // Single conditional UPDATE: the database itself guarantees
      // onHand - reserved >= qty at the moment of the write.
      const updated = await tx.$executeRaw`
        UPDATE "Variant"
        SET reserved = reserved + ${line.qty}
        WHERE id = ${line.variantId} AND "onHand" - reserved >= ${line.qty}`;
      if (updated !== 1) throw new Error(`Недостаточно товара: ${line.sku}`);
      await tx.stockMovement.create({
        data: { variantId: line.variantId, type: "RESERVE", qty: line.qty }
      });
    }
  });
}

export async function healthCheck(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
