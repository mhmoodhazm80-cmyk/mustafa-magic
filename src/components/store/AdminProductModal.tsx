import { useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type {
  DifficultyLevel,
  ProductCategory,
  ProductColorVariant,
  StoreProduct,
} from '../../../lib/storeSchema';

const DIFFICULTIES: DifficultyLevel[] = ['مبتدئ', 'متوسط', 'محترف'];

interface AdminProductModalProps {
  initial: StoreProduct | null;
  categories: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (product: Partial<StoreProduct>) => Promise<void>;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف صورة غير صالح'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر معالجة الصورة'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminProductModal({
  initial,
  categories,
  saving,
  onClose,
  onSave,
}: AdminProductModalProps) {
  const categoryOptions = Array.from(
    new Set(
      [...categories, initial?.category || ''].map((c) => c.trim()).filter(Boolean)
    )
  );
  const [name, setName] = useState(initial?.name || '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [category, setCategory] = useState<ProductCategory>(
    initial?.category || categoryOptions[0] || 'عام'
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initial?.difficulty || 'متوسط');
  const [price, setPrice] = useState(String(initial?.price ?? ''));
  const [compareAtPrice, setCompareAtPrice] = useState(
    initial?.compareAtPrice ? String(initial.compareAtPrice) : ''
  );
  const [sku, setSku] = useState(initial?.sku || '');
  const [stock, setStock] = useState(String(initial?.stock ?? 10));
  const [hasColors, setHasColors] = useState(Boolean(initial?.hasColors));
  const [colors, setColors] = useState<ProductColorVariant[]>(initial?.colors || []);
  const [imagesText, setImagesText] = useState((initial?.images || []).join('\n'));
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl || '');
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription || '');
  const [fullDescription, setFullDescription] = useState(initial?.fullDescription || '');
  const [whatsIncludedText, setWhatsIncludedText] = useState(
    (initial?.whatsIncluded || []).join('\n')
  );
  const [weightGrams, setWeightGrams] = useState(
    initial?.weightGrams ? String(initial.weightGrams) : ''
  );
  const [performanceTime, setPerformanceTime] = useState(initial?.performanceTime || '');
  const [featured, setFeatured] = useState(Boolean(initial?.featured));
  const [active, setActive] = useState(initial ? initial.active : true);
  const [localError, setLocalError] = useState('');

  const addColor = () => {
    setColors((prev) => [
      ...prev,
      {
        id: `col-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: 'أسود',
        hex: '#1c1c20',
        stock: 5,
      },
    ]);
  };

  const updateColor = (id: string, patch: Partial<ProductColorVariant>) => {
    setColors((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeColor = (id: string) => {
    setColors((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError('');
    try {
      const dataUrl = await compressImageFile(file);
      setImagesText((prev) => (prev.trim() ? `${prev.trim()}\n${dataUrl}` : dataUrl));
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'فشل رفع الصورة');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const numericPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setLocalError('يرجى إدخال اسم المنتج وسعر صحيح.');
      return;
    }

    const images = imagesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const whatsIncluded = whatsIncludedText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const normalizedStock = hasColors
      ? colors.reduce((sum, c) => sum + Math.max(0, Number(c.stock) || 0), 0)
      : Math.max(0, Number(stock) || 0);

    await onSave({
      id: initial?.id,
      slug: slug.trim() || undefined,
      name: name.trim(),
      subtitle: subtitle.trim(),
      category,
      difficulty,
      price: numericPrice,
      compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice) : undefined,
      sku: sku.trim(),
      stock: normalizedStock,
      hasColors,
      colors: hasColors ? colors : [],
      images,
      videoUrl: videoUrl.trim() || undefined,
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      whatsIncluded,
      weightGrams: weightGrams.trim() ? Number(weightGrams) : undefined,
      performanceTime: performanceTime.trim() || undefined,
      featured,
      active,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#000000]/80 p-4 backdrop-blur-sm sm:p-8">
      <div className="w-full max-w-3xl rounded-2xl border border-[#c9a44c]/35 bg-[#121216] shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-[#f3efe6]/10 px-6 py-4">
          <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
            {initial ? 'تعديل المنتج' : 'إضافة منتج جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-[#a69f92] hover:text-[#f3efe6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">اسم المنتج *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">وصف مختصر تحت العنوان</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">القسم</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">المستوى</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">السعر *</label>
              <input
                type="number"
                required
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">السعر قبل الخصم</label>
              <input
                type="number"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">الرابط (Slug إنجليزي)</label>
              <input
                type="text"
                dir="ltr"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated"
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">كود الصنف (SKU)</label>
              <input
                type="text"
                dir="ltr"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="MM-01"
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>
            {!hasColors && (
              <div className="space-y-1.5">
                <label className="block text-xs text-[#a69f92]">الكمية بالمخزون</label>
                <input
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Colored variants section */}
          <div className="rounded-lg border border-[#f3efe6]/10 bg-[#0b0b0e] p-4 space-y-3">
            <label className="flex items-center gap-2 text-xs text-[#f3efe6] cursor-pointer">
              <input
                type="checkbox"
                checked={hasColors}
                onChange={(e) => setHasColors(e.target.checked)}
                className="accent-[#c9a44c]"
              />
              <span>هذا المنتج له ألوان متعددة (مخزون منفصل لكل لون)</span>
            </label>

            {hasColors && (
              <div className="space-y-2.5">
                {colors.map((col) => (
                  <div key={col.id} className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={col.hex}
                      onChange={(e) => updateColor(col.id, { hex: e.target.value })}
                      className="h-9 w-11 rounded border border-[#f3efe6]/15 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={col.name}
                      onChange={(e) => updateColor(col.id, { name: e.target.value })}
                      placeholder="اسم اللون"
                      className="flex-1 min-w-[120px] rounded-md border border-[#f3efe6]/15 bg-[#121216] px-3 py-2 text-xs text-[#f3efe6]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={col.stock}
                      onChange={(e) => updateColor(col.id, { stock: Number(e.target.value) || 0 })}
                      placeholder="الكمية"
                      className="font-mono-num w-24 rounded-md border border-[#f3efe6]/15 bg-[#121216] px-3 py-2 text-xs text-[#f3efe6]"
                    />
                    <button
                      type="button"
                      onClick={() => removeColor(col.id)}
                      className="p-2 text-[#e89191] hover:bg-[#d45b5b]/15 rounded cursor-pointer"
                      aria-label="حذف اللون"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addColor}
                  className="inline-flex items-center gap-1.5 rounded border border-[#c9a44c]/40 px-3 py-1.5 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة لون</span>
                </button>
              </div>
            )}
          </div>

          {/* Images */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[#a69f92]">روابط الصور (رابط في كل سطر)</label>
              <label className="inline-flex items-center gap-1.5 rounded border border-[#c9a44c]/40 px-3 py-1 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>رفع صورة مضغوطة</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleUploadImage}
                />
              </label>
            </div>
            <textarea
              rows={3}
              dir="ltr"
              value={imagesText}
              onChange={(e) => setImagesText(e.target.value)}
              placeholder="/src/assets/images/product_luxury_cards_1797953545197.jpg"
              className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <label className="block text-xs text-[#a69f92]">رابط فيديو عرض الخدعة</label>
              <input
                type="url"
                dir="ltr"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/..."
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">مدة الأداء</label>
              <input
                type="text"
                value={performanceTime}
                onChange={(e) => setPerformanceTime(e.target.value)}
                placeholder="3 دقائق"
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">الوزن (جرام)</label>
              <input
                type="number"
                min="0"
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">وصف مختصر يظهر على البطاقة</label>
            <textarea
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">الوصف الكامل في صفحة المنتج</label>
            <textarea
              rows={4}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs text-[#a69f92]">ماذا تتضمن العلبة؟ (عنصر في كل سطر)</label>
            <textarea
              rows={3}
              value={whatsIncludedText}
              onChange={(e) => setWhatsIncludedText(e.target.value)}
              className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-xs text-[#f3efe6] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#c9a44c]"
              />
              <span>منتج مميز بالصفحة الرئيسية</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#f3efe6] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#c9a44c]"
              />
              <span>متاح وظاهر للعملاء</span>
            </label>
          </div>

          {localError && (
            <div className="rounded-md border border-[#d45b5b]/45 bg-[#d45b5b]/12 p-3 text-xs text-[#f0aaaa]">
              {localError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#f3efe6]/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#f3efe6]/15 px-4 py-2 text-xs text-[#a69f92] hover:text-[#f3efe6] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="brass-sheen rounded-md bg-[#c9a44c] px-6 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ المنتج'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
