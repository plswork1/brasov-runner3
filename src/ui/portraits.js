import { CREW } from '../logic/crew.js';

// Small, self-contained wardrobe illustrations. No images, fonts or extra WebGL contexts.
const ink = '#20192c', white = '#fff', gold = '#ffcb21', red = '#ef353b';
const path = (d, fill, w = 0) => `<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
const oval = (x, y, rx, ry, fill, w = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke-width="${w}"/>`;
const pair = draw => [-1, 1].map(s => draw(s)).join('');

function eyes(y, bear = false) {
  return pair(s => {
    const x = 50 + s * (bear ? 17 : 13);
    return oval(x, y, 5.9, 7.5, white, 1.4) +
      oval(x + 1, y + 0.3, 4.8, 6.7, ink) +
      oval(x + 1, y + 4, 3, 1.8, '#b57140') +
      oval(x, y - 2.8, 1.9, 1.9, white) +
      path(`M${x - 6*s} ${y - 10} q${6*s} ${s > 0 ? -7 : -3} ${12*s} -2`, 'none', 3.2);
  });
}

function ears(y, fur, inner) {
  return pair(s => oval(50 + s * 30, y, 12, 12, fur, 3) + oval(50 + s * 30, y, 7, 7, inner));
}

function beanie(color, pom) {
  return oval(47, 12, 10, 10, pom, 2.5) +
    path('M17 40 Q18 17 42 17 Q79 13 83 41Z', color, 3) +
    path('M27 32 Q31 20 48 20 Q37 24 37 31Z', '#fff7') +
    path('M16 33 Q44 25 84 33 L85 45 Q50 37 15 45Z', color, 3) +
    path('M17 40 Q50 32 83 40 V43 Q50 36 17 43Z', '#22194140');
}

const outfits = {
  clasic: [red, gold, () => beanie('#21acec', white) +
    path('M43 32 H57 V39 H43Z', white, 1.5) + path('M44 38 L48 33 L51 36 L53 34 L56 38Z', '#1359b6')],
  stegar: [gold, ink, () => beanie(gold, ink) +
    path('M16 35 Q50 27 84 35 V40 Q50 32 16 40Z', ink),
    path('M29 91 H37 V102 H29Z M59 92 H67 V102 H59Z', ink) +
    path('M30 82 L39 83 V91 L30 89Z M50 83 H59 V92 H50Z', gold)],
  salvamont: [red, '#1d3557', () => beanie(red, white) +
    path('M15 35 Q50 27 85 35 V42 Q50 34 15 42Z', ink) +
    oval(50, 34, 8, 8, '#5785a7', 3) + oval(50, 34, 5, 5, '#fff893') + oval(49, 33, 3, 3, white),
    path('M61 87 H66 V91 H70 V96 H66 V100 H61 V96 H57 V91 H61Z', white)],
  schior: ['#1367c8', '#142c56', () =>
    path('M14 54 Q11 9 49 9 Q87 8 86 54 H77 L73 37 H27 L23 54Z', white, 3) +
    path('M40 11 Q34 21 36 34 H49 Q46 21 50 10Z', red) +
    path('M17 31 Q47 23 83 31 L79 46 H61 L50 40 L39 46 H21Z', '#ff951f', 4) +
    path('M23 32 L38 30 L26 43 H23Z M45 30 H51 L39 42 H34Z M64 31 L76 32 L66 42 H61Z', '#fff998'),
    path('M35 92 H65 V103 H35Z', white) + path('M44 93 H56 L51 102 H46 L50 96 H44Z', red)],
  junii: ['#fff6df', white, () =>
    path('M19 43 L16 15 Q16 6 32 8 Q45 0 57 7 Q81 3 84 16 L81 43 Q50 36 19 43Z', '#2a2634', 3) +
    path('M22 30 L21 14 L30 15 L34 11 L43 12 Q29 17 22 30', '#494455') +
    oval(70, 27, 11, 11, red, 2) + oval(70, 27, 7, 7, gold) + oval(70, 27, 4, 4, '#1448b4'),
    path('M26 87 L36 86 L43 101 H26Z M74 87 L64 86 L57 101 H74Z', ink) +
    path('M35 88 H38 L44 101 H41Z M62 88 H65 L59 101 H56Z', gold)],
  mascota: ['#ae703d', red, () =>
    ears(25, '#a76b38', '#603021') +
    path('M16 56 C8 0 87 -5 84 56 Q68 31 50 40 Q30 34 16 56Z', '#b27741', 3) +
    oval(50, 35, 12, 7, '#ffe2ac', 1.5) + oval(50, 32, 5, 3, ink) +
    pair(s => oval(50 + s * 14, 26, 3, 4, ink))],
};

// The card follows the 3D palette, including each character's signature silhouette.
for (const { id, route, colors } of CREW) {
  const hex = n => '#'+n.toString(16).padStart(6,'0');
  const coat = hex(colors.jacket), trim = hex(colors.trim), hair = hex(colors.hair);
  const head = () => {
    if (route === 0) return path('M14 46 Q11 7 50 7 Q89 7 86 46Z',hex(colors.ink),3) +
      path('M16 32 Q50 23 84 32 L82 38 Q50 29 18 38Z',trim) +
      path('M17 43 Q50 35 83 43 L80 64 H59 L50 58 L41 64 H20Z', colors.jacket===0xff4828?'#18cdfa':'#f55f35',4) +
      path('M25 46 H33 L27 60 H21Z M33 58 L41 45 H45 L37 58Z',white);
    if (route === 2) return beanie(trim,coat) + pair(s =>
      oval(50+s*32,57,9,13,ink,2) + oval(50+s*33,57,6,9,coat,2));
    const fringe = path('M17 55 Q8 21 49 17 Q91 16 83 55 L76 45 L64 47 L66 41 L44 47 L49 41 L28 46 L25 57Z',hair,2);
    if (route === 1) return pair(s => oval(50+28*s,23,17,17,hair,3) +
      oval(50+23*s,30,11,4,trim,2)) + fringe;
    if (route === 3) return oval(68,23,20,19,hair,3) + oval(63,25,11,9,trim,2) +
      fringe + path('M23 33 L35 38 L34 41 L22 36Z M26 29 L38 34 L37 37 L25 32Z',trim);
    return fringe + path('M16 50 H84 L80 65 Q60 73 54 56 H46 Q40 73 20 65Z','#165579',3) +
      path('M28 52 H34 L27 63 H22Z M62 52 H68 L61 63 H56Z',white);
  };
  outfits[id] = [coat,trim,head,'',hex(colors.skin)];
}

function shoulders(coat, scarf) {
  return path('M10 105 Q13 79 50 78 Q86 78 90 105Z', coat, 3) +
    path('M13 100 L29 91 L32 102 H13Z M87 100 L71 91 L68 102 H87Z', '#21123640') +
    path('M28 75 Q50 81 72 75 Q85 96 50 94 Q15 96 28 75Z', scarf, 3) +
    path('M28 83 Q55 89 73 78 Q73 87 55 89 Q30 91 28 83', '#36182344');
}

function boy([coat, scarf, headwear, trim = '', skin = '#ffbe86']) {
  return shoulders(coat, scarf) + trim +
    pair(s => oval(50 + 31*s, 60, 7, 8, '#ea895c', 2.5)) +
    path('M19 51 Q17 21 50 21 Q83 21 81 54 Q84 83 50 84 Q16 82 19 51Z', '#eb925e', 3) +
    oval(52, 56, 27, 24, skin) +
    path('M19 58 Q11 35 32 27 H70 Q89 32 80 59 L73 44 L64 47 L66 41 L44 47 L49 41 L29 46 L25 57Z', '#512922', 2) +
    pair(s => oval(50 + 20*s, 67, 5, 2.6, '#fc8566')) +
    eyes(59) + oval(51, 65, 3, 1.8, '#dc7346') +
    path('M42 71 Q50 72 61 68 Q54 82 42 71Z', white, 2) + headwear();
}

function bear(id) {
  const snow = id === 'craciun', lid = id === 'racadau';
  const fur = snow ? '#fff7eb' : lid ? '#794327' : '#9a582b';
  const shade = snow ? '#bacde4' : '#522c20';
  let hat = '';
  if (lid) hat = `<g transform="rotate(-12 50 24)">` +
    path('M37 18 V8 H58 V18', '#91abbe', 3) +
    path('M12 30 L22 18 Q50 12 78 18 L88 30Z', '#8198ae', 3) +
    path('M23 21 L43 17 L37 27 H17Z M60 18 L73 20 L78 27 H66Z', '#daecff') +
    path('M11 27 H89 V34 H11Z', '#bcd8e9', 3) + '</g>';
  if (snow) hat = path('M22 32 Q42 -18 88 17 L88 29 L68 22 L77 33Z', red, 3) +
    path('M21 25 Q42 18 76 25 Q85 34 75 37 Q46 31 22 37 Q13 33 21 25Z', white, 2.5) +
    oval(87, 25, 9, 9, white, 2);
  return shoulders(fur, snow || lid ? red : shade) +
    ears(32, fur, shade) +
    path('M12 54 C12 3 88 5 88 54 L92 67 L86 65 Q83 87 50 87 Q17 87 14 65 L8 67Z', shade, 3) +
    oval(51, 52, 36, 31, fur) + eyes(52, true) +
    oval(50, 69, 21, 15, snow ? white : '#f3bd81', 2) +
    path('M39 61 Q50 55 61 61 Q62 67 50 71 Q38 67 39 61Z', snow ? red : ink, 2) +
    oval(46, 62, 4, 1.7, '#fff9') +
    path('M50 70 V73 Q44 78 39 73 M50 73 Q56 78 61 73', 'none', 2.6) + hat;
}

export function portrait(id) {
  const isBear = ['brun', 'racadau', 'craciun'].includes(id);
  if (!isBear && !Object.hasOwn(outfits, id)) return null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('aria-hidden', 'true');
  // Only local drawing commands from the fixed catalog enter this markup.
  svg.innerHTML = `<g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-4 50 52)">${isBear ? bear(id) : boy(outfits[id])}</g>`;
  return svg;
}
