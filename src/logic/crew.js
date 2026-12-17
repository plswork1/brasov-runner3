// Array order matches BIOMES. Both outfits are unlocked from the start.
const routes = [
  ['radu','Radu','Geacă de schi, cască și ochelari de pârtie.','Glaciar','Magma',
    [0xff4828,0xffcb16,0x102856,0x1e4777,0x4a2a19,0xf1ba8c],
    [0x08b5d5,0xff8840,0x192949,0xf0f6ff,0x4a2a19,0xf1ba8c]],
  ['mira','Mira','Hanorac larg, blugi și skateboard pe Republicii.','Mentă','Cireș',
    [0x0cc9b2,0xffdc59,0x262151,0x4267a2,0x9d361e,0xffbf93],
    [0xe52654,0xfff1b3,0x4a1336,0x283662,0x97341f,0xffbf93]],
  ['dani','Dani','Cu bicicleta pe pietonală, în hanorac și căști.','Asfalt','Volt',
    [0x312c5b,0xff832b,0x14182b,0x607dab,0x241521,0xb96d44],
    [0x048372,0xc9fc39,0x102b3e,0x172b52,0x241521,0xb96d44]],
  ['lia','Lia','Pe role la AFI, cu hanorac și denim.','Orhidee','Lămâie',
    [0xa152ff,0xff70bc,0x291644,0x39578d,0x251936,0xf1a576],
    [0xffc91a,0x00e1d7,0x242139,0x24639a,0x251936,0xf1a576]],
  ['alex','Alex','Cămașă cu mânecă scurtă și ochelari de soare la Noua.','Laguna','Coral',
    [0x00aeb3,0xffda4c,0x172d42,0xe3b980,0x70381c,0xdf9360],
    [0xff5753,0xffedb5,0x242543,0x283956,0x70381c,0xdf9360]],
];
export const CREW = routes.flatMap(([key,name,desc,first,second,...pairs], route) =>
  pairs.map(([jacket,trim,ink,pants,hair,skin],alternate) => ({
    id: key + (alternate ? '2' : ''), name: name+' · '+(alternate ? second : first), desc,
    route, alternate: !!alternate, colors: {jacket,trim,ink,pants,hair,skin}, price: null,
  })));
export function activeOutfit(cos) {
  return cos.equipped.boy === 'clasic' && !cos.classic ? 'auto' : cos.equipped.boy;
}
export function routeSkin(id, route) {
  return id === 'auto' ? CREW[route*2]?.id ?? 'clasic' : id;
}

export const RUNNERS = CREW.filter(entry => !entry.alternate);
export const isCostume = id => ['schior','salvamont','junii','stegar','mascota'].includes(id);

export function wearerOf(cos) {
  const id = cos.equipped.boy;
  const choice = isCostume(id) ? cos.wearer : id;
  return RUNNERS.find(person => person.id === choice || person.id + '2' === choice)?.id ?? 'auto';
}

export function runnerFor(cos, route) {
  return isCostume(cos.equipped.boy) ? routeSkin(wearerOf(cos), route) : null;
}
