import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanMarquee } from '../site/js/scan-time.js';
import { MARQUEE_TEXT } from '../site/js/config.js';

const at = (day, hour, minute = 0) => new Date(2026, 11, day, hour, minute); // 21 December 2026 is a Monday

test('the marquee says when the card was scanned, on a 12-hour clock', () => {
  assert.match(scanMarquee(at(21, 18, 33)), /SCANNED ON A MONDAY AT 6:33 PM/);
  assert.match(scanMarquee(at(22, 0, 5)), /TUESDAY AT 12:05 AM/);
  assert.match(scanMarquee(at(23, 12, 0)), /WEDNESDAY AT 12:00 PM/);
});

test('it has an opinion about every hour', () => {
  const remarks = Array.from({ length: 24 }, (_, hour) => scanMarquee(at(21, hour)).split('★')[2].trim());
  remarks.forEach((remark, hour) => assert.ok(remark.length > 5, `hour ${hour}`));
  assert.ok(new Set(remarks).size >= 5, 'the remarks change through the day');
  assert.match(remarks[2], /BED/);
});

test('weekends get their own remark, except in the middle of the night', () => {
  assert.match(scanMarquee(at(26, 15)), /SATURDAY\?/);
  assert.match(scanMarquee(at(27, 15)), /SUNDAY\?/);
  assert.match(scanMarquee(at(26, 2)), /BED/);
});

test('it is long enough to fill the strip and repeats cleanly', () => {
  Array.from({ length: 24 }, (_, hour) => scanMarquee(at(26, hour))).forEach((text) => {
    assert.ok(text.length >= MARQUEE_TEXT.length - 8, `${text.length}: ${text}`);
    assert.match(text, /^★ .* $/);
  });
});
