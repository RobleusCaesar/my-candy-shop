import * as THREE from 'three';
import {
  SW, SCALE, mat, M, cylGeo, coneGeo, sphereGeo, capsuleGeo, mesh, cube, ball, label, world, Site, slab, paver, tileMaterial,
  brickMaterial, plankMaterial, grassMaterial, lamp, bench, tree, block, doormat,
} from './kit.js';
import { board } from './decor.js';
import { Screen, screenPlane, stool, glow } from './southside.js';

/*
 * Maple Street, extended west past the old festival barricade:
 *   - CU (north side): three floors (check-in and a food court; dorm rooms, including yours;
 *     classrooms), and out back a buffalo-shaped pool with a water slide you can ride, a bronze
 *     buffalo statue and a jungle gym.
 *   - Sugarbell Hospital (south side): five floors (check-in, delivering babies, operating,
 *     recovering, checkups).
 * Both have elevators. main.js wires up the people, the things to press E on and the slide.
 */

export const WEST = { x0: -150, x1: -57.5, z0: -62, z1: 50 };

// ---------------------------------------------------------------------------
// The street and the edge of the new block.
// ---------------------------------------------------------------------------
function street() {
  cube(world, -165, -0.3, -20, 70, 0.6, 260, grassMaterial(70, 260), false);        // more ground to the west
  cube(world, -130, -0.019, 12, 110, 0.1, 15, M.road, false);                       // Maple St, x ∈ [-185, -75]
  for (let x = -78; x > -184; x -= 6) cube(world, x, 0.035, 12, 2.6, 0.012, 0.2, M.line, false);
  for (const z of [2.25, 21.75]) slab(-111.75, z, 73.5, 4.5, SW, paver(73.5, 4.5));
  for (const z of [4.44, 19.56]) cube(world, -111.75, 0.11, z, 73.5, 0.22, 0.14, M.curb, false);
  for (const x of [-82, -126]) for (const z of [-0.1, 24.1]) lamp(x, z);
  for (const x of [-92, -136]) { tree(x, -0.6, 1, false); tree(x, 24.6, 1, false); }
  bench(-140, 2.0, Math.PI); bench(-140, 22, 0);
}

// ---------------------------------------------------------------------------
// A building with several floors. Each upper floor's contents go in its own group, which hides
// while you're on a floor below it (so the camera can see in), like City Hall's upstairs.
// ---------------------------------------------------------------------------
function floors(s, { w, d, FL, H, wall, inner, floorMats, name, floorNames, frontOpen, sideOpen, backOpen = () => [] }) {
  const hw = w / 2, groups = FL.map(() => { const g = new THREE.Group(); s.g.add(g); return g; });
  FL.forEach((y, k) => {
    const base = k === 0 ? 0 : y - 0.3, top = k < FL.length - 1 ? FL[k + 1] - 0.3 : H, h = top - base, par = groups[k];
    if (k === 0) s.floor(0, -d / 2, w, d, y, floorMats[k]); else s.floorAt(0, -d / 2, w, d, y, floorMats[k], par);
    s.wallAt('x', 0, -hw, hw, base, h, 0.5, wall, frontOpen(k), s.facade);
    for (const sx of [-1, 1]) s.wallAt('z', sx * hw, -d, 0, base, h, 0.5, wall, sideOpen(k), par);
    s.wallAt('x', -d, -hw, hw, base, h, 0.5, wall, backOpen(k), par);
    for (const sx of [-1, 1]) cube(par, sx * (hw - 0.27), y + (top - y) / 2, -d / 2, 0.03, top - y - 0.05, d - 0.6, inner, false);
    cube(par, 0, y + (top - y) / 2, -d + 0.27, w - 0.6, top - y - 0.05, 0.03, inner, false);
    if (k > 0) cube(s.facade, 0, base + 0.15, 0.3, w + 0.4, 0.3, 0.2, mat('#fffaf0', 0.55));   // band between floors
    s.room(`${name} · ${floorNames[k]}`, 0, -d / 2, w - 0.6, d - 0.6, { y0: k === 0 ? -1 : y - 0.6, y1: k === FL.length - 1 ? 99 : FL[k + 1] - 0.6, hide: [s.roof, s.facade, ...groups.slice(k + 1)] });
  });
  cube(s.roof, 0, H + 0.2, -d / 2, w + 0.8, 0.4, d + 0.8, mat('#fffaf0', 0.55));
  return groups;
}
// An elevator: a shaft on every floor with doors and the floor number; main.js moves you between floors.
function elevator(s, groups, FL, x, z, names) {
  groups.forEach((g, k) => {
    const y = FL[k];
    cube(g, x, y + 2.3, z, 3.0, 4.6, 2.4, mat('#c9cfd6', 0.3, { metalness: 0.5 }));
    for (const sx of [-1, 1]) cube(g, x + sx * 0.55, y + 1.9, z + 1.22, 1.05, 3.6, 0.05, mat('#9aa3ad', 0.25, { metalness: 0.7 }), false);
    board(g, [{ text: `ELEVATOR · ${k + 1}`, size: 0.55, color: '#ffd166' }, { text: names[k], size: 0.42 }], x, y + 4.3, z + 1.24, 2.8, 0.75, '#2a3a5a', '#fff');
    s.solidAt(x, z, 3.1, 2.5, y - 0.3, y + 4.8);
  });
  return { stops: FL.map((y, k) => ({ ...s.toWorld(x, z + 2.4), y, name: names[k] })), yaw: s.rot };
}
const desk = (s, g, x, z, y, c) => { s.box(x, y + 0.48, z, 1.3, 0.96, 0.85, mat('#e6d3b5', 0.6), { solid: true, parent: g }); cube(g, x, y + 0.98, z, 1.4, 0.06, 0.95, mat(c, 0.5)); };
function bedAt(s, g, x, z, fl, cover, len = 3.4) {
  cube(g, x, fl + 0.35, z, 2.2, 0.5, len, mat('#8a6a52', 0.6), false);
  cube(g, x, fl + 0.7, z, 2.0, 0.25, len - 0.2, mat('#fffaf0', 0.8), false);
  cube(g, x, fl + 0.86, z + 0.35, 2.08, 0.08, len - 1.2, mat(cover, 0.85), false);
  ball(g, x, fl + 0.95, z - len / 2 + 0.5, 0.6, 0.16, 0.35, mat('#ffffff', 0.9));
  cube(g, x, fl + 1.0, z - len / 2 - 0.05, 2.2, 1.4, 0.15, mat('#8a6a52', 0.6), false);
  s.solidAt(x, z, 2.3, len + 0.1, fl - 0.3, fl + 1.8);
  return { site: s, ...s.toWorld(x, z), feet: s.toWorld(x, z + len / 2 - 0.35), side: s.toWorld(x + 2.0, z + 0.6), top: fl + 0.85, yaw: s.rot, level: fl };
}

// ---------------------------------------------------------------------------
// CU (north side of Maple Street). Local frame: front at z = 0 facing the street (south).
// ---------------------------------------------------------------------------
function college() {
  const s = new Site(-104, -1.5, 0);
  const w = 36, d = 22, FL = [0.3, 6.3, 12.3], H = 18.2, hw = w / 2;
  const brick = brickMaterial('#b8a888', '#d8cdb4', w, H), inner = mat('#f4efe4', 0.85), gold = mat('#cfb87c', 0.4, { metalness: 0.3 }), black = mat('#1d1d22', 0.5);
  const names = ['Check-in & Food Court', 'Dorm Rooms', 'Classrooms'];
  const win = k => [-13, -7, 7, 13].map(c => ({ c, w: 3.4, y0: 1.4, y1: 4.4 }));
  const G = floors(s, {
    w, d, FL, H, wall: brick, inner, name: 'CU', floorNames: names,
    floorMats: [tileMaterial('#e8e2d2', '#d8cfba', w, d, 2, { grout: '#c4b89c' }), plankMaterial('#b98a5e', w, d), tileMaterial('#ece7da', '#d9d2c2', w, d, 2, { grout: '#c9c3b4' })],
    frontOpen: k => k === 0 ? [{ c: 0, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 }, ...win(k)] : [...win(k), { c: 0, w: 3.4, y0: 1.4, y1: 4.4 }],
    sideOpen: () => [{ c: -6, w: 3, y0: 1.4, y1: 4.4 }, { c: -15, w: 3, y0: 1.4, y1: 4.4 }],
    backOpen: k => k === 0 ? [{ c: -10, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 }] : [{ c: -10, w: 3.4, y0: 1.4, y1: 4.4 }, { c: 4, w: 3.4, y0: 1.4, y1: 4.4 }],
  });
  s.door(0, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, gold, black);
  s.door(-10, -d - 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, gold, black, G[0]);   // back door to the pool
  doormat(s, 0, -1.4, FL[0], 3.2, 1.2, 'coir');
  // The big "CU" sign with a buffalo, columns by the door, banners.
  cube(s.facade, 0, H - 1.2, 0.35, 12, 2.4, 0.3, black);
  label(s.facade, 'CU', -2.2, H - 1.2, 0.52, 4.4, 2.1, null, '#cfb87c', 900, 'Georgia, serif');
  label(s.facade, 'UNIVERSITY', 2.6, H - 1.2, 0.52, 5.0, 0.7, null, '#fffaf0', 900);
  const head = makeBuffalo(0.55, gold); head.position.set(5.0, H + 0.6, 0.2); head.rotation.y = -Math.PI / 2; s.facade.add(head);
  for (const cx of [-3.4, 3.4]) { mesh(cylGeo, mat('#fffaf0', 0.55), s.facade, cx, 2.9, 1.2, 0.9, 5.8, 0.9); s.solid(cx, 1.2, 0.9, 0.9); }
  cube(s.facade, 0, 6.0, 1.2, 8.2, 0.5, 2.4, mat('#fffaf0', 0.55));
  for (const sx of [-1, 1]) { const bn = board(s.facade, [{ text: 'GO', size: 0.5, color: '#cfb87c' }, { text: 'BUFFS!', size: 0.55, color: '#fff' }], sx * 9.8, 9.8, 0.42, 1.4, 2.6, '#1d1d22', '#fff'); bn.position.z = 0.45; }
  // ---- Floor 1: check-in desk, a lounge, and the food court ----
  const g0 = G[0], f0 = FL[0];
  cube(g0, -10, f0 + 0.6, -7, 5.0, 1.2, 1.4, mat('#5e3f2e', 0.6)); cube(g0, -10, f0 + 1.25, -7, 5.3, 0.1, 1.6, gold);
  s.solidAt(-10, -7, 5.3, 1.6, f0 - 0.3, f0 + 1.4);
  board(g0, [{ text: 'WELCOME TO CU', size: 0.55, color: '#cfb87c' }, { text: 'Check in here', size: 0.42 }], -10, f0 + 3.3, -8.6, 3.6, 1.1, '#1d1d22', '#fff');
  const stalls = [['PIZZA', '#e8453a', 2.6], ['TACOS', '#f2a93a', 7.0], ['SMOOTHIES', '#7cc4a4', 11.4]];
  for (const [t, c, x] of stalls) {
    cube(g0, x, f0 + 0.6, -19.4, 3.8, 1.2, 1.2, mat(c, 0.5)); cube(g0, x, f0 + 1.25, -19.4, 4.0, 0.1, 1.4, mat('#fffaf0', 0.4));
    s.solidAt(x, -19.4, 4.0, 1.4, f0 - 0.3, f0 + 1.4);
    board(g0, [{ text: t, size: 0.7, color: '#fff' }], x, f0 + 3.6, -21.6, 3.6, 0.8, c, '#fff');
  }
  const tables = [[3, -10], [8, -10], [3, -14], [8, -14]];
  const seats0 = [];
  for (const [tx, tz] of tables) {
    mesh(cylGeo, mat('#fffaf0', 0.5), g0, tx, f0 + 1.0, tz, 2.0, 0.08, 2.0); mesh(cylGeo, black, g0, tx, f0 + 0.5, tz, 0.16, 1.0, 0.16);
    s.solidAt(tx, tz, 2.0, 2.0, f0 - 0.3, f0 + 1.1);
    for (const sx of [-1, 1]) { stool(g0, tx + sx * 1.5, tz, f0, '#cfb87c', true, sx < 0 ? Math.PI / 2 : -Math.PI / 2); seats0.push({ ...s.toWorld(tx + sx * 1.5, tz), yaw: s.rot + (sx < 0 ? Math.PI / 2 : -Math.PI / 2) }); }
  }
  cube(g0, -13, f0 + 0.45, -16, 4.2, 0.6, 1.4, mat('#1d1d22', 0.8)); cube(g0, -13, f0 + 1.05, -16.6, 4.2, 0.9, 0.3, mat('#1d1d22', 0.8)); s.solidAt(-13, -16.1, 4.3, 1.5, f0 - 0.3, f0 + 1.4);
  // ---- Floor 2: dorm rooms along a corridor; Room 203 is yours ----
  const g1 = G[1], f1 = FL[1], RW = 7.5;
  s.wallAt('x', -5, -hw, 12, f1 - 0.3, 5.7, 0.3, inner, [0, 1, 2, 3].map(i => ({ c: -hw + RW * (i + 0.5) + 2.2, w: 2.2, y0: 0, y1: 3.9 })), g1);
  for (let i = 1; i <= 4; i++) s.wallAt('z', -hw + RW * i, -d, -5, f1 - 0.3, 5.7, 0.3, inner, [], g1);
  const beds = [];
  ['201', '202', '203', '204'].forEach((n, i) => {
    const cx = -hw + RW * (i + 0.5), mine = n === '203';
    board(g1, [{ text: `ROOM ${n}`, size: 0.55 }, { text: mine ? 'YOUR ROOM ★' : ['Maya & Zoe', 'Leo & Sam', '', 'Ava & Lily'][i], size: 0.42, color: mine ? '#cfb87c' : '#fff' }], cx + 2.2, f1 + 4.4, -4.8, 2.2, 0.8, '#1d1d22', '#fff');
    const b = bedAt(s, g1, cx - 2.0, -18.5, f1, mine ? '#cfb87c' : ['#5b9bd5', '#e0577f', '', '#7cc4a4'][i]);
    if (mine) beds.push(b);
    cube(g1, cx + 2.4, f1 + 0.5, -20.6, 2.0, 1.0, 1.0, mat('#b07a4e', 0.6)); s.solidAt(cx + 2.4, -20.6, 2.0, 1.0, f1 - 0.3, f1 + 1.2);
    cube(g1, cx + 2.4, f1 + 1.25, -20.7, 0.9, 0.55, 0.06, mat('#2a2a30', 0.3), false); cube(g1, cx + 2.4, f1 + 1.03, -20.4, 0.8, 0.04, 0.5, mat('#c9cfd6', 0.3), false); // laptop
    cube(g1, cx - 2.0, f1 + 0.02, -12.5, 3.2, 0.02, 2.4, mat(['#ffd166', '#c98bdb', '#cfb87c', '#8fb8ff'][i], 0.95), false);
    board(g1, [{ text: mine ? 'GO BUFFS!' : ['DREAM BIG', 'STUDY HARD', '', 'HAVE FUN'][i], size: 0.6, color: '#cfb87c' }], cx, f1 + 3.4, -21.65, 2.6, 0.9, '#1d1d22', '#fff');
    if (mine) { cube(g1, cx + 2.6, f1 + 0.6, -14, 0.9, 1.2, 0.9, mat('#ffffff', 0.4)); s.solidAt(cx + 2.6, -14, 1.0, 1.0, f1 - 0.3, f1 + 1.4); } // mini fridge
  });
  // ---- Floor 3: two lecture rooms ----
  const g2 = G[2], f2 = FL[2];
  s.wallAt('x', -4, -hw, 12, f2 - 0.3, 5.6, 0.3, inner, [{ c: -12, w: 2.4, y0: 0, y1: 3.9 }, { c: 0.6, w: 2.4, y0: 0, y1: 3.9 }], g2);
  s.wallAt('z', -3, -d, -4, f2 - 0.3, 5.6, 0.3, inner, [], g2);
  const lectureSeats = [];
  [[-10.5, 'CHEM 101', 'The Science of Candy', 'C₁₂H₂₂O₁₁ = sugar!'], [4.5, 'BUS 200', 'How to Run a Business', 'Profit = sales − costs']].forEach(([cx, code, title, note]) => {
    board(g2, [{ text: code, size: 0.36, color: '#cfb87c' }, { text: title, size: 0.32 }, { text: note, size: 0.28 }], cx, f2 + 2.9, -21.65, 6.4, 2.2, '#1d3a2c', '#ffffff', { frame: '#8a6a52' });
    s.box(cx + 3.5, f2 + 0.55, -19.6, 1.4, 1.1, 0.8, mat('#5e3f2e', 0.6), { solid: true, parent: g2 });
    for (const dz of [-15, -12, -9]) for (const dx of [-4.2, -1.4, 1.4, 4.2]) {
      desk(s, g2, cx + dx, dz, f2, '#cfb87c');
      stool(g2, cx + dx, dz + 0.95, f2, '#1d1d22', true, Math.PI);
      lectureSeats.push({ ...s.toWorld(cx + dx, dz + 0.95), yaw: s.rot + Math.PI, cx });
    }
  });
  const lift = elevator(s, G, FL, 14.5, -19.6, names);
  // People: the check-in desk, students eating, dorm-mates, professors and students in class.
  const W_ = (lx, lz, y, yaw, pose, role, extra = {}) => ({ ...s.toWorld(lx, lz), y, yaw: s.rot + yaw, pose, role, where: 'west', site: s, ...extra });
  const workers = [
    W_(-10, -8.4, f0, 0, 'stand', 'clerk'), W_(2.6, -20.6, f0, 0, 'stand', 'cook'), W_(7.0, -20.6, f0, 0, 'stand', 'cook'), W_(11.4, -20.6, f0, 0, 'stand', 'cook'),
    ...seats0.filter((_, i) => i % 2 === 0 || i === 5).map(p => ({ ...p, y: f0, pose: 'sit', role: 'student', where: 'west', site: s })),
    W_(-14.0, -12.0, f1, Math.PI / 2, 'study', 'student'), W_(4.0, -12.0, f1, -Math.PI / 2, 'game', 'student'),
    W_(-10.5 - 1.2, -20.4, f2, 0, 'teach', 'professor', { label: 'Professor Hale' }), W_(4.5 - 1.2, -20.4, f2, 0, 'teach', 'professor', { label: 'Professor Ortiz' }),
    ...lectureSeats.filter((_, i) => [1, 2, 5, 7, 8, 10, 13, 14, 17, 19, 20, 22].includes(i)).map(p => ({ ...p, y: f2, pose: 'study', role: 'student', where: 'west', site: s })),
  ];
  return {
    site: s, workers, beds, lift, FL, door: s.toWorld(0, 1.8),
    checkIn: { ...s.toWorld(-10, -5.4), y: f0 }, food: stalls.map(([t, , x]) => ({ ...s.toWorld(x, -17.8), y: f0, name: t })),
    lecture: lectureSeats.filter((_, i) => ![1, 2, 5, 7, 8, 10, 13, 14, 17, 19, 20, 22].includes(i)).slice(0, 6).map(p => ({ ...p, rot: p.yaw, y: f2 })),
  };
}

// ---------------------------------------------------------------------------
// The buffalo: a statue, and the shape of the pool.
// ---------------------------------------------------------------------------
export function makeBuffalo(s = 1, m = mat('#8a5a32', 0.35, { metalness: 0.55 })) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  ball(g, 0, 2.2, 0, 1.9, 1.3, 1.1, m);                       // body
  ball(g, 0.9, 2.9, 0, 1.3, 1.2, 1.05, m);                    // the hump
  ball(g, 2.4, 2.4, 0, 0.75, 0.85, 0.7, m);                   // head
  ball(g, 3.0, 2.05, 0, 0.42, 0.4, 0.45, m);                  // muzzle
  ball(g, 2.1, 1.6, 0, 0.45, 0.6, 0.4, m);                    // beard
  for (const sz of [-1, 1]) {
    const horn = mesh(coneGeo, m, g, 2.3, 3.2, sz * 0.75, 0.16, 0.7, 0.16); horn.rotation.set(sz * 1.1, 0, -0.4);
    for (const lx of [-1.2, 1.1]) mesh(cylGeo, m, g, lx, 0.75, sz * 0.55, 0.42, 1.5, 0.42);
  }
  const tail = mesh(cylGeo, m, g, -2.0, 2.3, 0, 0.1, 1.2, 0.1); tail.rotation.z = -0.6;
  return g;
}
function buffaloShape() {
  const p = new THREE.Shape();
  p.moveTo(-2, 6); p.bezierCurveTo(6, 5, 10, 4, 11, 1);
  p.lineTo(12.6, 2.6); p.lineTo(12.9, 1.8); p.lineTo(11.4, 0); p.lineTo(11, -3);
  p.lineTo(10, -3); p.lineTo(10, -6.5); p.lineTo(8.5, -6.5); p.lineTo(8.5, -3.3);
  p.lineTo(3.6, -3.4); p.lineTo(3.6, -6.5); p.lineTo(2.1, -6.5); p.lineTo(2.1, -3.4);
  p.lineTo(-2.6, -3.5); p.lineTo(-2.6, -6.5); p.lineTo(-4.1, -6.5); p.lineTo(-4.1, -3.2);
  p.lineTo(-6, -2.5); p.lineTo(-9, -2.2); p.quadraticCurveTo(-10.6, -0.2, -9.6, 2);
  p.lineTo(-10.9, 4.2); p.quadraticCurveTo(-10.2, 5.6, -8.8, 5.0); p.lineTo(-8.5, 3.6);
  p.lineTo(-7, 4.4); p.quadraticCurveTo(-5, 6.9, -2, 6);
  return p;
}
// The pool, the water slide, the statue and a jungle gym, behind CU.
function poolArea() {
  const C = { x: -104, z: -42 }, SC = 1.25;
  const shape = buffaloShape(), pts = shape.getPoints(10);
  const toW = (x, y) => ({ x: C.x + x * SC, z: C.z - y * SC });
  const flat = (sh, y, m, sc = SC, ox = 0, oy = 0) => { const g = new THREE.ShapeGeometry(sh, 12); g.translate(-ox, -oy, 0); g.scale(sc, sc, 1); g.translate(ox * SC, oy * SC, 0); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(C.x, y, C.z); o.receiveShadow = true; world.add(o); return o; };
  // The deck: a big paved rectangle with a buffalo-shaped hole for the water.
  const deck = new THREE.Shape(); deck.moveTo(-17.6, -12); deck.lineTo(17.6, -12); deck.lineTo(17.6, 12); deck.lineTo(-17.6, 12); deck.lineTo(-17.6, -12);
  const hole = new THREE.Path(pts.map(v => new THREE.Vector2(v.x, v.y)).reverse()); deck.holes.push(hole);
  flat(deck, 0.05, tileMaterial('#f1ece0', '#e6dfcf', 44, 30, 1.5, { grout: '#d6cdb8' }), SC);
  flat(shape, 0.045, mat('#ffffff', 0.6), SC);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#2f9fd8'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#7fd6ff'; x.lineWidth = 3;
  for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo((i * 53) % 256, (i * 97) % 256); x.bezierCurveTo((i * 31) % 256, (i * 71) % 256, (i * 113) % 256, (i * 29) % 256, (i * 67) % 256, (i * 41) % 256); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.15, 0.15); tex.colorSpace = THREE.SRGBColorSpace;
  const water = flat(shape, 0.06, new THREE.MeshStandardMaterial({ map: tex, color: '#9fe0ff', roughness: 0.1, metalness: 0.1, emissive: '#1a6fa0', emissiveIntensity: 0.25 }), SC * 0.96, 1, 0);
  // The water slide: a tower with a ladder, a buffalo head on top, and a winding trough into the pool.
  const T = { x: -84, z: -49 }, TH = 7.2;
  const yellow = mat('#ffd166', 0.4), blue = mat('#2f6fd8', 0.4), gold = mat('#cfb87c', 0.4, { metalness: 0.3 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cylGeo, blue, world, T.x + sx * 1.3, TH / 2, T.z + sz * 1.3, 0.25, TH, 0.25);
  cube(world, T.x, TH, T.z, 3.2, 0.25, 3.2, yellow);
  for (const sx of [-1, 1]) cube(world, T.x + sx * 1.55, TH + 0.6, T.z, 0.08, 1.0, 3.2, blue, false);
  cube(world, T.x, TH + 0.6, T.z - 1.55, 3.2, 1.0, 0.08, blue, false);
  for (let k = 0; k < 12; k++) cube(world, T.x, 0.4 + k * 0.58, T.z + 1.7, 1.2, 0.08, 0.1, mat('#d7dee5', 0.3, { metalness: 0.6 }), false);
  for (const sx of [-1, 1]) mesh(cylGeo, mat('#d7dee5', 0.3, { metalness: 0.6 }), world, T.x + sx * 0.65, TH / 2 + 0.3, T.z + 1.7, 0.1, TH + 0.6, 0.1);
  const topHead = makeBuffalo(0.5, gold); topHead.position.set(T.x, TH + 0.2, T.z - 0.6); topHead.rotation.y = Math.PI / 2; world.add(topHead);
  block(T.x, T.z, 3.0, 3.0);
  const curve = new THREE.CatmullRomCurve3([
    [T.x - 0.2, TH + 0.4, T.z + 0.3], [-80.2, 6.6, -47.5], [-79.6, 5.5, -43.5], [-82.2, 4.5, -40.4], [-86.4, 3.4, -40.0],
    [-89.2, 2.3, -42.6], [-91.8, 1.3, -44.0], [-95.0, 0.7, -43.6], [-97.5, 0.35, -43.0],
  ].map(([a, b, cc]) => new THREE.Vector3(a, b, cc)));
  world.add(new THREE.Mesh(trough(curve, 0.75), mat('#ffd166', 0.35, { side: THREE.DoubleSide })));
  const stream = new THREE.Mesh(trough(curve, 0.6, -0.08), new THREE.MeshStandardMaterial({ color: '#7fd6ff', transparent: true, opacity: 0.7, roughness: 0.1, emissive: '#2f9fd8', emissiveIntensity: 0.3 }));
  world.add(stream);
  for (let i = 1; i < 8; i++) { const p = curve.getPoint(i / 8); mesh(cylGeo, blue, world, p.x, p.y / 2, p.z, 0.18, p.y, 0.18); }
  // Bronze buffalo statue, lounge chairs, umbrellas and a lifeguard chair.
  const statue = makeBuffalo(1.0); statue.position.set(-122.5, 1.2, -53); statue.rotation.y = 0.5; world.add(statue);
  mesh(cylGeo, mat('#9aa3ad', 0.6), world, -122.5, 0.6, -53, 6.2, 1.2, 3.6); block(-122.5, -53, 6.4, 3.8);
  board(world, [{ text: 'THE CU BUFFALO', size: 0.55, color: '#cfb87c' }], -122.5, 0.65, -51.15, 3.0, 0.5, '#1d1d22', '#fff');
  for (const [lx, lz] of [[-121, -32], [-117, -32], [-90, -56], [-86, -56]]) { cube(world, lx, 0.35, lz, 1.0, 0.12, 2.6, mat('#ffffff', 0.5)); cube(world, lx, 0.65, lz - 1.1, 1.0, 0.6, 0.12, mat('#ffffff', 0.5)).rotation.x = -0.5; block(lx, lz, 1.1, 2.7); }
  for (const [ux, uz, uc] of [[-119, -35, '#cfb87c'], [-88, -53, '#e8455a']]) { mesh(cylGeo, mat('#fffaf0'), world, ux, 1.4, uz, 0.08, 2.8, 0.08); mesh(coneGeo, mat(uc, 0.6), world, ux, 3.0, uz, 1.6, 0.6, 1.6); }
  mesh(cylGeo, mat('#ffffff', 0.5), world, -125, 1.5, -42, 0.12, 3, 0.12); cube(world, -125, 3.0, -42, 1.1, 0.12, 1.0, mat('#e8455a', 0.5)); cube(world, -125, 3.6, -42.45, 1.1, 1.0, 0.1, mat('#e8455a', 0.5)); block(-125, -42, 1.2, 1.2);
  // Jungle gym (east of the pool): a climbing frame with platforms, a pole, a slide and a net.
  const J = new THREE.Group(); J.position.set(-71, 0, -44); world.add(J);
  const red = mat('#e8455a', 0.45), green = mat('#5cb35a', 0.45);
  for (const px of [-3, 0, 3]) for (const pz of [-2, 2]) mesh(cylGeo, blue, J, px, 2.2, pz, 0.18, 4.4, 0.18);
  for (const [px, y] of [[-1.5, 1.6], [1.5, 3.0]]) cube(J, px, y, 0, 3.0, 0.15, 4.0, yellow);
  for (let k = 0; k < 7; k++) mesh(cylGeo, red, J, -3 + k, 4.4, 0, 0.1, 4.0, 0.1).rotation.x = Math.PI / 2;
  for (const pz of [-2, 2]) mesh(cylGeo, red, J, 0, 4.4, pz, 0.12, 6.0, 0.12).rotation.z = Math.PI / 2;
  const sl = cube(J, 4.6, 1.6, 0, 1.0, 0.1, 3.8, green); sl.rotation.set(0, Math.PI / 2, 0.55);
  mesh(cylGeo, mat('#d7dee5', 0.3, { metalness: 0.6 }), J, -4.2, 2.0, 0, 0.12, 4.0, 0.12);
  for (let k = 0; k < 5; k++) { cube(J, -3.05, 0.6 + k * 0.7, -2, 0.05, 0.05, 2.0, mat('#f2e3b3', 0.8), false).rotation.x = 0; cube(J, -3.05, 1.8, -2.8 + k * 0.4, 0.05, 2.6, 0.05, mat('#f2e3b3', 0.8), false); }
  block(-71, -44, 9.5, 4.6);
  board(world, [{ text: 'BUFF JUNGLE GYM', size: 0.6, color: '#ffd166' }], -71, 4.4, -41.4, 3.4, 0.7, '#1d1d22', '#fff');
  // Paths: from CU's back door to the deck, and from the street round the side.
  slab(-114, -25.3, 3.2, 3.6, SW, paver(3.2, 3.6));
  return {
    curve, water, start: { x: T.x, z: T.z + 2.6 }, top: { x: T.x, y: TH + 0.25, z: T.z },
    landing: { x: -98.5, z: -42.6 }, inPool: (px, pz) => insidePoly(pts.map(v => toW(v.x * 0.96 + 0.04, v.y * 0.96)), px, pz),
    swimmers: [[-100, -44], [-108, -40], [-95, -38.4]].map(([sx, sz], i) => ({ x: sx, z: sz, y: 0, yaw: i * 2, pose: 'wade', role: 'student', where: 'west' })),
    update(t) { tex.offset.set(Math.sin(t * 0.3) * 0.05, t * 0.03); stream.material.opacity = 0.6 + Math.sin(t * 6) * 0.08; },
  };
}
// An open, U-shaped trough that follows a curve (the water slide).
export function trough(curve, r, drop = 0) {
  const N = 80, M_ = 10, pos = [], idx = [], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N), t = curve.getTangent(i / N), side = new THREE.Vector3().crossVectors(t, up).normalize(), u = new THREE.Vector3().crossVectors(side, t).normalize();
    for (let j = 0; j <= M_; j++) { const a = Math.PI + j / M_ * Math.PI; pos.push(p.x + side.x * Math.cos(a) * r + u.x * (Math.sin(a) * r + drop), p.y + side.y * Math.cos(a) * r + u.y * (Math.sin(a) * r + drop), p.z + side.z * Math.cos(a) * r + u.z * (Math.sin(a) * r + drop)); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M_; j++) { const a = i * (M_ + 1) + j, b = a + M_ + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function insidePoly(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; }
  return inside;
}

// ---------------------------------------------------------------------------
// Sugarbell Hospital (south side of Maple Street). Front faces the street (north).
// ---------------------------------------------------------------------------
function hospital() {
  const s = new Site(-104, 25.5, Math.PI);
  const w = 32, d = 22, FL = [0.3, 5.9, 11.5, 17.1, 22.7], H = 28.3, hw = w / 2;
  const wall = mat('#f4f6f8', 0.7), inner = mat('#f7fbfc', 0.85), blue = mat('#2f6fd8', 0.45), teal = mat('#5aa68a', 0.6), white = mat('#ffffff', 0.5);
  const names = ['Check-in', 'Having Babies', 'Operating', 'Recovery', 'Checkups'];
  const win = () => [-12, -6, 6, 12].map(c => ({ c, w: 3.2, y0: 1.2, y1: 4.0 }));
  const G = floors(s, {
    w, d, FL, H, wall, inner, name: 'Hospital', floorNames: names,
    floorMats: FL.map((_, k) => tileMaterial(['#eef3f6', '#fbeef3', '#e6f3ee', '#eef0fb', '#f6f3e6'][k], '#dfe6ea', w, d, 1.5, { grout: '#cfd6da' })),
    frontOpen: k => k === 0 ? [{ c: 0, w: SCALE.doorWidth + 0.8, y0: 0, y1: SCALE.doorHeight + 0.1 }, ...win()] : [...win(), { c: 0, w: 3.2, y0: 1.2, y1: 4.0 }],
    sideOpen: () => [{ c: -6, w: 3, y0: 1.2, y1: 4.0 }, { c: -15, w: 3, y0: 1.2, y1: 4.0 }],
  });
  s.door(0, 0.05, SCALE.doorWidth + 0.6, SCALE.doorHeight, white, mat('#9fd6e8', 0.2));
  // A big "H" sign and the name; a helipad on the roof; an ambulance out front.
  cube(s.facade, 0, H - 1.6, 0.35, 15, 2.2, 0.3, blue);
  label(s.facade, 'SUGARBELL HOSPITAL', 1.4, H - 1.6, 0.52, 12, 1.2, null, '#ffffff', 900);
  cube(s.facade, -6.3, H - 1.6, 0.5, 1.9, 1.9, 0.1, white); label(s.facade, 'H', -6.3, H - 1.6, 0.56, 1.6, 1.6, null, '#2f6fd8', 900);
  mesh(cylGeo, mat('#3a4250', 0.6), s.roof, 0, H + 0.45, -d / 2, 12, 0.1, 12);
  label(s.roof, 'H', 0, H + 0.52, -d / 2, 5, 5, null, '#ffffff', 900).rotation.x = -Math.PI / 2;
  cube(s.facade, 0, 4.6, 1.6, 9, 0.3, 3.2, white); for (const sx of [-1, 1]) { mesh(cylGeo, white, s.facade, sx * 4.2, 2.3, 2.9, 0.3, 4.6, 0.3); s.solid(sx * 4.2, 2.9, 0.4, 0.4); }
  const amb = new THREE.Group(); const ap = s.toWorld(10, 6.8); amb.position.set(ap.x, 0, ap.z); amb.rotation.y = s.rot; world.add(amb);
  cube(amb, 0, 1.5, 0, 5.2, 2.4, 2.4, white); cube(amb, 2.9, 1.1, 0, 1.4, 1.6, 2.3, white); cube(amb, 3.2, 1.6, 0, 0.9, 0.7, 2.32, mat('#9fd6e8', 0.2));
  cube(amb, 0, 1.6, 1.22, 5.2, 0.4, 0.02, mat('#e8455a', 0.5), false); cube(amb, 0, 1.6, -1.22, 5.2, 0.4, 0.02, mat('#e8455a', 0.5), false);
  for (const lx of [-1.6, 2.6]) for (const lz of [-1.1, 1.1]) mesh(cylGeo, mat('#1d1d22', 0.6), amb, lx, 0.45, lz, 0.9, 0.3, 0.9).rotation.x = Math.PI / 2;
  const siren = [ball(amb, 0.6, 2.85, 0.5, 0.16, 0.12, 0.16, glow('#ff3b3b')), ball(amb, 0.6, 2.85, -0.5, 0.16, 0.12, 0.16, glow('#5b9bff'))];
  block(ap.x, ap.z, 6.6, 2.6);
  const W_ = (lx, lz, k, yaw, pose, role, extra = {}) => ({ ...s.toWorld(lx, lz), y: FL[k], yaw: s.rot + yaw, pose, role, where: 'west', site: s, ...extra });
  const workers = [];
  // ---- 1: Check-in ----
  const g0 = G[0], f0 = FL[0];
  cube(g0, 0, f0 + 0.6, -8, 7, 1.2, 1.4, white); cube(g0, 0, f0 + 1.25, -8, 7.3, 0.1, 1.6, blue); s.solidAt(0, -8, 7.3, 1.6, f0 - 0.3, f0 + 1.4);
  board(g0, [{ text: 'CHECK IN', size: 0.6, color: '#2f6fd8' }, { text: 'Floor 2 Babies · 3 Operating', size: 0.34 }, { text: '4 Recovery · 5 Checkups', size: 0.34 }], 0, f0 + 3.4, -10.2, 4.6, 1.6, '#ffffff', '#2a3a5a', { frame: '#2f6fd8' });
  for (const r of [-4, -6]) for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { stool(g0, sx * (6 + k * 1.3), r, f0, '#5b9bd5', true, 0); }
  s.solidAt(-7.95, -5, 5.6, 3, f0 - 0.3, f0 + 1); s.solidAt(7.95, -5, 5.6, 3, f0 - 0.3, f0 + 1);
  workers.push(W_(-1.5, -9.4, 0, 0, 'stand', 'nurse'), W_(1.8, -9.4, 0, 0, 'stand', 'nurse'), W_(-7.3, -4 + 0.95, 0, 0, 'sit', 'visitor'), W_(8.6, -6 + 0.95, 0, 0, 'sit', 'visitor'));
  // ---- 2: Having babies: a delivery room and the nursery ----
  const g1 = G[1], f1 = FL[1];
  s.wallAt('z', -1, -d, -3, f1 - 0.3, 5.6, 0.3, inner, [], g1);
  s.wallAt('x', -3, -hw, -1, f1 - 0.3, 5.6, 0.3, inner, [{ c: -9, w: 2.4, y0: 0, y1: 3.9 }], g1);
  s.wallAt('x', -3, -1, 12, f1 - 0.3, 5.6, 0.3, inner, [{ c: 5.5, w: 7, y0: 1.0, y1: 3.6 }, { c: 10.6, w: 2.2, y0: 0, y1: 3.9 }], g1);
  const mom = bedAt(s, g1, -9, -15, f1, '#f6a9bd');
  board(g1, [{ text: 'DELIVERY ROOM', size: 0.55, color: '#e0577f' }], -9, f1 + 4.2, -21.6, 4, 0.7, '#ffffff', '#e0577f');
  board(g1, [{ text: 'NURSERY', size: 0.6, color: '#2f6fd8' }, { text: 'Welcome to the world!', size: 0.4, color: '#e0577f' }], 5.5, f1 + 4.4, -2.8, 4.6, 1.1, '#ffffff', '#2a3a5a');
  const babies = [];
  for (let i = 0; i < 6; i++) {
    const bx = 1.5 + (i % 3) * 3, bz = -8 - Math.floor(i / 3) * 3.4, blanket = ['#f6a9bd', '#9fd6f6', '#fff3c4'][i % 3];
    cube(g1, bx, f1 + 0.5, bz, 1.4, 1.0, 0.9, mat('#e8f4fb', 0.2, { transparent: true, opacity: 0.6 }));
    cube(g1, bx, f1 + 0.25, bz, 1.2, 0.5, 0.8, white);
    const bb = new THREE.Group(); bb.position.set(bx, f1 + 0.85, bz); g1.add(bb);
    mesh(capsuleGeo, mat(blanket, 0.9), bb, 0, 0.12, 0.05, 0.38, 0.4, 0.34).rotation.x = Math.PI / 2;
    ball(bb, 0, 0.14, -0.38, 0.17, 0.17, 0.17, mat(['#f3cfae', '#c98e64', '#fbe3d0', '#a86e48'][i % 4], 0.6));
    ball(bb, 0, 0.26, -0.42, 0.15, 0.08, 0.14, mat(blanket, 0.9));
    babies.push(bb);
    s.solidAt(bx, bz, 1.4, 1.0, f1 - 0.3, f1 + 1.2);
  }
  for (const [bx, c] of [[-14, '#ff9ec0'], [-13.2, '#9fd6f6'], [-12.4, '#fff3c4']]) { mesh(cylGeo, mat('#ffffff'), g1, bx, f1 + 1.8, -20.8, 0.02, 3.4, 0.02); ball(g1, bx, f1 + 3.6, -20.8, 0.4, 0.48, 0.4, mat(c, 0.4)); }
  workers.push(W_(-6.4, -15, 1, -Math.PI / 2, 'stand', 'doctor', { label: 'Dr. Kim' }), W_(-11.6, -13.2, 1, Math.PI / 2, 'stand', 'nurse'), { ...mom.feet, y: mom.top - 0.85, yaw: mom.yaw, pose: 'lie', role: 'mom', where: 'west', site: s, bed: mom }, W_(4.5, -14.5, 1, Math.PI, 'stand', 'nurse'));
  // ---- 3: Operating ----
  const g2 = G[2], f2 = FL[2];
  const op = bedAt(s, g2, 0, -13, f2, '#5aa68a', 3.6);
  const light = new THREE.Group(); light.position.set(0, f2 + 4.4, -13); g2.add(light);
  mesh(cylGeo, mat('#d7dee5', 0.3, { metalness: 0.6 }), light, 0, 0.6, 0, 0.12, 1.2, 0.12);
  mesh(cylGeo, mat('#e6eef2', 0.3, { metalness: 0.4 }), light, 0, 0, 0, 2.2, 0.3, 2.2);
  mesh(cylGeo, glow('#fffbe6'), light, 0, -0.16, 0, 1.8, 0.02, 1.8);
  const ecg = new Screen(256, 128, (x, t, dd, W2, H2) => {
    x.fillStyle = '#0b1a14'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#3cff9a'; x.lineWidth = 3; x.beginPath();
    for (let i = 0; i <= W2; i += 4) { const ph = ((i / W2) * 3 + t * 1.2) % 1, y = ph > 0.42 && ph < 0.46 ? -40 : ph > 0.46 && ph < 0.5 ? 25 : Math.sin(ph * 30) * 2; x.lineTo(i, H2 / 2 + y); }
    x.stroke(); x.font = '900 26px Arial'; x.fillStyle = '#3cff9a'; x.fillText('♥ 72', 10, 30);
  });
  cube(g2, 4.2, f2 + 1.0, -16, 0.8, 2.0, 0.8, mat('#c9cfd6', 0.4)); screenPlane(g2, ecg, 4.2, f2 + 2.4, -15.55, 1.4, 0.7).rotation.y = -0.5;
  cube(g2, -3.6, f2 + 1.0, -12, 1.4, 0.06, 0.8, mat('#d7dee5', 0.3, { metalness: 0.6 })); mesh(cylGeo, mat('#d7dee5'), g2, -3.6, f2 + 0.5, -12, 0.08, 1.0, 0.08);
  board(g2, [{ text: 'OPERATING ROOM', size: 0.6, color: '#5aa68a' }, { text: 'Quiet please', size: 0.4 }], 0, f2 + 4.4, -21.6, 4.4, 1.0, '#ffffff', '#2a3a5a');
  workers.push(W_(-2.0, -13.2, 2, Math.PI / 2, 'work', 'surgeon'), W_(2.0, -12.6, 2, -Math.PI / 2, 'work', 'surgeon'), W_(1.8, -15.6, 2, -Math.PI / 2 - 0.4, 'stand', 'nurse'), { ...op.feet, y: op.top - 0.85, yaw: op.yaw, pose: 'lie', role: 'patient', where: 'west', site: s, bed: op });
  // ---- 4: Recovery ----
  const g3 = G[3], f3 = FL[3];
  [-11, -4, 4, 11].forEach((bx, i) => {
    const b = bedAt(s, g3, bx, -16.5, f3, ['#9fd6f6', '#fff3c4', '#c8f0d8', '#f6d6f6'][i]);
    mesh(cylGeo, mat('#d7dee5', 0.3, { metalness: 0.6 }), g3, bx + 1.6, f3 + 1.2, -18, 0.06, 2.4, 0.06); cube(g3, bx + 1.6, f3 + 2.2, -18, 0.3, 0.45, 0.12, mat('#e8f6ff', 0.2, { transparent: true, opacity: 0.7 }));
    mesh(cylGeo, mat('#ffffff', 0.4), g3, bx - 1.6, f3 + 0.6, -19, 0.6, 1.2, 0.6); for (let k = 0; k < 4; k++) ball(g3, bx - 1.6 + Math.cos(k) * 0.15, f3 + 1.35, -19 + Math.sin(k) * 0.15, 0.13, 0.13, 0.13, mat(['#ff6f9a', '#ffd166', '#c98bdb'][k % 3], 0.6));
    if (i < 3) cube(g3, bx + 3.4, f3 + 2.2, -16.5, 0.05, 3.6, 3.4, mat('#cfe8f0', 0.8), false);
    workers.push({ ...b.feet, y: b.top - 0.85, yaw: b.yaw, pose: 'lie', role: 'patient', where: 'west', site: s, bed: b });
  });
  board(g3, [{ text: 'RECOVERY', size: 0.6, color: '#7b5bd1' }, { text: 'Get well soon!', size: 0.42 }], 0, f3 + 4.4, -21.6, 4.0, 1.0, '#ffffff', '#2a3a5a');
  workers.push(W_(0, -12.5, 3, 0, 'stand', 'nurse'));
  // ---- 5: Checkups ----
  const g4 = G[4], f4 = FL[4];
  bedAt(s, g4, -8, -17, f4, '#e6f3ee', 2.8);
  cube(g4, -2.5, f4 + 2.4, -21.6, 0.8, 4.4, 0.05, mat('#fff3c4', 0.8), false);
  for (let k = 0; k < 9; k++) cube(g4, -2.5, f4 + 0.5 * (k + 1), -21.55, 0.5, 0.03, 0.02, mat('#2a3a5a'), false);
  cube(g4, 2.0, f4 + 0.08, -18, 1.0, 0.16, 1.0, mat('#c9cfd6', 0.3, { metalness: 0.5 })); mesh(cylGeo, mat('#c9cfd6'), g4, 2.0, f4 + 0.9, -18.4, 0.08, 1.6, 0.08);
  board(g4, [{ text: 'E', size: 0.8 }, { text: 'F P', size: 0.5 }, { text: 'T O Z', size: 0.35 }, { text: 'L P E D', size: 0.24 }], 7.5, f4 + 2.6, -21.6, 1.6, 2.6, '#ffffff', '#1d1d22');
  board(g4, [{ text: 'CHECKUPS', size: 0.6, color: '#2f8f6a' }, { text: 'An apple a day!', size: 0.42 }], -8, f4 + 4.4, -21.6, 4, 1.0, '#ffffff', '#2a3a5a');
  workers.push(W_(-5.0, -15.5, 4, -Math.PI / 2, 'stand', 'doctor', { label: 'Dr. Patel' }));
  const lift = elevator(s, G, FL, 12.5, -19.6, names);
  return {
    site: s, workers, lift, FL, door: s.toWorld(0, 1.8),
    checkIn: { ...s.toWorld(0, -5.8), y: f0 }, nursery: { ...s.toWorld(5.5, -1.5), y: f1 }, surgery: { ...s.toWorld(0, -9.4), y: f2 },
    recovery: { ...s.toWorld(0, -14.2), y: f3 }, checkup: { ...s.toWorld(-5.0, -13.2), y: f4 },
    update(t) { ecg.update(1 / 30); siren[0].visible = Math.sin(t * 6) > 0; siren[1].visible = !siren[0].visible; babies.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.5 + i) * 0.06; }); },
  };
}

// ---------------------------------------------------------------------------
export function buildWestside() {
  street();
  const cu = college(), pool = poolArea(), hosp = hospital();
  for (const [x, z] of [[-66, -20], [-66, 40], [-140, 40], [-142, -20], [-60, -56], [-140, -58]]) tree(x, z, 1.1);
  let t = 0;
  return {
    college: cu, pool, hospital: hosp,
    update(dt, near) { t += dt; if (!near) return; pool.update(t); hosp.update(t); },
  };
}
