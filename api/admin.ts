import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  applyOrderStatusTransition,
  loadDb,
  mutateDb,
  sanitizeProductInput,
  sanitizeSettingsPatch,
  toSafeAdminExport,
  ValidationError,
  verifySessionToken,
} from '../lib/storeBackend.ts';
import type { Coupon, OrderStatus } from '../lib/storeSchema';

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > 8_000_000) throw new ValidationError('حجم البيانات كبير جداً (الحد الأقصى 8 ميجا)');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

const VALID_STATUSES: OrderStatus[] = [
  'قيد المراجعة',
  'جاري التجهيز',
  'تم الشحن',
  'تم التسليم',
  'مرتجع',
];

class UnauthorizedError extends Error {}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  try {
    if (req.method === 'GET') {
      const { db, mode } = await loadDb();
      if (!verifySessionToken(req.headers.authorization, db)) {
        sendJson(res, 401, { error: 'يرجى تسجيل الدخول للوحة الإدارة' });
        return;
      }
      const ghOwner = process.env.GITHUB_OWNER || '';
      const ghRepo = process.env.GITHUB_REPO || '';
      const ghBranch = process.env.GITHUB_BRANCH || 'main';
      sendJson(res, 200, {
        ...toSafeAdminExport(db),
        storageInfo: {
          mode,
          repo: mode === 'github' ? `${ghOwner}/${ghRepo}` : null,
          branch: mode === 'github' ? ghBranch : null,
        },
      });
      return;
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const action = String(body.action || '').trim();

      const updated = await mutateDb((db) => {
        if (!verifySessionToken(req.headers.authorization, db)) {
          throw new UnauthorizedError('انتهت جلسة الدخول، يرجى تسجيل الدخول مجدداً');
        }

        if (action === 'save_product') {
          const raw = (body.product || {}) as Record<string, unknown>;
          const id = String(raw.id || '').trim();
          const idx = id ? db.products.findIndex((p) => p.id === id) : -1;
          if (idx >= 0) {
            db.products[idx] = sanitizeProductInput(raw, db.products[idx]);
          } else {
            const created = sanitizeProductInput(raw);
            db.products.unshift(created);
          }
          return { ok: true, products: db.products };
        }

        if (action === 'delete_product') {
          const id = String(body.id || '').trim();
          db.products = db.products.filter((p) => p.id !== id);
          return { ok: true, products: db.products };
        }

        if (action === 'save_settings') {
          const patch = (body.settings || {}) as Record<string, unknown>;
          db.settings = sanitizeSettingsPatch(db.settings, patch);
          return { ok: true, settings: db.settings };
        }

        if (action === 'add_category') {
          const name = String(body.name || '').trim().slice(0, 60);
          if (!name) throw new ValidationError('يرجى إدخال اسم القسم');
          const list = Array.isArray(db.settings.categories) ? [...db.settings.categories] : [];
          if (list.some((c) => c === name)) {
            throw new ValidationError('هذا القسم موجود بالفعل');
          }
          list.push(name);
          db.settings.categories = list;
          return { ok: true, categories: db.settings.categories, products: db.products };
        }

        if (action === 'rename_category') {
          const oldName = String(body.oldName || '').trim();
          const newName = String(body.newName || '').trim().slice(0, 60);
          if (!oldName || !newName) throw new ValidationError('يرجى إدخال الاسم الجديد للقسم');
          const list = Array.isArray(db.settings.categories) ? [...db.settings.categories] : [];
          if (oldName !== newName && list.includes(newName)) {
            throw new ValidationError('يوجد قسم آخر بنفس هذا الاسم');
          }
          const idx = list.indexOf(oldName);
          if (idx >= 0) list[idx] = newName;
          else list.push(newName);
          db.settings.categories = Array.from(new Set(list));
          db.products.forEach((p) => {
            if (p.category === oldName) p.category = newName;
          });
          return { ok: true, categories: db.settings.categories, products: db.products };
        }

        if (action === 'delete_category') {
          const name = String(body.name || '').trim();
          const reassignTo = String(body.reassignTo || '').trim().slice(0, 60);
          if (!name) throw new ValidationError('حدد القسم المطلوب حذفه');
          const remaining = (db.settings.categories || []).filter((c) => c !== name);
          db.settings.categories = remaining;
          const fallbackCategory = reassignTo && reassignTo !== name ? reassignTo : remaining[0] || 'عام';
          db.products.forEach((p) => {
            if (p.category === name) p.category = fallbackCategory;
          });
          return { ok: true, categories: db.settings.categories, products: db.products };
        }

        if (action === 'update_order_status') {
          const orderId = String(body.orderId || '').trim();
          const status = String(body.status || '') as OrderStatus;
          if (!VALID_STATUSES.includes(status)) {
            throw new ValidationError('حالة الطلب غير صالحة');
          }
          const order = db.orders.find((o) => o.id === orderId);
          if (!order) throw new ValidationError('الطلب غير موجود');
          applyOrderStatusTransition(
            db,
            order,
            status,
            typeof body.trackingNote === 'string' ? body.trackingNote : undefined
          );
          return { ok: true, orders: db.orders, products: db.products };
        }

        if (action === 'delete_order') {
          const orderId = String(body.orderId || '').trim();
          db.orders = db.orders.filter((o) => o.id !== orderId);
          return { ok: true, orders: db.orders };
        }

        if (action === 'save_coupon') {
          const raw = (body.coupon || {}) as Record<string, unknown>;
          const code = String(raw.code || '').trim().toUpperCase().slice(0, 32);
          if (code.length < 2) throw new ValidationError('أدخل كود خصم صالح');
          const type = raw.type === 'fixed' ? 'fixed' : 'percent';
          const value = Math.max(0, Number(raw.value) || 0);
          if (value <= 0 || (type === 'percent' && value > 100)) {
            throw new ValidationError('قيمة الخصم غير صالحة');
          }
          const minSubtotal = Math.max(0, Number(raw.minSubtotal) || 0);
          const expiresAt = raw.expiresAt ? String(raw.expiresAt).slice(0, 10) : undefined;
          const id = String(raw.id || '').trim();
          const coupon: Coupon = {
            id: id || `cpn_${crypto.randomBytes(3).toString('hex')}`,
            code,
            type,
            value,
            minSubtotal,
            active: raw.active !== false,
            expiresAt: expiresAt || undefined,
          };
          const idx = db.coupons.findIndex((c) => c.id === coupon.id || c.code.toUpperCase() === code);
          if (idx >= 0) db.coupons[idx] = coupon;
          else db.coupons.unshift(coupon);
          return { ok: true, coupons: db.coupons };
        }

        if (action === 'delete_coupon') {
          const id = String(body.id || '').trim();
          db.coupons = db.coupons.filter((c) => c.id !== id);
          return { ok: true, coupons: db.coupons };
        }

        if (action === 'import_json') {
          const incoming = (body.database || {}) as Record<string, unknown>;
          if (incoming.settings && typeof incoming.settings === 'object') {
            db.settings = sanitizeSettingsPatch(db.settings, incoming.settings as Record<string, unknown>);
          }
          if (Array.isArray(incoming.products)) {
            db.products = incoming.products.map((p) =>
              sanitizeProductInput(p as Record<string, unknown>)
            );
          }
          if (Array.isArray(incoming.coupons)) {
            db.coupons = (incoming.coupons as Coupon[]).slice(0, 100);
          }
          if (Array.isArray(incoming.orders)) {
            db.orders = (incoming.orders as typeof db.orders).slice(0, 2000);
          }
          return { ok: true, database: toSafeAdminExport(db) };
        }

        throw new ValidationError('إجراء غير معروف');
      }, `Admin action: ${action}`);

      sendJson(res, 200, updated);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      sendJson(res, 401, { error: err.message });
      return;
    }
    if (err instanceof ValidationError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    sendJson(res, 500, { error: 'حدث خطأ أثناء حفظ البيانات' });
  }
}
