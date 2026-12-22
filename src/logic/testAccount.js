import { COSMETICS, KINDS } from './cosmetics.js';
import { maxXp } from './battlepass.js';
import { newWinter, courseLength, PARTS, MAX_PART, TARGET, TRAILS, BOOSTS, MAX_BOOST, ZONE_LENGTH } from './winter.js';

/**
 * Prepared accounts for the TEST edition (`npm run test-edition`). Never part of the normal game.
 * Every action changes the save state in place; the result must survive `sanitizeState` unchanged.
 */
function routes(level, distance) {
  let total = distance;
  for (let i = 1; i < level; i++) total += courseLength(i);
  return { level, distance, total };
}

export const TEST_ACTIONS = {
  all: { name:'Deblochează tot', note:'Bani, skinuri, pass și piese la maximum', run(state) {
    state.wallet = { coins:9_000_000, crowns:90_000 };
    for (const kind of KINDS) state.cosmetics.owned[kind] = COSMETICS[kind].map(item => item.id);
    state.pass.premium = true;
    state.pass.xp = maxXp();
    const w = Object.assign(state.winter, newWinter(), routes(32, 0), {
      open:true, flakes:50_000_000, diamonds:50_000, wheels:{ santa:TARGET, bradut:TARGET }, trails:Object.keys(TRAILS),
    });
    for (const id of Object.keys(PARTS)) w.parts[id] = MAX_PART;
    for (const id of Object.keys(BOOSTS)) w.boost[id] = MAX_BOOST;
  } },
  fresh: { name:'Eveniment de la zero', note:'Intrarea plătită, sanie de lemn, 0 fulgi', run(state) {
    Object.assign(state.winter, newWinter(), { open:true });
  } },
  zone: { name:'Zona următoare', note:'Sari 2,5 km pe pista polară', run({ winter:w }) {
    const next = (Math.floor(w.distance / ZONE_LENGTH) + 1) * ZONE_LENGTH;
    Object.assign(w, routes(w.level, Math.min(next, courseLength(w.level) - 300)), { open:true });
  } },
  finish: { name:'Aproape de sosire', note:'300 m până la linia nivelului', run({ winter:w }) {
    Object.assign(w, routes(w.level, courseLength(w.level) - 300), { open:true });
  } },
  gift: { name:'Resetează cadourile', note:'Poți lua din nou cadourile zilnice', run(state) {
    state.shop.gift = state.winter.gift = '';
  } },
};
