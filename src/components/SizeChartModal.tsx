import { X } from 'lucide-react';
import { PRODUCT_META, SIZE_OPTIONS, type Language } from '../lib/storeLogic';

interface SizeChartModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
}

export function SizeChartModal({ open, lang, onClose }: SizeChartModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-chart-title"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3.5 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-canvas text-ink rounded-[21px] shadow-2xl border border-line p-[21px] sm:p-[34px] relative animate-modal-pop max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'ar' ? 'اقفلي جدول المقاسات' : 'Close size guide'}
          className="absolute top-[13px] end-[13px] w-[42px] h-[42px] rounded-full hover:bg-surface flex items-center justify-center text-ink transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-[21px] pt-1">
          <p
            className={`text-ink ${
              lang === 'ar'
                ? 'font-display-ar text-xl font-extrabold'
                : 'font-display-en text-2xl font-bold tracking-[0.16em] uppercase'
            }`}
          >
            {lang === 'ar' ? PRODUCT_META.seller : PRODUCT_META.sellerEn.toUpperCase()}
          </p>
          <h2 id="size-chart-title" className="text-lg sm:text-xl font-bold text-accent mt-1">
            {lang === 'ar' ? 'Size Guide · دليل المقاسات' : 'Size Guide'}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {lang === 'ar'
              ? 'اختاري حسب وزنك أو المقاس بالسم'
              : 'Pick by weight or cm'}
          </p>
        </div>

        {/* Weight Guide Cards */}
        <div className="grid grid-cols-3 gap-[8px] sm:gap-[13px] mb-[21px]">
          {SIZE_OPTIONS.map((sz) => (
            <div
              key={sz.id}
              className="rounded-[13px] bg-surface border border-line p-[13px] text-center"
            >
              <span className="text-lg font-extrabold text-accent block">{sz.id}</span>
              <span className="text-[10.5px] sm:text-xs font-semibold text-ink tabular-nums mt-0.5 block leading-tight">
                {lang === 'ar' ? sz.weightRangeAr : sz.weightRangeEn}
              </span>
            </div>
          ))}
        </div>

        {/* Detailed Measurement Table */}
        <div className="overflow-x-auto rounded-[13px] border border-line">
          <table className="w-full text-sm text-center border-collapse">
            <thead>
              <tr className="bg-accent text-accent-ink text-xs">
                <th className="py-3 px-3 sm:px-4 text-start font-bold whitespace-nowrap">
                  {lang === 'ar' ? 'القياس (سم)' : 'Measure (cm)'}
                </th>
                {SIZE_OPTIONS.map((sz) => (
                  <th key={sz.id} className="py-3 px-3 sm:px-4 font-bold">
                    {sz.id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs sm:text-sm tabular-nums">
              <tr>
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'الوزن المناسب' : 'Weight'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-2 sm:px-4 text-ink-muted font-medium whitespace-nowrap">
                    {lang === 'ar' ? sz.weightRangeAr : sz.weightRangeEn}
                  </td>
                ))}
              </tr>
              <tr className="bg-surface">
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'طول الـ Hoodie' : 'Hoodie length'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.hoodieLengthCm}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'عرض الـ Hoodie' : 'Hoodie width'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.hoodieWidthCm}
                  </td>
                ))}
              </tr>
              <tr className="bg-surface">
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'طول الكم' : 'Sleeve'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.sleeveLengthCm}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'طول الـ Wide Leg' : 'Pants length'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.pantsLengthCm}
                  </td>
                ))}
              </tr>
              <tr className="bg-surface">
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'كمر Fold Over' : 'Waist (fold)'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.waistFoldOverCm}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-3 sm:px-4 text-start font-semibold text-ink whitespace-nowrap">
                  {lang === 'ar' ? 'عرض الرجل' : 'Leg width'}
                </td>
                {SIZE_OPTIONS.map((sz) => (
                  <td key={sz.id} className="py-3 px-3 sm:px-4 text-ink">
                    {sz.thighWidthCm}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
