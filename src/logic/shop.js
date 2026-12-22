import { isDayKey } from './dates.js';

/**
 * The two stores. SHOWCASE is only a shop WINDOW: the packs look like adverts with prices in lei, but
 * nothing can be bought with real money. There is no payment code behind them and a tap only opens a
 * note that says so. What can really be bought costs coins, crowns, flakes or diamonds earned by playing.
 */
export const SHOWCASE = Object.freeze({
  runner: [
    { id:'rege', hero:true, tag:'OFERTA REGELUI', name:'Regele Brașovului', pitch:'Tot ce îți trebuie ca să fugi cu stil!', art:'crown', gives:{ coins:50000, crowns:50 }, lei:'39,99' },
    { id:'pumn', name:'Pumnul de bănuți', art:'pile', gives:{ coins:5000 }, lei:'4,99' },
    { id:'cufar', tag:'ALES DE URS', name:'Cufărul Tâmpei', art:'chest', gives:{ coins:30000, crowns:30 }, lei:'24,99' },
    { id:'comoara', tag:'MEGA', name:'Comoara Coroanei', art:'vault', gives:{ coins:120000, crowns:150 }, lei:'79,99' },
  ],
  winter: [
    { id:'campion', hero:true, tag:'OFERTA IERNII', name:'Start de campion', pitch:'Sania ta merită să strălucească!', art:'crown', gives:{ flakes:25000, diamonds:100 }, lei:'29,99' },
    { id:'punga', name:'Punga cu fulgi', art:'pile', gives:{ flakes:5000 }, lei:'4,99' },
    { id:'lada', tag:'ALES DE MOȘ', name:'Lada cu diamante', art:'chest', gives:{ diamonds:60 }, lei:'19,99' },
    { id:'sania', tag:'MEGA', name:'Sania plină', art:'vault', gives:{ flakes:250000, diamonds:400 }, lei:'89,99' },
  ],
});

/** Free present in the runner's store, once per local calendar day. */
export const DAILY_GIFT = Object.freeze({ coins:300 });
export const defaultShop = () => ({ gift:'' });
export const sanitizeShop = raw => ({ gift:isDayKey(raw?.gift) ? raw.gift : '' });
// Day keys compare as strings; a clock moved back never opens a second present.
export const shopGiftReady = (shop, today) => isDayKey(today) && today > shop.gift;
