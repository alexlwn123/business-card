// The bone card is plain HTML, so check that it says the same as the config and the Wallet pass.
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { showTaste } from '../site/js/taste.js';
import { PASS_COPY, PASS_NOTE } from '../wallet/config.js';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const scene = html.slice(html.indexOf('id="taste"'));

test('the bone card carries the same copy as the Wallet pass', () => {
  ['topLeft', 'firm', 'name', 'title', 'bottomLeft', 'bottomRight'].forEach((key) =>
    assert.ok(scene.includes(`>${PASS_COPY[key]}<`), `${key}: ${PASS_COPY[key]}`),
  );
});

test('the quote matches the note on the back of the pass', () => {
  const quote = [...scene.matchAll(/<p class="taste__line">([^<]+)<\/p>/g)].map(([, line]) => line).join(' ');
  assert.equal(quote, PASS_NOTE);
});

let root;
let overlay;

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const classes = new Set();
  root = { classes, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } };
  overlay = Object.assign(new EventTarget(), { hidden: true, focused: 0, focus() { this.focused += 1; } });
});

afterEach(() => mock.timers.reset());

const press = (key) => overlay.dispatchEvent(Object.assign(new Event('keydown'), { key }));

function show() {
  const state = { closed: false };
  const closed = showTaste(overlay, root).then(() => Object.assign(state, { closed: true }));
  return { state, closed };
}

test('the page goes dark first, then the card comes up and takes focus', () => {
  show();
  assert.ok(root.classes.has('is-dark'));
  assert.equal(overlay.hidden, true);
  mock.timers.tick(900);
  assert.equal(overlay.hidden, false);
  assert.equal(overlay.focused, 1);
});

test('taps left over from the frenzy do not dismiss it; a later tap does', async () => {
  const { state, closed } = show();
  mock.timers.tick(1000);
  overlay.dispatchEvent(new Event('click'));
  assert.equal(overlay.hidden, false);
  mock.timers.tick(1800);
  overlay.dispatchEvent(new Event('click'));
  await closed;
  assert.equal(state.closed, true);
  assert.equal(overlay.hidden, true);
  assert.equal(root.classes.has('is-dark'), false);
});

test('Escape and Enter close it from the keyboard, other keys do not', async () => {
  const { closed } = show();
  mock.timers.tick(3000);
  press('a');
  assert.equal(overlay.hidden, false);
  press('Escape');
  await closed;
  assert.equal(overlay.hidden, true);
  const second = show();
  mock.timers.tick(3000);
  press('Enter');
  await second.closed;
});
