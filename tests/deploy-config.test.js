// Vercel builds the repo root on every push, so its config must point at site/ and keep secrets out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const vercel = JSON.parse(readFileSync(root('vercel.json'), 'utf8'));
const ignored = readFileSync(root('.vercelignore'), 'utf8').split('\n').map((line) => line.trim());

test('Vercel runs the build and serves site/', () => {
  assert.equal(vercel.buildCommand, 'pnpm build');
  assert.equal(vercel.outputDirectory, 'site');
  assert.ok(!existsSync(root('site/vercel.json')), 'a vercel.json inside site/ would be ignored, then served publicly');
});

test('the security headers apply to every page', () => {
  const everything = vercel.headers.find(({ source }) => source === '/(.*)');
  const names = everything.headers.map(({ key }) => key);
  assert.ok(names.includes('Content-Security-Policy'));
  assert.ok(names.includes('X-Content-Type-Options'));
});

test('CLI deploys never upload the private folder, signing certs or a stale VIP build', () => {
  for (const path of ['private/', 'wallet/certs/', 'out/', 'site/vip/']) {
    assert.ok(ignored.includes(path), `.vercelignore is missing ${path}`);
  }
});

test('the security policy only allows this site: fonts and styles are self-hosted', () => {
  const everything = vercel.headers.find(({ source }) => source === '/(.*)');
  const policy = everything.headers.find(({ key }) => key === 'Content-Security-Policy').value;
  assert.match(policy, /font-src 'self'(;|$)/);
  assert.doesNotMatch(policy, /https?:/);
});

test('fonts are cached for good, since their file names carry the version', () => {
  const fonts = vercel.headers.find(({ source }) => source === '/fonts/(.*)');
  assert.deepEqual(fonts.headers, [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
  readdirSync(root('site/fonts')).forEach((file) => assert.match(file, /-v\d+-/, file));
});
