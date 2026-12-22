import { ArrowUpRight, Plus } from 'lucide-react';
import {
  PRODUCT_COLORS,
  PRODUCT_META,
  formatEGP,
  getColorTotalStock,
  type ColorId,
  type Language,
  type SizeId,
  type StockMatrix,
} from '../lib/storeLogic';

interface ColorCollectionStripProps {
  lang: Language;
  selectedColor: ColorId;
  selectedSize: SizeId;
  stock: StockMatrix;
  onSelectColor: (colorId: ColorId) => void;
  onQuickAddColor: (colorId: ColorId) => void;
}

export function ColorCollectionStrip({
  lang,
  selectedColor,
  selectedSize,
  stock,
  onSelectColor,
  onQuickAddColor,
}: ColorCollectionStripProps) {
  return (
    <section
      id="colors-collection"
      className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] pb-[55px] sm:pb-[89px] pt-[13px] sm:pt-[21px]"
    >
      <div className="flex items-end justify-between gap-[13px] mb-[21px] sm:mb-[34px]">
        <div>
          <p className="text-[13px] font-semibold text-accent tracking-wider uppercase">
            {lang === 'ar' ? 'COLORS' : 'COLORS'}
          </p>
          <h2 className={`type-h2 font-bold text-ink mt-[5px] ${lang === 'ar' ? 'font-display-ar' : 'font-display-en uppercase'}`}>
            {lang === 'ar' ? 'اختاري الـ Vibe بتاعك' : 'Pick your vibe'}
          </h2>
        </div>
      </div>

      {/* 3-Column Uniform Product Card Grid (Symmetric on Tablet & Desktop, Golden Ratio gaps 21px & radius 21px/13px) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[21px]">
        {PRODUCT_COLORS.map((color) => {
          const primaryImg = color.images[0];
          const secondaryImg = color.images[1] ?? color.images[0];
          const isCurrent = color.id === selectedColor;
          const totalColorUnits = getColorTotalStock(stock, color.id);

          return (
            <article
              key={color.id}
              className={`group flex flex-col bg-canvas rounded-[21px] overflow-hidden border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                isCurrent ? 'border-accent ring-2 ring-accent-ring' : 'border-line'
              }`}
            >
              {/* Image Area with Secondary Hover Reveal */}
              <div
                onClick={() => onSelectColor(color.id)}
                className="relative aspect-[3/4] bg-surface overflow-hidden cursor-pointer"
              >
                <img
                  src={primaryImg.src}
                  alt={lang === 'ar' ? primaryImg.altAr : primaryImg.altEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top transition-opacity duration-500 group-hover:opacity-0"
                />
                <img
                  src={secondaryImg.src}
                  alt={lang === 'ar' ? secondaryImg.altAr : secondaryImg.altEn}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full opacity-0 transition-all duration-500 group-hover:opacity-100 group-hover:scale-[1.02] ${
                    secondaryImg.kind === 'model'
                      ? 'object-cover object-top'
                      : 'object-contain p-[21px] mix-blend-multiply'
                  }`}
                />

                {/* Sale Tag */}
                <span className="absolute top-[13px] end-[13px] px-[10px] py-[3px] rounded-[8px] bg-accent text-accent-ink text-[11px] font-bold">
                  {lang === 'ar' ? 'خصم' : 'Sale'}
                </span>

                {/* Quick Add Hover Button */}
                <button
                  type="button"
                  disabled={totalColorUnits <= 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAddColor(color.id);
                  }}
                  aria-label={
                    lang === 'ar'
                      ? `ضيفي ${color.nameAr} مقاس ${selectedSize} للشنطة`
                      : `Add ${color.nameEn} size ${selectedSize} to bag`
                  }
                  className="absolute bottom-[13px] end-[13px] h-9 sm:h-10 px-[13px] rounded-[13px] bg-canvas/95 hover:bg-accent text-ink hover:text-accent-ink shadow-md text-xs font-bold inline-flex items-center gap-[5px] opacity-95 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? `ضيفيه (${selectedSize})` : `Add (${selectedSize})`}</span>
                </button>
              </div>

              {/* Card Body */}
              <div className="p-[13px] sm:p-[21px] flex items-center justify-between gap-[13px]">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectColor(color.id)}
                    className="w-full text-start font-bold text-sm text-ink hover:text-accent transition-colors flex items-center gap-[8px] cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {lang === 'ar' ? color.nameAr : color.nameEn}
                    </span>
                  </button>
                  <div className="mt-[5px] flex flex-wrap items-baseline gap-x-[8px] gap-y-0.5 tabular-nums">
                    <span className="text-sm font-bold text-accent">
                      {formatEGP(PRODUCT_META.unitPrice, lang)}
                    </span>
                    <span className="text-xs text-ink-muted/75 line-through">
                      {formatEGP(PRODUCT_META.compareAtPrice, lang)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectColor(color.id)}
                  aria-label={
                    lang === 'ar' ? `شوفي ${color.nameAr}` : `View ${color.nameEn}`
                  }
                  className="w-9 h-9 rounded-full border border-line hover:border-accent hover:text-accent text-ink flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
