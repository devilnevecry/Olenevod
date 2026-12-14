import { PrismaClient } from "@prisma/client";
import {
  CATEGORIES, DELIVERY_ZONES, FAQ_ITEMS, LEGAL_PAGES, PICKUP_POINTS, PRODUCTS,
  PROMO_CODES, REVIEWS, DEFAULT_SETTINGS
} from "@venison/core";
import argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  for (const c of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, name: c.name, description: c.description } });
  }
  for (const p of PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug, name: p.name, shortDescription: p.shortDescription, description: p.description,
        composition: p.composition, origin: p.origin, shelfLifeDays: p.shelfLifeDays, storageTemp: p.storageTemp,
        kcalPer100g: p.kcalPer100g, proteinPer100g: p.proteinPer100g, fatPer100g: p.fatPer100g, carbsPer100g: p.carbsPer100g,
        popular: Boolean(p.popular), categorySlug: p.categorySlug,
        variants: {
          create: p.variants.map((v) => ({
            label: v.label, weightGrams: v.weightGrams, priceRub: v.priceRub, oldPriceRub: v.oldPriceRub ?? null,
            sku: v.sku, onHand: v.onHand, reserved: 0, batch: v.batch ?? null,
            expiresAt: v.expiresAt ? new Date(v.expiresAt) : null
          }))
        }
      }
    });
  }
  for (const promo of PROMO_CODES) {
    await prisma.promoCode.upsert({
      where: { code: promo.code }, update: {},
      create: { code: promo.code, type: promo.type, value: promo.value, minOrderRub: promo.minOrderRub ?? null, active: promo.active, expiresAt: promo.expiresAt ? new Date(promo.expiresAt) : null }
    });
  }
  for (const z of DELIVERY_ZONES) {
    await prisma.deliveryZone.upsert({
      where: { slug: z.id }, update: {},
      create: { slug: z.id, name: z.name, cityExample: z.cityExample, priceRub: z.priceRub, freeFromRub: z.freeFromRub, etaMinDays: z.etaMinDays, etaMaxDays: z.etaMaxDays, coldChain: z.coldChain }
    });
  }
  for (const r of REVIEWS) {
    if ((await prisma.review.count({ where: { author: r.author } })) === 0) {
      await prisma.review.create({ data: { author: r.author, text: r.text, rating: r.rating, productSlug: r.productSlug ?? null } });
    }
  }
  for (let i = 0; i < FAQ_ITEMS.length; i++) {
    if ((await prisma.faqItem.count({ where: { question: FAQ_ITEMS[i].question } })) === 0) {
      await prisma.faqItem.create({ data: { question: FAQ_ITEMS[i].question, answer: FAQ_ITEMS[i].answer, sort: i } });
    }
  }
  for (const point of PICKUP_POINTS) {
    const existing = await prisma.pickupPoint.findFirst({ where: { city: point.city, name: point.name } });
    if (!existing) {
      await prisma.pickupPoint.create({
        data: { city: point.city, name: point.name, address: point.address, note: point.note ?? null, active: point.active, sort: point.sort }
      });
    }
  }
  for (const [slug, page] of Object.entries(LEGAL_PAGES)) {
    await prisma.page.upsert({ where: { slug }, update: {}, create: { slug, title: page.title, body: page.body } });
  }
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value: String(value) } });
  }
  const ownerEmail = process.env.ADMIN_EMAIL ?? "owner@olenevod.local";
  const ownerPassword = process.env.ADMIN_PASSWORD ?? "change-me-please-123";
  await prisma.staffUser.upsert({
    where: { email: ownerEmail }, update: {},
    create: { email: ownerEmail, passwordHash: await argon2.hash(ownerPassword), name: "Владелец", role: "OWNER" }
  });
  const managerEmail = "manager@olenevod.local";
  await prisma.staffUser.upsert({
    where: { email: managerEmail }, update: {},
    create: { email: managerEmail, passwordHash: await argon2.hash("manager-change-me-123"), name: "Менеджер", role: "MANAGER" }
  });
  console.log(`Seed complete: ${PRODUCTS.length} products, owner ${ownerEmail}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
