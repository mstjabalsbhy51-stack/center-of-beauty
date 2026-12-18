const test = require('node:test');
const assert = require('node:assert');
const {
  wantsHuman,
  wantsBotBack,
  buildSystemPrompt,
  createConversationStore,
  FALLBACK_REPLY,
} = require('../bot');

test('wantsHuman detects Arabic human-request keywords', () => {
  assert.equal(wantsHuman('أريد التحدث مع موظف'), true);
  assert.equal(wantsHuman('ابغى انسان اكلمه'), true);
  assert.equal(wantsHuman('ممكن خدمة العملاء؟'), true);
  assert.equal(wantsHuman('عندي سؤال عن الأسعار'), false);
  assert.equal(wantsHuman(''), false);
  assert.equal(wantsHuman(null), false);
});

test('wantsBotBack detects resume phrase', () => {
  assert.equal(wantsBotBack('عودة للبوت'), true);
  assert.equal(wantsBotBack('أبغى إلغاء التحويل'), true);
  assert.equal(wantsBotBack('وش أسعاركم'), false);
});

test('buildSystemPrompt includes business name and info, forbids invention', () => {
  const prompt = buildSystemPrompt({
    businessName: 'Center of Beauty',
    businessInfo: 'قص شعر: 50 ريال',
  });
  assert.match(prompt, /Center of Beauty/);
  assert.match(prompt, /قص شعر: 50 ريال/);
  assert.match(prompt, /لا تخترع/);
  const empty = buildSystemPrompt({ businessName: 'X', businessInfo: '' });
  assert.ok(!empty.includes('معلومات المركز:'));
});

test('conversation store expires by TTL and resets', () => {
  const store = createConversationStore({ ttlMs: 1000 });
  const conversation = store.getOrCreate('+966500000000');
  conversation.messages.push({ role: 'user', content: 'مرحبا' });
  assert.equal(store.get('+966500000000').messages.length, 1);
  conversation.lastSeen = Date.now() - 2000;
  assert.equal(store.get('+966500000000'), null);
  const fresh = store.getOrCreate('+966500000000');
  assert.equal(fresh.escalated, false);
  assert.equal(fresh.messages.length, 0);
});

test('fallback reply mentions escalation path', () => {
  assert.match(FALLBACK_REPLY, /موظف/);
});
