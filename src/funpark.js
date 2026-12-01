import * as THREE from 'three';
import { mat, M, cylGeo, coneGeo, capsuleGeo, mesh, cube, ball, label, world, colliders, block, tileMaterial, grassMaterial, lamp, tree, bench } from './kit.js';
import { board } from './decor.js';
import { glow } from './southside.js';
import { trough } from './westside.js';

/*
 * Freya's Funland: the theme park south of City Hall. Walk down past City Hall from the end of
 * Maple Street to the ticket gate ($20, free for the mayor). Inside: a Ferris wheel, a roller
 * coaster, the Tilt-a-Whirl, the teacups, a carousel and kiddie planes for little ones, a splash
 * zone with water slides, and food stands (hot dogs, cotton candy, soda, Dippy Dots). Freya the
 * gray cat and her friends walk around. main.js handles riding, buying, guests and mascots.
 */
export const PARK = { x0: 57.5, x1: 156, z0: 36, z1: 150, plaza: 26.6, gateX: 74 };
const P = PARK;

const BULB_COLORS = ['#ff5f97', '#ffd166', '#7cf0a0', '#8fb8ff', '#ffffff'];
const bulbs = BULB_COLORS.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.4 }));
const seat = (parent, x, y, z, yaw = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = yaw; parent.add(o); return o; };

// ---------------------------------------------------------------------------
// Ground, fences, the entrance plaza and the gate.
// ---------------------------------------------------------------------------
function grounds() {
  cube(world, 160, -0.3, 60, 60, 0.6, 220, grassMaterial(60, 220), false);   // more land to the east
  const pave = tileMaterial('#f6e6d4', '#efd8c6', 99, 124, 2.5, { grout: '#e2c8b2' });
  cube(world, (P.x0 + P.x1) / 2, 0.012, (P.plaza + P.z1) / 2, P.x1 - P.x0, 0.02, P.z1 - P.plaza, pave, false);
  // Grass islands with trees and flowers, so it isn't all paving.
  for (const [x, z, w, d] of [[62, 60, 6, 14], [88, 44, 8, 8], [124, 84, 18, 10], [150, 90, 9, 14], [90, 108, 10, 10]]) {
    cube(world, x, 0.03, z, w, 0.04, d, mat('#9cc97a'), false);
    tree(x, z, 0.85); block(x, z, 1.4, 1.4);
  }
  // Fences (painted candy-stripe rails) around the park.
  const rail = mat('#ffffff', 0.5), post = mat('#e8455a', 0.5);
  const fence = (x0, z0, x1, z1, solid = true) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 3)), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) mesh(cylGeo, post, world, x0 + (x1 - x0) * i / n, 0.8, z0 + (z1 - z0) * i / n, 0.22, 1.6, 0.22);
    for (const y of [0.7, 1.35]) { const r = cube(world, (x0 + x1) / 2, y, (z0 + z1) / 2, len, 0.1, 0.1, rail, false); r.rotation.y = ry; }
    if (solid) block((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.8, Math.abs(z1 - z0) + 0.8);
  };
  const g0 = P.gateX - 5, g1 = P.gateX + 5;
  fence(P.x0, P.z0, g0 - 2.2, P.z0); fence(g1 + 2.2, P.z0, 90, P.z0); fence(90, P.z0, P.x1, P.z0);
  fence(90, P.plaza, 90, P.z0);
  fence(P.x1, P.z0, P.x1, P.z1); fence(P.x0, P.z1, P.x1, P.z1); fence(P.x0, 69.5, P.x0, P.z1);
  // The entrance plaza: paving, lamps, a "this way" sign by City Hall.
  for (const x of [60, 88]) lamp(x, 31);
  const sign = new THREE.Group(); sign.position.set(59.6, 0, 24.5); sign.rotation.y = Math.PI / 2; world.add(sign);
  mesh(cylGeo, M.white, sign, 0, 1.4, 0, 0.14, 2.8, 0.14);
  board(sign, [{ text: "FREYA'S FUNLAND →", size: 0.6, color: '#e8455a' }, { text: 'Rides · Treats · Splash Zone', size: 0.42 }], 0, 2.5, 0.1, 3.4, 1.0, '#fffaf0', '#2a3a5a', { frame: '#e8455a' });
  // The gate: a big striped arch with Freya's face, ticket booths either side, a turnstile line.
  const G = new THREE.Group(); G.position.set(P.gateX, 0, P.z0); world.add(G);
  const pink = mat('#ff6f9a', 0.45), purple = mat('#8a5cd1', 0.45), gold = mat('#ffd166', 0.35, { metalness: 0.3 });
  for (const sx of [-1, 1]) {
    mesh(cylGeo, pink, G, sx * 6.2, 4, 0, 1.4, 8, 1.4); mesh(coneGeo, purple, G, sx * 6.2, 9.0, 0, 1.2, 2.0, 1.2); ball(G, sx * 6.2, 10.1, 0, 0.3, 0.3, 0.3, gold);
    block(P.gateX + sx * 6.2, P.z0, 1.6, 1.6);
    // Ticket booths.
    cube(G, sx * 9.0, 1.5, -1.2, 3.0, 3.0, 2.4, mat('#fffaf0', 0.6)); cube(G, sx * 9.0, 3.2, -1.2, 3.4, 0.4, 2.8, pink);
    cube(G, sx * 9.0, 1.9, -0.0, 2.0, 1.2, 0.05, mat('#9fd6e8', 0.2), false);
    board(G, [{ text: 'TICKETS', size: 0.7, color: '#e8455a' }], sx * 9.0, 3.8, 0.25, 2.6, 0.7, '#fffaf0', '#fff');
    block(P.gateX + sx * 9.0, P.z0 - 1.2, 3.2, 2.6);
  }
  cube(G, 0, 7.6, 0, 13.6, 2.4, 0.8, purple);
  board(G, [{ text: "FREYA'S FUNLAND", size: 0.75, color: '#ffd166' }], 0, 7.6, 0.45, 12.4, 2.0, null, '#fff');
  const face = makeMascotHead({ fur: '#9a9ca6', light: '#e6e6ea', eyes: '#58b368', kind: 'cat', bow: '#ff6f9a' }); face.scale.setScalar(1.6); face.position.set(0, 10.4, 0.2); G.add(face);
  for (let i = 0; i < 18; i++) ball(G, -6.6 + i * 13.2 / 17, 6.3, 0.45, 0.14, 0.14, 0.14, bulbs[i % bulbs.length]);
  // The turnstile line: a gate that only opens with a ticket (main.js switches `lock.off`).
  for (const sx of [-1, 0, 1]) { cube(G, sx * 2.6, 0.55, 0, 0.3, 1.1, 0.9, mat('#c9cfd6', 0.3, { metalness: 0.6 })); }
  const bars = [-1.3, 1.3].map(x => { const b = cube(G, x, 0.95, 0, 2.2, 0.1, 0.1, mat('#e8455a', 0.4)); return b; });
  const lock = { x: P.gateX, z: P.z0, w: 10, d: 0.8, off: false }; colliders.push(lock);
  return { gate: { x: P.gateX, z: P.z0 - 2.2, lock, bars }, inside: { x: P.gateX, z: P.z0 + 2.5 } };
}

// ---------------------------------------------------------------------------
// Mascot heads (Freya the gray cat, Ginger the cat, Biscuit the dog): big, round and friendly.
// ---------------------------------------------------------------------------
export function makeMascotHead({ fur, light, eyes = '#3a2a22', kind = 'cat', bow = null }) {
  const h = new THREE.Group(), F = mat(fur, 0.9), L = mat(light, 0.9), dark = mat('#2a1d16', 0.6);
  ball(h, 0, 0, 0, 0.84, 0.78, 0.8, F);
  ball(h, 0, -0.2, 0.58, 0.42, 0.3, 0.28, L);
  ball(h, 0, -0.06, 0.84, 0.13, 0.09, 0.08, kind === 'cat' ? mat('#f6a9bd', 0.5) : dark);
  for (const sx of [-1, 1]) {
    ball(h, sx * 0.3, 0.18, 0.66, 0.18, 0.2, 0.08, mat('#ffffff', 0.4));
    ball(h, sx * 0.3, 0.17, 0.72, 0.1, 0.13, 0.05, mat(eyes, 0.3));
    ball(h, sx * 0.27, 0.22, 0.76, 0.03, 0.04, 0.02, mat('#ffffff', 0.2));
    if (kind === 'cat') {
      const ear = mesh(coneGeo, F, h, sx * 0.48, 0.72, 0, 0.32, 0.5, 0.18); ear.rotation.z = -sx * 0.35;
      const inner = mesh(coneGeo, mat('#f6a9bd', 0.7), h, sx * 0.47, 0.7, 0.06, 0.18, 0.34, 0.08); inner.rotation.z = -sx * 0.35;
      for (const dy of [-0.12, -0.2]) { const w = cube(h, sx * 0.62, dy, 0.62, 0.5, 0.02, 0.02, mat('#ffffff', 0.4), false); w.rotation.z = sx * (dy + 0.16) * 1.5; }
    } else {
      const ear = ball(h, sx * 0.78, -0.05, -0.05, 0.22, 0.55, 0.32, mat('#8a5a32', 0.9)); ear.rotation.z = sx * 0.25;
      ball(h, 0, -0.42, 0.62, 0.12, 0.1, 0.06, mat('#e8455a', 0.6));   // tongue
    }
  }
  if (bow) for (const sx of [-1, 1]) { const b = ball(h, 0.3 + sx * 0.18, 0.78, 0.2, 0.2, 0.13, 0.08, mat(bow, 0.5)); b.rotation.z = sx * 0.4; }
  if (bow) ball(h, 0.3, 0.78, 0.24, 0.07, 0.07, 0.07, mat(bow, 0.5));
  return h;
}

// ---------------------------------------------------------------------------
// The rides. Each one: { name, boardAt, exit, dur, seats (Object3Ds to sit on), heroSeat(), update(t) }.
// ---------------------------------------------------------------------------
function ferrisWheel() {
  const C = { x: 140, z: 52 }, R = 13, AX = R + 2.4, N = 12;
  const g = new THREE.Group(); g.position.set(C.x, 0, C.z); g.rotation.y = Math.PI / 2; world.add(g);   // faces west, toward the midway
  const white = mat('#ffffff', 0.4), steel = mat('#d7dee5', 0.35, { metalness: 0.5 });
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const leg = mesh(cylGeo, white, g, sx * 4.2, AX / 2, sz * 1.6, 0.5, AX + 0.6, 0.5); leg.rotation.z = -sx * 0.27; }
  mesh(cylGeo, steel, g, 0, AX, 0, 0.8, 4.0, 0.8).rotation.x = Math.PI / 2;
  const wheel = new THREE.Group(); wheel.position.y = AX; g.add(wheel);
  for (const sz of [-1.1, 1.1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.22, 8, 64), mat('#ff6f9a', 0.4)); rim.position.z = sz; wheel.add(rim);
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.14, 8, 48), mat('#8a5cd1', 0.4)); rim2.position.z = sz; wheel.add(rim2);
    for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, sp = cube(wheel, Math.cos(a) * R / 2, Math.sin(a) * R / 2, sz, R, 0.14, 0.14, white, false); sp.rotation.z = a; }
    for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; ball(wheel, Math.cos(a) * R, Math.sin(a) * R, sz * 1.15, 0.16, 0.16, 0.16, bulbs[k % bulbs.length]); }
  }
  const cars = [], seats = [];
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, piv = new THREE.Group(); piv.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(piv);
    const car = new THREE.Group(); piv.add(car);
    mesh(cylGeo, steel, car, 0, -0.7, 0, 0.1, 1.4, 0.1);
    const col = mat(['#ff6f9a', '#ffd166', '#5b9bd5', '#7cc4a4', '#c98bdb', '#ff9f6b'][k % 6], 0.45);
    cube(car, 0, -2.0, 0, 2.2, 0.15, 1.8, col); cube(car, 0, -1.7, 0.85, 2.2, 0.6, 0.1, col); cube(car, 0, -1.7, -0.85, 2.2, 0.6, 0.1, col);
    mesh(coneGeo, col, car, 0, -0.3, 0, 1.4, 0.6, 1.2);
    cars.push({ piv, car, a });
    seats.push(seat(car, 0, -2.1, 0.0, Math.PI / 2));
  }
  block(C.x, C.z, 4.6, 10.6);
  const base = cube(world, C.x - 1, 0.25, C.z, 10, 0.5, 6, mat('#8a5cd1', 0.5)); base.receiveShadow = true;
  board(world, [{ text: 'FERRIS WHEEL', size: 0.6, color: '#ffd166' }], C.x - 6.4, 3.0, C.z + 3.6, 3.2, 0.7, '#8a5cd1', '#fff').rotation.y = -Math.PI / 2;
  const speed = Math.PI * 2 / 30;
  let ang = 0;
  return {
    name: 'the Ferris wheel', key: 'ferris', boardAt: { x: C.x - 6.2, z: C.z }, exit: { x: C.x - 7, z: C.z + 1.5 }, dur: 30, seats,
    heroSeat() { // the car nearest the bottom
      let best = 0, bd = Infinity;
      cars.forEach((c, i) => { if (i % 3 === 1) return; const d = Math.abs(((c.a + ang + Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI); const e = Math.PI - d; if (e < bd) { bd = e; best = i; } });
      return seats[best];
    },
    riderSeats: seats.filter((_, i) => i % 3 === 1),
    update(t, dt) { ang += speed * dt; wheel.rotation.z = ang; for (const c of cars) c.piv.rotation.z = -ang; },
  };
}

function rollerCoaster() {
  const pts = [[100, 1.6, 100], [112, 1.6, 100], [124, 6, 99], [138, 14, 101], [148, 17, 108], [151, 11, 118], [147, 4, 127], [139, 9, 136], [127, 15, 143], [112, 9, 145],
    [110, 4, 139], [106, 8, 129], [111, 12, 121], [116, 6, 116], [124, 3, 110], [118, 2.6, 105], [106, 1.8, 103]];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
  const L = curve.getLength(), N = 260, up = new THREE.Vector3(0, 1, 0);
  const red = mat('#e8455a', 0.4), white = mat('#f4f6f8', 0.45);
  // Rails, ties and supports.
  for (const off of [-0.55, 0.55]) {
    const rp = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = new THREE.Vector3().crossVectors(t, up).normalize(); rp.push(p.clone().addScaledVector(s, off)); }
    world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp, true), N, 0.12, 6, true), red));
  }
  for (let i = 0; i < N; i += 2) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const tie = cube(world, p.x, p.y - 0.12, p.z, 1.4, 0.1, 0.25, white, false); tie.rotation.y = Math.atan2(t.x, t.z);
    if (i % 8 === 0 && p.y > 2.4) mesh(cylGeo, white, world, p.x, (p.y - 0.2) / 2, p.z, 0.3, p.y - 0.2, 0.3);
  }
  // The station platform and its roof.
  cube(world, 104, 0.5, 97.6, 12, 1.0, 2.6, mat('#ffd166', 0.5)); block(104, 97.6, 12, 2.6);
  for (const x of [98.5, 109.5]) mesh(cylGeo, white, world, x, 3, 97.0, 0.25, 4.6, 0.25);
  cube(world, 104, 5.2, 98.8, 13, 0.3, 5.2, red);
  board(world, [{ text: 'THE CANDY CYCLONE', size: 0.55, color: '#ffd166' }, { text: 'Hold on tight!', size: 0.4 }], 104, 6.3, 96.2, 6, 1.4, '#e8455a', '#fff');
  // The train: three cars, two seats each.
  const train = [], seats = [];
  for (let k = 0; k < 3; k++) {
    const car = new THREE.Group(); world.add(car);
    const body = mat(['#ff6f9a', '#ffd166', '#5b9bd5'][k], 0.4);
    cube(car, 0, 0.35, 0, 1.5, 0.6, 1.9, body); cube(car, 0, 0.75, -0.85, 1.5, 0.6, 0.2, body);
    if (k === 0) { cube(car, 0, 0.6, 0.95, 1.5, 0.8, 0.2, body); ball(car, 0, 0.7, 1.05, 0.35, 0.35, 0.2, mat('#ffffff', 0.4)); }
    for (const sx of [-0.38, 0.38]) seats.push(seat(car, sx, 0.15, -0.1, 0));
    train.push(car);
  }
  let u = 0, v = 6;
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), tmpT = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpU = new THREE.Vector3();
  const place = (car, uu) => {
    const p = curve.getPointAt(((uu % 1) + 1) % 1); curve.getTangentAt(((uu % 1) + 1) % 1, tmpT);
    tmpS.crossVectors(tmpT, up).normalize(); tmpU.crossVectors(tmpS, tmpT).normalize();
    m4.makeBasis(tmpS.clone().negate(), tmpU, tmpT); q.setFromRotationMatrix(m4);
    car.position.copy(p); car.quaternion.copy(q);
  };
  return {
    name: 'the Candy Cyclone', key: 'coaster', boardAt: { x: 104, z: 95.2 }, exit: { x: 104, z: 94.8 }, dur: 0, seats,
    heroSeat() { return seats[0]; }, riderSeats: seats.slice(1),
    lapDone: 0, u: () => u,
    update(t, dt) {
      const y = curve.getPointAt(u).y;
      v = Math.max(5, Math.sqrt(36 + 2 * 9.8 * Math.max(0, 17 - y)) * 0.75);     // faster on the drops
      const before = u; u = (u + v * dt / L) % 1; if (u < before) this.lapDone++;
      train.forEach((car, k) => place(car, u - k * 2.2 / L));
    },
  };
}

function spinner({ C, R, n, name, key, sign, color, cupColor, teapot = false, side = -1 }) {
  const g = new THREE.Group(); g.position.set(C.x, 0, C.z); world.add(g);
  cube(world, C.x, 0.1, C.z, R * 2 + 2, 0.2, R * 2 + 2, mat('#f2e3b3', 0.7), false);
  const plat = new THREE.Group(); plat.position.y = 0.4; g.add(plat);
  mesh(cylGeo, mat(color, 0.5), plat, 0, 0, 0, R * 2, 0.4, R * 2);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ball(plat, Math.cos(a) * R, 0.25, Math.sin(a) * R, 0.16, 0.16, 0.16, bulbs[k % bulbs.length]); }
  if (teapot) { mesh(cylGeo, mat('#fffaf0', 0.4), plat, 0, 1.4, 0, 2.6, 2.4, 2.6); ball(plat, 0, 2.9, 0, 1.2, 0.6, 1.2, mat('#fffaf0', 0.4)); const sp = mesh(cylGeo, mat('#fffaf0', 0.4), plat, 1.6, 2.0, 0, 0.3, 1.6, 0.3); sp.rotation.z = -0.8; ball(plat, 0, 3.5, 0, 0.3, 0.3, 0.3, mat('#ff6f9a', 0.4)); }
  else { mesh(coneGeo, mat('#ffd166', 0.4), plat, 0, 1.2, 0, 1.6, 2.4, 1.6); }
  const cups = [], seats = [];
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, piv = new THREE.Group(); piv.position.set(Math.cos(a) * R * 0.66, 0.2, Math.sin(a) * R * 0.66); plat.add(piv);
    const cup = new THREE.Group(); piv.add(cup);
    const c = mat(cupColor[k % cupColor.length], 0.4);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.85, 1.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.4, side: THREE.DoubleSide })); body.position.y = 0.7; cup.add(body);
    mesh(cylGeo, c, cup, 0, 0.12, 0, 1.7, 0.2, 1.7);
    if (teapot) { const handle = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 6, 14), c); handle.position.set(1.3, 0.75, 0); cup.add(handle); }
    else { const shell = ball(cup, 0, 1.0, -0.9, 1.1, 0.9, 0.5, c); shell.scale.set(1.1, 0.9, 0.5); }
    mesh(cylGeo, mat('#fffaf0', 0.5), cup, 0, 0.5, 0, 0.5, 0.6, 0.5);   // the wheel in the middle
    cups.push({ piv, cup, spin: k % 2 ? 1 : -1.3 });
    seats.push(seat(cup, 0, 0.3, -0.55, 0));
  }
  block(C.x, C.z, R * 2 - 1, R * 2 - 1);
  const SZ = C.z + side * (R + 1.2);
  board(world, [{ text: sign, size: 0.6, color: '#fff' }], C.x, 3.0, SZ, 4.2, 0.8, color, '#fff');
  mesh(cylGeo, M.white, world, C.x - 1.8, 1.3, SZ - side * 0.05, 0.12, 2.6, 0.12); mesh(cylGeo, M.white, world, C.x + 1.8, 1.3, SZ - side * 0.05, 0.12, 2.6, 0.12);
  let ang = 0;
  return {
    name, key, boardAt: { x: C.x, z: C.z + side * (R + 0.6) }, exit: { x: C.x, z: C.z + side * (R + 1.8) }, dur: 22, seats,
    heroSeat() { return seats[0]; }, riderSeats: seats.slice(1).filter((_, i) => i % 2 === 0),
    update(t, dt) {
      ang += dt * 0.7; plat.rotation.y = ang;
      if (!teapot) { plat.rotation.x = Math.sin(t * 0.9) * 0.12; plat.rotation.z = Math.cos(t * 0.7) * 0.12; }
      for (const c of cups) c.cup.rotation.y += dt * c.spin * (teapot ? 1.6 : 2.4 + Math.sin(t * 1.3 + c.spin) * 1.5);
    },
  };
}

function carousel() {
  const C = { x: 66, z: 88 }, R = 5;
  const g = new THREE.Group(); g.position.set(C.x, 0, C.z); world.add(g);
  const plat = new THREE.Group(); g.add(plat);
  mesh(cylGeo, mat('#fffaf0', 0.5), plat, 0, 0.3, 0, R * 2, 0.5, R * 2);
  mesh(cylGeo, mat('#ffd166', 0.3, { metalness: 0.4 }), plat, 0, 2.8, 0, 1.2, 5, 1.2);
  mesh(coneGeo, mat('#ff6f9a', 0.5), plat, 0, 6.2, 0, R * 1.25, 1.8, R * 1.25);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; ball(plat, Math.cos(a) * R * 1.1, 5.3, Math.sin(a) * R * 1.1, 0.18, 0.18, 0.18, bulbs[k % bulbs.length]); }
  const horses = [], seats = [];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2, x = Math.cos(a) * R * 0.72, z = Math.sin(a) * R * 0.72;
    mesh(cylGeo, mat('#ffd166', 0.3, { metalness: 0.4 }), plat, x, 3, z, 0.1, 5.4, 0.1);
    const h = new THREE.Group(); h.position.set(x, 1.4, z); h.rotation.y = -a; plat.add(h);
    const col = mat(['#ffffff', '#f6a9bd', '#c98bdb', '#8fb8ff'][k % 4], 0.4);
    ball(h, 0, 0, 0, 0.35, 0.35, 0.8, col); ball(h, 0, 0.45, 0.7, 0.22, 0.4, 0.22, col); ball(h, 0, 0.75, 0.95, 0.2, 0.18, 0.35, col);
    for (const sx of [-1, 1]) for (const sz of [-0.5, 0.5]) { const l = mesh(cylGeo, col, h, sx * 0.2, -0.45, sz, 0.1, 0.7, 0.1); l.rotation.x = sz * 0.6; }
    cube(h, 0, 0.32, 0, 0.5, 0.08, 0.5, mat('#e8455a', 0.5));
    horses.push({ h, a });
    seats.push(seat(h, 0, -0.62, -0.1, 0));
  }
  block(C.x, C.z, R * 2 - 1, R * 2 - 1);
  board(world, [{ text: 'CAROUSEL', size: 0.6, color: '#ff6f9a' }, { text: 'Kiddie ride', size: 0.4 }], C.x + R + 1.3, 2.4, C.z, 3, 1.0, '#fffaf0', '#2a3a5a').rotation.y = Math.PI / 2;
  let ang = 0;
  return {
    name: 'the carousel', key: 'carousel', boardAt: { x: C.x + R + 0.8, z: C.z - 2 }, exit: { x: C.x + R + 1.8, z: C.z - 2 }, dur: 20, seats, ride: 'horse',
    heroSeat() { return seats[0]; }, riderSeats: seats.slice(1).filter((_, i) => i % 2 === 0),
    update(t, dt) { ang += dt * 0.6; plat.rotation.y = ang; horses.forEach((o, i) => { o.h.position.y = 1.4 + Math.sin(t * 2.5 + i * 1.3) * 0.35; }); },
  };
}

function kiddiePlanes() {
  const C = { x: 66, z: 106 }, R = 4.2;
  const g = new THREE.Group(); g.position.set(C.x, 0, C.z); world.add(g);
  cube(world, C.x, 0.1, C.z, R * 2 + 3, 0.2, R * 2 + 3, mat('#cfe8f0', 0.7), false);
  mesh(cylGeo, mat('#5b9bd5', 0.4), g, 0, 2, 0, 0.8, 4, 0.8);
  const hub = new THREE.Group(); hub.position.y = 3.6; g.add(hub);
  mesh(coneGeo, mat('#ffd166', 0.4), hub, 0, 0.8, 0, 1.4, 1.2, 1.4);
  const planes = [], seats = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, arm = new THREE.Group(); arm.rotation.y = a; hub.add(arm);
    const rod = cube(arm, R / 2, 0, 0, R, 0.12, 0.12, mat('#c9cfd6', 0.3, { metalness: 0.5 }), false);
    const pl = new THREE.Group(); pl.position.set(R, -1.6, 0); arm.add(pl);
    const col = mat(['#e8455a', '#ffd166', '#7cc4a4'][k % 3], 0.4);
    mesh(capsuleGeo, col, pl, 0, 0, 0, 0.9, 1.4, 0.9).rotation.x = Math.PI / 2;
    cube(pl, 0, 0.05, 0, 3.0, 0.1, 0.7, col); cube(pl, 0, 0.35, -1.05, 1.2, 0.08, 0.4, col);
    ball(pl, 0, 0, 1.05, 0.2, 0.2, 0.12, mat('#2a2a30', 0.4));
    mesh(cylGeo, mat('#c9cfd6'), pl, 0, 0.8, 0, 0.06, 1.6, 0.06);
    planes.push({ arm, pl });
    seats.push(seat(pl, 0, -0.05, 0, 0));
  }
  block(C.x, C.z, 2, 2);
  board(world, [{ text: 'BUZZY PLANES', size: 0.6, color: '#ffd166' }, { text: 'Kiddie ride', size: 0.4 }], C.x + R + 2.2, 2.4, C.z, 3, 1.0, '#2a3a5a', '#fff').rotation.y = Math.PI / 2;
  let ang = 0;
  return {
    name: 'the Buzzy Planes', key: 'planes', boardAt: { x: C.x + R + 1.4, z: C.z - 1.8 }, exit: { x: C.x + R + 2.2, z: C.z - 1.8 }, dur: 18, seats, ride: 'plane',
    heroSeat() { return seats[0]; }, riderSeats: seats.slice(2).filter((_, i) => i % 2 === 0),
    update(t, dt) { ang += dt * 1.1; hub.rotation.y = ang; hub.position.y = 3.6 + Math.sin(t * 0.8) * 0.6; planes.forEach(p => { p.pl.rotation.z = 0.25; p.pl.rotation.y = Math.PI / 2; }); },
  };
}

// The Splash Zone: a lagoon with two water slides off one tower.
function splashZone() {
  const C = { x: 80, z: 138 }, W = 28, D = 16;
  const shape = new THREE.Shape(); const r = 4, x0 = -W / 2, y0 = -D / 2;
  shape.moveTo(x0 + r, y0); shape.lineTo(x0 + W - r, y0); shape.quadraticCurveTo(x0 + W, y0, x0 + W, y0 + r); shape.lineTo(x0 + W, y0 + D - r); shape.quadraticCurveTo(x0 + W, y0 + D, x0 + W - r, y0 + D);
  shape.lineTo(x0 + r, y0 + D); shape.quadraticCurveTo(x0, y0 + D, x0, y0 + D - r); shape.lineTo(x0, y0 + r); shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const flat = (sc, y, m) => { const g = new THREE.ShapeGeometry(shape, 8); g.scale(sc, sc, 1); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(C.x, y, C.z); o.receiveShadow = true; world.add(o); return o; };
  flat(1.08, 0.03, mat('#ffffff', 0.6));
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#35b6e8'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#a5ecff'; x.lineWidth = 3;
  for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo((i * 61) % 256, (i * 89) % 256); x.bezierCurveTo((i * 37) % 256, (i * 73) % 256, (i * 101) % 256, (i * 23) % 256, (i * 59) % 256, (i * 47) % 256); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.12, 0.12); tex.colorSpace = THREE.SRGBColorSpace;
  flat(1.0, 0.05, new THREE.MeshStandardMaterial({ map: tex, color: '#b5ecff', roughness: 0.1, emissive: '#1a7fb0', emissiveIntensity: 0.25 }));
  board(world, [{ text: 'SPLASH ZONE', size: 0.65, color: '#ffffff' }, { text: 'Slides · Splashing · Fun', size: 0.4 }], C.x, 3.2, C.z - D / 2 - 2.2, 4.6, 1.3, '#35b6e8', '#fff');
  for (const sx of [-2.1, 2.1]) mesh(cylGeo, M.white, world, C.x + sx, 1.5, C.z - D / 2 - 2.25, 0.12, 3, 0.12);
  // The tower on the east end, two slides curling down into the lagoon.
  const T = { x: 98, z: 140 }, TH = 8;
  const blue = mat('#2f6fd8', 0.4), yellow = mat('#ffd166', 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cylGeo, blue, world, T.x + sx * 1.6, TH / 2, T.z + sz * 1.6, 0.3, TH, 0.3);
  cube(world, T.x, TH, T.z, 4, 0.3, 4, yellow); cube(world, T.x, TH + 2.2, T.z, 4.4, 0.25, 4.4, mat('#ff6f9a', 0.4));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cylGeo, blue, world, T.x + sx * 1.9, TH + 1.1, T.z + sz * 1.9, 0.14, 2.2, 0.14);
  for (let k = 0; k < 13; k++) cube(world, T.x + 2.1, 0.4 + k * 0.6, T.z, 0.1, 0.08, 1.2, mat('#d7dee5', 0.3, { metalness: 0.6 }), false);
  block(T.x, T.z, 3.8, 3.8);
  const mk = (pts, col) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([a, b, cc]) => new THREE.Vector3(a, b, cc)));
    world.add(new THREE.Mesh(trough(curve, 0.8), mat(col, 0.35, { side: THREE.DoubleSide })));
    world.add(new THREE.Mesh(trough(curve, 0.62, -0.08), new THREE.MeshStandardMaterial({ color: '#7fd6ff', transparent: true, opacity: 0.7, roughness: 0.1 })));
    for (let i = 1; i < 7; i++) { const p = curve.getPoint(i / 7); if (p.y > 1) mesh(cylGeo, blue, world, p.x, p.y / 2, p.z, 0.2, p.y, 0.2); }
    return curve;
  };
  const curves = [
    mk([[T.x - 1.2, TH + 0.4, T.z - 0.8], [96, 7.2, 134], [100, 6, 131], [102, 4.6, 135.5], [100, 3.4, 142], [94, 2.2, 145], [88, 1.0, 141], [84, 0.35, 137]], '#ff6f9a'),
    mk([[T.x - 1.2, TH + 0.4, T.z + 0.8], [95, 6.4, 145], [97, 4.8, 148.2], [92, 3.2, 148], [90, 2.0, 144.4], [91, 1.0, 138], [87, 0.35, 133]], '#7cc4a4'),
  ];
  for (const [ux, uz, uc] of [[62, 128, '#ff6f9a'], [64, 147, '#ffd166']]) { mesh(cylGeo, mat('#fffaf0'), world, ux, 1.4, uz, 0.08, 2.8, 0.08); mesh(coneGeo, mat(uc, 0.6), world, ux, 3.0, uz, 1.6, 0.6, 1.6); }
  const inLagoon = (px, pz) => { const dx = Math.abs(px - C.x) - (W / 2 - r), dz = Math.abs(pz - C.z) - (D / 2 - r); return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) < r - 0.3; };
  return {
    curves, top: { x: T.x, y: TH + 0.3, z: T.z }, start: { x: T.x + 2.8, z: T.z }, inLagoon,
    update(t) { tex.offset.set(Math.sin(t * 0.3) * 0.05, t * 0.03); },
  };
}

// ---------------------------------------------------------------------------
// Food stands along the midway.
// ---------------------------------------------------------------------------
function stand(x, z, face, name, color, top) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; world.add(g); g.updateMatrixWorld(true);
  const c = mat(color, 0.5), w = mat('#fffaf0', 0.55);
  cube(g, 0, 1.3, 0, 4.2, 2.6, 2.6, w); cube(g, 0, 1.3, 1.31, 3.4, 1.1, 0.04, mat('#2a2a30', 0.6), false);
  cube(g, 0, 1.1, 1.5, 4.4, 0.12, 0.6, c);
  for (let k = 0; k < 6; k++) { const s = cube(g, -1.9 + k * 0.76, 3.1, 1.25, 0.76, 0.12, 1.4, k % 2 ? c : w); s.rotation.x = 0.35; }
  cube(g, 0, 3.5, 0, 4.4, 0.4, 2.8, c);
  board(g, [{ text: name, size: 0.7, color: '#fff' }], 0, 4.3, 0.2, 3.8, 0.8, color, '#fff');
  if (top) { const o = top(); o.position.set(0, 5.4, 0); g.add(o); }
  block(x, z, Math.abs(Math.cos(face)) > 0.5 ? 4.4 : 2.8, Math.abs(Math.cos(face)) > 0.5 ? 2.8 : 4.4);
  const sv = g.localToWorld(new THREE.Vector3(0, 0, 2.6));
  return { x: sv.x, z: sv.z, name, vendor: g.localToWorld(new THREE.Vector3(0, 0, 0.4)), yaw: face };
}
function bigHotDog() { const g = new THREE.Group(); mesh(capsuleGeo, mat('#f2c27a', 0.6), g, 0, 0, 0, 0.9, 1.6, 0.9).rotation.z = Math.PI / 2; mesh(capsuleGeo, mat('#c4513a', 0.5), g, 0, 0.3, 0, 0.5, 2.2, 0.5).rotation.z = Math.PI / 2; return g; }
function bigCotton() { const g = new THREE.Group(); mesh(coneGeo, mat('#fffaf0', 0.6), g, 0, -0.5, 0, 0.3, 1.2, 0.3).rotation.x = Math.PI; ball(g, 0, 0.5, 0, 0.8, 0.8, 0.8, mat('#ff9ec0', 0.95)); return g; }
function bigSoda() { const g = new THREE.Group(); mesh(cylGeo, mat('#e8455a', 0.4), g, 0, 0, 0, 0.9, 1.4, 0.9); mesh(cylGeo, mat('#ffffff', 0.4), g, 0, 0.75, 0, 1.0, 0.12, 1.0); mesh(cylGeo, mat('#ffd166', 0.4), g, 0.15, 1.2, 0, 0.1, 1.0, 0.1).rotation.z = 0.2; return g; }
function bigDots() { const g = new THREE.Group(); mesh(cylGeo, mat('#8fb8ff', 0.4), g, 0, 0, 0, 0.9, 0.9, 0.9); for (let k = 0; k < 14; k++) ball(g, Math.cos(k * 2.4) * 0.3 * (k % 3) / 2, 0.55 + (k % 4) * 0.1, Math.sin(k * 2.4) * 0.3 * (k % 3) / 2, 0.14, 0.14, 0.14, mat(['#ff9ec0', '#ffd166', '#7cf0a0', '#fffaf0'][k % 4], 0.5)); return g; }

// ---------------------------------------------------------------------------
// Paths people walk between (a small graph), benches and lamps.
// ---------------------------------------------------------------------------
const NODES = {
  gate: [74, 39], m1: [74, 51], m2: [74, 68.5], m3: [74, 94], m4: [74, 118],
  w1: [62, 68.5], e1: [90, 68.5], e2: [122, 68.5], e3: [150, 68.5],
  ferris: [130, 52], tilt: [106, 64.5], cups: [106, 70.5], car: [74, 86], planes: [74, 104],
  coaster: [104, 94], c2: [90, 94], splash: [80, 126], splash2: [72, 126], east: [150, 94],
};
const EDGES = [['gate', 'm1'], ['m1', 'm2'], ['m2', 'm3'], ['m3', 'm4'], ['m4', 'splash'], ['splash', 'splash2'], ['m2', 'w1'], ['m2', 'e1'], ['e1', 'e2'], ['e2', 'e3'],
  ['e2', 'ferris'], ['e1', 'tilt'], ['e1', 'cups'], ['m3', 'car'], ['m3', 'planes'], ['planes', 'm4'], ['m3', 'c2'], ['c2', 'coaster'], ['e3', 'east'], ['car', 'm2']];
export function parkRoute(from, to) {
  const adj = {}; for (const [a, b] of EDGES) { (adj[a] ??= []).push(b); (adj[b] ??= []).push(a); }
  const prev = { [from]: null }, q = [from];
  while (q.length) { const n = q.shift(); if (n === to) break; for (const m of adj[n] ?? []) if (!(m in prev)) { prev[m] = n; q.push(m); } }
  const path = []; for (let n = to; n; n = prev[n]) path.unshift(n);
  return path.map(n => ({ x: NODES[n][0] + (Math.random() - 0.5) * 1.6, z: NODES[n][1] + (Math.random() - 0.5) * 1.6, node: n }));
}

export function buildFunpark() {
  const { gate, inside } = grounds();
  const rides = {
    ferris: ferrisWheel(), coaster: rollerCoaster(),
    tilt: spinner({ C: { x: 106, z: 54 }, R: 8, n: 6, name: 'the Tilt-a-Whirl', key: 'tilt', sign: 'TILT-A-WHIRL', color: '#8a5cd1', cupColor: ['#ff6f9a', '#ffd166', '#5b9bd5', '#7cc4a4', '#ff9f6b', '#e8455a'], side: 1 }),
    cups: spinner({ C: { x: 106, z: 82 }, R: 7.5, n: 6, name: 'the Teacups', key: 'cups', sign: 'TEACUPS', color: '#ff9ec0', cupColor: ['#ffffff', '#c8f0f8', '#fff3c4', '#f6d6f6'], teapot: true }),
    carousel: carousel(), planes: kiddiePlanes(),
  };
  const splash = splashZone();
  const stands = [
    stand(68, 46, Math.PI / 2, 'HOT DOGS', '#e8455a', bigHotDog), stand(68, 56, Math.PI / 2, 'COTTON CANDY', '#ff6f9a', bigCotton),
    stand(80, 46, -Math.PI / 2, 'SODA', '#5b9bd5', bigSoda), stand(80, 56, -Math.PI / 2, 'DIPPY DOTS', '#8a5cd1', bigDots),
  ];
  for (const [x, z, r] of [[70.5, 62, Math.PI / 2], [77.5, 62, -Math.PI / 2], [70.5, 78, Math.PI / 2], [86, 66, Math.PI], [118, 66, Math.PI], [96, 92, Math.PI]]) bench(x, z, r, 0.02);
  for (const [x, z] of [[71, 41], [77, 41], [71, 66], [77, 66], [71, 90], [77, 90], [71, 112], [77, 112], [96, 66], [128, 66], [148, 72], [100, 92], [86, 122]]) lamp(x, z, 0.02);
  // Balloon cart by the gate, just for looks.
  const bc = new THREE.Group(); bc.position.set(80, 0, 40); world.add(bc);
  cube(bc, 0, 0.6, 0, 1.6, 0.8, 1.0, mat('#ffd166', 0.5));
  for (let k = 0; k < 7; k++) { mesh(cylGeo, mat('#ffffff'), bc, (k - 3) * 0.15, 2.2, 0, 0.02, 3, 0.02); ball(bc, (k - 3) * 0.32, 3.9 + (k % 2) * 0.4, (k % 3 - 1) * 0.3, 0.38, 0.45, 0.38, mat(BULB_COLORS[k % 5], 0.35)); }
  block(80, 40, 1.8, 1.2);
  let t = 0, blink = 0;
  return {
    gate, inside, rides, splash, stands, nodes: NODES,
    update(dt, near) {
      t += dt;
      for (const r of Object.values(rides)) r.update(t, dt);    // keep moving even far away, so riders stay put
      if (!near) return;
      splash.update(t);
      if ((blink += dt) > 0.4) { blink = 0; for (const b of bulbs) b.emissiveIntensity = 0.3 + Math.random() * 0.8; }
    },
  };
}
