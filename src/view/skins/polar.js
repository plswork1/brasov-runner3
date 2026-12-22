import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';

const red = 0xed1836, white = 0xfffcf4, snow = 0xe9efff, gold = 0xffba24, leather = 0x412034;
const lime = 0x9bd92e, green = 0x7ab822, shade = 0x548419, ink = 0x21172c;

// All parts belong to the same kit as the body. PolarModels bakes these directly
// on each joint, while PlayerView packs the returned list when changing outfits.
function pieces(k) {
  const always = [];
  function part(at, shape, color, ...pos) {
    const m = k.mesh(shape, k.mat(color), ...pos);
    at.add(m);
    always.push(m);
    return m;
  }
  function oval(at, color, x,y,z, w,h,d, tilt=0) {
    const m = part(at, Math.max(w,h,d) < .24 ? k.sph(.5,12,8) : k.sph(.5,18,12), color, x,y,z, 0,0,tilt);
    m.scale.set(w,h,d);
    return m;
  }
  function curve(at, color, radius, points) {
    const geo = k.geo('polar:'+radius+':'+points.flat().join(','), () =>
      new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), points.length*3, radius, 7));
    return part(at, geo, color);
  }
  return { always, part, oval, curve };
}

function santaSuit(k, {head, torso, armL, armR}) {
  const {always, part, oval} = pieces(k);
  // Keep the round coat above the seated thighs and the sleigh's side rails.
  oval(torso, red, 0,.369,-.04, .81,.752,.737);
  part(torso,k.padded(.736,.437,.517,.142),red, 0,.476,-.014);
  part(torso,k.padded(.739,.139,.597,.062),white, 0,.09,-.026);
  part(torso,k.padded(.126,.294,.099,.037),white, 0,.455,-.368,.224);
  for (const [y,z] of [[.389,-.441],[.497,-.419]]) {
    oval(torso,gold,0,y,z,.049,.049,.025);
  }
  const belt = part(torso,k.cyl(.42,.403,.148,28),leather, 0,.245,-.033);
  belt.scale.z = .958;
  part(torso,k.padded(.229,.185,.049,.022),gold, 0,.245,-.429);
  part(torso,k.padded(.145,.097,.022,.01),leather, 0,.245,-.45);
  part(torso,k.box(.066,.025,.021),gold, .051,.245,-.467);
  for (const arm of [armL,armR]) part(arm,k.padded(.266,.137,.271,.056),white,0,-.52,0);

  // A soft folded cap, a scalloped brim and white locks down the nape.
  oval(head,red,-.023,.21,.012, .592,.485,.57,.24);
  oval(head,red,-.183,.343,.049, .411,.205,.277,.305);
  oval(head,red,-.318,.291,.061,.159,.248,.199,-.677);
  oval(head,white,-.402,.187,.071,.213,.222,.212);
  part(head,k.torus(.266,.067,8,28),white,0,.137,0,Math.PI/2);
  for(let i=0;i<16;i++) {
    const a = i*Math.PI/8;
    oval(head,white,.26*Math.cos(a),.136,.26*Math.sin(a),.15,.151,.149);
  }
  oval(head,snow,0,-.036,.117,.573,.412,.322);
  for(let i=-3;i<=3;i++) {
    const a = i*.443;
    oval(head,white,.251*Math.sin(a),-.087+.045*Math.abs(i)/3,.251*Math.cos(a),
      .166,.438-.045*Math.abs(i),.166,-a*.223);
  }
  // Leave room between the nose and the curled moustache for a smiling mouth.
  oval(head,snow,0,-.225,-.167,.526,.387,.287);
  for (const s of [-1,1]) {
    oval(head,white,s*.233,-.115,-.109,.147,.236,.195,-s*.27);
    oval(head,white,s*.154,-.245,-.203,.163,.272,.168,-s*.465);
    oval(head,white,s*.102,.068,-.267,.148,.048,.054,-s*.166);
    oval(head,0xff8167,s*.176,-.068,-.21,.102,.056,.055);
  }
  oval(head,white,0,-.306,-.225,.279,.256,.183);
  oval(head,leather,0,-.166,-.307,.109,.082,.038);
  oval(head,0xf97076,0,-.185,-.321,.079,.03,.021);
  for (const s of [-1,1]) {
    oval(head,white,s*.101,-.121,-.312,.226,.103,.116,s*.212);
    oval(head,white,s*.192,-.099,-.29,.085,.064,.073,s*.52);
  }
  oval(head,0xff9273,0,-.061,-.316,.133,.107,.116);
  return {always};
}

function greenSuit(k, {head, torso, armL, armR, scarfTail}) {
  const {always, part, oval, curve} = pieces(k);
  part(torso,k.padded(.737,.59,.56,.201),green,0,.297,0);
  for (const s of [-1,1]) {
    part(torso,k.cone(.083,.175,10),green,s*.286,.153,.168,-.227,0,Math.PI+s*.655);
  }
  oval(torso,lime,0,.355,-.22,.496,.555,.244);
  for (const arm of [armL, armR]) {
    for (const x of [-.062,0,.062]) {
      oval(arm,lime,x,-.733,-.036,.075,.165,.105);
    }
  }
  // The wide cheeks cover the standard human ears, nose and smile in both rigs.
  oval(head,lime,0,.049,0,.57,.59,.56);
  oval(head,lime,0,-.083,-.018,.727,.397,.607);
  oval(head,lime,0,-.005,.047,.618,.553,.525);
  for(const s of [-1,1]) {
    oval(head,lime,s*.237,-.064,-.033,.274,.25,.348,s*.404);
    part(head,k.cone(.066,.148,10),lime,s*.334,-.04,-.043,0,0,-s*1.092);
    part(head,k.cone(.052,.126,10),green,s*.318,-.122,.016,0,0,-s*1.456);
  }
  // The swept, three-point crest is readable from the chase camera.
  for (const [x,y,h,r] of [[-.056,.348,.198,.71],[.008,.395,.254,-.132],[.061,.35,.19,-.584]]) {
    part(head,k.cone(.055,h,12),green,x,y,.048,.29,0,r);
  }
  oval(head,green,0,.306,.042,.171,.133,.173);
  // Warm yellow eyes, asymmetric brows and a crooked grin.
  for (const s of [-1,1]) {
    oval(head,0xffec94,s*.108,.004,-.292,.164,.123,.078,s*.354);
    oval(head,0xe68c24,s*.087,.001,-.327,.082,.091,.029);
    oval(head,ink,s*.082,.001,-.34,.056,.072,.022);
    oval(head,white,s*.082+.009,.016,-.352,.018,.021,.009);
    const lift = s>0 ? .022 : 0;
    curve(head,0x29351b,.019,[[s*.021,.035,-.326],[s*.101,.073+lift,-.299],
      [s*.183,.097+lift,-.219],[s*.215,.128+lift,-.166]]);
  }
  oval(head,shade,0,-.056,-.329,.111,.066,.059);
  oval(head,0xc0e953,.009,-.045,-.355,.045,.016,.009);
  curve(head,0x3e551b,.012,[[-.215,-.088,-.269],[-.145,-.143,-.284],
    [0,-.175,-.292],[.135,-.145,-.29],[.217,-.068,-.266]]);
  for (const s of [-1,1]) {
    oval(head,shade,s*.211,s<0?-.086:-.069,-.267,.067,.022,.025,-s*.21);
  }

  // On the runner, extend the existing animated scarf. On the sled, carry
  // the tail just above the presents so it remains visible from the side.
  part(torso,k.torus(.295,.093,8,24),red,0,.761,0,Math.PI/2);
  part(torso,k.torus(.299,.055,8,24),0xc91034,0,.695,0,Math.PI/2);
  oval(torso,red,.177,.759,.294,.209,.191,.221);
  if (scarfTail) {
    part(scarfTail,k.padded(.174,.089,.329,.038),red,0,-.058,.465,.418);
    for(const x of [-.057,0,.057]) {
      part(scarfTail,k.padded(.041,.045,.115,.016),0xc91034,x,-.136,.65,.418);
    }
  } else {
    part(torso,k.padded(.183,.104,.621,.043),red,.222,.823,.602,-.235,.109);
    part(torso,k.padded(.181,.105,.389,.044),red,.257,.984,1.049,-.504);
    for(const x of [-.057,0,.057]) {
      part(torso,k.padded(.04,.053,.131,.017),0xc91034,x+.257,1.098,1.264,-.504);
    }
  }
  return {always};
}

export const POLAR_SKINS = {
  santa: {
    id:'santa', roller:false,
    colors:{ jacket:red, hem:white, mitten:leather, pants:0xcd1233, boots:leather,
      scarf:red, skin:0xffbc8c, hair:white },
    winter:['eyes'], summer:['eyes'], build:santaSuit,
  },
  // Keep the original key for saved unlocks and the selected pilot.
  bradut: {
    id:'bradut', roller:false,
    colors:{ jacket:green, hem:green, mitten:lime, pants:green, boots:shade,
      scarf:red, skin:lime, hair:green },
    winter:['scarfTail'], summer:['scarfTail'], build:greenSuit,
  },
};
