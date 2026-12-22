# فريدة ستور كروب هودي (`farida-store-cropped-hoodie`)

متجر إلكتروني ثنائي اللغة (العربية المصرية RTL / الإنجليزية LTR) لعرض وبيع طقم **سوت Cropped Zip × وايد ليج Fold Over** مع مزامنة ثنائية الاتجاه لحظية للمخزون والأوردرات وأكواد الخصم عبر Google Sheets وGoogle Apps Script.

## التشغيل محلياً أو على السيرفر (Production)

```bash
npm install
npm run lint
npm test
npm run build
NODE_ENV=production npm start
```

أو للتطوير:

```bash
npm run dev
```

يعمل السيرفر على المنفذ `3000` تلقائياً (أو عبر متغير البيئة `PORT`).

## متغيرات البيئة (`.env`)

راجع `.env.example`:

- `GOOGLE_APPS_SCRIPT_URL`: رابط تطبيق الويب (Web App `/exec`) الخاص بـ Google Apps Script.
- `PORT`: منفذ السيرفر (اختياري، الافتراضي `3000`).

## ربط Google Sheets

انسخ الكود الموجود في `google-apps-script/Code.gs` داخل محرر Apps Script في ملف Google Sheets الخاص بك وانشره كـ **Web App** (صلاحية الوصول: `Anyone`) ثم ضع الرابط في `GOOGLE_APPS_SCRIPT_URL`. سيتم مزامنة الصفحات التالية تلقائياً:

1. **`مخزن07`**: رصيد القطع لكل لون ومقاس (`S` / `M` / `L`) مع خصم لحظي وقفل منع تعارض الطلبات المتزامنة (`LockService`).
2. **`Orders`**: تسجيل كل طلب برقم `FRD-xxxxx` وبيانات العميلة والخصم والشحن الثابت (`80 ج.م`) ومنع التكرار (`Idempotency Key`).
3. **`PromoCodes`**: التحقق اللحظي من أكواد الخصم (`percent` / `fixed` / `free_shipping`).
4. **`Newsletter`**: حفظ إيميلات الإشعارات بالـ Drops الجديدة.
