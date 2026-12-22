var ORDERS_SHEET_NAME = 'Orders';
var STOCK_SHEET_NAME = 'Stock_مخزن07';
var DASHBOARD_SHEET_NAME = 'لوحة المتابعة';
var PROMO_SHEET_NAME = 'أكواد الخصم';
var BRAND_NAME = 'Farida';

var ORDERS_HEADERS = [
  'رقم الطلب', 'التاريخ والوقت', 'الحالة', 'البائع', 'المخزن', 'المنتج',
  'اسم العميلة', 'رقم الموبايل', 'موبايل بديل', 'المحافظة', 'المدينة / المركز',
  'العنوان بالتفصيل', 'تفاصيل القطع', 'إجمالي القطع', 'المجموع الفرعي',
  'كود الخصم', 'قيمة الخصم', 'مصاريف الشحن', 'الإجمالي النهائي',
  'طريقة الدفع', 'ملاحظات'
];

var PROMO_HEADERS = [
  'كود الخصم', 'نوع الخصم', 'قيمة الخصم', 'الحد الأدنى للطلب',
  'الحد الأقصى للاستخدام', 'عدد الاستخدامات', 'المتبقي',
  'تاريخ الانتهاء', 'مخصص لأرقام (اختياري)', 'الحالة', 'ملاحظات'
];

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu(BRAND_NAME + ' مخزن07')
      .addItem('فتح لوحة المتابعة', 'openDashboardSheet')
      .addItem('ملخص سريع للطلبات والمخزون', 'showQuickSummary')
      .addSeparator()
      .addItem('تجهيز الأوراق الأساسية', 'setupSheets')
      .addToUi();
  } catch (err) {
    Logger.log('onOpen error: ' + err);
  }
}

function openDashboardSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(DASHBOARD_SHEET_NAME);
  if (sheet) ss.setActiveSheet(sheet);
}

function showQuickSummary() {
  var sheets = setupSheets();
  var totalOrders = Math.max(0, sheets.ordersSheet.getLastRow() - 1);
  var availableStock = Number(sheets.stockSheet.getRange('F5').getValue()) || 0;
  var totalRevenue = 0;
  var totalPieces = 0;
  if (totalOrders > 0) {
    var piecesCol = sheets.ordersSheet.getRange(2, 14, totalOrders, 1).getValues();
    var revenueCol = sheets.ordersSheet.getRange(2, 19, totalOrders, 1).getValues();
    for (var i = 0; i < totalOrders; i++) {
      totalPieces += Number(piecesCol[i][0]) || 0;
      totalRevenue += Number(revenueCol[i][0]) || 0;
    }
  }
  SpreadsheetApp.getUi().alert(
    'ملخص متجر ' + BRAND_NAME + ' - مخزن07',
    'إجمالي الطلبات: ' + totalOrders + '\n' +
    'إجمالي القطع المباعة: ' + totalPieces + '\n' +
    'إجمالي الإيرادات النهائية: ' + totalRevenue.toFixed(2) + '\n' +
    'إجمالي المخزون المتاح الآن: ' + availableStock + ' قطعة',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function normalizeColor_(text) {
  return String(text || '').trim().replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').toLowerCase();
}

function normalizePhone_(phone) {
  return String(phone || '').replace(/\D/g, '').replace(/^20/, '0');
}

function formatCairoDate_(value) {
  var dateObj = value ? new Date(value) : new Date();
  if (isNaN(dateObj.getTime())) dateObj = new Date();
  return Utilities.formatDate(dateObj, 'Africa/Cairo', 'yyyy-MM-dd HH:mm:ss');
}

function toCairoDay_(value) {
  if (!value) return '';
  var d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return String(value).trim().slice(0, 10);
  return Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd');
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var ordersSheet = ss.getSheetByName(ORDERS_SHEET_NAME);
  if (!ordersSheet) ordersSheet = ss.insertSheet(ORDERS_SHEET_NAME);
  if (ordersSheet.getLastRow() === 0) {
    ordersSheet.appendRow(ORDERS_HEADERS);
    ordersSheet.getRange(1, 1, 1, ORDERS_HEADERS.length).setBackground('#450011').setFontColor('#FFFFFF').setFontWeight('bold');
    ordersSheet.setFrozenRows(1);
    ordersSheet.setRightToLeft(true);
  }

  var stockSheet = ss.getSheetByName(STOCK_SHEET_NAME);
  if (!stockSheet) stockSheet = ss.insertSheet(STOCK_SHEET_NAME);
  if (stockSheet.getLastRow() === 0) {
    stockSheet.appendRow(['اسم المنتج', 'اللون', 'S', 'M', 'L', 'الإجمالي']);
    stockSheet.appendRow(['Suit Crop Hoodie (مخزن07)', 'اسود', 14, 13, 13, '=SUM(C2:E2)']);
    stockSheet.appendRow(['Suit Crop Hoodie (مخزن07)', 'برجندي', 11, 13, 13, '=SUM(C3:E3)']);
    stockSheet.appendRow(['Suit Crop Hoodie (مخزن07)', 'رمادي شانيه', 11, 15, 14, '=SUM(C4:E4)']);
    stockSheet.appendRow(['الإجمالي الكلي', '', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)', '=SUM(F2:F4)']);
    stockSheet.getRange(1, 1, 1, 6).setBackground('#450011').setFontColor('#FFFFFF').setFontWeight('bold');
    stockSheet.setFrozenRows(1);
    stockSheet.setRightToLeft(true);
  }

  var promoSheet = ss.getSheetByName(PROMO_SHEET_NAME);
  if (!promoSheet) promoSheet = ss.insertSheet(PROMO_SHEET_NAME);
  if (promoSheet.getLastRow() === 0) {
    promoSheet.appendRow(PROMO_HEADERS);
    promoSheet.appendRow(['FARIDA10', 'نسبة %', 10, 0, 50, 0, '=IF(E2="", "غير محدود", MAX(0, E2-F2))', '2027-01-31', '', 'مفعل', 'خصم 10% للجميع (تجريبي)']);
    promoSheet.getRange(1, 1, 1, PROMO_HEADERS.length).setBackground('#450011').setFontColor('#FFFFFF').setFontWeight('bold');
    promoSheet.setFrozenRows(1);
    promoSheet.setRightToLeft(true);
  }

  return { ordersSheet: ordersSheet, stockSheet: stockSheet, promoSheet: promoSheet };
}

function validatePromoCode_(promoSheet, rawCode, subtotal, rawPhone) {
  var code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return { ok: true, valid: false, message: 'من فضلك أدخل كود الخصم.' };
  }

  var values = promoSheet.getDataRange().getValues();
  var todayStr = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  var orderSubtotal = Number(subtotal) || 0;
  var userPhone = normalizePhone_(rawPhone);

  for (var r = 1; r < values.length; r++) {
    var rowCode = String(values[r][0] || '').trim().toUpperCase();
    if (rowCode !== code) continue;

    var discountTypeRaw = String(values[r][1] || '').trim();
    var discountValue = Number(values[r][2]) || 0;
    var minSubtotal = Number(values[r][3]) || 0;
    var maxUsesRaw = values[r][4];
    var maxUses = maxUsesRaw === '' || maxUsesRaw === null ? null : Number(maxUsesRaw);
    var usedCount = Number(values[r][5]) || 0;
    var expiryStr = toCairoDay_(values[r][7]);
    var allowedPhonesRaw = String(values[r][8] || '').trim();
    var status = String(values[r][9] || '').trim();

    if (status !== 'مفعل') {
      return { ok: true, valid: false, code: rowCode, message: 'هذا الكود غير مفعل حالياً.' };
    }
    if (expiryStr && todayStr > expiryStr) {
      return { ok: true, valid: false, code: rowCode, message: 'انتهت صلاحية هذا الكود.' };
    }
    if (maxUses !== null && !isNaN(maxUses) && usedCount >= maxUses) {
      return { ok: true, valid: false, code: rowCode, message: 'تم استنفاد الحد الأقصى لاستخدام هذا الكود.' };
    }
    if (minSubtotal > 0 && orderSubtotal < minSubtotal) {
      return { ok: true, valid: false, code: rowCode, message: 'الحد الأدنى للطلب لاستخدام الكود هو ' + minSubtotal + ' ج.م.' };
    }
    if (allowedPhonesRaw) {
      var allowedList = allowedPhonesRaw.split(/[,،\s]+/);
      var matched = false;
      for (var p = 0; p < allowedList.length; p++) {
        var normAllowed = normalizePhone_(allowedList[p]);
        if (normAllowed && userPhone && normAllowed === userPhone) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        return { ok: true, valid: false, code: rowCode, message: 'هذا الكود غير مخصص لرقم الموبايل المدخل.' };
      }
    }

    var isPercent = discountTypeRaw.indexOf('%') !== -1 || discountTypeRaw.indexOf('نسبة') !== -1;
    var discountAmount = isPercent
      ? Math.round((orderSubtotal * discountValue) / 100)
      : Math.min(orderSubtotal, discountValue);

    return {
      ok: true,
      valid: true,
      code: rowCode,
      discountType: isPercent ? 'percentage' : 'fixed',
      discountValue: discountValue,
      discountAmount: Math.max(0, discountAmount),
      message: 'تم تطبيق كود الخصم ' + rowCode + ' بنجاح!'
    };
  }

  return { ok: true, valid: false, message: 'كود الخصم غير موجود.' };
}

function incrementPromoUsage_(promoSheet, rawCode) {
  var code = String(rawCode || '').trim().toUpperCase();
  if (!code) return;
  var values = promoSheet.getDataRange().getValues();
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][0] || '').trim().toUpperCase() === code) {
      var cell = promoSheet.getRange(r + 1, 6); // العمود F: عدد الاستخدامات
      var current = Number(cell.getValue()) || 0;
      cell.setValue(current + 1);
      break;
    }
  }
}

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  if (params.action === 'validatePromo') {
    var sheets = setupSheets();
    return jsonResponse_(
      validatePromoCode_(sheets.promoSheet, params.code, params.subtotal, params.phone)
    );
  }
  return jsonResponse_({
    ok: true,
    service: BRAND_NAME + ' مخزن07 Orders & Promo Webhook'
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var sheets = setupSheets();

    if (data.action === 'validatePromo') {
      return jsonResponse_(
        validatePromoCode_(sheets.promoSheet, data.code, data.subtotal, data.phone)
      );
    }

    // تجاهل أي طلبات فاضية ناتجة عن فحص الاتصال
    if (!data.orderId && !data.customerName && !data.phone) {
      return jsonResponse_({ ok: true, ignored: true, reason: 'Empty payload' });
    }

    var formattedDate = formatCairoDate_(data.createdAt);
    var row = [
      data.orderId || '',
      formattedDate,
      data.status || 'جديد - بانتظار التأكيد',
      data.seller || BRAND_NAME,
      data.warehouseCode || 'مخزن07',
      data.productName || 'Suit Crop Hoodie + Fold Over Wide Pants',
      data.customerName || '',
      data.phone ? "'" + String(data.phone) : '',
      data.altPhone ? "'" + String(data.altPhone) : '',
      data.governorateNameAr || '',
      data.city || '',
      data.address || '',
      data.itemsSummaryAr || '',
      Number(data.totalPieces) || 0,
      Number(data.subtotal) || 0,
      data.discountCode || '',
      Number(data.discountAmount) || 0,
      Number(data.shippingFee) || 0,
      Number(data.total) || 0,
      data.paymentMethod || 'الدفع عند الاستلام (COD)',
      data.notes || ''
    ];

    sheets.ordersSheet.appendRow(row);

    // زيادة عدد استخدامات كود الخصم تلقائياً إن وُجد
    if (data.discountCode) {
      incrementPromoUsage_(sheets.promoSheet, data.discountCode);
    }

    // خصم الكميات المباعة تلقائياً من ورقة Stock_مخزن07
    if (Object.prototype.toString.call(data.items) === '[object Array]' && data.items.length > 0) {
      var stockValues = sheets.stockSheet.getDataRange().getValues();
      var sizeColMap = { S: 3, M: 4, L: 5 };
      for (var i = 0; i < data.items.length; i++) {
        var item = data.items[i] || {};
        var targetColor = normalizeColor_(item.colorSheetName);
        var sizeKey = String(item.size || '').trim().toUpperCase();
        var colIdx = sizeColMap[sizeKey];
        var qty = Number(item.quantity) || 0;
        if (!targetColor || !colIdx || qty <= 0) continue;

        for (var r = 1; r < stockValues.length; r++) {
          if (normalizeColor_(stockValues[r][1]) === targetColor) {
            var cell = sheets.stockSheet.getRange(r + 1, colIdx);
            var currentQty = Number(cell.getValue()) || 0;
            cell.setValue(Math.max(0, currentQty - qty));
            break;
          }
        }
      }
    }

    SpreadsheetApp.flush();
    return jsonResponse_({ ok: true, orderId: data.orderId || null });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}