import type { IncomingMessage, ServerResponse } from 'http';
import {
  createAdminAuthRecord,
  getAuthSetupState,
  isEnvPasswordConfigured,
  issueSessionToken,
  loadDb,
  mutateDb,
  ValidationError,
  verifyAdminCredentials,
  verifySessionToken,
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
    if (size > 100_000) throw new ValidationError('حجم الطلب كبير جداً');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  try {
    if (req.method === 'GET') {
      const { db, mode } = await loadDb();
      const setup = getAuthSetupState(db);
      const session = verifySessionToken(req.headers.authorization, db);
      sendJson(res, 200, {
        authenticated: Boolean(session),
        username: session?.username || null,
        needsSetup: setup.needsSetup,
        envManaged: setup.envManaged,
        usernameHint: setup.usernameHint || null,
        storageMode: mode,
      });
      return;
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const action = String(body.action || '').trim();

      if (action === 'setup') {
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        if (username.length < 3 || username.length > 40) {
          sendJson(res, 400, { error: 'اسم المستخدم يجب أن يكون بين 3 و 40 حرفاً' });
          return;
        }
        if (password.length < 6 || password.length > 128) {
          sendJson(res, 400, { error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
          return;
        }

        const result = await mutateDb((db) => {
          const setup = getAuthSetupState(db);
          if (!setup.needsSetup) {
            throw new ValidationError('تم إعداد حساب الإدارة مسبقاً');
          }
          db.adminAuth = createAdminAuthRecord(username, password);
          return { token: issueSessionToken(username, db), username };
        }, 'Initialize admin credentials');

        sendJson(res, 200, { ok: true, token: result.token, username: result.username });
        return;
      }

      if (action === 'login') {
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        const { db } = await loadDb();
        if (getAuthSetupState(db).needsSetup) {
          sendJson(res, 400, { error: 'يرجى إنشاء حساب الإدارة أولاً' });
          return;
        }
        if (!verifyAdminCredentials(db, username, password)) {
          sendJson(res, 401, { error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
          return;
        }
        const canonicalUser = isEnvPasswordConfigured()
          ? (process.env.ADMIN_USERNAME || 'admin').trim()
          : db.adminAuth?.username || username;
        const token = issueSessionToken(canonicalUser, db);
        sendJson(res, 200, { ok: true, token, username: canonicalUser });
        return;
      }

      if (action === 'change_credentials') {
        const currentPassword = String(body.currentPassword || '');
        const newUsername = String(body.newUsername || '').trim();
        const newPassword = String(body.newPassword || '');

        if (isEnvPasswordConfigured()) {
          sendJson(res, 400, {
            error: 'بيانات الدخول مُدارة عبر متغيرات البيئة في Vercel (ADMIN_USERNAME / ADMIN_PASSWORD)',
          });
          return;
        }
        if (newUsername.length < 3 || newUsername.length > 40) {
          sendJson(res, 400, { error: 'اسم المستخدم الجديد يجب أن يكون بين 3 و 40 حرفاً' });
          return;
        }
        if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
          sendJson(res, 400, { error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
          return;
        }

        const result = await mutateDb((db) => {
          const session = verifySessionToken(req.headers.authorization, db);
          if (!session) throw new AuthError('يجب تسجيل الدخول أولاً');
          if (!verifyAdminCredentials(db, session.username, currentPassword)) {
            throw new ValidationError('كلمة المرور الحالية غير صحيحة');
          }
          if (newPassword) {
            db.adminAuth = createAdminAuthRecord(newUsername, newPassword);
          } else if (db.adminAuth) {
            db.adminAuth.username = newUsername;
            db.adminAuth.updatedAt = new Date().toISOString();
          }
          return { token: issueSessionToken(newUsername, db), username: newUsername };
        }, 'Update admin credentials');

        sendJson(res, 200, { ok: true, token: result.token, username: result.username });
        return;
      }

      if (action === 'logout') {
        sendJson(res, 200, { ok: true });
        return;
      }

      sendJson(res, 400, { error: 'إجراء غير معروف' });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    if (err instanceof AuthError) {
      sendJson(res, 401, { error: err.message });
      return;
    }
    if (err instanceof ValidationError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    sendJson(res, 500, { error: 'حدث خطأ أثناء معالجة طلب المصادقة' });
  }
}

class AuthError extends Error {}
