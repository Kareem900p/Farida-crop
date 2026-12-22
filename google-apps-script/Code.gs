/**
 * فريدة ستور كروب هودي (Farida Store — Cropped Hoodie)
 * Unified Two-Way Google Apps Script Backend
 * Tabs used inside your Google Spreadsheet:
 *   1. مخزن07       -> Live stock matrix (اللون | S | M | L)
 *   2. Orders       -> Customer orders synced automatically
 *   3. PromoCodes   -> Live discount codes (Code | Type | Value | MinSubtotal | Active | ExpiresAt | UsageLimit | UsedCount)
 *   4. Newsletter   -> Subscriber emails
 */

var INVENTORY_SHEET = 'مخزن07';
var ORDERS_SHEET = 'Orders';
var PROMO_SHEET = 'PromoCodes';
var NEWSLETTER_SHEET = 'Newsletter';

function jsonOutput(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function normalizeColorKey(raw) {
  var s = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (s === 'burgundy' || s === 'برجندي' || s === 'برجاندي' || s === 'نبيتي' || s === 'brg') {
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

function ensureInventorySeeded(ss) {
  var sheet = getOrCreateSheet(ss, INVENTORY_SHEET, ['اللون', 'S', 'M', 'L']);
  if (sheet.getLastRow() < 2) {
    sheet.getRange(2, 1, 3, 4).setValues([
      ['برجندي', 11, 13, 13],
      ['رمادي شانيه', 11, 15, 14],
      ['اسود', 14, 13, 13],
    ]);
  }
  return sheet;
}

function readStockMatrixFromSheet(ss) {
  var sheet = ensureInventorySeeded(ss);
  var lastRow = sheet.getLastRow();
  var matrix = {
    burgundy: { S: 0, M: 0, L: 0 },
    grey: { S: 0, M: 0, L: 0 },
    black: { S: 0, M: 0, L: 0 },
  };
  if (lastRow < 2) return matrix;

  var values = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  for (var i = 0; i < values.length; i++) {
    var key = normalizeColorKey(values[i][0]);
    if (!key) continue;
    matrix[key] = {
      S: Math.max(0, Number(values[i][1]) || 0),
      M: Math.max(0, Number(values[i][2]) || 0),
      L: Math.max(0, Number(values[i][3]) || 0),
    };
  }
  return matrix;
}

function validatePromoCode(ss, codeInput, subtotal, phoneInput) {
  var sheet = getOrCreateSheet(ss, PROMO_SHEET, [
    'Code',
    'Type',
    'Value',
    'MinSubtotal',
    'Active',
    'ExpiresAt',
    'UsageLimit',
    'UsedCount',
  ]);
  var code = String(codeInput || '').trim().toUpperCase();
  if (!code) {
    return { valid: false, discountAmount: 0, message: 'اكتبي الـ Promo Code الأول', messageAr: 'اكتبي الـ Promo Code الأول' };
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { valid: false, discountAmount: 0, message: 'الكود غير موجود', messageAr: 'الكود غير موجود' };
  }

  var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  for (var i = 0; i < rows.length; i++) {
    var rowCode = String(rows[i][0] || '').trim().toUpperCase();
    if (rowCode !== code) continue;

    var type = String(rows[i][1] || '').trim().toLowerCase();
    var value = Number(rows[i][2] || 0);
    var minSubtotal = Number(rows[i][3] || 0);
    var active = rows[i][4] === true || String(rows[i][4]).toUpperCase() === 'TRUE' || rows[i][4] === 1;
    var expiresAt = rows[i][5] ? new Date(rows[i][5]) : null;
    var usageLimit = Number(rows[i][6] || 0);
    var usedCount = Number(rows[i][7] || 0);

    if (!active) {
      return { valid: false, discountAmount: 0, message: 'الكود ده مش مفعل حالياً', messageAr: 'الكود ده مش مفعل حالياً' };
    }
    if (expiresAt && !isNaN(expiresAt.getTime()) && expiresAt.getTime() < Date.now()) {
      return { valid: false, discountAmount: 0, message: 'الكود انتهت صلاحيته', messageAr: 'الكود انتهت صلاحيته' };
    }
    if (usageLimit > 0 && usedCount >= usageLimit) {
      return { valid: false, discountAmount: 0, message: 'الكود وصل للحد الأقصى للاستخدام', messageAr: 'الكود وصل للحد الأقصى للاستخدام' };
    }
    if (minSubtotal > 0 && subtotal > 0 && subtotal < minSubtotal) {
      var minMsg = 'الكود شغال للطلبات من ' + minSubtotal + ' ج.م وفوق';
      return { valid: false, discountAmount: 0, message: minMsg, messageAr: minMsg };
    }

    var safeSubtotal = Math.max(0, Number(subtotal || 0));
    var freeShipping = type === 'free_shipping' || type === 'freeship' || type === 'shipping';
    var discountAmount = 0;
    if (type === 'percent' || type === 'percentage' || type === '%') {
      discountAmount = Math.round(safeSubtotal * (Math.max(0, Math.min(100, value)) / 100));
    } else if (type === 'fixed' || type === 'amount' || type === 'egp') {
      discountAmount = Math.min(Math.round(Math.max(0, value)), safeSubtotal);
    }

    var successMsg = freeShipping
      ? 'تم تطبيق ' + rowCode + ' — شحن مجاني!'
      : 'تم تطبيق ' + rowCode + ' — خصم ' + discountAmount + ' ج.م';

    return {
      valid: true,
      rowIndex: i + 2,
      usedCount: usedCount,
      code: rowCode,
      type: type,
      value: value,
      discountAmount: discountAmount,
      freeShipping: freeShipping,
      minSubtotal: minSubtotal,
      phone: String(phoneInput || '').trim(),
      message: successMsg,
      messageAr: successMsg,
    };
  }

  return {
    valid: false,
    discountAmount: 0,
    message: 'الكود ده مش شغال أو انتهت صلاحيته',
    messageAr: 'الكود ده مش شغال أو انتهت صلاحيته',
  };
}

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var action = (e && e.parameter && e.parameter.action) || 'getInventory';
  if (action === 'getInventory') {
    return jsonOutput({ ok: true, stock: readStockMatrixFromSheet(ss) });
  }
  if (action === 'validatePromo') {
    var code = (e && e.parameter && e.parameter.code) || '';
    var subtotal = Number((e && e.parameter && e.parameter.subtotal) || 0);
    var phone = (e && e.parameter && e.parameter.phone) || '';
    return jsonOutput(validatePromoCode(ss, code, subtotal, phone));
  }
  return jsonOutput({ ok: true, status: 'Farida Store Apps Script online' });
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  var action = data.action || 'createOrder';

  if (action === 'getInventory') {
    return jsonOutput({ ok: true, stock: readStockMatrixFromSheet(ss) });
  }

  if (action === 'validatePromo') {
    return jsonOutput(validatePromoCode(ss, data.code, Number(data.subtotal || 0), data.phone || ''));
  }

  if (action === 'subscribeNewsletter') {
    var email = String(data.email || '').trim().toLowerCase();
    var nSheet = getOrCreateSheet(ss, NEWSLETTER_SHEET, ['Email', 'CreatedAt', 'Seller']);
    if (email && nSheet.getLastRow() >= 2) {
      var existingEmails = nSheet.getRange(2, 1, nSheet.getLastRow() - 1, 1).getValues();
      for (var eIdx = 0; eIdx < existingEmails.length; eIdx++) {
        if (String(existingEmails[eIdx][0] || '').trim().toLowerCase() === email) {
          return jsonOutput({ ok: true, email: email, deduplicated: true });
        }
      }
    }
    if (email) {
      nSheet.appendRow([email, data.createdAt || new Date().toISOString(), data.seller || 'فريدة ستور']);
    }
    return jsonOutput({ ok: true, email: email });
  }

  // Atomic Lock for Multi-Customer Order Checkout
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var invSheet = ensureInventorySeeded(ss);
    var ordersSheet = getOrCreateSheet(ss, ORDERS_SHEET, [
      'Order ID',
      'Date',
      'Status',
      'Warehouse',
      'Customer Name',
      'Phone',
      'Backup Phone',
      'Governorate',
      'Area',
      'Address',
      'Items',
      'Pieces',
      'Subtotal',
      'Promo Code',
      'Discount',
      'Shipping',
      'Total',
      'Payment',
      'Notes',
      'Idempotency Key',
    ]);

    // Deduplicate if same idempotencyKey arrives twice
    var idempKey = String(data.idempotencyKey || data.orderId || '');
    if (idempKey && ordersSheet.getLastRow() >= 2) {
      var existingKeys = ordersSheet.getRange(2, 20, ordersSheet.getLastRow() - 1, 1).getValues();
      for (var k = 0; k < existingKeys.length; k++) {
        if (String(existingKeys[k][0]) === idempKey) {
          return jsonOutput({ ok: true, deduplicated: true, stock: readStockMatrixFromSheet(ss) });
        }
      }
    }

    // Check & deduct stock atomically from مخزن07
    var stock = readStockMatrixFromSheet(ss);
    var items = Array.isArray(data.items) ? data.items : [];
    for (var i = 0; i < items.length; i++) {
      var cId = normalizeColorKey(items[i].colorId || items[i].colorSheetName);
      var sz = String(items[i].size || '').toUpperCase();
      var qty = Number(items[i].quantity || 0);
      if (!cId || !stock[cId] || stock[cId][sz] < qty) {
        return jsonOutput({
          ok: false,
          errorCode: 'OUT_OF_STOCK',
          message: 'Insufficient stock in Google Sheet',
          stock: stock,
        });
      }
      stock[cId][sz] -= qty;
    }

    // Persist updated stock rows back to مخزن07
    var invRows = invSheet.getRange(2, 1, invSheet.getLastRow() - 1, 4).getValues();
    for (var r = 0; r < invRows.length; r++) {
      var rowKey = normalizeColorKey(invRows[r][0]);
      if (rowKey && stock[rowKey]) {
        invSheet.getRange(r + 2, 2, 1, 3).setValues([[stock[rowKey].S, stock[rowKey].M, stock[rowKey].L]]);
      }
    }

    // Increment promo usage counter if applied (supports discountCode or promoCode + phone)
    var appliedCode = String(data.discountCode || data.promoCode || '').trim().toUpperCase();
    if (appliedCode) {
      var pCheck = validatePromoCode(ss, appliedCode, Number(data.subtotal || 0), data.phone || '');
      if (pCheck.valid && pCheck.rowIndex) {
        ss.getSheetByName(PROMO_SHEET).getRange(pCheck.rowIndex, 8).setValue(pCheck.usedCount + 1);
      }
    }

    ordersSheet.appendRow([
      data.orderId,
      data.createdAt,
      data.status,
      data.warehouseCode,
      data.customerName,
      data.phone,
      data.altPhone || '',
      data.governorateNameAr,
      data.city,
      data.address,
      data.itemsSummaryAr,
      data.totalPieces,
      data.subtotal,
      appliedCode,
      Number(data.discountAmount || 0),
      data.shippingFee,
      data.total,
      data.paymentMethod,
      data.notes || '',
      idempKey,
    ]);

    return jsonOutput({ ok: true, stock: stock });
  } finally {
    lock.releaseLock();
  }
}
