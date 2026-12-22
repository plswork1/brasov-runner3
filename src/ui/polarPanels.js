import { PILOTS, PARTS, ENTRY, TARGET, MAX_PART, DEER, deerCount, checkpoints, courseLength, ornamentCount, partPrice, routeName, TIERS, tierOf, FLAKE_VALUE, TRAILS, BOOSTS, DEALS, giftOf, giftReady } from '../logic/winter.js';
import { canAfford } from '../logic/economy.js';
import { showcase } from './showcase.js';
import { portrait } from './portraits.js';

const art = {
  flakes: '<path d="M12 1V23 M2.5 6.5l19 11 M2.5 17.5l19-11 M9 3l3 3 3-3 M9 21l3-3 3 3 M2 10l4-1-1-4 M22 14l-4 1 1 4 M2 14l4 1-1 4 M22 10l-4-1 1-4" stroke="#90fbff" stroke-width="2.2" fill="none"/>',
  diamonds:'<path fill="#fa9cff" d="M1 8l5-6h12l5 6-11 14Z"/><path fill="#ad3aff" d="M1 8h22L12 22Z"/><path fill="#f3a5ff" d="M7 8h10l-5 14Z"/><path fill="white" d="M7 8l5-6 5 6Z"/>',
  globes:'<path stroke="#ffe46b" stroke-width="2" fill="none" d="M10 5V3a2 2 0 0 1 4 0v2"/><path fill="#ffca30" d="M8 4h8v4H8Z"/><circle cx="12" cy="14" r="9" fill="#fd2e54"/><path fill="#ffda50" d="M3 12l5 3 4-3 4 3 5-3v3l-5 3-4-3-4 3-5-3Z"/><circle cx="9" cy="10" r="2" fill="#fff"/>',
  back:'<path fill="none" stroke="white" stroke-width="3" d="M12 4l-8 8 8 8M4 12h16"/>',
  pause:'<path fill="white" d="M5 4h5v16H5ZM14 4h5v16h-5Z"/>',
  tools:'<path fill="#aeedff" d="M7 12a6 6 0 0 1-5-8l4 4 3-3-3-4a6 6 0 0 1 7 8l9 9a3 3 0 0 1-4 4Z"/><path stroke="#fff" stroke-width="3" d="M3 21L21 3"/>',
  shop:'<path fill="#fff2cf" d="M3 10h18v12H3Z"/><path fill="#8a4a1d" d="M6 14h5v8H6Z"/><path fill="#6fdcff" d="M14 14h5v4h-5Z"/><path fill="#ff4d5e" d="M3 2h18l3 7q-2 4-5 0-2 4-4 0-2 4-5 0-2 4-5 0-3 4-5 0Z"/><path fill="#fff" d="M8 2h3v7q-3 4-5 0ZM14 2h3l2 7q-2 4-4 0Z"/>',
  rocket:'<path fill="#fff" d="M12 1q7 6 4 16H8Q5 7 12 1Z"/><circle cx="12" cy="9" r="2.6" fill="#35c4ff"/><path fill="#ff3c56" d="M8 12l-5 6 5-1ZM16 12l5 6-5-1Z"/><path fill="#ffc52b" d="M9 18h6l-3 6Z"/>',
  double:'<circle cx="12" cy="12" r="11" fill="#7146e0"/><text x="12" y="17" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">×2</text>',
  gift:'<path fill="#e5284f" d="M2 9h20v13H2Z"/><path fill="#ff5873" d="M1 6h22v5H1Z"/><path fill="#ffd54a" d="M10 6h4v16h-4Z"/><path fill="none" stroke="#ffd54a" stroke-width="2.4" d="M12 6Q4 5 7 2t5 4q2-7 5-4t-5 4"/>',
  coins:'<circle cx="12" cy="13" r="10" fill="#d8850c"/><circle cx="12" cy="12" r="9.6" fill="#ffd34a"/><circle cx="12" cy="12" r="6" fill="none" stroke="#d8850c" stroke-width="1.8"/>',
  flag:'<path fill="white" d="M3 1h2v22H3ZM6 3h16v13H6Z"/><path fill="#18184d" d="M6 3h5v4H6Zm10 0h6v4h-6ZM11 7h5v5h-5ZM6 12h5v4H6Zm10 0h6v4h-6Z"/>',
};
export const icon = key => `<svg class="pi" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[key]}</svg>`;
export const number = n => Math.floor(n).toLocaleString('ro-RO');
// The entry is paid from the runner's wallet, so it shows the runner's own coin and crown.
const walletIcon = key => key==='coins' ? '<span class="coin-dot"></span>' : '<span class="crown-dot">👑</span>';
const avatar = id => portrait(id).outerHTML;
const smallName = id => id === 'santa' ? 'Moșul' : PILOTS[id];
const chip=(key,value)=>`<span class="p-chip" aria-label="${key==='flakes'?'Fulgi':key==='diamonds'?'Diamante':'Globuri'}">${icon(key)}<b data-total="${key}">${number(value)}</b></span>`;
const disabled = cond => cond?'disabled':'';
const action=(id,label,style='',off=false)=>{
  const name={back:'Înapoi',pause:'Pauză'}[id];
  return `<button data-p="${id}" class="p-btn ${style}" ${name?'aria-label="'+name+'"':''} ${disabled(off)}>${label}</button>`;
};
const panel=(html,style='')=>`<div class="p-veil ${style}"><section class="p-panel">${html}</section></div>`;
const close=()=>action('back','×','p-close');
const eyebrow = text => `<div class="p-brow">${text}</div>`;
export const title = '<div class="p-title"><span>EXPEDIȚIA</span> POLARĂ</div>';
const detail=(w)=>`Nivelul ${w.level} · ${routeName(w.level)}`;
function dial(w,id,large=false) {
  const count=w.wheels[id];
  const lit=Math.floor(count*10/TARGET);
  return `<span class="p-wheel ${id} ${large?'p-big':''}">
    <span class="p-lights">${Array.from({length:10},(_,i)=>`<i style="--i:${i}" class="${i<lit?'lit':''}"></i>`).join('')}</span>
    <span class="p-face">${avatar(id)}</span></span>`;
}
export function eventBadge(w) {
  return `<span class="p-duo">${dial(w,'santa')}${dial(w,'bradut')}</span><span class="p-link-label"><small>EVENIMENT</small>Expediția polară</span><strong>›</strong>`;
}
export function passGate(wallet) {
  const ready=canAfford(wallet,ENTRY);
  return panel(`${close()}${eyebrow('EVENIMENT DE IARNĂ')}
    ${title}<p>Moș Crăciun și Grinch sunt <b>gratuiți în eveniment</b>. Adună globuri ca să le deblochezi costumele în Brașov Runner.</p>
    <div class="p-prices">${Object.keys(ENTRY).map(key=>`<div>${walletIcon(key)}<strong>${number(ENTRY[key])}</strong>
      <small>${key==='coins'?'bănuți':'Coroane'}</small><b class="${wallet[key]>=ENTRY[key]?'enough':''}">Ai ${number(wallet[key])}</b></div>`).join('')}</div>
    ${action('open',ready?'DEBLOCHEAZĂ':'FONDURI INSUFICIENTE','p-yellow',!ready)}
    <p class="p-foot">Plătești o singură dată, cu bănuții și Coroanele adunate în Brașov Runner.</p>
    ${!ready?action('back','Înapoi la curse','p-text'):''}`,'p-gate');
}

function progress(w) {
  const finish = courseLength(w.level);
  return `<section class="p-course">
    <div class="p-row"><b>${detail(w)}</b><strong><span data-dist>${number(w.distance)}</span> / ${number(finish)} m</strong></div>
    <div class="p-track"><span style="width:${100*w.distance/finish}%"></span>
      ${checkpoints(w.level).map((m,i)=>`<i class="${w.distance>=m?'lit':''}" style="left:${25*(i+1)}%">${i===3?icon('flag'):i+1}</i>`).join('')}
    </div></section>`;
}
const canPay=(w,id)=>{const c=partPrice(w,id);return !!c&&(!c.diamonds||w.diamonds>=c.diamonds);};
function buyButton(w,key) {
  const p=partPrice(w,key);
  if(!p) return '<strong>MAX</strong>';
  const gems=p.diamonds;
  return action('buy-'+key,icon('flakes')+number(p.flakes)+(gems?'<small>sau '+icon('diamonds')+number(gems)+'</small>':''),gems?'p-gem':'p-blue',!canPay(w,key));
}
export function cabinPanel(w,playing,gift) {
  const n=deerCount(w);
  const keys=Object.keys(PILOTS);
  return `<div class="p-top">
    ${playing?action('pause',icon('pause'),'p-square'):action('back',icon('back'),'p-square')}
    ${progress(w)}
    <div class="p-bag">${chip('flakes',w.flakes)}${chip('diamonds',w.diamonds)}${chip('globes',ornamentCount(w))}</div>
    </div>
    ${playing?`<div class="p-lines"></div><div class="p-floats" aria-hidden="true"></div>
      <div class="p-gauge"><span data-gain>+0 m</span><div><b data-speed>0</b><small>km/h</small></div></div>
      <div class="p-combo" aria-hidden="true"><small>COMBO</small><b>0</b><span><i></i></span></div>
      <div class="p-fly"><div class="p-boostbar"><div><i></i></div></div>${action('hold','▲ &nbsp; ZBOARĂ','p-yellow')}
        <small>Glisează: virezi · Ține apăsat: zbori</small></div>`
    : `<div class="p-home">
      ${title}
      <div class="p-deer">${n} / 4 reni <em>${n<4?'Următorul în '+number(Math.ceil(DEER[n]-w.total))+' m':'Echipă completă'}</em></div>
      <button class="p-help" data-p="help">? &nbsp; Cum joc</button></div>
      <div class="p-dock"><span class="p-caption">COSTUME <br>BRAȘOV RUNNER</span>${keys.map(id=>`<button data-p="wheel-${id}" aria-label="Costum ${PILOTS[id]} pentru Brașov Runner">${dial(w,id)}<b>${smallName(id)}</b><small>${w.wheels[id]===TARGET?'Deblocat':number(w.wheels[id])+' / '+TARGET}</small></button>`).join('')}</div>
      <div class="p-bottom">
        <div class="p-pilots"><span class="p-caption">PILOȚI GRATUIȚI</span>${keys.map(id=>action('pilot-'+id,avatar(id)+smallName(id),w.pilot===id?'p-on':'')).join('')}</div>
        <div class="p-launch"><div class="p-meter"><i></i><b></b></div>
          ${action('hold','ȚINE ȘI LANSEAZĂ','p-yellow')}
          <small>Trage sania în jos sau ține apăsat pe Space</small></div>
        <div class="p-tools">${action('store',icon('shop')+'Magazin'+(gift?'<i></i>':''),'p-workshop p-market')}
        ${action('parts',icon('tools')+'Atelier'+(Object.keys(PARTS).some(id=>canPay(w,id))?'<i></i>':''),'p-workshop')}</div>
      </div>`}
      <div class="p-note" role="status"></div>`;
}

// What the next rank brings: the material of the slingshot / sleigh or the value of a flake.
function partNote(key,rank) {
  const more=rank<MAX_PART;
  if(key==='flakes') return `×${FLAKE_VALUE[rank]}${more?' → ×'+FLAKE_VALUE[rank+1]:''} pentru fiecare fulg`;
  const names=TIERS[key];
  if(!names) return '';
  const tier=tierOf(rank);
  return names[tier]+(tier<names.length-1?` → ${names[tier+1]} la rangul ${(tier+1)*2}`:'');
}

const plus=(key,value)=>`<span class="p-chip p-plus">${icon(key)}<b data-count="${value}" data-plus="+">+${number(value)}</b></span>`;
const hex=c=>'#'+c.toString(16).padStart(6,'0');
function store(w,wallet,today) {
  const gift=giftOf(w), ready=giftReady(w,today);
  const cost=c=>Object.entries(c).map(([k,v])=>icon(k)+number(v)).join(' ');
  const row=(art,name,desc,button)=>`<div class="p-ware">${art}<div><b>${name}</b><small>${desc}</small></div>${button}</div>`;
  return panel(`${close()}${eyebrow('EXPEDIȚIA POLARĂ')}<h2>Magazinul Nordului</h2>
    <div class="p-bag">${chip('flakes',w.flakes)}${chip('diamonds',w.diamonds)}<span class="p-chip" aria-label="Bănuți">${icon('coins')}<b>${number(wallet.coins)}</b></span></div>
    ${showcase('winter')}
    <div class="p-ware p-gift ${ready?'ready':''}">${icon('gift')}<div><b>Cadoul zilei</b><small>${number(gift.flakes)} fulgi + ${gift.diamonds} diamante, gratuit</small></div>
      ${action('gift',ready?'IA CADOUL':'Luat ✓','p-yellow',!ready)}</div>
    <h3>Boostere</h3>
    ${Object.entries(BOOSTS).map(([k,b])=>row(icon(k),`${b.name} <em>ai ${w.boost[k]}</em>`,`${b.desc} · pentru ${b.count} lansări`,action('boost-'+k,cost({diamonds:b.price}),'p-gem',w.diamonds<b.price))).join('')}
    <h3>Dâre de lumină</h3><div class="p-trails">
    ${Object.entries(TRAILS).map(([k,t])=>{const own=w.trails.includes(k),on=w.trail===k;
      return `<div class="p-trail ${on?'on':''}"><span style="--trail:linear-gradient(90deg,transparent,${(t.colors.length>1?t.colors:[t.colors[0],t.colors[0]]).map(hex).join(',')})"></span><b>${t.name}</b>${action('trail-'+k,on?'Activă ✓':own?'Folosește':cost({diamonds:t.price}),own?'p-blue':'p-gem',on||(!own&&w.diamonds<t.price))}</div>`;}).join('')}</div>
    <h3>Schimburi</h3>
    ${Object.entries(DEALS).map(([k,d])=>{const c=d.cost(w), g=d.gain(w), have={...wallet,flakes:w.flakes,diamonds:w.diamonds};
      return row(icon(Object.keys(g)[0]),d.name,'Primești '+Object.entries(g).map(([q,v])=>number(v)+(q==='flakes'?' fulgi':' diamante')).join(' + '),action('deal-'+k,cost(c),'p-blue',Object.entries(c).some(([q,v])=>have[q]<v)));}).join('')}
    ${action('back','ÎNAPOI LA SANIE','p-yellow')}`,'p-shop p-store');
}
export function popup(mode,w,wallet,id,result,today) {
  if(mode==='store') return store(w,wallet,today);
  if(mode==='locked') return passGate(wallet);
  if(mode==='help') return panel(`${close()}${eyebrow('GHID DE ZBOR')}<h2>Cum joc?</h2>
    <ol class="p-tips">
    <li>Trage sania în jos sau ține apăsat butonul de lansare ori tasta Space. Eliberează când bara ajunge în zona aurie.</li>
    <li>Glisează stânga-dreapta (sau tastele ← →) ca să virezi. Ține apăsat (sau Space) ca să zbori. Pe zăpadă energia se reface.</li>
    <li>Rampele te aruncă în aer, inelele aurii dau turbo. Evită gheața roșie, care îți oprește comboul.</li>
    <li>Adună fulgii fără pauză: la 15 la rând valorează ×2, la 45 valorează ×3.</li>
    <li>Reiei din locul unde te-ai oprit. Pe fiecare nivel, cele 3 puncte dau câte 2 globuri, iar la sosire primești încă 4.</li>
    <li>Ambii piloți sunt gratuiți și au aceleași abilități. Alege costumul din dreapta și alocă-i ${TARGET} de globuri ca să îl porți și în Brașov Runner.</li>
    </ol>${action('back','AM ÎNȚELES','p-yellow')}`);
  if(mode==='pause') return panel(`${eyebrow(detail(w))}<h2>Pauză</h2><p>Ai parcurs ${number(w.distance)} m. Dacă ieși, reiei din acest loc cu o nouă lansare.</p>${action('resume','CONTINUĂ','p-yellow')}${action('leave','Înapoi la meniu','p-text')}`);
  if(mode==='parts') return panel(`${close()}${eyebrow('NIVEL '+w.level)}<h2>Atelierul saniei</h2>
    <div class="p-bag">${chip('flakes',w.flakes)}${chip('diamonds',w.diamonds)}</div>
    ${Object.entries(PARTS).map(([key,[name,desc]])=>{
      const rank=w.parts[key];
      return `<div class="p-part">
      <div><b>${name} <em>${rank} / ${MAX_PART}</em></b>
        <small>${desc}</small>${partNote(key,rank)?`<small class="p-tier">${partNote(key,rank)}</small>`:''}<span>${Array.from({length:MAX_PART},(_,i)=>`<i class="${i<rank?'lit':''}"></i>`).join('')}</span></div>
      ${buyButton(w,key)}
      </div>`;
    }).join('')}
    <p class="p-foot">Când nu ai destui fulgi, plătești doar în diamante. Piesele rămân la toate nivelurile.</p>
    ${action('back','ÎNAPOI LA SANIE','p-yellow')}`,'p-shop');
  if(mode==='wheel') {
    const v=w.wheels[id], total=ornamentCount(w), full=v===TARGET;
    const apply=n=>action('add-'+n,'+'+n+' '+icon('globes'),n===10?'p-yellow':'p-blue',total<n||v+n>TARGET);
    return panel(`${close()}${eyebrow('COSTUM PENTRU BRAȘOV RUNNER')}<h2>${PILOTS[id]}</h2>
      ${dial(w,id,true)}<strong class="p-count">${v} / ${TARGET} globuri</strong>
      <p>${full?'Ai deblocat costumul permanent în garderoba din Brașov Runner.':'În eveniment joci gratuit cu '+PILOTS[id]+'. Adaugă globuri aici ca să porți costumul în cursele din Brașov Runner.'}</p>
      ${full?action('equip','ECHIPEAZĂ ÎN BRAȘOV RUNNER','p-yellow'):`<div class="p-pair">${apply(1)}${apply(10)}</div>
      <div class="p-foot">Globuri disponibile · ${total}</div>`}
      ${action('wheel-'+(id==='santa'?'bradut':'santa'),'Vezi și roata pentru '+PILOTS[id==='santa'?'bradut':'santa'],'p-text')}`);
  }
  if(mode==='finish') return panel(`${eyebrow(detail(w))}<h2>Ai trecut linia!</h2>
    <div class="p-reward">${icon('flag')} ${number(w.distance)} m</div><p>Ai primit toate cele 10 globuri ale nivelului.</p>
    <div class="p-pair">${chip('globes',ornamentCount(w))}${action('wheel-'+w.pilot,'Costume Brașov Runner','p-blue')}</div>
    <p class="p-foot">Păstrezi piesele, renii, fulgii, diamantele și globurile.</p>
    ${action('next','NIVELUL '+(w.level+1),'p-yellow')}${action('leave','Meniu','p-text')}`);
  if(mode==='land') {
    // The next upgrade is one tap away: the cheapest ones that can be paid right now.
    const ready=Object.keys(PARTS).filter(key=>canPay(w,key)).sort((a,b)=>partPrice(w,a).flakes-partPrice(w,b).flakes).slice(0,2);
    return panel(`${close()}${eyebrow(result.record?'★ RECORD NOU ★':detail(w))}<h2 class="p-meters"><span data-count="${result.meters}" data-plus="+">+${number(result.meters)}</span> m</h2>
    <div class="p-facts"><span><b>${number(result.top)}</b>km/h</span><span><b>${number(result.combo)}</b>combo maxim</span><span><b>+${number(result.bonus)}</b>fulgi bonus</span></div>
    <div class="p-bag">${plus('flakes',result.flakes)}${plus('diamonds',result.diamonds)}${result.globes?plus('globes',result.globes):''}</div>
    ${ready.length?`<div class="p-quick"><small>Ai ${number(w.flakes)} fulgi. Îmbunătățește acum:</small>${ready.map(key=>`<div class="p-part"><div><b>${PARTS[key][0]} <em>${w.parts[key]} / ${MAX_PART}</em></b><small>${PARTS[key][1]}</small></div>${buyButton(w,key)}</div>`).join('')}</div>`:''}
    <p>${result.ren?'Ren nou deblocat! ':''}Mai ai ${number(Math.ceil(checkpoints(w.level).find(m=>m>w.distance)-w.distance))} m până la următorul punct.</p>
    ${action('back','O NOUĂ LANSARE','p-yellow')}<div class="p-pair">${action('parts','Atelier','p-text')}${action('store','Magazin','p-text')}</div>`,`p-land ${result.record?'p-record':''}`);
  }
  return '';
}

