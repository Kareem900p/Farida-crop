import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import {
  PRODUCT_META,
  calculateOrderTotals,
  formatEGP,
  getColorOption,
  getVariantStock,
  type AppliedPromo,
  type CartItem,
  type ColorId,
  type Language,
  type SizeId,
  type StockMatrix,
} from '../lib/storeLogic';
import { PromoCodeBox } from './PromoCodeBox';
import { SmoothImage } from './SmoothImage';

interface CartDrawerProps {
  open: boolean;
  lang: Language;
  cart: CartItem[];
  stock: StockMatrix;
  stockNotice?: string | null;
  onDismissNotice?: () => void;
  appliedPromo: AppliedPromo | null;
  onApplyPromo: (promo: AppliedPromo | null) => void;
  onClose: () => void;
  onUpdateQty: (colorId: ColorId, size: SizeId, qty: number) => void;
  onRemoveItem: (colorId: ColorId, size: SizeId) => void;
  onProceedCheckout: () => void;
}

export function CartDrawer({
  open,
  lang,
  cart,
  stock,
  stockNotice,
  onDismissNotice,
  appliedPromo,
  onApplyPromo,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const totals = calculateOrderTotals(cart, 'cairo', appliedPromo);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ar' ? 'الشنطة' : 'Your bag'}
      className="fixed inset-0 z-50 bg-black/50 flex justify-end animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md h-full bg-canvas text-ink shadow-2xl flex flex-col justify-between ${
          lang === 'ar' ? 'animate-drawer-rtl' : 'animate-drawer-ltr'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-[21px] py-[13px] border-b border-line flex items-center justify-between shrink-0">
          <div className="flex items-center gap-[8px]">
            <h2 className="text-base font-bold text-ink uppercase tracking-wide">
              {lang === 'ar' ? 'الشنطة' : 'Your Bag'}
            </h2>
            <span className="tabular-nums text-xs font-bold px-[8px] py-0.5 rounded-[8px] bg-accent-soft text-accent">
              {totals.itemsCount}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'اقفلي الشنطة' : 'Close bag'}
            className="w-[42px] h-[42px] -me-2 rounded-full hover:bg-surface flex items-center justify-center text-ink transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Flat Shipping Clarity Bar */}
        {cart.length > 0 && (
          <div className="px-[21px] py-[8px] bg-canvas-tinted border-b border-line flex items-center gap-[8px] text-xs shrink-0">
            <Truck className="w-4 h-4 text-accent shrink-0" />
            {totals.freeShippingApplied ? (
              <p className="font-bold text-accent">
                {lang === 'ar'
                  ? 'الشحن مجاني بالكود بتاعك — افتحي وعايني الأول'
                  : 'Free delivery unlocked — check it at your door'}
              </p>
            ) : (
              <p className="text-ink-muted">
                {lang === 'ar'
                  ? `شحن ثابت ${formatEGP(PRODUCT_META.flatShippingFee, 'ar')} لكل مصر — افتحي وعايني الأول`
                  : `Flat LE ${PRODUCT_META.flatShippingFee} delivery across Egypt — check first`}
              </p>
            )}
          </div>
        )}

        {/* Live Multi-Customer Stock Notice */}
        {stockNotice && (
          <div
            role="status"
            data-testid="cart-stock-notice"
            className="px-[21px] py-[8px] bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-[8px] text-xs font-semibold text-amber-900 shrink-0"
          >
            <span>{stockNotice}</span>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                aria-label={lang === 'ar' ? 'إغلاق التنبيه' : 'Dismiss'}
                className="p-1 rounded-full hover:bg-amber-200/60 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-[21px] py-[8px] divide-y divide-line">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-[55px]">
              <div className="w-[55px] h-[55px] rounded-[13px] bg-surface flex items-center justify-center text-ink-muted mb-[13px]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-ink">
                {lang === 'ar' ? 'شنطتك لسه فاضية' : 'Your bag is empty'}
              </p>
              <p className="text-xs text-ink-muted mt-[5px] max-w-xs leading-[1.618]">
                {lang === 'ar'
                  ? 'اختاري لونك ومقاسك وضيفي السوت هنا.'
                  : 'Pick your color & size to add the set.'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-[21px] px-[21px] h-[42px] bg-accent hover:bg-accent-hover text-accent-ink text-xs font-bold rounded-[13px] cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'ارجعي اختاري' : 'Pick a Set'}
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const color = getColorOption(item.colorId);
              const maxStock = getVariantStock(stock, item.colorId, item.size);
              const lineTotal = item.quantity * PRODUCT_META.unitPrice;
              return (
                <div
                  key={`${item.colorId}-${item.size}`}
                  className="py-[13px] flex gap-[13px] items-start"
                  data-testid={`cart-line-${item.colorId}-${item.size}`}
                >
                  <SmoothImage
                    src={color.images[0].src}
                    alt={lang === 'ar' ? color.nameAr : color.nameEn}
                    wrapperClassName="relative w-20 aspect-[3/4] rounded-[13px] overflow-hidden studio-backdrop border border-line shrink-0"
                    className="w-full h-full object-contain object-center p-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-ink leading-snug">
                        {lang === 'ar'
                          ? PRODUCT_META.productShortTitleAr
                          : PRODUCT_META.productShortTitleEn}
                      </p>
                      <span className="text-sm font-bold text-ink tabular-nums whitespace-nowrap">
                        {formatEGP(lineTotal, lang)}
                      </span>
                    </div>

                    <p className="text-xs text-ink-muted mt-1">
                      {lang === 'ar' ? color.nameAr : color.nameEn} ·{' '}
                      {lang === 'ar' ? `مقاس ${item.size}` : `Size ${item.size}`}
                    </p>

                    <div className="mt-1 flex items-baseline gap-2 tabular-nums text-xs">
                      <span className="font-semibold text-accent">
                        {formatEGP(PRODUCT_META.unitPrice, lang)}
                      </span>
                      <span className="text-ink-muted/75 line-through">
                        {formatEGP(PRODUCT_META.compareAtPrice, lang)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-line rounded-[10px] h-9 px-1 bg-canvas">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.colorId, item.size, item.quantity - 1)}
                          aria-label={lang === 'ar' ? 'قللي الكمية' : 'Less'}
                          className="w-7 h-7 inline-flex items-center justify-center text-ink hover:text-accent cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= maxStock}
                          onClick={() => onUpdateQty(item.colorId, item.size, item.quantity + 1)}
                          aria-label={lang === 'ar' ? 'زودي الكمية' : 'More'}
                          className="w-7 h-7 inline-flex items-center justify-center text-ink hover:text-accent disabled:text-ink-muted/40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.colorId, item.size)}
                        aria-label={
                          lang === 'ar'
                            ? `شيلي ${color.nameAr} مقاس ${item.size}`
                            : `Remove ${color.nameEn} ${item.size}`
                        }
                        className="p-2 text-ink-muted hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer — Always-visible Promo Code + Exact Total + 1-Tap Checkout */}
        {cart.length > 0 && (
          <div className="p-[21px] pb-[max(1.3125rem,env(safe-area-inset-bottom))] border-t border-line bg-canvas space-y-[13px] shrink-0">
            <PromoCodeBox
              lang={lang}
              subtotal={totals.subtotal}
              itemsCount={totals.itemsCount}
              phone={(() => {
                try {
                  const raw = localStorage.getItem('farida_checkout_draft_v1');
                  return raw ? (JSON.parse(raw) as { phone?: string }).phone ?? '' : '';
                } catch {
                  return '';
                }
              })()}
              appliedPromo={appliedPromo}
              onApplyPromo={onApplyPromo}
              compact
              idPrefix="cart-promo"
            />

            <div className="space-y-[5px] pt-[13px] border-t border-line text-xs tabular-nums">
              <div className="flex items-center justify-between text-ink-muted">
                <span>{lang === 'ar' ? 'سعر القطع' : 'Items'}</span>
                <span className="font-semibold text-ink">{formatEGP(totals.subtotal, lang)}</span>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex items-center justify-between text-accent font-semibold">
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

              <div className="flex items-center justify-between text-ink-muted">
                <span>{lang === 'ar' ? 'الشحن الثابت' : 'Flat delivery'}</span>
                <span className={`font-semibold ${totals.shippingFee === 0 ? 'text-accent' : 'text-ink'}`}>
                  {totals.shippingFee === 0
                    ? lang === 'ar'
                      ? 'مجاني'
                      : 'Free'
                    : formatEGP(totals.shippingFee, lang)}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-[8px] border-t border-line text-sm font-extrabold text-ink">
                <span>{lang === 'ar' ? 'الإجمالي النهائي' : 'Total'}</span>
                <span className="text-lg text-accent">{formatEGP(totals.total, lang)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              data-testid="drawer-checkout-btn"
              className="w-full h-[46px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold rounded-[13px] transition-colors cursor-pointer active:scale-[0.99]"
            >
              {lang === 'ar'
                ? `كمّلي الأوردر (${formatEGP(totals.total, 'ar')})`
                : `Checkout (${formatEGP(totals.total, 'en')})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
