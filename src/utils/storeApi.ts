import type {
  Coupon,
  OrderStatus,
  PublicCouponSummary,
  PublicStorePayload,
  StoreDB,
  StoreOrder,
  StoreProduct,
  StoreSettings,
} from '../../lib/storeSchema';

export interface AuthSessionState {
  authenticated: boolean;
  username: string | null;
  needsSetup: boolean;
  envManaged: boolean;
  usernameHint: string | null;
  storageMode: 'github' | 'local';
}

export interface AdminDashboardData extends Omit<StoreDB, 'adminAuth'> {
  storageInfo: {
    mode: 'github' | 'local';
    repo: string | null;
    branch: string | null;
  };
}

export interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  countryName: string;
  city: string;
  items: StoreOrder['items'];
  subtotal: number;
  discount: number;
  shippingFee: number;
  handlingFee: number;
  total: number;
  currency: string;
  paymentMethod: StoreOrder['paymentMethod'];
  trackingNote?: string;
  createdAt: string;
  updatedAt: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error('تعذر قراءة استجابة الخادم');
  }
  if (!res.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'حدث خطأ غير متوقع');
  }
  return payload as T;
}

export async function fetchPublicStore(): Promise<PublicStorePayload> {
  const res = await fetch('/api/store', { cache: 'no-store' });
  return parseJsonOrThrow<PublicStorePayload>(res);
}

export async function validateCouponCode(
  code: string,
  subtotal: number
): Promise<{ coupon: PublicCouponSummary; discount: number }> {
  const params = new URLSearchParams({
    coupon: code.trim(),
    subtotal: String(subtotal),
  });
  const res = await fetch(`/api/store?${params.toString()}`, { cache: 'no-store' });
  return parseJsonOrThrow<{ coupon: PublicCouponSummary; discount: number }>(res);
}

export async function createCustomerOrder(input: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  countryCode: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: StoreOrder['paymentMethod'];
  transferReference?: string;
  couponCode?: string;
  items: Array<{ productId: string; colorId?: string; quantity: number }>;
}): Promise<{ order: StoreOrder }> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJsonOrThrow<{ order: StoreOrder }>(res);
}

export async function trackCustomerOrder(
  orderNumber: string,
  phone: string
): Promise<{ order: TrackedOrder }> {
  const params = new URLSearchParams({
    orderNumber: orderNumber.trim(),
    phone: phone.trim(),
  });
  const res = await fetch(`/api/orders?${params.toString()}`, { cache: 'no-store' });
  return parseJsonOrThrow<{ order: TrackedOrder }>(res);
}

export async function fetchAuthState(token: string | null): Promise<AuthSessionState> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch('/api/auth', { headers, cache: 'no-store' });
  return parseJsonOrThrow<AuthSessionState>(res);
}

export async function setupAdminAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; token: string; username: string }> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'setup', username, password }),
  });
  return parseJsonOrThrow(res);
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ ok: boolean; token: string; username: string }> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', username, password }),
  });
  return parseJsonOrThrow(res);
}

export async function changeAdminCredentials(
  token: string,
  input: { currentPassword: string; newUsername: string; newPassword?: string }
): Promise<{ ok: boolean; token: string; username: string }> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'change_credentials', ...input }),
  });
  return parseJsonOrThrow(res);
}

export async function fetchAdminData(token: string): Promise<AdminDashboardData> {
  const res = await fetch('/api/admin', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return parseJsonOrThrow<AdminDashboardData>(res);
}

async function adminMutate<T>(token: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/admin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  return parseJsonOrThrow<T>(res);
}

export function adminSaveProduct(token: string, product: Partial<StoreProduct>) {
  return adminMutate<{ ok: boolean; products: StoreProduct[] }>(token, {
    action: 'save_product',
    product,
  });
}

export function adminDeleteProduct(token: string, id: string) {
  return adminMutate<{ ok: boolean; products: StoreProduct[] }>(token, {
    action: 'delete_product',
    id,
  });
}

export function adminSaveSettings(token: string, settings: StoreSettings) {
  return adminMutate<{ ok: boolean; settings: StoreSettings }>(token, {
    action: 'save_settings',
    settings,
  });
}

export function adminUpdateOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
  trackingNote?: string
) {
  return adminMutate<{ ok: boolean; orders: StoreOrder[]; products: StoreProduct[] }>(token, {
    action: 'update_order_status',
    orderId,
    status,
    trackingNote,
  });
}

export function adminDeleteOrder(token: string, orderId: string) {
  return adminMutate<{ ok: boolean; orders: StoreOrder[] }>(token, {
    action: 'delete_order',
    orderId,
  });
}

export function adminSaveCoupon(token: string, coupon: Partial<Coupon>) {
  return adminMutate<{ ok: boolean; coupons: Coupon[] }>(token, {
    action: 'save_coupon',
    coupon,
  });
}

export function adminDeleteCoupon(token: string, id: string) {
  return adminMutate<{ ok: boolean; coupons: Coupon[] }>(token, {
    action: 'delete_coupon',
    id,
  });
}

export function adminImportDatabase(token: string, database: Record<string, unknown>) {
  return adminMutate<{ ok: boolean; database: Omit<StoreDB, 'adminAuth'> }>(token, {
    action: 'import_json',
    database,
  });
}

export function adminAddCategory(token: string, name: string) {
  return adminMutate<{ ok: boolean; categories: string[]; products: StoreProduct[] }>(token, {
    action: 'add_category',
    name,
  });
}

export function adminRenameCategory(token: string, oldName: string, newName: string) {
  return adminMutate<{ ok: boolean; categories: string[]; products: StoreProduct[] }>(token, {
    action: 'rename_category',
    oldName,
    newName,
  });
}

export function adminDeleteCategory(token: string, name: string, reassignTo?: string) {
  return adminMutate<{ ok: boolean; categories: string[]; products: StoreProduct[] }>(token, {
    action: 'delete_category',
    name,
    reassignTo,
  });
}

export function formatPrice(amount: number, currencyLabel = 'ج.م'): string {
  const num = Number(amount) || 0;
  return `${num.toLocaleString('en-US')} ${currencyLabel}`;
}

export function getEffectiveStock(product: StoreProduct, colorId?: string): number {
  if (product.hasColors && product.colors.length > 0) {
    if (colorId) {
      return Math.max(0, product.colors.find((c) => c.id === colorId)?.stock || 0);
    }
    return product.colors.reduce((sum, c) => sum + Math.max(0, c.stock || 0), 0);
  }
  return Math.max(0, product.stock || 0);
}

export function safeExternalHref(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  try {
    const u = new URL(val);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

export function buildWhatsappUrl(rawPhone: string, text?: string): string {
  const digits = rawPhone.replace(/[^\d]/g, '');
  if (!digits) return '';
  let normalized = digits;
  if (normalized.startsWith('01') && normalized.length === 11) {
    normalized = `20${normalized}`;
  } else if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  }
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function isValidImageSrc(raw?: string): boolean {
  const val = (raw || '').trim();
  if (!val) return false;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/.test(val)) return true;
  try {
    const u = new URL(val);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
