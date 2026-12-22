import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderArchive,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { MagicOrnamentRule, SuitIcon } from '../MagicVisuals';

interface DownloadSitePageProps {
  onNavigate: (path: string) => void;
}

export function DownloadSitePage({ onNavigate }: DownloadSitePageProps) {
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    setDone(false);
    try {
      const res = await fetch('/api/export-site', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('تعذر تجهيز ملف الموقع الآن، حاول مرة أخرى.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mostafa-magic-website.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء التحميل');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 animate-stage-enter">
      <div className="rounded-2xl border border-[#c9a44c]/35 bg-[#121216]/95 p-6 sm:p-10 space-y-8 shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#c9a44c]/45 bg-[#0b0b0e] text-[#c9a44c]">
            <FolderArchive className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
            <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
            <span>صفحة مؤقتة لتجهيز الرفع على GitHub</span>
            <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
          </div>
          <h1 className="mm-gold-shimmer font-display text-3xl sm:text-5xl font-bold">
            تحميل ملفات الموقع
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-7 text-[#c7c0b4]">
            من هنا يمكنك تنزيل نسخة نظيفة وكاملة من ملفات موقع <strong>مصطفى ماجك</strong> مضغوطة بصيغة ZIP وجاهزة للرفع مباشرة إلى مستودع GitHub وربطها مع Vercel.
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownload()}
            className="brass-sheen inline-flex items-center gap-3 rounded-md bg-[#c9a44c] px-8 py-4 text-base font-semibold text-[#09090b] hover:bg-[#dfc071] transition-colors disabled:opacity-55 cursor-pointer"
          >
            <Download className="w-5 h-5" />
            <span>{downloading ? 'جاري تجهيز الأرشيف...' : 'تحميل ملفات الموقع (.zip)'}</span>
          </button>

          {done && (
            <div className="inline-flex items-center gap-2 text-xs text-[#85c6a3]">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم تنزيل الأرشيف بنجاح: mostafa-magic-website.zip</span>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-[#d45b5b]/45 bg-[#d45b5b]/12 px-4 py-2.5 text-xs text-[#f0aaaa]">
              {error}
            </div>
          )}
        </div>

        <MagicOrnamentRule className="opacity-70" />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs leading-6">
          <div className="rounded-xl border border-[#f3efe6]/10 bg-[#0b0b0e] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#dfc071]">
              <ShieldCheck className="w-4 h-4 text-[#c9a44c]" />
              <span>ما الذي تم استبعاده لحمايتك؟</span>
            </div>
            <p className="text-[#a69f92]">
              الأرشيف لا يحتوي على ملفات <code className="font-mono-num text-[#f3efe6]">node_modules</code> أو ملفات الأسرار <code className="font-mono-num text-[#f3efe6]">.env</code> أو ملفات التثبيت الضخمة أو أي كلمات مرور محلية، ليكون حجمه خفيفاً ومناسباً للرفع على GitHub فوراً.
            </p>
          </div>

          <div className="rounded-xl border border-[#f3efe6]/10 bg-[#0b0b0e] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#dfc071]">
              <Lock className="w-4 h-4 text-[#c9a44c]" />
              <span>معلومة مهمة عن لوحة الإدارة</span>
            </div>
            <p className="text-[#a69f92]">
              تم إخفاء رابط لوحة الإدارة تماماً من صفحات العملاء. للدخول إليها بعد رفع الموقع اكتب في شريط المتصفح مباشرة: <code className="font-mono-num text-[#f3efe6]" dir="ltr">/admin</code>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#f3efe6]/10 bg-[#0b0b0e] p-5 space-y-3 text-sm">
          <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
            خطوات الرفع السريعة
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-[#c7c0b4]">
            <li>فك الضغط عن ملف <span className="font-mono-num text-[#dfc071]" dir="ltr">mostafa-magic-website.zip</span> على جهازك.</li>
            <li>ارفع الملفات والمجلدات إلى مستودع GitHub المربوط بـ Vercel (بما فيها مجلدات <span className="font-mono-num">api</span> و<span className="font-mono-num">lib</span> و<span className="font-mono-num">src</span> و<span className="font-mono-num">data</span>).</li>
            <li>تأكد أن المتغيرات <span className="font-mono-num" dir="ltr">GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH</span> موجودة في إعدادات Vercel.</li>
            <li>بعد النشر افتح <span className="font-mono-num text-[#dfc071]" dir="ltr">/admin</span> لإنشاء اسم المستخدم وكلمة المرور الخاصة بك.</li>
          </ol>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="rounded-md border border-[#f3efe6]/18 px-5 py-2.5 text-xs text-[#c7c0b4] hover:border-[#c9a44c] hover:text-[#dfc071] transition-colors cursor-pointer"
          >
            العودة إلى الصفحة الرئيسية
          </button>
        </div>
      </div>
    </div>
  );
}
