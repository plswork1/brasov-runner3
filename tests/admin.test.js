import test from 'node:test';
import assert from 'node:assert/strict';
import { isAdmin } from '../src/logic/admin.js';
import { sanitizeSettings } from '../src/logic/save.js';

test('admin key: wrong names and passwords are refused, also without WebCrypto', async () => {
  for (const [user, pin] of [['', ''], ['admin', 'admin'], ['admin', '1234']]) assert.equal(await isAdmin(user, pin), false);
  assert.equal(await isAdmin('admin', 'admin', null), false);
});

test('settings: volumes are clamped and the switches only accept real booleans', () => {
  const s = sanitizeSettings({ musicVol: 400, sfxVol: -5, vibrate: false, battery: 'da', admin: 1 });
  assert.deepEqual([s.musicVol, s.sfxVol, s.vibrate, s.battery, s.admin], [100, 0, false, false, false]);
  assert.equal(sanitizeSettings({ musicVol: 35 }).musicVol, 35);
});
