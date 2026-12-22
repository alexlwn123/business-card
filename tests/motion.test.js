// One animation that repaints makes the browser redraw the page on every frame, however
// cheap the others are. Transforms, opacity and clip-path only move what is already drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const cssDir = new URL('../site/css/', import.meta.url);
const css = readdirSync(cssDir).map((file) => readFileSync(new URL(file, cssDir), 'utf8')).join('\n');
const CHEAP = Object.freeze(['transform', 'opacity', 'clip-path']);
const ONE_SHOT = Object.freeze(['boot-failsafe', 'crt-off', 'granted']); // boot screen only: gone once the card shows

const keyframes = [...css.matchAll(/@keyframes ([\w-]+)\s*{((?:[^{}]*{[^{}]*})*)\s*}/g)].map(([, name, body]) => ({
  name,
  properties: [...new Set([...body.matchAll(/(?:^|[{;])\s*([\w-]+)\s*:/g)].map(([, property]) => property))],
}));

test('looping animations never repaint', () => {
  assert.equal(keyframes.length, css.match(/@keyframes/g).length, 'every @keyframes block was read');
  keyframes
    .filter(({ name }) => !ONE_SHOT.includes(name))
    .forEach(({ name, properties }) =>
      properties.forEach((property) => assert.ok(CHEAP.includes(property), `@keyframes ${name} animates ${property}`)),
    );
});

test('every animation name used in the CSS has keyframes', () => {
  const names = new Set(keyframes.map(({ name }) => name));
  const used = [...css.matchAll(/\banimation:\s*([^;]+);/g)].flatMap(([, value]) =>
    value.split(/,(?![^(]*\))/).map((part) => part.trim().split(/\s+/)[0]),
  );
  assert.ok(used.length > 10);
  used.forEach((name) => assert.ok(names.has(name), `${name} has no @keyframes`));
});
