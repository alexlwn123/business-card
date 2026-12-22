import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { runBoot } from '../site/js/boot.js';

const OPENING = Object.freeze(['one', 'two']);
const flush = () => new Promise((resolve) => setImmediate(resolve));

let rows;
let overlay;
let log;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.document = { createElement: () => ({}) };
  rows = [];
  overlay = new EventTarget();
  log = { append: (row) => rows.push(row) };
});

afterEach(() => {
  mock.timers.reset();
  delete globalThis.document;
});

function start(closing) {
  const state = { done: false };
  runBoot(overlay, log, { opening: OPENING, closing }).then(() => Object.assign(state, { done: true }));
  return state;
}

async function pass(ms) {
  mock.timers.tick(ms);
  await flush();
}

const texts = () => rows.map((row) => row.textContent);

test('the opening lines play while the closing lines are still being decided', async () => {
  const state = start(new Promise(() => {}));
  await pass(280);
  assert.deepEqual(texts(), ['one']);
  await pass(280);
  assert.deepEqual(texts(), ['one', 'two']);
  assert.equal(state.done, false);
});

test('the closing lines follow at the same pace and only the last one is big', async () => {
  const state = start(Promise.resolve(['three', 'GRANTED']));
  await pass(560);
  await pass(280);
  await pass(280);
  assert.deepEqual(texts(), ['one', 'two', 'three', 'GRANTED']);
  assert.deepEqual(rows.map((row) => row.className.includes('--final')), [false, false, false, true]);
  assert.equal(state.done, false, 'holds on the final line');
  await pass(420);
  assert.equal(state.done, true);
});

test('a tap skips straight to the end and prints nothing more', async () => {
  const state = start(Promise.resolve(['three']));
  await pass(280);
  overlay.dispatchEvent(new Event('pointerdown'));
  await flush();
  assert.equal(state.done, true);
  await pass(5000);
  assert.deepEqual(texts(), ['one']);
});

test('a tap while the closing lines are pending also stops them', async () => {
  let decide;
  const state = start(new Promise((resolve) => { decide = resolve; }));
  await pass(560);
  overlay.dispatchEvent(new Event('pointerdown'));
  decide(['three']);
  await pass(5000);
  assert.equal(state.done, true);
  assert.deepEqual(texts(), ['one', 'two']);
});
