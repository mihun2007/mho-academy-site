const MESSAGE_LIMIT = 4096;
const PREFERRED_BREAK_WINDOW = 1024;
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function splitTelegramText(text) {
  if (typeof text !== 'string') throw new TypeError('Telegram message text must be a string.');
  if (text.length <= MESSAGE_LIMIT) return [text];

  const parts = [];
  let start = 0;
  let lastLineEnd = 0;
  let lastWordEnd = 0;

  function consume(segment, index) {
    const end = index + segment.length;
    if (end - start > MESSAGE_LIMIT) {
      // Keep enough space for the next whole grapheme before favoring an earlier break.
      const earliestBreak = Math.max(start + 1, end - MESSAGE_LIMIT, index - PREFERRED_BREAK_WINDOW);
      let split = index;
      if (lastLineEnd >= earliestBreak) split = lastLineEnd;
      else if (lastWordEnd >= earliestBreak) split = lastWordEnd;
      parts.push(text.slice(start, split));
      start = split;
    }
    if (/[\r\n\u2028\u2029]/u.test(segment)) lastLineEnd = end;
    else if (/\s/u.test(segment)) lastWordEnd = end;
  }

  for (const { segment, index } of graphemes.segment(text)) {
    if (segment.length <= MESSAGE_LIMIT) {
      consume(segment, index);
    } else {
      // A pathological grapheme can exceed the limit even though each code point fits.
      let offset = index;
      for (const codePoint of segment) {
        consume(codePoint, offset);
        offset += codePoint.length;
      }
    }
  }
  parts.push(text.slice(start));
  return parts;
}

module.exports = { splitTelegramText };
