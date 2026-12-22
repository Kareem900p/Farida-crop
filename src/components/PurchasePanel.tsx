import { forwardRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  PRODUCT_COLORS,
  PRODUCT_META,
  SIZE_OPTIONS,
  formatEGP,
  getColorOption,
  getSizeOption,
  getVariantStock,
  type ColorId,
  type Language,
  type SizeId,
  type StockMatrix,
} from '../lib/storeLogic';

interface PurchasePanelProps {
  lang: Language;
  selectedColor: ColorId;
  selectedSize: SizeId;
  quantity: number;
  stock: StockMatrix;
  justAdded: boolean;
  onSelectColor: (color: ColorId) => void;
  onSelectSize: (size: SizeId) => void;
  onChangeQuantity: (qty: number) => void;
  onOpenSizeChart: () => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export const PurchasePanel = forwardRef<HTMLDivElement, PurchasePanelProps>(
  function PurchasePanel(
    {
      lang,
      selectedColor,
      selectedSize,
      quantity,
      stock,
      justAdded,
      onSelectColor,
      onSelectSize,
      onChangeQuantity,
      onOpenSizeChart,
      onAddToCart,
      onBuyNow,
    },
    ctaRef
  ) {
    const [openAccordion, setOpenAccordion] = useState<'features' | 'shipping' | 'returns' | null>(
      'features'
    );

    const activeColor = getColorOption(selectedColor);
    const activeSize = getSizeOption(selectedSize);
    const availableStock = getVariantStock(stock, selectedColor, selectedSize);

    const toggleAccordion = (key: 'features' | 'shipping' | 'returns') => {
      setOpenAccordion((prev) => (prev === key ? null : key));
    };

    const sellerLabel = lang === 'ar' ? PRODUCT_META.seller : PRODUCT_META.sellerEn;

    return (
      <div className="flex flex-col gap-[16px] sm:gap-[21px]">
        {/* Clean Unboxed Kicker Metadata */}
        <div className="flex flex-wrap items-center gap-x-[8px] gap-y-[5px] text-[12px] font-medium text-ink-muted">
          <span className="font-bold text-accent">{sellerLabel}</span>
          <span aria-hidden="true">·</span>
          <bdi dir="ltr">2-Piece Set</bdi>
          <span aria-hidden="true">·</span>
          <span>{lang === 'ar' ? 'قطن 100%' : '100% Cotton'}</span>
        </div>

        {/* Product Title & Price — Gaze Fixation Anchor #2 */}
        <div>
          <h1
            className={`font-bold text-ink text-balance ${
              lang === 'ar'
                ? 'font-display-ar type-h1-ar'
                : 'font-display-en type-h1-en uppercase'
            }`}
          >
            {lang === 'ar' ? PRODUCT_META.productTitleAr : PRODUCT_META.productTitleEn}
          </h1>

          <div className="mt-[10px] sm:mt-[13px] flex flex-wrap items-baseline gap-x-[11px] gap-y-[5px] tabular-nums">
            <span className="text-[26px] sm:text-[32px] font-extrabold text-accent tracking-tight leading-none">
              {formatEGP(PRODUCT_META.unitPrice, lang)}
            </span>
            <span className="text-[15px] text-ink-muted/75 line-through">
              {formatEGP(PRODUCT_META.compareAtPrice, lang)}
            </span>
            <span className="text-[12px] font-bold text-accent">
              {lang === 'ar'
                ? `· وفّري ${formatEGP(PRODUCT_META.compareAtPrice - PRODUCT_META.unitPrice, 'ar')}`
                : `· Save LE ${PRODUCT_META.compareAtPrice - PRODUCT_META.unitPrice}`}
            </span>
          </div>
          <p className="mt-[6px] text-[12.5px] font-semibold text-ink/80 tabular-nums">
            {lang === 'ar'
              ? `الإجمالي بالشحن ${formatEGP(PRODUCT_META.unitPrice + PRODUCT_META.flatShippingFee, 'ar')} لحد باب البيت`
              : `Total with flat delivery: LE ${(PRODUCT_META.unitPrice + PRODUCT_META.flatShippingFee).toLocaleString('en-EG')}.00 to your door`}
          </p>
        </div>

        {/* Concise Editorial Pitch */}
        <p className="text-[14.5px] sm:text-[15px] leading-[1.68] text-ink/85 max-w-[60ch]">
          {lang === 'ar'
            ? 'سوت الجامعة الشتوي اللي هينقذك كل يوم الصبح. Cropped Zip Hoodie بسوستة كاملة، ووايد ليج بكمر Fold Over بيتظبط عليكي. البسيه وانزلي: لوك شيك و Cozy في ثواني.'
            : 'Your go-to winter campus set. Cropped zip hoodie and fold-over wide-leg pants — cozy, sharp, and ready in seconds.'}
        </p>

        {/* Color Selector — clicking smoothly transitions the entire storefront palette */}
        <div className="pt-[16px] sm:pt-[21px] border-t border-line">
          <div className="flex items-center justify-between mb-[13px]">
            <span className="text-[13px] font-bold text-ink">
              {lang === 'ar' ? 'اللون:' : 'Color:'}{' '}
              <span className="font-semibold text-accent">
                {lang === 'ar' ? activeColor.nameAr : activeColor.nameEn}
              </span>
            </span>
          </div>
          <div
            className="flex flex-wrap items-center gap-[8px] sm:gap-[13px]"
            role="radiogroup"
            aria-label={lang === 'ar' ? 'اختاري اللون' : 'Choose color'}
          >
            {PRODUCT_COLORS.map((color) => {
              const isSelected = color.id === selectedColor;
              return (
                <button
                  key={color.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectColor(color.id)}
                  data-testid={`color-option-${color.id}`}
                  className={`flex items-center gap-[8px] h-[42px] px-[13px] rounded-[13px] border text-[13px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98] ${
                    isSelected
                      ? 'border-accent bg-accent-soft text-accent ring-2 ring-accent-ring shadow-xs'
                      : 'border-line bg-canvas text-ink hover:border-accent/60 hover:bg-surface'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border shrink-0 transition-transform duration-200 ${
                      isSelected ? 'border-accent/40 scale-110' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <span>{lang === 'ar' ? color.nameAr : color.nameEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Size Selector + Size Chart Button */}
        <div>
          <div className="flex items-center justify-between gap-[8px] mb-[13px]">
            <span className="text-[13px] font-bold text-ink">
              {lang === 'ar' ? 'المقاس:' : 'Size:'}{' '}
              <span className="font-semibold text-ink-muted">
                <bdi>{selectedSize}</bdi>{' '}
                <bdi>({lang === 'ar' ? activeSize.weightRangeAr : activeSize.weightRangeEn})</bdi>
              </span>
            </span>
            <button
              type="button"
              onClick={onOpenSizeChart}
              data-testid="open-size-chart"
              className="inline-flex items-center gap-[5px] text-[13px] font-semibold text-accent hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Size Guide</span>
            </button>
          </div>

          <div
            className="grid grid-cols-3 gap-[8px] sm:gap-[13px]"
            role="radiogroup"
            aria-label={lang === 'ar' ? 'اختاري المقاس' : 'Choose size'}
          >
            {SIZE_OPTIONS.map((sz) => {
              const isSelected = sz.id === selectedSize;
              const varStock = getVariantStock(stock, selectedColor, sz.id);
              const soldOut = varStock <= 0;
              return (
                <button
                  key={sz.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={soldOut}
                  onClick={() => onSelectSize(sz.id)}
                  data-testid={`size-option-${sz.id}`}
                  className={`flex flex-col items-center justify-center py-[10px] px-[8px] sm:px-[13px] rounded-[13px] border transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                    soldOut
                      ? 'border-line bg-surface text-ink-muted/50 line-through cursor-not-allowed'
                      : isSelected
                      ? 'border-accent bg-accent text-accent-ink shadow-sm'
                      : 'border-line bg-canvas text-ink hover:border-accent/70 hover:bg-surface'
                  }`}
                >
                  <span className="text-sm font-bold leading-tight">{sz.id}</span>
                  <span
                    className={`text-[11px] mt-[3px] tabular-nums leading-tight text-center ${
                      isSelected ? 'text-accent-ink/85' : 'text-ink-muted'
                    }`}
                  >
                    {lang === 'ar' ? sz.weightRangeAr : sz.weightRangeEn}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-[8px] text-[12px] text-ink-muted leading-[1.5]">
            {lang === 'ar'
              ? 'وزنك بين مقاسين؟ لو بتحبيه واسع ومريح اختاري الأكبر.'
              : 'Between two sizes? Size up for a more relaxed fit.'}
          </p>
        </div>

        {/* Live Warehouse Inventory Status */}
        <div
          className="flex items-center gap-2 text-xs font-semibold tabular-nums"
          role="status"
          aria-live="polite"
          data-testid="inventory-status"
        >
          <PackageCheck
            className={`w-4 h-4 shrink-0 ${
              availableStock > 0 ? 'text-accent' : 'text-red-600'
            }`}
          />
          {availableStock > 0 ? (
            <span className="text-ink">
              {lang === 'ar'
                ? `جاهز للشحن — باقي ${availableStock} قطعة`
                : `Ready to ship — ${availableStock} left`}
            </span>
          ) : (
            <span className="text-red-600">
              {lang === 'ar' ? 'خلص للأسف دلوقتي' : 'Sold out right now'}
            </span>
          )}
        </div>

        {/* Quantity Stepper + Clear Single-Hotspot CTA Hierarchy */}
        <div ref={ctaRef} className="flex flex-col gap-[10px] sm:gap-[13px]">
          <div className="flex items-stretch gap-[8px] sm:gap-[13px]">
            {/* Quantity Stepper */}
            <div className="flex items-center border border-line rounded-[13px] bg-canvas px-[5px] h-12 shrink-0">
              <button
                type="button"
                onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1 || availableStock <= 0}
                aria-label={lang === 'ar' ? 'قللي الكمية' : 'Less'}
                className="w-9 h-9 inline-flex items-center justify-center text-ink disabled:text-ink-muted/40 hover:text-accent transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="pdp-quantity-value"
                className="w-7 text-center text-sm font-bold tabular-nums select-none text-ink"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(Math.min(availableStock, quantity + 1))}
                disabled={quantity >= availableStock || availableStock <= 0}
                aria-label={lang === 'ar' ? 'زودي الكمية' : 'More'}
                className="w-9 h-9 inline-flex items-center justify-center text-ink disabled:text-ink-muted/40 hover:text-accent transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Secondary Action: Add to Bag (clean tonal border so it never splits gaze from primary CTA) */}
            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={onAddToCart}
              data-testid="add-to-cart-btn"
              className="flex-1 h-12 px-[18px] bg-surface hover:bg-accent-soft border-[1.5px] border-ink/20 hover:border-accent disabled:opacity-50 disabled:cursor-not-allowed text-ink hover:text-accent text-sm font-bold rounded-[13px] inline-flex items-center justify-center gap-[8px] transition-all duration-150 active:scale-[0.99] cursor-pointer whitespace-nowrap"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4 text-accent" />
                  <span>{lang === 'ar' ? 'اتضاف في الشنطة' : 'Added!'}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'ضيفيه للشنطة' : 'Add to Bag'}</span>
                </>
              )}
            </button>
          </div>

          {/* Primary Thermal Hotspot #1: Instant COD Checkout */}
          <button
            type="button"
            disabled={availableStock <= 0}
            onClick={onBuyNow}
            data-testid="buy-now-btn"
            className="w-full h-[50px] px-[21px] bg-accent hover:bg-accent-hover disabled:bg-zinc-300 disabled:cursor-not-allowed text-accent-ink text-[15px] font-extrabold rounded-[13px] shadow-[0_12px_26px_-8px_var(--theme-accent)] inline-flex items-center justify-center gap-[8px] transition-all duration-150 active:scale-[0.99] cursor-pointer whitespace-nowrap"
          >
            <span>
              {lang === 'ar'
                ? 'اطلبيه دلوقتي — كاش عند الاستلام'
                : 'Order Now — Cash on Delivery'}
            </span>
            {lang === 'ar' ? (
              <ArrowLeft className="w-4 h-4 shrink-0" />
            ) : (
              <ArrowRight className="w-4 h-4 shrink-0" />
            )}
          </button>

          {/* Trust Floor beneath Primary CTA — larger & higher-contrast for instant reassurance */}
          <div className="flex items-center justify-center gap-[7px] text-[12.5px] font-bold text-ink/85 pt-[4px]">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
            <span>
              {lang === 'ar'
                ? 'افتحي وعايني قبل الدفع · استبدال 14 يوم · كل محافظات مصر'
                : 'Check before paying · 14-day swap · All Egypt'}
            </span>
          </div>
        </div>

        {/* Key Specs Quick Summary (Golden Ratio p=21px, gap=13px, r=13px) */}
        <div className="grid grid-cols-2 gap-[13px] p-[21px] rounded-[13px] bg-surface border border-line text-[13px]">
          <div>
            <span className="text-ink-muted block">
              {lang === 'ar' ? 'الخامة' : 'Fabric'}
            </span>
            <span className="font-bold text-ink mt-0.5 block">
              {lang === 'ar' ? 'قطن 100% · مش بيوبّر' : '100% cotton · No pilling'}
            </span>
          </div>
          <div>
            <span className="text-ink-muted block">
              {lang === 'ar' ? 'القصّة' : 'Fit'}
            </span>
            <span className="font-bold text-ink mt-0.5 block">
              {lang === 'ar' ? 'Wide Leg · كمر Fold Over' : 'Wide leg · Fold-over'}
            </span>
          </div>
          <div>
            <span className="text-ink-muted block">
              {lang === 'ar' ? 'الهودي' : 'Hoodie'}
            </span>
            <span className="font-bold text-ink mt-0.5 block">
              {lang === 'ar' ? 'Cropped Zip + كابيشو' : 'Cropped zip + hood'}
            </span>
          </div>
          <div>
            <span className="text-ink-muted block">
              {lang === 'ar' ? 'Vibe' : 'Vibe'}
            </span>
            <span className="font-bold text-ink mt-0.5 block">
              {lang === 'ar' ? 'جامعة · خروجات · سفر' : 'Campus · Outings · Travel'}
            </span>
          </div>
        </div>

        {/* Smooth Grid-Row Expandable Accordions */}
        <div id="policies" className="border-t border-line divide-y divide-line">
          {/* Accordion 1: Fabric & Design Details */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('features')}
              aria-expanded={openAccordion === 'features'}
              className="w-full py-3.5 flex items-center justify-between text-xs font-bold text-ink hover:text-accent transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'ar' ? 'ليه هتحبيه؟' : 'Why you’ll love it'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${
                  openAccordion === 'features' ? 'rotate-180' : ''
                }`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                openAccordion === 'features' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="pb-4 text-[13px] leading-[1.65] text-ink-muted space-y-2">
                  {lang === 'ar' ? (
                    <ul className="space-y-1.5 list-disc list-inside">
                      <li>
                        <strong className="text-ink">الخامة:</strong> قطن 100% ناعم ودافي، مش بيوبّر ومش بيكش مع الغسيل.
                      </li>
                      <li>
                        <strong className="text-ink">الهودي:</strong> Cropped Zip بسوستة كاملة، كابيشو برباط، وجيوب وأساور ريب ماسكة صح.
                      </li>
                      <li>
                        <strong className="text-ink">البنطلون:</strong> Wide Leg مريح بكمر Fold Over، تلبسيه High-Waist أو تتنيه، وفيه جيوب جانبية.
                      </li>
                      <li>
                        <strong className="text-ink">محجبة؟</strong> البسي تحته بادي أو توب طويل، وسيبي السوستة مقفولة أو مفتوحة براحتك.
                      </li>
                      <li>
                        <strong className="text-ink">الألوان:</strong>{' '}
                        {PRODUCT_COLORS.map((c) => c.nameAr).join(' · ')}.
                      </li>
                    </ul>
                  ) : (
                    <ul className="space-y-1.5 list-disc list-inside">
                      <li>
                        <strong className="text-ink">Fabric:</strong> 100% soft warm cotton. No shrinking, no pilling.
                      </li>
                      <li>
                        <strong className="text-ink">Hoodie:</strong> Cropped full-zip with hood, front pockets & snug cuffs.
                      </li>
                      <li>
                        <strong className="text-ink">Pants:</strong> Relaxed wide leg with fold-over waist & side pockets.
                      </li>
                      <li>
                        <strong className="text-ink">Colors:</strong>{' '}
                        {PRODUCT_COLORS.map((c) => c.nameEn).join(' · ')}.
                      </li>
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Accordion 2: Shipping & Cash on Delivery */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('shipping')}
              aria-expanded={openAccordion === 'shipping'}
              className="w-full py-3.5 flex items-center justify-between text-xs font-bold text-ink hover:text-accent transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Truck className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'ar' ? 'الشحن والمعاينة' : 'Shipping & Check'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${
                  openAccordion === 'shipping' ? 'rotate-180' : ''
                }`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                openAccordion === 'shipping' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="pb-4 text-[13px] leading-[1.65] text-ink-muted space-y-2">
                  {lang === 'ar' ? (
                    <>
                      <p>
                        سعر الشحن ثابت: <strong className="text-ink">{formatEGP(PRODUCT_META.flatShippingFee, 'ar')}</strong> لأي محافظة في مصر.
                      </p>
                      <p>
                        القاهرة والجيزة وإسكندرية: <strong className="text-ink">2–4 أيام</strong>. باقي المحافظات: <strong className="text-ink">3–5 أيام</strong>.
                      </p>
                      <p>افتحي الطقم وعايني الخامة الأول، ولو تمام ادفعي كاش للمندوب.</p>
                    </>
                  ) : (
                    <>
                      <p>
                        Flat delivery fee: <strong className="text-ink">LE {PRODUCT_META.flatShippingFee}</strong> anywhere in Egypt.
                      </p>
                      <p>
                        Cairo, Giza & Alex: <strong className="text-ink">2–4 days</strong>. Everywhere else: <strong className="text-ink">3–5 days</strong>.
                      </p>
                      <p>Open and check the set before paying cash.</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Accordion 3: Return & Exchange Policy */}
          <div>
            <button
              type="button"
              onClick={() => toggleAccordion('returns')}
              aria-expanded={openAccordion === 'returns'}
              className="w-full py-3.5 flex items-center justify-between text-xs font-bold text-ink hover:text-accent transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'ar' ? 'الاستبدال' : 'Easy Swap'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${
                  openAccordion === 'returns' ? 'rotate-180' : ''
                }`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                openAccordion === 'returns' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="pb-4 text-[13px] leading-[1.65] text-ink-muted space-y-2">
                  {lang === 'ar' ? (
                    <>
                      <p>مش عاجبك عند الاستلام؟ ادفعي الشحن بس.</p>
                      <p>
                        عندك <strong className="text-ink">14 يوم</strong> تبدلي المقاس لو الطقم بحالته.
                      </p>
                    </>
                  ) : (
                    <>
                      <p>Not feeling it at the door? Just pay delivery.</p>
                      <p>
                        Swap sizes within <strong className="text-ink">14 days</strong> if unworn.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
