import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { StoreSettings } from '../../../lib/storeSchema';
import { buildWhatsappUrl, safeExternalHref } from '../../utils/storeApi';
import { MagicOrnamentRule, SafeProductImage, SuitIcon } from '../MagicVisuals';

interface StoreFooterProps {
  settings: StoreSettings;
  onNavigate: (path: string) => void;
}

export function StoreFooter({ settings, onNavigate }: StoreFooterProps) {
  const socialLinks = [
    { label: 'إنستجرام', url: safeExternalHref(settings.social.instagram) },
    { label: 'تيك توك', url: safeExternalHref(settings.social.tiktok) },
    { label: 'يوتيوب', url: safeExternalHref(settings.social.youtube) },
    { label: 'فيسبوك', url: safeExternalHref(settings.social.facebook) },
    { label: 'تيليجرام', url: safeExternalHref(settings.social.telegram) },
    {
      label: 'واتساب',
      url: settings.social.whatsapp
        ? buildWhatsappUrl(settings.social.whatsapp, `مرحباً، أستفسر عن منتجات ${settings.brandName}`)
        : '',
    },
  ].filter((item) => Boolean(item.url));

  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-[#c9a44c]/18 bg-[#070709]/84 backdrop-blur-[2px] text-[#a69f92]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full p-0.5 bg-gradient-to-b from-[#dfc071] to-[#6e5620] shrink-0">
                <SafeProductImage
                  src={settings.logoUrl}
                  alt={settings.brandName}
                  fallbackTitle={settings.brandName}
                  className="w-full h-full rounded-full object-cover bg-[#0b0b0e]"
                />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
                  {settings.brandName}
                </h2>
                <p className="text-xs text-[#c9a44c]">{settings.tagline}</p>
              </div>
            </div>
            <p className="text-sm leading-7 text-[#a69f92]">
              أدوات السحر وألعاب خفة اليد والمقالب الاحترافية المختارة بعناية، مع شرح عملي ودعم مباشر حتى إتقان كل خدعة.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-display text-xl text-[#f3efe6]">روابط سريعة</h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'الصفحة الرئيسية', path: '/' },
                { label: 'تصفح جميع المنتجات', path: '/shop' },
                { label: 'سلة المشتريات', path: '/cart' },
                { label: 'تتبع حالة الطلب', path: '/track' },
                { label: 'تحميل ملف الموقع (مؤقت)', path: '/download-site' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.path)}
                    className="inline-flex items-center gap-2 hover:text-[#dfc071] transition-colors cursor-pointer"
                  >
                    <SuitIcon suit="diamond" className="w-2 h-2 text-[#c9a44c]/60" />
                    <span>{link.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Payment summary */}
          <div className="space-y-4">
            <h3 className="font-display text-xl text-[#f3efe6]">التواصل والدفع</h3>
            <ul className="space-y-3 text-sm">
              {settings.contactPhone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#c9a44c] shrink-0 mt-0.5" />
                  <span className="font-mono-num" dir="ltr">
                    {settings.contactPhone}
                  </span>
                </li>
              )}
              {settings.contactEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#c9a44c] shrink-0 mt-0.5" />
                  <span className="font-mono-num break-all" dir="ltr">
                    {settings.contactEmail}
                  </span>
                </li>
              )}
              {settings.contactAddress && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#c9a44c] shrink-0 mt-0.5" />
                  <span>{settings.contactAddress}</span>
                </li>
              )}
              {settings.workingHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#c9a44c] shrink-0 mt-0.5" />
                  <span>{settings.workingHours}</span>
                </li>
              )}
            </ul>
          </div>

          {/* Social & Transfer Numbers */}
          <div className="space-y-4">
            <h3 className="font-display text-xl text-[#f3efe6]">حساباتنا والتحويل</h3>
            {(settings.payment.allowCashWallet && settings.payment.cashWalletNumber) && (
              <div className="rounded-md border border-[#f3efe6]/10 bg-[#121216] p-3 text-xs space-y-1">
                <div className="text-[#c9a44c]">{settings.payment.cashWalletLabel || 'محفظة كاش'}</div>
                <div className="font-mono-num text-[#f3efe6] text-sm" dir="ltr">
                  {settings.payment.cashWalletNumber}
                </div>
              </div>
            )}
            {(settings.payment.allowInstapay && settings.payment.instapayHandle) && (
              <div className="rounded-md border border-[#f3efe6]/10 bg-[#121216] p-3 text-xs space-y-1">
                <div className="text-[#c9a44c]">InstaPay</div>
                <div className="font-mono-num text-[#f3efe6] text-sm" dir="ltr">
                  {settings.payment.instapayHandle}
                </div>
              </div>
            )}

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded border border-[#c9a44c]/25 px-3 py-1.5 text-xs text-[#d8d2c7] hover:border-[#c9a44c] hover:text-[#dfc071] transition-colors"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <MagicOrnamentRule className="my-10 opacity-70" />

        <div className="flex flex-col items-center justify-between gap-3 text-xs text-[#7a7469] sm:flex-row">
          <p>
            جميع الحقوق محفوظة لمتجر {settings.brandName} <span className="font-mono-num">{year}</span>
          </p>
          <p>شحن سريع وموثوق لجميع الدول المتاحة في إعدادات المتجر</p>
        </div>
      </div>
    </footer>
  );
}
