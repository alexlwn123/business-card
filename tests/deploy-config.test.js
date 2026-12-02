// Vercel builds the repo root on every push, so its config must point at site/ and keep secrets out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
