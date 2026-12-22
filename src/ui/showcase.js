import { SHOWCASE } from '../logic/shop.js';

// The advert window of both stores. Every text here is a constant, so building it as HTML is safe.
const NAMES = { coins:'bănuți', crowns:'Coroane', flakes:'fulgi', diamonds:'diamante' };
const n = v => v.toLocaleString('ro-RO');
const coin = (x,y,r,a,b) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}"/><circle cx="${x}" cy="${y-r*.12}" r="${r*.88}" fill="${a}"/><circle cx="${x}" cy="${y-r*.12}" r="${r*.56}" fill="none" stroke="${b}" stroke-width="${r*.16}"/>`;
const gem = (x,y,s,a,b) => `<path d="M${x-s} ${y-s*.25}l${s*.5} ${-s*.6}h${s}l${s*.5} ${s*.6}l${-s} ${s*1.15}Z" fill="${a}"/><path d="M${x-s} ${y-s*.25}h${2*s}l${-s} ${s*1.15}Z" fill="${b}"/><path d="M${x-s*.42} ${y-s*.25}l${s*.42} ${-s*.6} ${s*.42} ${s*.6}Z" fill="#fff"/>`;
const ART = {
  pile:(a,b) => [[34,86,15],[62,90,15],[90,86,15],[48,68,15],[76,68,15],[62,49,16]].map(p=>coin(...p,a,b)).join(''),
  chest:(a,b) => `${coin(42,46,12,a,b)}${coin(66,40,13,a,b)}${gem(86,46,12,'#f7a8ff','#a63cf0')}
    <path d="M16 58q0-14 14-14h64q14 0 14 14v6H16Z" fill="#7a3a12"/><path d="M14 60h96v38q0 8-8 8H22q-8 0-8-8Z" fill="#b5601f"/>
    <path d="M14 60h96v9H14ZM30 60h9v46h-9ZM85 60h9v46h-9Z" fill="#ffcf3f"/><rect x="52" y="62" width="20" height="22" rx="5" fill="#fff0a8"/><circle cx="62" cy="71" r="4" fill="#7a3a12"/><path d="M60 72h4l2 8h-8Z" fill="#7a3a12"/>`,
  vault:(a,b) => `${[[22,92,13],[102,92,13],[40,98,13],[84,98,13],[62,100,14]].map(p=>coin(...p,a,b)).join('')}
    ${gem(38,66,19,'#8ff2ff','#1fa7f0')}${gem(88,66,19,'#f7a8ff','#a63cf0')}${gem(62,46,27,'#fff3b0','#ffb019')}`,
  crown:(a,b) => `${coin(26,94,14,a,b)}${coin(98,94,14,a,b)}<path d="M22 84 14 36l27 20 21-36 21 36 27-20-8 48Z" fill="#ffc629"/><path d="M62 20 83 56l27-20-8 48H62Z" fill="#ff9d17"/>
    <path d="M22 84h80v13H22Z" fill="#e5284f"/><path d="M22 84h80v4H22ZM22 94h80v4H22Z" fill="#fff0a8"/>
    <circle cx="14" cy="34" r="6" fill="#fff0a8"/><circle cx="62" cy="18" r="7" fill="#fff0a8"/><circle cx="110" cy="34" r="6" fill="#fff0a8"/>${gem(62,68,12,'#8ff2ff','#1fa7f0')}`,
};

function card(p, winter) {
  const tint = winter ? ['#bdfbff','#25b4e8'] : ['#ffe57a','#f09a10'];
  const gives = Object.entries(p.gives).map(([k,v]) => `<b>${n(v)} <small>${NAMES[k]}</small></b>`).join('');
  return `<button type="button" class="ad-pack ${p.hero?'hero':''} ${p.art}" data-pack="${p.id}">
    ${p.tag?`<span class="ad-flag">${p.tag}</span>`:''}
    <svg viewBox="0 0 124 112" aria-hidden="true">${ART[p.art](...tint)}</svg>
    <span class="ad-copy"><strong>${p.name}</strong>${p.pitch?`<em>${p.pitch}</em>`:''}<span class="ad-gives">${gives}</span></span>
    <span class="ad-price">${p.lei} lei</span></button>`;
}

export const showcase = kind => `<div class="ad-window">${SHOWCASE[kind].map(p=>card(p,kind==='winter')).join('')}</div>
  <p class="ad-small">Vitrină demonstrativă: pachetele în lei nu se pot cumpăra.</p>`;

/** The only thing behind a pack: a note. No payment, no form, nothing is sent anywhere. */
export function demoNote(parent, onClose) {
  parent.querySelector('.ad-note-box')?.remove();
  const box = document.createElement('div');
  box.className = 'ad-note-box';
  box.innerHTML = `<div role="alertdialog" aria-label="Ofertă demonstrativă"><svg viewBox="0 0 124 112" aria-hidden="true">${ART.chest('#ffe57a','#f09a10')}</svg>
    <h3>Doar de vitrină!</h3><p>Pachetul acesta nu este de vânzare. Nu ai plătit nimic și nu ți se cere nicio plată. Tot ce e în joc se câștigă jucând.</p>
    <button type="button" class="ad-ok">Am înțeles</button></div>`;
  box.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === box || e.target.closest('.ad-ok')) { box.remove(); onClose?.(); }
  });
  parent.append(box);
  box.querySelector('.ad-ok').focus({ preventScroll:true });
}
