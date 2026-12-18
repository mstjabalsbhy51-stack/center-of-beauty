const express = require('express');
const twilio = require('twilio');
const {
  wantsHuman,
  wantsBotBack,
  buildSystemPrompt,
  createConversationStore,
  FALLBACK_REPLY,
} = require('./bot');

const PORT = process.env.PORT || 3000;
const BUSINESS_NAME = process.env.BUSINESS_NAME || 'Center of Beauty';
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const MISTRAL_MODEL = process.env.MISTRAL_MODEL || 'mistral-small-latest';
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const STAFF_WHATSAPP_NUMBER = process.env.STAFF_WHATSAPP_NUMBER;
const VALIDATE_SIGNATURE = process.env.TWILIO_VALIDATE_SIGNATURE !== 'false';
const MAX_HISTORY = 12;

const fs = require('fs');
const path = require('path');

function loadBusinessInfo() {
  const infoPath = path.join(__dirname, 'business-info.txt');
  try {
    return fs.readFileSync(infoPath, 'utf8');
  } catch {
    return '';
  }
}

const businessInfo = loadBusinessInfo();
const systemPrompt = buildSystemPrompt({ businessName: BUSINESS_NAME, businessInfo });
const store = createConversationStore();
setInterval(() => store.sweep(), 30 * 60 * 1000).unref();

const twilioClient =
  TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN) : null;

const app = express();
app.use(
  express.urlencoded({ extended: false, verify: (req, res, buf) => {
    req.rawBody = buf;
  } })
);

app.get('/', (req, res) => {
  res.json({ status: 'ok', business: BUSINESS_NAME });
});

async function askMistral(messages) {
  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + MISTRAL_API_KEY,
    },
    body: JSON.stringify({
      model: MISTRAL_MODEL,
      messages,
      temperature: 0.3,
      max_tokens: 500,
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error('Mistral API ' + response.status + ': ' + body.slice(0, 300));
  }
  const data = await response.json();
  const reply = data.choices && data.choices[0] && data.choices[0].message;
  return (reply && reply.content ? String(reply.content) : '').trim();
}

function twimlReply(text) {
  const Response = twilio.twiml.MessagingResponse;
  const twiml = new Response();
  twiml.message(text);
  return twiml.toString();
}

async function notifyStaff(customerPhone, customerText, history) {
  if (!twilioClient || !STAFF_WHATSAPP_NUMBER) {
    console.error('Staff notification skipped: missing Twilio client or STAFF_WHATSAPP_NUMBER');
    return;
  }
  const recent = history
    .slice(-6)
    .map((message) => (message.role === 'user' ? 'العميل: ' : 'البوت: ') + message.content)
    .join('\n');
  const text =
    '🔔 طلب تحويل لموظف بشري\n' +
    'العميل: ' +
    customerPhone +
    '\n' +
    'آخر رسالة: ' +
    customerText +
    '\n' +
    (recent ? '\nآخر جزء من المحادثة:\n' + recent : '');
  try {
    await twilioClient.messages.create({
      from: 'whatsapp:' + process.env.TWILIO_WHATSAPP_NUMBER,
      to: 'whatsapp:' + STAFF_WHATSAPP_NUMBER,
      body: text,
    });
  } catch (error) {
    console.error('Staff notification failed:', error.message);
  }
}

app.post('/webhook', async (req, res) => {
  if (VALIDATE_SIGNATURE) {
    const signature = req.headers['x-twilio-signature'] || '';
    const url = process.env.PUBLIC_URL || req.protocol + '://' + req.get('host') + req.originalUrl;
    const isValid = twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, url, req.body);
    if (!isValid) {
      console.error('Rejected webhook: invalid Twilio signature');
      return res.status(403).send('Invalid signature');
    }
  }

  const from = req.body.From;
  const text = (req.body.Body || '').trim();
  if (!from || !text) {
    return res.status(200).send(twimlReply('يرجى إرسال رسالة نصية.'));
  }

  console.log('Message from ' + from + ': ' + text);
  const conversation = store.getOrCreate(from);

  if (conversation.escalated) {
    if (wantsBotBack(text)) {
      conversation.escalated = false;
      conversation.messages = [];
      return res.status(200).send(twimlReply('تم! أنا هنا الآن، كيف أقدر أساعدك؟'));
    }
    await notifyStaff(from, text, conversation.messages);
    return res.status(200).send(twimlReply('موظفنا سيتواصل معك قريباً. 🙏'));
  }

  if (wantsHuman(text)) {
    conversation.escalated = true;
    conversation.messages.push({ role: 'user', content: text });
    await notifyStaff(from, text, conversation.messages);
    return res
      .status(200)
      .send(twimlReply('تم تحويلك لموظف من فريقنا، وسيتواصل معك قريباً. 🙏\nإذا أردت العودة للمساعد الآلي اكتب "عودة للبوت".'));
  }

  conversation.messages.push({ role: 'user', content: text });
  const trimmed = conversation.messages.slice(-MAX_HISTORY);

  try {
    const reply = await askMistral([
      { role: 'system', content: systemPrompt },
      ...trimmed,
    ]);
    conversation.messages.push({ role: 'assistant', content: reply });
    res.status(200).type('text/xml').send(twimlReply(reply || FALLBACK_REPLY));
  } catch (error) {
    console.error('Mistral call failed:', error.message);
    res.status(200).type('text/xml').send(twimlReply(FALLBACK_REPLY));
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log('WhatsApp bot for ' + BUSINESS_NAME + ' listening on port ' + PORT);
  });
}

module.exports = { app, askMistral, notifyStaff, store };
