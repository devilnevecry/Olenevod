import { categoryBannerPng, productPhotoPng } from "./productImage.js";
import { entitiesToHtml, type TgEntityLike } from "./postFormat.js";
import {
  CATEGORIES, DELIVERY_ZONES, ORDER_STATUS_LABELS, Store,
  calcColdChainShipping, deliveryPrice, formatPrice, normalizePhone, validatePromo, YooKassaPaymentProvider,
  type Order, type Product
} from "@venison/core";

export interface BotButton { text: string; callback_data?: string; url?: string; }
export interface BotContextLike {
  fromId: number;
  reply(text: string, buttons?: BotButton[][]): Promise<void>;
  edit?(text: string, buttons?: BotButton[][]): Promise<void>;
  answerCallback?(text?: string): Promise<void>;
  sendPhoto?(photo: Buffer, caption: string, buttons?: BotButton[][]): Promise<void>;
  requestContact?(prompt: string): Promise<void>;
  /** Entities of the current text/caption message (set by the adapter). */
  textEntities?: TgEntityLike[];
  /** Caption (or text) of the current photo message (set by the adapter). */
  messageText?: string;
  /** file_id of the largest photo in the current message (set by the adapter). */
  photoFileId?: string;
  /** Send an HTML-formatted message (parse_mode=HTML) to the current chat. */
  replyFormatted?(html: string, buttons?: BotButton[][]): Promise<void>;
  /** Send an already-uploaded Telegram photo (by file_id) with an HTML caption. */
  sendPhotoById?(fileId: string, captionHtml: string, buttons?: BotButton[][]): Promise<void>;
  /** Publish a post to the channel; resolves with the channel message_id. */
  publishPost?(post: { textHtml: string; photoFileId?: string; buttons?: BotButton[][] }): Promise<number>;
}

export interface PostDraft {
  step: "text" | "photo" | "buttons" | "preview";
  textHtml?: string;
  photoFileId?: string;
  buttons?: Array<{ text: string; url: string }>;
}

export interface BotSession {
  cart: Map<string, number>;
  qtyStep: number;
  currentSlug?: string;
  step: "idle" | "await_phone" | "await_address" | "await_name";
  pendingName?: string;
  pendingPhone?: string;
  pendingAddress?: string;
  pendingZoneId?: string;
  pendingCheckout?: { zoneId: string; payment: string };
  pdAgreed?: boolean;
}


/** Parse link-button lines "Текст | https://url" (max 3) for the post composer. */
export function parsePostButtons(text: string): { buttons: Array<{ text: string; url: string }> } | { error: string } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { error: "нет строк" };
  if (lines.length > 3) return { error: "максимум 3 кнопки" };
  const buttons: Array<{ text: string; url: string }> = [];
  for (const line of lines) {
    const idx = line.lastIndexOf("|");
    if (idx <= 0) return { error: `строка без разделителя «|»: ${line.slice(0, 40)}` };
    const label = line.slice(0, idx).trim();
    const url = line.slice(idx + 1).trim();
    if (!label || label.length > 64) return { error: "текст кнопки пустой или длиннее 64 символов" };
    if (!/^https?:\/\/[^\s|]+$/i.test(url)) return { error: `некорректный URL: ${url.slice(0, 60)}` };
    buttons.push({ text: label, url });
  }
  return { buttons };
}

function sanitizeBotText(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 500);
}

export class BotHandlers {
  sessions = new Map<number, BotSession>();
  /** callback dedup: key `${fromId}:${data}` -> last handled timestamp (ms). */
  private seenCallbacks = new Map<string, number>();
  /** Channel-post composer drafts by admin user id (single bot process). */
  private postDrafts = new Map<number, PostDraft>();

  constructor(
    public store: Store,
    private opts: {
      adminIds?: number[];
      siteUrl?: string;
      notifyAdmin?: (text: string) => Promise<void>;
      dedupTtlMs?: number;
      reservationTtlMinutes?: number;
      paymentMode?: "demo" | "yookassa";
      yookassaEnv?: Record<string, string | undefined>;
      shippingBoxRub?: number;
      shippingPerKgRub?: number;
      promos?: Array<{ code: string; type: "PERCENT" | "FIXED" | "FREESHIP"; value: number; minOrderRub?: number; active: boolean; expiresAt?: string }>;
      freeShippingFromRub?: number;
    } = {}
  ) {}

  private session(ctx: BotContextLike): BotSession {
    let s = this.sessions.get(ctx.fromId);
    if (!s) {
      s = { cart: new Map(), step: "idle", qtyStep: 1 };
      this.sessions.set(ctx.fromId, s);
    }
    return s;
  }

  isStaff(ctx: BotContextLike): boolean {
    return (this.opts.adminIds ?? []).includes(ctx.fromId);
  }

  async handleStart(ctx: BotContextLike, payload?: string): Promise<void> {
    if (payload && payload.startsWith("login_")) {
      const token = payload.slice("login_".length);
      const entry = this.store.confirmLoginCodeByToken(token, String(ctx.fromId));
      if (entry) {
        await ctx.reply("Вход на сайт подтверждён. Теперь в кабинете будет доступна история ваших заказов.");
        return;
      }
      await ctx.reply("Код входа недействителен или уже использован. Создайте новый код на сайте.");
      return;
    }
    const siteBase = (this.opts.siteUrl ?? "").replace(/\/$/, "");
    await ctx.reply(
      `Здравствуйте! Это ПСК «Оленевод» — оленина из Воркуты с доставкой по России.\n\nВыберите раздел ниже: каталог, корзина или ваши заказы.`,
      [
        [{ text: "Каталог", callback_data: "cat:root" }],
        [{ text: "Корзина", callback_data: "cart" }, { text: "Мои заказы", callback_data: "myorders" }],
        [{ text: "Для ресторанов (HoReCa)", callback_data: "horeca" }],
        ...(this.isStaff(ctx) ? [[{ text: "Панель персонала", callback_data: "staff" }]] : [])
      ]
    );
    await ctx.reply(
      "Уведомление о персональных данных\n\nНажимая кнопки меню и оформляя заказ, вы соглашаетесь на сбор и обработку персональных данных: имя, телефон и адрес доставки используются для оформления и доставки заказа, передаются курьерской службе и платёжному оператору (ЮKassa) только для исполнения заказа, хранятся на серверах в России и удаляются после исполнения заказа и сроков учёта. Перед оформлением заказа бот отдельно спросит ваше согласие кнопками.\n\nПолный текст: Политика конфиденциальности и Согласие на обработку ПДн" +
        (siteBase ? ` — ${siteBase}/privacy и ${siteBase}/consent` : " — на нашем сайте."),
      siteBase
        ? [[
            { text: "Политика конфиденциальности", url: `${siteBase}/privacy` },
            { text: "Согласие на обработку ПДн", url: `${siteBase}/consent` }
          ]]
        : undefined
    );
  }

  async showCategories(ctx: BotContextLike): Promise<void> {
    const buttons: BotButton[][] = CATEGORIES.map((c) => [{
      text: c.name,
      callback_data: `cat:${c.slug}`
    }]);
    buttons.push([{ text: "Все товары", callback_data: "cat:all" }, { text: "Корзина", callback_data: "cart" }]);
    await this.send(ctx, "Категории товаров:", buttons);
  }

  private productListText(products: Product[]): string {
    return products.map((p) => {
      const min = Math.min(...p.variants.map((v) => v.priceRub));
      return `• ${p.name} — от ${formatPrice(min)}`;
    }).join("\n");
  }

  async showCategory(ctx: BotContextLike, slug: string): Promise<void> {
    const products = slug === "all" || slug === "root"
      ? this.store.products
      : this.store.products.filter((p) => p.categorySlug === slug);
    if (slug === "root") return this.showCategories(ctx);
    const cat = CATEGORIES.find((c) => c.slug === slug);
    const buttons: BotButton[][] = products.slice(0, 20).map((p) => [{
      text: `${p.name} — от ${formatPrice(Math.min(...p.variants.map((v) => v.priceRub)))}`,
      callback_data: `prod:${p.slug}`
    }]);
    buttons.push([{ text: "К категориям", callback_data: "cat:root" }, { text: "Корзина", callback_data: "cart" }]);
    const text = `${cat?.name ?? "Каталог"}:\n${this.productListText(products.slice(0, 20))}`;
    if (ctx.sendPhoto) {
      try {
        await ctx.sendPhoto(await categoryBannerPng(slug, cat?.name ?? "Каталог"), text, buttons);
        return;
      } catch (e) {
        console.warn("[bot] category photo failed, falling back to text:", e instanceof Error ? e.message : e);
      }
    }
    await this.send(ctx, text, buttons);
  }

  async showProduct(ctx: BotContextLike, slug: string): Promise<void> {
    const product = this.store.products.find((p) => p.slug === slug);
    if (!product) {
      await this.send(ctx, "Товар не найден, возможно он временно скрыт на сайте.", [[{ text: "К каталогу", callback_data: "cat:root" }]]);
      return;
    }
    const s = this.session(ctx);
    s.currentSlug = slug;
    if (!Number.isFinite(s.qtyStep) || s.qtyStep < 1) s.qtyStep = 1;
    const stockLines = product.variants.map((v) => {
      const avail = Math.max(0, v.onHand - v.reserved);
      return `${v.label} — ${formatPrice(v.priceRub)} · В наличии: ${avail} шт.`;
    });
    const buttons: BotButton[][] = product.variants.map((v) => {
      const avail = Math.max(0, v.onHand - v.reserved);
      return [{
        text: avail > 0 ? `${v.label} — ${formatPrice(v.priceRub)} (осталось ${avail})` : `${v.label} — нет в наличии`,
        callback_data: avail > 0 ? `addqty:${v.id}` : `wait:${v.id}`
      }];
    });
    buttons.push([
      { text: "−", callback_data: "qty:-" },
      { text: `${s.qtyStep} шт.`, callback_data: "qty:0" },
      { text: "+", callback_data: "qty:+" }
    ]);
    buttons.push(
      [{ text: "Корзина", callback_data: "cart" }, { text: "К категориям", callback_data: "cat:root" }]
    );
    const caption = `${product.name}\n${product.shortDescription}\n${stockLines.join("\n")}\nКБЖУ на 100 г: ${product.kcalPer100g} ккал, белок ${product.proteinPer100g} г, жир ${product.fatPer100g} г.\nСостав: ${product.composition}. Хранение: ${product.storageTemp}, срок ${product.shelfLifeDays} дн.`;
    if (ctx.sendPhoto) {
      try {
        await ctx.sendPhoto(await productPhotoPng(product.slug, product.name), caption, buttons);
        return;
      } catch (e) {
        console.warn("[bot] product photo failed, falling back to text:", e instanceof Error ? e.message : e);
      }
    }
    await this.send(ctx, caption, buttons);
  }

  async addQtyToCart(ctx: BotContextLike, variantId: string): Promise<void> {
    const variant = this.store.findVariant(variantId);
    if (!variant) { await ctx.answerCallback?.("Товар не найден"); return; }
    const avail = Math.max(0, variant.onHand - variant.reserved);
    const s = this.session(ctx);
    const wanted = Math.min(99, Math.max(1, s.qtyStep || 1));
    const already = s.cart.get(variantId) ?? 0;
    const room = avail - already;
    if (room <= 0) { await ctx.answerCallback?.(`Максимум в наличии: ${avail} шт.`); return; }
    const addedQty = Math.min(wanted, room);
    s.cart.set(variantId, already + addedQty);
    await ctx.answerCallback?.(addedQty < wanted ? `Добавлено ${addedQty} шт. (максимум в наличии: ${avail} шт.)` : `Добавлено ${addedQty} шт.`);
    await this.showCart(ctx);
  }

  async addToCart(ctx: BotContextLike, variantId: string): Promise<void> {
    const variant = this.store.findVariant(variantId);
    if (!variant) { await ctx.answerCallback?.("Товар не найден"); return; }
    if (variant.onHand - variant.reserved <= 0) {
      await ctx.answerCallback?.("Нет в наличии — нажали «Сообщить»?");
      return;
    }
    const s = this.session(ctx);
    s.cart.set(variantId, (s.cart.get(variantId) ?? 0) + 1);
    await ctx.answerCallback?.("Добавлено в корзину");
    await this.showCart(ctx);
  }

  async joinWaitlist(ctx: BotContextLike, variantId: string): Promise<void> {
    const variant = this.store.findVariant(variantId);
    if (!variant) return;
    const product = this.store.products.find((p) => p.id === variant.productId);
    this.store.addWaitlist(variantId, `tg:${ctx.fromId}`);
    await ctx.answerCallback?.("Записали в лист ожидания");
    await this.send(ctx, `Сообщим здесь, когда «${product?.name ?? "товар"}» (${variant.label}) снова появится на складе.`, [[{ text: "К каталогу", callback_data: "cat:root" }]]);
  }

  cartTotals(ctx: BotContextLike): { lines: Array<{ variantId: string; qty: number; name: string; label: string; unitPriceRub: number }>; subtotalRub: number } {
    const s = this.session(ctx);
    const lines: Array<{ variantId: string; qty: number; name: string; label: string; unitPriceRub: number }> = [];
    let subtotalRub = 0;
    for (const [variantId, qty] of s.cart) {
      const variant = this.store.findVariant(variantId);
      if (!variant) continue;
      const product = this.store.products.find((p) => p.id === variant.productId);
      lines.push({ variantId, qty, name: product?.name ?? variantId, label: variant.label, unitPriceRub: variant.priceRub });
      subtotalRub += variant.priceRub * qty;
    }
    return { lines, subtotalRub };
  }

  async showCart(ctx: BotContextLike): Promise<void> {
    const { lines, subtotalRub } = this.cartTotals(ctx);
    if (lines.length === 0) {
      await this.send(ctx, "Корзина пуста. Загляните в каталог.", [[{ text: "Каталог", callback_data: "cat:root" }]]);
      return;
    }
    const text = lines.map((l) => `• ${l.name} (${l.label}) × ${l.qty} — ${formatPrice(l.qty * l.unitPriceRub)}`).join("\n") + `\nИтого товары: ${formatPrice(subtotalRub)}`;
    await this.send(ctx, text, [
      [{ text: "Оформить заказ", callback_data: "checkout" }],
      [{ text: "Очистить корзину", callback_data: "clearcart" }, { text: "К каталогу", callback_data: "cat:root" }]
    ]);
  }

  async startCheckout(ctx: BotContextLike): Promise<void> {
    const { lines } = this.cartTotals(ctx);
    if (lines.length === 0) {
      await this.send(ctx, "Корзина пуста — сначала выберите товары.", [[{ text: "Каталог", callback_data: "cat:root" }]]);
      return;
    }
    const s = this.session(ctx);
    if (!s.pdAgreed) {
      const siteBase = (this.opts.siteUrl ?? "").replace(/\/$/, "");
      await ctx.reply(
        "Согласие на обработку персональных данных\n\nОформляя заказ, вы передаёте нам имя, телефон и адрес доставки. Эти данные нужны, чтобы связаться с вами и доставить заказ: они передаются курьерской службе и платёжному оператору (ЮKassa) только для исполнения заказа, хранятся на серверах в России и удаляются после исполнения заказа и сроков учёта. Маркетинговых рассылок без отдельного согласия не будет.\n\nПолный текст: Политика конфиденциальности и Согласие на обработку ПДн на сайте." +
          (siteBase ? ` ${siteBase}/privacy` : ""),
        [
          [{ text: "Соглашаюсь на обработку ПДн", callback_data: "pd:agree" }],
          [{ text: "Не соглашаюсь", callback_data: "pd:decline" }]
        ]
      );
      return;
    }
    s.step = "await_name";
    await ctx.reply("Оформление заказа. Как к вам обращаться? Напишите имя сообщением.");
  }

  /** Handle free-text messages during checkout / support relay. */
  async handleText(ctx: BotContextLike, text: string): Promise<void> {
    // Channel-post composer takes priority over checkout/support handling.
    const draft = this.postDrafts.get(ctx.fromId);
    if (draft && this.isStaff(ctx)) {
      await this.composerText(ctx, draft, text);
      return;
    }
    const s = this.session(ctx);
    if (s.step === "await_name") {
      s.pendingName = sanitizeBotText(text);
      s.step = "await_phone";
      if (ctx.requestContact) {
        await ctx.requestContact("Нажмите кнопку ниже, чтобы отправить номер, или напишите телефон в формате +7 …");
      } else {
        await ctx.reply("Укажите телефон в формате +7 …");
      }
      return;
    }
    if (s.step === "await_phone") {
      await this.acceptPhone(ctx, text);
      return;
    }
    if (s.step === "await_address") {
      s.pendingAddress = sanitizeBotText(text);
      await this.finishCheckout(ctx);
      return;
    }
    // support relay: forward to admins when staff chat is configured
    if (this.opts.notifyAdmin) {
      await this.opts.notifyAdmin(`Сообщение поддержки от ${ctx.fromId}: ${text}`);
      await ctx.reply("Передали сообщение менеджеру. Ответим здесь же.");
      return;
    }
    await ctx.reply("Напишите /start, чтобы открыть каталог, или задайте вопрос — менеджер ответит.", [[{ text: "Каталог", callback_data: "cat:root" }]]);
  }


  async acceptPhone(ctx: BotContextLike, rawPhone: string): Promise<void> {
    const s = this.session(ctx);
    const phone = normalizePhone(rawPhone);
    if (!phone) {
      await ctx.reply("Нужен российский номер в формате +7 (9XX или 8XX), например +7 (900) 123-45-67. Попробуйте ещё раз:");
      return;
    }
    s.pendingPhone = phone;
    s.step = "await_address";
    const buttons: BotButton[][] = DELIVERY_ZONES.map((z) => [{
      text: `${z.name} — ${formatPrice(z.priceRub)}, ${z.etaMinDays}–${z.etaMaxDays} дн.`,
      callback_data: `zone:${z.id}`
    }]);
    await ctx.reply("Выберите регион доставки:", buttons);
  }

  /** Telegram reply_keyboard contact (request_contact button). */
  async handleContact(ctx: BotContextLike, phoneNumber: string): Promise<void> {
    const s = this.session(ctx);
    if (s.step !== "await_phone") {
      await ctx.reply("Напишите /start, чтобы оформить заказ.\n\n", [[{ text: "Каталог", callback_data: "cat:root" }]]);
      return;
    }
    await this.acceptPhone(ctx, phoneNumber);
  }

  async finishCheckout(ctx: BotContextLike, zoneId = "moscow", payment = "demo"): Promise<void> {
    const s = this.session(ctx);
    const zone = DELIVERY_ZONES.find((z) => z.id === zoneId) ?? DELIVERY_ZONES[0];
    const { lines, subtotalRub } = this.cartTotals(ctx);
    if (lines.length === 0 || !s.pendingName || !s.pendingPhone) {
      await ctx.reply("Не хватает данных для заказа. Напишите /start и оформите заново.");
      s.step = "idle";
      return;
    }
    const address = s.pendingAddress ?? zone.name;
    const totalWeightGrams = lines.reduce((sum, l) => {
      const v = this.store.findVariant(l.variantId);
      return sum + (v ? v.weightGrams * l.qty : 500 * l.qty);
    }, 0);
    const cityName = zone.cityExample.split(",")[0].trim();
    const quote = calcColdChainShipping({
      cityName,
      weightGrams: totalWeightGrams,
      subtotalRub,
      freeFromRub: this.opts.freeShippingFromRub ?? 7000,
      boxRub: this.opts.shippingBoxRub,
      perKgRub: this.opts.shippingPerKgRub
    });
    const deliveryRub = zone.id === "pickup" ? 0 : quote.priceRub;
    try {
      const order = await this.store.createOrder({
        lines: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })),
        subtotalRub,
        discountRub: 0,
        deliveryRub,
        customerName: s.pendingName,
        customerPhone: s.pendingPhone,
        telegramId: String(ctx.fromId),
        address: `${zone.name}, ${address}`,
        deliveryZoneId: zone.id,
        deliveryProvider: zone.id === "pickup" ? "pickup" : "zones",
        paymentProvider: payment,
        ttlMinutes: this.opts.reservationTtlMinutes ?? 30,
        initialStatus: payment === "demo" ? "AWAITING_PAYMENT" : "NEW"
      });
      s.cart.clear();
      s.step = "idle";
      s.pendingName = s.pendingPhone = s.pendingAddress = undefined;
      const site = this.opts.siteUrl ?? "";
      await ctx.reply(
        `Заказ ${order.number} создан на ${formatPrice(order.totalRub)}.\nОплатите его сейчас (демо) или дождитесь сообщения менеджера.`,
        [
          [{ text: "Оплатить (демо)", callback_data: `pay:${order.id}` }],
          ...(site ? [[{ text: "Отследить на сайте", url: `${site.replace(/\/$/, "")}/track/${order.token}` }]] : [])
        ]
      );
      await this.opts.notifyAdmin?.(`Новый заказ ${order.number} на ${formatPrice(order.totalRub)} от ${order.customerPhone}`);
    } catch (e) {
      await ctx.reply(`Не удалось оформить заказ: ${e instanceof Error ? e.message : "ошибка склада"}. Проверьте корзину и попробуйте ещё раз.`);
    }
  }

  async payDemo(ctx: BotContextLike, orderId: string): Promise<void> {
    const order = this.store.getOrderById(orderId);
    if (!order) { await ctx.answerCallback?.("Заказ не найден"); return; }
    if (this.opts.paymentMode === "yookassa") {
      const provider = new YooKassaPaymentProvider(this.opts.yookassaEnv ?? {});
      const payment = await provider.createPayment({
        orderId: order.id,
        amountRub: order.totalRub,
        description: `Заказ ${order.number} — Оленевод`,
        returnUrl: this.opts.siteUrl ? `${this.opts.siteUrl.replace(/\/$/, "")}/track/${order.token}` : undefined,
        idempotenceKey: order.id
      });
      await ctx.answerCallback?.("Откройте оплату");
      await ctx.reply(
        `Заказ ${order.number} на ${formatPrice(order.totalRub)}. Оплатите картой, по СБП, SberPay или T-Pay через ЮKassa:`,
        payment.confirmationUrl ? [[{ text: "Оплатить в ЮKassa", url: payment.confirmationUrl }]] : undefined
      );
      return;
    }
    try {
      if (order.status === "AWAITING_PAYMENT" || order.status === "NEW") {
        this.store.transitionOrder(order.id, "PAID", `bot:${ctx.fromId}`, "Оплата подтверждена в боте");
      }
      this.store.commitOrder(order.id, `bot:${ctx.fromId}`);
      await ctx.answerCallback?.("Оплачено");
      await ctx.reply(`Заказ ${order.number} оплачен. Сборку подтвердим отдельным сообщением.`);
      await this.opts.notifyAdmin?.(`Заказ ${order.number} оплачен через бота`);
    } catch (e) {
      await ctx.answerCallback?.(e instanceof Error ? e.message : "Ошибка оплаты");
    }
  }

  async showMyOrders(ctx: BotContextLike): Promise<void> {
    const orders = this.store.orders.filter((o) => o.telegramId === String(ctx.fromId));
    if (orders.length === 0) {
      await this.send(ctx, "У вас пока нет заказов через бота.", [[{ text: "Каталог", callback_data: "cat:root" }]]);
      return;
    }
    const buttons: BotButton[][] = orders.slice(-10).reverse().map((o) => [{
      text: `${o.number} · ${ORDER_STATUS_LABELS[o.status]} · ${formatPrice(o.totalRub)}`,
      callback_data: `order:${o.id}`
    }]);
    buttons.push([{ text: "Каталог", callback_data: "cat:root" }]);
    await this.send(ctx, "Ваши заказы:", buttons);
  }

  async showOrder(ctx: BotContextLike, orderId: string): Promise<void> {
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) { await this.send(ctx, "Заказ не найден.", [[{ text: "Мои заказы", callback_data: "myorders" }]]); return; }
    const text = `Заказ ${order.number}\nСтатус: ${ORDER_STATUS_LABELS[order.status]}\n${order.lines.map((l) => `• ${l.productName} (${l.label}) × ${l.qty}`).join("\n")}\nИтого: ${formatPrice(order.totalRub)}`;
    const buttons: BotButton[][] = [[{ text: "Повторить заказ", callback_data: `reorder:${order.id}` }]];
    if (order.status === "AWAITING_PAYMENT") buttons.unshift([{ text: "Оплатить (демо)", callback_data: `pay:${order.id}` }]);
    buttons.push([{ text: "Мои заказы", callback_data: "myorders" }]);
    await this.send(ctx, text, buttons);
  }

  async reorder(ctx: BotContextLike, orderId: string): Promise<void> {
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) { await ctx.answerCallback?.("Заказ не найден"); return; }
    const s = this.session(ctx);
    let added = 0;
    const skipped: string[] = [];
    for (const line of order.lines) {
      const v = this.store.findVariant(line.variantId);
      if (v && v.onHand - v.reserved > 0) {
        s.cart.set(line.variantId, Math.min(v.onHand - v.reserved, (s.cart.get(line.variantId) ?? 0) + line.qty));
        added++;
      } else {
        skipped.push(line.productName);
      }
    }
    await ctx.answerCallback?.("Корзина обновлена");
    await this.send(ctx, `Повторный заказ: добавлено позиций — ${added}.${skipped.length ? ` Недоступны: ${skipped.join(", ")}` : ""}`, [[{ text: "Корзина", callback_data: "cart" }]]);
  }

  // ---- staff mode ----
  async showStaff(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) { await ctx.answerCallback?.("Только для персонала"); return; }
    await this.send(ctx, "Панель персонала:", [
      [{ text: "Заказы за сегодня", callback_data: "staff:today" }],
      [{ text: "Остатки (≤3)", callback_data: "staff:stock" }],
      [{ text: "Новые заказы", callback_data: "staff:new" }],
      [{ text: "Новый пост в канал", callback_data: "post:start" }]
    ]);
  }

  async staffToday(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) return;
    const today = new Date().toDateString();
    const orders = this.store.orders.filter((o) => new Date(o.createdAt).toDateString() === today);
    const text = orders.length === 0
      ? "Сегодня заказов пока нет."
      : orders.map((o) => `${o.number} · ${ORDER_STATUS_LABELS[o.status]} · ${formatPrice(o.totalRub)}`).join("\n");
    await this.send(ctx, `Заказы за сегодня (${orders.length}):\n${text}`, [[{ text: "Панель персонала", callback_data: "staff" }]]);
  }

  async staffStock(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) return;
    const low = this.store.lowStockVariants(3);
    const text = low.length === 0
      ? "Склад в порядке: товаров с остатком ≤3 нет."
      : low.map((v) => `${v.sku}: доступно ${v.onHand - v.reserved}`).join("\n");
    await this.send(ctx, `Низкие остатки:\n${text}`, [[{ text: "Панель персонала", callback_data: "staff" }]]);
  }

  async staffNewOrders(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) return;
    const orders = this.store.orders.filter((o) => o.status === "NEW" || o.status === "AWAITING_PAYMENT").slice(-10);
    const buttons: BotButton[][] = orders.map((o) => [{
      text: `${o.number} · ${ORDER_STATUS_LABELS[o.status]} · ${formatPrice(o.totalRub)}`,
      callback_data: `staff:order:${o.id}`
    }]);
    buttons.push([{ text: "Панель персонала", callback_data: "staff" }]);
    await this.send(ctx, orders.length ? "Активные заказы — нажмите, чтобы сменить статус:" : "Активных заказов нет.", buttons);
  }

  async staffOrderAdvance(ctx: BotContextLike, orderId: string): Promise<void> {
    if (!this.isStaff(ctx)) { await ctx.answerCallback?.("Только для персонала"); return; }
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) { await ctx.answerCallback?.("Заказ не найден"); return; }
    const next: Record<string, string> = { NEW: "PACKING", AWAITING_PAYMENT: "PAID", PAID: "PACKING", PACKING: "SHIPPED", SHIPPED: "DELIVERED" };
    const to = next[order.status];
    if (!to) { await ctx.answerCallback?.("Дальше двигаться некуда"); return; }
    try {
      this.store.transitionOrder(order.id, to as Order["status"], `bot-staff:${ctx.fromId}`);
      if (to === "PAID") this.store.commitOrder(order.id, `bot-staff:${ctx.fromId}`);
      await ctx.answerCallback?.(`Статус: ${ORDER_STATUS_LABELS[to as Order["status"]]}`);
      await this.staffNewOrders(ctx);
    } catch (e) {
      await ctx.answerCallback?.(e instanceof Error ? e.message : "Ошибка статуса");
    }
  }

  // ---- channel post composer (staff only, /post) ----
  // Flow: text (formatting preserved via entities) -> photo (optional) ->
  // link buttons (optional) -> preview -> publish to the channel.
  // A photo sent with a caption sets both photo and text in one message.

  async startPost(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) {
      await ctx.reply("Создание постов доступно только администратору.");
      return;
    }
    this.postDrafts.set(ctx.fromId, { step: "text" });
    await ctx.reply(
      "Создание поста в канал.\n\nШаг 1. Пришлите текст поста — форматирование (жирный, курсив, ссылки) сохранится. Можно одним сообщением с фото: подпись станет текстом.\n\nОтмена в любой момент: /cancel"
    );
  }

  async cancelPost(ctx: BotContextLike): Promise<void> {
    if (this.postDrafts.delete(ctx.fromId)) {
      await ctx.reply("Создание поста отменено.");
    } else {
      await ctx.reply("Нечего отменять — черновика поста нет. Команда: /post");
    }
  }

  /** Photo messages: attach to the draft (with caption = text when present). */
  async handlePhoto(ctx: BotContextLike): Promise<void> {
    const draft = this.postDrafts.get(ctx.fromId);
    if (!draft) {
      if (this.isStaff(ctx)) {
        await ctx.reply("Чтобы опубликовать это фото в канале, сначала нажмите /post и пришлите фото ещё раз.");
      }
      return;
    }
    if (!ctx.photoFileId) return;
    draft.photoFileId = ctx.photoFileId;
    const caption = (ctx.messageText ?? "").trim();
    if (caption) {
      draft.textHtml = entitiesToHtml(caption, ctx.textEntities);
      await this.askButtonsStep(ctx, draft);
    } else if (draft.textHtml) {
      await this.askButtonsStep(ctx, draft);
    } else {
      draft.step = "text";
      await ctx.reply("Фото прикреплено. Теперь пришлите текст поста (форматирование сохранится).");
    }
  }

  private async composerText(ctx: BotContextLike, draft: PostDraft, text: string): Promise<void> {
    if (draft.step === "buttons") {
      const trimmed = text.trim();
      if (trimmed === "-" || /^без кнопок$/i.test(trimmed)) {
        draft.buttons = undefined;
        await this.showPostPreview(ctx, draft);
        return;
      }
      const parsed = parsePostButtons(trimmed);
      if ("error" in parsed) {
        await ctx.reply(`Не получилось разобрать кнопки: ${parsed.error}\n\nФормат строки: Текст кнопки | https://example.com — каждая с новой строки, максимум 3. Или нажмите «Без кнопок».`);
        return;
      }
      draft.buttons = parsed.buttons;
      await this.showPostPreview(ctx, draft);
      return;
    }
    if (draft.step === "preview") {
      await ctx.reply("Пост уже собран — нажмите «Опубликовать в канал» или «Отменить» под предпросмотром. Новый черновик: /post");
      return;
    }
    // step "text" or "photo": this message is the post text.
    draft.textHtml = entitiesToHtml(text, ctx.textEntities);
    if (draft.photoFileId) {
      await this.askButtonsStep(ctx, draft);
    } else {
      draft.step = "photo";
      await ctx.reply("Текст принят. Пришлите фото для поста или нажмите «Без фото».", [
        [{ text: "Без фото", callback_data: "post:skipphoto" }]
      ]);
    }
  }

  private async askButtonsStep(ctx: BotContextLike, draft: PostDraft): Promise<void> {
    draft.step = "buttons";
    await ctx.reply(
      "Фото и текст готовы.\n\nШаг кнопок (необязательно): нажмите «Без кнопок» или пришлите ссылки — каждая с новой строки в формате:\nТекст кнопки | https://example.com\n\nМаксимум 3 кнопки.",
      [[
        { text: "Без кнопок", callback_data: "post:nobtns" },
        { text: "Отменить", callback_data: "post:cancel" }
      ]]
    );
  }

  private postButtons(draft: PostDraft): BotButton[][] | undefined {
    if (!draft.buttons || draft.buttons.length === 0) return undefined;
    return draft.buttons.map((b) => [{ text: b.text, url: b.url }]);
  }

  private async showPostPreview(ctx: BotContextLike, draft: PostDraft): Promise<void> {
    const html = draft.textHtml ?? "";
    if (!html.trim()) {
      draft.step = "text";
      await ctx.reply("Текст поста пустой. Пришлите текст ещё раз.");
      return;
    }
    if (draft.photoFileId && html.length > 1024) {
      draft.step = "text";
      await ctx.reply("Текст слишком длинный для подписи к фото (лимит 1024 символа с разметкой). Пришлите текст короче — фото уже прикреплено и сохранится.");
      return;
    }
    if (!draft.photoFileId && html.length > 4096) {
      draft.step = "text";
      await ctx.reply("Текст слишком длинный (лимит 4096 символов с разметкой). Пришлите текст короче.");
      return;
    }
    draft.step = "preview";
    await ctx.reply("Предпросмотр — так пост увидит канал:");
    const confirm: BotButton[][] = [[
      { text: "Опубликовать в канал", callback_data: "post:publish" },
      { text: "Отменить", callback_data: "post:cancel" }
    ]];
    if (draft.photoFileId && ctx.sendPhotoById) {
      await ctx.sendPhotoById(draft.photoFileId, html, [...(this.postButtons(draft) ?? []), ...confirm]);
    } else if (ctx.replyFormatted) {
      await ctx.replyFormatted(html, [...(this.postButtons(draft) ?? []), ...confirm]);
    } else {
      await ctx.reply(html, confirm);
    }
  }

  private async publishDraft(ctx: BotContextLike): Promise<void> {
    if (!this.isStaff(ctx)) { await ctx.answerCallback?.("Только для персонала"); return; }
    const draft = this.postDrafts.get(ctx.fromId);
    if (!draft || draft.step !== "preview" || !draft.textHtml) {
      await ctx.answerCallback?.("Черновик не найден — начните с /post");
      return;
    }
    if (!ctx.publishPost) {
      await ctx.answerCallback?.("Публикация недоступна в этом окружении");
      return;
    }
    try {
      const id = await ctx.publishPost({
        textHtml: draft.textHtml,
        photoFileId: draft.photoFileId,
        buttons: this.postButtons(draft)
      });
      this.postDrafts.delete(ctx.fromId);
      await ctx.answerCallback?.(`Опубликовано (${id})`);
      await ctx.reply(`Пост опубликован в канале, сообщение № ${id}.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Ошибка публикации";
      await ctx.answerCallback?.("Не удалось опубликовать");
      await ctx.reply(`Не удалось опубликовать пост: ${msg}\nЧерновик сохранён — можно нажать «Опубликовать» ещё раз или отменить /cancel.`);
    }
  }

  private async composerCallback(ctx: BotContextLike, data: string): Promise<boolean> {
    if (!data.startsWith("post:")) return false;
    if (!this.isStaff(ctx)) { await ctx.answerCallback?.("Только для персонала"); return true; }
    const draft = this.postDrafts.get(ctx.fromId);
    if (data === "post:start") {
      await this.startPost(ctx);
      return true;
    }
    if (data === "post:cancel") {
      this.postDrafts.delete(ctx.fromId);
      await ctx.answerCallback?.("Отменено");
      if (draft) await ctx.reply("Создание поста отменено.");
      return true;
    }
    if (!draft) {
      await ctx.answerCallback?.("Черновик не найден — начните с /post");
      return true;
    }
    if (data === "post:skipphoto" && draft.step === "photo") {
      await ctx.answerCallback?.("");
      await this.askButtonsStep(ctx, draft);
      return true;
    }
    if (data === "post:nobtns" && draft.step === "buttons") {
      await ctx.answerCallback?.("");
      draft.buttons = undefined;
      await this.showPostPreview(ctx, draft);
      return true;
    }
    if (data === "post:publish") {
      await this.publishDraft(ctx);
      return true;
    }
    await ctx.answerCallback?.("Кнопка устарела — начните с /post");
    return true;
  }

  async applyPromoText(ctx: BotContextLike, code: string): Promise<void> {
    const { subtotalRub } = this.cartTotals(ctx);
    const promos = this.opts.promos ?? [];
    const result = validatePromo(code, promos, subtotalRub);
    if (!result.ok) { await ctx.reply(result.reason ?? "Промокод не подошёл"); return; }
    await ctx.reply(`Промокод применён: скидка ${formatPrice(result.discountRub)}${result.freeShipping ? ", доставка бесплатно" : ""}. Финальную сумму подтвердит сайт при оплате.`);
  }

  /** Central callback entry: idempotent (duplicate presses ignored), never throws to grammY. */
  async handleCallback(ctx: BotContextLike, data: string): Promise<void> {
    const nowMs = Date.now();
    const ttlMs = this.opts.dedupTtlMs ?? 8000;
    const key = `${ctx.fromId}:${data}`;
    const lastSeen = this.seenCallbacks.get(key);
    // Ignore accidental double-taps inside the TTL window only. Navigation
    // buttons (cat:/cart/myorders/...) must work again on the next press —
    // the previous forever-dedup made every button die after first use.
    // add: is exempt (users legitimately tap it repeatedly to add units);
    // dangerous pay:/staff:order: stay idempotent within the window, and
    // the store itself guards double-commit regardless.
    if (lastSeen !== undefined && nowMs - lastSeen < ttlMs && !data.startsWith("add:") && !data.startsWith("qty:")) {
      await ctx.answerCallback?.("");
      return;
    }
    this.seenCallbacks.set(key, nowMs);
    if (this.seenCallbacks.size > 2000) {
      for (const [k, ts] of this.seenCallbacks) {
        if (nowMs - ts >= ttlMs) this.seenCallbacks.delete(k);
      }
    }
    try {
      if (data === "cart") return this.showCart(ctx);
      if (data === "clearcart") { this.session(ctx).cart.clear(); await ctx.answerCallback?.("Корзина очищена"); return this.showCart(ctx); }
      if (data === "cat:root") return this.showCategories(ctx);
      if (data.startsWith("cat:")) return this.showCategory(ctx, data.slice(4));
      if (data.startsWith("prod:")) return this.showProduct(ctx, data.slice(5));
      if (data.startsWith("qty:")) {
        const s = this.session(ctx);
        if (data === "qty:+") s.qtyStep = Math.min(99, (s.qtyStep || 1) + 1);
        if (data === "qty:-") s.qtyStep = Math.max(1, (s.qtyStep || 1) - 1);
        await ctx.answerCallback?.(`${s.qtyStep} шт.`);
        if (s.currentSlug) return this.showProduct(ctx, s.currentSlug);
        return;
      }
      if (data.startsWith("addqty:")) return this.addQtyToCart(ctx, data.slice(7));
      if (data === "horeca") {
        const site = (this.opts.siteUrl ?? "").replace(/\/$/, "");
        await ctx.reply(
          "Для ресторанов и HoReCa: опт от 15 кг (скидки −12% / −18% / −25%), ВСД ФГИС «Меркурий», договор и УПД. Заявка и счёт — на сайте:",
          site ? [[{ text: "Страница HoReCa", url: `${site}/horeca` }]] : undefined
        );
        return;
      }
      if (data.startsWith("add:")) return this.addToCart(ctx, data.slice(4));
      if (data.startsWith("wait:")) return this.joinWaitlist(ctx, data.slice(5));
      if (data === "pd:agree") {
        this.session(ctx).pdAgreed = true;
        await ctx.answerCallback?.("Согласие принято");
        return this.startCheckout(ctx);
      }
      if (data === "pd:decline") {
        await ctx.answerCallback?.("Согласие не дано");
        await ctx.reply("Поняли. Без согласия на обработку персональных данных мы не сможем оформить доставку. Если передумаете — нажмите «Оформить заказ» ещё раз и согласитесь. Политика: " + ((this.opts.siteUrl ?? "").replace(/\/$/, "") + "/privacy"));
        return;
      }
      if (data === "checkout") return this.startCheckout(ctx);
      if (data.startsWith("zone:")) {
        const s = this.session(ctx);
        if (s.step !== "await_phone" && !s.pendingPhone) { await ctx.reply("Сначала укажите имя и телефон."); return; }
        s.pendingZoneId = data.slice(5);
        s.step = "await_address";
        await ctx.reply("Укажите адрес: город, улица, дом, квартира.");
        return;
      }
      if (data.startsWith("pay:")) return this.payDemo(ctx, data.slice(4));
      if (data === "myorders") return this.showMyOrders(ctx);
      if (data.startsWith("order:")) return this.showOrder(ctx, data.slice(6));
      if (data.startsWith("reorder:")) return this.reorder(ctx, data.slice(8));
      if (data === "staff") return this.showStaff(ctx);
      if (data === "staff:today") return this.staffToday(ctx);
      if (data === "staff:stock") return this.staffStock(ctx);
      if (data === "staff:new") return this.staffNewOrders(ctx);
      if (data.startsWith("staff:order:")) return this.staffOrderAdvance(ctx, data.slice("staff:order:".length));
      if (await this.composerCallback(ctx, data)) return;
      await ctx.answerCallback?.("Кнопка устарела — откройте /start");
    } catch {
      await ctx.answerCallback?.("Что-то устарело. Откройте /start заново.");
    }
  }

  private async send(ctx: BotContextLike, text: string, buttons?: BotButton[][]): Promise<void> {
    if (ctx.edit) {
      try { await ctx.edit(text, buttons); return; } catch { /* fall through to reply */ }
    }
    await ctx.reply(text, buttons);
  }
}
