import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  Globe2,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  Coupon,
  OrderStatus,
  StoreProduct,
  StoreSettings,
} from '../../../lib/storeSchema';
import {
  adminAddCategory,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteOrder,
  adminDeleteProduct,
  adminImportDatabase,
  adminRenameCategory,
  adminSaveCoupon,
  adminSaveProduct,
  adminSaveSettings,
  adminUpdateOrderStatus,
  buildWhatsappUrl,
  changeAdminCredentials,
  fetchAdminData,
  fetchAuthState,
  formatPrice,
  getEffectiveStock,
  loginAdmin,
  setupAdminAccount,
  type AdminDashboardData,
  type AuthSessionState,
} from '../../utils/storeApi';
import { SafeProductImage, SuitIcon } from '../MagicVisuals';
import { AdminProductModal } from './AdminProductModal';
import {
  AdminAccountPanel,
  AdminCategoriesPanel,
  AdminCouponsPanel,
  AdminShippingPanel,
  AdminSiteSettingsPanel,
} from './AdminSettingsPanels';

interface AdminPageProps {
  onStoreUpdated: () => Promise<void>;
  onNotify: (message: string, tone?: 'gold' | 'error') => void;
}

type AdminTab =
  | 'overview'
  | 'categories'
  | 'products'
  | 'orders'
  | 'shipping'
  | 'coupons'
  | 'settings'
  | 'account';

const ORDER_STATUSES: OrderStatus[] = [
  'قيد المراجعة',
  'جاري التجهيز',
  'تم الشحن',
  'تم التسليم',
  'مرتجع',
];

export function AdminPage({ onStoreUpdated, onNotify }: AdminPageProps) {
  const [token, setToken] = useState<string | null>(null);
  const [authState, setAuthState] = useState<AuthSessionState | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [saving, setSaving] = useState(false);

  // Login / setup form state
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);

  // Order note drafts
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadAuth = useCallback(async (currentToken: string | null) => {
    setLoadingAuth(true);
    try {
      const state = await fetchAuthState(currentToken);
      setAuthState(state);
      if (state.usernameHint && !usernameInput) {
        setUsernameInput(state.usernameHint);
      }
      if (currentToken && state.authenticated) {
        const data = await fetchAdminData(currentToken);
        setAdminData(data);
      } else if (!state.authenticated) {
        setAdminData(null);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر التحقق من حالة الدخول');
    } finally {
      setLoadingAuth(false);
    }
  }, [usernameInput]);

  useEffect(() => {
    void loadAuth(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshAdmin = async (activeToken: string) => {
    const data = await fetchAdminData(activeToken);
    setAdminData(data);
    await onStoreUpdated();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const isSetup = Boolean(authState?.needsSetup);
      const res = isSetup
        ? await setupAdminAccount(usernameInput.trim(), passwordInput)
        : await loginAdmin(usernameInput.trim(), passwordInput);
      setToken(res.token);
      setPasswordInput('');
      const state = await fetchAuthState(res.token);
      setAuthState(state);
      await refreshAdmin(res.token);
      onNotify(isSetup ? 'تم إنشاء حساب المدير وتفعيل الحماية' : 'تم تسجيل الدخول بنجاح');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'بيانات الدخول غير صحيحة');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setAdminData(null);
    setAuthState((prev) => (prev ? { ...prev, authenticated: false, username: null } : prev));
    onNotify('تم تسجيل الخروج بأمان');
  };

  const handleSaveProduct = async (product: Partial<StoreProduct>) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminSaveProduct(token, product);
      await refreshAdmin(token);
      setProductModalOpen(false);
      setEditingProduct(null);
      onNotify('تم حفظ المنتج وتحديث المتجر');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ المنتج', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: StoreProduct) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminDeleteProduct(token, product.id);
      await refreshAdmin(token);
      onNotify(`تم حذف ${product.name}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حذف المنتج', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (settings: StoreSettings) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminSaveSettings(token, settings);
      await refreshAdmin(token);
      onNotify('تم حفظ إعدادات الموقع بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ الإعدادات', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminUpdateOrderStatus(token, orderId, status, noteDrafts[orderId]);
      await refreshAdmin(token);
      onNotify(`تم تحديث حالة الطلب إلى: ${status}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث الطلب', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminDeleteOrder(token, orderId);
      await refreshAdmin(token);
      onNotify('تم حذف الطلب');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حذف الطلب', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCoupon = async (coupon: Partial<Coupon>) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminSaveCoupon(token, coupon);
      await refreshAdmin(token);
      onNotify('تم حفظ الكوبون');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ الكوبون', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminDeleteCoupon(token, id);
      await refreshAdmin(token);
      onNotify('تم حذف الكوبون');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حذف الكوبون', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (name: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminAddCategory(token, name);
      await refreshAdmin(token);
      onNotify(`تمت إضافة القسم "${name}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل إضافة القسم', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminRenameCategory(token, oldName, newName);
      await refreshAdmin(token);
      onNotify(`تم تعديل اسم القسم إلى "${newName}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تعديل اسم القسم', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (name: string, reassignTo?: string) => {
    if (!token) return;
    setSaving(true);
    try {
      await adminDeleteCategory(token, name, reassignTo);
      await refreshAdmin(token);
      onNotify(`تم حذف القسم "${name}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حذف القسم', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeCredentials = async (input: {
    currentPassword: string;
    newUsername: string;
    newPassword?: string;
  }) => {
    if (!token) return;
    const res = await changeAdminCredentials(token, input);
    setToken(res.token);
    setAuthState((prev) =>
      prev ? { ...prev, username: res.username, authenticated: true } : prev
    );
    onNotify('تم تحديث بيانات دخول المدير');
  };

  const handleExportJson = () => {
    if (!adminData) return;
    const exportPayload = {
      version: adminData.version,
      updatedAt: adminData.updatedAt,
      settings: adminData.settings,
      products: adminData.products,
      coupons: adminData.coupons,
      orders: adminData.orders,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mostafa-magic-db-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (file: File) => {
    if (!token) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      await adminImportDatabase(token, parsed);
      await refreshAdmin(token);
      onNotify('تم استيراد قاعدة البيانات بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ملف JSON غير صالح', 'error');
    }
  };

  if (loadingAuth) {
    return (
      <div className="mx-auto max-w-md px-4 py-28 text-center text-sm text-[#a69f92]">
        جاري التحقق من جلسة الإدارة...
      </div>
    );
  }

  if (!token || !adminData || !authState?.authenticated) {
    const isSetup = Boolean(authState?.needsSetup);
    return (
      <div className="mx-auto max-w-md px-4 py-20 animate-stage-enter">
        <div className="rounded-2xl border border-[#c9a44c]/30 bg-[#121216] p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#c9a44c]/40 bg-[#0b0b0e] text-[#c9a44c]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-3xl font-bold text-[#f3efe6]">
              {isSetup ? 'إعداد حساب المدير لأول مرة' : 'دخول لوحة الإدارة'}
            </h1>
            <p className="text-xs leading-6 text-[#a69f92]">
              {isSetup
                ? 'اختر اسم المستخدم وكلمة المرور لحماية لوحة التحكم في منتجاتك وأسعار الشحن والطلبات.'
                : 'سجّل الدخول لإدارة المتجر، الأسعار، مصاريف الشحن، والطلبات.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">اسم المستخدم</label>
              <input
                type="text"
                dir="ltr"
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="admin"
                className="font-mono-num w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#a69f92]">كلمة المرور</label>
              <input
                type="password"
                dir="ltr"
                required
                minLength={isSetup ? 6 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3.5 py-2.5 text-sm text-[#f3efe6] focus:border-[#c9a44c] focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-md border border-[#d45b5b]/45 bg-[#d45b5b]/12 p-3 text-xs text-[#f0aaaa]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="brass-sheen w-full rounded-md bg-[#c9a44c] px-5 py-3 text-sm font-semibold text-[#09090b] hover:bg-[#dfc071] disabled:opacity-50 cursor-pointer"
            >
              {authSubmitting
                ? 'جاري التحقق...'
                : isSetup
                  ? 'إنشاء الحساب والدخول'
                  : 'تسجيل الدخول'}
            </button>
          </form>

          <div className="border-t border-[#f3efe6]/8 pt-4 text-center text-[11px] text-[#7a7469]">
            قاعدة البيانات النشطة:{' '}
            {authState?.storageMode === 'github' ? 'GitHub JSON' : 'ملف JSON محلي'}
          </div>
        </div>
      </div>
    );
  }

  const currency = adminData.settings.currencyLabel;
  const totalSales = adminData.orders
    .filter((o) => o.status !== 'مرتجع')
    .reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = adminData.orders.filter(
    (o) => o.status === 'قيد المراجعة' || o.status === 'جاري التجهيز'
  ).length;
  const lowStockCount = adminData.products.filter((p) => getEffectiveStock(p) <= 3).length;

  const tabs: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { key: 'categories', label: 'الأقسام', icon: Tag },
    { key: 'products', label: 'المنتجات', icon: Package },
    { key: 'orders', label: 'الطلبات', icon: ShoppingCart },
    { key: 'shipping', label: 'الشحن والدول', icon: Globe2 },
    { key: 'coupons', label: 'الكوبونات', icon: Tag },
    { key: 'settings', label: 'إعدادات الموقع', icon: Settings },
    { key: 'account', label: 'الحساب والبيانات', icon: Database },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-stage-enter">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f3efe6]/10 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-[#c9a44c]">
            <SuitIcon suit="spade" className="w-3 h-3" />
            <span>لوحة التحكم — {adminData.settings.brandName}</span>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#f3efe6]">
            إدارة المتجر وقاعدة البيانات
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-md border border-[#f3efe6]/18 px-4 py-2 text-xs text-[#c7c0b4] hover:border-[#d45b5b]/60 hover:text-[#f0aaaa] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#f3efe6]/10 pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#c9a44c] font-semibold text-[#09090b]'
                  : 'border border-[#f3efe6]/10 bg-[#121216] text-[#a69f92] hover:text-[#f3efe6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="mt-8">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-5">
                <div className="text-xs text-[#a69f92]">إجمالي المبيعات (بدون مرتجع)</div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-[#dfc071]">
                  {formatPrice(totalSales, currency)}
                </div>
              </div>
              <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-5">
                <div className="text-xs text-[#a69f92]">طلبات قيد المتابعة</div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-[#f3efe6]">
                  {pendingOrders}
                </div>
              </div>
              <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-5">
                <div className="text-xs text-[#a69f92]">إجمالي المنتجات</div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-[#f3efe6]">
                  {adminData.products.length}
                </div>
              </div>
              <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-5">
                <div className="text-xs text-[#a69f92]">منتجات مخزونها منخفض</div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-[#e89191]">
                  {lowStockCount}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#c9a44c]/25 bg-[#121216] p-6 text-sm text-[#c7c0b4] space-y-2">
              <div className="font-display text-2xl font-bold text-[#f3efe6]">
                حالة قاعدة البيانات
              </div>
              <p>
                وضع التخزين الحالي:{' '}
                <strong className="text-[#dfc071]">
                  {adminData.storageInfo.mode === 'github'
                    ? `GitHub (${adminData.storageInfo.repo})`
                    : 'ملف JSON محلي (data/store-db.json)'}
                </strong>
              </p>
              <p className="text-xs text-[#a69f92]">
                آخر تحديث:{' '}
                <span className="font-mono-num">
                  {new Date(adminData.updatedAt).toLocaleString('ar-EG')}
                </span>
              </p>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <AdminCategoriesPanel
            categories={adminData.settings.categories || []}
            products={adminData.products}
            saving={saving}
            onAddCategory={handleAddCategory}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
                المنتجات ({adminData.products.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                className="brass-sheen inline-flex items-center gap-2 rounded-md bg-[#c9a44c] px-4 py-2.5 text-xs font-semibold text-[#09090b] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة منتج جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {adminData.products.map((product) => {
                const qty = getEffectiveStock(product);
                return (
                  <div
                    key={product.id}
                    className="flex flex-col rounded-xl border border-[#f3efe6]/10 bg-[#121216] overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] bg-[#0b0b0e]">
                      <SafeProductImage
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                      {!product.active && (
                        <span className="absolute top-2 left-2 rounded bg-[#09090b]/85 px-2 py-0.5 text-[11px] text-[#e89191]">
                          مخفي
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[#a69f92]">
                        <span>{product.category}</span>
                        <span className="font-mono-num text-[#dfc071]">المخزون: {qty}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#f3efe6] line-clamp-1">
                        {product.name}
                      </h3>
                      <div className="font-mono-num text-base font-semibold text-[#dfc071]">
                        {formatPrice(product.price, currency)}
                      </div>
                      <div className="mt-auto flex gap-2 pt-3 border-t border-[#f3efe6]/8">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setProductModalOpen(true);
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-[#c9a44c]/40 py-2 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteProduct(product)}
                          className="inline-flex items-center justify-center rounded border border-[#d45b5b]/35 px-3 py-2 text-xs text-[#e89191] hover:bg-[#d45b5b]/12 cursor-pointer"
                          aria-label={`حذف ${product.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#f3efe6]">
              الطلبات الواردة ({adminData.orders.length})
            </h2>
            {adminData.orders.length === 0 ? (
              <div className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-12 text-center text-sm text-[#a69f92]">
                لا توجد طلبات مسجلة حتى الآن.
              </div>
            ) : (
              adminData.orders.map((order) => {
                const waUrl = buildWhatsappUrl(
                  order.customerPhone,
                  `مرحباً ${order.customerName}، بخصوص طلبك رقم ${order.orderNumber} من ${adminData.settings.brandName}`
                );
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#f3efe6]/10 bg-[#121216] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f3efe6]/8 pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono-num text-lg font-bold text-[#dfc071]" dir="ltr">
                            {order.orderNumber}
                          </span>
                          <span className="text-sm font-medium text-[#f3efe6]">
                            {order.customerName}
                          </span>
                          <span className="font-mono-num text-xs text-[#a69f92]" dir="ltr">
                            {order.customerPhone}
                          </span>
                        </div>
                        <div className="text-xs text-[#a69f92]">
                          {order.countryName} — {order.city} — {order.address}
                        </div>
                        {order.transferReference && (
                          <div className="text-xs text-[#85c6a3]">
                            مرجع التحويل: <span className="font-mono-num">{order.transferReference}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-left">
                        <div className="font-mono-num text-xl font-bold text-[#dfc071]">
                          {formatPrice(order.total, currency)}
                        </div>
                        <div className="text-[11px] text-[#7a7469]">
                          شامل شحن {formatPrice(order.shippingFee, currency)}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-[#c7c0b4]">
                      {order.items.map((item, idx) => (
                        <div key={`${item.productId}-${idx}`} className="flex justify-between">
                          <span>
                            {item.productName}
                            {item.colorName ? ` (${item.colorName})` : ''} ×{' '}
                            <span className="font-mono-num">{item.quantity}</span>
                          </span>
                          <span className="font-mono-num">
                            {formatPrice(item.lineTotal, currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-12 sm:items-center">
                      <select
                        value={order.status}
                        onChange={(e) => handleOrderStatus(order.id, e.target.value as OrderStatus)}
                        className="sm:col-span-3 rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={noteDrafts[order.id] ?? order.trackingNote ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="ملاحظة شحن أو رقم بوليصة..."
                        className="sm:col-span-5 rounded-md border border-[#f3efe6]/15 bg-[#0b0b0e] px-3 py-2 text-xs text-[#f3efe6]"
                      />
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(order.id, order.status)}
                        className="sm:col-span-2 rounded-md border border-[#c9a44c]/40 px-3 py-2 text-xs text-[#dfc071] hover:bg-[#c9a44c]/12 cursor-pointer"
                      >
                        حفظ الملاحظة
                      </button>
                      <div className="sm:col-span-2 flex items-center justify-end gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded border border-[#5ea981]/45 px-2.5 py-2 text-xs text-[#85c6a3] hover:bg-[#5ea981]/12"
                          >
                            واتساب
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          className="rounded border border-[#d45b5b]/35 p-2 text-[#e89191] hover:bg-[#d45b5b]/12 cursor-pointer"
                          aria-label="حذف الطلب"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'shipping' && (
          <AdminShippingPanel
            settings={adminData.settings}
            saving={saving}
            onSaveSettings={handleSaveSettings}
          />
        )}

        {activeTab === 'coupons' && (
          <AdminCouponsPanel
            coupons={adminData.coupons}
            saving={saving}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSiteSettingsPanel
            settings={adminData.settings}
            saving={saving}
            onSaveSettings={handleSaveSettings}
          />
        )}

        {activeTab === 'account' && (
          <AdminAccountPanel
            username={authState.username || 'admin'}
            envManaged={authState.envManaged}
            storageInfo={adminData.storageInfo}
            onChangeCredentials={handleChangeCredentials}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
          />
        )}
      </div>

      {productModalOpen && (
        <AdminProductModal
          initial={editingProduct}
          categories={adminData.settings.categories || []}
          saving={saving}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}
