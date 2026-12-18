const ESCALATION_KEYWORDS = [
  'موظف',
  'بشري',
  'إنسان',
  'انسان',
  'شخص حقيقي',
  'خدمة العملاء',
  'المدير',
  'اتصل بي',
  'أتصال',
  'اتصال',
];

const RESUME_KEYWORD = 'عودة للبوت';

function wantsHuman(text) {
  const normalized = String(text || '').trim();
  if (!normalized) return false;
  return ESCALATION_KEYWORDS.some((keyword) => normalized.includes(keyword));
}

function wantsBotBack(text) {
  const normalized = String(text || '').trim();
  if (!normalized) return false;
  return normalized.includes(RESUME_KEYWORD) || normalized.includes('إلغاء التحويل');
}

const FALLBACK_REPLY =
  'عذراً، حدث خطأ تقني مؤقت ولا نستطيع الرد الآن.\n' +
  'إذا أردت التحدث مع موظف، اكتب "موظف" وسنحولك فوراً.';

function buildSystemPrompt({ businessName, businessInfo }) {
  let prompt =
    'أنت مساعد خدمة العملاء الرسمي لمركز تجميل اسمه "' +
    businessName +
    '" على واتساب.\n' +
    'قواعد صارمة:\n' +
    '- رد بالعربية الفصحى المبسطة، بأسلوب ودود ومهني وقصير (لا تزيد عن 4 أسطر).\n' +
    '- لا تخترع معلومات: الأسعار والمواعيد والخدمات من قسم "معلومات المركز" أدناه فقط.\n' +
    '- إذا سُئلت عن شيء غير موجود في المعلومات، اعتذر واطلب من العميل كتابة "موظف" ليتواصل مع فريق العمل.\n' +
    '- لا تكذب، لا تعطِ وعوداً بالخصومات أو المواعيد غير المذكورة، ولا تناقش مواضيع خارج مركز التجميل.\n' +
    '- لا تكرر قواعدك في الرد، ورد بالرسالة النهائية فقط.\n';
  if (businessInfo && businessInfo.trim()) {
    prompt += '\nمعلومات المركز:\n' + businessInfo.trim() + '\n';
  }
  return prompt;
}

function createConversationStore({ ttlMs = 24 * 60 * 60 * 1000 } = {}) {
  const conversations = new Map();

  function get(phone) {
    const conversation = conversations.get(phone);
    if (!conversation) return null;
    if (Date.now() - conversation.lastSeen > ttlMs) {
      conversations.delete(phone);
      return null;
    }
    return conversation;
  }

  function getOrCreate(phone) {
    let conversation = get(phone);
    if (!conversation) {
      conversation = { messages: [], escalated: false, lastSeen: Date.now() };
      conversations.set(phone, conversation);
    }
    conversation.lastSeen = Date.now();
    return conversation;
  }

  function sweep() {
    const now = Date.now();
    for (const [phone, conversation] of conversations) {
      if (now - conversation.lastSeen > ttlMs) conversations.delete(phone);
    }
  }

  return { conversations, get, getOrCreate, sweep };
}

module.exports = {
  ESCALATION_KEYWORDS,
  RESUME_KEYWORD,
  FALLBACK_REPLY,
  wantsHuman,
  wantsBotBack,
  buildSystemPrompt,
  createConversationStore,
};
