import test from 'node:test';
import assert from 'node:assert/strict';
import { TEST_ACTIONS } from '../src/logic/testAccount.js';
import { defaultState, sanitizeState } from '../src/logic/save.js';
import { COSMETICS, KINDS } from '../src/logic/cosmetics.js';
import { ornamentCount } from '../src/logic/winter.js';

test('test edition: every prepared account is a valid save and "all" really unlocks everything', () => {
  const now = new Date(2026, 11, 22, 12);
  const state = defaultState(now);
  for (const id of ['all', 'zone', 'finish', 'gift', 'fresh', 'zone', 'finish', 'all']) {
    TEST_ACTIONS[id].run(state);
    assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(state)), now), JSON.parse(JSON.stringify(state)), id);
    assert.ok(state.winter.open && ornamentCount(state.winter) >= 0);
  }
  for (const kind of KINDS) assert.equal(state.cosmetics.owned[kind].length, COSMETICS[kind].length);
  assert.ok(state.pass.premium);
  assert.ok(Object.values(state.winter.parts).every(rank => rank === 10));
});
