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

## الإعداد السريع (5 دقائق)

1. **انشر السيرفر بضغطة زر** (مجاني):

   [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/mstjabalsbhy51-stack/center-of-beauty)

   سيسألك Render عن المتغيرات التي تحتاج قيماً (المفاتيح أدناه) — املأها في نفس الصفحة، وبعد النشر ضع رابط الخدمة في `PUBLIC_URL` (مثال: `https://whatsapp-ai-bot.onrender.com`).

2. **مفتاح Mistral**: [console.mistral.ai](https://console.mistral.ai) -> API Keys -> Create new key (الخطة المجانية Experiment تكفي)، وضعه في `MISTRAL_API_KEY`.
3. **Twilio**: أنشئ حساباً في [console.twilio.com](https://console.twilio.com)، وفعّل WhatsApp Sandbox من Messaging > Try it out > Send a WhatsApp message. خذ من الصفحة: Account SID، Auth Token، ورقم واتساب Sandbox (`+14155238886`)، وضعها في المتغيرات.
4. **رقم الموظف**: ضع رقم موظف خدمة العملاء مع رمز الدولة في `STAFF_WHATSAPP_NUMBER` (مثال: `+9665XXXXXXXX`).
5. **عدّل** `business-info.txt` بمعلومات مركزك الحقيقية (الخدمات، الأسعار، أوقات العمل) — البوت لا يخترع معلومات غير موجودة فيها.
6. **اربط Twilio بالسيرفر**: من WhatsApp sandbox settings ضع في "When a message comes in" الرابط `https://<رابط-سيرفرك>/webhook` بالطريقة **POST**.
7. **جرّب**: من واتسابك أرسل `join <كود-الـsandbox>` للرقم التجريبي، ثم "مرحبا، كم سعر قص الشعر؟" ثم "أريد موظف".

للإنتاج لاحقاً: فعّل رقم WhatsApp Business معتمد في Twilio (Messaging > Senders > WhatsApp senders) بدل الـ Sandbox.

## الإعداد اليدوي (بديل عن الزر)

```bash
npm install
cp .env.example .env
# افتح .env واملأ المفاتيح
npm start        # يعمل على http://localhost:3000
npm test
```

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
