import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, Copy, Loader2, ShieldCheck, Truck, X } from 'lucide-react';
import {
  GOVERNORATES,
  PRODUCT_META,
  calculateOrderTotals,
  formatEGP,
  getColorOption,
  validateCheckoutForm,
  type AppliedPromo,
  type CartItem,
  type Language,
  type StockMatrix,
  type ValidationErrors,
} from '../lib/storeLogic';
import { PromoCodeBox } from './PromoCodeBox';
import { SmoothImage } from './SmoothImage';

const DRAFT_STORAGE_KEY = 'farida_checkout_draft_v1';

interface CheckoutDraft {
  customerName?: string;
  phone?: string;
  governorateId?: string;
  city?: string;
  address?: string;
}

export interface ConfirmedOrderReceipt {
  orderId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorateNameAr: string;
  governorateNameEn: string;
  city: string;
  address: string;
  itemsSummaryAr: string;
  totalPieces: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number;
  total: number;
  sheetSynced: boolean;
}

interface CheckoutModalProps {
  open: boolean;
  lang: Language;
  cart: CartItem[];
  appliedPromo: AppliedPromo | null;
  onApplyPromo: (promo: AppliedPromo | null) => void;
  onClose: () => void;
  onOrderSuccess: (receipt: ConfirmedOrderReceipt, updatedStock: StockMatrix) => void;
  onStockConflict?: (latestStock: StockMatrix) => void;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readDraft(): CheckoutDraft {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CheckoutDraft) : {};
  } catch {
    return {};
  }
}

export function CheckoutModal({
  open,
  lang,
  cart,
  appliedPromo,
  onApplyPromo,
  onClose,
  onOrderSuccess,
  onStockConflict,
}: CheckoutModalProps) {
  const initialDraft = readDraft();
  const [customerName, setCustomerName] = useState(initialDraft.customerName ?? '');
  const [phone, setPhone] = useState(initialDraft.phone ?? '');
  const [altPhone, setAltPhone] = useState('');
  const [governorateId, setGovernorateId] = useState(initialDraft.governorateId ?? 'cairo');
  const [city, setCity] = useState(initialDraft.city ?? '');
  const [address, setAddress] = useState(initialDraft.address ?? '');
  const [notes, setNotes] = useState('');
  const [showOptional, setShowOptional] = useState(false);

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ConfirmedOrderReceipt | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  const cartSignature = JSON.stringify(cart);
  useEffect(() => {
    if (open && !receipt) {
      setIdempotencyKey(createIdempotencyKey());
    }
  }, [open, cartSignature, receipt]);

  // Persist customer shipping fields so repeat orders require minimal taps
  useEffect(() => {
    try {
      const payload: CheckoutDraft = {
        customerName,
        phone,
        governorateId,
        city,
        address,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [customerName, phone, governorateId, city, address]);

  if (!open) return null;

  const totals = calculateOrderTotals(cart, governorateId, appliedPromo);

  const handleClose = () => {
    setReceipt(null);
    setSubmitError(null);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateCheckoutForm(
      {
        customerName,
        phone,
        altPhone,
        governorateId,
        city,
        address,
        notes,
        promoCode: appliedPromo?.code,
      },
      lang
    );

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      if (validation.altPhone) setShowOptional(true);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          items: cart,
          customerName,
          phone,
          altPhone,
          governorateId,
          city,
          address,
          notes,
          promoCode: appliedPromo?.code ?? '',
          discountCode: totals.discountCode ?? '',
          discountAmount: totals.discountAmount,
          language: lang,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409 && data.stock && onStockConflict) {
          onStockConflict(data.stock as StockMatrix);
        }
        if (data.fields) {
          setErrors(data.fields as ValidationErrors);
          if (data.fields.altPhone) setShowOptional(true);
        }
        setSubmitError(
          data.error ??
            (lang === 'ar'
              ? 'حصلت مشكلة في تسجيل الأوردر، جربي تاني'
              : 'Could not place your order. Please try again.')
        );
        return;
      }

      const confirmed = data.order as ConfirmedOrderReceipt;
      setReceipt(confirmed);
      onOrderSuccess(confirmed, data.stock as StockMatrix);
    } catch {
      setSubmitError(
        lang === 'ar'
          ? 'فيه مشكلة في الاتصال دلوقتي، جربي تبعتي الطلب تاني'
          : 'Network error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyOrderId = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.orderId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-5 animate-fade-in"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-3xl bg-canvas text-ink rounded-t-[21px] sm:rounded-[21px] shadow-2xl border border-line overflow-hidden max-h-[94dvh] flex flex-col animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-[21px] py-[13px] border-b border-line flex items-center justify-between shrink-0">
          <div>
            <h2 id="checkout-modal-title" className="text-base sm:text-lg font-bold text-ink">
              {receipt
                ? lang === 'ar'
                  ? 'أوردرك اتسجّل تمام'
                  : 'Order Confirmed'
                : lang === 'ar'
                ? 'اطلبي في ثواني'
                : 'Express Checkout'}
            </h2>
            {!receipt && (
              <p className="text-xs text-ink-muted mt-0.5">
                {lang === 'ar'
                  ? `شحن ثابت ${formatEGP(PRODUCT_META.flatShippingFee, 'ar')} · كاش بعد المعاينة`
                  : `Flat LE ${PRODUCT_META.flatShippingFee} delivery · pay after checking`}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="w-[42px] h-[42px] -me-2 rounded-full hover:bg-surface flex items-center justify-center text-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-[13px] sm:p-[21px] pb-[max(1.3125rem,env(safe-area-inset-bottom))]">
          {receipt ? (
            /* Post-Order Confirmation View */
            <div data-testid="order-confirmation-view" className="space-y-5 sm:space-y-6">
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-extrabold text-ink">
                  {lang === 'ar'
                    ? `نورتينا يا ${receipt.customerName}!`
                    : `All set, ${receipt.customerName}!`}
                </h3>
                <p className="text-sm text-ink-muted mt-1">
                  {lang === 'ar'
                    ? 'هنكلمك قريب نأكد معاكي ميعاد التوصيل.'
                    : 'We’ll call soon to confirm delivery time.'}
                </p>

                <div className="mt-[13px] inline-flex items-center gap-[8px] px-[13px] py-[8px] rounded-[13px] bg-surface border border-line">
                  <span className="text-xs text-ink-muted">
                    {lang === 'ar' ? 'رقم الطلب:' : 'Order ID:'}
                  </span>
                  <span
                    data-testid="confirmed-order-id"
                    className="text-sm font-extrabold text-accent tabular-nums"
                    dir="ltr"
                  >
                    {receipt.orderId}
                  </span>
                  <button
                    type="button"
                    onClick={copyOrderId}
                    aria-label={lang === 'ar' ? 'نسخ رقم الطلب' : 'Copy order ID'}
                    className="p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {copiedId && (
                    <span className="text-[11px] font-semibold text-accent">
                      {lang === 'ar' ? 'اتنسخ' : 'Copied'}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-[13px] border border-line bg-surface p-[21px] space-y-[8px] text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-ink-muted">{lang === 'ar' ? 'الاسم' : 'Name'}</span>
                  <span className="font-bold text-ink">{receipt.customerName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-ink-muted">{lang === 'ar' ? 'الموبايل' : 'Phone'}</span>
                  <span className="font-bold text-ink tabular-nums" dir="ltr">
                    {receipt.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-ink-muted">{lang === 'ar' ? 'العنوان' : 'Address'}</span>
                  <span className="font-semibold text-ink text-end">
                    {lang === 'ar' ? receipt.governorateNameAr : receipt.governorateNameEn} —{' '}
                    {receipt.city}، {receipt.address}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-ink-muted">{lang === 'ar' ? 'القطع' : 'Items'}</span>
                  <span className="font-semibold text-ink text-end">
                    {receipt.itemsSummaryAr}
                  </span>
                </div>
                {receipt.discountAmount > 0 && (
                  <div className="flex justify-between gap-4 text-accent font-semibold">
                    <span>
                      {lang === 'ar'
                        ? `خصم (${receipt.discountCode ?? ''})`
                        : `Discount (${receipt.discountCode ?? ''})`}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <span>{lang === 'ar' ? '−' : '-'}</span>
                      <span>{formatEGP(receipt.discountAmount, lang)}</span>
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-ink-muted">{lang === 'ar' ? 'الشحن' : 'Delivery'}</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {receipt.shippingFee === 0
                      ? lang === 'ar'
                        ? 'مجاني'
                        : 'Free'
                      : formatEGP(receipt.shippingFee, lang)}
                  </span>
                </div>
                <div className="pt-3 border-t border-line flex justify-between items-baseline tabular-nums">
                  <span className="font-bold text-ink">
                    {lang === 'ar' ? 'المبلغ عند الاستلام' : 'Total to pay'}
                  </span>
                  <span className="text-lg font-extrabold text-accent">
                    {formatEGP(receipt.total, lang)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full h-[46px] bg-ink hover:bg-ink/85 text-canvas text-sm font-bold rounded-[13px] cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'رجوع للمتجر' : 'Back to Store'}
              </button>
            </div>
          ) : (
            /* Streamlined 4-Field Checkout Form + Order Summary */
            <form id="farida-checkout-form" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-[21px]">
              <div className="md:col-span-7 space-y-[13px]">
                {submitError && (
                  <div
                    role="alert"
                    className="p-[13px] rounded-[13px] bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                  >
                    {submitError}
                  </div>
                )}

                {/* Row 1: Name + Phone side-by-side on sm+ for ultra-fast completion */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-bold text-ink mb-1.5"
                    >
                      {lang === 'ar' ? 'اسمك *' : 'Full Name *'}
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={lang === 'ar' ? 'مثال: فريدة أحمد' : 'e.g. Farida Ahmed'}
                      className={`w-full h-11 px-3.5 text-base sm:text-sm rounded-[12px] border bg-canvas text-ink focus:outline-none focus:border-accent ${
                        errors.customerName ? 'border-red-500' : 'border-line'
                      }`}
                    />
                    {errors.customerName && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">
                        {errors.customerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-bold text-ink mb-1.5"
                    >
                      {lang === 'ar' ? 'رقم الموبايل *' : 'Phone *'}
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01012345678"
                      className={`w-full h-11 px-3.5 text-base sm:text-sm rounded-[12px] border bg-canvas text-ink focus:outline-none focus:border-accent tabular-nums ${
                        errors.phone ? 'border-red-500' : 'border-line'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Row 2: Governorate + Area side-by-side (clean names, flat 80 EGP everywhere) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-gov"
                      className="block text-xs font-bold text-ink mb-1.5"
                    >
                      {lang === 'ar' ? 'المحافظة *' : 'Governorate *'}
                    </label>
                    <div className="relative">
                      <select
                        id="checkout-gov"
                        autoComplete="address-level1"
                        value={governorateId}
                        onChange={(e) => setGovernorateId(e.target.value)}
                        className="w-full h-11 ps-3.5 pe-9 text-base sm:text-sm rounded-[12px] border border-line bg-canvas text-ink focus:outline-none focus:border-accent appearance-none cursor-pointer"
                      >
                        {GOVERNORATES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {lang === 'ar' ? g.nameAr : g.nameEn}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="w-4 h-4 text-ink-muted pointer-events-none absolute top-1/2 -translate-y-1/2 end-3"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="block text-xs font-bold text-ink mb-1.5"
                    >
                      {lang === 'ar' ? 'المنطقة *' : 'Area *'}
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={lang === 'ar' ? 'مدينة نصر' : 'Nasr City'}
                      className={`w-full h-11 px-3.5 text-base sm:text-sm rounded-[12px] border bg-canvas text-ink focus:outline-none focus:border-accent ${
                        errors.city ? 'border-red-500' : 'border-line'
                      }`}
                    />
                    {errors.city && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.city}</p>
                    )}
                  </div>
                </div>

                {/* Row 3: Full Address */}
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-bold text-ink mb-1.5"
                  >
                    {lang === 'ar' ? 'العنوان بالتفصيل *' : 'Street Address *'}
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'الشارع، رقم العمارة، الدور، وأقرب علامة'
                        : 'Street, building, floor & landmark'
                    }
                    className={`w-full p-3 text-base sm:text-sm rounded-[12px] border bg-canvas text-ink focus:outline-none focus:border-accent ${
                      errors.address ? 'border-red-500' : 'border-line'
                    }`}
                  />
                  {errors.address && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.address}</p>
                  )}
                </div>

                {/* Collapsible Optional Fields (reduces visual friction & taps) */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowOptional((prev) => !prev)}
                    aria-expanded={showOptional}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-accent cursor-pointer transition-colors"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        showOptional ? 'rotate-180' : ''
                      }`}
                    />
                    <span>
                      {lang === 'ar'
                        ? 'رقم بديل أو ملاحظة للمندوب (اختياري)'
                        : 'Backup phone or courier note (optional)'}
                    </span>
                  </button>

                  {showOptional && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="checkout-alt-phone"
                          className="block text-xs font-bold text-ink mb-1.5"
                        >
                          {lang === 'ar' ? 'رقم تاني' : 'Backup Phone'}
                        </label>
                        <input
                          id="checkout-alt-phone"
                          type="tel"
                          inputMode="tel"
                          dir="ltr"
                          value={altPhone}
                          onChange={(e) => setAltPhone(e.target.value)}
                          placeholder="011xxxxxxxx"
                          className={`w-full h-10 px-3 text-base sm:text-sm rounded-[10px] border bg-canvas text-ink focus:outline-none focus:border-accent tabular-nums ${
                            errors.altPhone ? 'border-red-500' : 'border-line'
                          }`}
                        />
                        {errors.altPhone && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">
                            {errors.altPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-notes"
                          className="block text-xs font-bold text-ink mb-1.5"
                        >
                          {lang === 'ar' ? 'ملاحظة للمندوب' : 'Note for courier'}
                        </label>
                        <input
                          id="checkout-notes"
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={
                            lang === 'ar'
                              ? 'رن قبل ما توصل بنص ساعة'
                              : 'Call 30 min before arriving'
                          }
                          className="w-full h-10 px-3 text-base sm:text-sm rounded-[10px] border border-line bg-canvas text-ink focus:outline-none focus:border-accent"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Order Summary + Unified Promo Box + Confirm CTA */}
              <div className="md:col-span-5 flex flex-col justify-between bg-surface rounded-[13px] p-[21px] border border-line space-y-[13px]">
                <div className="space-y-[13px]">
                  <h3 className="text-sm font-bold text-ink">
                    {lang === 'ar' ? 'ملخص الأوردر' : 'Your Order'}
                  </h3>

                  <div className="space-y-[8px] max-h-40 overflow-y-auto pe-1">
                    {cart.map((item) => {
                      const color = getColorOption(item.colorId);
                      return (
                        <div
                          key={`${item.colorId}-${item.size}`}
                          className="flex items-center gap-3 text-xs"
                        >
                          <SmoothImage
                            src={color.images[0].src}
                            alt={lang === 'ar' ? color.nameAr : color.nameEn}
                            wrapperClassName="relative w-11 aspect-[3/4] rounded-[8px] overflow-hidden studio-backdrop border border-line shrink-0"
                            className="w-full h-full object-contain object-center"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-ink truncate">
                              {lang === 'ar' ? color.nameAr : color.nameEn}
                            </p>
                            <p className="text-ink-muted">
                              {lang === 'ar'
                                ? `مقاس ${item.size} × ${item.quantity}`
                                : `Size ${item.size} × ${item.quantity}`}
                            </p>
                          </div>
                          <span className="font-bold text-ink tabular-nums">
                            {formatEGP(item.quantity * PRODUCT_META.unitPrice, lang)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Unified Google-Sheets Promo Code Box */}
                  <div className="pt-2.5 border-t border-line">
                    <PromoCodeBox
                      lang={lang}
                      subtotal={totals.subtotal}
                      itemsCount={totals.itemsCount}
                      phone={phone}
                      appliedPromo={appliedPromo}
                      onApplyPromo={onApplyPromo}
                      compact
                      idPrefix="checkout-promo"
                    />
                  </div>

                  {/* Cost Breakdown */}
                  <div className="space-y-1.5 pt-2.5 border-t border-line text-xs tabular-nums">
                    <div className="flex justify-between text-ink-muted">
                      <span>{lang === 'ar' ? 'سعر القطع' : 'Items'}</span>
                      <span className="font-semibold text-ink">
                        {formatEGP(totals.subtotal, lang)}
                      </span>
                    </div>
                    {totals.discountAmount > 0 && (
                      <div className="flex justify-between text-accent font-semibold">
                        <span>
                          {lang === 'ar'
                            ? `خصم (${totals.discountCode})`
                            : `Discount (${totals.discountCode})`}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <span>{lang === 'ar' ? '−' : '-'}</span>
                          <span>{formatEGP(totals.discountAmount, lang)}</span>
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-ink-muted">
                      <span>{lang === 'ar' ? 'الشحن الثابت' : 'Flat delivery'}</span>
                      <span
                        className={`font-semibold ${
                          totals.shippingFee === 0 ? 'text-accent' : 'text-ink'
                        }`}
                      >
                        {totals.shippingFee === 0
                          ? lang === 'ar'
                            ? 'مجاني'
                            : 'Free'
                          : formatEGP(totals.shippingFee, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-line text-sm font-extrabold text-ink">
                      <span>{lang === 'ar' ? 'الإجمالي النهائي' : 'Total'}</span>
                      <span className="text-lg text-accent">
                        {formatEGP(totals.total, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" />
                      {lang === 'ar' ? 'عايني قبل الدفع' : 'Check first'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-accent shrink-0" />
                      {lang === 'ar' ? '2–5 أيام' : '2–5 days'}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || cart.length === 0}
                    data-testid="submit-order-btn"
                    className="hidden md:inline-flex w-full h-[46px] bg-accent hover:bg-accent-hover disabled:bg-zinc-400 text-accent-ink text-sm font-bold rounded-[13px] items-center justify-center gap-[8px] transition-colors cursor-pointer active:scale-[0.99]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{lang === 'ar' ? 'ثواني بنسجله...' : 'Placing Order...'}</span>
                      </>
                    ) : (
                      <span>
                        {lang === 'ar'
                          ? `تأكيد الأوردر (${formatEGP(totals.total, 'ar')})`
                          : `Place Order (${formatEGP(totals.total, 'en')})`}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Sticky Mobile Submit Bar so Confirm Order is always 1 tap away */}
        {!receipt && (
          <div className="md:hidden shrink-0 border-t border-line bg-canvas/95 backdrop-blur-md px-[13px] pt-[13px] pb-[max(0.8125rem,env(safe-area-inset-bottom))] flex items-center gap-[13px] shadow-[0_-6px_20px_rgba(0,0,0,0.06)]">
            <div className="shrink-0 leading-tight">
              <p className="text-[10.5px] text-ink-muted">
                {lang === 'ar' ? 'الإجمالي' : 'Total'}
              </p>
              <p className="text-base font-extrabold text-accent tabular-nums">
                {formatEGP(totals.total, lang)}
              </p>
            </div>
            <button
              type="submit"
              form="farida-checkout-form"
              disabled={submitting || cart.length === 0}
              data-testid="submit-order-btn-mobile"
              className="flex-1 h-[46px] bg-accent hover:bg-accent-hover disabled:bg-zinc-400 text-accent-ink text-sm font-bold rounded-[13px] inline-flex items-center justify-center gap-[8px] transition-colors cursor-pointer active:scale-[0.99]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'ar' ? 'بنسجله...' : 'Placing...'}</span>
                </>
              ) : (
                <span>{lang === 'ar' ? 'تأكيد الأوردر' : 'Place Order'}</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
