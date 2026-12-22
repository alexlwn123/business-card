import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_ASPECT, poseFor } from '../site/js/tilt.js';

const css = readFileSync(new URL('../site/css/card.css', import.meta.url), 'utf8');

test('a centred pose is flat with the light in the middle', () => {
  const { reach, ...pose } = poseFor({ nx: 0, ny: 0 });
  assert.deepEqual(pose, { rx: '0.00deg', ry: '0.00deg', mx: '0.500', my: '0.500' });
});

test('the card leans up to 16 degrees towards the pointer', () => {
  const { reach, ...pose } = poseFor({ nx: 1, ny: 1 });
  assert.deepEqual(pose, { rx: '-16.00deg', ry: '16.00deg', mx: '1.000', my: '1.000' });
});

test('the glare reaches the farthest corner, as a CSS radial-gradient does by default', () => {
  const corner = Math.hypot(1, 1 / CARD_ASPECT);
  assert.equal(poseFor({ nx: 1, ny: 1 }).reach, corner.toFixed(4));
  assert.equal(poseFor({ nx: -1, ny: 1 }).reach, corner.toFixed(4));
  assert.equal(poseFor({ nx: 0, ny: 0 }).reach, (corner / 2).toFixed(4));
});

test('tilt.js and card.css agree on the card shape and the resting pose', () => {
  assert.equal(Number(css.match(/aspect-ratio: ([\d.]+);\n\s*border-radius: var\(--radius\)/)[1]), CARD_ASPECT);
  assert.equal(css.match(/--reach: ([\d.]+);/)[1], poseFor({ nx: 0, ny: 0 }).reach);
});
