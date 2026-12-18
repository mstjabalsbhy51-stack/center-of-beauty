# بوت واتساب بالذكاء الاصطناعي — Center of Beauty

بوت يرد على عملاء مركز التجميل على واتساب **باللغة العربية** عبر الذكاء الاصطناعي (Mistral)، ويحوّل العميل لموظف بشري عند طلبه.

## كيف يعمل

```
عميل → WhatsApp → Twilio → هذا السيرفر → Mistral AI → رد عربي للعميل
                                    └─ طلب "موظف" → إشعار فوري لموظف خدمة العملاء على واتساب
```

- **رد ذكي**: يستقبل رسالة العميل، يولّد رداً بالعربية من معلومات مركزك في `business-info.txt`.
- **تصعيد بشري**: كتابة "موظف" (أو كلمات مشابهة) تحوّل المحادثة لموظفك، وكل رسائل العميل بعدها تُمرَّر له مباشرة. العميل يكتب "عودة للبوت" للرجوع للمساعد.
- **ذاكرة**: البوت يتذكر آخر 12 رسالة لكل عميل لمدة 24 ساعة.
- **حماية**: يتحقق من توقيع Twilio على كل طلب.

## المتطلبات

1. **حساب Twilio**: من [console.twilio.com](https://console.twilio.com) — فعّل **WhatsApp Sandbox** من Messaging > Try it out > Send a WhatsApp message (مجاني للتجربة، وللإنتاج تحتاج رقم WhatsApp Business معتمد في Twilio).
2. **مفتاح Mistral**: من [console.mistral.ai](https://console.mistral.ai) -> API Keys (خطة Experiment المجانية تكفي للتجربة).
3. **استضافة**: منصة مجانية مثل [Render](https://render.com) (Web Service) أو أي host يشغّل Node.js.

## الإعداد

```bash
npm install
cp .env.example .env
# افتح .env واملأ: MISTRAL_API_KEY, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN,
# TWILIO_WHATSAPP_NUMBER, STAFF_WHATSAPP_NUMBER
npm start        # يعمل على http://localhost:3000
npm test
```

عدّل `business-info.txt` بمعلومات مركزك الحقيقية (الخدمات، الأسعار، أوقات العمل) — البوت لا يخترع معلومات غير موجودة فيها.

## الربط مع Twilio

1. انشر السيرفر (مثال على Render: Build command `npm install`، Start command `npm start`).
2. من Twilio Console > Messaging > Try it out > WhatsApp sandbox settings، ضع في **"When a message comes in"** الرابط: `https://<رابط-سيرفرك>/webhook` بالطريقة **POST**.
3. اضبط متغير `PUBLIC_URL` على الرابط العام للسيرفر ليعمل التحقق من التوقيع.
4. من واتسابك أرسل `join <كود-الـsandbox>` للرقم التجريبي، ثم جرّب: "مرحبا، كم سعر قص الشعر؟" ثم "أريد موظف".

## متغيرات البيئة

| المتغير | الوصف |
| --- | --- |
| `MISTRAL_API_KEY` | مفتاح Mistral (إلزامي) |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | بيانات Twilio (إلزاميان) |
| `TWILIO_WHATSAPP_NUMBER` | رقم واتساب Twilio المرسل |
| `STAFF_WHATSAPP_NUMBER` | رقم موظف خدمة العملاء لاستلام التنبيهات |
| `BUSINESS_NAME` | اسم المركز في الردود |
| `MISTRAL_MODEL` | النموذج (الافتراضي `mistral-small-latest`) |
| `PUBLIC_URL` | الرابط العام للسيرفر (للتحقق من التوقيع) |
| `TWILIO_VALIDATE_SIGNATURE` | `false` فقط للتجربة المحلية |
