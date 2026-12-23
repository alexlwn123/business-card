// The page opens on phones over venue wifi: nothing may wait on another company's server,
// and no script may be discovered late by chasing imports one round trip at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path/posix';

const site = (path) => new URL(`../site/${path}`, import.meta.url);
const read = (path) => readFileSync(site(path), 'utf8');
const html = read('index.html');
const tags = (name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map(([tag]) => tag);
const attribute = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const linksWithRel = (rel) => tags('link').filter((tag) => attribute(tag, 'rel') === rel);
const hrefs = (rel) => linksWithRel(rel).map((tag) => attribute(tag, 'href'));

const stylesheets = hrefs('stylesheet');
const fontUrls = stylesheets.flatMap((sheet) =>
  [...read(sheet).matchAll(/@font-face\s*{[^}]*?url\(['"]?([^'")]+)/g)].map(([, url]) => normalize(join(dirname(sheet), url))),
);

function importsOf(module, seen = new Set()) {
  const found = [...read(module).matchAll(/^(?:import|export)\b[^;]*?from '(\.[^']+)'/gm)].map(([, path]) =>
    normalize(join(dirname(module), path)),
  );
  return found.reduce((all, path) => (all.has(path) ? all : importsOf(path, new Set([...all, path]))), seen);
}

test('nothing the page loads comes from another host', () => {
  const loaded = [
    ...tags('script').map((tag) => attribute(tag, 'src')),
    ...['stylesheet', 'preload', 'modulepreload', 'preconnect'].flatMap(hrefs),
  ];
  assert.ok(loaded.length > 0);
  loaded.forEach((url) => assert.doesNotMatch(url, /^(https?:)?\/\//, url));
  stylesheets.forEach((sheet) => assert.doesNotMatch(read(sheet), /url\(['"]?(https?:)?\/\//, sheet));
});

test('every module is preloaded, so scripts do not arrive one import level at a time', () => {
  const entries = tags('script').filter((tag) => attribute(tag, 'type') === 'module').map((tag) => attribute(tag, 'src'));
  const needed = new Set(entries.flatMap((entry) => [...importsOf(entry)]));
  assert.ok(needed.has('js/phone.js'), 'follows imports of imports');
  assert.deepEqual([...hrefs('modulepreload')].sort(), [...needed].sort());
});

// Only the meltdown needs this one, so meltdown.js fetches it after the first tap on the card.
const LAZY_FONT = /eb-garamond/;

test('every font is self-hosted, and preloaded if the first screen needs it', () => {
  assert.equal(fontUrls.length, 3);
  fontUrls.forEach((url) => assert.ok(existsSync(site(url)), `${url} is missing`));
  const firstScreen = fontUrls.filter((url) => !LAZY_FONT.test(url));
  const preloads = linksWithRel('preload').filter((tag) => attribute(tag, 'as') === 'font');
  assert.deepEqual(preloads.map((tag) => attribute(tag, 'href')).sort(), [...firstScreen].sort());
  preloads.forEach((tag) => assert.match(tag, /\bcrossorigin\b/, 'without crossorigin the font downloads twice'));
});

test('every font family used in the CSS is declared', () => {
  const css = stylesheets.map(read).join('\n');
  const declared = [...css.matchAll(/@font-face\s*{[^}]*?font-family:\s*'([^']+)'/g)].map(([, family]) => family);
  const wanted = [...css.matchAll(/--font-[\w-]+:\s*'([^']+)'/g)].map(([, family]) => family);
  assert.deepEqual([...new Set(wanted)].sort(), declared.sort());
});
