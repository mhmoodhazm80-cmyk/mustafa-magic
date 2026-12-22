import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Globe2,
  Play,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { ProductCategory, StoreProduct, StoreSettings } from '../../../lib/storeSchema';
import { formatPrice } from '../../utils/storeApi';
import { MagicOrnamentRule, SafeProductImage, SuitIcon } from '../MagicVisuals';
import { PickACardTrick } from './PickACardTrick';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  settings: StoreSettings;
  products: StoreProduct[];
  onNavigate: (path: string) => void;
  onQuickAdd: (product: StoreProduct, colorId?: string) => void;
  onReplayIntro: () => void;
}

export function HomePage({
  settings,
  products,
  onNavigate,
  onQuickAdd,
  onReplayIntro,
}: HomePageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | ProductCategory>('الكل');
  const [openFaqId, setOpenFaqId] = useState<string | null>(settings.faqs[0]?.id || null);

  const activeProducts = products.filter((p) => p.active);
  const categories = Array.from(
    new Set([
      ...(settings.categories || []),
      ...activeProducts.map((p) => p.category),
    ].filter(Boolean))
  );
  const spotlightProduct =
    activeProducts.find((p) => p.featured) || activeProducts[0];

  const featuredList =
    selectedCategory === 'الكل'
      ? activeProducts.filter((p) => p.featured).slice(0, 6).length > 0
        ? activeProducts.filter((p) => p.featured).slice(0, 6)
        : activeProducts.slice(0, 6)
      : activeProducts.filter((p) => p.category === selectedCategory).slice(0, 6);

  const enabledCountries = settings.shippingCountries.filter((c) => c.enabled);

  return (
    <div className="animate-stage-enter">
      {/* Stage Hero */}
      <section className="relative overflow-hidden border-b border-[#c9a44c]/18">
        {/* Background photography with dramatic dark vignette */}
        <div className="absolute inset-0">
          <SafeProductImage
            src={settings.heroImageUrl}
            alt={settings.brandName}
            className="h-full w-full object-cover opacity-38"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#09090b]/92 via-[#09090b]/70 to-[#09090b]/42" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/82 via-transparent to-[#09090b]/35" />
        </div>

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          {/* Copy Column */}
          <div className="lg:col-span-7 space-y-6 text-right">
            <div className="inline-flex items-center gap-2 text-xs text-[#dfc071]">
              <SuitIcon suit="spade" className="w-3.5 h-3.5 text-[#c9a44c]" />
              <span>{settings.heroKicker}</span>
            </div>

            <h1 className="mm-gold-shimmer font-display text-4xl font-bold leading-[1.2] sm:text-5xl lg:text-6xl">
              {settings.heroTitle}
            </h1>

            <p className="max-w-2xl text-sm leading-8 text-[#c7c0b4] sm:text-base">
              {settings.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/shop')}
                className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-3.5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-[#dfc071] cursor-pointer"
              >
                <span>{settings.heroCtaText || 'استكشف المتجر'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/track')}
                className="inline-flex items-center gap-2 rounded-md border border-[#f3efe6]/20 bg-[#121216]/75 px-5 py-3.5 text-sm text-[#f3efe6] transition-colors hover:border-[#c9a44c]/60 hover:text-[#dfc071] cursor-pointer"
              >
                <span>تتبع طلبك</span>
              </button>

              {settings.magicIntroEnabled && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#a69f92] hover:text-[#dfc071] transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>إعادة العرض السحري</span>
                </button>
              )}
            </div>

            {/* Quiet Hero Metrics */}
            <div className="flex flex-wrap items-center gap-8 pt-6 border-t border-[#f3efe6]/10 text-xs text-[#a69f92]">
              <div>
                <div className="font-mono-num text-2xl font-semibold text-[#dfc071]">
                  {activeProducts.length}
                </div>
                <div className="mt-0.5">خدعة وأداة مختارة</div>
              </div>
              <div>
                <div className="font-mono-num text-2xl font-semibold text-[#dfc071]">
                  {enabledCountries.length}
                </div>
                <div className="mt-0.5">دول متاحة للشحن</div>
              </div>
              <div>
                <div className="font-mono-num text-2xl font-semibold text-[#dfc071]">
                  {categories.length}
                </div>
                <div className="mt-0.5">أقسام متخصصة</div>
              </div>
            </div>
          </div>

          {/* Focal Levitating Artifact */}
          {spotlightProduct && (
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-sm">
                <div className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(201,164,76,0.2)_0%,transparent_70%)]" />
                <div className="animate-levitate relative overflow-hidden rounded-xl border border-[#c9a44c]/40 bg-[#121216]/95 shadow-[0_30px_70px_rgba(0,0,0,0.65)]">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/product/${spotlightProduct.slug}`)}
                    className="block w-full text-right cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#0b0b0e]">
                      <SafeProductImage
                        src={spotlightProduct.images[0]}
                        alt={spotlightProduct.name}
                        fallbackTitle={spotlightProduct.name}
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-transparent to-transparent" />
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[#c9a44c]">
                        <span className="inline-flex items-center gap-1.5">
                          <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
                          <span>اختيار المسرح لهذا الأسبوع</span>
                        </span>
                        <span>{spotlightProduct.difficulty}</span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
                        {spotlightProduct.name}
                      </h2>
                      <p className="text-xs leading-relaxed text-[#a69f92] line-clamp-2">
                        {spotlightProduct.shortDescription}
                      </p>
                      <div className="flex items-center justify-between pt-3 border-t border-[#f3efe6]/10">
                        <span className="font-mono-num text-lg font-semibold text-[#dfc071]">
                          {formatPrice(spotlightProduct.price, settings.currencyLabel)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#f3efe6]">
                          <span>عرض التفاصيل</span>
                          <ArrowLeft className="w-3.5 h-3.5 text-[#c9a44c]" />
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quiet Assurance Strip */}
      <section className="border-b border-[#f3efe6]/8 bg-[#0c0c10]/72 backdrop-blur-[2px]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#f3efe6]/8 px-4 sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-x-reverse sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5 py-5 sm:px-6 sm:first:pr-0">
            <Truck className="w-5 h-5 text-[#c9a44c] shrink-0" />
            <div>
              <div className="text-sm font-medium text-[#f3efe6]">شحن سريع ومؤمّن</div>
              <div className="text-xs text-[#a69f92]">
                رسوم ومواعيد واضحة لكل دولة في صفحة الشراء
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3.5 py-5 sm:px-6">
            <ShieldCheck className="w-5 h-5 text-[#c9a44c] shrink-0" />
            <div>
              <div className="text-sm font-medium text-[#f3efe6]">جودة مسرحية أصلية</div>
              <div className="text-xs text-[#a69f92]">
                كل أداة يتم فحصها قبل الشحن لضمان دقة الأداء
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3.5 py-5 sm:px-6 sm:last:pl-0">
            <Globe2 className="w-5 h-5 text-[#c9a44c] shrink-0" />
            <div>
              <div className="text-sm font-medium text-[#f3efe6]">توصيل داخل مصر والخليج</div>
              <div className="text-xs text-[#a69f92]">
                دفع إلكتروني مرن وتحويل كاش وإنستاباي موثّق
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
              <SuitIcon suit="club" className="w-3 h-3" />
              <span>مجموعة المتجر المختارة</span>
            </div>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
              أبرز الخدع والأدوات السحرية
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="inline-flex items-center gap-2 self-start sm:self-auto text-sm text-[#dfc071] hover:text-[#f3efe6] transition-colors cursor-pointer"
          >
            <span>عرض المتجر بالكامل</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Clean underline category filter tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#f3efe6]/10 pb-3">
          <button
            type="button"
            onClick={() => setSelectedCategory('الكل')}
            className={`px-3.5 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
              selectedCategory === 'الكل'
                ? 'bg-[#c9a44c] text-[#09090b] font-semibold'
                : 'text-[#a69f92] hover:bg-[#18181d] hover:text-[#f3efe6]'
            }`}
          >
            الكل
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#c9a44c] text-[#09090b] font-semibold'
                  : 'text-[#a69f92] hover:bg-[#18181d] hover:text-[#f3efe6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {featuredList.length === 0 ? (
          <div className="mt-10 rounded-lg border border-[#f3efe6]/10 bg-[#121216] p-12 text-center text-sm text-[#a69f92]">
            لا توجد منتجات مضافة في هذا القسم حالياً.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredList.map((product) => (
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
      </section>

      {/* Interactive Stage Illusion */}
      <PickACardTrick onExploreShop={() => onNavigate('/shop')} />

      {/* About / Craftsmanship & Shipping Overview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
              <SuitIcon suit="heart" className="w-3 h-3" />
              <span>عن {settings.brandName}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
              {settings.aboutTitle || `قصة ${settings.brandName}`}
            </h2>
            <p className="whitespace-pre-line text-sm leading-8 text-[#c7c0b4]">
              {settings.aboutBody}
            </p>
            <MagicOrnamentRule className="max-w-xs pt-2" />
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl border border-[#c9a44c]/25 bg-[#121216] p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-[#f3efe6]">
                دول الشحن وأسعار التوصيل الحالية
              </h3>
              <p className="mt-1.5 text-xs text-[#a69f92]">
                تُحدّث هذه القائمة تلقائياً من لوحة إدارة المتجر وتُطبَّق مباشرة داخل صفحة إتمام الطلب.
              </p>

              <div className="mt-6 divide-y divide-[#f3efe6]/8">
                {enabledCountries.map((country) => (
                  <div
                    key={country.id}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <div>
                      <div className="text-[#f3efe6] font-medium">{country.name}</div>
                      <div className="text-xs text-[#a69f92]">
                        المدة المتوقعة: {country.estimatedDays}
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="font-mono-num text-[#dfc071] font-semibold">
                        {formatPrice(country.fee, settings.currencyLabel)}
                      </div>
                      <div className="text-[11px] text-[#7a7469]">
                        {country.codAllowed ? 'متاح الدفع عند الاستلام' : 'تحويل مسبق فقط'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {settings.freeShippingThreshold > 0 && (
                <div className="mt-5 rounded-md border border-[#c9a44c]/25 bg-[#c9a44c]/8 px-4 py-3 text-xs text-[#dfc071]">
                  الشحن المجاني داخل مصر للطلبات التي تتجاوز{' '}
                  <span className="font-mono-num font-semibold">
                    {formatPrice(settings.freeShippingThreshold, settings.currencyLabel)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FAQs Accordion */}
      {settings.faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
              الأسئلة الشائعة
            </h2>
            <p className="mt-2 text-sm text-[#a69f92]">
              كل ما تحتاج معرفته عن الطلب، الشحن، والتحويلات المالية
            </p>
          </div>

          <div className="divide-y divide-[#f3efe6]/10 rounded-xl border border-[#f3efe6]/10 bg-[#121216]">
            {settings.faqs.map((faq) => {
              const open = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(open ? null : faq.id)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right text-sm font-medium text-[#f3efe6] hover:text-[#dfc071] transition-colors cursor-pointer sm:px-6"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#c9a44c] shrink-0 transition-transform duration-200 ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-5 text-sm leading-7 text-[#a69f92] sm:px-6">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
