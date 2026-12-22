import { useCallback, useEffect, useRef, useState } from 'react';
import { AnnouncementMarquee } from './components/AnnouncementMarquee';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal, type ConfirmedOrderReceipt } from './components/CheckoutModal';
import { ColorCollectionStrip } from './components/ColorCollectionStrip';
import { EditorialCraftSection } from './components/EditorialCraftSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ProductGallery } from './components/ProductGallery';
import { PurchasePanel } from './components/PurchasePanel';
import { SizeChartModal } from './components/SizeChartModal';
import { StickyQuickAddBar } from './components/StickyQuickAddBar';
import {
  INITIAL_STOCK_MATRIX,
  PRODUCT_META,
  addOrUpdateCartItem,
  cloneStockMatrix,
  detectDeviceLanguage,
  getColorOption,
  getVariantStock,
  reconcileCartWithStock,
  setCartItemQuantity,
  type AppliedPromo,
  type CartItem,
  type ColorId,
  type Language,
  type SizeId,
  type StockMatrix,
} from './lib/storeLogic';
import { triggerSmoothThemeSwitch } from './lib/themeTransition';

const CART_STORAGE_KEY = 'farida_suit_cart_v1';
const LANG_STORAGE_KEY = 'farida_suit_lang_v1';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
      const browserLangs =
        typeof navigator !== 'undefined'
          ? navigator.languages?.length
            ? navigator.languages
            : navigator.language
          : [];
      return detectDeviceLanguage(browserLangs);
    } catch {
      return 'ar';
    }
  });

  const [selectedColor, setSelectedColor] = useState<ColorId>('burgundy');
  const [selectedSize, setSelectedSize] = useState<SizeId>('M');
  const [quantity, setQuantity] = useState<number>(1);
  const [stock, setStock] = useState<StockMatrix>(() => cloneStockMatrix(INITIAL_STOCK_MATRIX));
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);

  const ctaAnchorRef = useRef<HTMLDivElement | null>(null);
  const lastFocusSyncRef = useRef<number>(0);
  const selectedColorRef = useRef<ColorId>(selectedColor);
  const selectedSizeRef = useRef<SizeId>(selectedSize);
  const langRef = useRef<Language>(lang);

  useEffect(() => {
    selectedColorRef.current = selectedColor;
    selectedSizeRef.current = selectedSize;
    langRef.current = lang;
  }, [selectedColor, selectedSize, lang]);

  // Apply fresh authoritative warehouse stock & reconcile cart if another customer bought pieces
  const applyLiveStock = useCallback((nextStock: StockMatrix) => {
    setStock(nextStock);
    const maxSelected = getVariantStock(
      nextStock,
      selectedColorRef.current,
      selectedSizeRef.current
    );
    setQuantity((q) => Math.max(1, Math.min(q, maxSelected || 1)));

    setCart((prevCart) => {
      const reconciled = reconcileCartWithStock(prevCart, nextStock);
      if (!reconciled.changed) return prevCart;

      setStockNotice(
        langRef.current === 'ar'
          ? 'اتحدّثت الكميات المتاحة في الشنطة أوتوماتيك على حسب آخر مخزون متاح دلوقتي.'
          : 'Bag quantities automatically adjusted to match live remaining stock.'
      );
      return reconciled.nextCart;
    });
  }, []);

  // Sync active theme on <html> element
  useEffect(() => {
    document.documentElement.dataset.theme = selectedColor;
  }, [selectedColor]);

  // Sync HTML dir/lang attributes & document title for RTL/LTR transitions
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? `${PRODUCT_META.seller} — ${PRODUCT_META.productTitleAr}`
        : `${PRODUCT_META.sellerEn} — ${PRODUCT_META.productTitleEn}`;
  }, [lang]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  };

  // Persist cart in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Pull live Sheet inventory on load & keep tabs synchronized via SSE + focus check
  const refreshLiveInventory = useCallback(
    async (force = false) => {
      try {
        const url = force ? '/api/inventory?refresh=1' : '/api/inventory';
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { stock?: StockMatrix };
        if (data?.stock) {
          applyLiveStock(data.stock);
        }
      } catch {
        // Silent resilience if offline briefly
      }
    },
    [applyLiveStock]
  );

  useEffect(() => {
    void refreshLiveInventory(true);

    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/events');
      eventSource.addEventListener('inventory', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent<string>).data) as {
            stock?: StockMatrix;
          };
          if (parsed?.stock) {
            applyLiveStock(parsed.stock);
          }
        } catch {
          // ignore malformed SSE chunk
        }
      });
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 8000) return;
      lastFocusSyncRef.current = now;
      void refreshLiveInventory(true);
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      eventSource?.close();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [applyLiveStock, refreshLiveInventory]);

  // Show Sticky Quick-Add Bar once user scrolls past main CTA
  useEffect(() => {
    const updateStickyVisibility = () => {
      const target = ctaAnchorRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      setStickyVisible(rect.bottom < 0);
    };

    updateStickyVisibility();
    window.addEventListener('scroll', updateStickyVisibility, { passive: true });
    window.addEventListener('resize', updateStickyVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateStickyVisibility);
      window.removeEventListener('resize', updateStickyVisibility);
    };
  }, []);

  // Escape key closes open dialogs/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setSizeChartOpen(false);
        setCheckoutOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeColorOption = getColorOption(selectedColor);
  const currentVariantStock = getVariantStock(stock, selectedColor, selectedSize);
  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSelectColor = (colorId: ColorId) => {
    if (colorId === selectedColor) return;
    triggerSmoothThemeSwitch(colorId, () => {
      const maxForSize = getVariantStock(stock, colorId, selectedSize);
      setSelectedColor(colorId);
      setQuantity((q) => Math.max(1, Math.min(q, maxForSize || 1)));
    });
  };

  const handleSelectSize = (size: SizeId) => {
    setSelectedSize(size);
    const maxForSize = getVariantStock(stock, selectedColor, size);
    setQuantity((q) => Math.max(1, Math.min(q, maxForSize || 1)));
  };

  const handleAddToCart = (colorId: ColorId = selectedColor, qtyToAdd: number = quantity) => {
    setStockNotice(null);
    const next = addOrUpdateCartItem(cart, colorId, selectedSize, qtyToAdd, stock);
    setCart(next);
    setJustAdded(true);
    setCartOpen(true);
    void refreshLiveInventory(false);
    setTimeout(() => setJustAdded(false), 1800);
  };

  const handleBuyNow = () => {
    setStockNotice(null);
    const alreadyHas = cart.some(
      (i) => i.colorId === selectedColor && i.size === selectedSize
    );
    if (!alreadyHas) {
      setCart(addOrUpdateCartItem(cart, selectedColor, selectedSize, quantity, stock));
    }
    setCartOpen(false);
    setCheckoutOpen(true);
    void refreshLiveInventory(true);
  };

  const handleSelectColorAndScrollTop = (colorId: ColorId) => {
    handleSelectColor(colorId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOrderSuccess = (_receipt: ConfirmedOrderReceipt, updatedStock: StockMatrix) => {
    setStock(updatedStock);
    setCart([]);
    setAppliedPromo(null);
    setStockNotice(null);
    setQuantity(1);
  };

  const handleStockConflict = (latestStock: StockMatrix) => {
    applyLiveStock(latestStock);
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header
        lang={lang}
        onChangeLang={handleChangeLang}
        cartCount={cartTotalCount}
        onOpenCart={() => {
          setCartOpen(true);
          void refreshLiveInventory(false);
        }}
      />

      <AnnouncementMarquee lang={lang} />

      <StickyQuickAddBar
        visible={stickyVisible && !cartOpen && !checkoutOpen && !sizeChartOpen}
        lang={lang}
        colorId={selectedColor}
        size={selectedSize}
        inStock={currentVariantStock > 0}
        onAddToCart={() => handleAddToCart(selectedColor, 1)}
        onBuyNow={handleBuyNow}
      />

      <main id="product-main" className="flex-1">
        {/* Main 2-Column Gaze-Engineered Hero Grid across Tablet (md+) and Desktop (lg+) */}
        <section className="max-w-[1440px] mx-auto px-[13px] sm:px-[21px] lg:px-[34px] pt-[13px] pb-[21px] sm:py-[21px] lg:py-[34px]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-[16px] sm:gap-[21px] md:gap-[26px] lg:gap-[48px] items-start">
            <div className="md:col-span-6 w-full max-w-xl mx-auto md:max-w-none">
              <ProductGallery color={activeColorOption} lang={lang} />
            </div>

            <div className="md:col-span-6 w-full">
              <PurchasePanel
                ref={ctaAnchorRef}
                lang={lang}
                selectedColor={selectedColor}
                selectedSize={selectedSize}
                quantity={quantity}
                stock={stock}
                justAdded={justAdded}
                onSelectColor={handleSelectColor}
                onSelectSize={handleSelectSize}
                onChangeQuantity={setQuantity}
                onOpenSizeChart={() => setSizeChartOpen(true)}
                onAddToCart={() => handleAddToCart(selectedColor, quantity)}
                onBuyNow={handleBuyNow}
              />
            </div>
          </div>
        </section>

        {/* Fabric, Fit & Fold-Over Craft Section (100% Real Drive Media) */}
        <EditorialCraftSection
          lang={lang}
          selectedColor={selectedColor}
          onSelectColorAndScroll={handleSelectColorAndScrollTop}
        />

        {/* Complete 3-Color Drop Grid */}
        <ColorCollectionStrip
          lang={lang}
          selectedColor={selectedColor}
          selectedSize={selectedSize}
          stock={stock}
          onSelectColor={handleSelectColorAndScrollTop}
          onQuickAddColor={(c) => handleAddToCart(c, 1)}
        />
      </main>

      <Footer lang={lang} onSelectColor={handleSelectColorAndScrollTop} />

      {/* Interactive Modals & Drawers */}
      <SizeChartModal
        open={sizeChartOpen}
        lang={lang}
        onClose={() => setSizeChartOpen(false)}
      />

      <CartDrawer
        open={cartOpen}
        lang={lang}
        cart={cart}
        stock={stock}
        stockNotice={stockNotice}
        onDismissNotice={() => setStockNotice(null)}
        appliedPromo={appliedPromo}
        onApplyPromo={setAppliedPromo}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(colorId, size, qty) => {
          setStockNotice(null);
          setCart((prev) => setCartItemQuantity(prev, colorId, size, qty, stock));
        }}
        onRemoveItem={(colorId, size) => {
          setStockNotice(null);
          setCart((prev) => setCartItemQuantity(prev, colorId, size, 0, stock));
        }}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
          void refreshLiveInventory(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        lang={lang}
        cart={cart}
        appliedPromo={appliedPromo}
        onApplyPromo={setAppliedPromo}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
        onStockConflict={handleStockConflict}
      />
    </div>
  );
}
