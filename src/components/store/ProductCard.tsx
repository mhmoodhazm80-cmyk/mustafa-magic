import { ShoppingBag } from 'lucide-react';
import type { StoreProduct } from '../../../lib/storeSchema';
import { formatPrice, getEffectiveStock } from '../../utils/storeApi';
import { SafeProductImage, SuitIcon } from '../MagicVisuals';

interface ProductCardProps {
  product: StoreProduct;
  currencyLabel: string;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: StoreProduct, colorId?: string) => void;
}

export function ProductCard({
  product,
  currencyLabel,
  onOpenProduct,
  onQuickAdd,
}: ProductCardProps) {
  const totalStock = getEffectiveStock(product);
  const outOfStock = totalStock <= 0;
  const firstAvailableColor = product.hasColors
    ? product.colors.find((c) => c.stock > 0) || product.colors[0]
    : undefined;
  const hasDiscount =
    typeof product.compareAtPrice === 'number' && product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100)
    : 0;

  return (
    <article className="group flex flex-col rounded-lg border border-[#f3efe6]/10 bg-[#121216] overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#c9a44c]/45">
      {/* Uniform 4:3 media container */}
      <button
        type="button"
        onClick={() => onOpenProduct(product.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#0c0c10] cursor-pointer text-right"
        aria-label={`عرض تفاصيل ${product.name}`}
      >
        <SafeProductImage
          src={product.images[0]}
          alt={product.name}
          fallbackTitle={product.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/70 via-transparent to-transparent" />

        {hasDiscount && (
          <span className="font-mono-num absolute top-3 right-3 rounded bg-[#c9a44c] px-2 py-0.5 text-[11px] font-semibold text-[#09090b]">
            -{discountPct}%
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-3 left-3 rounded border border-[#d45b5b]/50 bg-[#09090b]/85 px-2.5 py-1 text-[11px] text-[#e89191]">
            نفدت الكمية
          </span>
        )}
      </button>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#a69f92]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <SuitIcon suit="diamond" className="w-2 h-2 text-[#c9a44c] shrink-0" />
            <span>{product.category}</span>
            <span className="text-[#7a7469]">·</span>
            <span>{product.difficulty}</span>
          </span>
          {!outOfStock && totalStock <= 5 && (
            <span className="text-[#dfc071] shrink-0 font-mono-num">متبقي {totalStock}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="mt-2 text-right cursor-pointer"
        >
          <h3 className="font-display text-xl font-bold leading-snug text-[#f3efe6] transition-colors group-hover:text-[#dfc071] line-clamp-1">
            {product.name}
          </h3>
        </button>

        <p className="mt-1.5 text-xs leading-relaxed text-[#a69f92] line-clamp-2">
          {product.shortDescription || product.subtitle}
        </p>

        {/* Color dots preview */}
        {product.hasColors && product.colors.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5" aria-label="الألوان المتوفرة">
            {product.colors.slice(0, 5).map((color) => (
              <span
                key={color.id}
                title={`${color.name} (${color.stock})`}
                className={`h-3.5 w-3.5 rounded-full border ${
                  color.stock > 0 ? 'border-[#f3efe6]/35' : 'border-[#f3efe6]/15 opacity-40'
                }`}
                style={{ backgroundColor: color.hex }}
              />
            ))}
            {product.colors.length > 5 && (
              <span className="text-[11px] text-[#a69f92] font-mono-num">
                +{product.colors.length - 5}
              </span>
            )}
          </div>
        )}

        {/* Footer price + quick add aligned on one datum */}
        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-[#f3efe6]/8">
          <div className="flex flex-col">
            <span className="font-mono-num text-lg font-semibold text-[#dfc071]">
              {formatPrice(product.price, currencyLabel)}
            </span>
            {hasDiscount && (
              <span className="font-mono-num text-xs text-[#7a7469] line-through">
                {formatPrice(product.compareAtPrice!, currencyLabel)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product, firstAvailableColor?.id)}
            className={`brass-sheen inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              outOfStock
                ? 'cursor-not-allowed border border-[#f3efe6]/10 bg-[#18181d] text-[#7a7469]'
                : 'cursor-pointer border border-[#c9a44c]/45 bg-[#c9a44c]/12 text-[#dfc071] hover:bg-[#c9a44c] hover:text-[#09090b]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'غير متوفر' : 'أضف للسلة'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
