import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { Language, ProductColorOption } from '../lib/storeLogic';
import { SmoothImage } from './SmoothImage';

interface ProductGalleryProps {
  color: ProductColorOption;
  lang: Language;
}

export function ProductGallery({ color, lang }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [color.id]);

  // Allow keyboard left/right navigation while lightbox is open
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          lang === 'ar'
            ? (prev - 1 + color.images.length) % color.images.length
            : (prev + 1) % color.images.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          lang === 'ar'
            ? (prev + 1) % color.images.length
            : (prev - 1 + color.images.length) % color.images.length
        );
      } else if (e.key === 'Escape') {
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen, color.images.length, lang]);

  const images = color.images;
  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const current = images[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div className="md:sticky md:top-[76px] flex flex-col gap-[8px] sm:gap-[13px]">
      {/* Main Portrait Viewport — transparent cutout floating on theme studio pedestal */}
      <div className="relative group w-full h-[330px] sm:h-[390px] md:h-[430px] lg:h-[510px] xl:h-[560px] studio-backdrop rounded-[21px] overflow-hidden border border-line">
        <SmoothImage
          key={current.src}
          src={current.src}
          alt={lang === 'ar' ? current.altAr : current.altEn}
          priority={safeIndex === 0}
          onClick={() => setZoomOpen(true)}
          className={`w-full h-full cursor-zoom-in transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] object-contain object-center drop-shadow-[0_14px_24px_rgba(17,17,17,0.09)] ${
            current.kind === 'model' ? 'pt-2 sm:pt-3 px-2' : 'p-5 sm:p-8'
          }`}
        />

        {/* Zoom Affordance Button */}
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label={lang === 'ar' ? 'كبّري الصورة' : 'Zoom photo'}
          className="absolute top-3 end-3 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#111111] shadow-sm border border-line/70 flex items-center justify-center opacity-95 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 cursor-pointer"
        >
          <Expand className="w-4 h-4" />
        </button>

        {/* Carousel Prev / Next Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label={lang === 'ar' ? 'الصورة اللي قبلها' : 'Previous photo'}
              className="absolute top-1/2 -translate-y-1/2 start-2.5 sm:start-3 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#111111] shadow-md flex items-center justify-center opacity-95 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-200 cursor-pointer"
            >
              {lang === 'ar' ? (
                <ChevronRight className="w-5 h-5" />
              ) : (
                <ChevronLeft className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={lang === 'ar' ? 'الصورة اللي بعدها' : 'Next photo'}
              className="absolute top-1/2 -translate-y-1/2 end-2.5 sm:end-3 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#111111] shadow-md flex items-center justify-center opacity-95 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-200 cursor-pointer"
            >
              {lang === 'ar' ? (
                <ChevronLeft className="w-5 h-5" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </button>
          </>
        )}

        {/* Bottom-Center 1 / N Counter */}
        <div
          dir="ltr"
          className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-accent/85 backdrop-blur-sm text-accent-ink text-[11px] sm:text-[12px] font-semibold tabular-nums select-none"
          aria-live="polite"
        >
          {safeIndex + 1} / {images.length}
        </div>
      </div>

      {/* Compact Single-Row Thumbnail Strip keeping mobile/desktop price & CTAs above the fold */}
      <div
        className={`grid gap-[6px] sm:gap-[10px] ${
          images.length >= 5
            ? 'grid-cols-5'
            : images.length === 4
            ? 'grid-cols-4'
            : 'grid-cols-3'
        }`}
      >
        {images.map((img, idx) => {
          const isSelected = idx === safeIndex;
          return (
            <button
              key={img.src}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={
                lang === 'ar'
                  ? `عرض الصورة ${idx + 1} من ${images.length}`
                  : `View photo ${idx + 1} of ${images.length}`
              }
              aria-pressed={isSelected}
              className={`relative h-[60px] sm:h-[74px] md:h-[80px] lg:h-[90px] rounded-[11px] sm:rounded-[13px] overflow-hidden studio-backdrop border-2 transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'border-accent shadow-xs'
                  : 'border-line hover:border-accent-muted opacity-90 hover:opacity-100'
              }`}
            >
              <SmoothImage
                src={img.src}
                alt={lang === 'ar' ? img.altAr : img.altEn}
                className="w-full h-full object-contain object-center p-1 drop-shadow-[0_4px_8px_rgba(17,17,17,0.08)]"
              />
            </button>
          );
        })}
      </div>

      {/* Fullscreen Image Lightbox with Prev/Next */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ar' ? 'الصورة بالحجم الكامل' : 'Full size photo'}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={lang === 'ar' ? 'اقفلي التكبير' : 'Close zoom'}
            className="absolute top-4 end-4 w-11 h-11 rounded-full bg-white text-[#111111] flex items-center justify-center shadow-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label={lang === 'ar' ? 'الصورة اللي قبلها' : 'Previous photo'}
                className="absolute top-1/2 -translate-y-1/2 start-3 sm:start-6 w-11 h-11 rounded-full bg-white/95 text-[#111111] flex items-center justify-center shadow-lg cursor-pointer"
              >
                {lang === 'ar' ? (
                  <ChevronRight className="w-5 h-5" />
                ) : (
                  <ChevronLeft className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label={lang === 'ar' ? 'الصورة اللي بعدها' : 'Next photo'}
                className="absolute top-1/2 -translate-y-1/2 end-3 sm:end-6 w-11 h-11 rounded-full bg-white/95 text-[#111111] flex items-center justify-center shadow-lg cursor-pointer"
              >
                {lang === 'ar' ? (
                  <ChevronLeft className="w-5 h-5" />
                ) : (
                  <ChevronRight className="w-5 h-5" />
                )}
              </button>
            </>
          )}

          <SmoothImage
            key={current.src}
            src={current.src}
            alt={lang === 'ar' ? current.altAr : current.altEn}
            priority
            onClick={(e) => e.stopPropagation()}
            wrapperClassName="relative flex items-center justify-center max-h-[88vh] max-w-[90vw] rounded-xl overflow-hidden studio-backdrop shadow-2xl"
            className="max-h-[88vh] max-w-[90vw] object-contain rounded-xl p-3 sm:p-6 animate-modal-pop drop-shadow-[0_18px_32px_rgba(17,17,17,0.12)]"
          />

          <div
            dir="ltr"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/90 text-[#111111] text-xs font-bold tabular-nums"
          >
            {safeIndex + 1} / {images.length}
          </div>
        </div>
      )}
    </div>
  );
}
