import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Smooth shapes for the characters: tapered swept tubes (hair locks, limbs, straps),
 * smooth spheres and lathed profiles. Everything is indexed with uvs so characters can be
 * merged into a few draw calls.
 */

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const smoothSphere = new THREE.SphereGeometry(1, 20, 14);
export const tinySphere = new THREE.SphereGeometry(1, 10, 7);
export const midSphere = new THREE.SphereGeometry(1, 14, 10);

/**
 * A tube swept along a smooth curve through `points`, tapering from r0 to r1, with an
 * elliptical cross-section (`flat` < 1 squashes it along `hint`, e.g. a flat lock of hair
 * lying on the head). `swell` puffs out the middle.
 */
export function sweep(points, { r0 = 0.1, r1 = 0.01, flat = 1, swell = 0, segs = 18, radial = 10, hint = null, ease = 1.3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const pos = [], uv = [], idx = [];
  let N = null;
  const T = new THREE.Vector3(), B = new THREE.Vector3(), tmp = new THREE.Vector3();
  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, P = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    if (!N) {
      N = (hint ? hint.clone() : P.clone()).normalize();
      N.sub(tmp.copy(T).multiplyScalar(N.dot(T)));
      if (N.lengthSq() < 1e-6) N.set(T.y, -T.x, 0);
      N.normalize();
    } else { N.sub(tmp.copy(T).multiplyScalar(N.dot(T))).normalize(); } // parallel transport: no twisting
    B.crossVectors(T, N);
    const r = (r0 + (r1 - r0) * Math.pow(t, ease)) * (1 + swell * Math.sin(Math.PI * t));
    rings.push(pos.length / 3);
    for (let j = 0; j < radial; j++) {
      const a = j / radial * Math.PI * 2, c = Math.cos(a) * flat * r, s = Math.sin(a) * r;
      pos.push(P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = rings[i] + j, b = rings[i] + (j + 1) % radial, c = rings[i + 1] + j, d = rings[i + 1] + (j + 1) % radial;
    idx.push(a, b, c, b, d, c);
  }
  // Caps at both ends.
  for (const [i, dir] of [[0, -1], [segs, 1]]) {
    const P = curve.getPointAt(i / segs), center = pos.length / 3;
    pos.push(P.x, P.y, P.z); uv.push(0.5, i / segs);
    for (let j = 0; j < radial; j++) {
      const a = rings[i] + j, b = rings[i] + (j + 1) % radial;
      if (dir < 0) idx.push(center, b, a); else idx.push(center, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A lathed (round) shape from [radius, y] pairs, bottom to top; `squash` scales depth. */
export function lathe(profile, { segs = 32, squash = 1, pleats = 0, pleatDepth = 0 } = {}) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const g = new THREE.LatheGeometry(pts, segs);
  if (pleats) { // ripple the radius toward the hem (skirts)
    const p = g.attributes.position, yMax = Math.max(...profile.map(q => q[1])), yMin = Math.min(...profile.map(q => q[1]));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(x, z), k = 1 + pleatDepth * Math.cos(a * pleats) * (yMax - y) / (yMax - yMin);
      p.setXYZ(i, x * k, y, z * k);
    }
  }
  if (pleats) g.computeVertexNormals();
  g.scale(1, 1, squash);
  return g;
}

/** An extruded flat shape (emblems, cap bills), made indexed for merging. */
export function extrude(shape, depth, bevel = 0.01, bevelThickness = bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  return mergeVertices(g.toNonIndexed(), 1e-4);
}

// Geometry cache: characters share geometry for the same parts.
const geoCache = new Map();
export const cached = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
