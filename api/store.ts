import type { IncomingMessage, ServerResponse } from 'http';
import { evaluateCoupon, loadDb, toPublicCoupon, toPublicStore } from '../lib/storeBackend.ts';

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const couponCode = url.searchParams.get('coupon');
    const subtotalParam = Number(url.searchParams.get('subtotal') || 0);
    const { db, mode } = await loadDb();

    if (couponCode !== null) {
      const check = evaluateCoupon(db.coupons, couponCode, Math.max(0, subtotalParam));
      if (check.error || !check.coupon) {
        sendJson(res, 400, { error: check.error || 'كود الخصم غير صالح' });
        return;
      }
      sendJson(res, 200, {
        coupon: toPublicCoupon(check.coupon),
        discount: check.discount,
      });
      return;
    }

    sendJson(res, 200, toPublicStore(db, mode));
  } catch {
    sendJson(res, 500, { error: 'تعذر تحميل بيانات المتجر حالياً' });
  }
}
