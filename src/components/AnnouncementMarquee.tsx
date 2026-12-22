import { PRODUCT_META, formatEGP, type Language } from '../lib/storeLogic';

interface AnnouncementMarqueeProps {
  lang: Language;
}

export function AnnouncementMarquee({ lang }: AnnouncementMarqueeProps) {
  const unitLabelAr = formatEGP(PRODUCT_META.unitPrice, 'ar');
  const compareLabelAr = formatEGP(PRODUCT_META.compareAtPrice, 'ar').replace(' ج.م', '');
  const shipLabelAr = formatEGP(PRODUCT_META.flatShippingFee, 'ar');

  const unitLabelEn = `LE ${PRODUCT_META.unitPrice.toLocaleString('en-EG')}`;
  const compareLabelEn = `LE ${PRODUCT_META.compareAtPrice.toLocaleString('en-EG')}`;
  const shipLabelEn = `LE ${PRODUCT_META.flatShippingFee}`;

  const items =
    lang === 'ar'
      ? [
          `${unitLabelAr} بدل ${compareLabelAr}`,
          `شحن ثابت ${shipLabelAr} لكل مصر`,
          'سوت الجامعة الشتوي — لوك Cozy في ثواني',
          'قطن 100% Anti-Pilling — دفا من غير وبرة',
          'برجاندي · Heather Grey · Black',
          'افتحي وعايني الأوردر قبل ما تدفعي Cash',
        ]
      : [
          `${unitLabelEn} instead of ${compareLabelEn}`,
          `Flat ${shipLabelEn} delivery across Egypt`,
          'Your everyday winter campus set',
          '100% soft cotton — zero pilling',
          'Burgundy · Heather Grey · Black',
          'Check it at your door before you pay',
        ];

  const trackClass = lang === 'ar' ? 'animate-marquee-rtl' : 'animate-marquee-ltr';

  return (
    <div
      className="marquee-wrapper w-full overflow-hidden border-b border-line bg-canvas-tinted py-[8px] select-none"
      aria-label={lang === 'ar' ? 'عروض فريدة ستور' : 'Store offers'}
    >
      <div className={trackClass}>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center shrink-0" aria-hidden={dup === 1}>
            {items.map((text, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="inline-flex items-center text-[12px] md:text-[13px] font-medium text-ink whitespace-nowrap px-[13px]"
              >
                <span>{text}</span>
                <span className="ms-[34px] text-accent font-bold" aria-hidden="true">
                  ·
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
