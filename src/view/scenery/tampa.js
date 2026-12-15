import * as THREE from 'three';
import { merged, part, rand, tint } from './common.js';

// A condensed, chamfered alphabet. Build the letters in mesh space to keep
// their proportions independent of installed fonts.
function outlines() {
  const shape = (rim, ...holes) => {
    const points = a => a.map(([x, y]) => new THREE.Vector2(x, y));
    const s = new THREE.Shape(points(rim));
    s.holes = holes.map(h => new THREE.Path(points(h)));
    return s;
  };
  const top = [[2,6],[4.4,6],[5,6.6],[5,7.5],[4.4,8],[2,8]];
  const B = shape([[0,0],[5.5,0],[7,1.5],[7,4],[6,5],[7,6],[7,8.5],[5.5,10],[0,10]],
    top, top.map(([x,y]) => [x,y-4]));
  const R = shape([[0,0],[2,0],[2,4],[3.1,4],[5,0],[7.4,0],[5.3,4],[7,5.6],[7,8.5],[5.5,10],[0,10]], top);
  const A = shape([[-.4,0],[1.8,0],[2.25,2],[4.75,2],[5.2,0],[7.4,0],[4.9,10],[2.1,10]], [[2.6,4],[4.4,4],[3.5,8]]);
  const S = shape([[0,1.6],[1.6,0],[5.4,0],[7,1.6],[7,4.6],[5.6,6],[2.5,6],[2,6.5],[2,7.5],[2.5,8],[4.5,8],[5,7.5],[5,7],[7,7],[7,8.4],[5.4,10],[1.6,10],[0,8.4],[0,5.4],[1.4,4],[4.5,4],[5,3.5],[5,2.5],[4.5,2],[2.5,2],[2,2.5],[2,3],[0,3]]);
  const O = shape([[0,1.8],[1.8,0],[5.2,0],[7,1.8],[7,8.2],[5.2,10],[1.8,10],[0,8.2]],
    [[2,2.7],[2.7,2],[4.3,2],[5,2.7],[5,7.3],[4.3,8],[2.7,8],[2,7.3]]);
  const V = shape([[-.4,10],[1.9,10],[3.5,3],[5.1,10],[7.4,10],[4.9,0],[2.1,0]]);
  return [B,R,A,S,O,V];
}

function lettering(letters, y) {
  const parts = [];
  const s = .82 * letters;
  const steel = 0x26394e;
  outlines().forEach((shape, i) => {
    const x = (i - 2.5) * 8.8 * s;
    const base = y + .064 * x;
    const z = 21.8 - x * x * .004;
    const glyph = new THREE.ExtrudeGeometry(shape, {
      depth: 1.1, bevelThickness: .14, bevelSize: .12, bevelSegments: 1,
    });
    glyph.translate(-3.5, 0, 0).scale(s,s,s);
    part(glyph, steel, x, base, z);
    const { normal, color } = glyph.attributes;
    for (let k = 0; k < color.count; k++) {
      if (normal.getZ(k) > .9) color.setXYZ(k, 1, 1, 1);
      else if (normal.getZ(k) > .4) color.setXYZ(k, .51, .65, .8);
    }
    parts.push(glyph);
    for (const dx of [-2.2,2.2]) {
      const brace = new THREE.BoxGeometry(.24, 13, .26).rotateX(.36);
      parts.push(part(brace, steel, x + dx*s, base-5.8, z-2.45));
    }
    parts.push(part(new THREE.BoxGeometry(7*s, .33, .5), steel, x, base-.17, z));
  });
  const sign = new THREE.Mesh(merged(parts), new THREE.MeshBasicMaterial({ vertexColors:true, fog:false, toneMapped:false }));
  sign.name = 'BRASOV';
  return sign;
}

// The skyline, woods and mast share the same height field. Only the front
// slope is needed because the backdrop always faces the chase camera.
export function buildTampa({ x = 0, z = -150, winter = false, haze = 0xd7e7f6, hazeK = .35, scale = 1, tall = 1, letters = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x,0,z);
  g.scale.setScalar(scale);
  const r = rand(77);
  const pos = [], colors = [];
  const dark = new THREE.Color(tint(winter ? 0x203951 : 0x153b39, haze, hazeK*.37));
  const light = new THREE.Color(tint(winter ? 0xe9f7ff : 0x82aa56, haze, hazeK*.55));
  const c = new THREE.Color();
  function point(u,v,w,t) {
    pos.push(u,v,w);
    c.copy(dark).lerp(light,t);
    colors.push(c.r,c.g,c.b);
  }
  function height(u,w) {
    const ridge = 40 - .0049*(u-6)**2 + 1.25*Math.sin(u*.14) + .5*Math.sin(u*.48);
    return tall * (ridge - .048*w*w + .8*Math.cos(.26*u+.3*w)) - 8;
  }
  function tone(u,w) {
    return .17 + .075*Math.sin(.28*u + w*.17) + .065*Math.sin(.65*u - w*.47);
  }
  const corner = (u,w) => point(u,height(u,w),w,tone(u,w));
  for (let u=-90; u<90; u+=3) {
    for (let w=0; w<36; w+=3) {
      corner(u,w); corner(u+3,w+3); corner(u+3,w);
      corner(u,w); corner(u,w+3); corner(u+3,w+3);
    }
  }
  const base = 27.5*tall - 8 - 3.8*letters;
  for (let i=0; i<3300; i++) {
    const u = r()*176-88, w = r()*31;
    const v = height(u,w);
    if (v < -4) continue;
    const h = 1.4+r()*2.6, rad = h*.32;
    if (Math.abs(u)<23*letters && w>18 && v+h>base+.064*u-2.6*letters) continue;
    const shade = tone(u,w) * (.25+r());
    point(u-rad,v-.5,w,shade); point(u+rad,v-.5,w,shade); point(u,v+h,w,shade+(winter ? .48 : .19));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors:true, fog:false });
  g.add(new THREE.Mesh(geometry, mat), lettering(letters,base));

  const mastY = height(-30,0);
  const tower = [
    part(new THREE.CylinderGeometry(.13,.74,15,5), 0x364459,-30,mastY+6,0),
    part(new THREE.CylinderGeometry(1.05,1.05,.55,6),0x526576,-30,mastY+7,0),
    part(new THREE.SphereGeometry(.33,6,4),0xff594c,-30,mastY+13.5,0),
  ];
  g.add(new THREE.Mesh(merged(tower),mat));
  return g;
}
