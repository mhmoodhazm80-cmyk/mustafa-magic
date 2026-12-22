import { useState } from 'react';
import {
  Check,
  Download,
  ImagePlus,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Coupon,
  FaqItem,
  ShippingCountry,
  StoreProduct,
  StoreSettings,
} from '../../../lib/storeSchema';

interface CategoriesPanelProps {
  categories: string[];
  products: StoreProduct[];
  saving: boolean;
  onAddCategory: (name: string) => Promise<void>;
  onRenameCategory: (oldName: string, newName: string) => Promise<void>;
  onDeleteCategory: (name: string, reassignTo?: string) => Promise<void>;
}

export function AdminCategoriesPanel({
  categories,
  products,
  saving,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: CategoriesPanelProps) {
  const [newCategory, setNewCategory] = useState('');
  const [editingOld, setEditingOld] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [reassignTo, setReassignTo] = useState('');

  // Merge configured categories with any category currently attached to a product
  const allCategories = Array.from(
    new Set([...categories, ...products.map((p) => p.category).filter(Boolean)])
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategory.trim();
    if (!clean) return;
    await onAddCategory(clean);
    setNewCategory('');
  };

  const handleRename = async (oldName: string) => {
    const clean = editingValue.trim();
    if (!clean) return;
    await onRenameCategory(oldName, clean);
    setEditingOld(null);
    setEditingValue('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteCategory(deleteTarget, reassignTo || undefined);
    setDeleteTarget(null);
    setReassignTo('');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4"
      >
        <div>
          <h3 className="font-display text-2xl font-bold text-[#f3efe6]">إضافة قسم جديد</h3>
          <p className="mt-1 text-xs text-[#a69f92]">
            تحكم بالكامل في أقسام المتجر: أضف قسماً جديداً، عدّل اسم أي قسم، أو احذفه مع نقل منتجاته لقسم آخر.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="مثال: كوتشينة احترافية، ألعاب خفة، مقالب..."
            className="flex-1 rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="brass-sheen inline-flex items-center justify-center gap-2 rounded-md bg-[#c9a44c] px-5 py-2.5 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة القسم</span>
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] divide-y divide-[#f3efe6]/8">
        {allCategories.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#a69f92]">لا توجد أقسام حالياً.</div>
        ) : (
          allCategories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            const isEditing = editingOld === cat;
            return (
              <div
                key={cat}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[220px]">
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      className="flex-1 rounded-md border border-[#c9a44c] bg-[#0b0b0e] px-3 py-1.5 text-sm text-[#f3efe6] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleRename(cat)}
                      className="inline-flex items-center gap-1 rounded bg-[#c9a44c] px-3 py-1.5 text-xs font-semibold text-[#09090b] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>حفظ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOld(null);
                        setEditingValue('');
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#f3efe6]/15 px-3 py-1.5 text-xs text-[#a69f92] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>إلغاء</span>
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="text-sm font-medium text-[#f3efe6]">{cat}</div>
                    <div className="text-xs text-[#a69f92] font-mono-num">
                      عدد المنتجات داخل القسم: {count}
                    </div>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingOld(cat);
                        setEditingValue(cat);
                      }}
                      className="inline-flex items-center gap-1.5 rounded border border-[#c9a44c]/40 px-3 py-1.5 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>تعديل الاسم</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(cat);
                        const fallback = allCategories.find((c) => c !== cat) || '';
                        setReassignTo(fallback);
                      }}
                      className="inline-flex items-center gap-1.5 rounded border border-[#d45b5b]/35 px-3 py-1.5 text-xs text-[#e89191] hover:bg-[#d45b5b]/12 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {deleteTarget && (
        <div className="rounded-xl border border-[#d45b5b]/45 bg-[#191112] p-5 space-y-4">
          <div className="text-sm text-[#f3efe6]">
            تأكيد حذف القسم <strong className="text-[#e89191]">"{deleteTarget}"</strong>؟
          </div>
          {products.some((p) => p.category === deleteTarget) &&
            allCategories.filter((c) => c !== deleteTarget).length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs text-[#c7c0b4]">
                  نقل المنتجات الموجودة بهذا القسم إلى:
                </label>
                <select
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="w-full max-w-xs rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
                >
                  {allCategories
                    .filter((c) => c !== deleteTarget)
                    .map((other) => (
                      <option key={other} value={other}>
                        {other}
                      </option>
                    ))}
                </select>
              </div>
            )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleConfirmDelete()}
              className="rounded-md bg-[#d45b5b] px-4 py-2 text-xs font-semibold text-[#09090b] cursor-pointer disabled:opacity-50"
            >
              تأكيد الحذف
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-md border border-[#f3efe6]/15 px-4 py-2 text-xs text-[#c7c0b4] cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface ShippingPanelProps {
  settings: StoreSettings;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
}

export function AdminShippingPanel({
  settings,
  saving,
  onSaveSettings,
}: ShippingPanelProps) {
  const [countries, setCountries] = useState<ShippingCountry[]>(settings.shippingCountries);
  const [freeThreshold, setFreeThreshold] = useState(String(settings.freeShippingThreshold ?? 0));
  const [defaultFee, setDefaultFee] = useState(String(settings.defaultShippingFee ?? 0));
  const [handlingFee, setHandlingFee] = useState(String(settings.handlingFee ?? 0));

  const addCountry = () => {
    setCountries((prev) => [
      ...prev,
      {
        id: `ct-${Date.now().toString(36)}`,
        name: 'دولة جديدة',
        code: 'XX',
        fee: 250,
        estimatedDays: '5 - 8 أيام عمل',
        codAllowed: false,
        enabled: true,
      },
    ]);
  };

  const updateCountry = (id: string, patch: Partial<ShippingCountry>) => {
    setCountries((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeCountry = (id: string) => {
    setCountries((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSave = async () => {
    await onSaveSettings({
      ...settings,
      freeShippingThreshold: Math.max(0, Number(freeThreshold) || 0),
      defaultShippingFee: Math.max(0, Number(defaultFee) || 0),
      handlingFee: Math.max(0, Number(handlingFee) || 0),
      shippingCountries: countries.map((c) => ({
        ...c,
        code: c.code.trim().toUpperCase(),
        fee: Math.max(0, Number(c.fee) || 0),
      })),
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">الإعدادات العامة للشحن</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">
              حد الشحن المجاني داخل مصر ({settings.currencyLabel})
            </label>
            <input
              type="number"
              min="0"
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">مصاريف شحن افتراضية</label>
            <input
              type="number"
              min="0"
              value={defaultFee}
              onChange={(e) => setDefaultFee(e.target.value)}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">رسوم التغليف والتجهيز</label>
            <input
              type="number"
              min="0"
              value={handlingFee}
              onChange={(e) => setHandlingFee(e.target.value)}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#f3efe6]">مصاريف الشحن لكل دولة</h3>
            <p className="text-xs text-[#a69f92]">
              أي تعديل هنا ينعكس فوراً في صفحة السلة وصفحة ملء البيانات.
            </p>
          </div>
          <button
            type="button"
            onClick={addCountry}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#c9a44c]/45 px-3.5 py-2 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة دولة</span>
          </button>
        </div>

        <div className="space-y-3">
          {countries.map((country) => (
            <div
              key={country.id}
              className="grid grid-cols-1 gap-3 rounded-lg border border-[#f3efe6]/10 bg-[#0b0b0e] p-4 sm:grid-cols-12 sm:items-center"
            >
              <input
                type="text"
                value={country.name}
                onChange={(e) => updateCountry(country.id, { name: e.target.value })}
                placeholder="اسم الدولة"
                className="sm:col-span-3 rounded border border-[#f3efe6]/15 bg-[#121216] px-3 py-2 text-xs text-[#f3efe6]"
              />
              <input
                type="text"
                dir="ltr"
                value={country.code}
                onChange={(e) => updateCountry(country.id, { code: e.target.value.toUpperCase() })}
                placeholder="EG"
                className="font-mono-num sm:col-span-1 rounded border border-[#f3efe6]/15 bg-[#121216] px-2.5 py-2 text-xs text-[#f3efe6] text-center"
              />
              <input
                type="number"
                min="0"
                value={country.fee}
                onChange={(e) => updateCountry(country.id, { fee: Number(e.target.value) || 0 })}
                placeholder="السعر"
                className="font-mono-num sm:col-span-2 rounded border border-[#f3efe6]/15 bg-[#121216] px-3 py-2 text-xs text-[#f3efe6]"
              />
              <input
                type="text"
                value={country.estimatedDays}
                onChange={(e) => updateCountry(country.id, { estimatedDays: e.target.value })}
                placeholder="مدة التوصيل"
                className="sm:col-span-3 rounded border border-[#f3efe6]/15 bg-[#121216] px-3 py-2 text-xs text-[#f3efe6]"
              />
              <div className="sm:col-span-3 flex items-center justify-between gap-2 text-[11px] text-[#c7c0b4]">
                <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={country.codAllowed}
                    onChange={(e) => updateCountry(country.id, { codAllowed: e.target.checked })}
                    className="accent-[#c9a44c]"
                  />
                  <span>عند الاستلام</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={country.enabled}
                    onChange={(e) => updateCountry(country.id, { enabled: e.target.checked })}
                    className="accent-[#c9a44c]"
                  />
                  <span>مفعّل</span>
                </label>
                <button
                  type="button"
                  onClick={() => removeCountry(country.id)}
                  className="p-1.5 text-[#e89191] hover:bg-[#d45b5b]/15 rounded cursor-pointer"
                  aria-label="حذف الدولة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-6 py-2.5 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ إعدادات الشحن والدول'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface CouponsPanelProps {
  coupons: Coupon[];
  saving: boolean;
  onSaveCoupon: (coupon: Partial<Coupon>) => Promise<void>;
  onDeleteCoupon: (id: string) => Promise<void>;
}

export function AdminCouponsPanel({
  coupons,
  saving,
  onSaveCoupon,
  onDeleteCoupon,
}: CouponsPanelProps) {
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('10');
  const [minSubtotal, setMinSubtotal] = useState('0');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await onSaveCoupon({
      code: code.trim().toUpperCase(),
      type,
      value: Math.max(0, Number(value) || 0),
      minSubtotal: Math.max(0, Number(minSubtotal) || 0),
      active: true,
    });
    setCode('');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4"
      >
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">إضافة كود خصم جديد</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            dir="ltr"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="MAGIC15"
            className="font-mono-num rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6] uppercase"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
            className="rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
          >
            <option value="percent">نسبة مئوية (%)</option>
            <option value="fixed">مبلغ ثابت</option>
          </select>
          <input
            type="number"
            min="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="القيمة"
            className="font-mono-num rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
          />
          <input
            type="number"
            min="0"
            value={minSubtotal}
            onChange={(e) => setMinSubtotal(e.target.value)}
            placeholder="الحد الأدنى"
            className="font-mono-num rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
          />
          <button
            type="submit"
            disabled={saving}
            className="brass-sheen rounded-md bg-[#c9a44c] px-4 py-2 text-xs font-semibold text-[#09090b] cursor-pointer disabled:opacity-50"
          >
            إضافة الكوبون
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] divide-y divide-[#f3efe6]/8">
        {coupons.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#a69f92]">لا توجد كوبونات خصم حالياً.</div>
        ) : (
          coupons.map((coupon) => (
            <div key={coupon.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-0.5">
                <div className="font-mono-num text-base font-semibold text-[#dfc071]" dir="ltr">
                  {coupon.code}
                </div>
                <div className="text-xs text-[#a69f92]">
                  خصم {coupon.value}
                  {coupon.type === 'percent' ? '%' : ' مبلغ ثابت'} · الحد الأدنى للطلب:{' '}
                  <span className="font-mono-num">{coupon.minSubtotal}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSaveCoupon({ ...coupon, active: !coupon.active })}
                  className={`rounded border px-3 py-1 text-xs cursor-pointer ${
                    coupon.active
                      ? 'border-[#5ea981]/45 text-[#85c6a3]'
                      : 'border-[#f3efe6]/15 text-[#7a7469]'
                  }`}
                >
                  {coupon.active ? 'مفعّل' : 'متوقف'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCoupon(coupon.id)}
                  className="p-2 text-[#e89191] hover:bg-[#d45b5b]/15 rounded cursor-pointer"
                  aria-label="حذف الكوبون"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface SiteSettingsPanelProps {
  settings: StoreSettings;
  saving: boolean;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
}

export function AdminSiteSettingsPanel({
  settings,
  saving,
  onSaveSettings,
}: SiteSettingsPanelProps) {
  const [draft, setDraft] = useState<StoreSettings>(settings);

  const patch = (partial: Partial<StoreSettings>) =>
    setDraft((prev) => ({ ...prev, ...partial }));

  const patchSocial = (partial: Partial<StoreSettings['social']>) =>
    setDraft((prev) => ({ ...prev, social: { ...prev.social, ...partial } }));

  const patchPayment = (partial: Partial<StoreSettings['payment']>) =>
    setDraft((prev) => ({ ...prev, payment: { ...prev.payment, ...partial } }));

  const addFaq = () => {
    const next: FaqItem = {
      id: `faq-${Date.now().toString(36)}`,
      question: 'سؤال جديد؟',
      answer: 'إجابة واضحة ومختصرة.',
    };
    patch({ faqs: [...draft.faqs, next] });
  };

  const updateFaq = (id: string, p: Partial<FaqItem>) => {
    patch({ faqs: draft.faqs.map((f) => (f.id === id ? { ...f, ...p } : f)) });
  };

  const removeFaq = (id: string) => {
    patch({ faqs: draft.faqs.filter((f) => f.id !== id) });
  };

  const handleUploadAsset = (field: 'logoUrl' | 'heroImageUrl') => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = field === 'logoUrl' ? 400 : 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        patch({ [field]: canvas.toDataURL('image/webp', 0.82) });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Brand & Hero */}
      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">الهوية والواجهة الرئيسية</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">اسم المتجر</label>
            <input
              type="text"
              value={draft.brandName}
              onChange={(e) => patch({ brandName: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">الشعار النصي القصير</label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => patch({ tagline: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#a69f92]">رابط أو صورة الشعار (Logo)</label>
              <label className="inline-flex items-center gap-1 text-[11px] text-[#dfc071] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>رفع</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUploadAsset('logoUrl')} />
              </label>
            </div>
            <input
              type="text"
              dir="ltr"
              value={draft.logoUrl}
              onChange={(e) => patch({ logoUrl: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#a69f92]">خلفية الواجهة الرئيسية</label>
              <label className="inline-flex items-center gap-1 text-[11px] text-[#dfc071] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>رفع</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUploadAsset('heroImageUrl')} />
              </label>
            </div>
            <input
              type="text"
              dir="ltr"
              value={draft.heroImageUrl}
              onChange={(e) => patch({ heroImageUrl: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">السطر العلوي في الواجهة</label>
            <input
              type="text"
              value={draft.heroKicker}
              onChange={(e) => patch({ heroKicker: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">عنوان الزر الرئيسي</label>
            <input
              type="text"
              value={draft.heroCtaText}
              onChange={(e) => patch({ heroCtaText: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs text-[#a69f92]">العنوان الرئيسي في الواجهة</label>
          <input
            type="text"
            value={draft.heroTitle}
            onChange={(e) => patch({ heroTitle: e.target.value })}
            className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs text-[#a69f92]">الوصف أسفل العنوان</label>
          <textarea
            rows={2}
            value={draft.heroSubtitle}
            onChange={(e) => patch({ heroSubtitle: e.target.value })}
            className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 text-xs text-[#f3efe6] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.announcementEnabled}
              onChange={(e) => patch({ announcementEnabled: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>إظهار الشريط الإعلاني أعلى الموقع</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[#f3efe6] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.magicIntroEnabled}
              onChange={(e) => patch({ magicIntroEnabled: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>تفعيل أنيميشن الافتتاحية السحرية</span>
          </label>
        </div>

        {draft.announcementEnabled && (
          <input
            type="text"
            value={draft.announcementText}
            onChange={(e) => patch({ announcementText: e.target.value })}
            placeholder="نص الشريط الإعلاني..."
            className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
          />
        )}
      </div>

      {/* Payment Numbers */}
      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">
          بيانات التحويل الكاش وإنستاباي والدفع
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">اسم محفظة الكاش</label>
            <input
              type="text"
              value={draft.payment.cashWalletLabel}
              onChange={(e) => patchPayment({ cashWalletLabel: e.target.value })}
              placeholder="فودافون كاش / أورانج كاش"
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">رقم تحويل كاش</label>
            <input
              type="text"
              dir="ltr"
              value={draft.payment.cashWalletNumber}
              onChange={(e) => patchPayment({ cashWalletNumber: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">حساب InstaPay</label>
            <input
              type="text"
              dir="ltr"
              value={draft.payment.instapayHandle}
              onChange={(e) => patchPayment({ instapayHandle: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">رمز العملة الظاهر للعملاء</label>
            <input
              type="text"
              value={draft.currencyLabel}
              onChange={(e) => patch({ currencyLabel: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs text-[#a69f92]">تفاصيل التحويل البنكي (اختياري)</label>
          <textarea
            rows={2}
            value={draft.payment.bankDetails}
            onChange={(e) => patchPayment({ bankDetails: e.target.value })}
            className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs text-[#a69f92]">تعليمات التحويل للعميل</label>
          <textarea
            rows={2}
            value={draft.payment.instructions}
            onChange={(e) => patchPayment({ instructions: e.target.value })}
            className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
          />
        </div>
        <div className="flex flex-wrap gap-6 text-xs text-[#f3efe6]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.payment.allowCashWallet}
              onChange={(e) => patchPayment({ allowCashWallet: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>تفعيل محفظة كاش</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.payment.allowInstapay}
              onChange={(e) => patchPayment({ allowInstapay: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>تفعيل InstaPay</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.payment.allowBankTransfer}
              onChange={(e) => patchPayment({ allowBankTransfer: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>تفعيل التحويل البنكي</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.payment.allowCod}
              onChange={(e) => patchPayment({ allowCod: e.target.checked })}
              className="accent-[#c9a44c]"
            />
            <span>تفعيل الدفع عند الاستلام (للدول المسموح لها)</span>
          </label>
        </div>
      </div>

      {/* Social Media & Contact */}
      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">
          التواصل الاجتماعي وبيانات الاتصال
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            ['رقم واتساب (مثال: 2010...)', 'whatsapp'],
            ['رابط إنستجرام', 'instagram'],
            ['رابط تيك توك', 'tiktok'],
            ['رابط يوتيوب', 'youtube'],
            ['رابط فيسبوك', 'facebook'],
            ['رابط تيليجرام', 'telegram'],
          ].map(([label, key]) => (
            <div key={key} className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">{label}</label>
              <input
                type="text"
                dir="ltr"
                value={draft.social[key as keyof StoreSettings['social']]}
                onChange={(e) => patchSocial({ [key]: e.target.value })}
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
              />
            </div>
          ))}
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">هاتف التواصل</label>
            <input
              type="text"
              dir="ltr"
              value={draft.contactPhone}
              onChange={(e) => patch({ contactPhone: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">البريد الإلكتروني</label>
            <input
              type="email"
              dir="ltr"
              value={draft.contactEmail}
              onChange={(e) => patch({ contactEmail: e.target.value })}
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">العنوان</label>
            <input
              type="text"
              value={draft.contactAddress}
              onChange={(e) => patch({ contactAddress: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">مواعيد العمل</label>
            <input
              type="text"
              value={draft.workingHours}
              onChange={(e) => patch({ workingHours: e.target.value })}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
            />
          </div>
        </div>
      </div>

      {/* About & FAQs */}
      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">قسم القصة والأسئلة الشائعة</h3>
        <input
          type="text"
          value={draft.aboutTitle}
          onChange={(e) => patch({ aboutTitle: e.target.value })}
          placeholder="عنوان قسم عن المتجر"
          className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
        />
        <textarea
          rows={3}
          value={draft.aboutBody}
          onChange={(e) => patch({ aboutBody: e.target.value })}
          placeholder="نبذة عن المتجر وخبرتك في السحر والخدع..."
          className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
        />

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#a69f92]">الأسئلة الشائعة</span>
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1 text-xs text-[#dfc071] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة سؤال</span>
            </button>
          </div>
          {draft.faqs.map((faq) => (
            <div key={faq.id} className="rounded-lg border border-[#f3efe6]/10 bg-[#0b0b0e] p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                  className="flex-1 rounded border border-[#f3efe6]/12 bg-[#121216] px-3 py-1.5 text-xs text-[#f3efe6]"
                />
                <button
                  type="button"
                  onClick={() => removeFaq(faq.id)}
                  className="p-1.5 text-[#e89191] cursor-pointer"
                  aria-label="حذف السؤال"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                className="w-full rounded border border-[#f3efe6]/12 bg-[#121216] px-3 py-1.5 text-xs text-[#c7c0b4]"
              />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={() => onSaveSettings(draft)}
        className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-7 py-3 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'جاري الحفظ...' : 'حفظ جميع إعدادات الموقع'}</span>
      </button>
    </div>
  );
}

interface AccountPanelProps {
  username: string;
  envManaged: boolean;
  storageInfo: { mode: 'github' | 'local'; repo: string | null; branch: string | null };
  onChangeCredentials: (input: {
    currentPassword: string;
    newUsername: string;
    newPassword?: string;
  }) => Promise<void>;
  onExportJson: () => void;
  onImportJson: (file: File) => Promise<void>;
}

export function AdminAccountPanel({
  username,
  envManaged,
  storageInfo,
  onChangeCredentials,
  onExportJson,
  onImportJson,
}: AccountPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(username);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (newPassword && newPassword !== confirmPassword) {
      setErr('كلمة المرور الجديدة وتأكيدها غير متطابقين.');
      return;
    }
    setBusy(true);
    try {
      await onChangeCredentials({
        currentPassword,
        newUsername: newUsername.trim(),
        newPassword: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMsg('تم تحديث اسم المستخدم وكلمة المرور بنجاح.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'تعذر تحديث بيانات الدخول');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-4"
      >
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">
          تغيير اسم المستخدم وكلمة المرور
        </h3>

        {envManaged ? (
          <div className="rounded-lg border border-[#c9a44c]/30 bg-[#0b0b0e] p-4 text-xs leading-6 text-[#dfc071]">
            بيانات الدخول مُدارة حالياً عبر متغيرات البيئة في Vercel (`ADMIN_USERNAME` و `ADMIN_PASSWORD`). لتغييرها من داخل اللوحة مباشرةً احذف المتغير `ADMIN_PASSWORD` من إعدادات الاستضافة.
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">اسم المستخدم الجديد</label>
              <input
                type="text"
                dir="ltr"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">كلمة المرور الحالية *</label>
              <input
                type="password"
                dir="ltr"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">
                كلمة المرور الجديدة (اتركها فارغة إن كنت تريد تغيير اسم المستخدم فقط)
              </label>
              <input
                type="password"
                dir="ltr"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">تأكيد كلمة المرور الجديدة</label>
              <input
                type="password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6]"
              />
            </div>
            {err && <p className="text-xs text-[#f0aaaa]">{err}</p>}
            {msg && <p className="text-xs text-[#85c6a3]">{msg}</p>}
            <button
              type="submit"
              disabled={busy}
              className="brass-sheen rounded-md bg-[#c9a44c] px-5 py-2.5 text-sm font-semibold text-[#09090b] cursor-pointer disabled:opacity-50"
            >
              {busy ? 'جاري التحديث...' : 'حفظ بيانات الدخول'}
            </button>
          </>
        )}
      </form>

      <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-6 space-y-5">
        <h3 className="font-display text-2xl font-bold text-[#f3efe6]">قاعدة بيانات JSON</h3>
        <div className="rounded-lg border border-[#c9a44c]/25 bg-[#0b0b0e] p-4 text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-[#a69f92]">وضع التخزين النشط</span>
            <span className="text-[#dfc071] font-medium">
              {storageInfo.mode === 'github' ? 'مستودع GitHub مباشرة' : 'ملف JSON محلي'}
            </span>
          </div>
          {storageInfo.repo && (
            <div className="flex justify-between">
              <span className="text-[#a69f92]">المستودع</span>
              <span className="font-mono-num text-[#f3efe6]" dir="ltr">
                {storageInfo.repo}
              </span>
            </div>
          )}
          {storageInfo.branch && (
            <div className="flex justify-between">
              <span className="text-[#a69f92]">الفرع</span>
              <span className="font-mono-num text-[#f3efe6]" dir="ltr">
                {storageInfo.branch}
              </span>
            </div>
          )}
        </div>

        <p className="text-xs leading-6 text-[#a69f92]">
          يمكنك تنزيل نسخة احتياطية كاملة من ملف قاعدة البيانات بصيغة JSON أو استعادة نسخة سابقة في أي وقت.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-2 rounded-md border border-[#c9a44c]/45 px-4 py-2.5 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تحميل نسخة JSON</span>
          </button>

          <label className="inline-flex items-center gap-2 rounded-md border border-[#f3efe6]/20 px-4 py-2.5 text-xs text-[#f3efe6] hover:border-[#c9a44c] cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>استيراد ملف JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImportJson(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
