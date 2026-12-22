import type { IncomingMessage, ServerResponse } from 'http';
import {
  buildAndApplyOrder,
  loadDb,
  mutateDb,
  ValidationError,
  type CreateOrderInput,
} from '../lib/storeBackend.ts';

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
    if (size > 2_000_000) throw new ValidationError('حجم الطلب كبير جداً');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url || '/', 'http://localhost');
      const orderNumber = (url.searchParams.get('orderNumber') || '').trim().toUpperCase();
      const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '');
      if (!orderNumber || phone.length < 6) {
        sendJson(res, 400, { error: 'يرجى إدخال رقم الطلب ورقم الهاتف المستخدم عند الشراء' });
        return;
      }

      const { db } = await loadDb();
      const match = db.orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === orderNumber &&
          o.customerPhone.replace(/\D/g, '').endsWith(phone.slice(-8))
      );
      if (!match) {
        sendJson(res, 404, { error: 'لم يتم العثور على طلب مطابق لهذه البيانات' });
        return;
      }

      sendJson(res, 200, {
        order: {
          orderNumber: match.orderNumber,
          status: match.status,
          countryName: match.countryName,
          city: match.city,
          items: match.items,
          subtotal: match.subtotal,
          discount: match.discount,
          shippingFee: match.shippingFee,
          handlingFee: match.handlingFee,
          total: match.total,
          currency: match.currency,
          paymentMethod: match.paymentMethod,
          trackingNote: match.trackingNote,
          createdAt: match.createdAt,
          updatedAt: match.updatedAt,
        },
      });
      return;
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const order = await mutateDb(
        (db) => buildAndApplyOrder(db, body as CreateOrderInput),
        'Create customer order'
      );
      sendJson(res, 201, { order });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    if (err instanceof ValidationError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    sendJson(res, 500, { error: 'تعذر تنفيذ الطلب حالياً' });
  }
}
