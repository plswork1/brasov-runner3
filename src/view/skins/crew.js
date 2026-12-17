// The five locals. Components use the standard rig, so they animate in every game mode.
import { CREW } from '../../logic/crew.js';

function local({ id, colors, route, alternate }) {
  const { hair, jacket, trim, ink, skin, pants } = colors;
  const snow = route === 0, skateboard = route === 1, bike = route === 2;
  const roller = route === 3, summer = route === 4;
  const shown = snow ? ['strap','lens','scarf','scarfTail','hem'] :
    ['hair','hem', ...(summer ? [] : ['eyes'])];
  return {
    id, winter: shown, summer: shown, roller, shortSleeves: summer,
    colors: { hair, jacket, hem: trim, pants, boots: ink, skin, mitten: snow ? ink : skin,
      lens: alternate ? 0xf55f35 : 0x18cdfa, scarf: trim, strap: ink },
    build(k, a) {
      const always = [], noJet = [], wheels = [];
      const head = a.head, torso = a.torso, white = 0xfff8e9;
      let group = always;
      const place = (p, geo, color, x,y,z, twist=0) => {
        const part = k.mesh(geo, k.mat(color), x,y,z,0,0,twist);
        p.add(part); group.push(part);
        return part;
      };
      const box = (p,c,x,y,z,w,h,d,r=0) =>
        place(p,k.padded(w,h,d,Math.min(w,h,d)*.28),c,x,y,z,r);
      const orb = (p,c,x,y,z,w,h,d,r=0) => {
        const part = place(p,k.sph(.5,14,9),c,x,y,z,r);
        part.scale.set(w,h,d);
        return part;
      };
      const ring = (p,c,x,y,z,r,t) => {
        const o = place(p,k.torus(r,t,8,22),c,x,y,z);
        o.rotation.x=Math.PI/2;
        return o;
      };
      const sides = [-1,1];
      if (snow) {
        // Vented helmet, curved side pads and reflective bands.
        place(head,k.sph(.311,24,12,Math.PI*2,Math.PI*.52),ink,0,.088,0);
        ring(head,trim,0,.103,0,.303,.017);
        box(head,jacket,0,.175,-.3,.157,.074,.026);
        for(const s of sides) {
          orb(head,ink,s*.27,-.015,.009,.103,.207,.19);
          orb(head,trim,s*.31,-.02,0,.043,.115,.106);
          orb(head,trim,s*.067,.386,.004,.033,.026,.153);
          box(torso,white,s*.147,.489,-.22,.336,.093,.028,s*.37);
          box(torso,ink,s*.181,.32,-.22,.19,.04,.028,s*.32);
        }
        box(torso,ink,0,.41,-.236,.025,.66,.024);
        group=noJet;
        box(torso,ink,0,.42,.3,.56,.67,.29);
        box(torso,jacket,0,.435,.399,.49,.535,.16);
        box(torso,white,0,.47,.488,.32,.07,.02);
        box(torso,white,0,.47,.488,.07,.32,.02);
        for(const s of sides) box(torso,trim,s*.232,.389,.464,.033,.44,.03);
        group=always;
      } else {
        orb(head,hair,0,.157,.022,.595,.369,.56);
        orb(head,hair,-.056,.194,-.181,.452,.168,.193,.2);
      }
      if (summer) {
        // Sunglasses, swept quiff, spread collar and embroidered tropical flowers.
        for (const s of sides) {
          box(head,ink,.121*s,-.006,-.267,.22,.158,.073,.04*s);
          box(head,0x19547b,.121*s,-.005,-.304,.19,.121,.02,.04*s);
          box(head,ink,.216*s,.012,-.136,.032,.039,.266).rotation.y=-s*.32;
          box(head,white,.121*s-.035,.008,-.315,.026,.075,.009,-.56);
          box(torso,white,.093*s,.687,-.234,.137,.21,.038,-.5*s);
        }
        box(head,ink,0,0,-.28,.055,.041,.035);
        orb(head,hair,-.034,.254,-.167,.448,.219,.205,.28);
        for(const z of [-.218,.218]) for(const x of [-.184,.157]){
          for(const y of [.244,.522]){
            for(let i=0;i<5;i++){
              const t=i*Math.PI*.4;
              orb(torso,trim,x+.046*Math.cos(t),y+.046*Math.sin(t),z,.086,.049,.025,t);
            }
            orb(torso,ink,x,y,z*1.04,.048,.048,.024);
          }
        }
        for(let i=0;i<4;i++)orb(torso,white,0,.177+.128*i,-.229,.042,.042,.025);
      }
      if (bike || skateboard || roller) {
        // Heavyweight hood with drawstrings and a mountain patch across the back.
        orb(torso,ink,0,.684,.176,.834,.398,.54);
        orb(torso,jacket,0,.733,.212,.804,.327,.537);
        box(torso,jacket,0,.378,0,.741,.803,.487);
        box(torso,ink,0,.218,-.244,.46,.203,.043);
        for(const s of sides) {
          box(torso,white,s*.099,.563,-.254,.022,.339,.022,.1*s);
          orb(torso,trim,s*.117,.398,-.265,.051,.07,.032);
          box(torso,trim,s*.089,.324,.25,.084,.331,.033,s*.67);
          box(torso,white,s*.172,.288,.253,.046,.194,.033,s*.67);
        }
        for(const leg of a.legs) {
          box(leg,pants,0,.48,0,.34,.823,.326);
          box(leg,pants,0,.214,.012,.371,.159,.362);
          box(leg,trim,0,.179,-.21,.248,.041,.08);
        }
        for(const leg of a.seatLegs) {
          box(leg,pants,0,0,-.29,.293,.311,.551);
          box(leg.userData.shin,pants,0,-.246,0,.279,.543,.279);
        }
      }
      if (bike) {
        // Cuffed beanie and headphones, visible from the chase camera.
        place(head,k.sph(.316,22,10,Math.PI*2,Math.PI*.5),trim,0,.104,0);
        ring(head,trim,0,.141,0,.284,.054);
        box(head,ink,0,.152,-.327,.143,.082,.021);
        box(head,white,0,.155,-.342,.073,.018,.012);
        for (const s of sides) {
          orb(head,ink,s*.288,.003,0,.137,.231,.216);
          orb(head,jacket,s*.345,0,0,.062,.157,.157);
          orb(head,white,s*.372,0,0,.018,.089,.089);
        }
        group=noJet;
        box(torso,ink,0,.401,.347,.504,.426,.227);
        box(torso,trim,0,.388,.445,.414,.238,.082);
        box(torso,ink,0,.41,.49,.332,.035,.02);
        group=always;
      }
      if (skateboard || roller) {
        for(const s of sides) {
          orb(head,hair,s*.227,-.044,-.111,.095,.345,.115,.141*s);
          orb(head,trim,s*.28,-.105,-.051,.045,.054,.047);
          orb(head,ink,s*.158,.042,-.262,.048,.022,.03,.56*s);
          orb(head,hair,s*.239,.121,-.12,.071,.232,.098,.5*s);
          if(skateboard) {
            orb(head,trim,s*.185,.274,.087,.234,.125,.211,-.4*s);
            orb(head,hair,s*.24,.329,.123,.289,.292,.283);
            orb(head,hair,s*.308,.306,.147,.206,.211,.185);
            orb(head,alternate ? 0xf6a166 : 0xe16a41,s*.241,.382,.004,.119,.039,.043,-.4*s);
          }
        }
        if (roller) {
          orb(head,trim,0,.283,.227,.232,.201,.18);
          orb(head,hair,0,.26,.379,.304,.278,.383);
          orb(head,hair,0,.07,.513,.253,.465,.235);
          orb(head,hair,.04,-.143,.532,.209,.31,.173,.35);
          orb(head,trim,.129,.125,.495,.032,.205,.068).rotation.x=.42;
          for(const y of [.12,.16])box(head,trim,-.187,y,-.217,.1,.022,.042,-.41);
          group=wheels;
          addWheels(k, a, box, place, ink, trim);
          group=always;
        }
      }
      for(const arm of [a.armL,a.armR]){
        if (summer) {
          box(arm,skin,0,-.389,0,.214,.51,.223);
          box(arm,jacket,0,-.076,0,.265,.334,.278);
          box(arm,trim,0,-.219,0,.274,.059,.285);
        } else {
          box(arm,jacket,0,-.211,0,.264,.626,.279);
          box(arm,trim,0,-.185,0,.267,.087,.285);
          box(arm,white,0,-.267,0,.267,.036,.285);
        }
      }
      return {always,noJet,wheels};
    }
  };
}
export const CREW_SKINS = Object.fromEntries(CREW.map(c => [c.id, local(c)]));

function addWheels(k, a, box, place, ink, trim) {
  for(const l of a.legs) {
    box(l,ink,0,-.045,-.064,.135,.104,.554);
    for(let i=0;i<4;i++) {
      const z=-.294+i*.154;
      place(l,k.cyl(.078,.078,.099,14),trim,0,-.123,z,Math.PI/2);
      place(l,k.cyl(.042,.042,.105,12),ink,0,-.123,z,Math.PI/2);
    }
  }
}

// Keep the costume silhouette, with recognisable details both in close-up and from behind.
export function dressRunner(outfit, id) {
  const person = CREW.find(c => c.id === id);
  if (!person) return outfit;
  const { hair, skin, jacket, trim, ink } = person.colors;
  const accent = person.route === 2 ? trim : jacket;
  const roller = person.route === 3;
  const variant = person.route;
  const fur = [0x9a6a3c, 0xcb7739, 0x50342e, 0xf0cdac, 0xb48a54][variant];
  const palette = {
    mascota: {jacket: fur, pants: fur},
    schior: {jacket: [0x1565c0,0x008993,0x253a78,0x7343c8,0x048daa][variant], lens: trim},
    salvamont: {pants: ink, cap: accent, hat: accent, pompom: trim},
    junii: {mitten: skin, pants: ink},
    stegar: {hat: ink, pompom: accent, pants: ink},
  };
  const parts = list => person.route === 4 ? list.filter(part => part !== 'eyes') : list;
  return {
    ...outfit, roller, winter: parts(outfit.winter), summer: parts(outfit.summer),
    colors: { ...outfit.colors, ...palette[outfit.id], hair, skin, boots: ink, strap: accent, scarf: accent },
    build(k,a) {
      const result = outfit.build(k,a,{fur,accent});
      const wheels = result.wheels = [];
      let group = result.always;
      function place(parent,geo,color,x,y,z,rz=0) {
        const part = k.mesh(geo,k.mat(color),x,y,z,0,0,rz);
        parent.add(part); group.push(part);
        return part;
      }
      const box = (p,c,x,y,z,w,h,d,r=0) => place(p,k.padded(w,h,d,Math.min(w,h,d)*.23),c,x,y,z,r);
      function ball(c,x,y,z,w,h,d) {
        const o = place(a.head,k.sph(.5,16,12),c,x,y,z);
        o.scale.set(w,h,d);
      }
      const head = a.head;
      for (const sign of [-1,1]) {
        const arm = sign === 1 ? a.armR : a.armL;
        box(arm,accent,0,-.52,0,.263,.083,.274);
        box(arm,trim,0,-.455,0,.254,.028,.271);
        if (id === 'mira' || roller) {
          ball(hair,sign*.238,-.043,-.104,.094,.343,.119);
          ball(trim,sign*.272,-.128,-.078,.062,.047,.061);
          box(head,ink,sign*.153,.043,-.253,.044,.024,.034,sign*.49);
        }
        if (id === 'mira') {
          ball(accent,sign*.265,.088,.201,.19,.176,.173);
          ball(hair,sign*.318,.104,.258,.262,.275,.257);
          ball(0xeb794b,sign*.368,.158,.181,.074,.04,.074);
        } else if (id === 'dani') {
          ball(ink,sign*.31,-.049,0,.151,.25,.24);
          ball(accent,sign*.369,-.045,0,.074,.194,.194);
          ball(ink,sign*.402,-.046,0,.026,.097,.097);
        } else if (id === 'alex' && outfit.id !== 'schior') {
          box(head,ink,sign*.121,-.007,-.277,.227,.157,.064,.045*sign);
          box(head,0x155579,sign*.121,-.007,-.309,.192,.121,.023,.045*sign);
          box(head,0xfdf6da,sign*.122-.042,.012,-.323,.027,.077,.012,-.56);
          box(head,ink,sign*.22,0,-.135,.035,.038,.29);
        } else if (id === 'radu') {
          box(head,ink,sign*.277,-.046,.043,.082,.182,.169);
          box(head,trim,sign*.316,-.045,.043,.019,.066,.132);
        }
      }
      if (id === 'alex') {
        if (outfit.id !== 'schior') box(head,ink,0,0,-.281,.061,.043,.04);
        for (const x of [-.24,.24]) {
          for (let j=0;j<5;j++) {
            const r=j*Math.PI*.4;
            box(a.torso,trim,x+.045*Math.cos(r),.6+.045*Math.sin(r),-.227,.052,.052,.023);
          }
          box(a.torso,accent,x,.60,-.245,.05,.05,.022);
        }
      }
      if (id === 'radu') {
        group = result.noJet ??= [];
        if (outfit.id !== 'salvamont') {
          box(a.torso,ink,0,.44,.319,.46,.54,.204);
          box(a.torso,accent,0,.43,.423,.389,.405,.067);
          box(a.torso,trim,0,.43,.466,.239,.062,.025);
          box(a.torso,trim,0,.43,.466,.063,.24,.025);
        }
      }
      if (roller) {
        ball(accent,0,.14,.305,.237,.204,.174);
        ball(hair,.01,.154,.42,.277,.266,.332);
        ball(hair,.027,-.02,.512,.225,.412,.245);
        ball(hair,.063,-.209,.562,.187,.241,.15);
        group=wheels;
        addWheels(k,a,box,place,ink,trim);
      }
      return result;
    }
  };
}
