import { useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  PublicCouponSummary,
  StoreProduct,
  StoreSettings,
} from '../../../lib/storeSchema';
import {
  formatPrice,
  getEffectiveStock,
  validateCouponCode,
} from '../../utils/storeApi';
import { SafeProductImage, SuitIcon } from '../MagicVisuals';

interface CartPageProps {
  cart: CartItem[];
  products: StoreProduct[];
  settings: StoreSettings;
  appliedCoupon: { code: string; summary: PublicCouponSummary; discount: number } | null;
  selectedCountryCode: string;
  onCountryChange: (code: string) => void;
  onApplyCoupon: (coupon: { code: string; summary: PublicCouponSummary; discount: number } | null) => void;
  onUpdateQty: (productId: string, colorId: string | undefined, qty: number) => void;
  onRemoveItem: (productId: string, colorId: string | undefined) => void;
  onNavigate: (path: string) => void;
}

export function CartPage({
  cart,
  products,
  settings,
  appliedCoupon,
  selectedCountryCode,
  onCountryChange,
  onApplyCoupon,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}: CartPageProps) {
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const enabledCountries = settings.shippingCountries.filter((c) => c.enabled);
  const selectedCountry =
    enabledCountries.find((c) => c.code === selectedCountryCode) || enabledCountries[0];

  const detailedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId && p.active);
      if (!product) return null;
      const color = product.hasColors
        ? product.colors.find((c) => c.id === item.colorId)
        : undefined;
      const maxStock = getEffectiveStock(product, item.colorId);
      return {
        ...item,
        product,
        color,
        maxStock,
        lineTotal: product.price * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = detailedItems.reduce((sum, entry) => sum + entry.lineTotal, 0);

  // Recalculate discount client-side for live preview when quantities change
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

  const shippingFee = detailedItems.length === 0
    ? 0
    : freeShippingEligible
      ? 0
      : selectedCountry
        ? selectedCountry.fee
        : settings.defaultShippingFee;

  const handlingFee = detailedItems.length === 0 ? 0 : Math.max(0, settings.handlingFee || 0);
  const total = Math.max(0, netSubtotal + shippingFee + handlingFee);

  const remainingForFreeShipping =
    selectedCountry?.code === 'EG' && settings.freeShippingThreshold > 0
      ? Math.max(0, settings.freeShippingThreshold - netSubtotal)
      : 0;
  const freeShippingProgress =
    settings.freeShippingThreshold > 0
      ? Math.min(100, Math.round((netSubtotal / settings.freeShippingThreshold) * 100))
      : 0;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      const res = await validateCouponCode(code, subtotal);
      onApplyCoupon({ code: res.coupon.code, summary: res.coupon, discount: res.discount });
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'كود الخصم غير صالح');
      onApplyCoupon(null);
    } finally {
      setCouponLoading(false);
    }
  };

  if (detailedItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center animate-stage-enter">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#c9a44c]/30 bg-[#121216] text-[#c9a44c]">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
          سلة المشتريات فارغة
        </h1>
        <p className="mt-2 text-sm text-[#a69f92]">
          استكشف خدع الأوراق وأدوات خفة اليد والمقالب لإضافة ما يناسب عرضك.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="brass-sheen mt-7 inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3.5 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] transition-colors cursor-pointer"
        >
          <span>تصفح المتجر</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-stage-enter">
      <div className="border-b border-[#f3efe6]/10 pb-6">
        <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
          <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
          <span>مراجعة المشتريات</span>
        </div>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#f3efe6]">سلة الشراء</h1>
      </div>

      {/* Free shipping bar for Egypt */}
      {selectedCountry?.code === 'EG' && settings.freeShippingThreshold > 0 && (
        <div className="mt-6 rounded-lg border border-[#c9a44c]/25 bg-[#121216] p-4">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#dfc071]">
              <Truck className="w-4 h-4 text-[#c9a44c]" />
              {remainingForFreeShipping > 0 ? (
                <span>
                  أضف{' '}
                  <strong className="font-mono-num text-[#f3efe6]">
                    {formatPrice(remainingForFreeShipping, settings.currencyLabel)}
                  </strong>{' '}
                  للحصول على شحن مجاني داخل مصر
                </span>
              ) : (
                <span>مبروك! طلبك مؤهل للشحن المجاني داخل مصر</span>
              )}
            </span>
            <span className="font-mono-num text-[#c9a44c]">{freeShippingProgress}%</span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1f1f27]">
            <div
              className="h-full bg-[#c9a44c] transition-all duration-300"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Item List */}
        <div className="lg:col-span-8 space-y-4">
          {detailedItems.map((entry) => (
            <div
              key={`${entry.productId}-${entry.colorId || 'default'}`}
              className="flex flex-col gap-4 rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-4 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => onNavigate(`/product/${entry.product.slug}`)}
                className="h-24 w-full sm:w-32 shrink-0 overflow-hidden rounded-lg bg-[#0b0b0e] cursor-pointer"
              >
                <SafeProductImage
                  src={entry.product.images[0]}
                  alt={entry.product.name}
                  className="h-full w-full object-cover"
                />
              </button>

              <div className="flex-1 min-w-0 space-y-1">
                <button
                  type="button"
                  onClick={() => onNavigate(`/product/${entry.product.slug}`)}
                  className="text-right font-display text-xl font-bold text-[#f3efe6] hover:text-[#dfc071] transition-colors cursor-pointer block truncate"
                >
                  {entry.product.name}
                </button>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#a69f92]">
                  <span>{entry.product.category}</span>
                  {entry.color && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-3 w-3 rounded-full border border-[#f3efe6]/30"
                        style={{ backgroundColor: entry.color.hex }}
                      />
                      <span>{entry.color.name}</span>
                    </span>
                  )}
                  <span className="font-mono-num text-[#dfc071]">
                    {formatPrice(entry.product.price, settings.currencyLabel)} للقطعة
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="font-mono-num text-base font-semibold text-[#f3efe6]">
                  {formatPrice(entry.lineTotal, settings.currencyLabel)}
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-md border border-[#f3efe6]/14 bg-[#0d0d11]">
                    <button
                      type="button"
                      aria-label="تقليل الكمية"
                      onClick={() =>
                        onUpdateQty(entry.productId, entry.colorId, Math.max(1, entry.quantity - 1))
                      }
                      className="p-2 text-[#f3efe6] hover:text-[#dfc071] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-num min-w-[28px] text-center text-xs text-[#f3efe6]">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="زيادة الكمية"
                      disabled={entry.quantity >= entry.maxStock}
                      onClick={() =>
                        onUpdateQty(
                          entry.productId,
                          entry.colorId,
                          Math.min(Math.max(1, entry.maxStock), entry.quantity + 1)
                        )
                      }
                      className="p-2 text-[#f3efe6] hover:text-[#dfc071] disabled:opacity-35 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`حذف ${entry.product.name}`}
                    onClick={() => onRemoveItem(entry.productId, entry.colorId)}
                    className="rounded-md border border-[#f3efe6]/10 p-2 text-[#a69f92] hover:border-[#d45b5b]/50 hover:text-[#e89191] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Shipping Preview */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-xl border border-[#c9a44c]/25 bg-[#121216] p-6">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">ملخص الطلب</h2>

            {/* Country shipping selector */}
            <div className="space-y-2">
              <label className="block text-xs text-[#a69f92]">دولة الشحن (لحساب المصاريف)</label>
              <select
                value={selectedCountry?.code || ''}
                onChange={(e) => onCountryChange(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0c0c10] px-3 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              >
                {enabledCountries.map((country) => (
                  <option key={country.id} value={country.code}>
                    {country.name} — {formatPrice(country.fee, settings.currencyLabel)}
                  </option>
                ))}
              </select>
              {selectedCountry && (
                <p className="text-[11px] text-[#a69f92]">
                  المدة المتوقعة للتوصيل: {selectedCountry.estimatedDays}
                </p>
              )}
            </div>

            {/* Coupon Code */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs text-[#a69f92]">
                <Tag className="w-3.5 h-3.5 text-[#c9a44c]" />
                <span>هل لديك كود خصم؟</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="مثال: MAGIC10"
                  dir="ltr"
                  className="font-mono-num flex-1 rounded-md border border-[#f3efe6]/15 bg-[#0c0c10] px-3 py-2 text-xs text-[#f3efe6] placeholder-[#7a7469] focus:border-[#c9a44c] focus:outline-none uppercase"
                />
                <button
                  type="submit"
                  disabled={couponLoading}
                  className="rounded-md border border-[#c9a44c]/45 px-4 py-2 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer disabled:opacity-50"
                >
                  {couponLoading ? '...' : 'تطبيق'}
                </button>
              </div>
              {couponError && <p className="text-[11px] text-[#e89191]">{couponError}</p>}
              {appliedCoupon && (
                <div className="flex items-center justify-between rounded bg-[#5ea981]/12 px-3 py-1.5 text-[11px] text-[#85c6a3]">
                  <span>
                    تم تطبيق الكود <strong className="font-mono-num">{appliedCoupon.code}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyCoupon(null);
                      setCouponInput('');
                    }}
                    className="hover:text-[#f3efe6] cursor-pointer"
                    aria-label="إزالة كود الخصم"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>

            {/* Totals Breakdown */}
            <div className="space-y-2.5 border-t border-[#f3efe6]/10 pt-4 text-sm">
              <div className="flex items-center justify-between text-[#c7c0b4]">
                <span>المجموع الفرعي</span>
                <span className="font-mono-num">
                  {formatPrice(subtotal, settings.currencyLabel)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-[#85c6a3]">
                  <span>الخصم</span>
                  <span className="font-mono-num">
                    -{formatPrice(discount, settings.currencyLabel)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#c7c0b4]">
                <span>مصاريف الشحن ({selectedCountry?.name || 'افتراضي'})</span>
                <span className="font-mono-num">
                  {shippingFee === 0
                    ? 'مجاني'
                    : formatPrice(shippingFee, settings.currencyLabel)}
                </span>
              </div>
              {handlingFee > 0 && (
                <div className="flex items-center justify-between text-[#c7c0b4]">
                  <span>رسوم التغليف والتجهيز</span>
                  <span className="font-mono-num">
                    {formatPrice(handlingFee, settings.currencyLabel)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#f3efe6]/10 pt-3 text-base font-semibold text-[#f3efe6]">
                <span>الإجمالي النهائي</span>
                <span className="font-mono-num text-xl text-[#dfc071]">
                  {formatPrice(total, settings.currencyLabel)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/checkout')}
              className="brass-sheen flex w-full items-center justify-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3.5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] cursor-pointer"
            >
              <span>متابعة إلى صفحة ملء البيانات</span>
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="block w-full text-center text-xs text-[#a69f92] hover:text-[#dfc071] cursor-pointer"
            >
              إضافة منتجات أخرى
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
