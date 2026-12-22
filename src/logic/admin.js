/**
 * Admin key of the settings screen: unlocks everything in the CURRENT profile (see testAccount.js).
 * Only a slow hash is stored, never the user name or the password: this code is public. It is a
 * convenience for the owner, not real security, since every player's save lives on his own device.
 */
const HASH = '7a9fab166b4f36d63a05444ba67002a6aa5ed1a93b11fc46299d32adc90ed4bb';

/** @returns {Promise<boolean>} true for the right user name (any case) and password */
export async function isAdmin(user, password, subtle = globalThis.crypto?.subtle) {
  if (!subtle) return false;
  const bytes = (text) => new TextEncoder().encode(text);
  const key = await subtle.importKey('raw', bytes(`${String(user).trim().toLowerCase()}:${password}`), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes('brasov-runner/admin'), iterations: 200_000 }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('') === HASH;
}
