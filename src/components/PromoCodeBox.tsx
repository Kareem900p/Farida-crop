import { useState } from 'react';
import { Check, Loader2, Tag, X } from 'lucide-react';
import {
  computePromoBenefit,
  formatEGP,
  normalizePromoCode,
  type AppliedPromo,
  type Language,
} from '../lib/storeLogic';

interface PromoCodeBoxProps {
  lang: Language;
  subtotal: number;
  itemsCount: number;
  phone?: string;
  appliedPromo: AppliedPromo | null;
  onApplyPromo: (promo: AppliedPromo | null) => void;
  compact?: boolean;
  idPrefix?: string;
}

export function PromoCodeBox({
  lang,
  subtotal,
  itemsCount,
  phone = '',
  appliedPromo,
  onApplyPromo,
  compact = false,
  idPrefix = 'promo',
}: PromoCodeBoxProps) {
  const [input, setInput] = useState(appliedPromo?.code ?? '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const benefit = computePromoBenefit(appliedPromo, subtotal);
  const minRequired = appliedPromo?.minSubtotal ?? 0;
  const belowMin = Boolean(appliedPromo && minRequired > 0 && subtotal < minRequired);

  const handleValidate = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    const code = normalizePromoCode(input);
    if (!code) {
      setErrorMsg(lang === 'ar' ? 'اكتبي الـ Promo Code الأول' : 'Enter a promo code first');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        action: 'validatePromo',
        code,
        subtotal: String(Math.max(0, Math.round(subtotal))),
        phone: phone.trim(),
        itemsCount: String(itemsCount),
        language: lang,
      });
      const response = await fetch(`/api/promo/validate?${qs.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      });

      const data = (await response.json()) as {
        valid?: boolean;
        promo?: AppliedPromo | null;
        discountAmount?: number;
        freeShipping?: boolean;
        message?: string;
        messageAr?: string;
        messageEn?: string;
      };

      const resolvedMessage =
        (lang === 'ar' ? data.messageAr : data.messageEn) || data.message;

      if (!response.ok || !data.valid) {
        onApplyPromo(null);
        setErrorMsg(
          resolvedMessage ||
            (lang === 'ar'
              ? 'الكود ده مش شغال أو انتهت صلاحيته'
              : 'Code is invalid or expired')
        );
        return;
      }

      const applied: AppliedPromo = data.promo
        ? {
            ...data.promo,
            message: resolvedMessage || data.promo.message,
          }
        : {
            code,
            type: data.freeShipping ? 'free_shipping' : 'fixed',
            value: Number(data.discountAmount ?? 0),
            serverDiscountAmount: Number(data.discountAmount ?? 0),
            lockedSubtotal: subtotal,
            message: resolvedMessage,
            source: 'sheet',
          };

      setInput(applied.code);
      onApplyPromo(applied);
      setErrorMsg(null);
    } catch {
      setErrorMsg(
        lang === 'ar'
          ? 'تعذر التأكد من الكود دلوقتي، جربي تاني'
          : 'Could not verify code right now'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    onApplyPromo(null);
    setInput('');
    setErrorMsg(null);
  };

  const inputId = `${idPrefix}-code-input`;

  if (appliedPromo) {
    return (
      <div className="space-y-1.5" data-testid={`${idPrefix}-applied-box`}>
        <div
          className={`flex items-center justify-between gap-[8px] rounded-[13px] border px-[13px] py-[8px] ${
            belowMin
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-accent/30 bg-accent-soft text-accent'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 ${
                belowMin ? 'bg-amber-200 text-amber-900' : 'bg-accent text-accent-ink'
              }`}
            >
              {belowMin ? <Tag className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
            </span>
            <div className="min-w-0 leading-tight text-start">
              <p className="text-xs font-extrabold tracking-wide truncate">
                <bdi>{appliedPromo.code}</bdi>
              </p>
              <p
                data-testid={`${idPrefix}-success-message`}
                className={`text-[11px] mt-0.5 ${belowMin ? 'text-amber-800' : 'text-accent/90'}`}
              >
                {belowMin
                  ? lang === 'ar'
                    ? `شغال من ${formatEGP(minRequired, 'ar')} وفوق`
                    : `Valid from ${formatEGP(minRequired, 'en')}`
                  : appliedPromo.message
                  ? appliedPromo.message
                  : benefit.freeShipping
                  ? lang === 'ar'
                    ? 'شحن مجاني — وفّرتي 80 ج.م'
                    : 'Free delivery applied'
                  : lang === 'ar'
                  ? `وفّرتي ${formatEGP(benefit.discountAmount, 'ar')}`
                  : `Saved ${formatEGP(benefit.discountAmount, 'en')}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            data-testid={`${idPrefix}-remove-btn`}
            aria-label={lang === 'ar' ? 'إزالة كود الخصم' : 'Remove promo code'}
            className="w-7 h-7 rounded-full hover:bg-black/10 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-ink">
        <Tag className="w-3.5 h-3.5 text-accent" />
        <span>{lang === 'ar' ? 'Promo Code' : 'Promo code'}</span>
      </label>

      <div className="flex items-stretch gap-[8px]">
        <input
          id={inputId}
          type="text"
          value={input}
          dir="ltr"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => {
            setInput(e.target.value.toUpperCase());
            if (errorMsg) setErrorMsg(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleValidate();
            }
          }}
          placeholder={lang === 'ar' ? 'مثال: FARIDA10' : 'e.g. FARIDA10'}
          data-testid={`${idPrefix}-input`}
          className={`flex-1 min-w-0 h-[42px] px-[13px] text-base sm:text-xs font-semibold uppercase tracking-wide bg-canvas text-ink placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-muted border rounded-[8px] focus:outline-none focus:border-accent transition-colors ${
            errorMsg ? 'border-red-500' : 'border-line'
          }`}
        />
        <button
          type="button"
          onClick={(e) => void handleValidate(e)}
          disabled={loading}
          data-testid={`${idPrefix}-apply-btn`}
          className={`${
            compact ? 'px-[13px]' : 'px-[21px]'
          } h-[42px] bg-ink hover:bg-ink/85 disabled:opacity-60 text-canvas text-xs font-bold rounded-[8px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors`}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <span>{lang === 'ar' ? 'تطبيق' : 'Apply'}</span>
          )}
        </button>
      </div>

      {errorMsg && (
        <p
          role="alert"
          data-testid={`${idPrefix}-error`}
          className="text-[11px] font-semibold text-red-600"
        >
          {errorMsg}
        </p>
      )}
    </div>
  );
}
