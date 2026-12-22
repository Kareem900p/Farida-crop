import { ShoppingBag } from 'lucide-react';
import {
  PRODUCT_META,
  formatEGP,
  getColorOption,
  type ColorId,
  type Language,
  type SizeId,
} from '../lib/storeLogic';
import { SmoothImage } from './SmoothImage';

interface StickyQuickAddBarProps {
  visible: boolean;
  lang: Language;
  colorId: ColorId;
  size: SizeId;
  inStock: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export function StickyQuickAddBar({
  visible,
  lang,
  colorId,
  size,
  inStock,
  onAddToCart,
  onBuyNow,
}: StickyQuickAddBarProps) {
  const color = getColorOption(colorId);
  const thumb = color.images[0];

  return (
    <>
      {/* Desktop & Tablet Top Sticky Bar */}
      <div
        role="region"
        data-testid="sticky-quick-add-desktop"
        aria-label={lang === 'ar' ? 'شريط الطلب السريع' : 'Quick add bar'}
        className={`hidden md:block fixed top-[60px] inset-x-0 z-30 bg-canvas/95 backdrop-blur-md border-b border-line shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-[21px] lg:px-[34px] py-[8px] flex items-center justify-between gap-[21px]">
          <div className="flex items-center gap-3 min-w-0">
            <SmoothImage
              src={thumb.src}
              alt={lang === 'ar' ? thumb.altAr : thumb.altEn}
              wrapperClassName="relative w-11 h-14 rounded-[10px] overflow-hidden studio-backdrop border border-line shrink-0 p-0.5"
              className="w-full h-full object-contain object-center"
            />
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink truncate">
                {lang === 'ar'
                  ? PRODUCT_META.productShortTitleAr
                  : PRODUCT_META.productShortTitleEn}
              </p>
              <p className="text-[12px] text-ink-muted mt-0.5 flex items-center gap-2">
                <span>{lang === 'ar' ? color.nameAr : color.nameEn}</span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'ar' ? `مقاس ${size}` : `Size ${size}`}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-base font-bold text-accent">
                {formatEGP(PRODUCT_META.unitPrice, lang)}
              </span>
              <span className="text-xs text-ink-muted/70 line-through hidden lg:inline">
                {formatEGP(PRODUCT_META.compareAtPrice, lang)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!inStock}
                onClick={onAddToCart}
                className="inline-flex items-center gap-[8px] px-[16px] py-[8px] text-xs font-bold text-ink border border-ink/20 bg-surface hover:border-accent hover:text-accent disabled:opacity-40 rounded-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'ضيفيه للشنطة' : 'Add to Bag'}
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={onBuyNow}
                className="inline-flex items-center px-[21px] py-[8px] text-xs font-extrabold text-accent-ink bg-accent hover:bg-accent-hover disabled:bg-zinc-300 disabled:cursor-not-allowed rounded-[13px] shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {lang === 'ar' ? 'اطلبيه دلوقتي' : 'Order Now'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sticky Bar (Compact with safe-area padding) */}
      <div
        role="region"
        data-testid="sticky-quick-add"
        aria-label={lang === 'ar' ? 'شريط الطلب السريع' : 'Quick order bar'}
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 bg-canvas/95 backdrop-blur-md border-t border-line px-[13px] pt-[8px] pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-[13px]">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-accent tabular-nums leading-tight">
              {lang === 'ar'
                ? `${formatEGP(PRODUCT_META.unitPrice, 'ar')} + شحن ${PRODUCT_META.flatShippingFee}`
                : formatEGP(PRODUCT_META.unitPrice, 'en')}
            </p>
            <p className="text-[11px] text-ink-muted truncate mt-0.5">
              {lang === 'ar' ? color.nameAr : color.nameEn} · {size}
            </p>
          </div>
          <button
            type="button"
            disabled={!inStock}
            onClick={onBuyNow}
            className="px-[21px] py-[10px] text-xs font-bold text-accent-ink bg-accent hover:bg-accent-hover disabled:bg-zinc-300 rounded-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'ar' ? 'اطلبيه دلوقتي' : 'Order Now'}
          </button>
        </div>
      </div>
    </>
  );
}
