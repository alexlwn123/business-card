import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { redactEvent, setupAnalytics, TRACKERS, withoutFragment } from '../site/js/analytics.js';

const KEY = 'abcdefghijklmnopqrstuv';
const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const scriptSrcs = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(([, src]) => src);

test('withoutFragment drops the #fragment and keeps the path and query', () => {
  assert.equal(withoutFragment(`https://qr.lwn.lol/#vip=${KEY}`), 'https://qr.lwn.lol/');
  assert.equal(withoutFragment('https://qr.lwn.lol/a?utm_source=card#x'), 'https://qr.lwn.lol/a?utm_source=card');
  assert.equal(withoutFragment('https://qr.lwn.lol/'), 'https://qr.lwn.lol/');
});

test('redactEvent strips the VIP key from the reported URL without touching the original', () => {
  const event = Object.freeze({ type: 'pageview', url: `https://qr.lwn.lol/#vip=${KEY}`, payload: { a: 1 } });
  const redacted = redactEvent(event);
  assert.deepEqual(redacted, { type: 'pageview', url: 'https://qr.lwn.lol/', payload: { a: 1 } });
  assert.notEqual(redacted, event);
});

test('redactEvent handles Speed Insights vitals the same way', () => {
  const vital = Object.freeze({ type: 'vital', url: `https://qr.lwn.lol/#vip=${KEY}`, route: undefined });
  assert.deepEqual(redactEvent(vital), { type: 'vital', url: 'https://qr.lwn.lol/', route: undefined });
});

test('redactEvent passes through events that carry no URL', () => {
  const event = Object.freeze({ type: 'event' });
  assert.equal(redactEvent(event), event);
});

test('the trackers are Web Analytics and Speed Insights, on their Vercel queues', () => {
  assert.deepEqual(TRACKERS, {
    analytics: { src: '/_vercel/insights/script.js', fn: 'va', queue: 'vaq' },
    speedInsights: { src: '/_vercel/speed-insights/script.js', fn: 'si', queue: 'siq' },
  });
});

test('setupAnalytics queues the hook for trackers that have not loaded yet', () => {
  const win = {};
  setupAnalytics(win);
  assert.equal(typeof win.va, 'function');
  assert.equal(typeof win.si, 'function');
  assert.deepEqual(win.vaq, [['beforeSend', redactEvent]]);
  assert.deepEqual(win.siq, [['beforeSend', redactEvent]]);
});

test('setupAnalytics keeps calls that were already queued', () => {
  const earlier = ['event', { name: 'earlier' }];
  const win = {};
  setupAnalytics(win);
  win.va(...earlier);
  assert.deepEqual(win.vaq, [['beforeSend', redactEvent], earlier]);
});

test('setupAnalytics hands the hook to trackers that are already running', () => {
  const calls = [];
  const win = { va: (...args) => calls.push(['va', ...args]), si: (...args) => calls.push(['si', ...args]) };
  setupAnalytics(win);
  assert.deepEqual(calls, [['va', 'beforeSend', redactEvent], ['si', 'beforeSend', redactEvent]]);
  assert.equal(win.vaq, undefined);
  assert.equal(win.siq, undefined);
});

test('index.html queues the hook before it loads either tracker', () => {
  assert.match(html, /<script type="module" src="js\/analytics-init\.js"><\/script>/);
  Object.values(TRACKERS).forEach(({ src }) => {
    assert.match(html, new RegExp(`<script defer src="${src}"></script>`));
    assert.ok(
      scriptSrcs.indexOf('js/analytics-init.js') < scriptSrcs.indexOf(src),
      `js/analytics-init.js must come before ${src}`,
    );
  });
});
