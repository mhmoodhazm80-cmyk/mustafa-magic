export type ProductCategory = string;

export type DifficultyLevel = 'مبتدئ' | 'متوسط' | 'محترف';

export type OrderStatus =
  | 'قيد المراجعة'
  | 'جاري التجهيز'
  | 'تم الشحن'
  | 'تم التسليم'
  | 'مرتجع';

export type CheckoutPaymentMethod =
  | 'cash_wallet'
  | 'instapay'
  | 'bank_transfer'
  | 'cod';

export interface ProductColorVariant {
  id: string;
  name: string;
  hex: string;
  stock: number;
}

export interface StoreProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  difficulty: DifficultyLevel;
  price: number;
  compareAtPrice?: number;
  images: string[];
  videoUrl?: string;
  shortDescription: string;
  fullDescription: string;
  whatsIncluded: string[];
  stock: number;
  hasColors: boolean;
  colors: ProductColorVariant[];
  featured: boolean;
  active: boolean;
  sku: string;
  weightGrams?: number;
  performanceTime?: string;
  createdAt: string;
}

export interface ShippingCountry {
  id: string;
  name: string;
  code: string;
  fee: number;
  estimatedDays: string;
  codAllowed: boolean;
  enabled: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  active: boolean;
  expiresAt?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SocialLinks {
  instagram: string;
  tiktok: string;
  youtube: string;
  facebook: string;
  whatsapp: string;
  telegram: string;
}

export interface PaymentConfig {
  cashWalletNumber: string;
  cashWalletLabel: string;
  instapayHandle: string;
  bankDetails: string;
  instructions: string;
  allowCod: boolean;
  allowCashWallet: boolean;
  allowInstapay: boolean;
  allowBankTransfer: boolean;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  logoUrl: string;
  heroImageUrl: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  announcementEnabled: boolean;
  announcementText: string;
  currency: string;
  currencyLabel: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  handlingFee: number;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  workingHours: string;
  aboutTitle: string;
  aboutBody: string;
  magicIntroEnabled: boolean;
  social: SocialLinks;
  payment: PaymentConfig;
  shippingCountries: ShippingCountry[];
  categories: string[];
  faqs: FaqItem[];
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  image: string;
  colorId?: string;
  colorName?: string;
  colorHex?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface StoreOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  countryCode: string;
  countryName: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: CheckoutPaymentMethod;
  transferReference?: string;
  couponCode?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  handlingFee: number;
  total: number;
  currency: string;
  status: OrderStatus;
  trackingNote?: string;
  stockDeducted: boolean;
  stockRestored?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuthRecord {
  username: string;
  passwordHash: string;
  salt: string;
  sessionSecret: string;
  updatedAt: string;
}

export interface StoreDB {
  version: number;
  updatedAt: string;
  settings: StoreSettings;
  products: StoreProduct[];
  coupons: Coupon[];
  orders: StoreOrder[];
  adminAuth?: AdminAuthRecord;
}

export interface PublicCouponSummary {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
}

export interface PublicStorePayload {
  settings: StoreSettings;
  products: StoreProduct[];
  storageMode: 'github' | 'local';
}

export interface CartItem {
  productId: string;
  colorId?: string;
  quantity: number;
}
