import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOVERNORATES,
  INITIAL_STOCK_MATRIX,
  PRODUCT_META,
  addOrUpdateCartItem,
  calculateOrderTotals,
  cloneStockMatrix,
  deductStockForItems,
  detectDeviceLanguage,
  getColorTotalStock,
  getTotalWarehouseStock,
  isValidEgyptianMobile,
  normalizeEgyptianPhone,
  parseSheetInventoryPayload,
  reconcileCartWithStock,
  resolveLocalPromo,
  setCartItemQuantity,
  validateCheckoutForm,
  type AppliedPromo,
} from './storeLogic';

test('warehouse مخزن07 initial stock totals and updated price/flat shipping match spec', () => {
  assert.equal(getColorTotalStock(INITIAL_STOCK_MATRIX, 'black'), 40);
  assert.equal(getColorTotalStock(INITIAL_STOCK_MATRIX, 'burgundy'), 37);
  assert.equal(getColorTotalStock(INITIAL_STOCK_MATRIX, 'grey'), 40);
  assert.equal(getTotalWarehouseStock(INITIAL_STOCK_MATRIX), 117);
  assert.equal(PRODUCT_META.unitPrice, 1419);
  assert.equal(PRODUCT_META.flatShippingFee, 80);
  for (const gov of GOVERNORATES) {
    assert.equal(gov.shippingFee, 80);
  }
});

test('cart addition clamps to available variant stock and removes zero-qty items', () => {
  const stock = cloneStockMatrix();
  let cart = addOrUpdateCartItem([], 'burgundy', 'S', 2, stock);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 2);

  // Adding 20 more should clamp to burgundy S max (11)
  cart = addOrUpdateCartItem(cart, 'burgundy', 'S', 20, stock);
  assert.equal(cart[0].quantity, 11);

  cart = setCartItemQuantity(cart, 'burgundy', 'S', 0, stock);
  assert.equal(cart.length, 0);
});

test('pricing uses 1419 unit price, flat 80 EGP shipping, and sheet/local promo rules', () => {
  const singleCairo = calculateOrderTotals([{ colorId: 'black', size: 'M', quantity: 1 }], 'cairo');
  assert.equal(singleCairo.subtotal, 1419);
  assert.equal(singleCairo.shippingFee, 80);
  assert.equal(singleCairo.total, 1499);
  assert.equal(singleCairo.freeShippingApplied, false);

  // Two sets in Aswan still use flat 80 EGP shipping (no auto free-shipping threshold)
  const pairAswan = calculateOrderTotals(
    [
      { colorId: 'black', size: 'M', quantity: 1 },
      { colorId: 'burgundy', size: 'S', quantity: 1 },
    ],
    'aswan'
  );
  assert.equal(pairAswan.subtotal, 2838);
  assert.equal(pairAswan.shippingFee, 80);
  assert.equal(pairAswan.freeShippingApplied, false);
  assert.equal(pairAswan.total, 2918);

  // Local fallback promo FARIDA10 gives 10% discount (Math.round(141.9) = 142)
  const promo10 = calculateOrderTotals(
    [{ colorId: 'grey', size: 'L', quantity: 1 }],
    'giza',
    ' farida10 '
  );
  assert.equal(promo10.discountCode, 'FARIDA10');
  assert.equal(promo10.discountAmount, 142);
  assert.equal(promo10.shippingFee, 80);
  assert.equal(promo10.total, 1357);

  // FREESHIP promo waives the flat 80 EGP shipping fee
  const promoFree = calculateOrderTotals(
    [{ colorId: 'grey', size: 'L', quantity: 1 }],
    'alexandria',
    'FREESHIP'
  );
  assert.equal(promoFree.discountCode, 'FREESHIP');
  assert.equal(promoFree.shippingFee, 0);
  assert.equal(promoFree.freeShippingApplied, true);
  assert.equal(promoFree.total, 1419);

  // Google Sheet dynamic promo with minSubtotal enforced
  const sheetPromo: AppliedPromo = {
    code: 'CAMPUS200',
    type: 'fixed',
    value: 200,
    minSubtotal: 2000,
    source: 'sheet',
  };
  const underMin = calculateOrderTotals(
    [{ colorId: 'black', size: 'M', quantity: 1 }],
    'cairo',
    sheetPromo
  );
  assert.equal(underMin.discountCode, null);
  assert.equal(underMin.discountAmount, 0);
  assert.equal(underMin.total, 1499);

  const overMin = calculateOrderTotals(
    [{ colorId: 'black', size: 'M', quantity: 2 }],
    'cairo',
    sheetPromo
  );
  assert.equal(overMin.discountCode, 'CAMPUS200');
  assert.equal(overMin.discountAmount, 200);
  assert.equal(overMin.shippingFee, 80);
  assert.equal(overMin.total, 2718);

  assert.equal(resolveLocalPromo('UNKNOWN99', 1419).valid, false);
});

test('Egyptian phone normalization and checkout form validation work for Arabic numerals and +20', () => {
  assert.equal(normalizeEgyptianPhone('٠١٠١٢٣٤٥٦٧٨'), '01012345678');
  assert.equal(normalizeEgyptianPhone('+20 112-345-6789'), '01123456789');
  assert.equal(isValidEgyptianMobile('01098765432'), true);
  assert.equal(isValidEgyptianMobile('01912345678'), false);
  assert.equal(isValidEgyptianMobile('010123'), false);

  const invalid = validateCheckoutForm({
    customerName: 'أ',
    phone: '123',
    governorateId: 'cairo',
    city: '',
    address: 'قصير',
  });
  assert.ok(invalid.customerName);
  assert.ok(invalid.phone);
  assert.ok(invalid.city);
  assert.ok(invalid.address);

  const valid = validateCheckoutForm({
    customerName: 'مريم أحمد محمود',
    phone: '01012345678',
    governorateId: 'cairo',
    city: 'مدينة نصر',
    address: 'شارع عباس العقاد عمارة 14 الدور الثالث',
  });
  assert.deepEqual(valid, {});
});

test('deductStockForItems updates inventory atomically and rejects overselling', () => {
  const stock = cloneStockMatrix();
  const res = deductStockForItems(stock, [
    { colorId: 'burgundy', size: 'S', quantity: 2 },
    { colorId: 'black', size: 'L', quantity: 1 },
  ]);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.nextStock.burgundy.S, 9);
    assert.equal(res.nextStock.black.L, 12);
    assert.equal(getTotalWarehouseStock(res.nextStock), 114);
  }

  const oversell = deductStockForItems(stock, [{ colorId: 'burgundy', size: 'S', quantity: 99 }]);
  assert.equal(oversell.ok, false);
});

test('detectDeviceLanguage picks Arabic or English from browser preferences', () => {
  assert.equal(detectDeviceLanguage(['ar-EG', 'en-US']), 'ar');
  assert.equal(detectDeviceLanguage('ar'), 'ar');
  assert.equal(detectDeviceLanguage(['en-US', 'ar-EG']), 'en');
  assert.equal(detectDeviceLanguage('fr-FR'), 'en');
  assert.equal(detectDeviceLanguage([]), 'ar');
});

test('parseSheetInventoryPayload normalizes Google Sheet matrices and row arrays cleanly', () => {
  const fromMatrix = parseSheetInventoryPayload({
    stock: {
      برجاندي: { S: 5, M: 2, L: -3 },
      'رمادي شانيه': { S: '8', M: 10, L: 9 },
      بلاك: { S: 0, M: 7, L: 6 },
    },
  });
  assert.ok(fromMatrix);
  assert.deepEqual(fromMatrix.burgundy, { S: 5, M: 2, L: 0 });
  assert.deepEqual(fromMatrix.grey, { S: 8, M: 10, L: 9 });
  assert.deepEqual(fromMatrix.black, { S: 0, M: 7, L: 6 });

  const fromRows = parseSheetInventoryPayload({
    rows: [
      { color: 'برجندي', size: 'S', qty: 4 },
      { color: 'اسود', S: 12, M: 11, L: 9 },
    ],
  });
  assert.ok(fromRows);
  assert.equal(fromRows.burgundy.S, 4);
  assert.deepEqual(fromRows.black, { S: 12, M: 11, L: 9 });

  assert.equal(parseSheetInventoryPayload({ invalid: true }), null);
});

test('reconcileCartWithStock clamps or removes cart lines when another customer buys remaining stock', () => {
  const liveStock = cloneStockMatrix();
  liveStock.burgundy.M = 1;
  liveStock.black.S = 0;

  const result = reconcileCartWithStock(
    [
      { colorId: 'burgundy', size: 'M', quantity: 4 },
      { colorId: 'black', size: 'S', quantity: 2 },
      { colorId: 'grey', size: 'L', quantity: 2 },
    ],
    liveStock
  );

  assert.equal(result.changed, true);
  assert.deepEqual(result.nextCart, [
    { colorId: 'burgundy', size: 'M', quantity: 1 },
    { colorId: 'grey', size: 'L', quantity: 2 },
  ]);
  assert.equal(result.adjustedItems.length, 1);
  assert.equal(result.removedItems.length, 1);
  assert.equal(result.removedItems[0].colorId, 'black');
});

test('calculateOrderTotals honors exact serverDiscountAmount for matching lockedSubtotal and recalculates when cart changes', () => {
  const sheetPromo: AppliedPromo = {
    code: 'VIP175',
    type: 'percent',
    value: 10,
    serverDiscountAmount: 175,
    lockedSubtotal: 1419,
    message: 'تم تطبيق VIP175 — خصم 175 ج.م',
    source: 'sheet',
  };

  // Matching subtotal (1 piece = 1419): uses exact authoritative serverDiscountAmount (175)
  const exactTotals = calculateOrderTotals(
    [{ colorId: 'burgundy', size: 'M', quantity: 1 }],
    'cairo',
    sheetPromo
  );
  assert.equal(exactTotals.discountCode, 'VIP175');
  assert.equal(exactTotals.discountAmount, 175);
  assert.equal(exactTotals.shippingFee, 80);
  assert.equal(exactTotals.total, 1419 - 175 + 80);

  // Changed subtotal (2 pieces = 2838 != 1419): recalculates cleanly from type/value (10% = 284)
  const recalcTotals = calculateOrderTotals(
    [{ colorId: 'burgundy', size: 'M', quantity: 2 }],
    'cairo',
    sheetPromo
  );
  assert.equal(recalcTotals.discountAmount, 284);
  assert.equal(recalcTotals.total, 2838 - 284 + 80);
});

