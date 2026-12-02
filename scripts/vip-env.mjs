// Vercel builds from a clean clone, so there is no private/ folder there. Instead the VIP key and
// details come from two production environment variables, and are written into private/ so the
// rest of the build runs exactly as it does locally:
//   VIP_KEY      the contents of private/vip.key
//   VIP_CONTACT  the contents of private/contact.json
// A production build without them fails: shipping with VIP mode off would break every Wallet pass.
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { isVipKey, parseVipDetails } from '../site/js/vip.js';
import { vipKeyFile, writePrivate } from './vip-key.mjs';

const isSet = (value) => typeof value === 'string' && value.trim() !== '';

function parseContact(raw) {
  let json;
  try {
    json = JSON.parse(raw);
  } catch {
    // V8's message quotes the input, which would print the private details in the build log.
    throw new Error('VIP_CONTACT is not valid JSON.');
  }
  try {
    parseVipDetails(json);
  } catch (error) {
    // Name the bad field but drop the value that follows the colon.
    throw new Error(`VIP_CONTACT: ${error.message.split(':')[0]}.`);
  }
  return json;
}

/** The secrets from the environment, or null when neither is set. */
function secretsFromEnv(env) {
  const hasKey = isSet(env.VIP_KEY);
  const hasContact = isSet(env.VIP_CONTACT);
  if (!hasKey && !hasContact) return null;
  if (!hasKey) throw new Error('VIP_KEY is missing: set both VIP_KEY and VIP_CONTACT, or neither.');
  if (!hasContact) throw new Error('VIP_CONTACT is missing: set both VIP_KEY and VIP_CONTACT, or neither.');

  const key = env.VIP_KEY.trim();
  if (!isVipKey(key)) throw new Error('VIP_KEY is not a valid VIP key (expected 22 base64url characters).');
  return { key, contact: parseContact(env.VIP_CONTACT) };
}

function sameJson(text, expected) {
  try {
    return isDeepStrictEqual(JSON.parse(text), expected);
  } catch {
    return false;
  }
}

function plannedFiles(privateDir, { key, contact }) {
  return [
    {
      name: 'VIP_KEY',
      file: vipKeyFile(privateDir),
      contents: `${key}\n`,
      matches: (text) => text.trim() === key,
    },
    {
      name: 'VIP_CONTACT',
      file: join(privateDir, 'contact.json'),
      contents: `${JSON.stringify(contact, null, 2)}\n`,
      matches: (text) => sameJson(text, contact),
    },
  ];
}

/** Never overwrite private/: it may hold the only copy of the key. */
async function assertNoConflicts(files) {
  for (const { name, file, matches } of files) {
    if (existsSync(file) && !matches(await readFile(file, 'utf8'))) {
      throw new Error(`${name} does not match ${file}. Unset ${name} or update it; refusing to overwrite the file.`);
    }
  }
}

/**
 * Writes private/vip.key and private/contact.json from VIP_KEY and VIP_CONTACT when they are set.
 * Throws when they are half set, malformed, disagree with private/, or are missing from a production build.
 */
export async function restoreVipFromEnv(privateDir, env = process.env) {
  const secrets = secretsFromEnv(env);
  if (!secrets) {
    if (env.VERCEL_ENV === 'production' && !existsSync(join(privateDir, 'contact.json'))) {
      throw new Error(
        'Production builds need the VIP_KEY and VIP_CONTACT environment variables. Without them VIP mode ' +
          'would switch off and every Wallet pass would stop unlocking. Run "pnpm vip:push" to set them.',
      );
    }
    return false;
  }

  const files = plannedFiles(privateDir, secrets);
  await assertNoConflicts(files);
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  for (const { file, contents } of files.filter(({ file }) => !existsSync(file))) {
    await writePrivate(file, contents);
  }
  return true;
}
