import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { geo, mat, mesh } from '../materials.js';
import { compactModel } from '../obstacleViews.js';

// Soft, shared forms for the characters. All dynamic parts pivot around local origins.
export function soft(w, h, d, radius) {
  return geo(`soft:${w}:${h}:${d}:${radius}`, () => new RoundedBoxGeometry(w, h, d, 2, radius));
}

export function oval(m, x, y, z, w, h, d, tilt = 0) {
  const part = mesh(geo('portraitOval', () => new THREE.SphereGeometry(0.5, 14, 10)), m, x, y, z);
  part.scale.set(w, h, d);
  part.rotation.z = tilt;
  return part;
}

const ink = mat(0x21172c, { flatShading: false });
const white = mat(0xfffaf3, { flatShading: false });
const shine = mat(0xffffff, { emissive: 0x999999 });

// Put both catchlights on the same side so the eyes reflect a single key light.
export function eyePair(x, y, z, scale, bear = false) {
  const eyes = new THREE.Group();
  eyes.position.y = y;
  for (const s of [-1, 1]) {
    const cx = x * s;
    const iris = cx - s * 0.006 * scale;
    const add = (material, px, py, pz, w, h, d) =>
      eyes.add(oval(material, px, py * scale, z + pz * scale, w * scale, h * scale, d * scale));
    add(white, cx, 0, 0, 0.121, 0.14, 0.073);
    add(ink, iris, 0, -0.024, 0.093, 0.12, 0.061);
    add(shine, iris + 0.015 * scale, 0.023, -0.052, 0.029, 0.029, 0.012);
    add(shine, iris - 0.018 * scale, -0.025, -0.052, 0.013, 0.013, 0.009);
    if (!bear) eyes.add(oval(ink, cx, 0.054, z - 0.002, 0.126, 0.028, 0.035, -s * 0.1));
  }
  return compactModel(eyes);
}

export function boyPortrait(sm) {
  const face = new THREE.Group();
  const eyes = eyePair(0.103, -0.009, -0.245, 1);
  face.add(oval(sm.skin, 0, -0.062, -0.268, 0.09, 0.066, 0.066));
  for (const s of [-1, 1]) {
    face.add(oval(sm.skin, s * 0.264, -0.035, 0, 0.103, 0.135, 0.082));
    face.add(oval(mat(0xe38b69), s * 0.275, -0.035, -0.03, 0.046, 0.074, 0.03));
    face.add(oval(mat(0xf39379), s * 0.158, -0.087, -0.202, 0.089, 0.047, 0.046));
  }
  const smile = geo('smileArc', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.078, -0.109, -0.229),
    new THREE.Vector3(0, -0.181, -0.241),
    new THREE.Vector3(0.075, -0.119, -0.229)
  ), 12, 0.012, 6, false));
  face.add(mesh(smile, mat(0x762943), 0, 0, 0));
  const hair = new THREE.Group();
  hair.add(oval(sm.hair, 0, 0, 0.126, 0.553, 0.442, 0.346));
  for (const s of [-1, 1]) {
    face.add(oval(sm.hair, s * 0.109, 0.082, -0.238, 0.105, 0.027, 0.039, -s * 0.18));
    hair.add(oval(sm.hair, s * 0.227, 0.057, -0.104, 0.084, 0.219, 0.105, s * 0.13));
    hair.add(oval(sm.hair, s * 0.164, -0.084, 0.163, 0.167, 0.219, 0.154, -s * 0.35));
  }
  hair.add(oval(sm.hair, -0.064, 0.131, -0.204, 0.274, 0.082, 0.097, 0.19));
  return { face: compactModel(face), hair: compactModel(hair), eyes };
}

