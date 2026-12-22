import { cleanAmount, spend } from './economy.js';
import { unlock } from './cosmetics.js';

export const ENTRY = Object.freeze({ coins: 50000, crowns: 50 });
export const PILOTS = { santa: 'Moș Crăciun', bradut: 'Grinch' };
export const TARGET = 150;
export const DEER = [1000, 5000, 16000, 32000];
export const PARTS = {
  sling: ['Praștie', 'Mai multă viteză la lansare'],
  rails: ['Sanie', 'Alunecă mai mult pe zăpadă'],
  flakes: ['Multiplicator de fulgi', 'Fiecare fulg cules valorează mai mult'],
  lift: ['Motor stelar', 'Mai multă energie și viteză în zbor'],
  magnet: ['Magnet', 'Atrage fulgii și diamantele de mai departe'],
};
export const MAX_PART = 10;
// Parts are permanent. The very first launch pays for an upgrade, the last ranks cost hundreds of thousands.
export const PRICES = [25, 80, 240, 700, 2000, 6000, 17000, 45000, 120000, 300000];
export const GEM_PRICES = [3, 5, 8, 14, 24, 40, 70, 120, 200, 320];
export const FLAKE_VALUE = [1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20];
// The slingshot and the sleigh change material every second rank; rank 10 is the diamond one.
export const TIERS = {
  sling: ['Lemn', 'Bronz', 'Argint', 'Aur', 'Cristal', 'Diamant'],
  rails: ['Lemn vechi', 'Lemn lustruit', 'Clasică roșie', 'Argint', 'Aur', 'Diamant'],
};
// Winter store. Everything is paid with things earned by playing (never with real money).
export const TRAILS = {
  aur: { name:'Pulbere de aur', price:0, colors:[0xffce34,0xfff3a8] },
  aurora: { name:'Aurora', price:25, colors:[0x3dffb8,0x8f7bff] },
  foc: { name:'Foc de tabără', price:45, colors:[0xff5a1f,0xffd23f] },
  curcubeu: { name:'Curcubeu', price:80, colors:[0xff4f7b,0xffd23f,0x46e58b,0x4fb8ff,0xb57bff] },
};
export const BOOSTS = {
  rocket: { name:'Start turbo', desc:'+30% viteză la lansare', price:3, count:3 },
  double: { name:'Fulgi dubli', desc:'Fiecare fulg valorează dublu', price:5, count:3 },
};
export const MAX_BOOST = 99;
const flakeValue = w => FLAKE_VALUE[w.parts.flakes];
export const DEALS = {
  pack: { name:'Sac cu fulgi', cost:() => ({ diamonds:5 }), gain:w => ({ flakes:200 * flakeValue(w) }) },
  coins: { name:'Fulgi pe bănuți', cost:() => ({ coins:1500 }), gain:w => ({ flakes:150 * flakeValue(w) }) },
  gems: { name:'5 diamante', cost:() => ({ flakes:5000 }), gain:() => ({ diamonds:5 }) },
};
export const giftOf = w => ({ flakes:150 * flakeValue(w), diamonds:3 });
// `today` is a local YYYY-MM-DD key; a clock moved back never opens a second gift.
export const giftReady = (w, today) => typeof today === 'string' && today > w.gift;
export const tierOf = rank => Math.floor(rank / 2);
export const ROUTES = ['Valea Aurorei', 'Fiordul de cristal', 'Pădurea de argint', 'Țara felinarelor', 'Piscul Nopții'];
const freshParts = () => ({ sling: 0, rails: 0, flakes: 0, lift: 0, magnet: 0 });
const cleanDistance = (v, max) => Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0;
export const routeName = level => ROUTES[(level - 1) % ROUTES.length];
export const courseLength = level => 60000 + Math.min(level - 1, 20) * 4000;
// The scenery and the sky change every few kilometres.
export const ZONE_LENGTH = 2500;
export const zoneAt = (level, x) => (level - 1 + Math.floor(x / ZONE_LENGTH)) % ROUTES.length;
// Saves made on the shorter 3.8 routes have no `map`; their position is scaled, so no checkpoint is lost.
const MAP = 2;
const oldLength = level => 60000 + Math.min(level - 1, 20) * 400;
export const checkpoints = level => [1,2,3,4].map(i => courseLength(level) * i / 4);
export const deerCount = w => DEER.filter(m => w.total >= m).length;
export const reached = (level, distance) => checkpoints(level).filter(m => distance >= m).length;
export const ornamentCount = w => (w.level - 1) * 10 + [0,2,4,6,10][reached(w.level, w.distance)]
  - w.wheels.santa - w.wheels.bradut;

// The current course cursor is the receipt for every checkpoint. Advancing the level
// is a separate action so a closed/reloaded finish screen cannot pay out twice.
export function newWinter() {
  return { map:MAP, open:false, pilot:'santa', level:1, distance:0, total:0, flakes:0, diamonds:0,
    parts:freshParts(), wheels:{ santa:0, bradut:0 },
    boost:{ rocket:0, double:0 }, trail:'aur', trails:['aur'], gift:'', best:0 };
}

export function sanitizeWinter(raw) {
  const w = newWinter();
  if (raw?.open !== true) return w;
  w.open = true;
  if (Object.hasOwn(PILOTS, raw.pilot) && typeof raw.pilot === 'string') w.pilot = raw.pilot;
  w.level = cleanAmount(raw.level, 1e6) || 1;
  w.distance = raw.map === MAP ? cleanDistance(raw.distance, courseLength(w.level))
    : cleanDistance(raw.distance, oldLength(w.level)) / oldLength(w.level) * courseLength(w.level);
  w.total = Math.max(w.distance, cleanDistance(raw.total, 1e12));
  w.flakes = cleanAmount(raw.flakes, 1e9);
  w.diamonds = cleanAmount(raw.diamonds, 1e9);
  for (const id of Object.keys(PARTS)) w.parts[id] = cleanAmount(raw.parts?.[id], MAX_PART);
  for (const id of Object.keys(PILOTS)) w.wheels[id] = cleanAmount(raw.wheels?.[id], Math.min(TARGET, ornamentCount(w)));
  for (const id of Object.keys(BOOSTS)) w.boost[id] = cleanAmount(raw.boost?.[id], MAX_BOOST);
  if (Array.isArray(raw.trails)) w.trails = Object.keys(TRAILS).filter(id => id === 'aur' || raw.trails.includes(id));
  if (w.trails.includes(raw.trail)) w.trail = raw.trail;
  if (typeof raw.gift === 'string' && /^\d{4}-\d\d-\d\d$/.test(raw.gift)) w.gift = raw.gift;
  w.best = cleanDistance(raw.best, 1e6);
  return w;
}

const gain = (w, { flakes = 0, diamonds = 0 }) => {
  w.flakes = Math.min(1e9, w.flakes + flakes);
  w.diamonds = Math.min(1e9, w.diamonds + diamonds);
};

export function partPrice(w, key) {
  const rank = w.parts[key];
  if (!Object.hasOwn(PARTS, key) || rank >= MAX_PART) return null;
  const flakes = PRICES[rank];
  return w.flakes >= flakes ? { flakes } : { flakes, diamonds: GEM_PRICES[rank] };
}

// Mutations are committed by Meta, in the same profile/transaction as the normal wallet.
export function changeWinter(state, action) {
  const w = state.winter;
  const { type, id } = action;
  if (type === 'open') {
    if (w.open || !spend(state.wallet, ENTRY)) return false;
    w.open = true;
    return true;
  }
  if (!w.open) return false;
  if (type === 'pilot' && typeof id === 'string' && Object.hasOwn(PILOTS,id)) {
    w.pilot = id;
    return true;
  }
  if (type === 'wheel' && typeof id === 'string' && Object.hasOwn(PILOTS,id)) {
    const n = action.amount;
    if (![1,10].includes(n) || ornamentCount(w) < n || w.wheels[id] + n > TARGET) return false;
    w.wheels[id] += n;
    if (w.wheels[id] === TARGET) unlock(state.cosmetics,'boy',id);
    return true;
  }
  if (type === 'gift') {
    if (!giftReady(w, action.today)) return false;
    w.gift = action.today;
    gain(w, giftOf(w));
    return true;
  }
  if (type === 'deal' && typeof id === 'string' && Object.hasOwn(DEALS,id)) {
    const { coins, flakes = 0, diamonds = 0 } = DEALS[id].cost(w);
    if (w.flakes < flakes || w.diamonds < diamonds || (coins && !spend(state.wallet, { coins }))) return false;
    w.flakes -= flakes;
    w.diamonds -= diamonds;
    gain(w, DEALS[id].gain(w));
    return true;
  }
  if (type === 'boost' && typeof id === 'string' && Object.hasOwn(BOOSTS,id)) {
    const { price, count } = BOOSTS[id];
    if (w.diamonds < price || w.boost[id] + count > MAX_BOOST) return false;
    w.diamonds -= price;
    w.boost[id] += count;
    return true;
  }
  if (type === 'trail' && typeof id === 'string' && Object.hasOwn(TRAILS,id)) {
    if (!w.trails.includes(id)) {
      if (w.diamonds < TRAILS[id].price) return false;
      w.diamonds -= TRAILS[id].price;
      w.trails.push(id);
    } else if (w.trail === id) return false;
    w.trail = id;
    return true;
  }
  if (type === 'launch') {
    // One charge of every booster in the bag goes with this launch.
    let used = false;
    for (const key of Object.keys(BOOSTS)) if (w.boost[key] > 0) { w.boost[key]--; used = true; }
    return used;
  }
  if (type === 'best') {
    const best = cleanDistance(action.meters, 1e6);
    if (best <= w.best) return false;
    w.best = best;
    return true;
  }
  if (type === 'next' && w.distance === courseLength(w.level)) {
    w.level++;
    w.distance = 0;
    return true;
  }
  if (w.distance === courseLength(w.level)) return false;
  if (type === 'upgrade') {
    const cost = partPrice(w,id);
    if (!cost || action.rank !== w.parts[id]) return false;
    const currency = cost.diamonds ? 'diamonds' : 'flakes';
    if (currency !== action.currency || w[currency] < cost[currency]) return false;
    w[currency] -= cost[currency];
    w.parts[id]++;
    return true;
  }
  if (type === 'progress' && action.level === w.level && action.from === w.distance) {
    const end = cleanDistance(action.to, courseLength(w.level));
    if (end <= w.distance) return false;
    w.flakes = Math.min(1e9, w.flakes + cleanAmount(action.flakes));
    w.diamonds = Math.min(1e9, w.diamonds + cleanAmount(action.diamonds));
    w.total = Math.min(1e12, w.total + (end - w.distance));
    w.distance = end;
    return true;
  }
  return false;
}
