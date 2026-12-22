import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AdminAuthRecord,
  CheckoutPaymentMethod,
  Coupon,
  OrderItem,
  OrderStatus,
  PublicCouponSummary,
  PublicStorePayload,
  ShippingCountry,
  StoreDB,
  StoreOrder,
  StoreProduct,
  StoreSettings,
} from './storeSchema';

const DB_FILE_PATH_REL = 'data/store-db.json';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface GithubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

function getGithubConfig(): GithubConfig | null {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const owner = (process.env.GITHUB_OWNER || '').trim();
  const repo = (process.env.GITHUB_REPO || '').trim();
  const branch = (process.env.GITHUB_BRANCH || 'main').trim() || 'main';
  if (!token || !owner || !repo) return null;
  return { token, owner, repo, branch };
}

export function getStorageMode(): 'github' | 'local' {
  return getGithubConfig() ? 'github' : 'local';
}

function getLocalDbPath(): string {
  const baseDir = path.resolve(process.cwd(), 'data');
  const resolved = path.resolve(baseDir, 'store-db.json');
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid database path');
  }
  return resolved;
}

function normalizeDb(raw: Partial<StoreDB>): StoreDB {
  const fallback = readBundledSeedSync();
  return {
    version: Number(raw.version) || 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    settings: {
      ...fallback.settings,
      ...(raw.settings || {}),
      social: {
        ...fallback.settings.social,
        ...(raw.settings?.social || {}),
      },
      payment: {
        ...fallback.settings.payment,
        ...(raw.settings?.payment || {}),
      },
      shippingCountries: Array.isArray(raw.settings?.shippingCountries)
        ? raw.settings!.shippingCountries
        : fallback.settings.shippingCountries,
      categories: Array.isArray(raw.settings?.categories)
        ? raw.settings!.categories.map((c) => String(c || '').trim()).filter(Boolean)
        : fallback.settings.categories,
      faqs: Array.isArray(raw.settings?.faqs) ? raw.settings!.faqs : fallback.settings.faqs,
    },
    products: Array.isArray(raw.products) ? raw.products : fallback.products,
    coupons: Array.isArray(raw.coupons) ? raw.coupons : fallback.coupons,
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    adminAuth: raw.adminAuth,
  };
}

let cachedSeed: StoreDB | null = null;
function readBundledSeedSync(): StoreDB {
  if (cachedSeed) return JSON.parse(JSON.stringify(cachedSeed)) as StoreDB;
  const p = getLocalDbPath();
  if (fs.existsSync(p)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8')) as StoreDB;
      cachedSeed = parsed;
      return JSON.parse(JSON.stringify(parsed)) as StoreDB;
    } catch {
      // Fallback object below
    }
  }
  const minimal: StoreDB = {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: {
      brandName: 'مصطفى ماجك',
      tagline: 'بيت الألعاب السحرية والخدع البصرية',
      logoUrl: '/src/assets/images/mostafa_magic_logo_1797650809862.jpg',
      heroImageUrl: '/src/assets/images/magic_hero_stage_1797953545185.jpg',
      heroKicker: 'إصدارات المسرح وخفة اليد',
      heroTitle: 'أدوات الخداع التي تصنع دهشة لا تُنسى',
      heroSubtitle: 'أوراق لعب مذهبة، أدوات خفة يد، قراءة أفكار، ومقالب احترافية.',
      heroCtaText: 'تصفح المنتجات',
      announcementEnabled: false,
      announcementText: '',
      currency: 'EGP',
      currencyLabel: 'ج.م',
      freeShippingThreshold: 1500,
      defaultShippingFee: 75,
      handlingFee: 0,
      contactPhone: '',
      contactEmail: '',
      contactAddress: '',
      workingHours: '',
      aboutTitle: 'عن مصطفى ماجك',
      aboutBody: '',
      magicIntroEnabled: true,
      social: {
        instagram: '',
        tiktok: '',
        youtube: '',
        facebook: '',
        whatsapp: '',
        telegram: '',
      },
      payment: {
        cashWalletNumber: '',
        cashWalletLabel: 'فودافون كاش',
        instapayHandle: '',
        bankDetails: '',
        instructions: '',
        allowCod: true,
        allowCashWallet: true,
        allowInstapay: true,
        allowBankTransfer: true,
      },
      shippingCountries: [
        {
          id: 'eg',
          name: 'مصر',
          code: 'EG',
          fee: 65,
          estimatedDays: '2 - 4 أيام عمل',
          codAllowed: true,
          enabled: true,
        },
      ],
      categories: ['أوراق لعب', 'خفة يد', 'خدع بصرية', 'مقالب', 'قراءة أفكار', 'مجموعات كاملة'],
      faqs: [],
    },
    products: [],
    coupons: [],
    orders: [],
  };
  return minimal;
}

interface LoadedDb {
  db: StoreDB;
  sha?: string;
  mode: 'github' | 'local';
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'MostafaMagic-Store',
  };
}

export async function loadDb(): Promise<LoadedDb> {
  const gh = getGithubConfig();
  if (gh) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${DB_FILE_PATH_REL}?ref=${encodeURIComponent(gh.branch)}`;
    const res = await fetch(apiUrl, {
      method: 'GET',
      headers: githubHeaders(gh.token),
      cache: 'no-store',
    });

    if (res.status === 404) {
      const seed = readBundledSeedSync();
      return { db: seed, sha: undefined, mode: 'github' };
    }

    if (!res.ok) {
      throw new Error(`GitHub read failed (${res.status})`);
    }

    const json = (await res.json()) as { content?: string; sha?: string; encoding?: string };
    const decoded = Buffer.from((json.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as Partial<StoreDB>;
    return { db: normalizeDb(parsed), sha: json.sha, mode: 'github' };
  }

  const p = getLocalDbPath();
  if (!fs.existsSync(p)) {
    const seed = readBundledSeedSync();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(seed, null, 2), 'utf8');
    return { db: seed, mode: 'local' };
  }
  const parsed = JSON.parse(fs.readFileSync(p, 'utf8')) as Partial<StoreDB>;
  return { db: normalizeDb(parsed), mode: 'local' };
}

export async function saveDb(db: StoreDB, sha?: string, commitMessage = 'Update store database'): Promise<void> {
  const nextDb: StoreDB = {
    ...db,
    updatedAt: new Date().toISOString(),
  };
  const payloadText = JSON.stringify(nextDb, null, 2);

  const gh = getGithubConfig();
  if (gh) {
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/contents/${DB_FILE_PATH_REL}`;
    const body: Record<string, unknown> = {
      message: commitMessage,
      content: Buffer.from(payloadText, 'utf8').toString('base64'),
      branch: gh.branch,
    };
    if (sha) body.sha = sha;

    const res = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        ...githubHeaders(gh.token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (res.status === 409) {
      throw new ConflictError('Database conflict on GitHub, please retry');
    }
    if (!res.ok) {
      throw new Error(`GitHub write failed (${res.status})`);
    }
    return;
  }

  const p = getLocalDbPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, payloadText, 'utf8');
}

class ConflictError extends Error {}

export async function mutateDb<T>(
  mutator: (db: StoreDB) => T | Promise<T>,
  commitMessage = 'Update store database'
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const loaded = await loadDb();
    const result = await mutator(loaded.db);
    try {
      await saveDb(loaded.db, loaded.sha, commitMessage);
      return result;
    } catch (err) {
      if (err instanceof ConflictError && attempt < 2) continue;
      throw err;
    }
  }
  throw new Error('Could not save database after retries');
}

export function sanitizeUrl(raw: unknown, allowDataImage = false): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp);base64,[a-zA-Z0-9+/=]+$/.test(val)) {
    return val.length <= 2_500_000 ? val : '';
  }
  try {
    const u = new URL(val);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

export function toPublicStore(db: StoreDB, mode: 'github' | 'local'): PublicStorePayload {
  return {
    settings: db.settings,
    products: db.products.filter((p) => p.active !== false),
    storageMode: mode,
  };
}

export function toSafeAdminExport(db: StoreDB): Omit<StoreDB, 'adminAuth'> {
  const { adminAuth: _omitted, ...safe } = db;
  return safe;
}

export function getProductTotalStock(product: StoreProduct): number {
  if (product.hasColors && Array.isArray(product.colors) && product.colors.length > 0) {
    return product.colors.reduce((sum, c) => sum + Math.max(0, Number(c.stock) || 0), 0);
  }
  return Math.max(0, Number(product.stock) || 0);
}

// --- Password & Session Security ---

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(db: StoreDB): string {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length >= 16) return envSecret;
  return db.adminAuth?.sessionSecret || EPHEMERAL_FALLBACK_SECRET;
}

export function isEnvPasswordConfigured(): boolean {
  return Boolean((process.env.ADMIN_PASSWORD || '').trim());
}

export function getAuthSetupState(db: StoreDB): {
  needsSetup: boolean;
  envManaged: boolean;
  usernameHint?: string;
} {
  if (isEnvPasswordConfigured()) {
    return {
      needsSetup: false,
      envManaged: true,
      usernameHint: (process.env.ADMIN_USERNAME || 'admin').trim(),
    };
  }
  const hasSaved = Boolean(db.adminAuth?.passwordHash && db.adminAuth?.salt && db.adminAuth?.username);
  return {
    needsSetup: !hasSaved,
    envManaged: false,
    usernameHint: hasSaved ? db.adminAuth?.username : undefined,
  };
}

export function issueSessionToken(username: string, db: StoreDB): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      iat: Date.now(),
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret(db))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(authHeader: string | undefined, db: StoreDB): { username: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto
    .createHmac('sha256', getSigningSecret(db))
    .update(payload)
    .digest('base64url');
  if (!safeEqualHex(sig, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!data.sub || !data.exp || Date.now() > data.exp) return null;
    return { username: data.sub };
  } catch {
    return null;
  }
}

export function verifyAdminCredentials(db: StoreDB, username: string, password: string): boolean {
  const cleanUser = username.trim();
  if (!cleanUser || !password) return false;

  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    const envUser = (process.env.ADMIN_USERNAME || 'admin').trim();
    return safeEqualText(cleanUser.toLowerCase(), envUser.toLowerCase()) && safeEqualText(password, envPass);
  }

  const saved = db.adminAuth;
  if (!saved || !saved.passwordHash || !saved.salt) return false;
  const computed = hashPassword(password, saved.salt);
  return (
    safeEqualText(cleanUser.toLowerCase(), saved.username.toLowerCase()) &&
    safeEqualHex(computed, saved.passwordHash)
  );
}

export function createAdminAuthRecord(username: string, password: string): AdminAuthRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username: username.trim(),
    salt,
    passwordHash: hashPassword(password, salt),
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    updatedAt: new Date().toISOString(),
  };
}

// --- Shipping, Coupon & Order Pricing ---

export function findShippingCountry(settings: StoreSettings, countryCode: string): ShippingCountry | null {
  const code = countryCode.trim().toUpperCase();
  return (
    settings.shippingCountries.find((c) => c.enabled && c.code.toUpperCase() === code) || null
  );
}

export function evaluateCoupon(
  coupons: Coupon[],
  rawCode: string | undefined,
  subtotal: number
): { coupon: Coupon | null; discount: number; error?: string } {
  const clean = (rawCode || '').trim().toUpperCase();
  if (!clean) return { coupon: null, discount: 0 };

  const match = coupons.find((c) => c.active && c.code.toUpperCase() === clean);
  if (!match) return { coupon: null, discount: 0, error: 'كود الخصم غير صالح أو منتهي' };

  if (match.expiresAt && match.expiresAt < new Date().toISOString().slice(0, 10)) {
    return { coupon: null, discount: 0, error: 'انتهت صلاحية كود الخصم' };
  }
  if (subtotal < (Number(match.minSubtotal) || 0)) {
    return {
      coupon: null,
      discount: 0,
      error: `الحد الأدنى لاستخدام الكود هو ${match.minSubtotal}`,
    };
  }

  const rawDiscount =
    match.type === 'percent'
      ? Math.round((subtotal * Math.min(100, Math.max(0, match.value))) / 100)
      : Math.max(0, Number(match.value) || 0);
  const discount = Math.min(subtotal, rawDiscount);
  return { coupon: match, discount };
}

export function toPublicCoupon(c: Coupon): PublicCouponSummary {
  return {
    code: c.code,
    type: c.type,
    value: c.value,
    minSubtotal: c.minSubtotal,
  };
}

export function computeShippingFee(
  settings: StoreSettings,
  country: ShippingCountry | null,
  subtotalAfterDiscount: number
): number {
  const isEgypt = country?.code.toUpperCase() === 'EG';
  if (
    isEgypt &&
    settings.freeShippingThreshold > 0 &&
    subtotalAfterDiscount >= settings.freeShippingThreshold
  ) {
    return 0;
  }
  return Math.max(0, Number(country ? country.fee : settings.defaultShippingFee) || 0);
}

export interface CreateOrderInput {
  customerName?: unknown;
  customerPhone?: unknown;
  customerEmail?: unknown;
  countryCode?: unknown;
  city?: unknown;
  address?: unknown;
  notes?: unknown;
  paymentMethod?: unknown;
  transferReference?: unknown;
  couponCode?: unknown;
  items?: unknown;
}

export function buildAndApplyOrder(db: StoreDB, input: CreateOrderInput): StoreOrder {
  const customerName = String(input.customerName || '').trim().slice(0, 120);
  const customerPhone = String(input.customerPhone || '').trim().slice(0, 40);
  const customerEmail = String(input.customerEmail || '').trim().slice(0, 120);
  const countryCode = String(input.countryCode || '').trim().toUpperCase().slice(0, 10);
  const city = String(input.city || '').trim().slice(0, 100);
  const address = String(input.address || '').trim().slice(0, 400);
  const notes = String(input.notes || '').trim().slice(0, 500);
  const transferReference = String(input.transferReference || '').trim().slice(0, 100);
  const paymentMethod = String(input.paymentMethod || '') as CheckoutPaymentMethod;

  if (customerName.length < 2) throw new ValidationError('يرجى كتابة الاسم الكامل');
  if (customerPhone.replace(/\D/g, '').length < 8) {
    throw new ValidationError('يرجى كتابة رقم هاتف صحيح');
  }
  if (!countryCode) throw new ValidationError('يرجى اختيار البلد');
  if (city.length < 2) throw new ValidationError('يرجى كتابة المحافظة أو المدينة');
  if (address.length < 5) throw new ValidationError('يرجى كتابة العنوان بالتفصيل');

  const country = findShippingCountry(db.settings, countryCode);
  if (!country) throw new ValidationError('الشحن غير متاح حالياً للبلد المختار');

  const validMethods: CheckoutPaymentMethod[] = ['cash_wallet', 'instapay', 'bank_transfer', 'cod'];
  if (!validMethods.includes(paymentMethod)) {
    throw new ValidationError('وسيلة الدفع غير صالحة');
  }
  if (paymentMethod === 'cod' && (!db.settings.payment.allowCod || !country.codAllowed)) {
    throw new ValidationError('الدفع عند الاستلام غير متاح لهذا البلد');
  }
  if (paymentMethod === 'cash_wallet' && !db.settings.payment.allowCashWallet) {
    throw new ValidationError('التحويل عبر المحفظة الإلكترونية غير مفعل حالياً');
  }
  if (paymentMethod === 'instapay' && !db.settings.payment.allowInstapay) {
    throw new ValidationError('التحويل عبر انستاباي غير مفعل حالياً');
  }
  if (paymentMethod === 'bank_transfer' && !db.settings.payment.allowBankTransfer) {
    throw new ValidationError('التحويل البنكي غير مفعل حالياً');
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ValidationError('السلة فارغة');
  }

  const orderItems: OrderItem[] = [];
  for (const rawItem of input.items.slice(0, 50)) {
    const obj = rawItem as { productId?: unknown; colorId?: unknown; quantity?: unknown };
    const productId = String(obj.productId || '').trim();
    const colorId = obj.colorId ? String(obj.colorId).trim() : undefined;
    const qty = Math.floor(Number(obj.quantity) || 0);
    if (!productId || qty <= 0 || qty > 100) {
      throw new ValidationError('بيانات أحد المنتجات في السلة غير صالحة');
    }

    const prod = db.products.find((p) => p.id === productId && p.active !== false);
    if (!prod) throw new ValidationError('أحد المنتجات غير متوفر حالياً');

    let colorName: string | undefined;
    let colorHex: string | undefined;
    let resolvedColorId: string | undefined;

    if (prod.hasColors && prod.colors.length > 0) {
      const col = prod.colors.find((c) => c.id === colorId);
      if (!col) {
        throw new ValidationError(`يرجى اختيار لون للمنتج: ${prod.name}`);
      }
      if (col.stock < qty) {
        throw new ValidationError(`الكمية المتاحة من "${prod.name} (${col.name})" هي ${col.stock} فقط`);
      }
      col.stock -= qty;
      prod.stock = getProductTotalStock(prod);
      resolvedColorId = col.id;
      colorName = col.name;
      colorHex = col.hex;
    } else {
      if (prod.stock < qty) {
        throw new ValidationError(`الكمية المتاحة من "${prod.name}" هي ${prod.stock} فقط`);
      }
      prod.stock -= qty;
    }

    const unitPrice = Math.max(0, Number(prod.price) || 0);
    orderItems.push({
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      image: prod.images[0] || '',
      colorId: resolvedColorId,
      colorName,
      colorHex,
      quantity: qty,
      unitPrice,
      lineTotal: unitPrice * qty,
    });
  }

  const subtotal = orderItems.reduce((s, item) => s + item.lineTotal, 0);
  const couponRes = evaluateCoupon(db.coupons, String(input.couponCode || ''), subtotal);
  if (input.couponCode && String(input.couponCode).trim() && couponRes.error) {
    throw new ValidationError(couponRes.error);
  }
  const discount = couponRes.discount;
  const shippingFee = computeShippingFee(db.settings, country, subtotal - discount);
  const handlingFee = Math.max(0, Number(db.settings.handlingFee) || 0);
  const total = Math.max(0, subtotal - discount + shippingFee + handlingFee);

  const nextNum = 1001 + db.orders.length;
  const suffix = crypto.randomInt(10, 99);
  const orderNumber = `MM-${nextNum}${suffix}`;
  const now = new Date().toISOString();

  const order: StoreOrder = {
    id: `ord_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    orderNumber,
    customerName,
    customerPhone,
    customerEmail: customerEmail || undefined,
    countryCode: country.code,
    countryName: country.name,
    city,
    address,
    notes: notes || undefined,
    paymentMethod,
    transferReference: transferReference || undefined,
    couponCode: couponRes.coupon?.code,
    items: orderItems,
    subtotal,
    discount,
    shippingFee,
    handlingFee,
    total,
    currency: db.settings.currencyLabel || 'ج.م',
    status: 'قيد المراجعة',
    stockDeducted: true,
    stockRestored: false,
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  return order;
}

export function applyOrderStatusTransition(
  db: StoreDB,
  order: StoreOrder,
  nextStatus: OrderStatus,
  trackingNote?: string
): void {
  const prevStatus = order.status;
  order.status = nextStatus;
  if (typeof trackingNote === 'string') {
    order.trackingNote = trackingNote.trim().slice(0, 300);
  }
  order.updatedAt = new Date().toISOString();

  // Restore stock once when transitioning to returned
  if (nextStatus === 'مرتجع' && order.stockDeducted && !order.stockRestored) {
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (!prod) continue;
      if (item.colorId && prod.hasColors) {
        const col = prod.colors.find((c) => c.id === item.colorId);
        if (col) col.stock += item.quantity;
        prod.stock = getProductTotalStock(prod);
      } else {
        prod.stock += item.quantity;
      }
    }
    order.stockRestored = true;
  }

  // Re-deduct if moved back out of returned
  if (prevStatus === 'مرتجع' && nextStatus !== 'مرتجع' && order.stockRestored) {
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (!prod) continue;
      if (item.colorId && prod.hasColors) {
        const col = prod.colors.find((c) => c.id === item.colorId);
        if (col) col.stock = Math.max(0, col.stock - item.quantity);
        prod.stock = getProductTotalStock(prod);
      } else {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    }
    order.stockRestored = false;
  }
}

export function sanitizeProductInput(raw: Record<string, unknown>, existing?: StoreProduct): StoreProduct {
  const name = String(raw.name || existing?.name || '').trim().slice(0, 140);
  if (!name) throw new ValidationError('اسم المنتج مطلوب');

  const rawSlug = String(raw.slug || existing?.slug || name)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  const slug = rawSlug || `item-${Date.now().toString(36)}`;

  const images = Array.isArray(raw.images)
    ? raw.images.map((u) => sanitizeUrl(u, true)).filter(Boolean).slice(0, 8)
    : existing?.images || [];

  const hasColors = Boolean(raw.hasColors);
  const colors = hasColors && Array.isArray(raw.colors)
    ? raw.colors
        .map((c) => {
          const co = c as Record<string, unknown>;
          const cname = String(co.name || '').trim().slice(0, 40);
          if (!cname) return null;
          const rawHex = String(co.hex || '#C9A44C').trim();
          const hex = /^#[0-9a-fA-F]{6}$/.test(rawHex) ? rawHex : '#C9A44C';
          return {
            id: String(co.id || `col_${crypto.randomBytes(3).toString('hex')}`).trim(),
            name: cname,
            hex,
            stock: Math.max(0, Math.floor(Number(co.stock) || 0)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    : [];

  const computedStock = hasColors && colors.length > 0
    ? colors.reduce((s, c) => s + c.stock, 0)
    : Math.max(0, Math.floor(Number(raw.stock) || 0));

  const compareAt = Number(raw.compareAtPrice);
  const whatsIncluded = Array.isArray(raw.whatsIncluded)
    ? raw.whatsIncluded.map((x) => String(x || '').trim().slice(0, 160)).filter(Boolean).slice(0, 20)
    : existing?.whatsIncluded || [];

  return {
    id: existing?.id || `prod_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
    slug,
    name,
    subtitle: String(raw.subtitle || '').trim().slice(0, 160),
    category: String(raw.category || existing?.category || 'أوراق لعب').trim().slice(0, 60) || 'عام',
    difficulty: (String(raw.difficulty || existing?.difficulty || 'متوسط') as StoreProduct['difficulty']),
    price: Math.max(0, Number(raw.price) || 0),
    compareAtPrice: Number.isFinite(compareAt) && compareAt > 0 ? compareAt : undefined,
    images,
    videoUrl: sanitizeUrl(raw.videoUrl) || undefined,
    shortDescription: String(raw.shortDescription || '').trim().slice(0, 320),
    fullDescription: String(raw.fullDescription || '').trim().slice(0, 4000),
    whatsIncluded,
    stock: computedStock,
    hasColors,
    colors,
    featured: Boolean(raw.featured),
    active: raw.active !== false,
    sku: String(raw.sku || existing?.sku || `MM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`).trim().slice(0, 40),
    weightGrams: Number(raw.weightGrams) > 0 ? Math.round(Number(raw.weightGrams)) : undefined,
    performanceTime: String(raw.performanceTime || '').trim().slice(0, 60) || undefined,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };
}

export function sanitizeSettingsPatch(current: StoreSettings, raw: Record<string, unknown>): StoreSettings {
  const socialRaw = (raw.social || {}) as Record<string, unknown>;
  const paymentRaw = (raw.payment || {}) as Record<string, unknown>;

  const shippingCountries: ShippingCountry[] = Array.isArray(raw.shippingCountries)
    ? raw.shippingCountries
        .map((c) => {
          const co = c as Record<string, unknown>;
          const name = String(co.name || '').trim().slice(0, 80);
          const code = String(co.code || '').trim().toUpperCase().slice(0, 10);
          if (!name || !code) return null;
          return {
            id: String(co.id || code.toLowerCase()).trim(),
            name,
            code,
            fee: Math.max(0, Number(co.fee) || 0),
            estimatedDays: String(co.estimatedDays || '3 - 7 أيام عمل').trim().slice(0, 60),
            codAllowed: Boolean(co.codAllowed),
            enabled: co.enabled !== false,
          };
        })
        .filter((x): x is ShippingCountry => Boolean(x))
    : current.shippingCountries;

  const faqs = Array.isArray(raw.faqs)
    ? raw.faqs
        .map((f) => {
          const fo = f as Record<string, unknown>;
          const q = String(fo.question || '').trim().slice(0, 220);
          const a = String(fo.answer || '').trim().slice(0, 800);
          if (!q || !a) return null;
          return { id: String(fo.id || `faq_${crypto.randomBytes(2).toString('hex')}`), question: q, answer: a };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    : current.faqs;

  return {
    brandName: String(raw.brandName ?? current.brandName).trim().slice(0, 80) || current.brandName,
    tagline: String(raw.tagline ?? current.tagline).trim().slice(0, 160),
    logoUrl: raw.logoUrl !== undefined ? sanitizeUrl(raw.logoUrl, true) || current.logoUrl : current.logoUrl,
    heroImageUrl: raw.heroImageUrl !== undefined ? sanitizeUrl(raw.heroImageUrl, true) || current.heroImageUrl : current.heroImageUrl,
    heroKicker: String(raw.heroKicker ?? current.heroKicker).trim().slice(0, 80),
    heroTitle: String(raw.heroTitle ?? current.heroTitle).trim().slice(0, 140),
    heroSubtitle: String(raw.heroSubtitle ?? current.heroSubtitle).trim().slice(0, 400),
    heroCtaText: String(raw.heroCtaText ?? current.heroCtaText).trim().slice(0, 40),
    announcementEnabled: raw.announcementEnabled !== undefined ? Boolean(raw.announcementEnabled) : current.announcementEnabled,
    announcementText: String(raw.announcementText ?? current.announcementText).trim().slice(0, 220),
    currency: String(raw.currency ?? current.currency).trim().slice(0, 10) || 'EGP',
    currencyLabel: String(raw.currencyLabel ?? current.currencyLabel).trim().slice(0, 12) || 'ج.م',
    freeShippingThreshold: Math.max(0, Number(raw.freeShippingThreshold ?? current.freeShippingThreshold) || 0),
    defaultShippingFee: Math.max(0, Number(raw.defaultShippingFee ?? current.defaultShippingFee) || 0),
    handlingFee: Math.max(0, Number(raw.handlingFee ?? current.handlingFee) || 0),
    contactPhone: String(raw.contactPhone ?? current.contactPhone).trim().slice(0, 40),
    contactEmail: String(raw.contactEmail ?? current.contactEmail).trim().slice(0, 120),
    contactAddress: String(raw.contactAddress ?? current.contactAddress).trim().slice(0, 200),
    workingHours: String(raw.workingHours ?? current.workingHours).trim().slice(0, 120),
    aboutTitle: String(raw.aboutTitle ?? current.aboutTitle).trim().slice(0, 120),
    aboutBody: String(raw.aboutBody ?? current.aboutBody).trim().slice(0, 2000),
    magicIntroEnabled: raw.magicIntroEnabled !== undefined ? Boolean(raw.magicIntroEnabled) : current.magicIntroEnabled,
    social: {
      instagram: raw.social ? sanitizeUrl(socialRaw.instagram) : current.social.instagram,
      tiktok: raw.social ? sanitizeUrl(socialRaw.tiktok) : current.social.tiktok,
      youtube: raw.social ? sanitizeUrl(socialRaw.youtube) : current.social.youtube,
      facebook: raw.social ? sanitizeUrl(socialRaw.facebook) : current.social.facebook,
      whatsapp: raw.social ? String(socialRaw.whatsapp || '').replace(/[^\d]/g, '').slice(0, 20) : current.social.whatsapp,
      telegram: raw.social ? sanitizeUrl(socialRaw.telegram) : current.social.telegram,
    },
    payment: {
      cashWalletNumber: raw.payment ? String(paymentRaw.cashWalletNumber || '').trim().slice(0, 40) : current.payment.cashWalletNumber,
      cashWalletLabel: raw.payment ? String(paymentRaw.cashWalletLabel || 'فودافون كاش').trim().slice(0, 60) : current.payment.cashWalletLabel,
      instapayHandle: raw.payment ? String(paymentRaw.instapayHandle || '').trim().slice(0, 100) : current.payment.instapayHandle,
      bankDetails: raw.payment ? String(paymentRaw.bankDetails || '').trim().slice(0, 300) : current.payment.bankDetails,
      instructions: raw.payment ? String(paymentRaw.instructions || '').trim().slice(0, 400) : current.payment.instructions,
      allowCod: raw.payment ? Boolean(paymentRaw.allowCod) : current.payment.allowCod,
      allowCashWallet: raw.payment ? Boolean(paymentRaw.allowCashWallet) : current.payment.allowCashWallet,
      allowInstapay: raw.payment ? Boolean(paymentRaw.allowInstapay) : current.payment.allowInstapay,
      allowBankTransfer: raw.payment ? Boolean(paymentRaw.allowBankTransfer) : current.payment.allowBankTransfer,
    },
    shippingCountries,
    categories: Array.isArray(raw.categories)
      ? Array.from(
          new Set(
            raw.categories
              .map((c) => String(c || '').trim().slice(0, 60))
              .filter(Boolean)
          )
        )
      : current.categories,
    faqs,
  };
}

export class ValidationError extends Error {
  status = 400;
}
