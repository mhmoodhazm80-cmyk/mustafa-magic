import { useCallback, useEffect, useState } from 'react';
import type {
  CartItem,
  PublicCouponSummary,
  PublicStorePayload,
  StoreProduct,
} from '../lib/storeSchema';
import { fetchPublicStore, getEffectiveStock } from './utils/storeApi';
import { MagicCurtainIntro } from './components/MagicCurtainIntro';
import { MagicAmbientBackground } from './components/MagicAmbientBackground';
import { SuitIcon } from './components/MagicVisuals';
import { StoreHeader } from './components/store/StoreHeader';
import { StoreFooter } from './components/store/StoreFooter';
import { HomePage } from './components/store/HomePage';
import { ShopPage } from './components/store/ShopPage';
import { ProductDetailPage } from './components/store/ProductDetailPage';
import { CartPage } from './components/store/CartPage';
import { CheckoutPage } from './components/store/CheckoutPage';
import { TrackOrderPage } from './components/store/TrackOrderPage';
import { DownloadSitePage } from './components/store/DownloadSitePage';
import { AdminPage } from './components/store/AdminPage';

const CART_STORAGE_KEY = 'mm_store_cart_v1';
const INTRO_SEEN_KEY = 'mm_store_intro_seen_v1';

interface ToastState {
  message: string;
  tone: 'gold' | 'error';
}

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.productId === 'string' && Number(item.quantity) > 0)
      .map((item) => ({
        productId: String(item.productId),
        colorId: typeof item.colorId === 'string' ? item.colorId : undefined,
        quantity: Math.max(1, Math.floor(Number(item.quantity))),
      }));
  } catch {
    return [];
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [store, setStore] = useState<PublicStorePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [cart, setCart] = useState<CartItem[]>(loadSavedCart);
  const [selectedCountryCode, setSelectedCountryCode] = useState('EG');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    summary: PublicCouponSummary;
    discount: number;
  } | null>(null);

  const [showIntro, setShowIntro] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: 'gold' | 'error' = 'gold') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const loadStore = useCallback(async () => {
    setLoadError('');
    try {
      const data = await fetchPublicStore();
      setStore(data);
      const enabled = data.settings.shippingCountries.filter((c) => c.enabled);
      if (enabled.length > 0) {
        setSelectedCountryCode((prev) =>
          enabled.some((c) => c.code === prev) ? prev : enabled[0].code
        );
      }
      if (
        data.settings.magicIntroEnabled &&
        window.location.pathname === '/' &&
        !window.sessionStorage.getItem(INTRO_SEEN_KEY)
      ) {
        setShowIntro(true);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'تعذر تحميل بيانات المتجر');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFinishIntro = useCallback(() => {
    setShowIntro(false);
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  }, []);

  const addToCart = useCallback(
    (product: StoreProduct, colorId: string | undefined, qty: number) => {
      const targetColorId =
        product.hasColors && product.colors.length > 0
          ? colorId || product.colors.find((c) => c.stock > 0)?.id || product.colors[0].id
          : undefined;
      const maxStock = getEffectiveStock(product, targetColorId);
      if (maxStock <= 0) {
        notify('هذا المنتج غير متوفر حالياً', 'error');
        return;
      }

      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.colorId === targetColorId
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(maxStock, updated[idx].quantity + qty),
          };
          return updated;
        }
        return [...prev, { productId: product.id, colorId: targetColorId, quantity: Math.min(maxStock, qty) }];
      });

      notify(`تمت إضافة "${product.name}" إلى السلة`);
    },
    [notify]
  );

  const handleQuickAdd = useCallback(
    (product: StoreProduct, colorId?: string) => {
      addToCart(product, colorId, 1);
    },
    [addToCart]
  );

  const handleBuyNow = useCallback(
    (product: StoreProduct, colorId: string | undefined, qty: number) => {
      addToCart(product, colorId, qty);
      navigate('/checkout');
    },
    [addToCart, navigate]
  );

  const handleUpdateQty = useCallback(
    (productId: string, colorId: string | undefined, qty: number) => {
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId && item.colorId === colorId
            ? { ...item, quantity: Math.max(1, qty) }
            : item
        )
      );
    },
    []
  );

  const handleRemoveItem = useCallback((productId: string, colorId: string | undefined) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.colorId === colorId))
    );
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#09090b] text-[#dfc071]"
      >
        <div className="w-12 h-12 rounded-full border border-[#c9a44c]/30 flex items-center justify-center animate-orbit-slow">
          <SuitIcon suit="spade" className="w-5 h-5" />
        </div>
        <p className="text-xs text-[#a69f92]">جاري تحضير المسرح...</p>
      </div>
    );
  }

  if (loadError || !store) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#09090b] px-4 text-center"
      >
        <SuitIcon suit="diamond" className="w-9 h-9 text-[#c9a44c]" />
        <h1 className="font-display text-3xl font-bold text-[#f3efe6]">تعذر تحميل المتجر</h1>
        <p className="max-w-md text-sm text-[#a69f92]">{loadError || 'حدث خطأ غير متوقع'}</p>
        <button
          type="button"
          onClick={() => void loadStore()}
          className="rounded-md bg-[#c9a44c] px-5 py-2.5 text-sm font-semibold text-[#09090b] cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const productSlugMatch = pathname.match(/^\/product\/([^/]+)$/);
  const matchedProduct = productSlugMatch
    ? store.products.find((p) => p.slug === decodeURIComponent(productSlugMatch[1]) && p.active)
    : undefined;

  return (
    <div dir="rtl" className="stage-backdrop relative flex min-h-screen flex-col bg-[#09090b] text-[#f3efe6]">
      <MagicAmbientBackground />

      {showIntro && (
        <MagicCurtainIntro
          brandName={store.settings.brandName}
          logoUrl={store.settings.logoUrl}
          tagline={store.settings.tagline}
          onFinish={handleFinishIntro}
        />
      )}

      <div className="relative z-10 flex min-h-screen flex-col">
      <StoreHeader
        settings={store.settings}
        currentPath={pathname}
        cartCount={cartCount}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {pathname === '/' && (
          <HomePage
            settings={store.settings}
            products={store.products}
            onNavigate={navigate}
            onQuickAdd={handleQuickAdd}
            onReplayIntro={() => setShowIntro(true)}
          />
        )}

        {pathname === '/shop' && (
          <ShopPage
            settings={store.settings}
            products={store.products}
            onNavigate={navigate}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {productSlugMatch && (
          <ProductDetailPage
            product={matchedProduct}
            allProducts={store.products}
            settings={store.settings}
            onNavigate={navigate}
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
          />
        )}

        {pathname === '/cart' && (
          <CartPage
            cart={cart}
            products={store.products}
            settings={store.settings}
            appliedCoupon={appliedCoupon}
            selectedCountryCode={selectedCountryCode}
            onCountryChange={setSelectedCountryCode}
            onApplyCoupon={setAppliedCoupon}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onNavigate={navigate}
          />
        )}

        {pathname === '/checkout' && (
          <CheckoutPage
            cart={cart}
            products={store.products}
            settings={store.settings}
            appliedCoupon={appliedCoupon}
            selectedCountryCode={selectedCountryCode}
            onCountryChange={setSelectedCountryCode}
            onOrderCreated={() => {
              setCart([]);
              setAppliedCoupon(null);
              void loadStore();
            }}
            onNavigate={navigate}
          />
        )}

        {pathname === '/track' && <TrackOrderPage settings={store.settings} />}

        {pathname === '/download-site' && <DownloadSitePage onNavigate={navigate} />}

        {pathname.startsWith('/admin') && (
          <AdminPage onStoreUpdated={loadStore} onNotify={notify} />
        )}

        {pathname !== '/' &&
          pathname !== '/shop' &&
          !productSlugMatch &&
          pathname !== '/cart' &&
          pathname !== '/checkout' &&
          pathname !== '/track' &&
          pathname !== '/download-site' &&
          !pathname.startsWith('/admin') && (
            <HomePage
              settings={store.settings}
              products={store.products}
              onNavigate={navigate}
              onQuickAdd={handleQuickAdd}
              onReplayIntro={() => setShowIntro(true)}
            />
          )}
      </main>

      <StoreFooter settings={store.settings} onNavigate={navigate} />
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs shadow-2xl animate-stage-enter ${
            toast.tone === 'error'
              ? 'border-[#d45b5b]/60 bg-[#1a1010] text-[#f0aaaa]'
              : 'border-[#c9a44c]/55 bg-[#141310] text-[#dfc071]'
          }`}
        >
          <SuitIcon suit="diamond" className="w-2.5 h-2.5 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
