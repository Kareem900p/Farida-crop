import { getColorOption, PRODUCT_COLORS, type ColorId, type Language } from '../lib/storeLogic';
import { SmoothImage } from './SmoothImage';

interface EditorialCraftSectionProps {
  lang: Language;
  selectedColor: ColorId;
  onSelectColorAndScroll: (colorId: ColorId) => void;
}

export function EditorialCraftSection({
  lang,
  selectedColor,
  onSelectColorAndScroll,
}: EditorialCraftSectionProps) {
  const burgundy = getColorOption('burgundy');
  const grey = getColorOption('grey');
  const black = getColorOption('black');
  const burgundyFlatLay = burgundy.images.find((img) => img.kind === 'flatlay-set') ?? burgundy.images[0];
  const blackFlatLay = black.images.find((img) => img.kind === 'flatlay-set') ?? black.images[0];

  const hoodieFlatlays = PRODUCT_COLORS.map((color) => {
    const hoodieImg = color.images.find((img) => img.kind === 'flatlay-hoodie') ?? color.images[0];
    return {
      id: color.id,
      src: hoodieImg.src,
      labelAr: color.nameAr,
      labelEn: color.nameEn,
    };
  });

  return (
    <section
      id="fabric-craft"
      className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] py-[34px] sm:py-[55px] lg:py-[89px] border-t border-line"
    >
      <div className="max-w-2xl mb-[21px] sm:mb-[34px]">
        <p className="text-[13px] font-bold text-accent tracking-wide">
          {lang === 'ar' ? 'DETAILS · التفاصيل' : 'THE DETAILS'}
        </p>
        <h2 className="type-h2 mt-[8px] font-extrabold text-ink text-balance">
          {lang === 'ar'
            ? 'دفا شتوي Cozy… ولوك مرتّب في كل مكان'
            : 'Cozy winter fit. Always put together.'}
        </h2>
      </div>

      {/* Balanced 2-Column Editorial Grid using 100% Real Drive Media (gap 21px, r_outer 21px, r_inner 13px) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[21px] items-stretch">
        {/* Card 1: Real 3-Color Hoodie Flat-Lay Showcase */}
        <div className="lg:col-span-7 flex flex-col bg-surface rounded-[21px] overflow-hidden border border-line">
          <div className="flex-1 grid grid-cols-3 gap-[13px] sm:gap-[21px] p-[13px] sm:p-[21px] bg-surface-alt items-center">
            {hoodieFlatlays.map((item) => {
              const isActive = item.id === selectedColor;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectColorAndScroll(item.id)}
                  className="group flex flex-col items-center gap-[8px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-[13px] p-[5px]"
                >
                  <div
                    className={`w-full aspect-[3/4] flex items-center justify-center rounded-[13px] studio-backdrop p-[8px] border transition-all duration-200 overflow-hidden ${
                      isActive ? 'border-accent ring-2 ring-accent-ring' : 'border-line'
                    }`}
                  >
                    <SmoothImage
                      src={item.src}
                      alt={
                        lang === 'ar'
                          ? `Cropped Zip Hoodie — ${item.labelAr}`
                          : `${item.labelEn} cropped zip hoodie`
                      }
                      className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(17,17,17,0.1)] transition-[opacity,transform] duration-500 group-hover:scale-105"
                    />
                  </div>
                  <span
                    className={`text-[13px] font-bold transition-colors ${
                      isActive ? 'text-accent' : 'text-ink group-hover:text-accent'
                    }`}
                  >
                    {lang === 'ar' ? item.labelAr : item.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="p-[21px] lg:p-[34px] flex flex-col sm:flex-row sm:items-end justify-between gap-[21px] border-t border-line bg-surface">
            <div className="max-w-lg">
              <h3 className="type-h3 font-bold text-ink">
                {lang === 'ar'
                  ? 'قطن 100% يستحمل لبس الجامعة اليومي'
                  : '100% cotton built for daily campus wear'}
              </h3>
              <p className="mt-[8px] text-[15px] text-ink-muted leading-[1.68]">
                {lang === 'ar'
                  ? 'ناعم ودافي ومش بيوبّر. المدرج حر؟ افتحي السوستة. الشارع ساقع؟ اقفليها والبسي الكابيشو.'
                  : 'Warm, soft, no shrinking or pilling. Full zip, comfy hood, and ribbed cuffs that hold shape.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectColorAndScroll('burgundy')}
              className="px-[21px] py-[10px] text-[13px] font-bold text-accent-ink bg-accent hover:bg-accent-hover rounded-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-end"
            >
              {lang === 'ar' ? 'شوفي البرجاندي' : `See ${burgundy.nameEn}`}
            </button>
          </div>
        </div>

        {/* Card 2: Verified Drive Studio Photo highlighting Fold-Over Waistband */}
        <div className="lg:col-span-5 flex flex-col bg-surface rounded-[21px] overflow-hidden border border-line">
          <div className="relative h-[380px] sm:h-[420px] lg:h-[360px] w-full overflow-hidden studio-backdrop p-[21px] flex items-center justify-center">
            <SmoothImage
              src={grey.images[0].src}
              alt={
                lang === 'ar'
                  ? `Wide Leg بكمر Fold Over — ${grey.nameAr}`
                  : `${grey.nameEn} fold-over waist and wide-leg pants`
              }
              className="w-full h-full object-contain object-center drop-shadow-[0_14px_24px_rgba(17,17,17,0.1)] transition-[opacity,transform] duration-700 hover:scale-[1.03]"
            />
          </div>
          <div className="p-[21px] lg:p-[34px] flex-1 flex flex-col justify-end border-t border-line bg-surface">
            <h3 className="type-h3 font-bold text-ink">
              {lang === 'ar'
                ? 'Wide Leg بكمر Fold Over على مزاجك'
                : 'Fold-Over Wide Leg, Your Way'}
            </h3>
            <p className="mt-[8px] text-[15px] text-ink-muted leading-[1.68]">
              {lang === 'ar'
                ? 'تلبسيه High-Waist أو تتنيه للوك تاني خالص. واسع ومريح في المشي والمواصلات، ومعاه جيوب تكفي حاجتك.'
                : 'Wear it high or folded down. Easy wide-leg fit made for long days, walking, and deep pockets.'}
            </p>
          </div>
        </div>
      </div>

      {/* Real-Media Editorial Banner — dynamically morphs to active theme */}
      <div className="mt-[21px] rounded-[21px] overflow-hidden bg-banner text-white border border-white/10 grid grid-cols-1 md:grid-cols-12 items-center">
        <div className="md:col-span-7 p-[21px] sm:p-[34px] lg:p-[55px] space-y-[13px]">
          <p className="text-[13px] font-bold tracking-wider text-banner-kicker">
            {lang === 'ar' ? 'فريدة ستور · WINTER DROP' : 'FARIDA STORE · WINTER DROP'}
          </p>
          <h3 className="type-h2 font-extrabold text-balance">
            {lang === 'ar'
              ? 'من محاضرة 8 الصبح لـ Coffee Run بالليل… نفس الشياكة'
              : '8 AM lectures to late coffee runs. One easy set.'}
          </h3>
          <p className="text-[15px] text-white/80 leading-[1.68] max-w-xl">
            {lang === 'ar'
              ? '3 ألوان تليق على أي Sneakers. مقاسات من 45 لـ 85 كجم، وعايني الأوردر قدام المندوب قبل ما تدفعي.'
              : '3 colors that match every sneaker. Sizes 45–85 kg. Check it at your door before you pay.'}
          </p>
          <div className="pt-[8px] flex flex-wrap items-center gap-[10px]">
            <button
              type="button"
              onClick={() => onSelectColorAndScroll('burgundy')}
              className="px-[18px] py-[10px] text-[13px] font-bold bg-accent text-accent-ink border border-white/25 hover:bg-accent-hover rounded-[13px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? burgundy.nameAr : burgundy.nameEn}
            </button>
            <button
              type="button"
              onClick={() => onSelectColorAndScroll('grey')}
              className="px-[18px] py-[10px] text-[13px] font-bold bg-white text-ink hover:bg-white/90 rounded-[13px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? grey.nameAr : grey.nameEn}
            </button>
            <button
              type="button"
              onClick={() => onSelectColorAndScroll('black')}
              className="px-[18px] py-[10px] text-[13px] font-bold bg-white/10 text-white border border-white/25 hover:bg-white/20 rounded-[13px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'ar' ? black.nameAr : black.nameEn}
            </button>
          </div>
        </div>

        <div className="md:col-span-5 grid grid-cols-2 gap-[13px] p-[13px] sm:p-[21px] bg-white/5 self-stretch items-center">
          <div className="aspect-[3/4] rounded-[13px] overflow-hidden studio-backdrop p-[8px] flex items-center justify-center">
            <SmoothImage
              src={burgundyFlatLay.src}
              alt={lang === 'ar' ? `سوت ${burgundy.nameAr} كامل` : `${burgundy.nameEn} full set`}
              className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(17,17,17,0.12)]"
            />
          </div>
          <div className="aspect-[3/4] rounded-[13px] overflow-hidden studio-backdrop p-[8px] flex items-center justify-center">
            <SmoothImage
              src={blackFlatLay.src}
              alt={lang === 'ar' ? `سوت ${black.nameAr} كامل` : `${black.nameEn} full set`}
              className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(17,17,17,0.12)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
