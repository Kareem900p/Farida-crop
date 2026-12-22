import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  GOVERNORATES,
  INITIAL_STOCK_MATRIX,
  PRODUCT_META,
  calculateOrderTotals,
  cloneStockMatrix,
  computePromoBenefit,
  deductStockForItems,
  getColorOption,
  getSku,
  normalizeEgyptianPhone,
  normalizePromoCode,
  parseSheetInventoryPayload,
  resolveLocalPromo,
  validateCheckoutForm,
  type AppliedPromo,
  type CartItem,
  type Language,
  type PromoType,
  type PromoValidationResult,
  type StockMatrix,
} from '../lib/storeLogic.ts';

// Use writable /tmp on serverless platforms (Vercel) and ./data locally
const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'farida-store-data')
  : path.resolve(process.cwd(), 'data');
const STOCK_FILE = path.join(DATA_DIR, 'stock.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const NEWSLETTER_FILE = path.join(DATA_DIR, 'newsletter.json');

export interface StoredOrder {
  orderId: string;
  createdAt: string;
  status: string;
  seller: string;
  warehouseCode: string;
  productName: string;
  customerName: string;
  phone: string;
  altPhone: string;
  governorateId: string;
  governorateNameAr: string;
  governorateNameEn: string;
  city: string;
  address: string;
  notes: string;
  items: {
    sku: string;
    colorId: string;
    colorNameAr: string;
    colorSheetName: string;
    size: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  itemsSummaryAr: string;
  totalPieces: number;
  subtotal: number;
  discountCode: string | null;
  discountType: PromoType | null;
  discountAmount: number;
  promoSource: 'sheet' | 'local' | null;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  language: Language;
  sheetSynced: boolean;
  sheetSyncStatus: string;
}

let memoryStock: StockMatrix = cloneStockMatrix(INITIAL_STOCK_MATRIX);
const memoryOrders: StoredOrder[] = [];
const memoryNewsletter: string[] = [];

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Ignore read-only filesystem errors cleanly; memory fallback handles state
  }
}

function readStock(): StockMatrix {
  ensureDataDir();
  try {
    if (!fs.existsSync(STOCK_FILE)) {
      const initial = cloneStockMatrix(memoryStock);
      fs.writeFileSync(STOCK_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STOCK_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StockMatrix;
    memoryStock = parsed;
    return parsed;
  } catch {
    return cloneStockMatrix(memoryStock);
  }
}

function writeStock(stock: StockMatrix): void {
  memoryStock = cloneStockMatrix(stock);
  ensureDataDir();
  try {
    fs.writeFileSync(STOCK_FILE, JSON.stringify(stock, null, 2), 'utf8');
  } catch {
    // Non-fatal on ephemeral serverless hosts
  }
}

function readOrders(): StoredOrder[] {
  ensureDataDir();
  try {
    if (!fs.existsSync(ORDERS_FILE)) {
      return memoryOrders;
    }
    return JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8')) as StoredOrder[];
  } catch {
    return memoryOrders;
  }
}

function appendOrder(order: StoredOrder): void {
  memoryOrders.unshift(order);
  ensureDataDir();
  try {
    const orders = readOrders();
    const list = orders === memoryOrders ? [...memoryOrders] : [order, ...orders];
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch {
    // Non-fatal on ephemeral serverless hosts
  }
}

function getWebhookUrl(): string {
  const raw = (process.env.GOOGLE_APPS_SCRIPT_URL ?? '').trim().replace(/^["']|["']$/g, '');
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (isProd && parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    // Block loopback/link-local metadata targets in production
    if (
      isProd &&
      (host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host === '169.254.169.254' ||
        host.endsWith('.local'))
    ) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

async function readJsonSafely(
  response: Response
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; reason: string }> {
  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  let text = '';
  try {
    text = await response.text();
  } catch {
    return { ok: false, reason: 'unreadable-response' };
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty-response' };
  }
  if (contentType.includes('text/html') || trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    return { ok: false, reason: 'html-response-check-deployment-access' };
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, reason: 'invalid-json-shape' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }
}

function stocksEqual(a: StockMatrix, b: StockMatrix): boolean {
  return (
    a.burgundy.S === b.burgundy.S &&
    a.burgundy.M === b.burgundy.M &&
    a.burgundy.L === b.burgundy.L &&
    a.grey.S === b.grey.S &&
    a.grey.M === b.grey.M &&
    a.grey.L === b.grey.L &&
    a.black.S === b.black.S &&
    a.black.M === b.black.M &&
    a.black.L === b.black.L
  );
}

// ============================================================================
// Multi-Customer Concurrency Control, Idempotency & Live SSE Broadcaster
// ============================================================================
let orderLockQueue: Promise<void> = Promise.resolve();

async function withOrderLock<T>(task: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const nextGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previousGate = orderLockQueue;
  orderLockQueue = previousGate.then(() => nextGate);
  await previousGate;
  try {
    return await task();
  } finally {
    release();
  }
}

const idempotentOrderCache = new Map<
  string,
  { timestamp: number; order: StoredOrder; stock: StockMatrix }
>();
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;

function getCachedIdempotentOrder(key: string) {
  if (!key) return null;
  const entry = idempotentOrderCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > IDEMPOTENCY_TTL_MS) {
    idempotentOrderCache.delete(key);
    return null;
  }
  return entry;
}

function saveIdempotentOrder(key: string, order: StoredOrder, stock: StockMatrix) {
  if (!key) return;
  idempotentOrderCache.set(key, { timestamp: Date.now(), order, stock });
  if (idempotentOrderCache.size > 250) {
    const cutoff = Date.now() - IDEMPOTENCY_TTL_MS;
    for (const [k, v] of idempotentOrderCache.entries()) {
      if (v.timestamp < cutoff) idempotentOrderCache.delete(k);
    }
  }
}

let inventoryVersion = 1;
const sseClients = new Set<express.Response>();

function broadcastInventoryUpdate(stock: StockMatrix, reason: 'order' | 'sheet_sync'): void {
  const payload = JSON.stringify({
    version: inventoryVersion,
    stock,
    reason,
    updatedAt: new Date().toISOString(),
  });
  for (const client of sseClients) {
    try {
      client.write(`event: inventory\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

const SHEET_SYNC_TTL_MS = 10_000;
let lastSheetSyncAt = 0;
let lastSheetSyncSuccess = false;
let inFlightSheetSync: Promise<{
  stock: StockMatrix;
  syncedFromSheet: boolean;
}> | null = null;

export async function syncInventoryFromSheet(force = false): Promise<{
  stock: StockMatrix;
  syncedFromSheet: boolean;
}> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return { stock: readStock(), syncedFromSheet: false };
  }

  const now = Date.now();
  if (!force && lastSheetSyncSuccess && now - lastSheetSyncAt < SHEET_SYNC_TTL_MS) {
    return { stock: readStock(), syncedFromSheet: true };
  }

  if (inFlightSheetSync) {
    return inFlightSheetSync;
  }

  inFlightSheetSync = (async () => {
    try {
      const targetUrl = new URL(webhookUrl);
      targetUrl.searchParams.set('action', 'getInventory');
      targetUrl.searchParams.set('warehouseCode', PRODUCT_META.warehouseCode);

      const response = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        return { stock: readStock(), syncedFromSheet: false };
      }

      const parsedResp = await readJsonSafely(response);
      if (!parsedResp.ok) {
        return { stock: readStock(), syncedFromSheet: false };
      }

      const parsed = parseSheetInventoryPayload(parsedResp.data);
      if (!parsed) {
        return { stock: readStock(), syncedFromSheet: false };
      }

      const previous = readStock();
      lastSheetSyncAt = Date.now();
      lastSheetSyncSuccess = true;

      if (!stocksEqual(previous, parsed)) {
        writeStock(parsed);
        inventoryVersion += 1;
        broadcastInventoryUpdate(parsed, 'sheet_sync');
      }

      return { stock: parsed, syncedFromSheet: true };
    } catch {
      return { stock: readStock(), syncedFromSheet: false };
    } finally {
      inFlightSheetSync = null;
    }
  })();

  return inFlightSheetSync;
}

function parsePromoType(raw: unknown): PromoType | null {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'percent' || s === 'percentage' || s === '%') return 'percent';
  if (s === 'fixed' || s === 'amount' || s === 'egp') return 'fixed';
  if (s === 'free_shipping' || s === 'freeship' || s === 'shipping') return 'free_shipping';
  return null;
}

async function validatePromoAuthoritatively(
  rawCode: string,
  subtotal: number,
  _itemsCount: number,
  rawPhone = ''
): Promise<PromoValidationResult> {
  const code = normalizePromoCode(rawCode);
  const phone = normalizeEgyptianPhone(rawPhone);
  if (!code) {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      messageAr: 'اكتبي الـ Promo Code الأول',
      messageEn: 'Enter a promo code first',
    };
  }

  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return resolveLocalPromo(code, subtotal);
  }

  try {
    const targetUrl = new URL(webhookUrl);
    targetUrl.searchParams.set('action', 'validatePromo');
    targetUrl.searchParams.set('code', code);
    targetUrl.searchParams.set('subtotal', String(Math.max(0, Math.round(subtotal))));
    targetUrl.searchParams.set('phone', phone);

    const response = await fetch(targetUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr: 'تعذر التحقق من الكود مع السيرفر حالياً، جربي تاني',
        messageEn: 'Could not verify promo code with the sheet right now',
      };
    }

    const parsedResp = await readJsonSafely(response);
    if (!parsedResp.ok) {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr: 'استجابة الشيت غير صحيحة — اتأكدي من نشر آخر نسخة من السكريبت',
        messageEn: 'Invalid response from Google Apps Script deployment',
      };
    }

    const data = parsedResp.data as {
      ok?: boolean;
      valid?: boolean;
      code?: string;
      type?: string;
      discountType?: string;
      value?: number | string;
      discountValue?: number | string;
      discountAmount?: number | string;
      freeShipping?: boolean;
      minSubtotal?: number | string;
      labelAr?: string;
      labelEn?: string;
      message?: string;
      messageAr?: string;
      messageEn?: string;
      error?: string;
    };

    if (!data || typeof data.valid !== 'boolean') {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr:
          'رابط Google Apps Script المنشور حالياً لا يحتوي على تحديث أكواد الخصم (validatePromo) — انشري نسخة جديدة (New version) وتأكدي من تحديث GOOGLE_APPS_SCRIPT_URL',
        messageEn:
          'The deployed Google Apps Script URL is outdated and missing validatePromo — publish a New version and verify GOOGLE_APPS_SCRIPT_URL',
      };
    }

    // Explicitly respect Sheet rejection (valid: false) and surface its exact message
    if (!data.valid) {
      const rejectAr =
        (typeof data.message === 'string' && data.message.trim()) ||
        (typeof data.messageAr === 'string' && data.messageAr.trim()) ||
        (typeof data.error === 'string' && data.error.trim()) ||
        'الكود ده مش شغال أو انتهت صلاحيته';
      const rejectEn =
        (typeof data.messageEn === 'string' && data.messageEn.trim()) ||
        (typeof data.message === 'string' && data.message.trim()) ||
        (typeof data.error === 'string' && data.error.trim()) ||
        'Code is invalid or expired';
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr: rejectAr,
        messageEn: rejectEn,
      };
    }

    const explicitFreeShip = Boolean(data.freeShipping);
    const parsedType = parsePromoType(data.type ?? data.discountType);
    const rawDiscount = Number(data.discountAmount);
    const hasExplicitDiscount =
      data.discountAmount !== undefined &&
      data.discountAmount !== null &&
      data.discountAmount !== '' &&
      Number.isFinite(rawDiscount) &&
      rawDiscount >= 0;
    const rawValue = Number(data.value ?? data.discountValue ?? 0);
    const minSubtotal = Number(data.minSubtotal ?? 0);

    const promoType: PromoType | null = explicitFreeShip
      ? 'free_shipping'
      : parsedType ?? (hasExplicitDiscount ? 'fixed' : null);

    const effectiveValue =
      promoType === 'free_shipping'
        ? PRODUCT_META.flatShippingFee
        : Number.isFinite(rawValue) && rawValue > 0
        ? rawValue
        : hasExplicitDiscount
        ? Math.round(rawDiscount)
        : 0;

    if (!promoType) {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr: 'إعداد الكود في الشيت غير مكتمل',
        messageEn: 'Promo code setup is incomplete',
      };
    }

    const serverDiscountAmount = hasExplicitDiscount ? Math.round(rawDiscount) : undefined;
    const serverMessage =
      (typeof data.message === 'string' && data.message.trim()) || undefined;

    const promo: AppliedPromo = {
      code: normalizePromoCode(data.code || code),
      type: promoType,
      value: effectiveValue,
      minSubtotal: Number.isFinite(minSubtotal) && minSubtotal > 0 ? minSubtotal : 0,
      serverDiscountAmount,
      lockedSubtotal: serverDiscountAmount !== undefined ? subtotal : undefined,
      message: serverMessage,
      labelAr: typeof data.labelAr === 'string' ? data.labelAr : undefined,
      labelEn: typeof data.labelEn === 'string' ? data.labelEn : undefined,
      source: 'sheet',
    };

    if (promo.minSubtotal && subtotal > 0 && subtotal < promo.minSubtotal) {
      return {
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        messageAr:
          serverMessage || `الكود شغال للطلبات من ${Math.round(promo.minSubtotal)} ج.م وفوق`,
        messageEn:
          (typeof data.messageEn === 'string' && data.messageEn.trim()) ||
          `Valid on orders of LE ${Math.round(promo.minSubtotal)} or more`,
      };
    }

    const benefit = computePromoBenefit(promo, subtotal);
    const resolvedDiscount =
      serverDiscountAmount !== undefined ? serverDiscountAmount : benefit.discountAmount;
    const resolvedFreeShip = explicitFreeShip || benefit.freeShipping;
    const isValidResult = resolvedFreeShip || resolvedDiscount > 0 || benefit.active;

    const messageAr =
      serverMessage ||
      (typeof data.messageAr === 'string' && data.messageAr.trim()) ||
      (resolvedFreeShip
        ? `فعّلنا ${promo.code} — شحن مجاني!`
        : `فعّلنا ${promo.code} — وفّرتي ${resolvedDiscount} ج.م`);
    const messageEn =
      (typeof data.messageEn === 'string' && data.messageEn.trim()) ||
      serverMessage ||
      (resolvedFreeShip
        ? `${promo.code} applied — free delivery!`
        : `${promo.code} applied — saved LE ${resolvedDiscount}`);

    if (!promo.message) promo.message = messageAr;

    return {
      valid: isValidResult,
      promo: isValidResult ? promo : undefined,
      discountAmount: isValidResult ? resolvedDiscount : 0,
      freeShipping: isValidResult && resolvedFreeShip,
      messageAr,
      messageEn,
    };
  } catch {
    return {
      valid: false,
      discountAmount: 0,
      freeShipping: false,
      messageAr: 'تعذر الاتصال بالشيت دلوقتي، جربي تاني بعد ثواني',
      messageEn: 'Could not reach the sheet right now, please retry',
    };
  }
}

interface AppsScriptOrderResult {
  synced: boolean;
  status: string;
  outOfStock?: boolean;
  promoInvalid?: boolean;
  errorMessage?: string;
  sheetStock?: StockMatrix | null;
}

async function syncOrderToGoogleAppsScript(
  order: StoredOrder,
  idempotencyKey?: string
): Promise<AppsScriptOrderResult> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return { synced: false, status: 'local-only (GOOGLE_APPS_SCRIPT_URL not set)' };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'createOrder',
        idempotencyKey: idempotencyKey || order.orderId,
        promoCode: order.discountCode ?? '',
        ...order,
        discountCode: order.discountCode ?? '',
        discountAmount: order.discountAmount ?? 0,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      return { synced: false, status: `apps-script-http-${response.status}` };
    }

    const parsedResp = await readJsonSafely(response);
    if (!parsedResp.ok) {
      return { synced: false, status: parsedResp.reason };
    }

    const data = parsedResp.data;
    const sheetStock = parseSheetInventoryPayload(data);
    const errText =
      typeof data.message === 'string'
        ? data.message
        : typeof data.error === 'string'
        ? data.error
        : undefined;
    if (data.ok === false) {
      if (data.errorCode === 'OUT_OF_STOCK') {
        return {
          synced: false,
          status: 'sheet-out-of-stock',
          outOfStock: true,
          errorMessage: errText,
          sheetStock,
        };
      }
      if (data.errorCode === 'PROMO_INVALID') {
        return {
          synced: false,
          status: 'sheet-promo-invalid',
          promoInvalid: true,
          errorMessage: errText,
          sheetStock,
        };
      }
      return {
        synced: false,
        status: typeof data.errorCode === 'string' ? `sheet-${data.errorCode}` : 'sheet-rejected',
        errorMessage: errText,
        sheetStock,
      };
    }

    if (data.ignored === true) {
      return {
        synced: false,
        status: 'sheet-ignored',
        errorMessage: typeof data.reason === 'string' ? data.reason : undefined,
        sheetStock,
      };
    }

    return {
      synced: true,
      status: data.deduplicated ? 'synced-deduplicated' : 'synced',
      sheetStock,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown-error';
    return { synced: false, status: `sync-error: ${message}` };
  }
}

async function syncNewsletterToGoogleAppsScript(email: string): Promise<boolean> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) return false;
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'subscribeNewsletter',
        email,
        createdAt: new Date().toISOString(),
        seller: PRODUCT_META.seller,
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return false;
    const parsedResp = await readJsonSafely(res);
    if (!parsedResp.ok) return false;
    return parsedResp.data.ok !== false && parsedResp.data.ignored !== true;
  } catch {
    return false;
  }
}

export function createStoreApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      seller: PRODUCT_META.seller,
      warehouse: PRODUCT_META.warehouseCode,
      sheetsConnected: Boolean(getWebhookUrl()),
      inventoryVersion,
    });
  });

  app.get('/api/inventory', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const force = req.query.refresh === '1';
    const { stock, syncedFromSheet } = await syncInventoryFromSheet(force);
    res.json({
      productId: PRODUCT_META.id,
      seller: PRODUCT_META.seller,
      warehouseCode: PRODUCT_META.warehouseCode,
      unitPrice: PRODUCT_META.unitPrice,
      compareAtPrice: PRODUCT_META.compareAtPrice,
      flatShippingFee: PRODUCT_META.flatShippingFee,
      sheetsConnected: Boolean(getWebhookUrl()),
      syncedFromSheet,
      version: inventoryVersion,
      stock,
    });
  });

  app.get('/api/events', async (_req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const current = readStock();
    const initialPayload = JSON.stringify({
      version: inventoryVersion,
      stock: current,
      sheetsConnected: Boolean(getWebhookUrl()),
      reason: 'connected',
      updatedAt: new Date().toISOString(),
    });
    res.write(`event: inventory\ndata: ${initialPayload}\n\n`);

    sseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25_000);

    res.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  const handlePromoValidation = async (
    params: {
      code?: unknown;
      subtotal?: unknown;
      phone?: unknown;
      itemsCount?: unknown;
      language?: unknown;
    },
    res: express.Response
  ) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const code = normalizePromoCode(String(params.code ?? ''));
      const subtotal = Math.max(0, Number(params.subtotal ?? 0));
      const phone = String(params.phone ?? '').trim();
      const itemsCount = Math.max(0, Math.floor(Number(params.itemsCount ?? 0)));
      const lang: Language = params.language === 'en' ? 'en' : 'ar';

      if (!code || code.length > 40) {
        res.status(400).json({
          valid: false,
          discountAmount: 0,
          freeShipping: false,
          message: lang === 'ar' ? 'اكتبي الـ Promo Code الأول' : 'Enter a valid promo code',
        });
        return;
      }

      const result = await validatePromoAuthoritatively(code, subtotal, itemsCount, phone);
      res.status(200).json({
        valid: result.valid,
        promo: result.promo ?? null,
        discountAmount: result.discountAmount,
        freeShipping: result.freeShipping,
        message: lang === 'ar' ? result.messageAr : result.messageEn,
        messageAr: result.messageAr,
        messageEn: result.messageEn,
        source: result.promo?.source ?? (getWebhookUrl() ? 'sheet' : 'local'),
      });
    } catch {
      res.status(500).json({
        valid: false,
        discountAmount: 0,
        freeShipping: false,
        message: 'تعذر التحقق من الكود دلوقتي، جربي تاني',
      });
    }
  };

  app.get('/api/promo/validate', async (req, res) => {
    await handlePromoValidation(
      {
        code: req.query.code,
        subtotal: req.query.subtotal,
        phone: req.query.phone,
        itemsCount: req.query.itemsCount,
        language: req.query.language,
      },
      res
    );
  });

  app.post('/api/promo/validate', async (req, res) => {
    await handlePromoValidation(req.body ?? {}, res);
  });

  app.get('/api/orders/:orderId', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orders = readOrders();
    const found = orders.find((o) => o.orderId === req.params.orderId);
    if (!found) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json({ order: found });
  });

  app.post('/api/orders', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const body = req.body as {
        idempotencyKey?: string;
        items?: CartItem[];
        customerName?: string;
        phone?: string;
        altPhone?: string;
        governorateId?: string;
        city?: string;
        address?: string;
        notes?: string;
        promoCode?: string;
        discountCode?: string;
        discountAmount?: number;
        language?: Language;
      };

      const lang: Language = body.language === 'en' ? 'en' : 'ar';
      const idempotencyKey = String(body.idempotencyKey ?? '').trim().slice(0, 80);
      const items = Array.isArray(body.items) ? body.items : [];

      if (items.length === 0) {
        res.status(400).json({
          error: lang === 'ar' ? 'الشنطة فاضية — اختاري لون الأول' : 'Your bag is empty',
        });
        return;
      }

      const formErrors = validateCheckoutForm(
        {
          customerName: body.customerName ?? '',
          phone: body.phone ?? '',
          altPhone: body.altPhone ?? '',
          governorateId: body.governorateId ?? '',
          city: body.city ?? '',
          address: body.address ?? '',
          notes: body.notes ?? '',
          promoCode: body.promoCode ?? '',
        },
        lang
      );

      if (Object.keys(formErrors).length > 0) {
        res.status(400).json({
          error:
            lang === 'ar'
              ? 'راجعي البيانات الحمرا وكمّليها صح'
              : 'Check the highlighted fields',
          fields: formErrors,
        });
        return;
      }

      const result = await withOrderLock(async () => {
        const cached = getCachedIdempotentOrder(idempotencyKey);
        if (cached) {
          return {
            status: 200 as const,
            body: {
              ok: true,
              deduplicated: true,
              order: cached.order,
              stock: cached.stock,
              version: inventoryVersion,
            },
          };
        }

        if (getWebhookUrl()) {
          await syncInventoryFromSheet(true);
        }

        const currentStock = readStock();
        const deduction = deductStockForItems(currentStock, items);
        if (!deduction.ok) {
          return {
            status: 409 as const,
            body: {
              error:
                lang === 'ar'
                  ? 'الكمية دي اتباعت لسه حالا! حدثنا الكمية المتاحة قدامك.'
                  : 'Just sold out for that quantity — stock has been refreshed.',
              stock: currentStock,
              version: inventoryVersion,
            },
          };
        }

        const governorate =
          GOVERNORATES.find((g) => g.id === body.governorateId) ?? GOVERNORATES[0];

        const totalPieces = items.reduce((sum, i) => sum + i.quantity, 0);
        const rawSubtotal = totalPieces * PRODUCT_META.unitPrice;
        const requestedPromo = normalizePromoCode(body.discountCode || body.promoCode);
        const normalizedOrderPhone = normalizeEgyptianPhone(body.phone ?? '');
        let verifiedPromo: AppliedPromo | null = null;
        if (requestedPromo) {
          const check = await validatePromoAuthoritatively(
            requestedPromo,
            rawSubtotal,
            totalPieces,
            normalizedOrderPhone
          );
          if (check.valid && check.promo) {
            verifiedPromo = check.promo;
          }
        }

        const pricing = calculateOrderTotals(items, governorate.id, verifiedPromo);

        const detailedItems = items.map((item) => {
          const color = getColorOption(item.colorId);
          return {
            sku: getSku(item.colorId, item.size),
            colorId: item.colorId,
            colorNameAr: color.nameAr,
            colorSheetName: color.sheetName,
            size: item.size,
            quantity: item.quantity,
            unitPrice: PRODUCT_META.unitPrice,
            lineTotal: item.quantity * PRODUCT_META.unitPrice,
          };
        });

        const itemsSummaryAr = detailedItems
          .map((i) => `${i.colorSheetName} - مقاس ${i.size} × ${i.quantity}`)
          .join(' | ');

        const randomCode = Math.floor(10000 + Math.random() * 89999);
        const orderId = `FRD-${randomCode}`;

        const newOrder: StoredOrder = {
          orderId,
          createdAt: new Date().toISOString(),
          status: 'جديد - بانتظار التأكيد',
          seller: PRODUCT_META.seller,
          warehouseCode: PRODUCT_META.warehouseCode,
          productName: PRODUCT_META.productTitleEn,
          customerName: (body.customerName ?? '').trim(),
          phone: normalizeEgyptianPhone(body.phone ?? ''),
          altPhone: body.altPhone?.trim() ? normalizeEgyptianPhone(body.altPhone) : '',
          governorateId: governorate.id,
          governorateNameAr: governorate.nameAr,
          governorateNameEn: governorate.nameEn,
          city: (body.city ?? '').trim(),
          address: (body.address ?? '').trim(),
          notes: (body.notes ?? '').trim(),
          items: detailedItems,
          itemsSummaryAr,
          totalPieces: pricing.itemsCount,
          subtotal: pricing.subtotal,
          discountCode: pricing.discountCode,
          discountType: verifiedPromo?.type ?? null,
          discountAmount: pricing.discountAmount,
          promoSource: verifiedPromo?.source ?? null,
          shippingFee: pricing.shippingFee,
          total: pricing.total,
          paymentMethod: 'الدفع عند الاستلام (COD)',
          language: lang,
          sheetSynced: false,
          sheetSyncStatus: 'pending',
        };

        const syncResult = await syncOrderToGoogleAppsScript(newOrder, idempotencyKey);

        if (syncResult.outOfStock) {
          const authoritativeStock = syncResult.sheetStock ?? currentStock;
          writeStock(authoritativeStock);
          lastSheetSyncAt = Date.now();
          inventoryVersion += 1;
          broadcastInventoryUpdate(authoritativeStock, 'sheet_sync');
          return {
            status: 409 as const,
            body: {
              error:
                lang === 'ar'
                  ? 'عميل تاني سبق وطلب آخر قطعة — حدثنا المخزون قدامك.'
                  : 'Another customer just grabbed the last piece — stock refreshed.',
              stock: authoritativeStock,
              version: inventoryVersion,
            },
          };
        }

        if (syncResult.promoInvalid) {
          return {
            status: 400 as const,
            body: {
              error:
                syncResult.errorMessage ||
                (lang === 'ar'
                  ? 'كود الخصم ده مش متاح دلوقتي — جربي تشيليه وتأكدي الطلب.'
                  : 'This promo code is no longer valid — please remove it and try again.'),
            },
          };
        }

        newOrder.sheetSynced = syncResult.synced;
        newOrder.sheetSyncStatus = syncResult.status;

        const finalStock = syncResult.sheetStock ?? deduction.nextStock;
        writeStock(finalStock);
        lastSheetSyncAt = Date.now();
        appendOrder(newOrder);
        saveIdempotentOrder(idempotencyKey, newOrder, finalStock);

        inventoryVersion += 1;
        broadcastInventoryUpdate(finalStock, 'order');

        return {
          status: 201 as const,
          body: {
            ok: true,
            order: newOrder,
            stock: finalStock,
            version: inventoryVersion,
          },
        };
      });

      res.status(result.status).json(result.body);
    } catch (err) {
      console.error('Order creation failed:', err);
      res.status(500).json({ error: 'Failed to create order' });
    }
  });

  app.post('/api/newsletter', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }
    if (!memoryNewsletter.includes(email)) {
      memoryNewsletter.push(email);
    }
    ensureDataDir();
    try {
      let list: string[] = [];
      if (fs.existsSync(NEWSLETTER_FILE)) {
        list = JSON.parse(fs.readFileSync(NEWSLETTER_FILE, 'utf8')) as string[];
      }
      if (!list.includes(email)) {
        list.push(email);
        fs.writeFileSync(NEWSLETTER_FILE, JSON.stringify(list, null, 2), 'utf8');
      }
    } catch {
      // Non-fatal on ephemeral serverless hosts
    }
    const sheetSynced = await syncNewsletterToGoogleAppsScript(email);
    res.json({ ok: true, email, sheetSynced });
  });

  return app;
}
