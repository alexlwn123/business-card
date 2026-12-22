import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTicker } from '../site/js/ticker.js';

/** Steps taken over some seconds on a display that draws at a steady rate. */
function stepsAt(hz, seconds = 10) {
  const ticker = createTicker();
  return Array.from({ length: hz * seconds }, (_, i) => ticker.steps((i * 1000) / hz)).reduce((sum, n) => sum + n, 0);
}

test('motion runs at the same speed on every display', () => {
  [20, 30, 60, 75, 90, 120, 144].forEach((hz) => {
    const steps = stepsAt(hz);
    assert.ok(Math.abs(steps - 600) <= 4, `${hz} Hz took ${steps} steps in 10 s, expected about 600`);
  });
});

test('a 60 Hz display takes exactly one step per frame, even with jittery timestamps', () => {
  const ticker = createTicker();
  const jitter = [0, 0.8, -0.9, 0.4, -0.3, 1.1, -1];
  const steps = Array.from({ length: 300 }, (_, i) => ticker.steps(1000 + (i * 1000) / 60 + jitter[i % jitter.length]));
  assert.deepEqual([...new Set(steps)], [1]);
});

test('a 120 Hz display skips every other frame', () => {
  const ticker = createTicker();
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => ticker.steps((i * 1000) / 120)), [1, 0, 1, 0, 1, 0]);
});

test('coming back to a hidden tab does not fast-forward', () => {
  const ticker = createTicker();
  ticker.steps(0);
  assert.ok(ticker.steps(60_000) <= 4);
  assert.equal(ticker.steps(60_000 + 1000 / 60), 1, 'the backlog is dropped');
});

test('reset starts over with a single step', () => {
  const ticker = createTicker();
  ticker.steps(0);
  ticker.reset();
  assert.equal(ticker.steps(5000), 1);
});
