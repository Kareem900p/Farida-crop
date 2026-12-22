export type Language = 'ar' | 'en';

export type ColorId = 'burgundy' | 'grey' | 'black';

export type SizeId = 'S' | 'M' | 'L';

export type PromoType = 'percent' | 'fixed' | 'free_shipping';

export interface AppliedPromo {
  code: string;
  type: PromoType;
  value: number;
  minSubtotal?: number;
  serverDiscountAmount?: number;
  lockedSubtotal?: number;
  message?: string;
  labelAr?: string;
  labelEn?: string;
  source: 'sheet' | 'local';
}

export interface PromoValidationResult {
  valid: boolean;
  promo?: AppliedPromo;
  discountAmount: number;
  freeShipping: boolean;
  messageAr: string;
  messageEn: string;
}

export interface ProductColorOption {
  id: ColorId;
  nameAr: string;
  nameEn: string;
  sheetName: string;
  hex: string;
  images: {
    src: string;
    altAr: string;
    altEn: string;
    kind: 'model' | 'flatlay-set' | 'flatlay-hoodie' | 'detail';
  }[];
}

export interface SizeOption {
  id: SizeId;
  weightRangeAr: string;
  weightRangeEn: string;
  hoodieLengthCm: number;
  hoodieWidthCm: number;
  sleeveLengthCm: number;
  pantsLengthCm: number;
  waistFoldOverCm: number;
  thighWidthCm: number;
}

export type StockMatrix = Record<ColorId, Record<SizeId, number>>;

export interface CartItem {
  colorId: ColorId;
  size: SizeId;
  quantity: number;
}

export interface GovernorateOption {
  id: string;
  nameAr: string;
  nameEn: string;
  shippingFee: number;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  altPhone?: string;
  governorateId: string;
  city: string;
  address: string;
  notes?: string;
  promoCode?: string;
}

export interface ValidationErrors {
  customerName?: string;
  phone?: string;
  altPhone?: string;
  governorateId?: string;
  city?: string;
  address?: string;
}

export interface PriceBreakdown {
  itemsCount: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingFee: number;
  total: number;
  freeShippingApplied: boolean;
}

export const PRODUCT_META = {
  id: 'suit-crop-hoodie-07',
  warehouseCode: 'مخزن07',
  seller: 'فريدة ستور',
  sellerEn: 'Farida Store',
  productTitleAr: 'سوت Cropped Zip × وايد ليج Fold Over',
  productTitleEn: 'Cropped Zip Hoodie × Fold-Over Wide Pants',
  productShortTitleAr: 'سوت Cropped Zip × Fold Over',
  productShortTitleEn: 'Cropped Zip Hoodie × Fold-Over Set',
  skuPrefix: 'FRD-SCH07',
  unitPrice: 1419,
  compareAtPrice: 1850,
  flatShippingFee: 80,
} as const;

/**
 * Built-in fallback promo codes used only when GOOGLE_APPS_SCRIPT_URL is not configured yet.
 * When connected to Google Sheets, codes are validated directly from the PromoCodes tab.
 */
export const LOCAL_FALLBACK_PROMOS: Record<string, Omit<AppliedPromo, 'source'>> = {
  FARIDA10: {
    code: 'FARIDA10',
    type: 'percent',
    value: 10,
    minSubtotal: 0,
    labelAr: 'خصم 10%',
    labelEn: '10% off',
  },
  FARIDA100: {
    code: 'FARIDA100',
    type: 'fixed',
    value: 100,
    minSubtotal: 0,
    labelAr: 'خصم 100 ج.م',
    labelEn: 'LE 100 off',
  },
  FREESHIP: {
    code: 'FREESHIP',
    type: 'free_shipping',
    value: PRODUCT_META.flatShippingFee,
    minSubtotal: 0,
    labelAr: 'شحن مجاني',
    labelEn: 'Free delivery',
  },
};

/**
 * Exact inventory from warehouse sheet (مخزن07) — Total: 117 units
 * اسود: S=14, M=13, L=13 (40)
 * برجندي: S=11, M=13, L=13 (37)
 * رمادي شانيه: S=11, M=15, L=14 (40)
 */
export const INITIAL_STOCK_MATRIX: StockMatrix = {
  black: { S: 14, M: 13, L: 13 },
  burgundy: { S: 11, M: 13, L: 13 },
  grey: { S: 11, M: 15, L: 14 },
};

export const PRODUCT_COLORS: ProductColorOption[] = [
  {
    id: 'burgundy',
    nameAr: 'برجاندي',
    nameEn: 'Burgundy',
    sheetName: 'برجندي',
    hex: '#5E1324',
    images: [
      {
        src: '/media/IMG_4654.webp',
        altAr: 'سوت Cropped Zip × وايد ليج Fold Over — برجاندي',
        altEn: 'Burgundy cropped zip hoodie and fold-over wide pants set',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Woman_wearing_grey_sweatpants_90130abd_2K_c20340ff.webp',
        altAr: 'سوت برجاندي — لوك ستوديو أمامي كامل',
        altEn: 'Burgundy two-piece set editorial front look',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Woman_wearing_grey_tracksuit_4094e73d_2K_898e4f49.webp',
        altAr: 'سوت برجاندي — التفاصيل من الخلف وقصّة الكابيشو',
        altEn: 'Burgundy two-piece set full back view',
        kind: 'model',
      },
      {
        src: '/media/IMG_4659.webp',
        altAr: 'السوت كامل Flat-Lay — برجاندي',
        altEn: 'Burgundy full two-piece set flat-lay',
        kind: 'flatlay-set',
      },
      {
        src: '/media/IMG_4596.webp',
        altAr: 'تفاصيل الـ Cropped Zip Hoodie — برجاندي',
        altEn: 'Burgundy cropped zip hoodie close-up',
        kind: 'flatlay-hoodie',
      },
    ],
  },
  {
    id: 'grey',
    nameAr: 'Heather Grey',
    nameEn: 'Heather Grey',
    sheetName: 'رمادي شانيه',
    hex: '#B4B8BF',
    images: [
      {
        src: '/media/IMG_4655.webp',
        altAr: 'سوت Cropped Zip × وايد ليج Fold Over — Heather Grey',
        altEn: 'Heather grey cropped zip hoodie and fold-over wide pants set',
        kind: 'model',
      },
      {
        src: '/media/IMG_4557.webp',
        altAr: 'سوت Heather Grey — لوك ستوديو أمامي كامل',
        altEn: 'Heather grey two-piece set editorial front look',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Woman_wearing_grey_tracksuit_588fae10_2K_4dc00344.webp',
        altAr: 'سوت Heather Grey — التفاصيل من الخلف وقصّة الكابيشو',
        altEn: 'Heather grey two-piece set full back view',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Maroon_zip-up_hoodie_and_sweatpants_e5d61024_2K_b0cc1edd.webp',
        altAr: 'السوت كامل Flat-Lay — Heather Grey',
        altEn: 'Heather grey full two-piece set flat-lay',
        kind: 'flatlay-set',
      },
      {
        src: '/src/assets/images/grey_hoodie_enhanced_1797945437765.webp',
        altAr: 'تفاصيل الـ Cropped Zip Hoodie — Heather Grey',
        altEn: 'Heather grey cropped zip hoodie close-up',
        kind: 'flatlay-hoodie',
      },
    ],
  },
  {
    id: 'black',
    nameAr: 'Black',
    nameEn: 'Black',
    sheetName: 'اسود',
    hex: '#161618',
    images: [
      {
        src: '/media/IMG_4653.webp',
        altAr: 'سوت Cropped Zip × وايد ليج Fold Over — Black',
        altEn: 'Black cropped zip hoodie and fold-over wide pants set',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Woman_wearing_grey_sweatpants_ca77f71d_2K_e658d118.webp',
        altAr: 'سوت Black — لوك ستوديو أمامي كامل',
        altEn: 'Black two-piece set editorial front look',
        kind: 'model',
      },
      {
        src: '/assets/aistudio/Woman_wearing_grey_tracksuit_9cca2a14_2K_1c098a11.webp',
        altAr: 'سوت Black — التفاصيل من الخلف وقصّة الكابيشو',
        altEn: 'Black two-piece set full back view',
        kind: 'model',
      },
      {
        src: '/media/IMG_4661.webp',
        altAr: 'السوت كامل Flat-Lay — Black',
        altEn: 'Black full two-piece set flat-lay',
        kind: 'flatlay-set',
      },
      {
        src: '/media/IMG_4595.webp',
        altAr: 'تفاصيل الـ Cropped Zip Hoodie — Black',
        altEn: 'Black cropped zip hoodie close-up',
        kind: 'flatlay-hoodie',
      },
    ],
  },
];

export const SIZE_OPTIONS: SizeOption[] = [
  {
    id: 'S',
    weightRangeAr: '45 - 65 كجم',
    weightRangeEn: '45 - 65 KG',
    hoodieLengthCm: 48,
    hoodieWidthCm: 54,
    sleeveLengthCm: 58,
    pantsLengthCm: 103,
    waistFoldOverCm: 66,
    thighWidthCm: 32,
  },
  {
    id: 'M',
    weightRangeAr: '65 - 75 كجم',
    weightRangeEn: '65 - 75 KG',
    hoodieLengthCm: 50,
    hoodieWidthCm: 57,
    sleeveLengthCm: 60,
    pantsLengthCm: 105,
    waistFoldOverCm: 72,
    thighWidthCm: 34,
  },
  {
    id: 'L',
    weightRangeAr: '75 - 85 كجم',
    weightRangeEn: '75 - 85 KG',
    hoodieLengthCm: 52,
    hoodieWidthCm: 60,
    sleeveLengthCm: 62,
    pantsLengthCm: 107,
    waistFoldOverCm: 78,
    thighWidthCm: 36,
  },
];

const FLAT_SHIP = PRODUCT_META.flatShippingFee;

export const GOVERNORATES: GovernorateOption[] = [
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', shippingFee: FLAT_SHIP },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', shippingFee: FLAT_SHIP },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', shippingFee: FLAT_SHIP },
  { id: 'qalyubia', nameAr: 'القليوبية', nameEn: 'Qalyubia', shippingFee: FLAT_SHIP },
  { id: 'sharqia', nameAr: 'الشرقية', nameEn: 'Sharqia', shippingFee: FLAT_SHIP },
  { id: 'dakahlia', nameAr: 'الدقهلية', nameEn: 'Dakahlia', shippingFee: FLAT_SHIP },
  { id: 'gharbia', nameAr: 'الغربية', nameEn: 'Gharbia', shippingFee: FLAT_SHIP },
  { id: 'monufia', nameAr: 'المنوفية', nameEn: 'Monufia', shippingFee: FLAT_SHIP },
  { id: 'beheira', nameAr: 'البحيرة', nameEn: 'Beheira', shippingFee: FLAT_SHIP },
  { id: 'kafr-el-sheikh', nameAr: 'كفر الشيخ', nameEn: 'Kafr El Sheikh', shippingFee: FLAT_SHIP },
  { id: 'damietta', nameAr: 'دمياط', nameEn: 'Damietta', shippingFee: FLAT_SHIP },
  { id: 'port-said', nameAr: 'بورسعيد', nameEn: 'Port Said', shippingFee: FLAT_SHIP },
  { id: 'ismailia', nameAr: 'الإسماعيلية', nameEn: 'Ismailia', shippingFee: FLAT_SHIP },
  { id: 'suez', nameAr: 'السويس', nameEn: 'Suez', shippingFee: FLAT_SHIP },
  { id: 'fayoum', nameAr: 'الفيوم', nameEn: 'Fayoum', shippingFee: FLAT_SHIP },
  { id: 'beni-suef', nameAr: 'بني سويف', nameEn: 'Beni Suef', shippingFee: FLAT_SHIP },
  { id: 'minya', nameAr: 'المنيا', nameEn: 'Minya', shippingFee: FLAT_SHIP },
  { id: 'asyut', nameAr: 'أسيوط', nameEn: 'Asyut', shippingFee: FLAT_SHIP },
  { id: 'sohag', nameAr: 'سوهاج', nameEn: 'Sohag', shippingFee: FLAT_SHIP },
  { id: 'qena', nameAr: 'قنا', nameEn: 'Qena', shippingFee: FLAT_SHIP },
  { id: 'luxor', nameAr: 'الأقصر', nameEn: 'Luxor', shippingFee: FLAT_SHIP },
  { id: 'aswan', nameAr: 'أسوان', nameEn: 'Aswan', shippingFee: FLAT_SHIP },
  { id: 'red-sea', nameAr: 'البحر الأحمر', nameEn: 'Red Sea', shippingFee: FLAT_SHIP },
  { id: 'matrouh', nameAr: 'مطروح', nameEn: 'Matrouh', shippingFee: FLAT_SHIP },
  { id: 'south-sinai', nameAr: 'جنوب سيناء', nameEn: 'South Sinai', shippingFee: FLAT_SHIP },
];

export function detectDeviceLanguage(preferredLanguages?: readonly string[] | string): Language {
  const list = Array.isArray(preferredLanguages)
    ? preferredLanguages
    : preferredLanguages
    ? [preferredLanguages]
    : [];
  const first = (list.find((entry) => typeof entry === 'string' && entry.trim().length > 0) ?? '')
    .trim()
    .toLowerCase();
  if (!first) return 'ar';
  return first.startsWith('ar') ? 'ar' : 'en';
}

export function cloneStockMatrix(matrix: StockMatrix = INITIAL_STOCK_MATRIX): StockMatrix {
  return {
    black: { ...matrix.black },
    burgundy: { ...matrix.burgundy },
    grey: { ...matrix.grey },
  };
}

export function getVariantStock(stock: StockMatrix, colorId: ColorId, size: SizeId): number {
  return stock[colorId]?.[size] ?? 0;
}

export function getColorTotalStock(stock: StockMatrix, colorId: ColorId): number {
  const row = stock[colorId];
  return (row?.S ?? 0) + (row?.M ?? 0) + (row?.L ?? 0);
}

export function getTotalWarehouseStock(stock: StockMatrix): number {
  return (
    getColorTotalStock(stock, 'black') +
    getColorTotalStock(stock, 'burgundy') +
    getColorTotalStock(stock, 'grey')
  );
}

export function getColorOption(colorId: ColorId): ProductColorOption {
  return PRODUCT_COLORS.find((c) => c.id === colorId) ?? PRODUCT_COLORS[0];
}

export function getSizeOption(size: SizeId): SizeOption {
  return SIZE_OPTIONS.find((s) => s.id === size) ?? SIZE_OPTIONS[0];
}

export function getSku(colorId: ColorId, size: SizeId): string {
  const colorCode = colorId === 'burgundy' ? 'BRG' : colorId === 'grey' ? 'GRY' : 'BLK';
  return `${PRODUCT_META.skuPrefix}-${colorCode}-${size}`;
}

export function formatEGP(amount: number, lang: Language = 'ar'): string {
  const formatted = new Intl.NumberFormat('en-EG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === 'ar' ? `${formatted} ج.م` : `LE ${formatted}.00`;
}

export function normalizePromoCode(raw?: string): string {
  return (raw ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

export function computePromoBenefit(
  promo: AppliedPromo | null | undefined,
  subtotal: number
): { active: boolean; discountAmount: number; freeShipping: boolean } {
  if (!promo || subtotal <= 0) {
    return { active: false, discountAmount: 0, freeShipping: false };
  }
  const minRequired = typeof promo.minSubtotal === 'number' && promo.minSubtotal > 0 ? promo.minSubtotal : 0;
  if (subtotal < minRequired) {
    return { active: false, discountAmount: 0, freeShipping: false };
  }

  // If the Google Apps Script GET validatePromo returned an authoritative discountAmount
  // for this exact subtotal, honor it directly to the exact pound.
  if (
    typeof promo.serverDiscountAmount === 'number' &&
    Number.isFinite(promo.serverDiscountAmount) &&
    promo.serverDiscountAmount >= 0 &&
    (promo.lockedSubtotal === undefined || promo.lockedSubtotal === subtotal)
  ) {
    if (promo.type === 'free_shipping') {
      return {
        active: true,
        discountAmount: Math.min(Math.round(promo.serverDiscountAmount), subtotal),
        freeShipping: true,
      };
    }
    const exactDiscount = Math.min(Math.round(promo.serverDiscountAmount), subtotal);
    return {
      active: exactDiscount > 0,
      discountAmount: exactDiscount,
      freeShipping: false,
    };
  }

  if (promo.type === 'percent') {
    const pct = Math.max(0, Math.min(100, Number(promo.value) || 0));
    return {
      active: pct > 0,
      discountAmount: Math.round(subtotal * (pct / 100)),
      freeShipping: false,
    };
  }

  if (promo.type === 'fixed') {
    const fixed = Math.max(0, Number(promo.value) || 0);
    return {
      active: fixed > 0,
      discountAmount: Math.min(Math.round(fixed), subtotal),
      freeShipping: false,
    };
  }

  if (promo.type === 'free_shipping') {
    return {
      active: true,
      discountAmount: 0,
      freeShipping: true,
    };
  }

  return { active: false, discountAmount: 0, freeShipping: false };
}

export function resolveLocalPromo(rawCode: string, subtotal: number): PromoValidationResult {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      messageAr: 'اكتبي الـ Promo Code الأول',
      messageEn: 'Enter a promo code first',
    };
  }

  const def = LOCAL_FALLBACK_PROMOS[code];
  if (!def) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      messageAr: 'الكود ده مش شغال أو انتهت صلاحيته',
      messageEn: 'Code is invalid or expired',
    };
  }

  const promo: AppliedPromo = { ...def, source: 'local' };
  const minRequired = promo.minSubtotal ?? 0;
  if (subtotal > 0 && minRequired > subtotal) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      messageAr: `الكود شغال للطلبات من ${formatEGP(minRequired, 'ar')} وفوق`,
      messageEn: `Valid on orders of ${formatEGP(minRequired, 'en')} or more`,
    };
  }

  const benefit = computePromoBenefit(promo, subtotal);
  return {
    valid: true,
    promo,
    discountAmount: benefit.discountAmount,
    freeShipping: benefit.freeShipping,
    messageAr:
      benefit.freeShipping
        ? `فعّلنا ${code} — شحن مجاني!`
        : `فعّلنا ${code} — وفّرتي ${formatEGP(benefit.discountAmount, 'ar')}`,
    messageEn:
      benefit.freeShipping
        ? `${code} applied — free delivery!`
        : `${code} applied — you saved ${formatEGP(benefit.discountAmount, 'en')}`,
  };
}

export function addOrUpdateCartItem(
  cart: CartItem[],
  colorId: ColorId,
  size: SizeId,
  deltaQty: number,
  stock: StockMatrix
): CartItem[] {
  const maxStock = getVariantStock(stock, colorId, size);
  if (maxStock <= 0 && deltaQty > 0) return cart;

  const existingIdx = cart.findIndex((item) => item.colorId === colorId && item.size === size);
  if (existingIdx === -1) {
    if (deltaQty <= 0) return cart;
    const clampedQty = Math.min(deltaQty, maxStock);
    return [...cart, { colorId, size, quantity: clampedQty }];
  }

  const nextQty = cart[existingIdx].quantity + deltaQty;
  if (nextQty <= 0) {
    return cart.filter((_, idx) => idx !== existingIdx);
  }

  const clampedQty = Math.min(nextQty, maxStock);
  return cart.map((item, idx) => (idx === existingIdx ? { ...item, quantity: clampedQty } : item));
}

export function setCartItemQuantity(
  cart: CartItem[],
  colorId: ColorId,
  size: SizeId,
  quantity: number,
  stock: StockMatrix
): CartItem[] {
  if (quantity <= 0) {
    return cart.filter((item) => !(item.colorId === colorId && item.size === size));
  }
  const maxStock = getVariantStock(stock, colorId, size);
  if (maxStock <= 0) {
    return cart.filter((item) => !(item.colorId === colorId && item.size === size));
  }
  const clamped = Math.min(quantity, maxStock);
  return cart.map((item) =>
    item.colorId === colorId && item.size === size ? { ...item, quantity: clamped } : item
  );
}

export function calculateOrderTotals(
  cart: CartItem[],
  _governorateId: string,
  promoInput?: string | AppliedPromo | null
): PriceBreakdown {
  const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = itemsCount * PRODUCT_META.unitPrice;

  let discountCode: string | null = null;
  let discountAmount = 0;
  let freeShipByPromo = false;

  if (subtotal > 0 && promoInput) {
    let resolvedPromo: AppliedPromo | null = null;
    if (typeof promoInput === 'string') {
      const localCheck = resolveLocalPromo(promoInput, subtotal);
      resolvedPromo = localCheck.valid ? localCheck.promo ?? null : null;
    } else {
      resolvedPromo = promoInput;
    }

    if (resolvedPromo) {
      const benefit = computePromoBenefit(resolvedPromo, subtotal);
      if (benefit.active) {
        discountCode = resolvedPromo.code;
        discountAmount = benefit.discountAmount;
        freeShipByPromo = benefit.freeShipping;
      }
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const freeShippingApplied = itemsCount > 0 && freeShipByPromo;
  const shippingFee = itemsCount === 0 || freeShippingApplied ? 0 : PRODUCT_META.flatShippingFee;
  const total = afterDiscount + shippingFee;

  return {
    itemsCount,
    subtotal,
    discountCode,
    discountAmount,
    shippingFee,
    total,
    freeShippingApplied,
  };
}

export function normalizeEgyptianPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const converted = raw.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  return converted.replace(/[\s\-()+]/g, '').replace(/^20/, '0').replace(/^0020/, '0');
}

export function isValidEgyptianMobile(raw: string): boolean {
  const normalized = normalizeEgyptianPhone(raw);
  return /^01[0125][0-9]{8}$/.test(normalized);
}

export function validateCheckoutForm(
  input: CheckoutFormInput,
  lang: Language = 'ar'
): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = input.customerName.trim();
  if (name.length < 3) {
    errors.customerName = lang === 'ar' ? 'اكتبي اسمك كامل' : 'Add your full name';
  }

  if (!isValidEgyptianMobile(input.phone)) {
    errors.phone =
      lang === 'ar' ? 'رقم موبايل مصري 11 رقم (010xxxxxxxx)' : 'Valid 11-digit phone (010xxxxxxxx)';
  }

  if (input.altPhone && input.altPhone.trim().length > 0 && !isValidEgyptianMobile(input.altPhone)) {
    errors.altPhone =
      lang === 'ar' ? 'الرقم ده مش مظبوط — سيبيه فاضي أو كمّليه' : 'Invalid backup number';
  }

  if (!GOVERNORATES.some((g) => g.id === input.governorateId)) {
    errors.governorateId = lang === 'ar' ? 'اختاري المحافظة' : 'Pick your governorate';
  }

  if (input.city.trim().length < 2) {
    errors.city = lang === 'ar' ? 'اكتبي منطقتك' : 'Add your area';
  }

  if (input.address.trim().length < 8) {
    errors.address =
      lang === 'ar' ? 'العنوان بالتفصيل عشان المندوب يوصلك بسهولة' : 'Add street, building & landmark';
  }

  return errors;
}

export function deductStockForItems(
  stock: StockMatrix,
  items: CartItem[]
): { ok: true; nextStock: StockMatrix } | { ok: false; reason: string } {
  const next = cloneStockMatrix(stock);
  for (const item of items) {
    if (item.quantity <= 0) {
      return { ok: false, reason: `Invalid quantity for ${item.colorId} ${item.size}` };
    }
    const available = getVariantStock(next, item.colorId, item.size);
    if (available < item.quantity) {
      return {
        ok: false,
        reason: `Insufficient stock for ${item.colorId} / ${item.size} (requested ${item.quantity}, available ${available})`,
      };
    }
    next[item.colorId][item.size] = available - item.quantity;
  }
  return { ok: true, nextStock: next };
}

export function resolveColorIdFromSheet(rawColor: unknown): ColorId | null {
  const s = String(rawColor ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!s) return null;
  if (
    s === 'burgundy' ||
    s === 'برجندي' ||
    s === 'برجاندي' ||
    s === 'نبيتي' ||
    s === 'brg'
  ) {
    return 'burgundy';
  }
  if (
    s === 'grey' ||
    s === 'gray' ||
    s === 'heather grey' ||
    s === 'heather gray' ||
    s === 'رمادي شانيه' ||
    s === 'هيذر جراي' ||
    s === 'رمادي' ||
    s === 'gry'
  ) {
    return 'grey';
  }
  if (s === 'black' || s === 'اسود' || s === 'أسود' || s === 'بلاك' || s === 'blk') {
    return 'black';
  }
  return null;
}

function normalizeSizeId(rawSize: unknown): SizeId | null {
  const s = String(rawSize ?? '').trim().toUpperCase();
  if (s === 'S' || s === 'M' || s === 'L') return s;
  return null;
}

function parseNonNegInt(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.floor(n));
}

/**
 * Parses Google Apps Script inventory payloads cleanly regardless of whether the Sheet
 * returns a { stock: { burgundy: { S, M, L }, ... } } matrix OR an array of rows
 * [{ color, size, qty/stock }, ...]. Returns null if payload contains no valid entries.
 */
export function parseSheetInventoryPayload(payload: unknown): StockMatrix | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  const candidate = obj.stock ?? obj.inventory ?? obj.rows ?? obj;

  const base = cloneStockMatrix(INITIAL_STOCK_MATRIX);
  let matchedAny = false;

  if (Array.isArray(candidate)) {
    const draft: StockMatrix = {
      black: { S: 0, M: 0, L: 0 },
      burgundy: { S: 0, M: 0, L: 0 },
      grey: { S: 0, M: 0, L: 0 },
    };
    for (const row of candidate) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const colorId = resolveColorIdFromSheet(r.colorId ?? r.color ?? r.colorName ?? r.sheetName);
      if (!colorId) continue;

      const sizeId = normalizeSizeId(r.size ?? r.Size);
      const qtyVal = r.qty ?? r.quantity ?? r.stock ?? r.available ?? r.remaining;
      if (sizeId && qtyVal !== undefined) {
        const parsed = parseNonNegInt(qtyVal);
        if (parsed !== null) {
          draft[colorId][sizeId] = parsed;
          matchedAny = true;
        }
        continue;
      }

      // Row formatted per color with S/M/L columns
      for (const sz of ['S', 'M', 'L'] as SizeId[]) {
        const colVal = r[sz] ?? r[sz.toLowerCase()];
        const parsed = parseNonNegInt(colVal);
        if (parsed !== null) {
          draft[colorId][sz] = parsed;
          matchedAny = true;
        }
      }
    }
    return matchedAny ? draft : null;
  }

  if (candidate && typeof candidate === 'object') {
    const record = candidate as Record<string, unknown>;
    for (const [rawKey, rawRow] of Object.entries(record)) {
      const colorId = resolveColorIdFromSheet(rawKey);
      if (!colorId || !rawRow || typeof rawRow !== 'object') continue;
      const rowObj = rawRow as Record<string, unknown>;
      for (const sz of ['S', 'M', 'L'] as SizeId[]) {
        const parsed = parseNonNegInt(rowObj[sz] ?? rowObj[sz.toLowerCase()]);
        if (parsed !== null) {
          base[colorId][sz] = parsed;
          matchedAny = true;
        }
      }
    }
  }

  return matchedAny ? base : null;
}

export interface CartReconciliationResult {
  nextCart: CartItem[];
  adjustedItems: CartItem[];
  removedItems: CartItem[];
  changed: boolean;
}

/**
 * Automatically reconciles a customer's live bag whenever shared warehouse stock drops
 * (e.g. another customer completed an order or Sheet inventory updated).
 */
export function reconcileCartWithStock(
  cart: CartItem[],
  stock: StockMatrix
): CartReconciliationResult {
  const nextCart: CartItem[] = [];
  const adjustedItems: CartItem[] = [];
  const removedItems: CartItem[] = [];
  let changed = false;

  for (const item of cart) {
    const available = getVariantStock(stock, item.colorId, item.size);
    if (available <= 0) {
      removedItems.push(item);
      changed = true;
      continue;
    }
    if (item.quantity > available) {
      const clamped: CartItem = { ...item, quantity: available };
      nextCart.push(clamped);
      adjustedItems.push(clamped);
      changed = true;
    } else {
      nextCart.push(item);
    }
  }

  return { nextCart, adjustedItems, removedItems, changed };
}

