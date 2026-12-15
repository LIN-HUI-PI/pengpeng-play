import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../privacy.html', import.meta.url), 'utf8');

test('Contact is the support mailbox, not a personal address', () => {
  assert.ok(html.includes('support@neluun.app'));
  assert.ok(!/gmail\.com/i.test(html));
  assert.ok(html.includes('兩個工作天內回覆'));
});

test('Operator is named and the update date is current', () => {
  assert.match(html, /碰碰的樂園由林慧碧（台灣台南）營運/);
  assert.match(html, /最後更新：2026 年 12 月/);
});

test('English summary states the core facts', () => {
  const en = html.split('English summary.')[1].split('</p>')[0];
  for (const word of ['no personal data', 'no accounts', 'device only', 'no ads', 'microphone', 'Apple App Store or Google Play']) {
    assert.ok(en.includes(word), word);
  }
});

test('Core Chinese commitments are still present', () => {
  for (const text of ['不蒐集任何個人資料', '沒有廣告', '不會使用麥克風', '由 Apple App Store 或 Google Play 處理']) {
    assert.ok(html.includes(text), text);
  }
});
