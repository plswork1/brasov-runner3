import test from 'node:test';
import assert from 'node:assert/strict';
import { Meta } from '../src/logic/meta.js';
import { createSaveStore, GUEST, profileOf } from '../src/logic/save.js';
import { courseLength, ENTRY, MAX_PART, ornamentCount, partPrice } from '../src/logic/winter.js';
import { Flight } from '../src/logic/sleigh.js';

// Each call to load() represents a new tab reading the same device's save.
function device() {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
  };
  const now = () => new Date(2026, 11, 21, 12);
  return () => new Meta({ store: createSaveStore({ storage, now }), now });
}

function enter(load) {
  const meta = load();
  meta.bank(ENTRY);
  assert.equal(meta.winterAction({ type: 'open' }), true);
  return meta;
}

function progress(meta, to, flakes = 0, diamonds = 0) {
  const { level, distance: from } = meta.winter;
  assert.equal(meta.winterAction({ type: 'progress', level, from, to, flakes, diamonds }), true);
}

test('polar: a relaunch cannot collect the same flake twice within the last metre', () => {
  const load = device();
  const meta = enter(load);
  const flight = new Flight(meta.winter, 1);
  // Stop within the same metre as the last flake: rounding the distance down would replay it.
  let last;
  while (!last && !flight.done) {
    const target = flight.items.find(item => item.kind === 'flake' && item.x > flight.x);
    flight.aim = target.z;
    flight.advance(1 / 120, target.y > flight.y + 1.5, (kind, item) => {
      if (kind === 'flake') last = item;
    });
  }
  assert.ok(last);
  progress(meta, flight.x, flight.flakes, flight.diamonds);
  const saved = load().winter;
  const next = new Flight(saved, 1);
  assert.equal(next.from, flight.x);
  assert.equal(saved.total, flight.x);
  assert.equal(next.items.some(item => item.x <= last.x), false);
  assert.equal(saved.flakes, flight.flakes);
});

test('polar: a sub-metre save just before the finish cannot replay a pickup or skip the finish', () => {
  const load = device();
  const meta = enter(load);
  const end = courseLength(1);
  progress(meta, end - .75);
  const other = load();
  progress(meta, end - .25, 1);
  assert.equal(other.winterAction({ type: 'progress', level: 1, from: end - .75, to: end, flakes: 1 }), false);
  assert.equal(other.winter.distance, end - .25);
  assert.equal(other.winter.flakes, 1);
  assert.equal(ornamentCount(other.winter), 6);
  const flight = new Flight(other.winter, 1);
  flight.advance(1, false);
  assert.equal(flight.done, true);
  progress(other, flight.x);
  assert.equal(load().winter.total, end);
  assert.equal(ornamentCount(load().winter), 10);
});

test('polar: max upgrades stay on the next route, stale progress with the same starting distance is rejected', () => {
  const load = device();
  const meta = enter(load);
  progress(meta, 5000, 1000000);
  const buy = { type: 'upgrade', id: 'rails', currency: 'flakes' };
  for (let rank = 0; rank < MAX_PART; rank++) assert.equal(meta.winterAction({ ...buy, rank }), true);
  const balance = meta.winter.flakes;
  assert.equal(partPrice(meta.winter, 'rails'), null);
  assert.equal(meta.winterAction({ ...buy, rank: MAX_PART }), false);
  progress(meta, courseLength(1));
  assert.equal(load().winter.parts.rails, MAX_PART);
  assert.equal(meta.winterAction({ type: 'next' }), true);
  assert.equal(meta.winterAction({ type: 'progress', level: 1, from: 0, to: 5000, flakes: 10000 }), false);
  const w = load().winter;
  assert.deepEqual([w.parts.rails, w.flakes, w.distance], [MAX_PART, balance, 0]);
});

test('polar: each runner outfit stays locked at 149 and unlocks permanently at 150, without overspending', () => {
  const load = device();
  const meta = enter(load);
  // A pre-existing save with 31 completed routes, 298 spent and 12 still available.
  meta.store.update(({ winter }) => {
    winter.level = 32;
    winter.total = Array.from({ length: 31 }, (_, i) => courseLength(i + 1)).reduce((a, b) => a + b);
    winter.wheels = { santa: 149, bradut: 149 };
  });
  for (const id of ['santa', 'bradut']) {
    const m = load();
    const before = ornamentCount(m.winter);
    assert.ok(before >= 10);
    assert.equal(m.winter.wheels[id], 149);
    assert.equal(m.winterAction({ type: 'wheel', id, amount: 10 }), false);
    assert.equal(m.equip('boy', id), false);
    assert.equal(m.winterAction({ type: 'wheel', id, amount: 1 }), true);
    assert.equal(ornamentCount(m.winter), before - 1);
    assert.equal(load().winter.wheels[id], 150);
    assert.equal(load().equip('boy', id), true);
  }
  assert.equal(ornamentCount(load().winter), 10);
});

test('polar: Santa and Grinch are free sleigh pilots after entry, without granting either runner outfit', () => {
  const load = device();
  const meta = enter(load);
  // The original save key for Grinch remains bradut.
  for (const id of ['bradut', 'santa']) {
    assert.deepEqual(meta.wallet, { coins: 0, crowns: 0 });
    assert.equal(meta.winterAction({ type: 'pilot', id }), true);
    const reloaded = load();
    assert.equal(reloaded.winter.pilot, id);
    assert.deepEqual(reloaded.wallet, { coins: 0, crowns: 0 });
    assert.deepEqual([reloaded.winter.flakes, reloaded.winter.diamonds, ornamentCount(reloaded.winter)], [0, 0, 0]);
    assert.equal(reloaded.equip('boy', id), false);
  }
});

test('polar: selecting a pilot persists per profile without granting the main game outfit', () => {
  const load = device();
  const meta = enter(load);
  assert.equal(meta.winterAction({ type: 'pilot', id: 'bradut' }), true);
  assert.equal(meta.winterAction({ type: 'pilot', id: 'unknown' }), false);
  assert.equal(load().winter.pilot, 'bradut');
  assert.equal(meta.equip('boy', 'bradut'), false);
  meta.store.switchProfile(profileOf('polar-test'));
  assert.equal(enter(load).winter.pilot, 'santa');
  meta.store.switchProfile(GUEST);
  assert.equal(load().winter.pilot, 'bradut');
});
