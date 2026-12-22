import * as T from 'three';
import { mulberry32 } from '../logic/rng.js';
import { zoneAt } from '../logic/winter.js';
import { group, snow, gold, red } from './polarModels.js';

const LENGTH = 80;
const TILES = 5;
const EDGE = 7.15; // the markers of the track; the scenery starts behind them, on both sides
const accents = [0xff355c, 0x00ccda, 0x7fea59, 0xff9b25, 0xc786ff];
const ice = 0x9fe6ff, wood = 0x6b3426, glow = 0xffd260;

// Slightly irregular snow lines keep the peaks readable against the aurora.
// The distant ridge stays at the horizon while the nearer trees pass the sled.
function mountains(k, parent) {
  const geometry = k.geo('polar-ridge', () => {
    const vertices = [], colors = [], rng = mulberry32(3107);
    const face = (a,b,c,tint) => {
      vertices.push(...a,...b,...c);
      const {r,g,b:blue} = new T.Color(tint);
      for (let i=0;i<3;i++) colors.push(r,g,blue);
    };
    for (let i=-7;i<=7;i++) {
      const cx = 83+rng()*20, z = 14*i+2*rng();
      const h = Math.abs(i)<2 ? 11+rng()*6 : 21+rng()*15;
      const top = [cx,h,z+6*rng()-3];
      const foot = [], cap = [];
      for (let j=0;j<7;j++) {
        const a = j*Math.PI*2/7;
        const point = [cx+12*Math.sin(a), -3, z+19*Math.cos(a)];
        const f = .26+.32*rng();
        foot.push(point);
        cap.push(top.map((v,n) => v+(point[n]-v)*f));
      }
      for (let j=0;j<7;j++) {
        const n = (j+1)%7;
        face(top,cap[j],cap[n],0xe9f7ff);
        face(cap[j],foot[j],foot[n],0x7699d8);
        face(cap[n],cap[j],foot[n],0x7699d8);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return geo;
  });
  const mesh = k.mesh(geometry,k.mat(0xffffff,{vertexColors:true,side:T.DoubleSide,fog:false}));
  parent.add(mesh);
  return mesh;
}

// `s` is the side of the track: -1 left, 1 right.
function tree(k, bank, x, z, scale, color, cap = 0xdbf8ff) {
  k.block(bank,0x632737,x,.59*scale,z,.28*scale,1.2*scale,.28*scale);
  for (let j=0;j<3;j++) {
    const radius = 1.58-.31*j, y = j*1.14+1.78;
    k.put(bank,k.cone(radius,2.4,6),color,x,y*scale,z).scale.setScalar(scale);
    k.put(bank,k.cone(.84*radius,2.06,6),cap,x,(y+.31)*scale,z).scale.setScalar(scale);
  }
}
function forest(k, bank, s, rng, { near = .6, colors, cap, gaps = [] }) {
  for (let i=0;i<20;i++) {
    const x = 4*i+1.5;
    k.put(bank,k.sph(1,7,4),0xc9ebff,x,-.3,s*(9.4+rng())).scale.set(4,.73+rng()*.91,2.4);
    const free = !gaps.some(([a,b]) => x>a && x<b);
    if (free && rng()<near) tree(k,bank,x+rng()*1.7,s*(10.6+rng()*3),.6+.6*rng(),colors[i%colors.length],cap);
    if (i%2) tree(k,bank,x+rng()*2,s*(23+rng()*7),1.4+rng()*.9,0x103d70,cap);
  }
}

function chalet(k, bank, x, wall) {
  const z = 11.6;
  k.block(bank,wall,x,1.6,z,4.7,3.2,4.1);
  k.block(bank,wall,x,3.19,z,3.31,3.31,4.08,0,Math.PI/4);
  k.block(bank,0x562941,x+1.1,4.45,z+.3,.65,2.3,.7);
  k.block(bank,snow,x+1.1,5.65,z+.3,.81,.21,.9);
  for (const s of [-1,1]) {
    const a = x+s*1.37;
    k.block(bank,0x602538,a,3.67,z,4.09,.29,5.45,0,-s*.75);
    k.block(bank,snow,a,3.92,z,4.12,.32,5.54,0,-s*.75);
    k.block(bank,0xffcb59,a,1.46,z-2.08,1.12,1.28,.13);
    k.block(bank,0x662339,a,1.46,z-2.17,.085,1.28,.08);
    k.block(bank,0x662339,a,1.46,z-2.17,1.12,.085,.08);
    k.block(bank,snow,a,.79,z-2.18,1.43,.17,.37);
    k.block(bank,0xffd260,x-2.38,1.51,z+s*.91,.11,1.06,1.08);
    k.block(bank,0x662339,x-2.47,1.51,z+s*.91,.1,1.06,.08);
    k.block(bank,0x662339,x-2.47,1.51,z+s*.91,.1,.08,1.08);
    for (let i=1;i<=6;i++) k.put(bank,k.sph(.118,5,3),[red,gold,0x6eedff][i%3],x+.43*i*s,4.65-.4*i,z-2.7);
  }
  k.block(bank,0x54283a,x,1,z-2.08,.96,2,.19);
  k.block(bank,0xffda73,x,3.36,z-2.09,.77,.77,.11,0,Math.PI/4);
}

// Rotate just the sails. All posts, buildings and trees in a strip share a draw call.
function mill(k, bank) {
  const x = 33, z = 12.6;
  k.put(bank,k.cyl(1.37,2.28,7.9,10),0xffd7a4,x,3.95,z);
  for (let j=0;j<3;j++) {
    const y = 1.49+2.6*j, radius = 2.15-.3*j;
    k.put(bank,k.cyl(radius,radius+.09,.72,10),red,x,y,z);
    for (const angle of [.36,1.21]) {
      k.put(bank,k.box(.13,.74,.46),0xffde55,x-radius*Math.cos(angle),y+.85,z-radius*Math.sin(angle),0,-angle);
    }
  }
  k.put(bank,k.cyl(1.95,1.95,.28,10),0x6d2546,x,7.96,z);
  k.put(bank,k.cone(2.12,2.17,10),red,x,9.12,z);
  k.put(bank,k.cone(1.87,1.96,10),snow,x,9.41,z);
  k.put(bank,k.sph(.34,7,4),gold,x,10.43,z);
  const hub = new T.Group();
  hub.position.set(x-1.6,7.56,z-.87);
  hub.rotation.y = -.5;
  const rotor = group(hub);
  rotor.name = 'windmill-rotor';
  k.put(rotor,k.sph(.51,8,5),gold,0,0,0);
  for (let i=0;i<4;i++) {
    const a = i*Math.PI/2;
    const blade = (c,y,w,h) => k.put(rotor,k.box(.2,h,w),c,0,y*Math.cos(a),y*Math.sin(a),a);
    blade(0x612342,2.29,.19,4.58);
    blade(snow,3.33,.79,3.3);
    blade(red,4.48,.84,.72).position.x=-.04;
    blade(gold,1.91,.84,.28).position.x=-.04;
  }
  k.bake(rotor);
  return hub;
}


function igloo(k, bank, x, z, s, r) {
  k.put(bank,k.sph(1,12,8),0xe6f7ff,x,0,z).scale.set(r,r*.92,r);
  for (const y of [.25,.52,.76]) k.put(bank,k.torus(1,.025,4,20),0x9bcdf0,x,r*y*.92,z,Math.PI/2).scale.setScalar(r*Math.sqrt(1-y*y)*1.005);
  k.put(bank,k.cyl(.62,.62,1.5,10),0xc4e9ff,x-r*.72,.35,z-s*r*.62,Math.PI/2,0,.86*s).scale.setScalar(r/2.4);
  k.block(bank,glow,x-r*.98,.42,z-s*r*.88,.5,.8,.5);
}
function snowman(k, bank, x, z, size) {
  const ball = (y,r) => k.put(bank,k.sph(1,10,7),snow,x,y*size,z).scale.setScalar(r*size);
  ball(.8,1); ball(2.05,.72); ball(3.05,.52);
  k.put(bank,k.cone(.12,.7,6),0xff7a1c,x-.75*size,3.05*size,z,0,0,Math.PI/2).scale.setScalar(size);
  k.block(bank,red,x,2.56*size,z,1.12*size,.24*size,1.12*size);
  k.block(bank,0x232647,x,3.5*size,z,1.1*size,.1*size,1.1*size);
  k.block(bank,0x232647,x,3.86*size,z,.68*size,.66*size,.68*size);
  for (const d of [-.2,.2]) k.block(bank,0x232647,x-.48*size,3.2*size,z+d*size,.09*size,.12*size,.1*size);
}
function crystal(k, bank, x, z, h, color, tip = 0xf2fdff) {
  for (const [dx,dz,f,tilt] of [[0,0,1,0],[.9,.5,.62,-.28],[-.8,.4,.7,.25],[.2,-.9,.5,.12]]) {
    k.put(bank,k.cyl(.42,.62,1,6),color,x+dx*h*.16,h*f*.42,z+dz*h*.16,0,0,tilt).scale.set(h*.2,h*f*.86,h*.2);
    k.put(bank,k.cone(.42,.6,6),tip,x+dx*h*.16-Math.sin(tilt)*h*f*.57,h*f*(.42+.55*Math.cos(tilt)),z+dz*h*.16,0,0,tilt).scale.set(h*.2,h*f*.42,h*.2);
  }
}
function hut(k, bank, x, z, s, color) {
  for (const a of [-1.3,1.3]) for (const b of [-1,1]) k.block(bank,wood,x+a,.5,z+b,.2,1.4,.2);
  k.block(bank,wood,x,1.1,z,3.8,.2,3);
  k.block(bank,color,x,2.2,z,3,2.1,2.3);
  for (const b of [-1,1]) k.block(bank,snow,x,3.6,z+b*.72,3.5,.24,1.9).rotation.x = b*.62;
  k.block(bank,glow,x-1.53,2.2,z-s*.3,.08,.8,.8);
  k.block(bank,glow,x-.3,2.2,z-s*1.17,.9,.8,.08);
}
function lake(k, bank, x, z, length, width) {
  k.block(bank,0x2f9fe0,x,.02,z,length,.06,width);
  k.block(bank,0x7fdcff,x+length*.1,.06,z-width*.12,length*.5,.03,width*.28);
  k.block(bank,0xd9f7ff,x-length*.2,.07,z+width*.2,length*.22,.03,width*.12);
}
function iceberg(k, bank, x, z, r) {
  k.put(bank,k.cone(1,1.5,5),0xd9f5ff,x,r*.7,z,0,r).scale.setScalar(r);
  k.put(bank,k.cone(1,1.2,5),0x8fd3ff,x+r*.8,r*.4,z+r*.3,0,r*2).scale.setScalar(r*.65);
}
function lantern(k, bank, x, z, h) {
  k.block(bank,0x23264f,x,h/2,z,.2,h,.2);
  k.block(bank,0x23264f,x,h,z,1,.16,1);
  k.block(bank,glow,x,h+.55,z,.72,.95,.72);
  k.put(bank,k.cone(.8,.6,4),red,x,h+1.35,z,0,Math.PI/4);
  k.block(bank,snow,x,.12,z,.9,.3,.9);
}
function stall(k, bank, x, z, s, color) {
  k.block(bank,wood,x,.65,z,4,1.3,1.8);
  for (const a of [-1.85,1.85]) k.block(bank,wood,x+a,1.8,z-s*.7,.16,3.6,.16);
  for (let i=0;i<6;i++) k.block(bank,i%2?snow:color,x-1.9+i*.76,3.5,z-s*.1,.76,.16,2.9).rotation.x = s*.28;
  for (let i=0;i<5;i++) k.put(bank,k.sph(.24,6,4),[red,gold,0x46e58b,0x4fb8ff,0xb57bff][i],x-1.5+i*.75,1.5,z-s*.5);
}
function bigTree(k, bank, x, z) {
  tree(k,bank,x,z,2.9,0x08755f);
  const colors = [red,gold,0x54d9ff,0xff7bd0];
  for (let i=0;i<26;i++) {
    const f = i/26, a = i*2.4, r = 4.3*(1-f*.86);
    k.put(bank,k.sph(.3,6,4),colors[i%4],x+r*Math.cos(a),3.2+f*9.2,z+r*Math.sin(a));
  }
  k.put(bank,k.sph(1,4,2),gold,x,15,z).scale.setScalar(1.1);
}
function present(k, bank, x, z, w, color, ribbon) {
  k.block(bank,color,x,w/2,z,w,w,w);
  k.block(bank,ribbon,x,w/2,z,w*.2,w*1.03,w*1.03);
  k.block(bank,ribbon,x,w/2,z,w*1.03,w*1.03,w*.2);
}
function tower(k, bank, x, z, h, roof) {
  k.put(bank,k.cyl(1.7,2.1,1,10),0x8d93c8,x,h/2,z).scale.y = h;
  k.put(bank,k.cyl(2.2,1.9,.8,10),0xaab0e0,x,h,z);
  for (let i=0;i<8;i++) k.block(bank,0xaab0e0,x+2*Math.cos(i*Math.PI/4),h+.7,z+2*Math.sin(i*Math.PI/4),.6,.7,.6);
  k.put(bank,k.cone(2,4.4,10),roof,x,h+2.7,z);
  k.put(bank,k.cone(1.2,2.6,10),snow,x,h+3.8,z);
  for (let y=2;y<h-1;y+=2.6) k.block(bank,glow,x-1.95,y,z,.3,.9,.6);
}
function rocks(k, bank, x, z, r, color) {
  k.put(bank,k.sph(1,5,3),color,x,r*.3,z).scale.set(r*1.3,r,r);
  k.put(bank,k.sph(1,6,3),snow,x,r*.82,z).scale.set(r*.95,r*.5,r*.74);
}

// Every zone dresses both banks. They are different on purpose: the player reads speed from both sides.
const ZONES = [
  (k,b,s,rng) => {
    if (s>0) {
      forest(k,b,s,rng,{colors:[0x006a67,0x015278],gaps:[[4,14],[28,38],[54,66]]});
      const far = new T.Group(); far.position.z = 3.6; b.add(far);
      chalet(k,far,9,0xb6383e); chalet(k,far,60,0x265198);
      k.bake(far);
      return;
    }
    forest(k,b,s,rng,{near:.4,colors:[0x015278,0x006a67],gaps:[[3,34],[44,60]]});
    igloo(k,b,9,s*13,s,2.6); igloo(k,b,16,s*16,s,3.3); igloo(k,b,52,s*13.4,s,2.8);
    snowman(k,b,24,s*11.4,1.1); snowman(k,b,28,s*12.6,.75);
    lantern(k,b,20,s*9.8,2.4); lantern(k,b,57,s*9.8,2.4);
  },
  (k,b,s,rng) => {
    forest(k,b,s,rng,{near:s>0?.3:.1,colors:[0x0d5f8c,0x1d7f9d],cap:0xeafcff,gaps:s>0?[[10,24],[40,58]]:[[0,70]]});
    if (s>0) {
      for (const [x,z,h] of [[12,12,6],[19,16,9],[44,12.5,7],[52,17,11],[70,13,5]]) crystal(k,b,x,s*z,h,ice);
      return;
    }
    lake(k,b,38,s*19,72,17);
    for (const [x,z,r] of [[12,19,2.3],[34,23,3.2],[56,17,1.9],[70,22,2.7]]) iceberg(k,b,x,s*z,r);
    hut(k,b,22,s*12.6,s,0xd43a45); hut(k,b,47,s*12.8,s,0xf0a52b); hut(k,b,63,s*12.6,s,0x2f7fc9);
  },
  (k,b,s,rng) => {
    forest(k,b,s,rng,{near:.95,colors:[0x5f8fae,0x86aec4,0x3f7396],cap:0xffffff,gaps:s>0?[[34,46]]:[[14,24]]});
    for (let i=0;i<7;i++) {
      const x = 5+i*11+rng()*4, z = s*(16+rng()*4);
      k.block(b,0xe8eef6,x,3.4,z,.34,6.8,.34);
      for (const y of [1.6,3,4.6]) k.block(b,0x3a4766,x,y,z,.37,.16,.37);
      k.put(b,k.sph(1,6,4),0xcfe6f5,x,7,z).scale.set(1.9,1.4,1.9);
    }
    if (s>0) hut(k,b,40,s*13,s,0x7a4a2b);
    else { igloo(k,b,19,s*13,s,2.4); rocks(k,b,60,s*10.6,1.4,0x6b83b0); }
  },
  (k,b,s,rng) => {
    forest(k,b,s,rng,{near:.25,colors:[0x08755f,0x0b5f7a],gaps:[[4,40],[48,72]]});
    for (let i=0;i<5;i++) lantern(k,b,4+i*16,s*9.6,3.2);
    if (s>0) {
      stall(k,b,14,s*12.6,s,red); stall(k,b,22,s*12.6,s,0x17a673); stall(k,b,56,s*12.6,s,0x2f7fc9);
      chalet(k,b,34,0xa8324a); snowman(k,b,64,s*11.6,1);
      return;
    }
    bigTree(k,b,18,s*16);
    [[12,11.5,1.7,red,gold],[14.4,10.8,1.2,0x9141ed,snow],[23,11.3,1.9,0x00a992,gold],[25.6,10.7,1.1,0x2f7fc9,snow]].forEach(([x,z,w,c,r])=>present(k,b,x,s*z,w,c,r));
    stall(k,b,54,s*12.6,s,0xff8b1f); stall(k,b,62,s*12.6,s,red);
  },
  (k,b,s,rng) => {
    forest(k,b,s,rng,{near:.35,colors:[0x2c3f80,0x3c4f98],cap:0xc9d6ff,gaps:s>0?[[8,40]]:[[44,72]]});
    for (let i=0;i<5;i++) rocks(k,b,6+i*16+rng()*4,s*(10.4+rng()*1.4),1+rng()*1.3,0x55609c);
    if (s>0) {
      tower(k,b,14,s*17,11,0x8c2f7d); tower(k,b,32,s*17,14,0x5a3fc0);
      k.block(b,0x8d93c8,23,3.2,s*17,16,6.4,2);
      for (let i=0;i<7;i++) k.block(b,0xaab0e0,16.6+i*2.1,6.8,s*17,1,.9,2);
      for (const x of [20,26]) k.block(b,glow,x,3.4,s*15.95,1,1.8,.14);
    } else {
      for (const [x,z,h] of [[50,12.5,6],[58,17,10],[67,12.5,7]]) crystal(k,b,x,s*z,h,0xb98bff,0xffe6ff);
      tower(k,b,28,s*19,9,0xc23a5e);
    }
  },
];

export function buildPass(k, scene) {
  const root = group(scene);
  const ridge = mountains(k,root);
  ridge.scale.setScalar(2.6); // same picture as before, but behind the longer view of the fast sleigh
  const bank = new T.Group(), markers = new T.Group();
  for (let i=0;i<10;i++) {
    const x = i*8+3;
    // Soft ripples across the track: the eye measures the speed on them.
    k.block(bank,i%2?0xbfe4fb:0xe9fbff,x+4,.004,0,.7,.02,13.4);
    for (const side of [-1,1]) {
      const z = EDGE*side;
      const high = i%3===0;
      const h = high ? 1.95 : .82;
      k.block(bank,0x193464,x,h*.5,z,.126,h,.126);
      k.block(bank,snow,x,.12,z,.36,.25,.36);
      k.block(bank,0xffdf70,x,h,z,.23,.24,.23);
      k.block(markers,snow,x,h-.31,z,.17,.23,.17);
      if (high) {
        k.block(markers,snow,x,h-.51,z+side*.61,.07,.68,1.15);
        for (const sign of [-1,1]) {
          k.put(bank,k.box(.09,.105,.5),snow,x,h-.51+sign*.104,z+side*.61,-side*sign*.46);
        }
      }
    }
  }
  k.bake(bank);
  k.bake(markers);
  const accent = k.mat(0xffffff,{vertexColors:true,flatShading:true});
  markers.children[0].material = accent;
  const zones = ZONES.map((dress,i) => {
    const zone = new T.Group();
    zone.name = 'zone';
    for (const side of [-1,1]) {
      const b = group(zone);
      b.name = side<0 ? 'left' : 'right';
      dress(k,b,side,mulberry32(8182+i*31+side));
      k.bake(b);
    }
    if (i===0) {
      const base = group(zone,0,0,3.6);
      base.add(mill(k,base));
      k.bake(base);
    }
    return zone;
  });
  const tiles = Array.from({length:TILES}, () => {
    const tile = group(root);
    tile.add(bank.clone(),markers.clone(),...zones.map(z => z.clone()));
    return { tile, zones:tile.children.filter(o => o.name==='zone'), rotor:tile.getObjectByName('windmill-rotor') };
  });
  return (x,level) => {
    accent.color.setHex(accents[(level-1)%accents.length]);
    ridge.position.z = 3*Math.sin(x*.006+level);
    const first = Math.floor((x-24)/LENGTH);
    for (let i=0;i<TILES;i++) {
      const at = (first+i)*LENGTH, zone = zoneAt(level,Math.max(0,at));
      tiles[i].tile.position.x = at-x;
      tiles[i].zones.forEach((z,j) => { z.visible = j===zone; });
      tiles[i].rotor.rotation.x = x*.046+level;
    }
  };
}
