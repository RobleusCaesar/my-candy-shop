import * as THREE from 'three';
import { mapleManor, cityHall, boardedUp, lockDoor } from './buildings.js';
import { buildSouthside, SOUTH } from './southside.js';
import { buildWestside, WEST } from './westside.js';
import { buildFunpark, PARK } from './funpark.js';
import { shopInterior } from './shops.js';
import { dressCandyShop, HI } from './candyshop.js';
import { doormat } from './kit.js';
import {
  SW, mat, M, boxGeo, sphereGeo, cylGeo, coneGeo, domeGeo, lowSphere, midSphere, lowCyl, lowCone, mesh, cube, ball, label, paver, rand,
  world, colliders, raised, block, slab, Site, gableRoof, awning, lantern, flower, PALETTES, tree, bush, bench, lamp,
  inst, flushInstances, brickMaterial, stripeMaterial, sidingMaterial, plankMaterial, triGeo, LAMP_GLOW, lampHalos,
} from './kit.js';

/*
 * Town dressing: everything that makes Sugarbell feel lived-in but doesn't drive gameplay.
 *   - Candy shop: penny-candy jars, barrels, a marble-topped counter with an old register,
 *     gumball machines, lollipop trees, window displays, wallpaper and vintage signs
 *     (the classic small-town candy shop look), plus a working-kitchen bakery.
 *   - Sugar & Spice: stocked side shelves, bulk bins, painted "ghost sign", blade sign.
 *   - Neighbours with upper floors, houses on Maple Street, a chapel and town hall
 *     framing the candy shop square, a park gazebo.
 *   - The town edge. Sugarbell is hosting its Candy Festival, so every road into town is
 *     barricaded ("closed to traffic, enjoy the town on foot"); Sugarbell Creek runs behind
 *     the candy shop, and the orchards' split-rail fences and hedgerows close the sides.
 *   - A gradient sky, drifting clouds, far hills, farms and a water tower.
 */

const SIGNS = {};
const CANDY = ['#f37c9c', '#ffd166', '#7bd389', '#8fb8ff', '#c98bdb', '#ff9f80', '#fffaf0', '#e0577f', '#7a4a32', '#5cc8c8'];
const pick = list => list[Math.floor(rand() * list.length)];
export const D = {
  white: mat('#ffffff', 0.55), glass: new THREE.MeshStandardMaterial({ color: '#e6f6fb', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
  gold: mat('#e2b65e', 0.4, { metalness: 0.35 }), brass: mat('#c9a04a', 0.35, { metalness: 0.5 }), wood: mat('#9a6a4c'), darkWood: mat('#6e4c3a'),
  barrel: mat('#a77650'), iron: mat('#4b4f52', 0.5, { metalness: 0.4 }), steel: mat('#d9e2e0', 0.3, { metalness: 0.45 }), marble: mat('#f4f1ec', 0.25),
  chalk: mat('#2f3b36', 0.95), stick: mat('#fffaf0', 0.6), leaf: mat('#5e9a5a'), leaf2: mat('#7fb36a'), pine: mat('#3f7a52'), pine2: mat('#4f8c5c'),
  blossom: mat('#f6b7c8'), blossom2: mat('#fbd0dc'), bark: mat('#8a6248'), terracotta: mat('#c9775a'), rock: mat('#a9a59b'), rock2: mat('#bdb8ad'),
  red: mat('#d4544c'), cream: mat('#fff3e4'), rope: mat('#e8dcc5'), cone: mat('#f08a3c'), hedge: mat('#4f8a52'), hedge2: mat('#5f9a5c'),
  water: mat('#7cc6dc', 0.12, { metalness: 0.15 }), soil: mat('#795847'), crop: mat('#9cc46a'), crop2: mat('#c9b85e'), paper: mat('#f3e6c8'),
  bottle: mat('#5a3a2a', 0.3), roofA: mat('#b5654f'), roofB: mat('#6f7f99'),
};

// Multi-line painted/chalk board. lines: [{ text, size (0..1 of line height), color }]
export function board(parent, lines, x, y, z, w, h, bg, fg, { font = '"DM Sans", Arial', frame = null } = {}) {
  const W = 1024, H = Math.round(W * h / w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
  if (frame) { ctx.strokeStyle = frame; ctx.lineWidth = H * 0.04; ctx.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06); }
  const lh = H / (lines.length + 0.6);
  lines.forEach((l, i) => {
    const text = typeof l === 'string' ? l : l.text;
    let size = lh * (l.size ?? 0.62);
    ctx.font = `${l.weight ?? 800} ${size}px ${l.font ?? font}`;
    while (ctx.measureText(text).width > W * 0.88) { size *= 0.94; ctx.font = `${l.weight ?? 800} ${size}px ${l.font ?? font}`; }
    ctx.fillStyle = l.color ?? fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, lh * (i + 0.8));
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: !bg, roughness: 0.85, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}

// Position along a shelf unit (built by kit.shelfUnit at site-local sx, sz with rotation rot).
const onShelf = (sx, sz, rot, u, v = 0.1) => [sx + u * Math.cos(rot) + v * Math.sin(rot), sz - u * Math.sin(rot) + v * Math.cos(rot)];
const BOARDS = [1.5, 2.4, 3.3]; // site-local tops of the three reachable shelf boards

function jar(parent, x, y, z, color, s = 1) {
  inst(parent, HI.jarGlass, D.glass, x, y, z, s, s, s);
  inst(parent, HI.cyl, D.white, x, y + 0.26 * s, z, 0.5 * s, 0.48 * s, 0.5 * s, 0, color);
  inst(parent, HI.midSphere, D.white, x, y + 0.5 * s, z, 0.25 * s, 0.07 * s, 0.25 * s, 0, color);
  inst(parent, HI.jarLid, D.gold, x, y + 0.7 * s, z, s, s, s);
}
function tin(parent, x, y, z, color, s = 1) {
  inst(parent, HI.tin, D.white, x, y, z, s, s, s, 0, color);
  inst(parent, HI.cyl, D.steel, x, y + 0.5 * s, z, 0.44 * s, 0.05 * s, 0.44 * s);
  inst(parent, HI.midSphere, D.steel, x, y + 0.54 * s, z, 0.05 * s, 0.04 * s, 0.05 * s);
}
function packet(parent, x, y, z, color, ry, s = 1) {
  inst(parent, boxGeo, D.white, x, y + 0.32 * s, z, 0.42 * s, 0.64 * s, 0.26 * s, ry, color);
  inst(parent, boxGeo, D.paper, x, y + 0.36 * s, z + 0.01, 0.3 * s, 0.22 * s, 0.27 * s, ry);
}
function fillShelf(site, sx, sz, len, rot, rows, put) {
  const n = Math.max(2, Math.floor((len - 0.6) / 0.78));
  for (const y of rows) for (let i = 0; i < n; i++) {
    const u = -len / 2 + 0.6 + i * (len - 1.2) / (n - 1);
    const [x, z] = onShelf(sx, sz, rot, u);
    put(x, y, z, i, rot);
  }
}
function candyBarrel(parent, x, y, z, color, s = 1) {
  inst(parent, HI.barrel, D.barrel, x, y, z, s, s, s, 0, null, { cast: true });
  for (const [h, r] of [[0.14, 0.53], [0.4, 0.56], [0.8, 0.56], [1.06, 0.53]]) inst(parent, HI.torus, D.iron, x, y + h * s, z, r * s, r * s, 0.4 * s, 0, null, { rx: Math.PI / 2 });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = (i % 3) * 0.17 * s;
    inst(parent, HI.midSphere, D.white, x + Math.cos(a) * r, y + (1.16 + 0.08 * (2 - i % 3)) * s, z + Math.sin(a) * r, 0.17 * s, 0.13 * s, 0.17 * s, 0, i % 4 ? color : '#fffaf0');
  }
}
function lollipop(parent, x, y, z, color, s = 1, ry = 0) {
  inst(parent, cylGeo, D.stick, x, y + 0.45 * s, z, 0.05 * s, 0.9 * s, 0.05 * s);
  inst(parent, HI.cyl, D.white, x, y + 1.05 * s, z, 0.62 * s, 0.1 * s, 0.62 * s, ry, color, { rx: Math.PI / 2 });
  inst(parent, HI.torus, D.white, x, y + 1.05 * s, z, 0.2 * s, 0.2 * s, 0.5 * s, ry, '#fffaf0');
  inst(parent, HI.cyl, D.white, x, y + 1.05 * s, z, 0.14 * s, 0.11 * s, 0.14 * s, ry, '#fffaf0', { rx: Math.PI / 2 });
}
function sconce(parent, x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  cube(g, 0, 0, 0, 0.3, 0.5, 0.08, D.brass, false);
  cube(g, 0, 0.05, 0.22, 0.06, 0.06, 0.4, D.brass, false);
  ball(g, 0, 0.25, 0.42, 0.2, 0.26, 0.2, mat('#fff1c9', 0.3, { emissive: '#ffd98a', emissiveIntensity: 0.7 }));
}
function pottedPlant(parent, x, y, z, s = 1) {
  mesh(cylGeo, D.terracotta, parent, x, y + 0.4 * s, z, 0.9 * s, 0.8 * s, 0.9 * s);
  for (const [dx, dy, dz, r] of [[0, 1.2, 0, 0.6], [0.3, 1.0, 0.2, 0.45], [-0.3, 1.05, -0.15, 0.45], [0, 1.55, 0.05, 0.4]]) ball(parent, x + dx * s, y + dy * s, z + dz * s, r * s, r * s, r * s, D.leaf);
}
function bunting(parent, a, b, sag, colors, spacing = 0.8, size = 0.55) {
  const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.floor(len / spacing));
  const ry = -Math.atan2(b.z - a.z, b.x - a.x);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t);
    const p = new THREE.Vector3(a.x + (b.x - a.x) * t, y, a.z + (b.z - a.z) * t); pts.push(p);
    if (i > 0 && i < n) inst(parent, triGeo, D.pennant, p.x, p.y, p.z, size, size * 1.2, 1, ry, colors[i % colors.length]);
  }
  parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#7a6a62' })));
}
// A-frame sidewalk sign: two panels leaning together, chalkboard on the front (and back).
function aFrame(parent, lines, bothSides) {
  for (const k of [1, -1]) {
    const leaf = new THREE.Group(); leaf.position.z = k * 0.32; leaf.rotation.x = -k * 0.2; parent.add(leaf);
    cube(leaf, 0, 1.0, 0, 1.3, 2.0, 0.08, D.wood);
    if (k > 0 || bothSides) board(leaf, lines, 0, 1.15, k * 0.05, 1.1, 1.4, '#2f3b36', '#fff8ec').rotation.y = k > 0 ? 0 : Math.PI;
  }
}
const tri = D.white.clone(); tri.side = THREE.DoubleSide; D.pennant = tri;

// ---------------------------------------------------------------------------
// My Candy Shop
// ---------------------------------------------------------------------------
function candyShop(candy, C) {
  const g = candy.g;
  // Striped wallpaper above the wainscot, a gold picture rail and a rose crown band.
  const paper = (len, h) => stripeMaterial('#fff4ea', '#fbe0e6', '#f4b8c6', len, h);
  const liner = (x, z, len, axis, y0 = 1.7, y1 = 8) => {
    const h = y1 - y0, m = paper(len, h);
    if (axis === 'z') { cube(g, x, (y0 + y1) / 2, z, 0.04, h, len, m, false); cube(g, x, 5.95, z, 0.08, 0.12, len, D.gold, false); cube(g, x, 7.85, z, 0.1, 0.3, len, C.rose, false); }
    else { cube(g, x, (y0 + y1) / 2, z, len, h, 0.04, m, false); if (y0 < 5) cube(g, x, 5.95, z, len, 0.12, 0.08, D.gold, false); cube(g, x, 7.85, z, len, 0.3, 0.1, C.rose, false); }
  };
  liner(-19.7, -17.68, 20.15, 'z'); liner(-19.7, -1.35, 2.1, 'z'); liner(19.7, -14, 27.5, 'z');
  liner(-12.375, -27.78, 14.75, 'x'); liner(12.375, -27.78, 14.75, 'x'); liner(0, -27.78, 10, 'x', 6, 8);
  for (const z of [-10.5, -18.6, -25.5]) { sconce(g, -19.68, 5.3, z, Math.PI / 2); sconce(g, 19.68, 5.3, z, -Math.PI / 2); }
  // Vintage painted signs.
  board(g, [{ text: 'PENNY CANDY', size: 0.75 }], -19.66, 6.9, -14, 6.4, 1.15, '#fff8ec', '#c2456b', { frame: '#e2b65e' }).rotation.y = Math.PI / 2;
  board(g, [{ text: 'FRESH FUDGE', size: 0.75 }], -19.66, 6.9, -23.2, 6.4, 1.15, '#fff8ec', '#7a4a32', { frame: '#e2b65e' }).rotation.y = Math.PI / 2;
  board(g, [{ text: 'SWEETS & TREATS', size: 0.75 }], 19.66, 6.9, -21, 6.4, 1.15, '#fff8ec', '#c2456b', { frame: '#e2b65e' }).rotation.y = -Math.PI / 2;
  board(g, [{ text: 'SALT WATER TAFFY', size: 0.75 }], -12.5, 6.9, -27.72, 6.4, 1.15, '#fff8ec', '#2f8794', { frame: '#e2b65e' });
  board(g, [{ text: 'HANDMADE DAILY', size: 0.75 }], 12.5, 6.9, -27.72, 6.4, 1.15, '#fff8ec', '#c2456b', { frame: '#e2b65e' });
  // Chalkboard menu above the back bar behind the checkout.
  cube(g, 19.62, 5.9, -7.5, 0.12, 2.9, 5.4, D.darkWood, false);
  board(g, [{ text: "TODAY'S SWEETS", size: 0.7, color: '#ffd1dc' }, { text: 'Chocolate Bar · $8', size: 0.55 }, { text: 'Lollipops · $3', size: 0.55 }, { text: 'Gummy Bears · $15', size: 0.55 }, { text: 'Cotton Candy · $18', size: 0.55 }, { text: 'Marshmallow Rockets · $22', size: 0.55 }],
    19.55, 5.9, -7.5, 5, 2.75, '#2f3b36', '#fff8ec').rotation.y = -Math.PI / 2;

  // Glass jars of penny candy fill the wall shelves.
  const shelves = [[-19.15, -14, 8, Math.PI / 2], [-19.15, -23.2, 8, Math.PI / 2], [19.15, -21, 8, -Math.PI / 2], [-12.5, -27.2, 7, 0], [12.5, -27.2, 7, 0]];
  for (const [sx, sz, len, rot] of shelves) {
    fillShelf(candy, sx, sz, len, rot, BOARDS, (x, y, z, i) => jar(g, x, y, z, pick(CANDY), 0.85 + (i % 3) * 0.1));
    fillShelf(candy, sx, sz, len, rot, [4.1], (x, y, z, i) => { if (i % 2 === 0) jar(g, x, y, z, pick(CANDY), 1.2); });
  }
  // Penny-candy barrels under the side window, each with a little name card.
  [['LEMON DROPS', '#ffd166'], ['GUMDROPS', '#f37c9c'], ['MINT PUFFS', '#7bd389']].forEach(([name, color], i) => {
    const z = -3.2 - i * 1.9;
    candyBarrel(g, -18.35, 0.3, z, color);
    label(g, name, -17.76, 1.1, z, 1.05, 0.3, '#fff8ec', '#7a4a32').rotation.y = Math.PI / 2;
  });
  candy.solid(-18.35, -5.1, 1.3, 5.3);
  // Gumball machines either side of the entrance.
  for (const sx of [-1, 1]) {
    const x = sx * 4.3, z = -0.95;
    mesh(cylGeo, D.red, g, x, 0.4, z, 0.8, 0.2, 0.8);
    mesh(cylGeo, D.red, g, x, 1.0, z, 0.16, 1.2, 0.16);
    cube(g, x, 1.75, z, 0.75, 0.5, 0.75, D.red);
    cube(g, x, 1.72, z + 0.39, 0.22, 0.14, 0.02, D.brass, false);
    mesh(sphereGeo, D.glass, g, x, 2.45, z, 0.55, 0.55, 0.55, false);
    mesh(cylGeo, D.red, g, x, 3.0, z, 0.5, 0.16, 0.5);
    candy.solid(x, z, 0.9, 0.9);
  }
  // The two lollipop stands in the middle of the shop are bought and stocked by the player (main.js).
  pottedPlant(g, 18.7, 0.3, -1.35); pottedPlant(g, -18.7, 0.3, -1.35);
  candy.solid(18.7, -1.35, 1, 1); candy.solid(-18.7, -1.35, 1, 1);
  // Welcome mat and the shop bell above the door.
  cube(g, 0, 0.315, -1.7, 3.4, 0.02, 1.4, C.rose, false);
  label(g, 'WELCOME', 0, 0.33, -1.7, 2.6, 0.55, null, '#fff3e4', 900).rotation.x = -Math.PI / 2;
  cube(g, 0, 5.25, -0.38, 0.06, 0.3, 0.06, D.brass, false);
  mesh(coneGeo, D.brass, g, 0, 4.98, -0.38, 0.2, 0.28, 0.2);

  // Checkout: marble top, glass candy case, an old brass register, bell, lollipop jar and scale.
  cube(g, 12.5, 1.585, -7.5, 8.2, 0.07, 1.66, D.marble, false);
  const case_ = new THREE.Group(); case_.position.set(10.1, 1.62, -7.55); g.add(case_);
  cube(case_, 0, 0.02, 0, 3.0, 0.04, 1.2, D.darkWood, false);
  mesh(boxGeo, D.glass, case_, 0, 0.45, 0, 3.0, 0.86, 1.2, false);
  for (const [y, row] of [[0.12, 0], [0.48, 1]]) for (let i = 0; i < 7; i++) inst(case_, boxGeo, D.white, -1.2 + i * 0.4, y, 0.15 - row * 0.3, 0.3, 0.1, 0.3, 0, pick(CANDY));
  const reg = new THREE.Group(); reg.position.set(14.7, 1.62, -7.75); g.add(reg);
  cube(reg, 0, 0.15, 0, 1.2, 0.3, 0.9, D.brass);
  cube(reg, 0, 0.5, -0.12, 1.0, 0.45, 0.6, D.brass);
  const top = cube(reg, 0, 0.82, -0.1, 0.9, 0.24, 0.12, D.cream, false); top.rotation.x = -0.25;
  for (let i = 0; i < 12; i++) inst(reg, cylGeo, D.cream, -0.35 + (i % 4) * 0.23, 0.36 + Math.floor(i / 4) * 0.06, 0.25 + Math.floor(i / 4) * 0.06, 0.1, 0.05, 0.1);
  ball(g, 12.6, 1.66, -6.95, 0.16, 0.1, 0.16, D.brass);
  mesh(cylGeo, D.glass, g, 16.4, 1.95, -7.3, 0.6, 0.7, 0.6, false);
  for (let i = 0; i < 7; i++) lollipop(g, 16.4 + Math.cos(i) * 0.12, 1.75, -7.3 + Math.sin(i) * 0.12, CANDY[i], 0.55, i);
  mesh(cylGeo, D.brass, g, 12.2, 1.7, -8.0, 0.16, 0.22, 0.16);
  mesh(domeGeo, D.brass, g, 12.2, 1.85, -8.0, 0.45, -0.18, 0.45);

  // Front window displays: tiered stands, jars, giant lollipops and gift boxes behind the glass.
  for (const sx of [-1, 1]) {
    const x0 = sx * 11.5, y = 1.55, z = -0.95;
    mesh(cylGeo, D.cream, g, sx * 9.2, y + 0.55, z, 0.1, 1.1, 0.1);
    for (const [ty, r] of [[0.15, 0.75], [0.6, 0.55], [1.05, 0.35]]) {
      mesh(cylGeo, D.cream, g, sx * 9.2, y + ty, z, r * 2, 0.06, r * 2);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; inst(g, lowSphere, D.white, sx * 9.2 + Math.cos(a) * r * 0.7, y + ty + 0.1, z + Math.sin(a) * r * 0.7, 0.13, 0.11, 0.13, 0, CANDY[(i + Math.round(r * 10)) % 8]); }
    }
    for (const [dx, s] of [[-0.6, 1.25], [0.6, 1.05], [1.6, 1.35]]) jar(g, x0 + sx * dx, y, z, pick(CANDY), s);
    lollipop(g, sx * 7.4, y, z, '#f37c9c', 1.9); lollipop(g, sx * 15.3, y, z, '#8fb8ff', 1.7);
    for (const [i, c] of ['#c98bdb', '#ffd166', '#7bd389'].entries()) {
      inst(g, boxGeo, D.white, sx * 13.9, y + 0.25 + i * 0.42, z, 0.75 - i * 0.12, 0.4, 0.6 - i * 0.08, 0.3 * i, c);
      inst(g, boxGeo, D.white, sx * 13.9, y + 0.25 + i * 0.42, z, 0.12, 0.42, 0.62 - i * 0.08, 0.3 * i, '#fffaf0');
    }
  }

  // Bakery: canister shelves over the counters, utensil pegboards, oven, sink, bowls, clock.
  for (const sx of [-1, 1]) {
    for (const y of [4.3, 5.5]) {
      const z0 = sx > 0 ? -40.4 : -45.3, n = sx > 0 ? 7 : 12, len = sx > 0 ? 7.6 : 13, zc = sx > 0 ? -36.75 : -39.5;
      cube(g, sx * 19.4, y, zc, 0.7, 0.08, len, C.steel, false);
      for (let i = 0; i < n; i++) tin(g, sx * 19.35, y + 0.04, z0 + i * 1.05, pick(['#ffffff', '#f6d6dd', '#d7eeee', '#ffe9b0']), 1.05);
    }
    // Pegboard of utensils above each back shelf.
    const pb = new THREE.Group(); pb.position.set(sx * 14, 5.75, -49.66); candy.g.add(pb);
    cube(pb, 0, 0, 0, 5.6, 2.4, 0.06, mat('#e8d3b0'), false);
    for (let i = 0; i < 5; i++) {
      const x = -2.2 + i * 1.1;
      if (i % 2 === 0) { mesh(cylGeo, D.steel, pb, x, -0.2, 0.12, 0.8, 0.06, 0.8).rotation.x = Math.PI / 2; cube(pb, x, 0.55, 0.12, 0.08, 0.6, 0.04, D.steel, false); }
      else { cube(pb, x, 0.1, 0.1, 0.12, 1.4, 0.04, D.darkWood, false); cube(pb, x, -0.7, 0.1, 0.4, 0.3, 0.04, D.steel, false); }
    }
  }
  // Oven tower and sink.
  const oven = new THREE.Group(); oven.position.set(18.6, 0.3, -30.3); oven.rotation.y = -Math.PI / 2; g.add(oven);
  cube(oven, 0, 2.3, 0, 3.2, 4.6, 2.0, D.steel);
  for (const y of [1.3, 3.3]) { cube(oven, 0, y, 1.01, 2.6, 1.6, 0.05, D.iron, false); cube(oven, 0, y + 0.1, 1.04, 1.6, 0.8, 0.02, mat('#ffb36b', 0.3, { emissive: '#ff8a3a', emissiveIntensity: 0.35 }), false); cube(oven, 0, y + 0.9, 1.1, 2.0, 0.08, 0.08, D.steel, false); }
  candy.solid(18.6, -30.3, 2.1, 3.3);
  cube(g, 18.95, 1.56, -36.0, 1.2, 0.04, 2.0, D.iron, false);
  mesh(cylGeo, D.steel, g, 19.5, 2.0, -36.0, 0.1, 0.9, 0.1);
  cube(g, 19.25, 2.42, -36.0, 0.6, 0.08, 0.1, D.steel, false);
  // Bowls, rolling pins and trays on the counters and island.
  for (const [x, z] of [[-18.95, -44], [-18.95, -40.5]]) { const b = mesh(domeGeo, mat('#f6d6dd', 0.5), g, x, 1.95, z, 0.6, -0.42, 0.6); b.castShadow = true; }
  { const r = mesh(cylGeo, mat('#e2c08f'), g, -18.95, 1.65, -37, 0.18, 1.4, 0.18); r.rotation.z = Math.PI / 2; }
  bakingInProgress(g);
  // Flour sacks by the bakery door.
  for (const [dx, dz, ry] of [[0, 0, 0], [1.0, 0.1, 0.3], [0.5, 0.9, -0.2]]) { const s = mesh(cylGeo, D.paper, g, -16.8 + dx, 0.8, -30 + dz, 0.85, 1.0, 0.65); s.rotation.y = ry; ball(g, -16.8 + dx, 1.35, -30 + dz, 0.32, 0.18, 0.26, D.paper); }
  candy.solid(-16.3, -29.6, 2.2, 1.8);
  // Wall clock over the machines.
  mesh(cylGeo, D.white, g, 0, 6.5, -49.66, 1.4, 0.08, 1.4).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 32), C.trim, g, 0, 6.5, -49.6);
  cube(g, 0, 6.68, -49.58, 0.06, 0.4, 0.02, D.iron, false); const hand = cube(g, 0.12, 6.5, -49.58, 0.3, 0.05, 0.02, D.iron, false); hand.rotation.z = -0.4;

  // ---- Exterior ------------------------------------------------------------
  const F = candy.facade;
  // Window boxes overflowing with flowers under each display window.
  for (const sx of [-1, 1]) {
    cube(g, sx * 11.5, 1.12, 0.78, 9.4, 0.55, 0.7, C.trim);
    cube(g, sx * 11.5, 1.4, 0.78, 9.1, 0.06, 0.5, D.soil, false);
    for (let i = 0; i < 26; i++) flower(sx * 11.5 - 4.3 + i * 0.34, -46 + 0.65 + (i % 2) * 0.22, PALETTES.candy[i % 5], 0.8, 1.42);
  }
  cube(g, -20.62, 1.5, -5, 0.7, 0.5, 5.2, C.trim);
  for (let i = 0; i < 14; i++) flower(-20.7 + (i % 2) * 0.2, -46 - 7.3 + i * 0.33, PALETTES.pink[i % 3], 0.8, 1.78);
  // Hanging baskets beside the awnings.
  for (const sx of [-1, 1]) {
    const x = sx * 18.4;
    cube(F, x, 5.75, 0.55, 0.08, 0.08, 1.0, D.iron, false);
    mesh(cylGeo, D.iron, F, x, 5.35, 1.0, 0.03, 0.8, 0.03, false);
    mesh(domeGeo, D.darkWood, F, x, 4.95, 1.0, 0.65, -0.5, 0.65);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; flower(x + Math.cos(a) * 0.4, -46 + 1.0 + Math.sin(a) * 0.4, PALETTES.candy[i % 5], 0.55, 4.95); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ball(F, x + Math.cos(a) * 0.55, 4.6 - (i % 2) * 0.25, 1.0 + Math.sin(a) * 0.55, 0.18, 0.35, 0.18, D.leaf2); }
  }
  // OPEN sign, hours plaque and bunting strung between the turrets.
  // Neon OPEN sign in the window: lit while the shop is open, switched off at night.
  cube(F, 8.3, 4.75, 0.04, 2.1, 0.8, 0.04, mat('#2a2230', 0.4), false);
  SIGNS.open = label(F, 'OPEN', 8.3, 4.75, 0.08, 1.9, 0.62, null, '#ff6fa3', 900);
  SIGNS.openGlow = mesh(new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshBasicMaterial({ color: '#ff6fa3', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), F, 8.3, 4.75, 0.1, 1, 1, 1, false);
  // A little CLOSED plaque hangs on the door at night.
  SIGNS.closed = label(F, "SORRY, WE'RE CLOSED", 0, 3.4, 0.62, 2.2, 0.5, '#4a3a40', '#ffd1dc', 900); SIGNS.closed.visible = false;
  board(F, [{ text: 'SHOP HOURS', size: 0.6 }, { text: '6 AM – 8 PM', size: 0.55 }], -4.45, 2.6, 0.36, 1.25, 0.8, '#fff8ec', '#7a4a32', { frame: '#e2b65e' });
  bunting(F, { x: -19.6, y: 7.75, z: 1.0 }, { x: 19.6, y: 7.75, z: 1.0 }, 0.9, CANDY);
  // Side walls: candy-stripe skirting, frosting along the roofline, downspouts.
  for (const sx of [-1, 1]) {
    cube(g, sx * 20.29, 0.55, -25, 0.06, 1.1, 50.5, C.trim, false);
    for (let z = -2; z > -50; z -= 2.6) cube(g, sx * 20.31, 0.55, z, 0.04, 1.1, 0.9, M.white, false);
    cube(g, sx * 20.3, 7.65, -25, 0.08, 0.3, 50.5, C.trim, false);
    for (const z of [-27.9, -49.9]) mesh(cylGeo, mat('#e7a1b2'), g, sx * 20.45, 4, z, 0.3, 8, 0.3);
  }
  for (let z = -2; z > -50; z -= 1.5) for (const sx of [-1, 1]) inst(candy.roof, lowSphere, C.frosting, sx * 20.6, 8.35, z, 0.55, 0.42, 0.55);
  // Sprinkles on the dome and a lollipop weathervane on top.
  for (let i = 0; i < 160; i++) {
    const a = rand() * Math.PI * 2, el = 0.15 + rand() * 1.25;
    const x = Math.sin(a) * Math.cos(el) * 15.05, y = 8.35 + Math.sin(el) * 7.05, z = -14 + Math.cos(a) * Math.cos(el) * 12.55;
    inst(candy.roof, cylGeo, D.white, x, y, z, 0.16, 0.6, 0.16, rand() * 3, pick(CANDY), { rx: rand() * 3, rz: rand() * 3 });
  }
  const vane = new THREE.Group(); vane.position.set(0, 15.3, -14); candy.roof.add(vane);
  mesh(cylGeo, D.iron, vane, 0, 1.0, 0, 0.12, 2.0, 0.12);
  mesh(cylGeo, mat('#f37c9c', 0.5), vane, 0, 2.5, 0, 1.4, 0.18, 1.4).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), M.white, vane, 0, 2.5, 0.1);
  cube(vane, 0, 1.6, 0, 2.2, 0.06, 0.06, D.iron); mesh(coneGeo, D.iron, vane, 1.15, 1.6, 0, 0.18, 0.4, 0.18).rotation.z = -Math.PI / 2;

  // Back of the building: staff door, delivery crates, bins and an AC unit.
  // Group faces outward (+z local = north); world x = -local x, world z = -96.25 - local z.
  const back = new THREE.Group(); back.position.set(0, 0, -50.25); back.rotation.y = Math.PI; g.add(back);
  cube(back, 8, 2.4, 0.08, 2.8, 4.8, 0.12, C.trim);
  cube(back, 8, 2.3, 0.14, 2.2, 4.4, 0.08, D.wood);
  ball(back, 7.25, 2.2, 0.22, 0.09, 0.09, 0.09, D.gold);
  awning(back, 8, 5.2, 0.1, 3.4, 1.0, M.pink, M.white, 4);
  label(back, 'DELIVERIES', 8, 5.8, 0.16, 2.4, 0.42, '#fff8ec', '#c2456b');
  cube(back, 8, 0.15, 1.0, 3.4, 0.3, 1.6, M.stone);
  for (const [x, z, s, r] of [[12, 1.4, 1.2, 0.1], [13.3, 1.3, 1.0, -0.2], [12.6, 1.3, 0.9, 0.4]]) {
    const y = x === 12.6 ? 1.6 : s / 2;
    const cr = cube(back, x, y, z, s, s, s, D.wood); cr.rotation.y = r;
    cube(back, x, y + s / 2 + 0.02, z, s * 0.9, 0.04, s * 0.9, D.darkWood, false).rotation.y = r;
  }
  block(-12.7, -97.6, 3.0, 1.8);
  cube(back, -10, 1.0, 1.4, 3.2, 2.0, 1.8, mat('#4f7f62'));
  cube(back, -10, 2.05, 1.4, 3.3, 0.12, 1.9, mat('#3d664f'));
  block(10, -97.65, 3.3, 1.9);
  cube(back, -15, 0.8, 0.9, 1.8, 1.6, 1.2, D.steel);
  mesh(cylGeo, D.iron, back, -15, 0.9, 1.52, 1.3, 0.04, 1.3).rotation.x = Math.PI / 2;
  block(15, -97.15, 1.9, 1.3);
  dressCandyShop(candy);
}

// ---------------------------------------------------------------------------
// Sugar & Spice
// ---------------------------------------------------------------------------
function sugarAndSpice(spice, S, prices) {
  const g = spice.g;
  const paper = (len, h) => stripeMaterial('#fbf4e6', '#e5f0e6', '#b9d4c3', len, h);
  const lz = (x, z, len, y0 = 1.7, y1 = 7.5) => { cube(g, x, (y0 + y1) / 2, z, 0.04, y1 - y0, len, paper(len, y1 - y0), false); cube(g, x, 5.9, z, 0.08, 0.12, len, D.gold, false); };
  lz(-9.7, -8, 15.5); lz(9.7, -11, 9.5); lz(9.7, -1.55, 2.5);
  cube(g, 0, 4.6, -15.7, 19.5, 5.8, 0.04, paper(19.5, 5.8), false);
  board(g, [{ text: 'FINE BAKING SUPPLIES', size: 0.7 }], 0, 6.5, -15.66, 8, 0.95, '#31685f', '#fff1d2', { frame: '#dda951' });
  for (const z of [-4, -12]) sconce(g, -9.68, 5.2, z, Math.PI / 2);
  sconce(g, 9.68, 5.2, -1.3, -Math.PI / 2);
  // Side shelves: spice tins on the left wall, flour and vanilla on the right, boxes on the island.
  fillShelf(spice, -9.15, -8.5, 8, Math.PI / 2, [...BOARDS, 4.1], (x, y, z, i) => i % 3 === 2 ? jar(g, x, y, z, pick(['#c9773a', '#8a3b2c', '#d9b24a', '#6b8f3a']), 0.75) : tin(g, x, y, z, pick(['#c95367', '#4d8d82', '#dda951', '#7a4a32', '#87b7cf'])));
  // The right-hand wall shelf sells food coloring and the island sells gelatin (stocked in main.js).
  // Bulk bins under the left window.
  [['COCOA BEANS', '#6b3f2a'], ['ALMONDS', '#c99a6a'], ['GUMDROPS', '#f37c9c']].forEach(([name, color], i) => {
    const x = -8.3 + i * 1.75;
    candyBarrel(g, x, 0.3, -1.5, color, 0.95);
    label(g, name, x, 1.0, -2.06, 1.2, 0.3, '#fff2d8', '#31685f').rotation.y = Math.PI;
  });
  spice.solid(-6.55, -1.5, 5.3, 1.3);
  pottedPlant(g, 9.0, 0.3, -1.2); spice.solid(9, -1.2, 1, 1);
  // Checkout: register, scale, paper bags and a bell.
  cube(g, 7.6, 1.85, -3.8, 1.0, 0.5, 0.8, D.brass); cube(g, 7.6, 2.2, -3.95, 0.8, 0.3, 0.4, D.brass);
  mesh(cylGeo, D.brass, g, 4.6, 1.7, -3.6, 0.18, 0.22, 0.18); mesh(domeGeo, D.brass, g, 4.6, 1.86, -3.6, 0.5, -0.18, 0.5);
  for (let i = 0; i < 4; i++) cube(g, 5.7, 1.6 + i * 0.03, -3.95, 0.7, 0.03, 0.5, D.paper, false);
  ball(g, 6.4, 1.66, -3.15, 0.14, 0.09, 0.14, D.brass);
  // Price chalkboard above the right-hand shelf.
  board(g, [{ text: "TODAY'S PRICES", size: 0.62, color: '#ffe7a8' }, { text: `Chocolate · $${prices.chocolate}   Sugar · $${prices.sugar}`, size: 0.5 }, { text: `Gelatin · $${prices.gelatin}`, size: 0.5 }, { text: `Food coloring · $${prices.coloring} each`, size: 0.5 }, { text: 'Fresh stock all day', size: 0.42, color: '#cfe8d8' }],
    9.62, 5.6, -11, 4.4, 2.3, '#2f3b36', '#fff8ec').rotation.y = -Math.PI / 2;
  cube(g, 9.68, 5.6, -11, 0.08, 2.55, 4.65, D.darkWood, false);

  // ---- Exterior ------------------------------------------------------------
  // Brick on the side and back walls (outside faces), skipping the side window.
  const brick = (len, h) => brickMaterial('#b8664f', '#e8d9c4', len, h);
  cube(g, -10.29, 3.75, -8.1, 0.06, 7.5, 16.5, brick(16.5, 7.5), false);
  cube(g, 10.29, 3.75, -11.2, 0.06, 7.5, 10.1, brick(10.1, 7.5), false);
  cube(g, 10.29, 3.75, -1.2, 0.06, 7.5, 2.9, brick(2.9, 7.5), false);
  cube(g, 10.29, 0.9, -4.5, 0.06, 1.8, 3.3, brick(3.3, 1.8), false); cube(g, 10.29, 6.25, -4.5, 0.06, 2.5, 3.3, brick(3.3, 2.5), false);
  cube(g, 0, 3.75, -16.29, 20.6, 7.5, 0.06, brick(20.6, 7.5), false);
  // A faded painted "ghost sign" on the north wall, facing the candy shop square.
  board(g, [{ text: 'SUGAR & SPICE', size: 0.8, color: 'rgba(255,244,222,.82)' }, { text: 'FINE BAKING SUPPLIES · SINCE 1926', size: 0.42, color: 'rgba(255,233,190,.75)' }],
    -10.34, 4.6, -8, 12.5, 3.4, null, '#fff', { font: 'Georgia, serif' }).rotation.y = -Math.PI / 2;
  // Projecting blade sign on a wrought-iron bracket.
  cube(g, 9.75, 6.9, 0.95, 0.1, 0.1, 1.7, D.iron, false);
  cube(g, 9.75, 6.55, 1.75, 0.06, 0.7, 0.06, D.iron, false);
  const blade = board(g, [{ text: 'SPICE', size: 0.8 }, { text: '& SUGAR', size: 0.45 }], 9.75, 5.95, 1.3, 1.6, 1.25, '#31685f', '#fff1d2', { frame: '#dda951' });
  blade.rotation.y = Math.PI / 2;
  // Gutter, downspouts and a chimney.
  const gut = mesh(cylGeo, S.deepMint, g, 0, 7.4, 1.1, 0.22, 21.6, 0.22); gut.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) mesh(cylGeo, S.deepMint, g, sx * 10.6, 3.7, 1.0, 0.2, 7.4, 0.2);
  cube(spice.roof, -6, 10.4, -11.5, 1.6, 3.4, 1.6, brick(1.6, 3.4)); cube(spice.roof, -6, 12.15, -11.5, 1.9, 0.2, 1.9, M.stone);
  // Chalkboard easel on the front walk.
  const easel = new THREE.Group(); easel.position.set(-4.2, SW, 1.9); g.add(easel);
  aFrame(easel, [{ text: 'BAKING DAY!', size: 0.6, color: '#ffe7a8' }, { text: `Chocolate $${prices.chocolate}`, size: 0.5 }, { text: `Sugar $${prices.sugar}`, size: 0.5 }], false);
  spice.solid(-4.2, 1.9, 1.4, 1.0);
}

// ---------------------------------------------------------------------------
// Storefronts on the west side of the lane: two storeys, cornices, shop props.
// ---------------------------------------------------------------------------
function storefront({ x, z, rot, w, d, h, wall, brick = false, accent, roof, sign, awningColor, upper = true, props, walkIn = false }) {
  const s = new Site(x, z, rot);
  const body = brick ? brickMaterial(wall, '#eadccb', w, h) : sidingMaterial(wall, w, h);
  // Walk-in shops get real walls, a floor and a working door; their front details go on the
  // facade (which hides while you're inside). Others are a solid block.
  const F = walkIn ? s.facade : s.g;
  if (walkIn) {
    const ww0 = (w - 4.4) / 2 - 0.6, wc = 1.95 + 0.3 + ww0 / 2 + 0.05; // display windows you can see into
    s.wall('x', 0, -w / 2, w / 2, h, 0.3, body, [{ c: 0, w: 2.8, y0: 0, y1: 4.5 }, { c: -wc, w: ww0 - 0.3, y0: 1.75, y1: 4.5 }, { c: wc, w: ww0 - 0.3, y0: 1.75, y1: 4.5 }], s.facade);
    for (const sx of [-1, 1]) s.wall('z', sx * w / 2, -d, 0, h, 0.3, body);
    s.wall('x', -d, -w / 2 - 0.15, w / 2 + 0.15, h, 0.3, body);
    s.floor(0, -d / 2, w - 0.3, d - 0.3, 0.3, plankMaterial('#8a7a68', w, d));
    s.room(sign, 0, -d / 2, w - 0.6, d - 0.6);
    s.door(0, 0.05, 2.6, 4.4, M.white, accent);
  } else {
    s.box(0, h / 2, -d / 2, w, h, d, body);
    s.solid(0, -d / 2, w + 0.4, d + 0.4);
  }
  s.paint = [body, accent, awningColor]; // main.js brightens these when the front is fixed up
  s.floor(0, 1.5, w + 0.4, 3, SW, paver(w + 0.4, 3));
  const trim = M.white;
  // Ground floor: pilasters, recessed door, bulkheads, display windows, transoms.
  for (const px of [-w / 2 + 0.25, -1.95, 1.95, w / 2 - 0.25]) cube(F, px, 2.9, 0.12, 0.5, 5.8, 0.24, accent);
  if (!walkIn) {
    cube(s.g, 0, 2.45, -0.05, 3.4, 4.9, 0.12, M.darkWood);
    cube(s.g, 0, 2.4, 0.02, 2.6, 4.4, 0.1, accent);
    cube(s.g, 0, 3.15, 0.08, 1.8, 2.0, 0.04, M.glass, false);
    ball(s.g, 0.95, 2.3, 0.12, 0.1, 0.1, 0.1, M.gold);
  }
  cube(s.g, 0, 0.12, 0.5, 3.4, 0.24, 1.0, M.stone); // door step
  const ww = (w - 4.4) / 2 - 0.6;
  for (const sx of [-1, 1]) {
    const wx = sx * (1.95 + 0.3 + ww / 2 + 0.05);
    cube(F, wx, 0.8, 0.1, ww, 1.6, 0.2, accent);
    cube(F, wx, 0.8, 0.21, ww - 0.4, 1.1, 0.04, trim, false);
    if (walkIn) { for (const [fy, fh] of [[1.65, 0.2], [4.55, 0.2]]) cube(F, wx, fy, 0.06, ww, fh, 0.14, trim); for (const sx2 of [-1, 1]) cube(F, wx + sx2 * (ww / 2 - 0.1), 3.1, 0.06, 0.2, 3.0, 0.14, trim); }
    else cube(F, wx, 3.1, 0.06, ww, 3.0, 0.14, trim);
    cube(F, wx, 3.1, 0.14, ww - 0.3, 2.7, 0.04, M.glass, false);
    cube(F, wx, 3.1, 0.16, 0.08, 2.7, 0.04, trim, false);
    cube(F, wx, 4.95, 0.1, ww, 0.5, 0.1, M.glass, false);
    awning(F, wx, 5.15, 0.2, ww + 0.4, 1.3, awningColor, M.white, Math.max(6, Math.round(ww * 1.4)));
  }
  // Sign band and lamps either side of the door.
  cube(F, 0, 6.05, 0.14, w - 1.2, 1.15, 0.12, accent);
  cube(F, 0, 6.05, 0.2, Math.min(w - 2, 9), 0.95, 0.06, M.white);
  label(F, sign, 0, 6.05, 0.24, Math.min(w - 2.4, 8.4), 0.85, null, '#6a463e', 900, 'Georgia, serif');
  for (const sx of [-1, 1]) lantern(F, sx * 2.5, 3.9, 0.45);
  if (upper) {
    for (const ux of [-w / 3, 0, w / 3]) {
      cube(F, ux, 8.2, 0.06, 1.7, 2.3, 0.12, trim);
      cube(F, ux, 8.2, 0.12, 1.4, 2.0, 0.04, M.glass, false);
      cube(F, ux, 8.2, 0.15, 1.4, 0.07, 0.04, trim, false);
      for (const sx of [-1, 1]) cube(F, ux + sx * 1.15, 8.2, 0.1, 0.55, 2.3, 0.08, accent);
      cube(F, ux, 6.95, 0.35, 1.9, 0.12, 0.5, trim);
      cube(F, ux, 7.2, 0.35, 1.7, 0.4, 0.4, M.darkWood);
    }
    // Bracketed cornice.
    cube(F, 0, h - 0.2, 0.3, w + 0.4, 0.4, 0.6, trim);
    for (let bx = -w / 2 + 0.6; bx <= w / 2 - 0.5; bx += 1.2) cube(F, bx, h - 0.65, 0.22, 0.25, 0.5, 0.3, trim);
  }
  gableRoof(walkIn ? s.roof : s.g, -d / 2, w, d, h, 3.0, roof, brick ? M.stone : body);
  props?.(s);
  return s;
}
// The bakery island, mid-bake: a tipped flour sack, a floured board with rolled-out dough and
// cookies being cut, a bowl of batter with the whisk still in it, cracked eggs, a tray of raw
// cookie-dough balls waiting for the oven and a cooling rack of finished chocolate-chip cookies.
function bakingInProgress(g) {
  const T = 1.555; // island worktop height
  const dough = mat('#f1d7a4', 0.9), flour = mat('#fbf8f1', 1), baked = mat('#c98a4b', 0.8), chip = mat('#4a2a1c', 0.6);
  const wood = mat('#d8b07a', 0.75), board = mat('#c99a62', 0.8), ceramic = mat('#fff4ea', 0.35), batter = mat('#e3bf86', 0.55), pan = mat('#8f969c', 0.35, { metalness: 0.5 });
  // Flour sack, open at the top, with flour spilled across the worktop.
  mesh(cylGeo, D.paper, g, -3.8, T + 0.45, -36.65, 0.8, 0.9, 0.6);
  mesh(cylGeo, mat('#7aa6c9', 0.8), g, -3.8, T + 0.5, -36.65, 0.82, 0.24, 0.62, false);
  ball(g, -3.8, T + 0.9, -36.65, 0.36, 0.12, 0.27, flour);
  for (const [x, z, sx, sz] of [[-3.55, -36.05, 0.4, 0.22], [-3.2, -35.6, 0.25, 0.18], [-2.9, -36.55, 0.22, 0.15]]) ball(g, x, T + 0.005, z, sx, 0.012, sz, flour).castShadow = false;
  // Pastry board: flour dusting, rolled-out dough with two cookies already cut out, a cutter and the rolling pin.
  cube(g, -2.0, T + 0.04, -36.0, 2.0, 0.08, 1.4, board);
  for (const [x, z, sx, sz] of [[-2.6, -36.4, 0.35, 0.22], [-1.3, -35.55, 0.3, 0.2], [-1.25, -36.45, 0.22, 0.16]]) ball(g, x, T + 0.085, z, sx, 0.01, sz, flour).castShadow = false;
  mesh(cylGeo, dough, g, -2.0, T + 0.11, -35.92, 1.3, 0.05, 0.95, false);
  for (const [x, z] of [[-2.35, -35.75], [-1.95, -35.62]]) mesh(cylGeo, board, g, x, T + 0.138, z, 0.3, 0.006, 0.3, false);
  mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 20), D.steel, g, -1.7, T + 0.16, -36.0).rotation.x = Math.PI / 2;
  for (const [x, l, r] of [[-2.2, 1.15, 0.2], [-2.95, 0.32, 0.08], [-1.45, 0.32, 0.08]]) mesh(cylGeo, wood, g, x, T + 0.19, -36.5, r, l, r).rotation.z = Math.PI / 2;
  // Sugar jar and a bowl of chocolate chips.
  mesh(cylGeo, flour, g, -0.65, T + 0.24, -37.0, 0.42, 0.46, 0.42);
  mesh(cylGeo, D.glass, g, -0.65, T + 0.33, -37.0, 0.5, 0.66, 0.5, false);
  mesh(cylGeo, mat('#e86a92', 0.5), g, -0.65, T + 0.7, -37.0, 0.54, 0.08, 0.54);
  mesh(domeGeo, ceramic, g, -0.75, T + 0.22, -35.55, 0.32, -0.22, 0.32);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.07; inst(g, lowSphere, chip, -0.75 + Math.cos(a) * r, T + 0.2 + (i % 2) * 0.03, -35.55 + Math.sin(a) * r, 0.05, 0.04, 0.05); }
  // Mixing bowl of batter with the whisk standing in it.
  mesh(domeGeo, ceramic, g, 0.35, T + 0.55, -36.35, 0.75, -0.55, 0.75);
  mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 32), mat('#f39bb9', 0.5), g, 0.35, T + 0.55, -36.35).rotation.x = Math.PI / 2;
  mesh(cylGeo, batter, g, 0.35, T + 0.42, -36.35, 1.4, 0.02, 1.4, false);
  for (let i = 0; i < 5; i++) inst(g, lowSphere, chip, 0.1 + (i % 3) * 0.22, T + 0.435, -36.5 + Math.floor(i / 3) * 0.3, 0.05, 0.03, 0.05);
  const whisk = new THREE.Group(); whisk.position.set(0.5, T + 0.32, -36.3); whisk.rotation.set(0.25, 0, -0.55); g.add(whisk);
  mesh(cylGeo, mat('#e86a92', 0.5), whisk, 0, 0.82, 0, 0.08, 0.5, 0.08);
  for (let i = 0; i < 3; i++) { const loop = mesh(new THREE.TorusGeometry(0.5, 0.025, 4, 18), D.steel, whisk, 0, 0.3, 0, 0.36, 0.9, 0.36, false); loop.rotation.y = i * Math.PI / 3; }
  // Measuring cup, an egg carton with two eggs left, and cracked shells.
  mesh(cylGeo, D.steel, g, 0.4, T + 0.1, -35.3, 0.3, 0.2, 0.3); cube(g, 0.62, T + 0.16, -35.3, 0.2, 0.04, 0.06, D.steel, false);
  cube(g, 1.2, T + 0.1, -37.05, 0.75, 0.2, 0.42, mat('#d9c7a8', 0.95));
  for (const x of [0.98, 1.2]) ball(g, x, T + 0.27, -37.05, 0.09, 0.12, 0.09, mat('#f6efe2', 0.6));
  for (const [x, z, flip] of [[1.15, -35.45, 1], [1.3, -35.75, -1]]) { const sh = mesh(domeGeo, mat('#f6efe2', 0.6), g, x, T + (flip > 0 ? 0.01 : 0.1), z, 0.11, 0.09 * flip, 0.11); sh.rotation.z = 0.4; }
  // Baking tray on parchment: rows of raw cookie-dough balls, a few spots still empty.
  cube(g, 2.4, T + 0.025, -36.2, 1.7, 0.05, 1.2, pan);
  cube(g, 2.4, T + 0.055, -36.2, 1.55, 0.01, 1.05, D.paper, false);
  for (let i = 0; i < 12; i++) {
    if (i === 7 || i === 10 || i === 11) continue;
    const x = 1.85 + (i % 4) * 0.37, z = -36.55 + Math.floor(i / 4) * 0.35;
    inst(g, lowSphere, dough, x, T + 0.12, z, 0.13, 0.09, 0.13);
    inst(g, lowSphere, chip, x + 0.05, T + 0.19, z + 0.04, 0.035, 0.03, 0.035);
  }
  // Cooling rack of baked chocolate-chip cookies (one already sampled — just crumbs left).
  for (const dx of [-0.45, 0.45]) for (const dz of [-0.6, 0.6]) cube(g, 3.9 + dx, T + 0.06, -36.2 + dz, 0.05, 0.12, 0.05, D.steel, false);
  for (let i = 0; i < 7; i++) cube(g, 3.9, T + 0.13, -36.75 + i * 0.18, 1.0, 0.015, 0.02, D.steel, false);
  for (const dx of [-0.45, 0.45]) cube(g, 3.9 + dx, T + 0.13, -36.2, 0.03, 0.02, 1.25, D.steel, false);
  for (let i = 0; i < 6; i++) {
    const x = 3.65 + (i % 2) * 0.48, z = -36.6 + Math.floor(i / 2) * 0.4;
    if (i === 3) { for (let k = 0; k < 4; k++) inst(g, lowSphere, baked, x + Math.cos(k * 1.9) * 0.08, T + 0.15, z + Math.sin(k * 1.9) * 0.08, 0.035, 0.02, 0.03); continue; }
    mesh(cylGeo, baked, g, x, T + 0.16, z, 0.36, 0.05, 0.36);
    for (let k = 0; k < 4; k++) inst(g, lowSphere, chip, x + Math.cos(k * 1.7 + i) * 0.09, T + 0.185, z + Math.sin(k * 1.7 + i) * 0.09, 0.035, 0.02, 0.035);
  }
}

// Real flowers in the upper window boxes (world coords; site is rotated).
function windowBoxFlowers(s, w, palette) {
  for (const ux of [-w / 3, 0, w / 3]) for (let i = 0; i < 6; i++) { const p = s.toWorld(ux - 0.7 + i * 0.28, 0.35); flower(p.x, p.z, palette[i % palette.length], 0.6, 7.4); }
}

// ---------------------------------------------------------------------------
// Houses, chapel, town hall, gazebo
// ---------------------------------------------------------------------------
// Lit window panes for houses: dark glass by day, warm light at night (see setNight).
export const WINDOW_GLOW = new THREE.MeshStandardMaterial({ color: '#3a4660', roughness: 0.2, metalness: 0.2, emissive: '#ffc76e', emissiveIntensity: 0 });
export const HOUSE = {
  bedFrame: mat('#8a5a3c'), mattress: mat('#fffaf0', 0.9), sheet: mat('#f4f1ec', 0.9), fridge: mat('#f4f7f6', 0.35), handle: mat('#b9c2c0', 0.3, { metalness: 0.5 }),
  counterTop: mat('#efe7da', 0.4), cabinet: mat('#d9c3a5'), stove: mat('#2f3336', 0.4), screen: mat('#1d2230', 0.2, { metalness: 0.3 }),
  tvGlow: new THREE.MeshStandardMaterial({ color: '#1d2230', emissive: '#6fb6ff', emissiveIntensity: 0.25, roughness: 0.2 }),
};
// A walk-in cottage: porch, front door, living room, kitchen corner and a bed.
// Local frame: front wall at z = 0, interior x in [-w/2, w/2], z in [-d, 0], floor 0.55 high.
// `mirror` flips the layout left-to-right; `extra` adds one piece of furniture of its own.
function cottage({ x, z, rot, w = 10, d = 10, h = 5.2, color, roof, accent, name, mirror = false, extra = 'books', mat: matStyle = 'coir' }) {
  const s = new Site(x, z, rot);
  const FL = 0.55, hw = w / 2 - 0.25, back = -d + 0.25, X = v => (mirror ? -v : v);
  const siding = sidingMaterial(color, w, h);
  // Walls with door and windows; the front wall and porch roof lift away when you're inside.
  s.wall('x', 0, -w / 2, w / 2, h, 0.3, siding, [{ c: 0, w: 2.8, y0: 0, y1: 4.4 }, { c: -w * 0.33, w: 1.6, y0: 2.0, y1: 3.9 }, { c: w * 0.33, w: 1.6, y0: 2.0, y1: 3.9 }], s.facade);
  s.door(0, 0.05, 2.6, 4.4, M.white, accent);
  for (const sx of [-1, 1]) s.wall('z', sx * w / 2, -d, 0, h, 0.3, siding, [{ c: -d / 2, w: 1.8, y0: 2.0, y1: 3.9 }]);
  s.wall('x', -d, -w / 2 - 0.15, w / 2 + 0.15, h, 0.3, siding);
  gableRoof(s.roof, -d / 2, w, d, h, 3.0, roof, sidingMaterial(color, d, 3));
  cube(s.roof, w / 4, h + 2.2, -d / 2 - 1, 1.1, 2.4, 1.1, brickMaterial('#a65e4a', '#e2d3c0', 1.1, 2.4));
  // Warm window panes on the outside faces, so you can still see out from inside.
  for (const sx of [-1, 1]) {
    s.box(sx * w * 0.33, 2.95, 0.17, 1.4, 1.75, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
    s.box(sx * (w / 2 + 0.17), 2.95, -d / 2, 0.02, 1.75, 1.6, WINDOW_GLOW, { cast: false });
    for (const k of [-1, 1]) cube(s.facade, sx * w * 0.33 + k * 1.1, 2.95, 0.2, 0.5, 1.9, 0.06, accent);
  }
  // Porch with posts, railing and steps.
  s.floor(0, 1.15, w * 0.6, 2.3, FL, plankMaterial('#d8c3a2', w * 0.6, 2.3));
  for (const px of [-w * 0.3 + 0.15, w * 0.3 - 0.15]) { cube(s.g, px, 2.85, 2.15, 0.22, 4.6, 0.22, M.white); s.solid(px, 2.15, 0.3, 0.3); }
  cube(s.facade, 0, 5.05, 1.2, w * 0.6 + 0.4, 0.2, 2.6, roof);
  for (const sx of [-1, 1]) {
    const cx = sx * (w * 0.15 + 0.8), len = w * 0.3 - 1.6;
    cube(s.g, cx, 1.4, 2.2, len, 0.1, 0.1, M.white);
    for (let i = 0; i < 5; i++) cube(s.g, sx * (1.75 + i * (len - 0.3) / 4), 1.0, 2.2, 0.08, 0.8, 0.08, M.white);
    s.solid(cx, 2.2, len, 0.3);
  }
  s.floor(0, 2.65, 2.2, 0.7, 0.28, M.stone);

  // ---- Inside ----
  s.floor(0, -d / 2, w - 0.3, d - 0.3, FL, plankMaterial('#c9a47c', w, d));
  s.room(name, 0, -d / 2, w - 0.6, d - 0.6);
  doormat(s, 0, -1.2, FL, 2.4, 1.1, matStyle);
  const paper = stripeMaterial('#fff8ef', pick(['#fde4ea', '#e4f1ea', '#e7ecfb', '#fff1cf']), '#f1d6c0', d, h - FL);
  for (const sx of [-1, 1]) cube(s.g, sx * (w / 2 - 0.17), FL + (h - FL) / 2, -d / 2, 0.02, h - FL, d - 0.35, paper, false);
  cube(s.g, 0, FL + (h - FL) / 2, -d + 0.17, w - 0.35, h - FL, 0.02, paper, false);
  // Bed against the back wall.
  const bx = X(-hw + 1.3), bz = back + 2.05;
  cube(s.g, bx, FL + 0.3, bz, 2.6, 0.45, 4.1, HOUSE.bedFrame);
  cube(s.g, bx, FL + 0.66, bz, 2.4, 0.3, 3.9, HOUSE.mattress);
  cube(s.g, bx, FL + 0.84, bz + 0.6, 2.48, 0.1, 2.7, accent);
  cube(s.g, bx, FL + 0.84, bz - 1.45, 2.42, 0.08, 0.9, HOUSE.sheet, false);
  ball(s.g, bx, FL + 0.98, bz - 1.5, 0.85, 0.2, 0.42, M.white);
  cube(s.g, bx, FL + 0.95, back + 0.1, 2.7, 1.7, 0.18, HOUSE.bedFrame);
  s.solid(bx, bz, 2.7, 4.2);
  // Nightstand with a lamp.
  const nx = bx + X(1.85);
  cube(s.g, nx, FL + 0.45, back + 0.45, 0.8, 0.9, 0.7, HOUSE.bedFrame);
  mesh(cylGeo, M.gold, s.g, nx, FL + 1.15, back + 0.45, 0.14, 0.5, 0.14);
  mesh(coneGeo, mat('#fff1c9', 0.5, { emissive: '#ffd98a', emissiveIntensity: 0.3 }), s.g, nx, FL + 1.55, back + 0.45, 0.32, 0.35, 0.32);
  s.solid(nx, back + 0.45, 0.9, 0.8);
  // Kitchen corner: fridge and counter with a stove top, sink and kettle.
  const fx = X(hw - 0.6);
  cube(s.g, fx, FL + 1.7, back + 0.55, 1.2, 3.4, 1.1, HOUSE.fridge);
  cube(s.g, fx, FL + 2.45, back + 1.11, 1.18, 0.03, 0.02, HOUSE.handle, false);
  for (const y of [1.6, 2.9]) cube(s.g, fx - X(0.42), FL + y, back + 1.14, 0.06, 0.6, 0.06, HOUSE.handle, false);
  s.solid(fx, back + 0.55, 1.3, 1.2);
  const cx = X(hw - 2.65);
  cube(s.g, cx, FL + 0.6, back + 0.5, 2.8, 1.2, 1.0, HOUSE.cabinet);
  cube(s.g, cx, FL + 1.25, back + 0.5, 2.9, 0.1, 1.08, HOUSE.counterTop);
  for (const dx of [-0.95, -0.45]) mesh(cylGeo, HOUSE.stove, s.g, cx + X(dx), FL + 1.31, back + 0.5, 0.36, 0.03, 0.36);
  cube(s.g, cx + X(0.75), FL + 1.29, back + 0.5, 0.9, 0.04, 0.6, HOUSE.handle, false);
  mesh(cylGeo, mat('#e86a92', 0.4), s.g, cx - X(0.7), FL + 1.48, back + 0.5, 0.28, 0.3, 0.28);
  for (let i = 0; i < 3; i++) cube(s.g, cx + X(-1.0 + i * 0.95), FL + 0.6, back + 1.01, 0.85, 1.0, 0.02, mat('#e8d6bd'), false);
  s.solid(cx, back + 0.5, 3.0, 1.1);
  // Little round table with two chairs.
  const tx = X(hw - 2.4), tz = back + 3.6;
  mesh(cylGeo, HOUSE.cabinet, s.g, tx, FL + 1.05, tz, 1.4, 0.08, 1.4);
  mesh(cylGeo, HOUSE.bedFrame, s.g, tx, FL + 0.5, tz, 0.16, 1.0, 0.16);
  mesh(cylGeo, HOUSE.bedFrame, s.g, tx, FL + 0.03, tz, 0.7, 0.06, 0.7);
  mesh(cylGeo, mat('#fff1c9'), s.g, tx, FL + 1.18, tz, 0.3, 0.16, 0.3);
  s.solid(tx, tz, 1.4, 1.4);
  for (const sx of [-1, 1]) {
    const chx = tx + sx * 1.15;
    cube(s.g, chx, FL + 0.7, tz, 0.7, 0.08, 0.7, accent);
    for (const lx of [-0.28, 0.28]) for (const lz of [-0.28, 0.28]) cube(s.g, chx + lx, FL + 0.35, tz + lz, 0.07, 0.7, 0.07, HOUSE.bedFrame);
    cube(s.g, chx + sx * 0.32, FL + 1.15, tz, 0.07, 0.9, 0.7, HOUSE.bedFrame);
    s.solid(chx, tz, 0.75, 0.75);
  }
  // Living room: a small couch facing a small TV, rug, picture and a plant.
  const ux = X(-hw + 0.55), uz = -2.6;
  cube(s.g, ux, FL + 0.35, uz, 1.1, 0.5, 2.5, accent);
  cube(s.g, ux - X(0.4), FL + 0.95, uz, 0.3, 0.8, 2.5, accent);
  for (const k of [-1, 1]) cube(s.g, ux + X(0.05), FL + 0.7, uz + k * 1.15, 1.0, 0.45, 0.25, accent);
  for (const k of [-0.55, 0.55]) cube(s.g, ux + X(0.08), FL + 0.66, uz + k, 0.95, 0.14, 1.0, mat('#fff3e4', 0.9), false);
  ball(s.g, ux - X(0.1), FL + 1.05, uz + 0.75, 0.25, 0.25, 0.1, M.white);
  s.solid(ux, uz, 1.2, 2.6);
  const tvx = X(-hw + 3.05);
  cube(s.g, tvx, FL + 0.4, uz, 0.6, 0.8, 1.8, HOUSE.bedFrame);
  cube(s.g, tvx, FL + 1.45, uz, 0.12, 1.0, 1.6, HOUSE.screen);
  const screen = cube(s.g, tvx - X(0.07), FL + 1.45, uz, 0.02, 0.86, 1.46, HOUSE.tvGlow, false);
  s.solid(tvx, uz, 0.7, 1.9);
  cube(s.g, (ux + tvx) / 2, FL + 0.01, uz, 2.0, 0.02, 2.6, mat(pick(['#f3c9d3', '#c9e3d6', '#ffe0a3', '#c9d8f7']), 0.95), false);
  cube(s.g, X(-w / 2 + 0.2), FL + 3.0, uz, 0.06, 1.0, 1.4, HOUSE.bedFrame, false);
  cube(s.g, X(-w / 2 + 0.24), FL + 3.0, uz, 0.02, 0.8, 1.2, mat(pick(['#9fd3e6', '#ffd166', '#c98bdb'])), false);
  mesh(cylGeo, D.terracotta, s.g, X(hw - 0.5), FL + 0.35, -0.85, 0.7, 0.7, 0.7);
  ball(s.g, X(hw - 0.5), FL + 1.1, -0.85, 0.5, 0.6, 0.5, D.leaf);
  s.solid(X(hw - 0.5), -0.85, 0.8, 0.8);
  // Something of its own in each house, in the middle of the side wall.
  const ex = X(hw - 0.45), ez = back + 6.9;
  if (extra === 'books') {
    cube(s.g, ex, FL + 1.6, ez, 0.6, 3.2, 2.2, HOUSE.bedFrame);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) inst(s.g, boxGeo, D.white, ex - X(0.3), FL + 0.5 + r * 0.75, ez - 0.95 + i * 0.22, 0.42, 0.5 + (i % 3) * 0.06, 0.18, 0, pick(['#c95367', '#4d8d82', '#dda951', '#6c7d9a', '#e87991']));
    s.solid(ex, ez, 0.7, 2.3);
  } else if (extra === 'armchair') {
    cube(s.g, ex - X(0.2), FL + 0.35, ez, 1.2, 0.5, 1.3, mat('#e0a458', 0.85)); cube(s.g, ex + X(0.25), FL + 0.95, ez, 0.25, 1.0, 1.3, mat('#e0a458', 0.85));
    mesh(cylGeo, M.gold, s.g, ex, FL + 1.3, ez + 1.1, 0.1, 2.6, 0.1); mesh(coneGeo, mat('#fff1c9', 0.5), s.g, ex, FL + 2.7, ez + 1.1, 0.45, 0.4, 0.45);
    s.solid(ex - X(0.1), ez + 0.3, 1.4, 2.0);
  } else if (extra === 'desk') {
    cube(s.g, ex - X(0.2), FL + 1.0, ez, 1.1, 0.1, 2.2, HOUSE.cabinet); for (const k of [-1, 1]) cube(s.g, ex - X(0.2), FL + 0.5, ez + k * 0.95, 1.0, 1.0, 0.12, HOUSE.bedFrame);
    cube(s.g, ex, FL + 1.4, ez - 0.4, 0.06, 0.6, 0.9, mat('#3a3a44', 0.4), false); mesh(cylGeo, M.gold, s.g, ex - X(0.3), FL + 1.3, ez + 0.7, 0.1, 0.5, 0.1);
    s.solid(ex - X(0.2), ez, 1.2, 2.3);
  } else {
    cube(s.g, ex - X(0.2), FL + 0.5, ez, 1.0, 1.0, 1.8, mat('#7cc4a4', 0.7)); cube(s.g, ex - X(0.2), FL + 1.05, ez, 1.1, 0.1, 1.9, mat('#ffd166', 0.6));
    ball(s.g, ex - X(0.2), FL + 1.35, ez - 0.4, 0.28, 0.28, 0.28, mat('#e0577f')); ball(s.g, ex - X(0.2), FL + 1.3, ez + 0.4, 0.22, 0.22, 0.22, mat('#5b9bd5'));
    s.solid(ex - X(0.2), ez, 1.2, 2.0);
  }
  const light = new THREE.PointLight('#ffd9a0', 0, 13, 1.6); light.position.set(0, h - 0.6, -d / 2); s.g.add(light);

  // ---- Yard ----
  const pathLen = 4.0;
  const p = s.rect(0, 3.0 + pathLen / 2, 1.8, pathLen);
  for (let i = 0; i < 4; i++) { const q = s.toWorld(0, 3.4 + i * 0.95); mesh(cylGeo, M.stone, world, q.x, 0.04, q.z, 1.2, 0.08, 1.0, false); }
  raised.push({ ...p, y: 0.04 });
  const fz = 3.0 + pathLen - 0.15;
  for (const [a, b] of [[-w / 2 - 1, -1.2], [1.2, w / 2 + 1]]) {
    const n = Math.floor((b - a) / 0.5);
    for (let i = 0; i <= n; i++) { const q = s.toWorld(a + (b - a) * i / n, fz); inst(world, boxGeo, M.white, q.x, 0.5, q.z, 0.14, 1.0, 0.14, rot); }
    const m = s.toWorld((a + b) / 2, fz); const r = s.rect((a + b) / 2, fz, b - a, 0.1);
    inst(world, boxGeo, M.white, m.x, 0.75, m.z, b - a, 0.08, 0.06, rot); inst(world, boxGeo, M.white, m.x, 0.35, m.z, b - a, 0.08, 0.06, rot);
    block(r.x, r.z, Math.max(r.w, 0.3), Math.max(r.d, 0.3));
  }
  for (const sx of [-1, 1]) {
    const q = s.toWorld(sx * (w * 0.42), 0.9);
    bushAt(q.x, q.z, 0.75);
    for (let i = 0; i < 8; i++) { const f = s.toWorld(sx * (w * 0.3 + 0.5 + (i % 4) * 0.4), 1.9 + Math.floor(i / 4) * 0.5); flower(f.x, f.z, PALETTES.candy[i % 5], 0.9); }
  }
  // Furniture sits indoors under the roof, so it needn't cast sun shadows (saves a lot of draw calls).
  for (const o of s.g.children) if (o.isMesh && o !== s.roof && o !== s.facade && o !== s.walls) o.castShadow = false;
  const door = s.toWorld(0, 0.8), gate = s.toWorld(0, fz + 0.9);
  // Where the hero lies: feet toward the foot of the bed, head on the pillow.
  const bed = { site: s, ...s.toWorld(bx, bz), feet: s.toWorld(bx, bz + 1.75), side: s.toWorld(bx + X(1.9), bz + 0.6), top: FL + 1.0, yaw: rot, name };
  // Watching TV: sit on the couch facing the screen (local +x, or -x when mirrored); camera over the shoulder.
  const faceYaw = mirror ? Math.atan2(-Math.cos(rot), Math.sin(rot)) : Math.atan2(Math.cos(rot), -Math.sin(rot));
  const tv = {
    screen, idleMaterial: HOUSE.tvGlow, faceYaw, seatY: FL + 0.73, name,
    seat: s.toWorld(ux + X(0.15), uz), stand: s.toWorld(ux + X(1.3), uz),
    screenPos: { ...s.toWorld(tvx - X(0.1), uz), y: FL + 1.4 }, camPos: { ...s.toWorld(ux - X(0.1), uz + 1.9), y: FL + 3.25 },
  };
  return { door, gate, site: s, bed, beds: [bed], light, lights: [light], name, tv, tvs: [tv], lock: lockDoor(s, 0) };
}
export function bushAt(x, z, s = 1) {
  ball(world, x - 0.45 * s, 0.6 * s, z, 0.8 * s, 0.65 * s, 0.7 * s, D.hedge2);
  ball(world, x + 0.4 * s, 0.58 * s, z + 0.15 * s, 0.75 * s, 0.6 * s, 0.7 * s, D.hedge);
}
// ---------------------------------------------------------------------------
// Sugarbell Chapel: walk in through the doors under the steeple. Pews either side of a red
// aisle, an altar with candles, a lectern with an open Bible where the priest stands, and a
// tall stained-glass window of Jesus behind the altar. A service starts at 7 every morning
// (main.js brings the townsfolk in).
// ---------------------------------------------------------------------------
// The big window: Jesus in a cream robe and red mantle with a golden halo, arms open, in
// leaded glass. Arched at the top; drawn once onto a canvas.
function stainedGlassJesus() {
  const W_ = 512, H = 832, c = document.createElement('canvas'); c.width = W_; c.height = H;
  const x = c.getContext('2d'), r = W_ / 2;
  const arch = () => { x.beginPath(); x.moveTo(0, H); x.lineTo(0, r); x.arc(r, r, r, Math.PI, 0); x.lineTo(W_, H); x.closePath(); };
  x.save(); arch(); x.clip();
  // Background: shards of blue, teal and gold radiating from the halo.
  const cols = ['#2f5fb3', '#3b7fd1', '#1f8f9a', '#4aa3c7', '#e8b84a', '#2a4c9a', '#5cb3a5', '#7b5bd1'];
  for (let i = 0; i < 36; i++) {
    const a0 = i / 36 * Math.PI * 2, a1 = (i + 1) / 36 * Math.PI * 2;
    x.fillStyle = cols[(i * 5) % cols.length];
    x.beginPath(); x.moveTo(r, 250); x.lineTo(r + Math.cos(a0) * 900, 250 + Math.sin(a0) * 900); x.lineTo(r + Math.cos(a1) * 900, 250 + Math.sin(a1) * 900); x.closePath(); x.fill();
  }
  for (let ring = 1; ring < 6; ring++) { x.strokeStyle = '#1a1a22'; x.lineWidth = 5; x.beginPath(); x.arc(r, 250, ring * 130, 0, Math.PI * 2); x.stroke(); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; x.beginPath(); x.moveTo(r, 250); x.lineTo(r + Math.cos(a) * 900, 250 + Math.sin(a) * 900); x.stroke(); }
  // Green hill at the feet, with little flowers.
  x.fillStyle = '#3f9a52'; x.beginPath(); x.ellipse(r, H + 40, 330, 150, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  for (let i = 0; i < 9; i++) { x.fillStyle = ['#ff6f9a', '#ffd166', '#ffffff'][i % 3]; x.beginPath(); x.arc(40 + i * 55, H - 60 + (i % 2) * 22, 11, 0, Math.PI * 2); x.fill(); x.stroke(); }
  const shape = (fill, pts) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.fill(); x.lineWidth = 7; x.stroke(); };
  // Halo.
  x.fillStyle = '#ffd94a'; x.beginPath(); x.arc(r, 250, 104, 0, Math.PI * 2); x.fill(); x.lineWidth = 7; x.stroke();
  x.fillStyle = '#ffeaa0'; x.beginPath(); x.arc(r, 250, 80, 0, Math.PI * 2); x.fill(); x.stroke();
  // Open arms in wide sleeves, with hands.
  shape('#f3ead6', [[r - 70, 360], [r - 205, 470], [r - 220, 520], [r - 160, 515], [r - 60, 430]]);
  shape('#f3ead6', [[r + 70, 360], [r + 205, 470], [r + 220, 520], [r + 160, 515], [r + 60, 430]]);
  for (const sx of [-1, 1]) { x.fillStyle = '#e9c19a'; x.beginPath(); x.ellipse(r + sx * 212, 532, 22, 18, sx * 0.4, 0, Math.PI * 2); x.fill(); x.lineWidth = 6; x.stroke(); }
  // Long robe, and a red mantle draped over one shoulder.
  shape('#f3ead6', [[r - 72, 340], [r + 72, 340], [r + 118, 760], [r - 118, 760]]);
  shape('#c0392b', [[r + 72, 340], [r + 20, 360], [r - 95, 600], [r - 110, 740], [r - 40, 760], [r + 30, 560], [r + 112, 420]]);
  x.strokeStyle = '#1a1a22'; x.lineWidth = 4; x.beginPath(); x.moveTo(r, 420); x.lineTo(r - 10, 740); x.stroke();
  // Head: hair, face and beard.
  x.strokeStyle = '#1a1a22';
  shape('#6b4228', [[r - 60, 230], [r - 64, 330], [r - 30, 300], [r + 30, 300], [r + 64, 330], [r + 60, 230], [r + 40, 190], [r, 180], [r - 40, 190]]);
  x.fillStyle = '#e9c19a'; x.beginPath(); x.ellipse(r, 255, 40, 52, 0, 0, Math.PI * 2); x.fill(); x.lineWidth = 6; x.stroke();
  shape('#6b4228', [[r - 38, 268], [r - 30, 312], [r, 330], [r + 30, 312], [r + 38, 268], [r + 20, 290], [r - 20, 290]]);
  x.fillStyle = '#3a2a22'; for (const sx of [-1, 1]) { x.beginPath(); x.arc(r + sx * 15, 250, 4.5, 0, Math.PI * 2); x.fill(); }
  x.restore();
  // Stone frame around the arch.
  x.strokeStyle = '#d9d2c4'; x.lineWidth = 22; arch(); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5, toneMapped: false });
}
// Small side windows: a diamond lattice of coloured glass.
function stainedDiamonds() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d'), cols = ['#e8455a', '#ffd166', '#5b9bd5', '#7cc4a4', '#9b6bd1'];
  let k = 0;
  for (let gy = -32; gy < 288; gy += 32) for (let gx = -32; gx < 160; gx += 32) {
    const cx = gx + ((gy / 32) % 2 ? 16 : 0);
    x.fillStyle = cols[k++ % cols.length]; x.beginPath(); x.moveTo(cx, gy - 16); x.lineTo(cx + 16, gy); x.lineTo(cx, gy + 16); x.lineTo(cx - 16, gy); x.closePath(); x.fill();
    x.strokeStyle = '#1a1a22'; x.lineWidth = 3; x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}
function chapel(x, z, rot) {
  const s = new Site(x, z, rot);
  const w = 12, d = 18, h = 7, hw = w / 2, g = s.g, FL = 0.3;
  const siding = sidingMaterial('#fbf8f2', w, h), wood = mat('#7a4e34', 0.55), red = mat('#a8323a', 0.85), white = mat('#fffaf0', 0.6), gold = mat('#e2b65e', 0.3, { metalness: 0.6 });
  s.floor(0, -d / 2, w, d, FL, plankMaterial('#b98a5e', w, d));
  s.room('Sugarbell Chapel', 0, -d / 2, w - 0.5, d - 0.5);
  s.wall('x', 0, -hw, hw, h, 0.4, siding, [{ c: 0, w: 2.9, y0: 0, y1: 4.3 }], s.facade);
  s.door(0, 0.05, 2.7, 4.1, white, mat('#7a3e3a'));
  const glassS = stainedDiamonds(), glassJ = stainedGlassJesus();
  for (const sx of [-1, 1]) {
    s.wall('z', sx * hw, -d, 0, h, 0.4, siding, [{ c: -4, w: 1.4, y0: 2.2, y1: 5.6 }, { c: -9, w: 1.4, y0: 2.2, y1: 5.6 }, { c: -14, w: 1.4, y0: 2.2, y1: 5.6 }]);
    for (const c of [-4, -9, -14]) for (const off of [-0.24, 0.24]) {
      const p = mesh(new THREE.PlaneGeometry(1.3, 3.3), glassS, g, sx * (hw + off), 3.9, c, 1, 1, 1, false); p.rotation.y = (off > 0 ? sx : -sx) * Math.PI / 2; // outside panes face out, inside panes face in
    }
  }
  s.wall('x', -d, -hw, hw, h, 0.4, siding);
  for (const [zz, ry] of [[-d + 0.23, 0], [-d - 0.23, Math.PI]]) { const p = mesh(new THREE.PlaneGeometry(3.6, 5.85), glassJ, g, 0, 3.95, zz, 1, 1, 1, false); p.rotation.y = ry; }
  // Inside walls: soft cream, with a wooden wainscot.
  const cream = mat('#f6efe0', 0.85);
  for (const sx of [-1, 1]) { cube(g, sx * (hw - 0.22), FL + 3.3, -d / 2, 0.03, 6.6, d - 0.5, cream, false); cube(g, sx * (hw - 0.24), FL + 0.6, -d / 2, 0.04, 1.2, d - 0.5, wood, false); }
  // Roof (ridge front-to-back), steeple and a round window on the front gable.
  const g2 = new THREE.Group(); g2.rotation.y = Math.PI / 2; g2.position.z = -d / 2; s.roof.add(g2);
  gableRoof(g2, 0, d, w, h, 4.6, mat('#7d8a9c'), sidingMaterial('#fbf8f2', w, 4));
  const tw = new THREE.Group(); tw.position.set(0, h, -1.8); s.roof.add(tw);
  cube(tw, 0, 3.2, 0, 3.0, 6.4, 3.0, sidingMaterial('#fbf8f2', 3, 6.4));
  cube(tw, 0, 6.5, 0, 3.4, 0.3, 3.4, M.white);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cube(tw, sx * 1.25, 7.6, sz * 1.25, 0.28, 2.0, 0.28, M.white);
  mesh(cylGeo, mat('#c9a04a', 0.4, { metalness: 0.4 }), tw, 0, 7.5, 0, 0.9, 1.0, 0.9);
  cube(tw, 0, 8.75, 0, 3.4, 0.3, 3.4, M.white);
  mesh(coneGeo, mat('#7d8a9c'), tw, 0, 12.0, 0, 2.1, 6.2, 2.1).rotation.y = Math.PI / 4;
  cube(tw, 0, 15.6, 0, 0.12, 1.3, 0.12, D.gold); cube(tw, 0, 15.8, 0, 0.7, 0.12, 0.12, D.gold);
  mesh(cylGeo, M.white, s.roof, 0, h + 1.8, 0.24, 1.9, 0.1, 1.9).rotation.x = Math.PI / 2;
  mesh(cylGeo, glassS, s.roof, 0, h + 1.8, 0.3, 1.6, 0.04, 1.6, false).rotation.x = Math.PI / 2;
  s.floor(0, 1.6, 4.4, 2.4, 0.38, M.stone);
  board(g, [{ text: 'SUGARBELL CHAPEL', size: 0.6 }, { text: 'Morning service · 7 AM', size: 0.42 }, { text: 'All are welcome', size: 0.38 }], 3.9, 1.5, 1.6, 2.4, 1.5, '#fffaf0', '#4d5a6a', { frame: '#7d8a9c' });

  // ---- Inside: aisle, pews, the altar and lectern ----
  cube(g, 0, FL + 0.012, -8, 1.8, 0.02, 15, red, false);
  const seats = [], pewZ = [-4.6, -6.6, -8.6, -10.6, -12.6];
  for (const pz of pewZ) for (const sx of [-1, 1]) {
    const px = sx * 3.05;
    s.box(px, FL + 0.82, pz, 3.6, 0.12, 0.8, wood, { solid: true });
    cube(g, px, FL + 1.38, pz - 0.42, 3.6, 1.0, 0.1, wood);
    for (const ex of [-1.8, 1.8]) { cube(g, px + ex, FL + 0.6, pz - 0.1, 0.12, 1.2, 1.0, wood); ball(g, px + ex, FL + 1.95, pz - 0.42, 0.1, 0.1, 0.1, wood); }
    for (const sxx of [1.05, -0.45]) seats.push({ ...s.toWorld(px - sx * sxx, pz + 0.05), yaw: s.rot + Math.PI });
  }
  // A raised altar platform with a white-clothed altar, candles, flowers and a hymn board.
  s.floor(0, -16.3, w - 0.6, 3.2, FL + 0.32, mat('#a8323a', 0.9));
  cube(g, 0, FL + 0.16, -14.62, w - 0.6, 0.32, 0.06, wood, false);
  s.box(0, FL + 0.32 + 0.6, -16.8, 3.2, 1.2, 1.2, wood, { solid: true });
  cube(g, 0, FL + 0.32 + 1.22, -16.8, 3.4, 0.05, 1.4, white);
  cube(g, 0, FL + 0.32 + 0.9, -16.18, 1.2, 0.8, 0.02, mat('#e2b65e', 0.4), false);
  const flames = [];
  for (const cx of [-1.2, 1.2]) {
    mesh(cylGeo, gold, g, cx, FL + 1.62, -16.8, 0.22, 0.12, 0.22);
    mesh(cylGeo, white, g, cx, FL + 2.0, -16.8, 0.14, 0.65, 0.14);
    flames.push(ball(g, cx, FL + 2.42, -16.8, 0.06, 0.12, 0.06, new THREE.MeshBasicMaterial({ color: '#ffcf5a' })));
  }
  for (const fx of [-4.6, 4.6]) {
    mesh(cylGeo, white, g, fx, FL + 0.9, -16.6, 0.5, 1.2, 0.5);
    for (let k = 0; k < 6; k++) ball(g, fx + Math.cos(k) * 0.22, FL + 1.65 + (k % 2) * 0.15, -16.6 + Math.sin(k) * 0.22, 0.16, 0.16, 0.16, mat(['#ffffff', '#f6a9bd', '#ffd166'][k % 3], 0.6));
    s.solid(fx, -16.6, 0.6, 0.6);
  }
  const hymn = new THREE.Group(); hymn.position.set(-4.9, FL + 3.0, -14.9); hymn.rotation.y = Math.PI / 2; g.add(hymn);
  board(hymn, [{ text: 'HYMNS', size: 0.5 }, { text: '7', size: 0.7 }, { text: '12', size: 0.7 }, { text: '3', size: 0.7 }], 0, 0, 0, 1.0, 2.0, '#4a3022', '#fff3c4');
  // The lectern with an open Bible, where the priest stands.
  const lec = new THREE.Group(); lec.position.set(2.7, FL + 0.32, -15.3); g.add(lec);
  cube(lec, 0, 0.6, 0, 0.6, 1.2, 0.5, wood);
  const top = cube(lec, 0, 1.3, 0.05, 1.1, 0.08, 0.8, wood); top.rotation.x = 0.35;
  const bible = new THREE.Group(); bible.position.set(0, 1.4, 0.06); bible.rotation.x = 0.35; lec.add(bible);
  cube(bible, 0, 0, 0, 0.84, 0.04, 0.58, mat('#5a1f1f', 0.6));
  for (const sx of [-1, 1]) { const page = cube(bible, sx * 0.2, 0.04, 0, 0.38, 0.03, 0.52, mat('#fbf4e2', 0.9), false); page.rotation.z = -sx * 0.08; }
  cube(bible, 0, 0.06, 0.1, 0.02, 0.01, 0.2, mat('#c0392b', 0.6), false);   // ribbon bookmark
  s.solid(2.7, -15.3, 0.9, 0.8);
  return {
    site: s, seats, door: s.toWorld(0, 1.8), inside: s.toWorld(0, -2.2), aisle: pewZ.map(pz => s.toWorld(0, pz + 0.9)),
    priest: { ...s.toWorld(2.7, -16.2), y: FL + 0.32, yaw: s.rot },
    update(t) { flames.forEach((f, i) => f.scale.set(0.06, 0.12 + Math.sin(t * 9 + i) * 0.02, 0.06)); },
  };
}
function gazebo(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  const r = 3.8;
  mesh(new THREE.CylinderGeometry(r + 0.3, r + 0.5, 0.6, 8), M.white, g, 0, 0.3, 0);
  mesh(new THREE.CylinderGeometry(r, r, 0.08, 8), plankMaterial('#d8c3a2', 8, 8), g, 0, 0.62, 0, 1, 1, 1, false);
  raised.push({ x, z, r: r + 0.2, y: 0.62 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8, px = Math.cos(a) * r, pz = Math.sin(a) * r;
    mesh(cylGeo, M.white, g, px, 2.8, pz, 0.24, 4.4, 0.24); block(x + px, z + pz, 0.4, 0.4);
    if (i !== 3) { // opening faces the fountain (west)
      const a2 = (i + 1) / 8 * Math.PI * 2 + Math.PI / 8, mx = (px + Math.cos(a2) * r) / 2, mz = (pz + Math.sin(a2) * r) / 2;
      const rail = cube(g, mx, 1.6, mz, 2.9, 0.12, 0.12, M.white); rail.rotation.y = -Math.atan2(Math.sin(a2) * r - pz, Math.cos(a2) * r - px);
      const rail2 = cube(g, mx, 1.0, mz, 2.9, 0.08, 0.08, M.white); rail2.rotation.y = rail.rotation.y;
      block(x + mx, z + mz, 1.2, 1.2);
    }
  }
  const roof = mesh(new THREE.ConeGeometry(r + 1.0, 2.6, 8), mat('#e98aa3'), g, 0, 6.3, 0); roof.rotation.y = Math.PI / 8;
  mesh(new THREE.CylinderGeometry(r + 1.0, r + 1.0, 0.25, 8), M.white, g, 0, 5.0, 0).rotation.y = Math.PI / 8;
  ball(g, 0, 7.75, 0, 0.35, 0.35, 0.35, D.gold);
  bunting(g, { x: -r - 0.8, y: 4.9, z: 0 }, { x: r + 0.8, y: 4.9, z: 0 }, 0.5, CANDY, 0.7, 0.4);
}
function picnicTable(x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  cube(g, 0, 1.25, 0, 3.0, 0.12, 1.3, M.wood);
  for (const s of [-1, 1]) { cube(g, 0, 0.75, s * 1.05, 3.0, 0.1, 0.45, M.wood); for (const e of [-1, 1]) { const l = cube(g, e * 1.2, 0.62, 0, 0.12, 1.3, 2.4, M.darkWood); l.rotation.x = 0; } }
  block(x, z, Math.abs(Math.sin(ry)) > 0.5 ? 2.6 : 3.2, Math.abs(Math.sin(ry)) > 0.5 ? 3.2 : 2.6);
}

// ---------------------------------------------------------------------------
// Trees: round (kit), pines and spring blossom, plus rocks and grass tufts.
// ---------------------------------------------------------------------------
function pine(x, z, s = 1, solid = true, parent = world) {
  inst(parent, cylGeo, D.bark, x, 1.0 * s, z, 0.45 * s, 2.0 * s, 0.45 * s, 0, null, { cast: true });
  for (const [y, r, h] of [[2.6, 2.3, 3.2], [4.3, 1.8, 2.8], [5.8, 1.25, 2.4]]) inst(parent, coneGeo, (y > 4 ? D.pine2 : D.pine), x, y * s, z, r * s, h * s, r * s, rand(), null, { cast: true });
  if (solid) block(x, z, 1.0 * s, 1.0 * s);
}
function blossom(x, z, s = 1) {
  inst(world, cylGeo, D.bark, x, 1.8 * s, z, 0.45 * s, 3.6 * s, 0.45 * s, 0, null, { cast: true });
  for (const [dx, dy, dz, r, m] of [[-0.8, 4.3, 0, 1.6, D.blossom], [0.8, 4.6, 0.3, 1.6, D.blossom2], [0, 5.5, -0.2, 1.4, D.blossom], [0.2, 4.4, -0.9, 1.2, D.blossom2]])
    inst(world, sphereGeo, m, x + dx * s, dy * s, z + dz * s, r * s, r * 0.9 * s, r * s, 0, null, { cast: true });
  block(x, z, 1.1 * s, 1.1 * s);
}
function rock(x, z, s = 1) {
  inst(world, midSphere, rand() < 0.5 ? D.rock : D.rock2, x, 0.25 * s, z, 0.9 * s, 0.55 * s, 0.75 * s, rand() * 3, null, { cast: true });
  if (s > 0.8) block(x, z, 1.4 * s, 1.2 * s);
}
function hedgeRow(x0, z0, x1, z1, h = 1.4, solid = true, parent = world) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.1);
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 0.85 + rand() * 0.3;
    inst(parent, midSphere, i % 2 ? D.hedge : D.hedge2, x0 + (x1 - x0) * t, h * 0.5 * s, z0 + (z1 - z0) * t, 0.9 * s, h * 0.6 * s, 0.9 * s, rand() * 3, null, { cast: true });
  }
  if (solid) block((x0 + x1) / 2, (z0 + z1) / 2, Math.max(1.4, Math.abs(x1 - x0)), Math.max(1.4, Math.abs(z1 - z0)));
}
// Is (x, z) open grass? Avoids roads, paths, buildings and props.
function pocketGarden() {
  // A path continues the square's paving into a ring of flowers with benches and shade trees.
  slab(29.5, -44, 7, 3.6, SW, paver(7, 3.6));
  flowerCircleAt(36.5, -44, 3.2);
  for (const [x, z] of [[34, -50.5], [39.5, -38], [40, -50]]) tree(x, z, 1.05, true);
  bench(31.5, -40.6, Math.PI, SW); bench(31.5, -47.4, 0, SW);
  lamp(28, -41.2); lamp(28, -46.8);
  board(world, [{ text: 'MAYOR\'S GARDEN', size: 0.6 }, { text: 'City Hall has moved to the end of Maple Street', size: 0.38 }], 27.4, 1.3, -42.3, 2.4, 0.9, '#f6e9cf', '#31685f', { frame: '#6e4c3a' }).rotation.y = -Math.PI / 2;
  mesh(cylGeo, D.darkWood, world, 27.45, 0.6, -42.3, 0.12, 1.2, 0.12);
}
function flowerCircleAt(x, z, r) {
  mesh(cylGeo, M.stone, world, x, 0.15, z, r * 2 + 0.4, 0.3, r * 2 + 0.4);
  mesh(cylGeo, D.soil, world, x, 0.31, z, r * 2, 0.04, r * 2, false);
  for (let ring = 0; ring < 3; ring++) { const rr = r * (0.3 + ring * 0.3), n = 6 + ring * 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ring; flower(x + Math.cos(a) * rr, z + Math.sin(a) * rr, PALETTES.candy[(i + ring) % 5], 1.05, 0.33); } }
  mesh(cylGeo, M.white, world, x, 1.1, z, 0.5, 1.6, 0.5); ball(world, x, 2.1, z, 0.55, 0.55, 0.55, mat('#f37c9c', 0.4));
  block(x, z, r * 2 + 0.4, r * 2 + 0.4);
}
function openGround(x, z, pad = 0.8) {
  if (Math.abs(x) < 8.5 + pad && z > -32 - pad && z < 75) return false;
  if (Math.abs(z - 12) < 7.5 + pad) return false;
  for (const r of raised) {
    if (r.r ? Math.hypot(x - r.x, z - r.z) < r.r + pad : Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad) return false;
  }
  for (const c of colliders) if (Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(z - c.z) < c.d / 2 + pad) return false;
  return true;
}

// ---------------------------------------------------------------------------
// The town edge: festival road closures, the creek, orchard fences, distant farms.
// ---------------------------------------------------------------------------
const EDGE = { x: 57.5, south: 69.5, north: -104.5 };
function sawhorse(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  for (const sx of [-1, 1]) for (const k of [-1, 1]) { const l = cube(g, sx * 1.6, 0.75, k * 0.3, 0.12, 1.6, 0.12, M.white); l.rotation.x = k * 0.35; }
  for (const y of [1.35, 0.85]) {
    cube(g, 0, y, 0, 3.6, 0.32, 0.1, M.white);
    for (let i = 0; i < 6; i++) { const st = cube(g, -1.5 + i * 0.6, y, 0.06, 0.28, 0.3, 0.02, D.cone, false); st.rotation.z = 0.6; }
  }
  mesh(sphereGeo, mat('#ffcf5a', 0.4, { emissive: '#ffb020', emissiveIntensity: 0.6 }), g, -1.6, 1.75, 0, 0.14, 0.14, 0.14);
}
function trafficCone(x, z) {
  mesh(coneGeo, D.cone, world, x, 0.45, z, 0.35, 0.9, 0.35);
  mesh(cylGeo, M.white, world, x, 0.5, z, 0.42, 0.12, 0.42);
  cube(world, x, 0.04, z, 0.8, 0.08, 0.8, D.cone);
}
// A barricade line across a road. along: 'x' (line runs along x) or 'z'.
function roadClosure(cx, cz, along, span, facing) {
  const n = Math.round(span / 4.3);
  for (let i = 0; i < n; i++) {
    const t = -span / 2 + (i + 0.5) * span / n;
    along === 'x' ? sawhorse(cx + t, cz, 0) : sawhorse(cx, cz + t, Math.PI / 2);
  }
  for (let i = 0; i < 5; i++) { const t = -span / 2 + 1 + i * (span - 2) / 4; along === 'x' ? trafficCone(cx + t, cz + facing * 1.6) : trafficCone(cx + facing * 1.6, cz + t); }
  const sign = new THREE.Group(); world.add(sign);
  sign.position.set(cx + (along === 'z' ? facing * 0.8 : 0), 0, cz + (along === 'x' ? facing * 0.8 : 0));
  sign.rotation.y = along === 'x' ? (facing > 0 ? 0 : Math.PI) : (facing > 0 ? Math.PI / 2 : -Math.PI / 2);
  for (const sx of [-1.6, 1.6]) mesh(cylGeo, M.white, sign, sx, 1.8, 0, 0.14, 3.6, 0.14);
  board(sign, [{ text: 'ROAD CLOSED', size: 0.75, color: '#ffffff' }], 0, 3.3, 0.06, 3.8, 0.9, '#d4544c', '#fff');
  board(sign, [{ text: 'SUGARBELL CANDY FESTIVAL', size: 0.55, color: '#c2456b' }, { text: 'Streets closed to traffic all week', size: 0.42 }, { text: 'Please enjoy the town on foot!', size: 0.42 }], 0, 2.15, 0.06, 3.8, 1.3, '#fff8ec', '#6a463e', { frame: '#f37c9c' });
  return sign;
}
function railFence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) { const t = i / n; inst(world, boxGeo, D.darkWood, x0 + (x1 - x0) * t, 0.75, z0 + (z1 - z0) * t, 0.22, 1.5, 0.22, ry, null, { cast: true }); }
  for (const y of [0.65, 1.2]) for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; inst(world, boxGeo, D.wood, x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, len / n + 0.1, 0.12, 0.08, ry + (i % 2 ? 0.02 : -0.02), null, { cast: true });
  }
}
function townEdge() {
  // The west road runs on past its barricade and out of town. (Sugarbell Lane now carries on
  // south into the new block: the robot workshop, the library and the Birdie Bar.)
  // Maple Street now runs on west into the CU and hospital block (westside.js lays that road).
  const WX = WEST.x0, WN = WEST.z0, WS = WEST.z1;
  roadClosure(WX + 1.5, 12, 'z', 24, 1);
  // Orchard split-rail fences and hedgerows close off the sides and south.
  railFence(-EDGE.x, EDGE.north, -EDGE.x, WN); railFence(-EDGE.x, WS, -EDGE.x, EDGE.south);
  railFence(WX, WN, -EDGE.x, WN); railFence(WX, WS, -EDGE.x, WS); railFence(WX, WN, WX, -0.5); railFence(WX, 24.5, WX, WS);
  railFence(EDGE.x, EDGE.north, EDGE.x, -2.5); railFence(EDGE.x, 26.5, EDGE.x, EDGE.south);
  // South: the old edge either side of the new block, then fences round the block itself.
  const SX = SOUTH.half, SZ = SOUTH.edge;
  railFence(-EDGE.x, EDGE.south, -SX, EDGE.south); railFence(SX, EDGE.south, EDGE.x, EDGE.south);
  railFence(-SX, EDGE.south, -SX, SZ); railFence(SX, EDGE.south, SX, SZ); railFence(-SX, SZ, SX, SZ);
  hedgeRow(-SX - 1.6, EDGE.south + 1.6, -SX - 1.6, SZ + 1.6, 2.2, false); hedgeRow(SX + 1.6, EDGE.south + 1.6, SX + 1.6, SZ + 1.6, 2.2, false);
  hedgeRow(-SX - 1.6, SZ + 1.6, SX + 1.6, SZ + 1.6, 2.2, false);
  hedgeRow(-EDGE.x - 1.6, EDGE.north, -EDGE.x - 1.6, WN - 1.6, 2.2, false); hedgeRow(-EDGE.x - 1.6, WS + 1.6, -EDGE.x - 1.6, EDGE.south + 1.6, 2.2, false);
  hedgeRow(WX - 1.6, WN - 1.6, -EDGE.x - 1.6, WN - 1.6, 2.2, false); hedgeRow(WX - 1.6, WS + 1.6, -EDGE.x - 1.6, WS + 1.6, 2.2, false);
  hedgeRow(WX - 1.6, WN - 1.6, WX - 1.6, -1, 2.2, false); hedgeRow(WX - 1.6, 25, WX - 1.6, WS + 1.6, 2.2, false);
  hedgeRow(EDGE.x + 1.6, EDGE.north, EDGE.x + 1.6, -3, 2.2, false); hedgeRow(EDGE.x + 1.6, PARK.z0 + 1, EDGE.x + 1.6, EDGE.south + 1.6, 2.2, false);
  // City Hall's plaza: paving on the end of Maple Street, hedges along its sides.
  slab(56, 12, 6, 28, SW, paver(6, 28));
  for (const z of [-2.6]) { hedgeRow(EDGE.x, z, 64, z, 1.6, false); block(60.75, z, 7.3, 0.8); } // (south side open: the way to Freya's Funland)
  for (const z of [3.5, 20.5]) { lamp(54.5, z); }
  for (const [z, ry] of [[7.2, 0], [16.8, Math.PI]]) bench(54.2, z, ry);
  hedgeRow(-EDGE.x - 1.6, EDGE.south + 1.6, -SX - 1.6, EDGE.south + 1.6, 2.2, false); hedgeRow(SX + 1.6, EDGE.south + 1.6, EDGE.x + 1.6, EDGE.south + 1.6, 2.2, false);
  for (const [x, z, ry] of [[WX + 0.3, -50, Math.PI / 2], [EDGE.x - 0.3, -50, -Math.PI / 2], [WX + 0.3, 40, Math.PI / 2], [EDGE.x - 0.3, 46, -Math.PI / 2], [-48, EDGE.south - 0.3, Math.PI], [48, EDGE.south - 0.3, Math.PI], [-20, SZ - 0.3, Math.PI], [20, SZ - 0.3, Math.PI]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    mesh(cylGeo, D.darkWood, g, 0, 1.1, -0.15, 0.14, 2.2, 0.14);
    board(g, [{ text: 'SUGARBELL ORCHARDS', size: 0.55 }, { text: 'Private · please keep out', size: 0.45 }], 0, 1.9, 0, 2.0, 0.8, '#f6e9cf', '#5a3a2a', { frame: '#6e4c3a' });
  }
  // Sugarbell Creek runs behind the candy shop.
  railFence(-EDGE.x, EDGE.north, EDGE.x, EDGE.north);
  cube(world, 0, 0.02, -110, 260, 0.04, 8, D.water, false);
  for (const sz of [-1, 1]) cube(world, 0, 0.12, -110 + sz * 4.2, 260, 0.24, 0.9, D.rock2, false);
  for (let i = 0; i < 40; i++) rock(-120 + i * 6 + rand() * 3, -110 + (rand() < 0.5 ? -4.6 : 4.6), 0.6 + rand() * 0.5);
  board(world, [{ text: 'SUGARBELL CREEK', size: 0.6 }, { text: 'No swimming · banks are slippery', size: 0.42 }], 4, 1.9, EDGE.north + 0.35, 2.6, 1.0, '#f6e9cf', '#31685f', { frame: '#6e4c3a' });
  mesh(cylGeo, D.darkWood, world, 4, 1.0, EDGE.north + 0.2, 0.14, 2.0, 0.14);
  // Colliders: the edges are solid even where a sign or gap suggests otherwise.
  block(-EDGE.x, (EDGE.north + WN) / 2, 0.8, WN - EDGE.north); block(-EDGE.x, (WS + EDGE.south) / 2, 0.8, EDGE.south - WS);
  block((WX - EDGE.x) / 2, WN, -EDGE.x - WX, 0.8); block((WX - EDGE.x) / 2, WS, -EDGE.x - WX, 0.8); block(WX, (WN + WS) / 2, 0.8, WS - WN); block(EDGE.x, -54, 0.8, 103); block(EDGE.x, 48.5, 0.8, 44);
  block(-(EDGE.x + SX) / 2, EDGE.south, EDGE.x - SX, 0.8); block((EDGE.x + SX) / 2, EDGE.south, EDGE.x - SX, 0.8); block(0, EDGE.north, 116, 0.8);
  block(-SX, (EDGE.south + SZ) / 2, 0.8, SZ - EDGE.south); block(SX, (EDGE.south + SZ) / 2, 0.8, SZ - EDGE.south); block(0, SZ, SX * 2, 0.8);
  block(WX + 1.5, 12, 1.2, 24);

  // Beyond the edge: wooded hill over the creek, orchards and fields, a farm, the water tower.
  for (let i = 0; i < 70; i++) { const x = -125 + rand() * 250, z = -118 - rand() * 35; pine(x, z, 1.1 + rand() * 0.8, false); }
  for (const sx of [-1, 1]) {
    for (let row = 0; row < 7; row++) for (let i = 0; i < 16; i++) {
      const x = sx * (66 + row * 6), z = -95 + i * 6.5;
      if (z > -4 && z < 28 && !(sx > 0 && x > 93)) continue;
      if (sx < 0 && z > WEST.z0 - 4) continue; // the CU block // the road west; City Hall east (orchard behind it)
      inst(world, cylGeo, D.bark, x, 0.8, z, 0.3, 1.6, 0.3);
      inst(world, midSphere, (i + row) % 3 ? D.leaf : D.leaf2, x, 2.4, z, 1.6, 1.4, 1.6, 0, null, { cast: true });
      if ((i * 7 + row) % 4 === 0) for (let k = 0; k < 4; k++) inst(world, lowSphere, D.red, x + Math.cos(k * 1.7) * 1.2, 2.3 + (k % 2) * 0.6, z + Math.sin(k * 1.7) * 1.2, 0.16, 0.16, 0.16);
    }
    for (let i = 0; i < 26; i++) if (sx < 0 && 30 + i * 2.6 > WEST.z1 + 3) inst(world, boxGeo, i % 2 ? D.crop : D.crop2, sx * 90, 0.12, 30 + i * 2.6, 60, 0.3, 1.3);
  }
  for (const sx of [-1]) for (let i = 0; i < 22; i++) inst(world, boxGeo, i % 2 ? D.crop : D.crop2, sx * 82, 0.12, 100 + i * 2.6, 70, 0.3, 1.3); // fields beside the new block
  // Red barn and silo to the west.
  const barn = new THREE.Group(); barn.position.set(-128, 0, -84); barn.rotation.y = Math.PI / 2; world.add(barn);
  cube(barn, 0, 4, 0, 14, 8, 10, mat('#b8483e'));
  gableRoof(barn, 0, 14, 10, 8, 4.5, mat('#5a4a46'), mat('#b8483e'));
  cube(barn, 0, 3, 5.06, 5, 6, 0.1, M.white); cube(barn, 0, 3, 5.1, 4.4, 5.4, 0.05, mat('#9a3a32'));
  mesh(cylGeo, mat('#d9dcd6', 0.4, { metalness: 0.3 }), world, -128, 7, -72, 5, 14, 5);
  mesh(domeGeo, mat('#c9ccc5', 0.4, { metalness: 0.3 }), world, -128, 14, -72, 2.5, 2.2, 2.5);
  // Water tower to the east.
  const wt = new THREE.Group(); wt.position.set(84, 0, -62); world.add(wt);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = mesh(cylGeo, mat('#c9cfd6'), wt, sx * 3, 9, sz * 3, 0.5, 18, 0.5); leg.rotation.set(sz * 0.08, 0, -sx * 0.08); }
  mesh(cylGeo, mat('#dfe8ef', 0.4, { metalness: 0.3 }), wt, 0, 21.5, 0, 10, 7, 10);
  mesh(coneGeo, mat('#c9d4dc', 0.4, { metalness: 0.3 }), wt, 0, 26.2, 0, 5.3, 2.4, 5.3);
  const wl = label(wt, 'SUGARBELL', -4.06, 21.8, 2.97, 7.5, 1.6, null, '#e87991', 900); wl.rotation.y = -0.93;
}

// ---------------------------------------------------------------------------
// Sky dome, clouds and far mountains ("the top of the box").
// ---------------------------------------------------------------------------
function buildSky(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(290, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color('#5aa9e6') }, horizon: { value: new THREE.Color('#d6eef4') }, bottom: { value: new THREE.Color('#b9dcc0') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(min(1.0, h * 1.4), 0.7)) : mix(horizon, bottom, min(1.0, -h * 6.0)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
  }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  // Clouds: clusters of soft spheres on a slowly turning ring.
  const clouds = new THREE.Group(); scene.add(clouds);
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e9f3f8', emissiveIntensity: 0.55, roughness: 1, fog: false });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + rand() * 0.3, r = 150 + rand() * 70, y = 58 + rand() * 30;
    const c = new THREE.Group(); c.position.set(Math.cos(a) * r, y, Math.sin(a) * r); c.lookAt(0, y, 0); clouds.add(c);
    const n = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) { const s = 6 + rand() * 7; const b = mesh(sphereGeo, cloudMat, c, (k - n / 2) * 6 + rand() * 3, rand() * 3, rand() * 4, s * 1.3, s * 0.7, s); b.castShadow = false; b.receiveShadow = false; }
  }
  // Far blue mountains beyond the hills.
  const mtn = new THREE.MeshStandardMaterial({ color: '#a8c6d6', roughness: 1, fog: false, transparent: true, opacity: 0.85 });
  const mtnDay = new THREE.Color('#a8c6d6'), mtnNight = new THREE.Color('#2b3658');
  const snow = new THREE.MeshStandardMaterial({ color: '#eef6fa', roughness: 1, fog: false });
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.2, r = 250 + (i % 3) * 12, h = 30 + (i * 17 % 22);
    const x = Math.cos(a) * r, z = -20 + Math.sin(a) * r;
    const m = mesh(coneGeo, mtn, world, x, h / 2 - 4, z, 55 + (i % 4) * 10, h, 50); m.castShadow = false; m.receiveShadow = false;
    const cap = mesh(coneGeo, snow, world, x, h - 4 - h * 0.12, z, (55 + (i % 4) * 10) * 0.25, h * 0.25, 12.5); cap.castShadow = false;
  }
  // Little houses dotting the near hills.
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, r = 112 + rand() * 18, x = Math.cos(a) * r, z = -20 + Math.sin(a) * r;
    if (Math.abs(x) < 20 && z > 60) continue;
    inst(world, boxGeo, D.cream, x, 1.8, z, 4, 3.6, 3.2, a);
    inst(world, coneGeo, rand() < 0.5 ? D.roofA : D.roofB, x, 4.7, z, 3.3, 2.2, 3.3, a + Math.PI / 4);
  }
  let t = 0;
  // Stars, faded in at night.
  const starGeo = new THREE.BufferGeometry(), pts = [];
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2, y = 0.08 + rand() * 0.92, r = Math.sqrt(1 - y * y);
    pts.push(Math.cos(a) * r * 270, y * 270, Math.sin(a) * r * 270);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.renderOrder = -0.5; stars.frustumCulled = false; scene.add(stars);
  const day = { top: new THREE.Color('#5aa9e6'), horizon: new THREE.Color('#d6eef4'), bottom: new THREE.Color('#b9dcc0') };
  const night = { top: new THREE.Color('#0a1030'), horizon: new THREE.Color('#2c3966'), bottom: new THREE.Color('#1a2440') };
  const u = sky.material.uniforms;
  return {
    update(dt, camera) { t += dt; sky.position.copy(camera.position); stars.position.copy(camera.position); clouds.rotation.y = t * 0.004; },
    setNight(n) {
      for (const k of ['top', 'horizon', 'bottom']) u[k].value.copy(day[k]).lerp(night[k], n);
      stars.material.opacity = Math.max(0, n * 1.2 - 0.2);
      cloudMat.emissiveIntensity = 0.55 * (1 - n) + 0.05; cloudMat.color.setScalar(1 - n * 0.72);
      mtn.color.copy(mtnDay).lerp(mtnNight, n); snow.color.setScalar(0.93 - n * 0.6);
      return u.horizon.value;
    },
  };
}

// ---------------------------------------------------------------------------
// Landscaping
// ---------------------------------------------------------------------------
const townFlags = new THREE.Group();
function landscaping() {
  world.add(townFlags); townFlags.visible = false;
  // Street trees and flanking greenery around the candy shop square.
  for (const [x, z, s] of [[-26, -60, 1.15], [26, -62, 1.2], [-27, -80, 1.1], [27, -82, 1.05], [-26, -94, 1.0], [26, -94, 1.1]]) tree(x, z, s);
  for (const [x, z] of [[-23.5, -70], [23.5, -72], [-23.5, -88], [23.5, -88]]) bush(x, z, 1);
  hedgeRow(-22, -52, -22, -66); hedgeRow(22, -52, 22, -66); hedgeRow(-22, -74, -22, -92); hedgeRow(22, -76, 22, -92);
  for (const [x, z] of [[-34, -96], [-48, -92], [44, -96], [52, -86], [-52, -70], [50, -66], [-40, -62]]) pine(x, z, 1.1 + rand() * 0.4);
  for (const [x, z] of [[-29, -30], [29, -29.5]]) blossom(x, z, 1.05);
  // Around the houses and chapel.
  for (const [x, z, s] of [[-42, -28, 1.2], [-54, -28.5, 1.05], [-27.5, -29, 0.95], [48, -22, 1.15], [36, -26, 1.0], [54, -36, 1.1]]) tree(x, z, s);
  for (const [x, z] of [[-33, 45], [-42, 50], [-52, 46], [-36, 60], [-50, 62], [-22, 66]]) (rand() < 0.5 ? pine : (a, b) => tree(a, b, 1.1))(x, z, 1.1);
  for (const [x, z] of [[-54, 8], [-46, 44], [52, 40]]) blossom(x, z, 1.0);
  // Park: blossom trees, the gazebo, picnic tables and path lights.
  for (const [x, z, s] of [[18.5, 29.5, 1.05], [46.5, 29.5, 1.15], [46.5, 61, 1.2], [19, 61, 1.1], [32, 61.5, 0.95]]) tree(x, z, s);
  for (const [x, z] of [[26.5, 40], [37.5, 50.5], [53.5, 30], [53.5, 52], [53.5, 64]]) blossom(x, z, 0.95);
  gazebo(43.2, 45);
  picnicTable(32, 57.4, 0); picnicTable(25.5, 51.5, Math.PI / 2);
  for (const [x, z] of [[17, 47.5], [27, 47.5], [34.5, 37], [34.5, 28]]) lamp(x, z, SW);
  for (const [x, z, s] of [[48.5, 36, 0.9], [20, 49, 0.7], [44, 61.5, 0.8], [28.5, 63, 0.7]]) rock(x, z, s);
  // Festival bunting zig-zagging across the lane, and a banner at the corner.
  // Town flags (marketing): strung across the streets once you buy them.
  for (const [z0, z1] of [[-24, -21], [-6, -3], [28, 31], [46, 49], [64, 67]]) bunting(townFlags, { x: -9.2, y: 5.7, z: z0 }, { x: 9.2, y: 5.7, z: z1 }, 1.1, CANDY);
  bunting(townFlags, { x: -24, y: 6.3, z: -38 }, { x: 24, y: 6.3, z: -38 }, 1.3, CANDY);
  for (const x of [-44, -28, 28, 44]) bunting(townFlags, { x: x - 2, y: 6.0, z: 3.2 }, { x: x + 2, y: 6.0, z: 20.8 }, 1.2, CANDY);
  const banner = new THREE.Group(); banner.position.set(0, 0, 25.6); world.add(banner);
  for (const sx of [-1, 1]) { mesh(cylGeo, M.white, banner, sx * 12.4, 4.6, 0, 0.26, 9.2, 0.26); ball(banner, sx * 12.4, 9.3, 0, 0.3, 0.3, 0.3, D.gold); block(sx * 12.4, 25.6, 0.5, 0.5); }
  board(banner, [{ text: 'SUGARBELL CANDY FESTIVAL', size: 0.68, color: '#c2456b', font: 'Georgia, serif' }, { text: 'All week on Sugarbell Lane', size: 0.46 }], 0, 7.4, 0, 16, 2.0, '#fff8ec', '#6a463e', { frame: '#f37c9c' });
  for (const sx of [-1, 1]) { const rope = mesh(cylGeo, D.rope, banner, sx * 10.2, 7.4, 0, 0.05, 4.4, 0.05); rope.rotation.z = Math.PI / 2; }
  // Sandwich board and bike rack on the candy shop forecourt.
  const rack = new THREE.Group(); rack.position.set(17.8, SW, -44.4); world.add(rack);
  for (let i = 0; i < 4; i++) { const h = mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 16, Math.PI), D.iron, rack, -1.2 + i * 0.8, 0.3, 0); h.rotation.y = Math.PI / 2; }
  const bike = new THREE.Group(); bike.position.set(0.2, 0, 0.5); bike.rotation.z = 0.06; rack.add(bike);
  for (const bz of [-0.8, 0.8]) mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20), D.iron, bike, 0, 0.6, bz).rotation.y = Math.PI / 2;
  const fr = cube(bike, 0, 0.95, 0, 0.08, 0.08, 1.4, mat('#5cc8c8')); fr.rotation.x = 0.2;
  cube(bike, 0, 1.25, -0.6, 0.08, 0.6, 0.08, mat('#5cc8c8')); cube(bike, 0, 1.5, -0.6, 0.6, 0.06, 0.06, D.iron);
  cube(bike, 0, 1.3, 0.55, 0.3, 0.08, 0.5, D.darkWood); mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 12), mat('#c9a04a'), bike, 0, 1.45, -0.85).rotation.y = Math.PI / 2;
  block(17.8, -44.1, 3.2, 1.4);
  // Topiary lollipop trees flanking the candy shop door.
  for (const sx of [-1, 1]) {
    const x = sx * 3.7, z = -44.9;
    mesh(cylGeo, mat('#e7a1b2'), world, x, SW + 0.45, z, 0.9, 0.9, 0.9);
    mesh(cylGeo, D.bark, world, x, SW + 1.5, z, 0.12, 1.4, 0.12);
    ball(world, x, SW + 2.55, z, 0.75, 0.75, 0.75, D.hedge2);
    block(x, z, 1, 1);
  }
}

// Scatter grass tufts and wildflowers on open lawn, once everything else is placed.
function groundCover() {
  const tuft = D.leaf2;
  for (let i = 0, placed = 0; i < 6000 && placed < 1400; i++) {
    const x = -56 + rand() * 112, z = -103 + rand() * 172;
    if (!openGround(x, z, 0.6)) continue;
    placed++;
    for (let k = 0; k < 3; k++) inst(world, lowCone, k ? tuft : D.leaf, x + (k - 1) * 0.12, 0.18, z + (k % 2) * 0.1, 0.09, 0.36 + rand() * 0.2, 0.09, 0, null, { rz: (k - 1) * 0.3 });
  }
  for (let i = 0, placed = 0; i < 3000 && placed < 120; i++) {
    const x = -56 + rand() * 112, z = -103 + rand() * 172;
    if (!openGround(x, z, 1)) continue;
    placed++;
    const color = pick(['#fffaf0', '#ffd166', '#c98bdb', '#f9a8c0']);
    for (let k = 0; k < 4; k++) flower(x + Math.cos(k * 1.7) * 0.35, z + Math.sin(k * 1.7) * 0.35, color, 0.6);
  }
}

// ---------------------------------------------------------------------------
export function decorateTown({ scene, candy, spice, C, S, prices }) {
  candyShop(candy, C);
  sugarAndSpice(spice, S, prices);

  // West-side shops, now two storeys with brick or clapboard and their own props.
  // Bloom & Petal Flowers: closed down and boarded up, for sale.
  const flowers = storefront({ x: -16, z: -15, rot: Math.PI / 2, w: 18, d: 13, h: 10, wall: '#b7d3ea', accent: mat('#e87991'), roof: mat('#cc855f'), sign: 'Bloom & Petal Flowers', awningColor: mat('#f3a6bd'), walkIn: true });
  const flowersShop = { site: flowers, kind: 'flowerShop', boarded: boardedUp(flowers, 18, { sign: 'FL  WERS', price: 100 }), inside: shopInterior(flowers, 'flowerShop', 18, 13), lock: lockDoor(flowers, 0) };
  // The old coffee shop (it used to be the post office): boarded up and for sale.
  const coffee = storefront({ x: -16, z: 34, rot: Math.PI / 2, w: 16, d: 13, h: 9.6, wall: '#c9a07a', brick: true, accent: mat('#5a3e2e'), roof: mat('#55504a'), sign: 'The Daily Grind', awningColor: mat('#c95f3a'), walkIn: true });
  const coffeeShop = { site: coffee, kind: 'coffeeShop', boarded: boardedUp(coffee, 16, { sign: 'C  FFEE', price: 250 }), inside: shopInterior(coffee, 'coffeeShop', 16, 13), lock: lockDoor(coffee, 0) };
  // Chapter & Verse Books: boarded up, for sale.
  const books = storefront({ x: -16, z: 54, rot: Math.PI / 2, w: 14, d: 14, h: 10, wall: '#cfe3c6', accent: mat('#2f5a48'), roof: mat('#6c7d9a'), sign: 'Chapter & Verse Books', awningColor: mat('#5b8a6a'), walkIn: true });
  const bookShop = { site: books, kind: 'bookShop', boarded: boardedUp(books, 14, { sign: 'B  OKS', price: 150 }), inside: shopInterior(books, 'bookShop', 14, 14), lock: lockDoor(books, 0) };

  // Houses along Maple Street, front porches facing the street. Their doors are where
  // customers come from and go home to.
  const homes = [];
  const manor = mapleManor({ x: -43, z: -7.5, name: 'Maple Manor' });
  homes.push({ ...manor, side: -1, south: false, big: true });
  for (const h of [
    { x: 40, z: -7.5, rot: 0, w: 11, color: '#f3c9d3', roof: mat('#8a5d6b'), accent: mat('#3f5f7a'), name: '6 Maple Street', extra: 'books', mat: 'hearts' },
    { x: 52, z: -7.5, rot: 0, w: 10.5, color: '#d8ecd0', roof: mat('#6c7d6a'), accent: mat('#c9773a'), name: '8 Maple Street', mirror: true, extra: 'armchair', mat: 'paws' },
    { x: -36, z: 31.5, rot: Math.PI, w: 11.5, color: '#e8d7f1', roof: mat('#6f6a8f'), accent: mat('#e87991'), name: '4 Maple Street', extra: 'toys', mat: 'rainbow' },
    { x: -50, z: 31.5, rot: Math.PI, w: 11, color: '#fde8c8', roof: mat('#a96d59'), accent: mat('#4d8d82'), name: '2 Maple Street', mirror: true, extra: 'desk', mat: 'stripes' },
  ]) {
    const house = cottage(h);
    homes.push({ ...house, side: Math.sign(h.x), south: h.rot !== 0 });
  }
  // Chapel and town hall frame the candy shop square.
  const church = chapel(-32, -42, Math.PI / 2);
  slab(-29, -42, 6, 3, SW, paver(6, 3));
  const hall = cityHall({ x: 64, z: 12 });
  pocketGarden();

  landscaping();
  const southside = buildSouthside();
  const westside = buildWestside();
  const funpark = buildFunpark();
  townEdge();
  groundCover();
  const sky = buildSky(scene);
  flushInstances();

  let t = 0;
  return {
    homes, cityHall: hall, southside, westside, funpark, chapel: church,
    flowerShopDoor: flowers.toWorld(0, 2.4),
    coffeeShopDoor: coffee.toWorld(0, 2.4),
    bookShopDoor: books.toWorld(0, 2.4),
    shops: { flowerShop: flowersShop, coffeeShop, bookShop },
    townFlags,
    // n: 0 = day, 1 = night. Returns the horizon colour (for fog).
    setNight(n, shopOpen) {
      LAMP_GLOW.emissiveIntensity = 0.45 + n * 2.2;
      for (const h of lampHalos) h.material.opacity = n * 0.85;
      WINDOW_GLOW.emissiveIntensity = n * 1.4;
      HOUSE.tvGlow.emissiveIntensity = 0.25 + n * 0.9;
      for (const h of homes) for (const l of h.lights) l.intensity = n * 9;
      for (const l of hall.lights) l.intensity = 4 + n * 10;
      SIGNS.open.visible = shopOpen; SIGNS.openGlow.visible = shopOpen; SIGNS.closed.visible = !shopOpen; // neon switched off at night
      return sky.setNight(n);
    },
    update(dt, camera, hours = 9) {
      t += dt; sky.update(dt, camera);
      hall.flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 1.3 + i) * 0.12; });
      hall.setTime(hours);
    },
  };
}
