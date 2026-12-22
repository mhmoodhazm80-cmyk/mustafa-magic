import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { StoreSettings } from '../../../lib/storeSchema';
import { SafeProductImage, SuitIcon } from '../MagicVisuals';

export type StoreRoutePath =
  | '/'
  | '/shop'
  | '/cart'
  | '/checkout'
  | '/track'
  | '/download-site'
  | '/admin'
  | `/product/${string}`;

interface StoreHeaderProps {
  settings: StoreSettings;
  currentPath: string;
  cartCount: number;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
  { path: '/', label: 'الرئيسية' },
  { path: '/shop', label: 'المتجر' },
  { path: '/track', label: 'تتبع الطلب' },
  { path: '/download-site', label: 'تحميل ملف الموقع' },
];

export function StoreHeader({
  settings,
  currentPath,
  cartCount,
  onNavigate,
}: StoreHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const showAnnouncement =
    settings.announcementEnabled &&
    Boolean(settings.announcementText?.trim()) &&
    !announcementDismissed &&
    !currentPath.startsWith('/admin');

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    if (path === '/shop') return currentPath === '/shop' || currentPath.startsWith('/product/');
    return currentPath.startsWith(path);
  };

  const handleNav = (path: string) => {
    setMenuOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {showAnnouncement && (
        <div className="relative flex h-9 items-center justify-center bg-[#14110b] border-b border-[#c9a44c]/25 px-10 text-[12px] text-[#dfc071]">
          <span className="inline-flex items-center gap-2 truncate">
            <SuitIcon suit="diamond" className="w-2.5 h-2.5 shrink-0 text-[#c9a44c]" />
            <span className="truncate">{settings.announcementText}</span>
            <SuitIcon suit="diamond" className="w-2.5 h-2.5 shrink-0 text-[#c9a44c]" />
          </span>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="إغلاق الشريط الإعلاني"
            className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-[#a69f92] hover:text-[#f3efe6] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#09090b]/88 backdrop-blur-md border-b border-[#c9a44c]/18">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand mark & wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-3 text-right shrink-0 cursor-pointer group"
            aria-label={`الانتقال إلى الرئيسية - ${settings.brandName}`}
          >
            <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-b from-[#dfc071] to-[#6e5620] shrink-0 transition-transform duration-300 group-hover:scale-105">
              <SafeProductImage
                src={settings.logoUrl}
                alt={settings.brandName}
                fallbackTitle={settings.brandName}
                className="w-full h-full rounded-full object-cover bg-[#0b0b0e]"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-xl sm:text-2xl font-bold text-[#f3efe6] whitespace-nowrap">
                {settings.brandName}
              </span>
              <span className="hidden sm:block text-[11px] text-[#c9a44c]/85 whitespace-nowrap">
                {settings.tagline}
              </span>
            </div>
          </button>

          {/* Zone 2: Center navigation links (<= 4 concise items) */}
          <nav
            className="hidden md:flex items-center gap-1 lg:gap-2"
            aria-label="التنقل الرئيسي"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`relative px-4 py-2 text-sm whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-[#dfc071] font-medium'
                      : 'text-[#a69f92] hover:text-[#f3efe6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-4 bottom-0 h-[2px] bg-[#c9a44c]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Cart action + mobile menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('/cart')}
              className={`brass-sheen relative inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm whitespace-nowrap transition-colors cursor-pointer ${
                currentPath === '/cart' || currentPath === '/checkout'
                  ? 'border-[#c9a44c] bg-[#c9a44c]/15 text-[#dfc071]'
                  : 'border-[#c9a44c]/35 bg-[#121216] text-[#f3efe6] hover:border-[#c9a44c]'
              }`}
              aria-label={`سلة التسوق (${cartCount} منتج)`}
            >
              <ShoppingBag className="w-4 h-4 text-[#c9a44c]" />
              <span className="hidden sm:inline">السلة</span>
              <span className="font-mono-num min-w-[20px] rounded bg-[#c9a44c] px-1.5 py-0.5 text-center text-[11px] font-semibold text-[#09090b] leading-none">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center rounded-md border border-[#f3efe6]/15 bg-[#121216] p-2 text-[#f3efe6] hover:border-[#c9a44c]/50 transition-colors cursor-pointer"
              aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <div className="md:hidden bg-[#0e0e12] border-b border-[#c9a44c]/25 px-4 py-4 animate-stage-enter">
          <nav className="flex flex-col gap-1" aria-label="قائمة الجوال">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`flex items-center justify-between rounded-md px-3.5 py-3 text-sm text-right transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#c9a44c]/12 text-[#dfc071] font-medium'
                      : 'text-[#d8d2c7] hover:bg-[#18181d]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <SuitIcon suit="diamond" className="w-3 h-3 text-[#c9a44c]" />}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
