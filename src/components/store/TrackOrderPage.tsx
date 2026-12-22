import { useState } from 'react';
import { CheckCircle2, PackageCheck, RotateCcw, Search, Truck } from 'lucide-react';
import type { OrderStatus, StoreSettings } from '../../../lib/storeSchema';
import { formatPrice, trackCustomerOrder, type TrackedOrder } from '../../utils/storeApi';
import { SuitIcon } from '../MagicVisuals';

interface TrackOrderPageProps {
  settings: StoreSettings;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'قيد المراجعة',
  'جاري التجهيز',
  'تم الشحن',
  'تم التسليم',
];

export function TrackOrderPage({ settings }: TrackOrderPageProps) {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrder | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!orderNumber.trim() || !phone.trim()) {
      setError('يرجى إدخال رقم الطلب ورقم الهاتف المسجل بالطلب.');
      return;
    }
    setLoading(true);
    try {
      const res = await trackCustomerOrder(orderNumber, phone);
      setResult(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'لم يتم العثور على الطلب');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = result ? TIMELINE_STEPS.indexOf(result.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 animate-stage-enter">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
          <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
          <span>متابعة الشحن</span>
        </div>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#f3efe6]">تتبع حالة طلبك</h1>
        <p className="mt-2 text-sm text-[#a69f92]">
          أدخل رقم الطلب ورقم الهاتف المستخدم عند الشراء لمعرفة الحالة الحالية وموعد التجهيز.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-[#c9a44c]/25 bg-[#121216] p-6 sm:grid-cols-12"
      >
        <div className="sm:col-span-5 space-y-1.5">
          <label className="block text-xs text-[#a69f92]">رقم الطلب</label>
          <input
            type="text"
            dir="ltr"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="MM-1001"
            className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] placeholder-[#7a7469] focus:border-[#c9a44c] focus:outline-none uppercase text-right"
          />
        </div>
        <div className="sm:col-span-5 space-y-1.5">
          <label className="block text-xs text-[#a69f92]">رقم الهاتف</label>
          <input
            type="tel"
            dir="ltr"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01000000000"
            className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] placeholder-[#7a7469] focus:border-[#c9a44c] focus:outline-none text-right"
          />
        </div>
        <div className="sm:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="brass-sheen inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#c9a44c] px-4 py-2.5 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? '...' : 'بحث'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-5 rounded-md border border-[#d45b5b]/45 bg-[#d45b5b]/12 p-4 text-center text-sm text-[#f0aaaa]">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8 rounded-2xl border border-[#c9a44c]/30 bg-[#121216] p-6 sm:p-8 space-y-8 animate-stage-enter">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3efe6]/10 pb-5">
            <div>
              <div className="text-xs text-[#a69f92]">رقم الطلب</div>
              <div className="font-mono-num text-2xl font-bold text-[#dfc071]" dir="ltr">
                {result.orderNumber}
              </div>
            </div>
            <div className="text-left">
              <div className="text-xs text-[#a69f92]">الحالة الحالية</div>
              <div className="mt-0.5 text-lg font-semibold text-[#f3efe6]">{result.status}</div>
            </div>
          </div>

          {result.status === 'مرتجع' ? (
            <div className="flex items-center gap-3 rounded-lg border border-[#d45b5b]/40 bg-[#d45b5b]/10 p-4 text-sm text-[#f0aaaa]">
              <RotateCcw className="w-5 h-5 shrink-0" />
              <span>تم تسجيل هذا الطلب كمرتجع. تواصل مع المتجر لأي استفسار أو إعادة طلب.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = currentStepIdx >= idx;
                const Icon =
                  idx === 0
                    ? PackageCheck
                    : idx === 1
                      ? PackageCheck
                      : idx === 2
                        ? Truck
                        : CheckCircle2;
                return (
                  <div
                    key={step}
                    className={`flex flex-col items-center gap-2 rounded-lg border p-3.5 text-center text-xs ${
                      done
                        ? 'border-[#c9a44c]/60 bg-[#c9a44c]/12 text-[#dfc071]'
                        : 'border-[#f3efe6]/10 bg-[#0b0b0e] text-[#7a7469]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          )}

          {result.trackingNote && (
            <div className="rounded-lg border border-[#c9a44c]/25 bg-[#0b0b0e] p-4 text-sm text-[#d8d2c7]">
              <span className="text-xs text-[#c9a44c] block mb-1">ملاحظة المتجر / الشحن</span>
              {result.trackingNote}
            </div>
          )}

          <div className="space-y-2.5 border-t border-[#f3efe6]/10 pt-5 text-sm">
            <div className="flex justify-between text-[#a69f92] text-xs mb-2">
              <span>الوجهة: {result.countryName} — {result.city}</span>
              <span className="font-mono-num">
                {new Date(result.createdAt).toLocaleDateString('ar-EG')}
              </span>
            </div>
            {result.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} className="flex justify-between text-[#d8d2c7]">
                <span>
                  {item.productName}
                  {item.colorName ? ` (${item.colorName})` : ''} ×{' '}
                  <span className="font-mono-num">{item.quantity}</span>
                </span>
                <span className="font-mono-num">
                  {formatPrice(item.lineTotal, settings.currencyLabel)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#f3efe6]/10 pt-3 font-semibold text-[#f3efe6]">
              <span>الإجمالي</span>
              <span className="font-mono-num text-lg text-[#dfc071]">
                {formatPrice(result.total, settings.currencyLabel)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
