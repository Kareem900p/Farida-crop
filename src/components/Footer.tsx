import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { PRODUCT_COLORS, PRODUCT_META, type ColorId, type Language } from '../lib/storeLogic';

interface FooterProps {
  lang: Language;
  onSelectColor: (colorId: ColorId) => void;
}

export function Footer({ lang, onSelectColor }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const brandName = lang === 'ar' ? PRODUCT_META.seller : PRODUCT_META.sellerEn;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        setError(
          lang === 'ar' ? 'اكتبي إيميل صحيح من فضلك' : 'Please enter a valid email'
        );
        return;
      }
      setSubscribed(true);
      setEmail('');
    } catch {
      setError(lang === 'ar' ? 'حصلت مشكلة، جربي تاني' : 'Could not sign up right now');
    }
  };

  return (
    <footer className="bg-footer text-white mt-[13px] sm:mt-[21px]">
      <div className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] py-[34px] sm:py-[55px] grid grid-cols-2 md:grid-cols-12 gap-[21px] sm:gap-[34px]">
        {/* Column 1: Shop */}
        <div className="col-span-1 md:col-span-3 space-y-[13px]">
          <h3 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white/90">
            {lang === 'ar' ? 'المتجر' : 'Shop'}
          </h3>
          <ul className="space-y-[8px] text-sm text-white/70">
            <li>
              <a href="#product-main" className="hover:text-white transition-colors">
                {lang === 'ar' ? 'سوت الجامعة الشتوي' : 'Winter Campus Set'}
              </a>
            </li>
            <li>
              <a href="#fabric-craft" className="hover:text-white transition-colors">
                {lang === 'ar' ? 'Details & الخامة' : 'Details'}
              </a>
            </li>
            <li>
              <a href="#policies" className="hover:text-white transition-colors">
                {lang === 'ar' ? 'الشحن والاستبدال' : 'Shipping & Swap'}
              </a>
            </li>
          </ul>
        </div>

        {/* Column 2: Collection Colors (Single source of truth from PRODUCT_COLORS) */}
        <div className="col-span-1 md:col-span-3 space-y-[13px]">
          <h3 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white/90">
            {lang === 'ar' ? 'الألوان' : 'Colors'}
          </h3>
          <ul className="space-y-[8px] text-sm text-white/70">
            {PRODUCT_COLORS.map((color) => (
              <li key={color.id}>
                <button
                  type="button"
                  onClick={() => onSelectColor(color.id)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? color.nameAr : color.nameEn}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Newsletter Signup */}
        <div className="col-span-2 md:col-span-6 space-y-[13px]">
          <h3 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white/90">
            {lang === 'ar'
              ? 'أول ما ينزل Drop جديد هنقولك'
              : 'First dibs on new drops'}
          </h3>

          {subscribed ? (
            <div className="inline-flex items-center gap-[8px] text-sm text-emerald-400 font-semibold py-[8px]">
              <Check className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'تمام، سجّلناكي!'
                  : 'You’re in!'}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-[8px] max-w-md">
              <label htmlFor="newsletter-email" className="sr-only">
                {lang === 'ar' ? 'إيميلك' : 'Email'}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتبي إيميلك' : 'Your email'}
                className="flex-1 h-11 px-[13px] rounded-[13px] bg-white/10 border border-white/15 text-base sm:text-sm text-white placeholder:text-white/55 focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                className="h-11 px-[21px] rounded-[13px] bg-accent hover:bg-accent-hover text-accent-ink border border-white/15 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap transition-colors"
              >
                {lang === 'ar' ? 'سجّلي' : 'Join'}
              </button>
            </form>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      </div>

      {/* Bottom Legal Bar (with extra bottom clearance for mobile sticky quick-add bar) */}
      <div className="border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] pt-[21px] pb-[89px] md:pb-[21px] flex flex-wrap items-center justify-between gap-[13px] text-xs text-white/65">
          <div className="flex items-center gap-[13px]">
            <span>© 2026 {brandName}</span>
            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer"
            >
              {lang === 'ar' ? 'السياسات' : 'Policies'}
            </button>
          </div>
          <span>
            {lang === 'ar' ? 'كاش عند الاستلام · كل مصر' : 'Cash on Delivery · Egypt'}
          </span>
        </div>
      </div>

      {/* Terms & Policies Modal */}
      {policyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ar' ? 'السياسات' : 'Policies'}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-[13px]"
          onClick={() => setPolicyOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-canvas text-ink rounded-[21px] p-[21px] sm:p-[34px] relative shadow-2xl border border-line animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPolicyOpen(false)}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="absolute top-[13px] end-[13px] w-9 h-9 rounded-full hover:bg-surface text-ink flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-bold text-accent mb-[13px]">
              {lang === 'ar' ? 'المعاينة والاستبدال — فريدة ستور' : 'Check & Swap — Farida Store'}
            </h3>
            <div className="text-sm text-ink-muted space-y-[8px] leading-[1.618]">
              <p>
                {lang === 'ar'
                  ? 'افتحي الأوردر وعايني الخامة قدام المندوب الأول. لو مش مناسبك بتدفعي الشحن بس.'
                  : 'Open and check when it arrives. Not feeling it? Just pay delivery.'}
              </p>
              <p>
                {lang === 'ar'
                  ? 'عندك 14 يوم تبدلي المقاس لو الطقم بحالته ومش ملبوس.'
                  : 'Swap sizes within 14 days if unworn and in its bag.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
