import { PRICES, courseLength, deerCount, checkpoints, FLAKE_VALUE } from './winter.js';
import { mulberry32 } from './rng.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const STEP = 1 / 120;
const BLOCK = 128;
export const HALF = 5.6; // how far the sleigh can steer to each side
export const CEILING = 11;
export const PERFECT = .86; // the golden part of the power bar
export const chargePower = t => Math.min(1, .2 + .83 * (1 - Math.abs((t / 1.24) % 2 - 1)));
export const comboLevel = n => n >= 45 ? 3 : n >= 15 ? 2 : 1;
const COMBO_TIME = 1.7;
export const GIFT_FLAKES = 25;
export const FIRST_FLAKES = 2 * PRICES[0];

// Generate the same section at a given distance on every attempt. The forward cursor
// prevents farming items by banking and relaunching on the same spot.
// A section is one line of flakes that either hugs the snow or follows the arc of a ramp.
export function section(level, block) {
  const rand = mulberry32(level * 94003 + block * 4721);
  const x = block * BLOCK;
  const side = () => (rand() * 2 - 1) * (HALF - 1.2);
  const z0 = side(), z1 = side();
  const arc = block % 2 === 0;
  const height = arc ? 4.5 + 4 * rand() : 1.2;
  const prize = block % 5 === level % 5;
  const objects = [];
  const at = f => z0 + (z1 - z0) * (f * f * (3 - 2 * f));
  for (let i=0; i<14; i++) {
    const f = i / 13;
    objects.push({kind:prize && i===7 ? 'diamond' : 'flake', x:x+14+i*7.2, z:at(f), y:1.1 + (height - 1.1) * Math.sin(Math.PI * f)});
  }
  if (arc) objects.push({kind:'ramp', x:x+6, y:0, z:z0});
  objects.push({kind:'ring', x:x+121, y:1.8 + rand()*4.5, z:z1});
  if (block % 3 !== 0) {
    // Under an arc the ice is on the line of flakes (fly over it), else it stands beside the line.
    const z = at(.5);
    objects.push({kind:'ice', x:x+61, y:0, z:arc ? z : z + (z > 0 ? -3.6 : 3.6)});
  }
  if (block % 3 === 2) objects.push({kind:'gift', x:x+92, y:arc ? 1.1 : 4.6, z:-z1});
  return objects.sort((a,b) => a.x - b.x);
}

export class Flight {
  constructor(w, power, { rocket = false, double = false } = {}) {
    this.level = w.level;
    this.from = this.x = w.distance;
    this.finish = courseLength(w.level);
    this.first = !w.total;
    this.markers = checkpoints(w.level);
    this.deer = deerCount(w);
    const { sling, lift, magnet, rails } = w.parts;
    this.maxSpeed = 46 + 6 * sling + this.deer * 2.5;
    const p = clamp(power,0,1);
    this.perfect = p >= PERFECT;
    this.vx = this.topSpeed = this.maxSpeed * (.6 + .4 * p) * (this.perfect ? 1.08 : 1) * (rocket ? 1.3 : 1);
    this.vy = 6 + 5 * p;
    this.y = 1.15;
    this.z = this.vz = this.steer = 0;
    this.aim = null; // a wanted sideways position (touch), else `steer` in -1..1 (keys)
    this.tank = this.energy = 1.9 + .3 * lift;
    this.push = 5 + .55 * lift;
    this.stamina = 17 + .9 * rails + .9 * lift;
    this.friction = 3.7 - rails * .2;
    this.range = 1.75 + magnet * .42;
    this.flakeValue = FLAKE_VALUE[w.parts.flakes] * (double ? 2 : 1);
    this.time = this.flakes = this.diamonds = this.rings = this.hits = 0;
    this.picked = this.combo = this.bestCombo = this.comboTime = this.bonus = 0;
    this.thrust = this.done = false;
    this.flash = this.remainder = 0;
    this.boost = rocket ? 2.5 : 0;
    this.rocket = rocket;
    this.double = double;
    this.items = [];
    this.block = Math.floor(this.x / BLOCK);
    this.fill();
  }
  fill() {
    while (this.block * BLOCK < Math.min(this.finish, this.x + 230)) {
      for (const o of section(this.level,this.block++)) {
        if (o.x > this.from && o.x < this.finish && (o.kind !== 'ice' || o.x > this.from + 40)) this.items.push(o);
      }
    }
  }
  advance(dt, held, notify) {
    this.remainder += dt;
    while (!this.done && this.remainder + 1e-10 >= STEP) {
      this.step(held,notify);
      this.remainder -= STEP;
    }
  }
  step(held, notify) {
    const t = STEP;
    this.time += t;
    this.boost = Math.max(0,this.boost-t);
    this.flash = Math.max(0,this.flash-t);
    if (this.combo && (this.comboTime -= t) <= 0) this.combo = 0;

    const steer = this.aim === null ? this.steer : clamp((this.aim - this.z) * .9,-1,1);
    this.vz += (steer * (11 + this.vx * .05) - this.vz) * Math.min(1,9*t);
    this.z = clamp(this.z + this.vz*t,-HALF,HALF);
    if (Math.abs(this.z) === HALF) this.vz = 0;

    const cap = this.maxSpeed * 1.35;
    this.thrust = held && this.energy > 0;
    if (this.thrust) {
      this.energy = Math.max(0,this.energy-t);
      this.vy = this.y >= CEILING ? 0 : Math.min(11,this.vy + 46*t);
      if (this.vx < cap) this.vx += this.push*t;
    } else {
      this.vy = Math.max(-17,this.vy - 19*t);
    }
    const air = this.y > 0;
    this.y = clamp(this.y + this.vy*t, 0, CEILING);
    if (this.y === 0) {
      if (air && this.vy < -7) notify?.('land');
      this.vy = 0;
      this.energy = Math.min(this.tank, this.energy + (held ? .12 : .8)*t);
    }
    // Slower than a walk is boring: the drag grows at the end so a run finishes quickly.
    // The headwind also grows with time, otherwise ramps and rings would keep a good player going forever.
    const wind = 1 + (this.time / this.stamina) ** 2;
    const drag = (this.y > 0 ? 1.5 : this.friction) * (this.vx < 14 ? 2.6 : 1) * wind;
    this.vx -= drag * (this.boost ? .35 : 1) * t;
    const before = this.x;
    this.x = Math.min(this.finish, this.x + t*this.vx);
    this.fill();
    while (this.items.length && this.items[0].x < this.x-10) this.items.shift();
    for (const item of this.items) {
      if (item.x > this.x) break;
      if (item.used || item.x <= before) continue;
      item.used = true;
      if (!this.collect(item)) continue;
      item.collected = true;
      notify?.(item.kind,item);
    }
    if (this.vx <= 5 || this.x >= this.finish) {
      this.done = true;
      this.thrust = false;
      this.bonus = Math.floor((this.x - this.from) / 10) * this.flakeValue;
      // Even the clumsiest first launch pays for an upgrade.
      if (this.first) this.bonus = Math.max(this.bonus, FIRST_FLAKES - this.flakes);
      this.flakes += this.bonus;
    }
  }
  chain() {
    this.combo++;
    this.comboTime = COMBO_TIME;
    this.bestCombo = Math.max(this.bestCombo,this.combo);
  }
  collect(item) {
    const dy = Math.abs(this.y + 1 - item.y), dz = Math.abs(this.z - item.z);
    const cap = this.maxSpeed * 1.35;
    const near = Math.hypot(dy,dz);
    switch (item.kind) {
      case 'flake':
        if (near > this.range) return false;
        this.chain();
        this.picked++;
        this.flakes += this.flakeValue * comboLevel(this.combo);
        return true;
      case 'diamond':
        if (near > this.range + .3) return false;
        this.chain();
        this.diamonds++;
        return true;
      case 'gift':
        if (near > this.range + .5) return false;
        this.chain();
        this.flakes += GIFT_FLAKES * this.flakeValue;
        return true;
      case 'ring':
        if (near > 2.7) return false;
        this.chain();
        this.rings++;
        this.boost = Math.max(this.boost,.7);
        this.vx = Math.max(this.vx,Math.min(cap,this.vx + 5));
        this.energy = Math.min(this.tank,this.energy + .7);
        return true;
      case 'ramp':
        if (this.y > .9 || dz > 2.3) return false;
        this.vy = 13.5;
        this.boost = Math.max(this.boost,.45);
        this.vx = Math.max(this.vx,Math.min(cap,this.vx + 6));
        this.energy = Math.min(this.tank,this.energy + .3);
        return true;
      default: // ice
        if (this.y > 1.5 || dz > 1.5) return false;
        this.vx *= .82;
        this.vy = 5;
        this.combo = 0;
        this.hits++;
        this.flash = .38;
        return true;
    }
  }
}
