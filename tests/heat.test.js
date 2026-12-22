import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHeat } from '../site/js/heat.js';
import { AFTERMATH_LINE, HEAT_LINES } from '../site/js/config.js';

test('each tap gets its own line and the last one melts the card down', () => {
  const heat = createHeat(['more', 'MORE', 'oh no']);
  assert.deepEqual(heat.tap(), { level: 1, ratio: 1 / 3, line: 'more', melted: false });
  assert.deepEqual(heat.tap(), { level: 2, ratio: 2 / 3, line: 'MORE', melted: false });
  assert.deepEqual(heat.tap(), { level: 3, ratio: 1, line: 'oh no', melted: true });
});

test('extra taps stay at the top, and cooling down allows another meltdown', () => {
  const heat = createHeat(['a', 'b']);
  [1, 2, 3].forEach(() => heat.tap());
  assert.equal(heat.tap().level, 2);
  heat.cool();
  assert.equal(heat.tap().level, 1);
});

test('the meltdown takes few enough taps to reach while someone is holding the phone out', () => {
  assert.ok(HEAT_LINES.length >= 5 && HEAT_LINES.length <= 8, String(HEAT_LINES.length));
  assert.equal(new Set(HEAT_LINES).size, HEAT_LINES.length);
});

test('every hint fits on one line of a narrow phone', () => {
  [...HEAT_LINES, AFTERMATH_LINE].forEach((line) => assert.ok(line.length <= 34, `${line} (${line.length})`));
});
