import { Globe, ShoppingBag } from 'lucide-react';
import { PRODUCT_META, type Language } from '../lib/storeLogic';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({
  lang,
  onChangeLang,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const brandName = lang === 'ar' ? PRODUCT_META.seller : PRODUCT_META.sellerEn.toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full bg-canvas/95 backdrop-blur-md border-b border-line">
      {/*
        Gaze-Balanced 3-Zone Header (Mobile / Tablet / Desktop):
        - Start (Right in RTL / Left in LTR): Quiet Language Switcher (low visual gravity, entry glance)
        - Center: Farida Store Brand Wordmark (dead-center optical anchor)
        - End (Left in RTL / Right in LTR): Shopping Bag CTA (high-contrast terminal anchor above Purchase Column)
      */}
      <div className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] h-[52px] md:h-[60px] grid grid-cols-[1fr_auto_1fr] items-center gap-[8px] sm:gap-[13px]">
        {/* Zone 1 (Start edge): Clean Bilingual عربي / EN Switcher */}
        <div className="justify-self-start flex items-center min-w-0">
          {/* Compact tactile toggle on phones (< sm) */}
          <button
            type="button"
            onClick={() => onChangeLang(lang === 'ar' ? 'en' : 'ar')}
            data-testid="lang-toggle-mobile"
            className="sm:hidden inline-flex items-center justify-center h-[34px] px-[10px] gap-[5px] rounded-[11px] bg-surface border border-line text-[12px] font-bold text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            aria-label={lang === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic'}
          >
            <Globe className="w-[14px] h-[14px] text-accent shrink-0" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Segmented عربي | EN switcher on tablet & desktop (sm+) */}
          <div
            role="group"
            aria-label={lang === 'ar' ? 'تبديل اللغة' : 'Switch language'}
            className="hidden sm:inline-flex items-center gap-[3px] p-[3px] rounded-[11px] bg-surface border border-line shrink-0"
          >
            <Globe className="w-[14px] h-[14px] text-accent ms-[8px] me-[2px] shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onChangeLang('ar')}
              aria-pressed={lang === 'ar'}
              data-testid="lang-btn-ar"
              className={`h-[28px] px-[11px] rounded-[8px] text-[12px] font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                lang === 'ar'
                  ? 'bg-canvas text-accent shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              عربي
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              data-testid="lang-btn-en"
              className={`h-[28px] px-[11px] rounded-[8px] text-[12px] font-bold tracking-wide transition-all duration-200 cursor-pointer whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-canvas text-accent shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Zone 2 (Center): Mathematically Centered Brand Wordmark */}
        <a
          href="#product-main"
          className={`justify-self-center text-ink hover:text-accent transition-colors whitespace-nowrap shrink-0 leading-none ${
            lang === 'ar'
              ? 'font-display-ar text-[18px] sm:text-[21px] md:text-[23px] font-extrabold tracking-[-0.02em]'
              : 'font-display-en text-[18px] sm:text-[23px] md:text-[27px] font-bold tracking-[0.11em] sm:tracking-[0.14em] uppercase'
          }`}
          aria-label={lang === 'ar' ? 'فريدة ستور — الرئيسية' : 'Farida Store — Home'}
        >
          {brandName}
        </a>

        {/* Zone 3 (End edge): High-Contrast Bag CTA */}
        <div className="justify-self-end flex items-center min-w-0">
          <button
            type="button"
            onClick={onOpenCart}
            data-testid="header-cart-button"
            className="relative inline-flex items-center gap-[6px] sm:gap-[8px] h-[34px] sm:h-[38px] px-[10px] sm:px-[15px] text-[12.5px] sm:text-[13px] font-bold text-accent-ink bg-accent hover:bg-accent-hover rounded-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent"
            aria-label={
              lang === 'ar' ? `سلة التسوق (${cartCount})` : `Shopping bag (${cartCount})`
            }
          >
            <ShoppingBag className="w-[15px] h-[15px] sm:w-[16px] sm:h-[16px]" />
            <span className="hidden sm:inline">{lang === 'ar' ? 'الشنطة' : 'Bag'}</span>
            <span
              data-testid="cart-badge-count"
              className="tabular-nums font-bold min-w-[18px] text-center px-[5px] py-[2px] text-[11px] leading-none bg-canvas text-accent rounded-[6px]"
            >
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
