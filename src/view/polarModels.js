import * as T from 'three';
import { SkinKit } from './skins/kit.js';
import { POLAR_SKINS } from './skins/polar.js';
import { boyPortrait } from './skins/portrait.js';

export const snow = 0xfffcf4, red = 0xe5133d, gold = 0xffb019, pine = 0x006864, dark = 0x321f39;
const vector = (x,y,z) => new T.Vector3(x,y,z);
// Look of the slingshot and the sleigh for each upgrade tier (see TIERS in logic/winter.js).
// a/b: main colors, trim: metal, gem: see-through jewel color (only the precious tiers).
export const FORK_LOOKS = [
  { a:0x8a5a34, b:0x6f4526, trim:0x4d3020, band:0x5b4636 },
  { a:0xc9793a, b:0x9a5426, trim:0xe8a765, band:0x7a3420, shine:true },
  { a:0xdfe8f2, b:0x9fb2c8, trim:0xffffff, band:0x35598c, shine:true },
  { a:0xffc02e, b:0xe58a10, trim:0xfff0a0, band:0xb3122f, shine:true },
  { a:0x5ce6ff, b:0x1f8fe0, trim:0xffd24a, band:0x2ad0ff, shine:true, gem:0x7af0ff },
  { a:0xe9fbff, b:0xa9e4ff, trim:0xffcf3f, band:0xff4fd8, shine:true, gem:0xf2fdff },
];
export const SLED_LOOKS = [
  { body:0x80552f, side:0x6b4425, seat:0x4a2f1e, trim:0x57371f },
  { body:0xb9763a, side:0x96562a, seat:0x0f6a53, trim:0x5d6b78 },
  { body:red, side:0xb00b33, seat:0x65112e, trim:gold },
  { body:0x2f62b8, side:0x234a94, seat:0x16295e, trim:0xe6eef8, shine:true },
  { body:0xffbe2b, side:0xe99412, seat:0x9c1030, trim:0xfff1a6, shine:true },
  { body:0xc9f2ff, side:0x8fd8ff, seat:0x5a22a8, trim:0xffcf3f, shine:true, gem:0xeafaff },
];
export function group(parent, x=0,y=0,z=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

// Build once, bake static pieces into vertex colors, clone the few articulated parts.
export class PolarModels extends SkinKit {
  put(parent, geo, color, ...pos) {
    const m = this.mesh(geo,this.mat(color),...pos);
    parent.add(m);
    return m;
  }
  block(at,c,x,y,z,w,h,d,r=0,rz=0) {
    return this.put(at,r ? this.padded(w,h,d,r) : this.box(w,h,d),c,x,y,z,0,0,rz);
  }
  oval(at,c,x,y,z,w,h,d) {
    const shape = this.put(at,this.sph(.5,14,9),c,x,y,z);
    shape.scale.set(w,h,d);
    return shape;
  }
  line(at,c,r,points) {
    const geo = this.geo('curve'+r+points.flat().join(','), () =>
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vector(...p))),points.length*4,r,7,false));
    return this.put(at,geo,c);
  }
  // Precious materials have a highlight. There is no environment map, so they use Phong.
  shiny(color, gem = false) {
    const key = 'shiny' + color + gem;
    if (!this.mats.has(key)) {
      this.mats.set(key, new T.MeshPhongMaterial({ color, flatShading:gem, shininess:gem ? 160 : 90,
        specular:gem ? 0xffffff : 0x99948a, emissive:color, emissiveIntensity:gem ? .3 : .13 }));
      SkinKit.live.materials++;
    }
    return this.mats.get(key);
  }
  polish(at, colors, gem = false) {
    for (const m of at.children) {
      if (!m.isMesh) continue;
      for (const c of colors) if (m.material === this.mat(c)) { m.material = this.shiny(c,gem); break; }
    }
    this.compact(at.children.filter(m => m.isMesh && m.material.isMeshPhongMaterial));
    this.compact(at.children.filter(m => m.isMesh && !m.material.isMeshPhongMaterial), true);
    return at;
  }
  jewel(at, color, x, y, z, size) {
    const m = this.mesh(this.geo('jewel', () => new T.OctahedronGeometry(1)), this.shiny(color,true), x, y, z);
    m.scale.set(size*.72, size, size*.72);
    at.add(m);
    return m;
  }
  bake(at) {
    this.compact(at.children.filter(m=>m.isMesh),true);
    return at;
  }
  sled(tier = 2) {
    const g = new T.Group(), L = SLED_LOOKS[tier], old = tier === 0;
    for (const z of [-.53,.53]) {
      const nose = old ? [[1.62,.2,z],[1.84,.42,z]] : [[1.68,.22,z],[1.92,.56,z],[1.79,.72,z],[1.66,.61,z]];
      this.line(g,L.trim,old?.075:.064,[[-1.86,.22,z],[-1.58,.08,z],[.98,.08,z],...nose]);
      for (const x of [-1,.85]) this.block(g,L.trim,x,.33,z,.14,.56,.11,old?0:.04,x*.33);
      if (old) {
        // Two rough planks with a gap, one of them patched and crooked.
        this.block(g,L.side,-.1,.6,z,2.8,.2,.13,0,.012);
        this.block(g,L.body,-.16,.87,z,2.66,.2,.13,0,-.035);
        for (const x of [-1.2,.1,1]) this.block(g,0x5f3c22,x,.72,z*1.1,.16,.56,.06,0,x*.06);
        this.block(g,0xa67c4d,.45,.86,z*1.14,.52,.25,.05,0,.2);
        for (const x of [.28,.62]) this.oval(g,0x9aa0a8,x,.86,z*1.2,.05,.05,.04);
        continue;
      }
      this.block(g,L.side,-.1,.71,z,2.95,.49,.19,.09);
      this.block(g,L.body,-1.23,1.02,z,.76,.62,.19,.085,.19);
      this.line(g,L.trim,.064,[[-1.68,1.43,z],[-1.12,1.26,z],[-.65,1.02,z],[.78,.93,z],[1.55,1.23,z]]);
      for (const x of [-.68,0,.68]) {
        if (tier === 1) { this.block(g,L.seat,x,.712,z*1.19,.42,.1,.05,.02); continue; }
        if (tier === 5) { this.jewel(g,[0xff4fd8,0x37e6ff,0xa066ff][Math.round(x/.68)+1],x,.712,z*1.24,.2); continue; }
        this.block(g,L.trim,x,.712,z*1.19,.24,.24,.055,.02,Math.PI/4);
        this.block(g,snow,x,.712,z*1.25,.1,.1,.02,0,Math.PI/4);
      }
      if (tier >= 3) {
        // Curled finials on the back corners and lanterns on the nose.
        this.put(g,this.torus(.2,.05,7,20),L.trim,-1.78,1.52,z);
        this.oval(g,0xffe9a0,1.62,1.42,z,.2,.26,.2);
        this.block(g,L.trim,1.62,1.58,z,.24,.06,.24,.02);
      }
      if (tier >= 4) {
        // Swept wings, three feathers a side.
        const s = Math.sign(z);
        for (let i=0;i<3;i++) {
          this.put(g,this.padded(1.15-.22*i,.09,.3,.04),i%2?snow:L.trim,-1.12-.17*i,1.02+.23*i,z+s*(.42+.1*i),0,s*.62,-.3-.12*i);
        }
      }
    }
    if (old) {
      for (const z of [-.3,0,.3]) this.block(g,z?L.body:L.side,-.04,.55+z*.05,z,2.7,.1,.26);
      this.block(g,L.side,1.25,.76,0,.12,.44,1.1,0,-.2);
      this.block(g,L.seat,-.24,.92,0,.16,.62,.95,0,.12);
      this.line(g,0xc4a267,.045,[[1.3,.98,-.4],[1.42,1.04,0],[1.3,.98,.4]]);
      this.oval(g,0xb5935c,-1.12,1.1,0,.78,.74,.8);
      this.oval(g,0x8a6a3c,-1.12,1.47,0,.27,.2,.27);
      return this.bake(g);
    }
    this.block(g,L.body,-.04,.59,0,2.82,.33,1.17,.09);
    this.block(g,L.body,1.297,.889,0,.26,.689,1.12,.08,-.43);
    this.block(g,L.trim,1.47,1.19,0,.13,.13,1.22,.04);
    this.block(g,L.seat,-.24,.99,0,.25,.83,1.03,.08,.19);
    // The tail board is what the player sees all the time from the rear camera.
    this.block(g,L.body,-1.62,.93,0,.15,.72,1.1,.05,.12);
    this.block(g,L.trim,-1.68,1.31,0,.13,.11,1.2,.04);
    if (tier === 5) {
      this.jewel(g,0xff4fd8,-1.76,.93,0,.3);
      for (const z of [-.36,.36]) this.jewel(g,0x37e6ff,-1.75,.93,z,.17);
    } else if (tier >= 2) {
      this.put(g,this.cyl(.22,.22,.07,6),L.trim,-1.71,.93,0,0,0,Math.PI/2);
      this.put(g,this.cyl(.11,.11,.09,6),snow,-1.72,.93,0,0,0,Math.PI/2);
    }
    const gifts = [[-1.11,1.37,0,.67,0x00a992,gold],[-.72,1.39,.32,.49,0x9141ed,snow],[-1.3,1.83,-.13,.42,red,gold]];
    for(const [x,y,z,w,c,r] of gifts.slice(0,tier === 1 ? 1 : 3)) {
      this.block(g,c,x,y,z,w,w,w,.036);
      this.block(g,r,x,y,z,.1,w+.023,w+.023,.01);
      this.block(g,r,x,y,z,w+.023,.1,w+.023,.01);
      for(const s of [-1,1]) this.put(g,this.torus(w*.122,.026),r,x+s*w*.135,y+w*.574,z,0,0,s*.4);
    }
    return this.polish(g,L.shine ? [L.trim,L.body,L.side] : []);
  }
  pilot(id) {
    const spec = POLAR_SKINS[id], colors = spec.colors;
    const g = new T.Group();
    g.rotation.y = -1.32;
    const torso = group(g,0,.817,0);
    const head = group(torso,0,1.067,0);
    this.oval(head,colors.skin,0,0,0,.553,.57,.54);
    if (id === 'santa') {
      const {eyes,face} = boyPortrait({skin:this.mat(colors.skin),hair:this.mat(colors.hair)});
      head.add(eyes, face);
    }
    this.block(torso,colors.jacket,0,.4,0,.665,.8,.445,.13);
    const arms = [-1,1].map(s=>{
      const arm = group(torso,s*.33,.681,0);
      arm.rotation.x=1.13;
      this.block(arm,colors.jacket,0,-.262,0,.233,.649,.234,.095);
      this.oval(arm,colors.mitten,0,-.68,0,.255,.261,.29);
      this.block(torso,colors.pants,s*.183,0,-.322,.285,.28,.7,.095);
      return arm;
    });
    spec.build(this,{head,torso,armL:arms[0],armR:arms[1]});
    for (const anchor of [torso,head,...arms]) this.bake(anchor);
    head.rotation.y=-.12;
    g.scale.setScalar(1.46);
    return {g, head, torso};
  }
  deer() {
    const g = new T.Group(), brown = 0xad5525, cream = 0xffd69a;
    this.oval(g,brown,0,1,0,1.33,.79,.69);
    this.oval(g,cream,0,.857,0,1.14,.598,.57);
    this.oval(g,brown,.45,1.31,0,.532,1.08,.55).rotation.z=-.31;
    this.oval(g,red,.51,1.48,0,.59,.22,.59).rotation.z=.22;
    this.oval(g,gold,.767,1.38,0,.189,.189,.189);
    this.oval(g,brown,.65,1.9,0,.85,.77,.71);
    this.oval(g,cream,.92,1.76,0,.59,.48,.59);
    this.oval(g,red,1.16,1.88,0,.27,.25,.25);
    this.oval(g,snow,-.647,1.11,0,.38,.28,.28);
    this.block(g,0x005652,-.08,1.123,0,.57,.54,.73,.11);
    this.block(g,red,-.08,1.24,0,.51,.38,.75,.08);
    for(const s of [-1,1]) {
      this.oval(g,brown,.371,2.08,.34*s,.53,.26,.22).rotation.z=-.68;
      this.oval(g,dark,.862,1.994,.298*s,.146,.204,.106);
      this.oval(g,snow,.892,2.042,.351*s,.063,.065,.044);
      const z = .225*s;
      this.line(g,0x743118,.057,[[.54,2.12,z],[.388,2.42,z],[.18,2.57,z*1.53],[.086,2.88,z*1.61]]);
      this.line(g,0x743118,.046,[[.19,2.57,z*1.53],[.366,2.78,z*1.64],[.36,2.9,z*1.7]]);
      this.line(g,0x743118,.05,[[.156,2.633,z*1.57],[-.076,2.71,z*1.61],[-.18,2.85,z*1.58]]);
    }
    this.bake(g);
    for (const x of [-.379,.379]) for (const z of [-.191,.191]) {
      const leg = group(g,x,.904,z);
      leg.name = 'leg';
      this.block(leg,brown,0,-.377,0,.153,.8,.158,.061);
      this.block(leg,dark,.029,-.781,0,.23,.199,.184,.039);
      this.bake(leg);
    }
    return g;
  }
  fork(tier = 0) {
    const g = new T.Group(), L = FORK_LOOKS[tier];
    if (tier === 0) {
      // A forked branch: knots, bark and rope, nothing decorated.
      this.block(g,L.b,0,.2,0,.5,.4,3.5,0);
      for (const s of [-1,1]) {
        const z = 1.65*s;
        this.line(g,L.a,.17,[[0,.3,0],[.04,.6,z*.6],[-.05,1.7,z*.93],[.03,2.7,z*1.03],[0,3.86,z]]);
        this.line(g,L.b,.08,[[0,2.35,z],[.05,2.62,z+s*.28],[0,2.8,z+s*.5]]);
        for (const y of [1.25,2.1]) this.oval(g,L.trim,-.12,y,z*.96,.2,.26,.24);
        for (const y of [3.42,3.52,3.62]) this.put(g,this.torus(.2,.045,6,14),0xc4a267,0,y,z,Math.PI/2);
        this.block(g,L.trim,0,.45,s*1.2,.6,.12,.14,0,.1);
      }
      return this.bake(g);
    }
    this.block(g,L.b,0,.27,0,.67,.54,3.98,.1);
    this.block(g,L.trim,0,.56,0,.72,.08,3.5,.03);
    for (const s of [-1,1]) {
      const z = 1.65*s;
      this.line(g,L.b,.18,[[0,.3,0],[0,.52,z*.653],[0,1.6,z*.97],[0,3.78,z]]);
      for (let i=0;i<9;i++) {
        const y = .879+i*.365;
        if (L.gem) {
          // Faceted crystal segments stacked along the arm.
          const m = this.mesh(this.cyl(.25,.17,.35,6),this.shiny(i%2?L.gem:L.a,true),0,y,z,0,i*.5);
          g.add(m);
        } else this.put(g,this.cyl(.2,.2,.368,18),i%2 ? L.a : L.b,0,y,z);
      }
      for(const y of [.75,2.2,3.36,3.76]) this.put(g,this.cyl(.28,.28,.12,16),L.trim,0,y,z);
      if (L.gem) {
        this.jewel(g,L.gem,0,4.4,z,tier===5?.62:.48);
        for (const [dz,dy] of [[-.34,.1],[.34,.1]]) this.jewel(g,tier===5?0xff7be6:L.a,0,3.98+dy,z+dz,.27);
        if (tier === 5) {
          for (const y of [1.5,2.75]) this.jewel(g,y>2?0xff4fd8:0x37e6ff,-.25,y,z,.2);
        }
      } else this.oval(g,tier===3?0xff3355:L.trim,0,4.07,z,.57,.6,.57);
    }
    if (tier >= 4) this.jewel(g,tier===5?0xff4fd8:0xffffff,-.36,.42,0,.34);
    return this.polish(g,L.shine ? [L.a,L.b,L.trim] : []);
  }
  item(kind) {
    const g = new T.Group();
    if (kind === 'flake') {
      this.put(g,this.cyl(.526,.526,.105,18),0x008aba,0,0,0,Math.PI/2);
      this.put(g,this.torus(.492,.042,6,24),0x78ffff,0,0,.054);
      for(let j=0;j<6;j++) {
        const a = j*Math.PI/3;
        for (const s of [-1,1]) {
          const x = .068*s, y = .26;
          this.block(g,snow,x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),.093,.059,.19,.05,0,a-s*.79);
        }
        this.block(g,snow,-Math.sin(a)*.187,Math.cos(a)*.187,.09,.069,.407,.057,0,a);
      }
    } else if (kind === 'diamond') {
      this.put(g,this.cyl(.41,.72,.4,8),0xff8aff,0,.351,0);
      this.put(g,this.cone(.72,.925,8),0xce35fc,0,-.308,0,Math.PI);
      this.put(g,this.torus(.71,.056),snow,0,.149,0,Math.PI/2);
    } else if(kind === 'ring') {
      this.put(g,this.torus(1.74,.148,7,36),gold,0,0,0,0,-.48);
      this.put(g,this.torus(1.72,.058,7,36),snow,0,0,.112,0,-.48);
      for (const x of [-.42,.267]) for (const s of [-1,1])
        this.block(g,gold,x,.288*s,0,.238,.91,.167,.05,s*.775);
    } else if (kind === 'gift') {
      this.block(g,0xe5284f,0,0,0,1.5,1.3,1.5,.05);
      this.block(g,gold,0,0,0,.32,1.34,1.56);
      this.block(g,gold,0,0,0,1.56,1.34,.32);
      this.block(g,0xff6a85,0,.62,0,1.66,.22,1.66,.04);
      for (const s of [-1,1]) this.put(g,this.torus(.3,.09),gold,0,.98,s*.28,0,Math.PI/2,s*.3);
    } else if (kind === 'ramp') {
      this.block(g,0x2a86dc,-.6,.52,0,5,.2,4.2,0,.25);
      for (const s of [-1,1]) {
        this.block(g,snow,-.6,.62,s*2.16,5.1,.32,.2,0,.25);
        for (let i=0;i<3;i++) this.put(g,this.box(.34,.08,1.35),gold,-1.7+i*1.3,.4+i*.33,s*.5,0,s*.7,.25);
      }
      this.block(g,0xb9e6ff,1.5,.5,0,.3,1,4.1);
    } else {
      for(const s of [-1,0,1]) {
        const h = s===0 ? 2 : 1.36;
        this.put(g,this.cone(.54,h,5),0xd6104d,s*.55,h*.48,0,0,0,-s*.286);
        this.put(g,this.cone(.214,h*.385,5),0xffb6cb,s*.658,h*.792,0,0,0,-s*.286);
      }
    }
    return this.bake(g);
  }
}
