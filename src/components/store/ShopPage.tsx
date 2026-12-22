import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  DifficultyLevel,
  ProductCategory,
  StoreProduct,
  StoreSettings,
} from '../../../lib/storeSchema';
import { SuitIcon } from '../MagicVisuals';
import { ProductCard } from './ProductCard';

interface ShopPageProps {
  settings: StoreSettings;
  products: StoreProduct[];
  onNavigate: (path: string) => void;
  onQuickAdd: (product: StoreProduct, colorId?: string) => void;
}

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'newest';

const DIFFICULTIES: Array<'الكل' | DifficultyLevel> = ['الكل', 'مبتدئ', 'متوسط', 'محترف'];

export function ShopPage({ settings, products, onNavigate, onQuickAdd }: ShopPageProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'الكل' | ProductCategory>('الكل');
  const [difficulty, setDifficulty] = useState<'الكل' | DifficultyLevel>('الكل');
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          ...(settings.categories || []),
          ...activeProducts.map((p) => p.category),
        ].filter(Boolean))
      ),
    [activeProducts, settings.categories]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      if (category !== 'الكل' && p.category !== category) return false;
      if (difficulty !== 'الكل' && p.difficulty !== difficulty) return false;
      if (query) {
        const hay = `${p.name} ${p.subtitle} ${p.shortDescription} ${p.category} ${p.sku}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest') sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [activeProducts, category, difficulty, search, sortBy]);

  const hasFilters = Boolean(search.trim()) || category !== 'الكل' || difficulty !== 'الكل';

  const resetFilters = () => {
    setSearch('');
    setCategory('الكل');
    setDifficulty('الكل');
    setSortBy('featured');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-stage-enter">
      {/* Page Header */}
      <div className="border-b border-[#f3efe6]/10 pb-8">
        <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
          <SuitIcon suit="spade" className="w-3 h-3" />
          <span>كتالوج {settings.brandName}</span>
        </div>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#f3efe6]">
          جميع الخدع والأدوات السحرية
        </h1>
        <p className="mt-2 text-sm text-[#a69f92]">
          اضغط على أي منتج لعرض صفحة الوصف الكاملة، محتويات العلبة، والألوان المتاحة.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-8 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a69f92]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الخدعة أو النوع أو الكود..."
              className="w-full rounded-md border border-[#f3efe6]/14 bg-[#121216] py-2.5 pr-10 pl-4 text-sm text-[#f3efe6] placeholder-[#7a7469] focus:border-[#c9a44c] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <SlidersHorizontal className="w-4 h-4 text-[#c9a44c] shrink-0" />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'الكل' | DifficultyLevel)}
              aria-label="تصفية حسب المستوى"
              className="w-full rounded-md border border-[#f3efe6]/14 bg-[#121216] px-3 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            >
              {DIFFICULTIES.map((lvl) => (
                <option key={lvl} value={lvl}>
                  المستوى: {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="ترتيب المنتجات"
              className="w-full rounded-md border border-[#f3efe6]/14 bg-[#121216] px-3 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            >
              <option value="featured">الترتيب: المميزة أولاً</option>
              <option value="newest">الترتيب: الأحدث</option>
              <option value="price_asc">السعر: من الأقل للأعلى</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('الكل')}
              className={`rounded-md px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                category === 'الكل'
                  ? 'bg-[#c9a44c] font-semibold text-[#09090b]'
                  : 'border border-[#f3efe6]/12 bg-[#121216] text-[#a69f92] hover:text-[#f3efe6]'
              }`}
            >
              الكل ({activeProducts.length})
            </button>
            {categories.map((cat) => {
              const count = activeProducts.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#c9a44c] font-semibold text-[#09090b]'
                      : 'border border-[#f3efe6]/12 bg-[#121216] text-[#a69f92] hover:text-[#f3efe6]'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#a69f92]">
            <span className="font-mono-num">{filtered.length} نتيجة</span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#dfc071] hover:text-[#f3efe6] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>مسح التصفية</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-14 rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-14 text-center">
          <SuitIcon suit="spade" className="mx-auto w-9 h-9 text-[#c9a44c]/60" />
          <p className="mt-4 text-sm text-[#f3efe6]">لم يتم العثور على منتجات مطابقة لبحثك.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-md border border-[#c9a44c]/45 px-5 py-2 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
          >
            إظهار جميع المنتجات
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currencyLabel={settings.currencyLabel}
              onOpenProduct={(slug) => onNavigate(`/product/${slug}`)}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
}
