import { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type {
  CartItem,
  CheckoutPaymentMethod,
  PublicCouponSummary,
  StoreOrder,
  StoreProduct,
  StoreSettings,
} from '../../../lib/storeSchema';
import {
  buildWhatsappUrl,
  createCustomerOrder,
  formatPrice,
} from '../../utils/storeApi';
import { MagicOrnamentRule, SafeProductImage, SuitIcon } from '../MagicVisuals';

interface CheckoutPageProps {
  cart: CartItem[];
  products: StoreProduct[];
  settings: StoreSettings;
  appliedCoupon: { code: string; summary: PublicCouponSummary; discount: number } | null;
  selectedCountryCode: string;
  onCountryChange: (code: string) => void;
  onOrderCreated: (order: StoreOrder) => void;
  onNavigate: (path: string) => void;
}

const PAYMENT_LABELS: Record<CheckoutPaymentMethod, string> = {
  cash_wallet: 'تحويل محفظة كاش',
  instapay: 'إنستاباي (InstaPay)',
  bank_transfer: 'تحويل بنكي',
  cod: 'الدفع عند الاستلام',
};

export function CheckoutPage({
  cart,
  products,
  settings,
  appliedCoupon,
  selectedCountryCode,
  onCountryChange,
  onOrderCreated,
  onNavigate,
}: CheckoutPageProps) {
  const enabledCountries = settings.shippingCountries.filter((c) => c.enabled);
  const selectedCountry =
    enabledCountries.find((c) => c.code === selectedCountryCode) || enabledCountries[0];

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<StoreOrder | null>(null);

  const availableMethods: CheckoutPaymentMethod[] = [];
  if (settings.payment.allowCashWallet) availableMethods.push('cash_wallet');
  if (settings.payment.allowInstapay) availableMethods.push('instapay');
  if (settings.payment.allowBankTransfer) availableMethods.push('bank_transfer');
  if (settings.payment.allowCod && (selectedCountry?.codAllowed ?? false)) {
    availableMethods.push('cod');
  }

  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>(
    availableMethods[0] || 'cash_wallet'
  );

  // Ensure selected method stays valid when switching countries
  const effectiveMethod = availableMethods.includes(paymentMethod)
    ? paymentMethod
    : availableMethods[0] || 'cash_wallet';

  const detailedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId && p.active);
      if (!product) return null;
      const color = product.hasColors
        ? product.colors.find((c) => c.id === item.colorId)
        : undefined;
      return {
        ...item,
        product,
        color,
        lineTotal: product.price * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = detailedItems.reduce((sum, entry) => sum + entry.lineTotal, 0);
  let discount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.summary.minSubtotal) {
    discount =
      appliedCoupon.summary.type === 'percent'
        ? Math.round((subtotal * appliedCoupon.summary.value) / 100)
        : appliedCoupon.summary.value;
    discount = Math.min(subtotal, Math.max(0, discount));
  }
  const netSubtotal = Math.max(0, subtotal - discount);
  const freeShippingEligible =
    selectedCountry?.code === 'EG' &&
    settings.freeShippingThreshold > 0 &&
    netSubtotal >= settings.freeShippingThreshold;
  const shippingFee = freeShippingEligible
    ? 0
    : selectedCountry
      ? selectedCountry.fee
      : settings.defaultShippingFee;
  const handlingFee = Math.max(0, settings.handlingFee || 0);
  const total = Math.max(0, netSubtotal + shippingFee + handlingFee);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !customerPhone.trim() || !city.trim() || !address.trim()) {
      setErrorMsg('يرجى استكمال الاسم، رقم الهاتف، المدينة، والعنوان بالتفصيل.');
      return;
    }
    if (!selectedCountry) {
      setErrorMsg('يرجى اختيار دولة الشحن.');
      return;
    }
    if (effectiveMethod !== 'cod' && !transferReference.trim()) {
      setErrorMsg('يرجى إدخال رقم العملية أو رقم المحفظة المحوّل منها لتأكيد الدفع.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createCustomerOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        countryCode: selectedCountry.code,
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        paymentMethod: effectiveMethod,
        transferReference: transferReference.trim() || undefined,
        couponCode: appliedCoupon?.code || undefined,
        items: detailedItems.map((entry) => ({
          productId: entry.productId,
          colorId: entry.colorId,
          quantity: entry.quantity,
        })),
      });
      setConfirmedOrder(res.order);
      onOrderCreated(res.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الطلب حالياً.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waText = [
      `مرحباً ${settings.brandName}، قمت بتسجيل طلب جديد:`,
      `رقم الطلب: ${confirmedOrder.orderNumber}`,
      `الاسم: ${confirmedOrder.customerName}`,
      `الدولة: ${confirmedOrder.countryName} - ${confirmedOrder.city}`,
      `الإجمالي: ${formatPrice(confirmedOrder.total, settings.currencyLabel)}`,
      `طريقة الدفع: ${PAYMENT_LABELS[confirmedOrder.paymentMethod]}`,
      confirmedOrder.transferReference
        ? `مرجع التحويل: ${confirmedOrder.transferReference}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const waUrl = settings.social.whatsapp
      ? buildWhatsappUrl(settings.social.whatsapp, waText)
      : '';

    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 animate-stage-enter">
        <div className="rounded-2xl border border-[#c9a44c]/35 bg-[#121216] p-6 sm:p-10">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#5ea981]/50 bg-[#5ea981]/12 text-[#85c6a3]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
              تم استلام طلبك بنجاح
            </h1>
            <p className="mt-2 text-sm text-[#a69f92]">
              احتفظ برقم الطلب لمتابعة حالة الشحن في أي وقت من صفحة تتبع الطلب.
            </p>
            <div className="mt-5 inline-flex items-center gap-3 rounded-lg border border-[#c9a44c]/40 bg-[#0b0b0e] px-5 py-3">
              <span className="text-xs text-[#a69f92]">رقم الطلب</span>
              <span className="font-mono-num text-xl font-bold text-[#dfc071]" dir="ltr">
                {confirmedOrder.orderNumber}
              </span>
            </div>
          </div>

          <MagicOrnamentRule className="my-8" />

          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-[#a69f92]">اسم العميل</span>
              <div className="text-[#f3efe6] font-medium">{confirmedOrder.customerName}</div>
            </div>
            <div>
              <span className="text-xs text-[#a69f92]">الهاتف</span>
              <div className="font-mono-num text-[#f3efe6]" dir="ltr">
                {confirmedOrder.customerPhone}
              </div>
            </div>
            <div>
              <span className="text-xs text-[#a69f92]">وجهة الشحن</span>
              <div className="text-[#f3efe6]">
                {confirmedOrder.countryName} — {confirmedOrder.city}
              </div>
            </div>
            <div>
              <span className="text-xs text-[#a69f92]">طريقة الدفع</span>
              <div className="text-[#f3efe6]">
                {PAYMENT_LABELS[confirmedOrder.paymentMethod]}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-lg border border-[#f3efe6]/10 bg-[#0c0c10] p-4 text-sm">
            {confirmedOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="flex items-center justify-between gap-3"
              >
                <span className="text-[#d8d2c7]">
                  {item.productName}
                  {item.colorName ? ` (${item.colorName})` : ''} ×{' '}
                  <span className="font-mono-num">{item.quantity}</span>
                </span>
                <span className="font-mono-num text-[#f3efe6]">
                  {formatPrice(item.lineTotal, settings.currencyLabel)}
                </span>
              </div>
            ))}
            <div className="border-t border-[#f3efe6]/10 pt-2.5 flex justify-between text-xs text-[#a69f92]">
              <span>مصاريف الشحن</span>
              <span className="font-mono-num">
                {confirmedOrder.shippingFee === 0
                  ? 'مجاني'
                  : formatPrice(confirmedOrder.shippingFee, settings.currencyLabel)}
              </span>
            </div>
            {confirmedOrder.discount > 0 && (
              <div className="flex justify-between text-xs text-[#85c6a3]">
                <span>الخصم</span>
                <span className="font-mono-num">
                  -{formatPrice(confirmedOrder.discount, settings.currencyLabel)}
                </span>
              </div>
            )}
            <div className="border-t border-[#f3efe6]/10 pt-2.5 flex justify-between font-semibold text-[#f3efe6]">
              <span>الإجمالي المطلوب</span>
              <span className="font-mono-num text-lg text-[#dfc071]">
                {formatPrice(confirmedOrder.total, settings.currencyLabel)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-5 py-3 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] transition-colors"
              >
                <span>إرسال تفاصيل الطلب على واتساب</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md border border-[#f3efe6]/20 px-5 py-3 text-sm text-[#f3efe6] hover:border-[#c9a44c] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الإيصال</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/track')}
              className="inline-flex items-center gap-2 rounded-md border border-[#c9a44c]/40 px-5 py-3 text-sm text-[#dfc071] hover:bg-[#c9a44c]/10 cursor-pointer"
            >
              <span>تتبع الطلب</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (detailedItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#f3efe6]">لا توجد منتجات لإتمام الطلب</h1>
        <p className="mt-2 text-sm text-[#a69f92]">أضف منتجات إلى سلتك أولاً للانتقال لصفحة البيانات.</p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 rounded-md bg-[#c9a44c] px-6 py-3 text-sm font-semibold text-[#09090b] cursor-pointer"
        >
          الذهاب للمتجر
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-stage-enter">
      <button
        type="button"
        onClick={() => onNavigate('/cart')}
        className="inline-flex items-center gap-2 text-xs text-[#a69f92] hover:text-[#dfc071] transition-colors cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى السلة</span>
      </button>

      <div className="mt-4 border-b border-[#f3efe6]/10 pb-6">
        <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
          <SuitIcon suit="spade" className="w-3 h-3" />
          <span>إتمام الطلب</span>
        </div>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#f3efe6]">
          صفحة ملء البيانات والشحن
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Columns */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer Data */}
          <section className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">بيانات العميل والتوصيل</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">الاسم الكامل *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">رقم الهاتف / واتساب *</label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01000000000"
                  className="font-mono-num w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none text-right"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">الدولة (تحسب مصاريف الشحن تلقائياً) *</label>
                <select
                  value={selectedCountry?.code || ''}
                  onChange={(e) => onCountryChange(e.target.value)}
                  className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                >
                  {enabledCountries.map((country) => (
                    <option key={country.id} value={country.code}>
                      {country.name} — {formatPrice(country.fee, settings.currencyLabel)} ({country.estimatedDays})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">المحافظة / المدينة *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="مثال: القاهرة / الرياض"
                  className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">العنوان التفصيلي *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="الشارع، رقم المبنى، الدور، الشقة، علامة مميزة"
                className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">البريد الإلكتروني (اختياري)</label>
                <input
                  type="email"
                  dir="ltr"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="font-mono-num w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none text-right"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">ملاحظات للمندوب (اختياري)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="وقت التواجد المناسب أو أي طلب خاص"
                  className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Payment Methods */}
          <section className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">طريقة الدفع</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {availableMethods.map((method) => {
                const active = effectiveMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-lg border px-4 py-3 text-right text-sm transition-colors cursor-pointer ${
                      active
                        ? 'border-[#c9a44c] bg-[#c9a44c]/12 text-[#dfc071] font-medium'
                        : 'border-[#f3efe6]/12 bg-[#0b0b0e] text-[#c7c0b4] hover:border-[#f3efe6]/30'
                    }`}
                  >
                    {method === 'cash_wallet'
                      ? settings.payment.cashWalletLabel || PAYMENT_LABELS.cash_wallet
                      : PAYMENT_LABELS[method]}
                  </button>
                );
              })}
            </div>

            {effectiveMethod === 'cash_wallet' && settings.payment.cashWalletNumber && (
              <div className="rounded-lg border border-[#c9a44c]/30 bg-[#0b0b0e] p-4 space-y-2">
                <div className="text-xs text-[#c9a44c]">
                  رقم التحويل ({settings.payment.cashWalletLabel || 'محفظة كاش'})
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-num text-lg font-semibold text-[#f3efe6]" dir="ltr">
                    {settings.payment.cashWalletNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('cash', settings.payment.cashWalletNumber)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#c9a44c]/40 px-3 py-1.5 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                  >
                    {copiedField === 'cash' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الرقم</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {effectiveMethod === 'instapay' && settings.payment.instapayHandle && (
              <div className="rounded-lg border border-[#c9a44c]/30 bg-[#0b0b0e] p-4 space-y-2">
                <div className="text-xs text-[#c9a44c]">حساب InstaPay</div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-num text-lg font-semibold text-[#f3efe6]" dir="ltr">
                    {settings.payment.instapayHandle}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('instapay', settings.payment.instapayHandle)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#c9a44c]/40 px-3 py-1.5 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                  >
                    {copiedField === 'instapay' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الحساب</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {effectiveMethod === 'bank_transfer' && settings.payment.bankDetails && (
              <div className="rounded-lg border border-[#c9a44c]/30 bg-[#0b0b0e] p-4 text-xs leading-6 text-[#d8d2c7] whitespace-pre-line">
                {settings.payment.bankDetails}
              </div>
            )}

            {settings.payment.instructions && effectiveMethod !== 'cod' && (
              <p className="text-xs leading-6 text-[#a69f92]">{settings.payment.instructions}</p>
            )}

            {effectiveMethod !== 'cod' && (
              <div className="space-y-1.5 pt-2">
                <label className="block text-xs text-[#a69f92]">
                  رقم العملية أو الرقم المحوّل منه *
                </label>
                <input
                  type="text"
                  required
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  placeholder="أدخل رقم العملية أو رقم المحفظة لتسريع تأكيد الطلب"
                  className="w-full rounded-md border border-[#f3efe6]/14 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                />
              </div>
            )}
          </section>
        </div>

        {/* Order Summary Sticky Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-xl border border-[#c9a44c]/25 bg-[#121216] p-6">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">ملخص الفاتورة</h2>

            <div className="max-h-72 space-y-3 overflow-y-auto pl-1">
              {detailedItems.map((entry) => (
                <div
                  key={`${entry.productId}-${entry.colorId || 'default'}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded border border-[#f3efe6]/10 bg-[#0b0b0e]">
                    <SafeProductImage
                      src={entry.product.images[0]}
                      alt={entry.product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-[#f3efe6]">{entry.product.name}</div>
                    <div className="text-xs text-[#a69f92]">
                      {entry.color ? `${entry.color.name} · ` : ''}
                      الكمية: <span className="font-mono-num">{entry.quantity}</span>
                    </div>
                  </div>
                  <div className="font-mono-num text-xs text-[#dfc071] shrink-0">
                    {formatPrice(entry.lineTotal, settings.currencyLabel)}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-[#f3efe6]/10 pt-4 text-sm">
              <div className="flex justify-between text-[#c7c0b4]">
                <span>المجموع الفرعي</span>
                <span className="font-mono-num">
                  {formatPrice(subtotal, settings.currencyLabel)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#85c6a3]">
                  <span>خصم الكوبون ({appliedCoupon?.code})</span>
                  <span className="font-mono-num">
                    -{formatPrice(discount, settings.currencyLabel)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#c7c0b4]">
                <span>الشحن ({selectedCountry?.name || 'غير محدد'})</span>
                <span className="font-mono-num">
                  {shippingFee === 0
                    ? 'مجاني'
                    : formatPrice(shippingFee, settings.currencyLabel)}
                </span>
              </div>
              {handlingFee > 0 && (
                <div className="flex justify-between text-[#c7c0b4]">
                  <span>التغليف والتجهيز</span>
                  <span className="font-mono-num">
                    {formatPrice(handlingFee, settings.currencyLabel)}
                  </span>
                </div>
              )}

              <div className="flex justify-between border-t border-[#f3efe6]/10 pt-3 text-base font-semibold text-[#f3efe6]">
                <span>الإجمالي النهائي</span>
                <span className="font-mono-num text-2xl text-[#dfc071]">
                  {formatPrice(total, settings.currencyLabel)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-md border border-[#d45b5b]/45 bg-[#d45b5b]/12 p-3 text-xs text-[#f0aaaa]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="brass-sheen flex w-full items-center justify-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3.5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] disabled:opacity-55 cursor-pointer"
            >
              <span>{submitting ? 'جاري تسجيل الطلب...' : 'تأكيد الطلب الآن'}</span>
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#a69f92]">
              <ShieldCheck className="w-4 h-4 text-[#c9a44c]" />
              <span>يتم التحقق من الأسعار ومصاريف الشحن والمخزون تلقائياً على الخادم</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
