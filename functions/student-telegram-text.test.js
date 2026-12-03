const assert = require('node:assert/strict');
const { test } = require('node:test');
const { splitTelegramText } = require('./student-telegram-text');

function assertLossless(text) {
  const parts = splitTelegramText(text);
  assert.equal(parts.join(''), text);
  assert.ok(parts.every(part => part.length > 0 && part.length <= 4096));
  assert.ok(parts.every(part => part.isWellFormed()));
  return parts;
}

test('short and exactly full messages retain all original text', () => {
  for (const text of ['', '  Bună!\nПривет! 👋\n', '🎵'.repeat(2048)]) {
    assert.deepEqual(splitTelegramText(text), [text]);
  }
});

test('a nearby line break takes precedence over spaces and preserves CRLF', () => {
  const firstLine = `${'x'.repeat(3700)}\r\n`;
  const parts = assertLossless(firstLine + 'cuvânt '.repeat(100));
  assert.equal(parts[0], firstLine);
});

test('a nearby space keeps the next word in one chunk', () => {
  const beforeWord = `${'x'.repeat(3800)} cuvânt `;
  assert.equal(assertLossless(beforeWord + 'y'.repeat(500))[0], beforeWord);
});

test('long uninterrupted Unicode text retains whole emoji clusters', () => {
  const emoji = '👩🏽‍💻';
  const parts = assertLossless(emoji.repeat(1500));
  assert.ok(parts.every(part => part.length % emoji.length === 0));
});

test('large Unicode clusters take priority over earlier breaks and fall back safely if oversized', () => {
  const largeGrapheme = `a${'\u0301'.repeat(4000)}`;
  const line = `${'x'.repeat(3400)}\n${'x'.repeat(400)}`;
  assert.deepEqual(assertLossless(line + largeGrapheme), [line, largeGrapheme]);

  const oversizedGrapheme = `🙂${'\u0301'.repeat(4500)}`;
  assert.equal(assertLossless(oversizedGrapheme).length, 2);
});
