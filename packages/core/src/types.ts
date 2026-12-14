export type OrderStatus =
  | "NEW" | "AWAITING_PAYMENT" | "PAID" | "PACKING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";

export type MovementType = "RECEIPT" | "SALE" | "RESERVE" | "RELEASE" | "WRITE_OFF" | "ADJUSTMENT" | "RETURN";

export interface Variant {
  id: string;
  productId: string;
  label: string;
  weightGrams: number;
  priceRub: number;
  oldPriceRub?: number;
  sku: string;
  onHand: number;
  reserved: number;
  batch?: string;
  expiresAt?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  composition: string;
  origin: string;
  shelfLifeDays: number;
  storageTemp: string;
  kcalPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  carbsPer100g: number;
  popular?: boolean;
  variants: Variant[];
}

export interface Category { slug: string; name: string; description: string; }

export interface PromoCode {
  code: string;
  type: "PERCENT" | "FIXED" | "FREESHIP";
  value: number;
  minOrderRub?: number;
  active: boolean;
  expiresAt?: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  cityExample: string;
  priceRub: number;
  freeFromRub: number;
  etaMinDays: number;
  etaMaxDays: number;
  coldChain: boolean;
}

export interface Review { id: string; author: string; text: string; rating: number; productSlug?: string; }
export interface FaqItem { id: string; question: string; answer: string; }

export interface StockMovement {
  id: string;
  variantId: string;
  type: MovementType;
  qty: number;
  orderId?: string;
  reason?: string;
  batch?: string;
  createdAt: string;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  actor: string;
  action: string;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  meta?: string;
  createdAt: string;
}

export interface OrderLine { variantId: string; productName: string; label: string; qty: number; unitPriceRub: number; }

export interface Order {
  id: string;
  token: string;
  number: string;
  status: OrderStatus;
  lines: OrderLine[];
  subtotalRub: number;
  discountRub: number;
  deliveryRub: number;
  totalRub: number;
  promoCode?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  telegramId?: string;
  address: string;
  deliveryZoneId: string;
  deliveryProvider: string;
  paymentProvider: string;
  paymentId?: string;
  comment?: string;
  marketingConsent?: boolean;
  trackingNumber?: string;
  reservationExpiresAt?: string;
  reservedCommitted: boolean;
  createdAt: string;
  events: OrderEvent[];
}

export interface WaitlistEntry { id: string; variantId: string; phone: string; notified: boolean; createdAt: string; }
export interface LoginCode { token: string; code: string; telegramId?: string; phone?: string; confirmed: boolean; createdAt: string; expiresAt?: string; }

export type SellerMode = "psk" | "self-employed";
export type PaymentMode = "demo" | "yookassa";

export interface Settings {
  brand: string;
  legalName: string;
  inn: string;
  ogrn: string;
  kpp: string;
  okpo: string;
  chairman: string;
  sellerMode: SellerMode;
  address: string;
  phone: string;
  email: string;
  freeShippingFromRub: number;
  reservationTtlMinutes: number;
  lowStockThreshold: number;
  yandexMetrikaId: string;
  googleAnalyticsId: string;
  // Social links (RU platforms only; empty = block hidden)
  socialVk: string;
  socialTelegramChannel: string;
  socialTelegramBot: string;
  socialMax: string;
  socialDzen: string;
  socialRutube: string;
  // Payments
  paymentMode: PaymentMode;
  yookassaShopId: string;
  yookassaSecretKey: string;
  // Cold-chain shipping tariffs (configurable in /admin)
  shippingBoxRub: number;
  shippingPerKgRub: number;
  // HoReCa wholesale tiers (configurable in /admin)
  wholesaleMinKg: number;
  wholesaleTier1Percent: number;
  wholesaleTier2Percent: number;
  wholesaleTier3Percent: number;
  /** Pilot mode: selling only in Vorkuta (local launch, small batches). */
  localPilot: boolean;
}

export interface PickupPoint {
  id: string;
  city: string;
  name: string;
  address: string;
  note?: string;
  active: boolean;
  sort: number;
}

export interface HorecaLead {
  id: string;
  number: string;
  token: string;
  companyName: string;
  inn: string;
  city: string;
  contactName: string;
  phone: string;
  email?: string;
  estimatedWeightKg: number;
  cuts?: string;
  comment?: string;
  discountPercent: number;
  status: "NEW" | "CONTACTED" | "INVOICED" | "CLOSED";
  createdAt: string;
}
