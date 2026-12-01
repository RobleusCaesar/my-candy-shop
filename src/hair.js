import * as THREE from 'three';
import { V, sweep, smoothSphere, midSphere, cached } from './sculpt.js';
import { HR } from './face.js';

/*
 * Hairstyles built from smooth, tapered locks of hair swept over a scalp cap, in three
 * tones (base, lighter and darker) so the strands read like the concept art.
 *
 * Each style returns parts: { geo, tone: 'a' | 'b' | 'c' | 'tie', top?: true }. Parts marked
 * `top` sit on the crown and are left off under a hat. Everything is in head space
 * (head centre at the origin, face toward +z).
 */

// A point on (or above, s > 1) the head: theta from the top (0) down, phi from the front toward +x.
export const sp = (theta, phi, s = 1) => V(HR.x * s * Math.sin(theta) * Math.sin(phi), HR.y * s * Math.cos(theta), HR.z * s * Math.sin(theta) * Math.cos(phi));
const add = (a, b) => a.clone().add(b);

// The scalp: a shell over the head whose edge follows a hairline (front, side and back
// limits, in radians from the top). Below the hairline it tucks inside the head.
function scalp({ front = 0.55, side = 1.6, back = 2.05, thick = 1.1 }) {
  return cached(`scalp|${front}|${side}|${back}|${thick}`, () => {
    const g = new THREE.SphereGeometry(1, 46, 30), p = g.attributes.position;
    const pw = Math.log((side - front) / (back - front)) / Math.log(0.5);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const theta = Math.acos(THREE.MathUtils.clamp(y, -1, 1)), phi = Math.atan2(x, z);
      const f = (1 - Math.cos(phi)) / 2, lim = front + (back - front) * Math.pow(f, pw);
      const s = thick - (thick - 0.92) * THREE.MathUtils.smoothstep(theta, lim - 0.02, lim + 0.2);
      p.setXYZ(i, x * HR.x * s, y * HR.y * s, z * HR.z * s);
    }
    g.computeVertexNormals();
    return g;
  });
}

const L = (pts, o = {}) => sweep(pts, { segs: 14, radial: 7, ...o });

// Side-swept bangs: locks from a parting on the hero's right, sweeping across the forehead.
function sweptBangs(n = 9, len = 1.2, lift = 1.12) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), tip = -0.7 + t * 1.5, root = -0.42 + t * 0.4;
    out.push({ geo: L([sp(0.2, root, 0.99), sp(0.58, (root + tip) / 2 + 0.05, lift), sp(0.95, tip, lift - 0.01), sp(len - 0.14 * Math.abs(t - 0.55), tip + 0.12, 1.05)], { r0: 0.17, r1: 0.03, flat: 0.4, swell: 0.35 }), tone: k % 3 === 1 ? 'b' : k % 3 === 2 ? 'c' : 'a', top: true });
  }
  return out;
}
// Centre-parted bangs falling to each side.
function partedBangs(len = 1.12) {
  const out = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const tip = sx * (0.18 + k * 0.2), root = sx * 0.05;
    out.push({ geo: L([sp(0.15, root, 0.99), sp(0.55, sx * (0.1 + k * 0.12), 1.12), sp(0.95, tip, 1.11), sp(len + k * 0.06, tip + sx * 0.12, 1.05)], { r0: 0.17, r1: 0.03, flat: 0.4, swell: 0.3 }), tone: k === 1 ? 'b' : k === 3 ? 'c' : 'a', top: true });
  }
  return out;
}
// A blunt fringe straight across (bob).
function bluntBangs() {
  const out = [];
  for (let k = 0; k < 7; k++) {
    const phi = -0.62 + k * 0.207;
    out.push({ geo: L([sp(0.2, phi * 0.4, 0.99), sp(0.6, phi * 0.85, 1.13), sp(1.0, phi, 1.12), sp(1.22, phi, 1.06)], { r0: 0.17, r1: 0.07, flat: 0.4, swell: 0.2 }), tone: k % 3 === 2 ? 'b' : 'a', top: true });
  }
  return out;
}
// Locks framing the face, falling to `drop` below the head centre.
function faceFrame(drop = 0.7, out = 0) {
  const parts = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {
    const phi = sx * (1.0 + k * 0.28);
    parts.push({ geo: L([sp(0.45, phi * 0.8, 0.99), sp(1.2, phi, 1.12), sp(1.75, phi + sx * 0.05, 1.12 + out), add(sp(2.1, phi, 1.08 + out), V(0, -drop * 0.4, 0.04)), add(sp(2.1, phi, 1.0 + out), V(sx * 0.02, -drop, 0.08))], { r0: 0.13, r1: 0.01, flat: 0.5, swell: 0.3 }), tone: k ? 'c' : 'a' });
  }
  return parts;
}
// A bunch of wavy locks hanging from `from`, spreading down to `drop` below it.
function tail(from, { n = 9, drop = 1.6, spread = 0.2, out = V(0, 0, -1), lift = 0.25, r0 = 0.13, wave = 0.08 } = {}) {
  const parts = [], side = new THREE.Vector3().crossVectors(V(0, 1, 0), out).normalize();
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0 : k / (n - 1) - 0.5, w = (k % 2 ? 1 : -1) * wave, d = drop * (0.85 + ((k * 37) % 10) / 60);
    const at = (s, y, o) => add(from, side.clone().multiplyScalar(t * spread * s + (s > 1 ? w * Math.sin(y * 4 + k) : 0)).add(out.clone().multiplyScalar(o)).add(V(0, y, 0)));
    parts.push({ geo: L([at(0.3, 0, 0.02), at(1, lift * 0.5, 0.2), at(1.8, -d * 0.2, 0.42), at(2.3, -d * 0.5, 0.48), at(2.0, -d * 0.78, 0.42), at(1.4, -d, 0.32)], { r0, r1: 0.01, flat: 0.62, swell: 0.45, hint: out, segs: 20 }), tone: ['a', 'b', 'a', 'c'][k % 4] });
  }
  return parts;
}
// A coil of hair (curls, buns): a spiral swept around `axis` at `at`.
function coil(at, axis, { turns = 1.5, rad = 0.07, rise = 0.12, r0 = 0.05, shrink = 0.2, segs = 22 } = {}) {
  const n = axis.clone().normalize(), a = new THREE.Vector3().crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), b = new THREE.Vector3().crossVectors(n, a);
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, ang = u * turns * Math.PI * 2, r = rad * (1 - shrink * u);
    pts.push(at.clone().addScaledVector(a, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r).addScaledVector(n, rise * u));
  }
  return sweep(pts, { r0, r1: r0 * 0.6, flat: 1, segs: Math.min(segs, 14), radial: 6, hint: n });
}

const STYLES = {
  ponytail() {
    const tie = sp(0.8, Math.PI, 1.04);
    return [
      { geo: scalp({ front: 0.5, side: 1.55, back: 1.95 }), tone: 'a' },
      ...sweptBangs(6),
      ...faceFrame(0.35).filter((_, i) => i % 2 === 0),
      ...tail(tie, { n: 10, drop: 1.7, spread: 0.24, out: V(0, 0.15, -1).normalize(), lift: 0.35 }),
      { geo: cached('tie|pony', () => { const g = new THREE.TorusGeometry(0.1, 0.045, 10, 24); g.rotateX(0.3); g.translate(tie.x, tie.y, tie.z - 0.04); return g; }), tone: 'tie' },
    ];
  },
  pigtails() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.7, back: 2.0 }), tone: 'a' }, ...partedBangs()];
    for (const sx of [-1, 1]) {
      const tie = sp(1.35, sx * 1.95, 1.04);
      parts.push(...tail(tie, { n: 6, drop: 1.1, spread: 0.16, out: V(sx, -0.15, -0.35).normalize(), lift: 0.2, r0: 0.11 }));
      parts.push({ geo: cached(`tie|pig${sx}`, () => { const g = new THREE.TorusGeometry(0.085, 0.04, 10, 22); g.rotateY(sx * 1.2); g.translate(tie.x + sx * 0.03, tie.y, tie.z - 0.02); return g; }), tone: 'tie' });
    }
    return parts;
  },
  braids() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.75, back: 2.1 }), tone: 'a' }, ...partedBangs()];
    for (const sx of [-1, 1]) {
      // Hair gathered from behind the ear into a braid that falls over the shoulder.
      parts.push({ geo: L([sp(0.9, sx * 1.6, 1.0), sp(1.5, sx * 1.75, 1.12), sp(1.95, sx * 1.6, 1.1)], { r0: 0.15, r1: 0.12, flat: 0.6, swell: 0.1 }), tone: 'a' });
      parts.push({ geo: cached(`braid${sx}`, () => {
        const geos = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        const start = sp(1.95, sx * 1.6, 1.08);
        for (let k = 0; k < 9; k++) {
          const p = V(start.x - sx * k * 0.008, start.y - 0.12 - k * 0.135, start.z + 0.05 + k * 0.025);
          q.setFromEuler(new THREE.Euler(0.2, 0, (k % 2 ? 0.55 : -0.55)));
          const r = 0.13 - k * 0.005; s.set(r, r * 0.85, r * 0.8);
          geos.push(midSphere.clone().applyMatrix4(m.compose(p, q, s)));
        }
        return mergeAll(geos);
      }), tone: 'a' });
      const end = sp(1.95, sx * 1.6, 1.08);
      parts.push({ geo: L([V(end.x - sx * 0.07, end.y - 1.3, end.z + 0.27), V(end.x - sx * 0.08, end.y - 1.45, end.z + 0.3), V(end.x - sx * 0.06, end.y - 1.6, end.z + 0.32)], { r0: 0.08, r1: 0.01, flat: 0.8, swell: 0.4 }), tone: 'a' });
      parts.push({ geo: cached(`braidTie${sx}`, () => { const g = new THREE.TorusGeometry(0.075, 0.035, 8, 18); g.rotateX(Math.PI / 2); g.translate(end.x - sx * 0.07, end.y - 1.28, end.z + 0.27); return g; }), tone: 'tie' });
    }
    return parts;
  },
  buns() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.55, back: 1.95 }), tone: 'a' }, ...sweptBangs(6)];
    for (const sx of [-1, 1]) {
      const c = sp(0.55, sx * 1.15, 1.12), n = c.clone().normalize();
      parts.push({ geo: cached(`bunBall${sx}`, () => smoothSphere.clone().scale(0.22, 0.22, 0.22).translate(c.x + n.x * 0.06, c.y + n.y * 0.06, c.z + n.z * 0.06)), tone: 'c', top: true });
      parts.push({ geo: cached(`bunCoil${sx}`, () => coil(c, n, { turns: 2.4, rad: 0.17, rise: 0.2, r0: 0.085, shrink: 0.75, segs: 40 })), tone: 'a', top: true });
    }
    return parts;
  },
  long() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.8, back: 2.2 }), tone: 'a' }, ...sweptBangs(6), ...faceFrame(1.05, 0.02)];
    for (let k = 0; k < 15; k++) {
      const phi = Math.PI + (k - 7) * 0.15, w = (k % 2 ? 1 : -1) * 0.07;
      const base = sp(2.15, phi, 1.12), o = base.clone().setY(0).normalize();
      parts.push({ geo: L([sp(0.4, phi, 1.0), sp(1.4, phi, 1.14), base, add(base, V(o.x * 0.06 + w, -0.4, o.z * 0.06)), add(base, V(o.x * 0.1 - w, -0.85, o.z * 0.1)), add(base, V(o.x * 0.08 + w, -1.3, o.z * 0.06))], { r0: 0.2, r1: 0.025, flat: 0.45, swell: 0.35, segs: 22 }), tone: ['a', 'b', 'a', 'c'][k % 4] });
    }
    return parts;
  },
  bob() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.85, back: 2.05 }), tone: 'a' }, ...bluntBangs()];
    for (let k = 0; k < 15; k++) {
      const phi = 0.95 + k * ((2 * Math.PI - 1.9) / 14);
      parts.push({ geo: L([sp(0.3, phi, 1.0), sp(1.2, phi, 1.15), sp(1.8, phi, 1.15), sp(2.05, phi, 1.06), sp(2.0, phi, 0.95)], { r0: 0.17, r1: 0.05, flat: 0.5, swell: 0.2 }), tone: ['a', 'b', 'c'][k % 3] });
    }
    return parts;
  },
  curly() {
    const parts = [{ geo: scalp({ front: 0.62, side: 1.5, back: 1.95, thick: 1.1 }), tone: 'c' }];
    let k = 0;
    for (const [theta, n] of [[0.15, 3], [0.45, 8], [0.78, 11], [1.1, 12], [1.4, 10]]) for (let i = 0; i < n; i++) {
      const phi = i / n * Math.PI * 2 + theta * 1.7;
      if (Math.cos(phi) > 0.45 && theta > 0.9) continue; // keep the face clear
      const at = sp(theta, phi, 1.06);
      parts.push({ geo: coil(at, at.clone().normalize(), { turns: 1.3, rad: 0.075, rise: 0.12, r0: 0.06, shrink: 0.3 }), tone: ['a', 'b', 'a', 'c'][k++ % 4], top: theta < 0.9 });
    }
    return parts;
  },
  short() {
    const parts = [{ geo: scalp({ front: 0.62, side: 1.45, back: 1.9, thick: 1.1 }), tone: 'a' }];
    for (let k = 0; k < 8; k++) {
      const phi = -0.75 + k * 0.21;
      parts.push({ geo: L([sp(0.15, phi * 0.3, 1.0), sp(0.55, phi * 0.8, 1.16), sp(0.85, phi + 0.06, 1.15), sp(1.05, phi + 0.12, 1.08)], { r0: 0.15, r1: 0.025, flat: 0.45, swell: 0.25 }), tone: k % 3 === 1 ? 'b' : 'a', top: true });
    }
    for (const sx of [-1, 1]) parts.push({ geo: L([sp(0.9, sx * 1.25, 1.02), sp(1.35, sx * 1.35, 1.09), sp(1.6, sx * 1.4, 1.06)], { r0: 0.11, r1: 0.02, flat: 0.5 }), tone: 'c' });
    return parts;
  },
  swoop() {
    const parts = [{ geo: scalp({ front: 0.6, side: 1.45, back: 1.9, thick: 1.08 }), tone: 'a' }];
    // A big side-swept fringe that rises off the forehead.
    for (let k = 0; k < 8; k++) {
      const t = k / 7, root = -0.95 + t * 0.7, tip = -0.55 + t * 1.35;
      parts.push({ geo: L([sp(0.4, root, 0.99), sp(0.28, (root + tip) / 2, 1.2), sp(0.5, tip, 1.27), sp(0.8, tip + 0.18, 1.2)], { r0: 0.19, r1: 0.025, flat: 0.45, swell: 0.35 }), tone: k % 3 === 1 ? 'b' : 'a', top: true });
    }
    parts.push(...sweptBangs(7, 1.02, 1.12));
    for (let k = 0; k < 6; k++) {
      const phi = 1.9 + k * 0.5;
      parts.push({ geo: L([sp(0.25, phi, 1.0), sp(0.9, phi, 1.14), sp(1.35, phi, 1.12)], { r0: 0.14, r1: 0.02, flat: 0.5 }), tone: k % 2 ? 'c' : 'a' });
    }
    return parts;
  },
  spiky() {
    const parts = [{ geo: scalp({ front: 0.62, side: 1.45, back: 1.9, thick: 1.08 }), tone: 'a' }];
    let k = 0;
    for (const [theta, n] of [[0.1, 3], [0.4, 8], [0.72, 11], [1.05, 10], [1.4, 8]]) for (let i = 0; i < n; i++) {
      const phi = i / n * Math.PI * 2 + theta;
      if (theta > 0.95 && Math.cos(phi) > 0.2) continue;
      const r = sp(theta, phi, 1.0), n2 = r.clone().normalize(), up = V(0, 1, 0);
      const dir = n2.clone().multiplyScalar(0.75).add(up.multiplyScalar(0.35)).add(V(0, 0, Math.cos(phi) > 0.6 ? 0.25 : 0)).normalize();
      parts.push({ geo: L([r, add(r, dir.clone().multiplyScalar(0.14)), add(r, dir.clone().multiplyScalar(0.32))], { r0: 0.17, r1: 0.01, flat: 0.7, ease: 0.9, segs: 8 }), tone: ['a', 'b', 'c'][k++ % 3], top: theta < 1 });
    }
    return parts;
  },
  // A big round cloud of soft curls.
  afro() {
    const parts = [{ geo: scalp({ front: 0.58, side: 1.55, back: 2.0, thick: 1.1 }), tone: 'c' }];
    let k = 0;
    for (const [theta, n] of [[0.0, 1], [0.32, 7], [0.64, 12], [0.96, 15], [1.28, 15], [1.6, 13], [1.9, 9]]) for (let i = 0; i < n; i++) {
      const phi = i / n * Math.PI * 2 + theta * 1.3;
      if (Math.cos(phi) > 0.3 && theta > 0.8) continue; // keep the face clear
      const c = sp(theta, phi, 1.3), r = 0.25 + ((i * 7 + k) % 5) * 0.012;
      parts.push({ geo: cached(`afro|${theta}|${i}`, () => midSphere.clone().scale(r, r * 0.92, r).translate(c.x, c.y, c.z)), tone: ['a', 'b', 'a', 'c'][k++ % 4], top: theta < 0.9 });
    }
    return parts;
  },
  // Short sides and a tall crest of spikes from the forehead to the back.
  mohawk() {
    const parts = [{ geo: scalp({ front: 0.75, side: 1.4, back: 1.9, thick: 1.02 }), tone: 'c' }];
    for (let k = 0; k < 11; k++) {
      const u = -0.6 + k * 0.22, theta = Math.abs(u), phi = u < 0 ? 0 : Math.PI;
      const r = sp(theta, phi, 1.0), out = r.clone().normalize(), back = V(0, 0, -1);
      const h = 0.5 + 0.32 * Math.sin((k / 10) * Math.PI);
      const dir = out.clone().multiplyScalar(0.85).add(back.multiplyScalar(0.3)).normalize();
      parts.push({ geo: L([r, add(r, dir.clone().multiplyScalar(h * 0.45)), add(r, dir.clone().multiplyScalar(h))], { r0: 0.19, r1: 0.01, flat: 0.4, ease: 0.9, segs: 8, hint: V(1, 0, 0) }), tone: ['a', 'b', 'a', 'c'][k % 4], top: true });
    }
    return parts;
  },
  // One ponytail swung over to the side.
  sideTail() {
    const tie = sp(1.25, 1.7, 1.05);
    return [
      { geo: scalp({ front: 0.5, side: 1.6, back: 2.0 }), tone: 'a' },
      ...sweptBangs(7),
      ...faceFrame(0.4).filter((_, i) => i === 0),
      ...tail(tie, { n: 9, drop: 1.55, spread: 0.22, out: V(0.85, -0.05, -0.45).normalize(), lift: 0.3 }),
      { geo: cached('tie|side', () => { const g = new THREE.TorusGeometry(0.1, 0.045, 10, 24); g.rotateY(1.1); g.translate(tie.x + 0.03, tie.y, tie.z - 0.02); return g; }), tone: 'tie' },
    ];
  },
  // Sleek hair swept up into a big round bun on top of the head.
  ballerina() {
    const c = sp(0.12, Math.PI, 1.1), n = V(0, 1, -0.2).normalize();
    const parts = [{ geo: scalp({ front: 0.42, side: 1.75, back: 2.1, thick: 1.07 }), tone: 'a' }];
    for (let k = 0; k < 14; k++) {
      const phi = 0.8 + k * ((2 * Math.PI - 1.6) / 13);
      parts.push({ geo: L([sp(1.8, phi, 0.99), sp(1.2, phi, 1.07), sp(0.6, phi + (Math.PI - phi) * 0.35, 1.09), sp(0.25, Math.PI, 1.08)], { r0: 0.13, r1: 0.05, flat: 0.4, swell: 0.1 }), tone: k % 3 === 1 ? 'b' : 'a' });
    }
    parts.push({ geo: cached('topBunBall', () => smoothSphere.clone().scale(0.33, 0.27, 0.33).translate(c.x + n.x * 0.2, c.y + n.y * 0.2, c.z + n.z * 0.2)), tone: 'c', top: true });
    parts.push({ geo: cached('topBunCoil', () => coil(c, n, { turns: 2.6, rad: 0.26, rise: 0.32, r0: 0.11, shrink: 0.72, segs: 40 })), tone: 'a', top: true });
    parts.push({ geo: cached('topBunTie', () => { const g = new THREE.TorusGeometry(0.27, 0.04, 10, 28); g.rotateX(Math.PI / 2 - 0.2); g.translate(c.x + n.x * 0.04, c.y + n.y * 0.04, c.z + n.z * 0.04); return g; }), tone: 'tie', top: true });
    return parts;
  },
  // High twin tails that fall past the shoulders.
  twintails() {
    const parts = [{ geo: scalp({ front: 0.5, side: 1.7, back: 2.0 }), tone: 'a' }, ...bluntBangs()];
    for (const sx of [-1, 1]) {
      const tie = sp(0.62, sx * 1.45, 1.07);
      parts.push(...tail(tie, { n: 8, drop: 2.2, spread: 0.2, out: V(sx * 0.9, 0.3, -0.3).normalize(), lift: 0.5, r0: 0.12, wave: 0.12 }));
      parts.push({ geo: cached(`tie|twin${sx}`, () => { const g = new THREE.TorusGeometry(0.1, 0.05, 10, 22); g.rotateY(sx * 1.0); g.rotateX(0.4); g.translate(tie.x + sx * 0.03, tie.y, tie.z); return g; }), tone: 'tie' });
      for (const dz of [-1, 1]) parts.push({ geo: cached(`twinBow${sx}${dz}`, () => smoothSphere.clone().scale(0.05, 0.09, 0.13).translate(tie.x + sx * 0.05, tie.y + 0.03, tie.z + dz * 0.13)), tone: 'tie' });
    }
    return parts;
  },
  // Rope-like locs falling to the shoulders, a few wrapped in gold cuffs.
  locs() {
    const parts = [{ geo: scalp({ front: 0.55, side: 1.7, back: 2.05, thick: 1.08 }), tone: 'a' }];
    for (let k = 0; k < 22; k++) {
      const phi = 0.78 + k * ((2 * Math.PI - 1.56) / 21), base = sp(2.0, phi, 1.12), o = base.clone().setY(0).normalize();
      const drop = 0.45 + ((k * 5) % 7) * 0.05;
      parts.push({ geo: L([sp(0.25, phi, 1.0), sp(1.1, phi, 1.13), sp(1.75, phi, 1.14), base, add(base, V(o.x * 0.04, -drop, o.z * 0.04))], { r0: 0.075, r1: 0.06, flat: 1, swell: 0.05, segs: 18, radial: 7 }), tone: ['a', 'b', 'c'][k % 3] });
      if (k % 4 === 1) parts.push({ geo: cached(`locCuff${k}`, () => { const g = new THREE.CylinderGeometry(0.075, 0.075, 0.08, 12); g.translate(base.x + o.x * 0.02, base.y - drop * 0.45, base.z + o.z * 0.02); return g; }), tone: 'tie' });
    }
    for (let k = 0; k < 5; k++) { // a few swept back over the top
      const phi = -0.5 + k * 0.25;
      parts.push({ geo: L([sp(0.55, phi, 1.0), sp(0.3, phi * 0.6, 1.12), sp(0.4, Math.PI - phi * 0.6, 1.13), sp(0.9, Math.PI - phi, 1.12)], { r0: 0.075, r1: 0.065, flat: 1, segs: 14 }), tone: 'b', top: true });
    }
    return parts;
  },
};

function mergeAll(geos) {
  let pos = [], nor = [], uv = [], idx = [], base = 0;
  for (const g of geos) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

/** Hair parts for a style, cached (geometry doesn't depend on colour). */
export function hairParts(style) {
  return cached(`hair|${style}`, () => (STYLES[style] ?? STYLES.ponytail)());
}
export const PONYTAIL_TIE = sp(0.8, Math.PI, 1.04);
