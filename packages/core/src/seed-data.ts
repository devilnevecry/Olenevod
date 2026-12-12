import type { Category, DeliveryZone, FaqItem, Product, PromoCode, Review, Settings } from "./types.js";

export const CATEGORIES: Category[] = [
  { slug: "steaks", name: "Стейки и вырезка", description: "Отрубы для быстрой жарки и запекания" },
  { slug: "ground", name: "Фарш и тушение", description: "Фарш, гуляш и куски для томления" },
  { slug: "sausages", name: "Колбасы и деликатесы", description: "Варёно-копчёные колбасы, джерки, прошутто" },
  { slug: "offal", name: "Субпродукты и кости", description: "Язык, печень, сердце, кости для бульона" },
  { slug: "gifts", name: "Подарочные наборы", description: "Готовые подборки в фирменной упаковке" }
];

export const DELIVERY_ZONES: DeliveryZone[] = [
  { id: "moscow", name: "Москва и область", cityExample: "Москва", priceRub: 590, freeFromRub: 7000, etaMinDays: 1, etaMaxDays: 2, coldChain: true },
  { id: "spb", name: "Санкт-Петербург", cityExample: "Санкт-Петербург", priceRub: 690, freeFromRub: 8000, etaMinDays: 2, etaMaxDays: 3, coldChain: true },
  { id: "center", name: "Центральный округ", cityExample: "Тверь, Ярославль", priceRub: 790, freeFromRub: 9000, etaMinDays: 2, etaMaxDays: 4, coldChain: true },
  { id: "south", name: "Юг и Поволжье", cityExample: "Казань, Самара", priceRub: 890, freeFromRub: 10000, etaMinDays: 3, etaMaxDays: 5, coldChain: true },
  { id: "ural", name: "Урал и Сибирь", cityExample: "Екатеринбург, Новосибирск", priceRub: 990, freeFromRub: 12000, etaMinDays: 3, etaMaxDays: 6, coldChain: true },
  { id: "north", name: "Север", cityExample: "Мурманск, Архангельск", priceRub: 1190, freeFromRub: 15000, etaMinDays: 4, etaMaxDays: 7, coldChain: true },
  { id: "pickup", name: "Самовывоз", cityExample: "пункт выдачи", priceRub: 0, freeFromRub: 0, etaMinDays: 1, etaMaxDays: 1, coldChain: false }
];

export const PROMO_CODES: PromoCode[] = [
  { code: "TAIGA10", type: "PERCENT", value: 10, minOrderRub: 3000, active: true },
  { code: "FIRST500", type: "FIXED", value: 500, minOrderRub: 5000, active: true },
  { code: "FREESHIP", type: "FREESHIP", value: 0, minOrderRub: 7000, active: true },
  { code: "OLD20", type: "PERCENT", value: 20, active: true, expiresAt: "2020-01-01T00:00:00.000Z" }
];

export const DEFAULT_SETTINGS: Settings = {
  brand: "Тайга",
  legalName: "ООО «Тайга»",
  inn: "7700000000",
  ogrn: "1027700000000",
  address: "625000, г. Тюмень, ул. Северная, д. 1",
  phone: "+7 (800) 000-00-00",
  email: "hello@taiga.example",
  freeShippingFromRub: 7000,
  reservationTtlMinutes: 30,
  lowStockThreshold: 3,
  yandexMetrikaId: ""
};

type P = Omit<Product, "variants"> & { variants: Array<Omit<Product["variants"][number], "productId">> };

function prod(p: P): Product {
  return { ...p, variants: p.variants.map((v) => ({ ...v, productId: p.id })) } as Product;
}

export const PRODUCTS: Product[] = [
  prod({ id: "p1", slug: "steak-medalion", name: "Стейк-медальон из оленины", categorySlug: "steaks", shortDescription: "Нежная вырезка, порционные медальоны", description: "Медальоны из центральной части вырезки. Быстрая обжарка по 2–3 минуты с каждой стороны, розовая середина — норма для оленины.", composition: "Оленина (вырезка)", origin: "Ямало-Ненецкий автономный округ", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 135, proteinPer100g: 22, fatPer100g: 5, carbsPer100g: 0, popular: true,
    variants: [{ id: "v1a", label: "400 г", weightGrams: 400, priceRub: 1980, oldPriceRub: 2300, sku: "OL-STEAK-400", onHand: 24, reserved: 0, batch: "2026-11", expiresAt: "2027-05-01" }, { id: "v1b", label: "800 г", weightGrams: 800, priceRub: 3760, sku: "OL-STEAK-800", onHand: 12, reserved: 0, batch: "2026-11", expiresAt: "2027-05-01" }] }),
  prod({ id: "p2", slug: "fillet-thick", name: "Вырезка толстая", categorySlug: "steaks", shortDescription: "Для стейков и ростбифа", description: "Толстый край вырезки одним куском. Идеальна для ростбифа и стейков «Шатобриан».", composition: "Оленина (вырезка)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 138, proteinPer100g: 22.5, fatPer100g: 5.4, carbsPer100g: 0, popular: true,
    variants: [{ id: "v2a", label: "600 г", weightGrams: 600, priceRub: 3150, sku: "OL-FILLET-600", onHand: 10, reserved: 0 }, { id: "v2b", label: "1,2 кг", weightGrams: 1200, priceRub: 5980, sku: "OL-FILLET-1200", onHand: 6, reserved: 0 }] }),
  prod({ id: "p3", slug: "rump-steak", name: "Стейк из костреца", categorySlug: "steaks", shortDescription: "Яркий вкус, для жарки на гриле", description: "Кострец — плотный отруб с насыщенным вкусом. Мариновать не нужно: соль, перец, розмарин.", composition: "Оленина (кострец)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 142, proteinPer100g: 21, fatPer100g: 6.2, carbsPer100g: 0,
    variants: [{ id: "v3a", label: "500 г", weightGrams: 500, priceRub: 2290, sku: "OL-RUMP-500", onHand: 18, reserved: 0 }] }),
  prod({ id: "p4", slug: "ground-venison", name: "Фарш из оленины", categorySlug: "ground", shortDescription: "Постный фарш для котлет и люля", description: "Фарш из мякоти без жил и плёнок. Котлеты получаются сочными даже без добавления сала.", composition: "Оленина (мякоть)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 128, proteinPer100g: 20, fatPer100g: 5, carbsPer100g: 0, popular: true,
    variants: [{ id: "v4a", label: "500 г", weightGrams: 500, priceRub: 1290, sku: "OL-GROUND-500", onHand: 40, reserved: 0 }, { id: "v4b", label: "1 кг", weightGrams: 1000, priceRub: 2390, sku: "OL-GROUND-1000", onHand: 25, reserved: 0 }] }),
  prod({ id: "p5", slug: "stew-cuts", name: "Куски для тушения (гуляш)", categorySlug: "ground", shortDescription: "Для томления 2–3 часа", description: "Куски 3–4 см из мякоти бедра. После томления мясо распадается на волокна.", composition: "Оленина (бедро)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 132, proteinPer100g: 21, fatPer100g: 5.6, carbsPer100g: 0,
    variants: [{ id: "v5a", label: "800 г", weightGrams: 800, priceRub: 1890, sku: "OL-STEW-800", onHand: 20, reserved: 0 }] }),
  prod({ id: "p6", slug: "shoulder-roast", name: "Лопатка для запекания", categorySlug: "ground", shortDescription: "Целым куском в духовке", description: "Лопатка одним куском: запекается при 140 °C около трёх часов, не пересыхает.", composition: "Оленина (лопатка)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 140, proteinPer100g: 20.5, fatPer100g: 6.5, carbsPer100g: 0,
    variants: [{ id: "v6a", label: "1 кг", weightGrams: 1000, priceRub: 2690, sku: "OL-SHOULD-1000", onHand: 0, reserved: 0 }] }),
  prod({ id: "p7", slug: "sausage-smoked", name: "Колбаса варёно-копчёная", categorySlug: "sausages", shortDescription: "С можжевельником и чёрным перцем", description: "Традиционная рецептура с можжевельником и чёрным перцем. Нарезка к столу и в пиццу.", composition: "Оленина, соль, можжевельник, перец", origin: "Производство «Тайга»", shelfLifeDays: 90, storageTemp: "0…+6 °C", kcalPer100g: 310, proteinPer100g: 16, fatPer100g: 26, carbsPer100g: 1, popular: true,
    variants: [{ id: "v7a", label: "300 г", weightGrams: 300, priceRub: 890, sku: "OL-SAUS-300", onHand: 30, reserved: 0 }, { id: "v7b", label: "600 г", weightGrams: 600, priceRub: 1690, sku: "OL-SAUS-600", onHand: 15, reserved: 0 }] }),
  prod({ id: "p8", slug: "jerky", name: "Джерки из оленины", categorySlug: "sausages", shortDescription: "Снеки из тонких ломтиков", description: "Высушенные ломтики вырезки с копчёной паприкой. Удобный перекус и закуска.", composition: "Оленина, соль, паприка, сахар, перец", origin: "Производство «Тайга»", shelfLifeDays: 365, storageTemp: "до +25 °C", kcalPer100g: 290, proteinPer100g: 48, fatPer100g: 8, carbsPer100g: 4,
    variants: [{ id: "v8a", label: "100 г", weightGrams: 100, priceRub: 790, sku: "OL-JERKY-100", onHand: 50, reserved: 0 }, { id: "v8b", label: "250 г", weightGrams: 250, priceRub: 1790, sku: "OL-JERKY-250", onHand: 20, reserved: 0 }] }),
  prod({ id: "p9", slug: "prosciutto", name: "Прошутто из оленины", categorySlug: "sausages", shortDescription: "Сыровяленый деликатес", description: "Сыровяленая ветчина из окорока, выдерживается 6 месяцев. Тонкая нарезка.", composition: "Оленина, соль", origin: "Производство «Тайга»", shelfLifeDays: 180, storageTemp: "0…+8 °C", kcalPer100g: 240, proteinPer100g: 28, fatPer100g: 13, carbsPer100g: 0,
    variants: [{ id: "v9a", label: "150 г", weightGrams: 150, priceRub: 1490, sku: "OL-PROS-150", onHand: 8, reserved: 0 }] }),
  prod({ id: "p10", slug: "tongue", name: "Язык олений", categorySlug: "offal", shortDescription: "Для салатов и заливного", description: "Отваривается 2 часа, легко очищается. Деликатесный вкус без лишнего жира.", composition: "Язык олений", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 165, proteinPer100g: 14, fatPer100g: 12, carbsPer100g: 0,
    variants: [{ id: "v10a", label: "1 шт, ~700 г", weightGrams: 700, priceRub: 1590, sku: "OL-TONG-700", onHand: 9, reserved: 0 }] }),
  prod({ id: "p11", slug: "liver", name: "Печень оленья", categorySlug: "offal", shortDescription: "Нежный вкус, без горечи", description: "Печень молодых животных. Сметана и лук — классика; готовится 7–10 минут.", composition: "Печень оленья", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 125, proteinPer100g: 18, fatPer100g: 5, carbsPer100g: 1.5,
    variants: [{ id: "v11a", label: "500 г", weightGrams: 500, priceRub: 890, sku: "OL-LIVER-500", onHand: 14, reserved: 0 }] }),
  prod({ id: "p12", slug: "heart", name: "Сердце оленье", categorySlug: "offal", shortDescription: "Плотная мясистая структура", description: "Подходит для тушения и паштета. Предварительно вымочить 2 часа.", composition: "Сердце оленье", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 118, proteinPer100g: 17, fatPer100g: 5.2, carbsPer100g: 0,
    variants: [{ id: "v12a", label: "600 г", weightGrams: 600, priceRub: 990, sku: "OL-HEART-600", onHand: 7, reserved: 0 }] }),
  prod({ id: "p13", slug: "bones-broth", name: "Кости для бульона", categorySlug: "offal", shortDescription: "Наваристый костный бульон", description: "Трубчатые кости с мякотью. Бульон варится 8–12 часов на медленном огне.", composition: "Кости оленьи", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 90, proteinPer100g: 8, fatPer100g: 6, carbsPer100g: 0,
    variants: [{ id: "v13a", label: "1,5 кг", weightGrams: 1500, priceRub: 590, sku: "OL-BONE-1500", onHand: 22, reserved: 0 }] }),
  prod({ id: "p14", slug: "gift-family", name: "Набор «Семейный ужин»", categorySlug: "gifts", shortDescription: "Стейки, фарш и колбаса", description: "Подборка на неделю: медальоны, фарш и варёно-копчёная колбаса в фирменной коробке.", composition: "Оленина различных отрубов", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 135, proteinPer100g: 21, fatPer100g: 6, carbsPer100g: 0, popular: true,
    variants: [{ id: "v14a", label: "набор 2,5 кг", weightGrams: 2500, priceRub: 7490, oldPriceRub: 8600, sku: "OL-GIFT-FAM", onHand: 5, reserved: 0 }] }),
  prod({ id: "p15", slug: "gift-grill", name: "Набор «Гриль»", categorySlug: "gifts", shortDescription: "Стейки и люля-заготовка", description: "Кострец, медальоны и фарш для люля. Всё для выезда на природу.", composition: "Оленина различных отрубов", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 138, proteinPer100g: 21.5, fatPer100g: 6, carbsPer100g: 0,
    variants: [{ id: "v15a", label: "набор 2 кг", weightGrams: 2000, priceRub: 6290, sku: "OL-GIFT-GRILL", onHand: 4, reserved: 0 }] }),
  prod({ id: "p16", slug: "gift-tasting", name: "Набор «Дегустация деликатесов»", categorySlug: "gifts", shortDescription: "Джерки, прошутто, колбаса", description: "Деликатесы одним набором: джерки, прошутто и варёно-копчёная колбаса.", composition: "Оленина, соль, специи", origin: "Производство «Тайга»", shelfLifeDays: 180, storageTemp: "0…+8 °C", kcalPer100g: 270, proteinPer100g: 30, fatPer100g: 15, carbsPer100g: 2,
    variants: [{ id: "v16a", label: "набор 550 г", weightGrams: 550, priceRub: 3490, sku: "OL-GIFT-TASTE", onHand: 11, reserved: 0 }] }),
  prod({ id: "p17", slug: "ribeye-edge", name: "Стейк «Край» толстый", categorySlug: "steaks", shortDescription: "Мраморный отруб с жирком", description: "Тонкий край с жировым прослоем — сочный результат даже при полной прожарке.", composition: "Оленина (тонкий край)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 155, proteinPer100g: 20, fatPer100g: 8, carbsPer100g: 0,
    variants: [{ id: "v17a", label: "500 г", weightGrams: 500, priceRub: 2890, sku: "OL-EDGE-500", onHand: 9, reserved: 0 }] }),
  prod({ id: "p18", slug: "mince-fine", name: "Фарш нежный (мелкий помол)", categorySlug: "ground", shortDescription: "Для пельменей и тефтелей", description: "Двойной помол через мелкую решётку: для пельменей, мантов и нежных тефтелей.", composition: "Оленина (мякоть)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 126, proteinPer100g: 19.5, fatPer100g: 5.2, carbsPer100g: 0,
    variants: [{ id: "v18a", label: "500 г", weightGrams: 500, priceRub: 1350, sku: "OL-MFINE-500", onHand: 2, reserved: 0 }] }),
  prod({ id: "p19", slug: "smoked-ribs", name: "Рёбра копчёные", categorySlug: "sausages", shortDescription: "Горячее копчение", description: "Рёбра горячего копчения с можжевельником. Разогреть в духовке 10 минут.", composition: "Оленина, соль, можжевельник", origin: "Производство «Тайга»", shelfLifeDays: 60, storageTemp: "0…+6 °C", kcalPer100g: 285, proteinPer100g: 15, fatPer100g: 24, carbsPer100g: 0,
    variants: [{ id: "v19a", label: "600 г", weightGrams: 600, priceRub: 1390, sku: "OL-RIBS-600", onHand: 13, reserved: 0 }] }),
  prod({ id: "p20", slug: "kidney", name: "Почки оленьи", categorySlug: "offal", shortDescription: "Для рассольника и паштета", description: "Вымочить в холодной воде 1–2 часа перед готовкой, разрезать и удалить протоки.", composition: "Почки оленьи", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 95, proteinPer100g: 13, fatPer100g: 5, carbsPer100g: 0,
    variants: [{ id: "v20a", label: "400 г", weightGrams: 400, priceRub: 690, sku: "OL-KID-400", onHand: 6, reserved: 0 }] }),
  prod({ id: "p21", slug: "steak-mini", name: "Мини-медальоны для шашлыка", categorySlug: "steaks", shortDescription: "Порционные кусочки на шпажках", description: "Ровные кусочки 4–5 см из вырезки. Маринад из кефира и лука — 2 часа.", composition: "Оленина (вырезка)", origin: "ЯНАО", shelfLifeDays: 180, storageTemp: "−18 °C", kcalPer100g: 136, proteinPer100g: 22, fatPer100g: 5.1, carbsPer100g: 0,
    variants: [{ id: "v21a", label: "700 г", weightGrams: 700, priceRub: 2690, sku: "OL-MINI-700", onHand: 16, reserved: 0 }] })
];

export const REVIEWS: Review[] = [
  { id: "r1", author: "Анна, Москва", text: "Медальоны приехали в термобоксе, ещё холодные. Обжарила по 3 минуты — сочно и без постороннего запаха.", rating: 5, productSlug: "steak-medalion" },
  { id: "r2", author: "Дмитрий, Казань", text: "Фарш постный, котлеты не разваливаются и не сухие. Беру уже третий раз.", rating: 5, productSlug: "ground-venison" },
  { id: "r3", author: "Игорь, Новосибирск", text: "Джерки закончились в первый же вечер. Вкус насыщенный, как копчёное мясо у костра.", rating: 5, productSlug: "jerky" },
  { id: "r4", author: "Мария, Санкт-Петербург", text: "Подарочный набор «Семейный ужин» отправила родителям — упаковано добротно, всё подписано.", rating: 4, productSlug: "gift-family" }
];

export const FAQ_ITEMS: FaqItem[] = [
  { id: "f1", question: "Как вы доставляете замороженное мясо?", answer: "Продукция отправляется в термобоксах с хладагентами. Температура внутри сохраняется до 72 часов; срок зависит от региона и указан при оформлении. При получении проверьте температуру и целостность упаковки." },
  { id: "f2", question: "Чем оленина отличается от говядины по составу?", answer: "Оленина постнее говядины: белка около 20–22 г и жира 5–6 г на 100 г, плюс железо и витамины группы B. Точные значения указаны на карточке каждого товара." },
  { id: "f3", question: "Как хранить после получения?", answer: "Замороженные отрубы — при −18 °C до срока на упаковке. Деликатесы (колбасы, прошутто) — при 0…+8 °C. Размораживать лучше в холодильнике 8–12 часов." },
  { id: "f4", question: "Что делать, если товар пришёл тёплым?", answer: "Не используйте продукт: сфотографируйте упаковку и напишите нам в течение дня — заменим товар или вернём деньги." },
  { id: "f5", question: "Можно ли оплатить при получении?", answer: "Да, доступен наложенный платёж и оплата по счёту для юрлиц, а также онлайн-оплата картой." }
];

export const LEGAL_PAGES: Record<string, { title: string; body: string }> = {
  offer: {
    title: "Публичная оферта",
    body: "Шаблон для проверки юристом. Настоящий документ является публичной офертой. Приобретая товар на сайте, покупатель подтверждает ознакомление с условиями продажи, доставки и возврата. Реквизиты продавца указаны в разделе «Настройки» магазина и дублируются в подвале сайта. Цены указаны в рублях, включая НДС там, где это применимо. Продавец вправе изменять условия с публикацией новой редакции на этой странице."
  },
  privacy: {
    title: "Политика конфиденциальности",
    body: "Шаблон для проверки юристом. Мы обрабатываем имя, телефон, адрес доставки и служебные данные заказа исключительно для исполнения договора купли-продажи. Персональные данные не передаём третьим лицам, кроме служб доставки и платёжных провайдеров в объёме, необходимом для исполнения заказа. Согласие на обработку даётся при оформлении заказа. По запросу на адрес из раздела контактов данные будут предоставлены, исправлены или удалены в сроки по закону."
  },
  delivery: {
    title: "Доставка и возврат",
    body: "Шаблон для проверки юристом. Доставка осуществляется по всей России в термобоксах с хладагентами в срок, указанный для выбранной зоны при оформлении заказа. При получении проверьте целостность упаковки и температуру. Товар надлежащего качества, относящийся к продовольственным товарам, возврату не подлежит; товар ненадлежащего качества заменяется или возвращается с полным возмещением стоимости, включая доставку."
  }
};
