import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type { StoreProduct, StoreSettings } from '../../../lib/storeSchema';
import {
  formatPrice,
  getEffectiveStock,
  safeExternalHref,
} from '../../utils/storeApi';
import { MagicOrnamentRule, SafeProductImage, SuitIcon } from '../MagicVisuals';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  product: StoreProduct | undefined;
  allProducts: StoreProduct[];
  settings: StoreSettings;
  onNavigate: (path: string) => void;
  onAddToCart: (product: StoreProduct, colorId: string | undefined, qty: number) => void;
  onBuyNow: (product: StoreProduct, colorId: string | undefined, qty: number) => void;
}

export function ProductDetailPage({
  product,
  allProducts,
  settings,
  onNavigate,
  onAddToCart,
  onBuyNow,
}: ProductDetailPageProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
    if (product?.hasColors && product.colors.length > 0) {
      const firstAvail = product.colors.find((c) => c.stock > 0) || product.colors[0];
      setSelectedColorId(firstAvail?.id);
    } else {
      setSelectedColorId(undefined);
    }
  }, [product?.id, product?.hasColors, product?.colors]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <SuitIcon suit="spade" className="mx-auto w-12 h-12 text-[#c9a44c]/60" />
        <h1 className="mt-4 font-display text-3xl font-bold text-[#f3efe6]">
          المنتج غير موجود
        </h1>
        <p className="mt-2 text-sm text-[#a69f92]">
          ربما تم إخفاء هذا المنتج أو تغيير رابطه مؤخراً.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3 text-sm font-semibold text-[#09090b] cursor-pointer"
        >
          <span>العودة إلى المتجر</span>
        </button>
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : [''];
  const selectedColor = product.hasColors
    ? product.colors.find((c) => c.id === selectedColorId)
    : undefined;
  const availableStock = getEffectiveStock(product, selectedColorId);
  const outOfStock = availableStock <= 0;
  const safeVideo = safeExternalHref(product.videoUrl);
  const hasDiscount =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price;
  const related = allProducts
    .filter((p) => p.active && p.id !== product.id)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 3);

  const clampQty = (next: number) => Math.max(1, Math.min(Math.max(1, availableStock), next));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-28 sm:px-6 lg:px-8 lg:pb-16 animate-stage-enter">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => onNavigate('/shop')}
        className="inline-flex items-center gap-2 text-xs text-[#a69f92] hover:text-[#dfc071] transition-colors cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى المتجر</span>
        <span className="text-[#7a7469]">/</span>
        <span className="text-[#c9a44c]">{product.category}</span>
      </button>

      {/* Main Split Layout */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Sticky Gallery */}
        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-24 space-y-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#c9a44c]/25 bg-[#121216]">
              <SafeProductImage
                src={images[activeImage]}
                alt={product.name}
                fallbackTitle={product.name}
                className="h-full w-full object-cover"
              />
              {hasDiscount && (
                <span className="font-mono-num absolute top-4 right-4 rounded bg-[#c9a44c] px-2.5 py-1 text-xs font-semibold text-[#09090b]">
                  وفر {formatPrice(product.compareAtPrice! - product.price, settings.currencyLabel)}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`aspect-[4/3] overflow-hidden rounded-lg border transition-colors cursor-pointer ${
                      activeImage === idx
                        ? 'border-[#c9a44c]'
                        : 'border-[#f3efe6]/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeProductImage
                      src={img}
                      alt={`${product.name} - صورة ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {safeVideo && (
              <a
                href={safeVideo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#c9a44c]/35 bg-[#121216] px-4 py-2.5 text-xs text-[#dfc071] hover:border-[#c9a44c] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>مشاهدة فيديو عرض الخدعة</span>
              </a>
            )}
          </div>
        </div>

        {/* Product Info & Purchase Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#f3efe6]/10 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#c9a44c]">
              <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
              <span>{product.category}</span>
              <span className="text-[#7a7469]">·</span>
              <span>المستوى: {product.difficulty}</span>
              {product.sku && (
                <>
                  <span className="text-[#7a7469]">·</span>
                  <span className="font-mono-num text-[#a69f92]" dir="ltr">
                    {product.sku}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f3efe6] leading-tight">
              {product.name}
            </h1>

            {product.subtitle && (
              <p className="text-sm text-[#c7c0b4]">{product.subtitle}</p>
            )}

            <div className="flex items-baseline gap-4 pt-3">
              <span className="font-mono-num text-3xl font-semibold text-[#dfc071]">
                {formatPrice(product.price, settings.currencyLabel)}
              </span>
              {hasDiscount && (
                <span className="font-mono-num text-base text-[#7a7469] line-through">
                  {formatPrice(product.compareAtPrice!, settings.currencyLabel)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm leading-8 text-[#d8d2c7]">{product.shortDescription}</p>

          {/* Color Variants Selector */}
          {product.hasColors && product.colors.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a69f92]">
                  اختر اللون:{' '}
                  <strong className="text-[#f3efe6] font-medium">
                    {selectedColor?.name || '-'}
                  </strong>
                </span>
                <span className="font-mono-num text-[#c9a44c]">
                  {selectedColor
                    ? selectedColor.stock > 0
                      ? `متوفر ${selectedColor.stock} قطعة`
                      : 'نفد هذا اللون'
                    : ''}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((color) => {
                  const active = color.id === selectedColorId;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => {
                        setSelectedColorId(color.id);
                        setQuantity(1);
                      }}
                      className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#c9a44c] bg-[#c9a44c]/12 text-[#f3efe6]'
                          : 'border-[#f3efe6]/14 bg-[#121216] text-[#a69f92] hover:border-[#f3efe6]/35'
                      } ${color.stock <= 0 ? 'opacity-50' : ''}`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-[#f3efe6]/40 shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock & Quantity Stepper */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center rounded-md border border-[#f3efe6]/16 bg-[#121216]">
              <button
                type="button"
                onClick={() => setQuantity((q) => clampQty(q - 1))}
                disabled={outOfStock || quantity <= 1}
                aria-label="إنقاص الكمية"
                className="p-3 text-[#f3efe6] hover:text-[#dfc071] disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-num min-w-[44px] text-center text-sm font-medium text-[#f3efe6]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => clampQty(q + 1))}
                disabled={outOfStock || quantity >= availableStock}
                aria-label="زيادة الكمية"
                className="p-3 text-[#f3efe6] hover:text-[#dfc071] disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs">
              {outOfStock ? (
                <span className="text-[#e89191]">نفدت الكمية حالياً</span>
              ) : (
                <span className="text-[#85c6a3] font-mono-num">
                  متوفر في المخزون ({availableStock} قطعة)
                </span>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product, selectedColorId, quantity)}
              className="brass-sheen inline-flex items-center justify-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3.5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <span>شراء الآن وإتمام الطلب</span>
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product, selectedColorId, quantity)}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#c9a44c]/55 bg-[#121216] px-6 py-3.5 text-sm font-medium text-[#dfc071] transition-colors hover:bg-[#c9a44c]/12 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>أضف إلى السلة</span>
            </button>
          </div>

          {/* Quick Spec Strip */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#f3efe6]/10 bg-[#121216] p-4 sm:grid-cols-3 text-xs">
            <div className="flex items-center gap-2 text-[#c7c0b4]">
              <Truck className="w-4 h-4 text-[#c9a44c] shrink-0" />
              <span>شحن محسوب حسب الدولة</span>
            </div>
            {product.performanceTime && (
              <div className="flex items-center gap-2 text-[#c7c0b4]">
                <Clock className="w-4 h-4 text-[#c9a44c] shrink-0" />
                <span>مدة الأداء: {product.performanceTime}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-[#c7c0b4]">
              <Package className="w-4 h-4 text-[#c9a44c] shrink-0" />
              <span>
                {product.weightGrams
                  ? `الوزن: ${product.weightGrams} جم`
                  : 'تغليف محمي للشحن'}
              </span>
            </div>
          </div>

          {/* Full Description Section */}
          <div className="space-y-4 border-t border-[#f3efe6]/10 pt-6">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
              وصف الخدعة والتفاصيل الكاملة
            </h2>
            <p className="whitespace-pre-line text-sm leading-8 text-[#c7c0b4]">
              {product.fullDescription || product.shortDescription}
            </p>
          </div>

          {/* What's Included */}
          {product.whatsIncluded && product.whatsIncluded.length > 0 && (
            <div className="space-y-3 rounded-xl border border-[#c9a44c]/20 bg-[#121216] p-5">
              <h3 className="font-display text-xl font-bold text-[#f3efe6]">
                ماذا تتضمن العلبة؟
              </h3>
              <ul className="space-y-2 text-sm text-[#c7c0b4]">
                {product.whatsIncluded.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#c9a44c] shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20">
          <MagicOrnamentRule className="mb-12" />
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-bold text-[#f3efe6]">
              خدع قد تعجبك أيضاً
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="text-xs text-[#dfc071] hover:text-[#f3efe6] cursor-pointer"
            >
              تصفح الكل
            </button>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                currencyLabel={settings.currencyLabel}
                onOpenProduct={(slug) => onNavigate(`/product/${slug}`)}
                onQuickAdd={(p, cId) => onAddToCart(p, cId, 1)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#c9a44c]/30 bg-[#0c0c10]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div>
          <div className="font-mono-num text-base font-semibold text-[#dfc071]">
            {formatPrice(product.price * quantity, settings.currencyLabel)}
          </div>
          <div className="text-[11px] text-[#a69f92] truncate max-w-[160px]">
            {selectedColor ? selectedColor.name : product.name}
          </div>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onBuyNow(product, selectedColorId, quantity)}
          className="rounded-md bg-[#c9a44c] px-5 py-2.5 text-xs font-semibold text-[#09090b] disabled:opacity-45 cursor-pointer"
        >
          {outOfStock ? 'نفدت الكمية' : 'شراء الآن'}
        </button>
      </div>
    </div>
  );
}
