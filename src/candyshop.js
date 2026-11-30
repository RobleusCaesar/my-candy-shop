/*
 * My Candy Shop makeover: smoother, higher-detail pieces layered onto the shop built in
 * main.js and decorated in decor.js. Everything here is in the shop's local frame
 * (front wall at z = 0, shop floor z ∈ [-28, 0], bakery z ∈ [-50, -28], floor top y = 0.3).
 *
 * - HI: smooth shared geometries. upgradeGeometry() swaps the town's low-poly primitives for
 *   these inside the shop only, so the rest of town stays light.
 * - dressCandyShop(): trim that seals the seams (cornices, corner columns, casings), shuttered
 *   side windows, a roof railing and giant cupcake, wall panelling, pendant lights, fancier
 *   shelves and tables, a floor medallion, and a fuller bakery.
 */
import * as THREE from 'three';
import {
  SCALE, mat, mesh, cube, inst, cylGeo, sphereGeo, coneGeo, domeGeo, lowSphere, midSphere, lowCyl, lowCone,
  brickMaterial, stripeMaterial,
} from './kit.js';

const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// Smooth versions of the shared primitives (same unit sizes as kit.js).
export const HI = {
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 40),
  sphere: new THREE.SphereGeometry(1, 24, 16),
  midSphere: new THREE.SphereGeometry(1, 14, 10),
  cone: new THREE.ConeGeometry(1, 1, 40),
  dome: new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
  smallCyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 20),
  smallCone: new THREE.ConeGeometry(1, 1, 16),
  torus: new THREE.TorusGeometry(1, 0.1, 12, 48),
  // Apothecary jar: glass body, then a stepped lid with a knob (heights in real units, s = 1).
  jarGlass: lathe([[0, 0], [0.25, 0], [0.285, 0.03], [0.292, 0.09], [0.292, 0.55], [0.27, 0.63], [0.215, 0.68], [0.2, 0.7], [0.205, 0.73]], 28),
  jarLid: lathe([[0, 0], [0.23, 0], [0.248, 0.02], [0.25, 0.07], [0.2, 0.095], [0.07, 0.11], [0.05, 0.13], [0.085, 0.16], [0.08, 0.2], [0.04, 0.215], [0, 0.22]], 28),
  // A barrel that bulges in the middle (radius 0.55, height 1.2).
  barrel: lathe([[0, 0], [0.47, 0], [0.5, 0.05], [0.545, 0.3], [0.56, 0.6], [0.545, 0.9], [0.5, 1.15], [0.47, 1.2], [0, 1.2]], 40),
  // Tin with a rolled rim (radius 0.2, height 0.5).
  tin: lathe([[0, 0], [0.19, 0], [0.2, 0.02], [0.2, 0.46], [0.212, 0.475], [0.212, 0.5], [0, 0.5]], 32),
  pot: lathe([[0, 0], [0.42, 0], [0.47, 0.04], [0.5, 0.1], [0.5, 0.5], [0.54, 0.54], [0.52, 0.56], [0.46, 0.53], [0.46, 0.12], [0.42, 0.07], [0, 0.07]], 40),
  bowl: lathe([[0, 0], [0.22, 0], [0.24, 0.02], [0.4, 0.12], [0.5, 0.3], [0.53, 0.42], [0.5, 0.43], [0.46, 0.32], [0.37, 0.16], [0, 0.06]], 40),
  cupWrap: lathe([[0, 0], [0.82, 0], [1.0, 1.3], [1.06, 1.36], [0.96, 1.36], [0, 1.2]], 24), // pleats come from the low segment count
  globe: lathe([[0.06, 0.95], [0.18, 0.9], [0.38, 0.75], [0.45, 0.5], [0.4, 0.25], [0.26, 0.08], [0.1, 0.02], [0, 0]], 40),
  pendantShade: lathe([[0.08, 0.5], [0.12, 0.46], [0.16, 0.3], [0.42, 0.06], [0.48, 0], [0.47, -0.02], [0.4, 0.04], [0.14, 0.28], [0.1, 0.44], [0.06, 0.47]], 40),
  halfDisc: new THREE.CircleGeometry(1, 24, 0, Math.PI),
};

// Swap the low-poly primitives in a group (and its instanced batches) for the smooth ones.
const SWAP = new Map([[cylGeo, HI.cyl], [sphereGeo, HI.sphere], [coneGeo, HI.cone], [domeGeo, HI.dome], [lowSphere, HI.midSphere], [midSphere, HI.midSphere], [lowCyl, HI.smallCyl], [lowCone, HI.smallCone]]);
export function upgradeGeometry(root) {
  root.traverse(o => { if (o.isMesh && SWAP.has(o.geometry)) o.geometry = SWAP.get(o.geometry); });
}

// ---------------------------------------------------------------------------
// Little canvas textures (candy-cane stripes, a candy-swirl medallion).
// ---------------------------------------------------------------------------
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const caneTex = canvasTex(128, (ctx, S) => {
  ctx.fillStyle = '#fffaf2'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#e8506f';
  for (let i = -2; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * S / 2, S); ctx.lineTo(i * S / 2 + S / 4, S); ctx.lineTo(i * S / 2 + S / 4 + S, 0); ctx.lineTo(i * S / 2 + S, 0); ctx.fill(); }
});
caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping;
const caneMat = len => { const t = caneTex.clone(); t.needsUpdate = true; t.repeat.set(1, Math.max(1, len / 0.7)); return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }); };
const swirlMat = new THREE.MeshStandardMaterial({
  roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2,
  map: canvasTex(512, (ctx, S) => {
    const c = S / 2;
    ctx.fillStyle = '#e2b65e'; ctx.beginPath(); ctx.arc(c, c, c, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.arc(c, c, c * 0.93, 0, Math.PI * 2); ctx.fill();
    const colors = ['#ec5f86', '#ffc23d', '#4fc27a', '#5f9cf5', '#b36fd6', '#ff8559'];
    for (let i = 0; i < 12; i++) { // curved pinwheel arms
      ctx.fillStyle = colors[i % colors.length]; ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.05) { const a = i / 12 * Math.PI * 2 + t * 1.6, r = t * c * 0.9; ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      for (let t = 1; t >= 0; t -= 0.05) { const a = (i + 0.55) / 12 * Math.PI * 2 + t * 1.6, r = t * c * 0.9; ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
      ctx.fill();
    }
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.arc(c, c, c * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e2b65e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c, c, c * 0.12, 0, Math.PI * 2); ctx.stroke();
  }),
});

// Materials used across the makeover.
const K = {
  white: mat('#fffaf2', 0.45), cream: mat('#fff3e2', 0.6), pink: mat('#f49ab2', 0.5), rose: mat('#e7a1b2', 0.6), deep: mat('#d0607f', 0.5),
  gold: mat('#e2b65e', 0.35, { metalness: 0.5 }), brass: mat('#d9a441', 0.3, { metalness: 0.65 }), copper: mat('#c77b4a', 0.3, { metalness: 0.7 }),
  steel: mat('#e3ebea', 0.25, { metalness: 0.55 }), teal: mat('#2f8794', 0.5), mint: mat('#bfe6d9', 0.6), wood: mat('#9a6a4c', 0.6), darkWood: mat('#6e4c3a', 0.6),
  frosting: mat('#f7b3c6', 0.55), vanilla: mat('#fff1dc', 0.6), choc: mat('#6b3f2a', 0.55), cherry: mat('#d72f4a', 0.2), leaf: mat('#5f9a5f'),
  cord: mat('#3e3a3a', 0.7), shutter: mat('#e87991', 0.55),
  bulb: mat('#fff3d6', 0.3, { emissive: '#ffd9a0', emissiveIntensity: 0.9 }),
  glowGlass: new THREE.MeshStandardMaterial({ color: '#ffe9f0', roughness: 0.2, emissive: '#ffc6d6', emissiveIntensity: 0.55, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  windowGlass: mat('#a9d3e6', 0.08, { metalness: 0.35, emissive: '#ffe2b8', emissiveIntensity: 0.22 }),
};
const SPRINKLES = ['#f37c9c', '#ffd166', '#7bd389', '#8fb8ff', '#c98bdb', '#ffffff'];

// A rectangular raised-panel moulding (four thin bars) on a wall; axis is the wall's direction.
function panelFrame(parent, axis, at, c, y, w, h, out, m) {
  const t = 0.07;
  const bar = (along, yy, lw, lh) => axis === 'x' ? inst(parent, boxG, m, along, yy, at + out, lw, lh, t) : inst(parent, boxG, m, at + out, yy, along, t, lh, lw);
  bar(c, y + h / 2, w, t); bar(c, y - h / 2, w, t); bar(c - w / 2, y, t, h); bar(c + w / 2, y, t, h);
}
const boxG = new THREE.BoxGeometry(1, 1, 1);

// A long rounded moulding (a cylinder lying along x or z).
function roll(parent, axis, x, y, z, len, r, m) {
  const o = mesh(HI.cyl, m, parent, x, y, z, r * 2, len, r * 2);
  if (axis === 'x') o.rotation.z = Math.PI / 2; else o.rotation.x = Math.PI / 2;
  return o;
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function pendant(host, x, z, { y = 6.7, shade = null } = {}) {
  const parent = new THREE.Group(); host.add(parent);
  queueMicrotask(() => parent.traverse(o => { o.castShadow = false; })); // no ring shadows on the floor
  mesh(HI.cyl, K.gold, parent, x, 7.94, z, 0.36, 0.1, 0.36);
  mesh(HI.smallCyl, K.cord, parent, x, (7.9 + y + 0.5) / 2, z, 0.03, 7.9 - y - 0.5, 0.03, false);
  if (shade) {
    mesh(HI.pendantShade, shade, parent, x, y, z, 1.2, 1.2, 1.2).material.side = THREE.DoubleSide;
    mesh(HI.sphere, K.bulb, parent, x, y + 0.12, z, 0.16, 0.16, 0.16, false);
  } else {
    mesh(HI.cyl, K.brass, parent, x, y + 0.98, z, 0.24, 0.12, 0.24);
    mesh(HI.globe, K.glowGlass, parent, x, y, z, 1, 1, 1, false);
    mesh(HI.torus, K.brass, parent, x, y + 0.5, z, 0.45, 0.45, 0.45).rotation.x = Math.PI / 2;
  }
}

// Crown, posts, finials, scalloped valance and a plinth for a kit.shelfUnit.
function dressShelf(parent, x, z, len, rot, frame, accent) {
  const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = rot; parent.add(g);
  const D = SCALE.shelfDepth, top = SCALE.shelfTop;
  cube(g, 0, top + 0.08, 0.06, len + 0.3, 0.16, D + 0.22, frame);
  cube(g, 0, top + 0.22, 0.08, len + 0.45, 0.12, D + 0.3, accent);
  roll(g, 'x', 0, top - 0.02, D / 2 + 0.1, len + 0.2, 0.08, accent);
  for (let u = -len / 2 + 0.35; u <= len / 2 - 0.3; u += 0.5) inst(g, HI.halfDisc, frame, u, top - 0.06, D / 2 + 0.04, 0.24, 0.2, 1, 0, null, { rz: Math.PI });
  for (const sx of [-1, 1]) {
    mesh(HI.cyl, frame, g, sx * (len / 2 + 0.02), top / 2, D / 2 - 0.02, 0.2, top, 0.2);
    mesh(HI.sphere, accent, g, sx * (len / 2 + 0.02), top + 0.42, D / 2 - 0.02, 0.16, 0.16, 0.16);
    mesh(HI.cyl, accent, g, sx * (len / 2 + 0.02), top + 0.3, D / 2 - 0.02, 0.16, 0.1, 0.16);
  }
  cube(g, 0, 0.12, 0.04, len + 0.12, 0.24, D + 0.1, frame);
}

// Floor-length striped skirt and ruffle on a display table.
function skirtTable(parent, x, z, w, d) {
  const h = SCALE.table - 0.08, y = 0.3 + h / 2;
  const sides = [[0, d / 2 + 0.04, w + 0.08, 0.05], [0, -d / 2 - 0.04, w + 0.08, 0.05], [w / 2 + 0.04, 0, 0.05, d + 0.08], [-w / 2 - 0.04, 0, 0.05, d + 0.08]];
  for (const [dx, dz, sw, sd] of sides) cube(parent, x + dx, y, z + dz, sw, h, sd, stripeMaterial('#fff4ea', '#f9c6d3', '#f49ab2', Math.max(sw, sd), h));
  for (const [dx, dz, along] of [[0, d / 2 + 0.08, 'x'], [0, -d / 2 - 0.08, 'x'], [w / 2 + 0.08, 0, 'z'], [-w / 2 - 0.08, 0, 'z']]) {
    const len = along === 'x' ? w : d;
    for (let u = -len / 2; u <= len / 2 + 0.01; u += 0.28) inst(parent, HI.midSphere, K.pink, x + (along === 'x' ? u : dx), 0.3 + SCALE.table - 0.14, z + (along === 'z' ? u : dz), 0.17, 0.12, 0.17);
  }
  // A satin bow on the front.
  for (const sx of [-1, 1]) mesh(HI.sphere, K.deep, parent, x + sx * 0.26, 0.3 + SCALE.table - 0.3, z + d / 2 + 0.16, 0.26, 0.16, 0.08);
  mesh(HI.sphere, K.deep, parent, x, 0.3 + SCALE.table - 0.3, z + d / 2 + 0.2, 0.1, 0.1, 0.1);
}

// Cabinet fronts (doors with a drawer strip and brass knobs) on a counter face.
function cabinetFront(parent, axis, at, out, from, to, m) {
  const n = Math.max(1, Math.round((to - from) / 1.35)), step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const c = from + step * (i + 0.5);
    panelFrame(parent, axis, at, c, 0.82, step - 0.25, 0.7, out, m);
    panelFrame(parent, axis, at, c, 1.31, step - 0.25, 0.18, out, m);
    const k = axis === 'x' ? [c, 1.31, at + out * 2.2] : [at + out * 2.2, 1.31, c];
    inst(parent, HI.midSphere, K.brass, ...k, 0.06, 0.06, 0.06);
    const k2 = axis === 'x' ? [c + step * 0.32, 0.95, at + out * 2.2] : [at + out * 2.2, 0.95, c + step * 0.32];
    inst(parent, HI.midSphere, K.brass, ...k2, 0.07, 0.07, 0.07);
  }
}

// Shuttered, arched window with a flower box (local +z faces out of the wall).
function sideWindow(parent, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const w = 2.4, y0 = 2.2, y1 = 5.2, r = w / 2;
  cube(g, 0, (y0 + y1) / 2, 0.02, w, y1 - y0, 0.04, K.windowGlass, false);
  mesh(HI.halfDisc, K.windowGlass, g, 0, y1, 0.03, r, r, 1, false);
  cube(g, 0, (y0 + y1) / 2, 0.08, 0.08, y1 - y0 + r, 0.06, K.white, false);
  cube(g, 0, (y0 + y1) / 2 + 0.3, 0.08, w, 0.08, 0.06, K.white, false);
  for (const sx of [-1, 1]) cube(g, sx * (w / 2 + 0.06), (y0 + y1) / 2, 0.08, 0.14, y1 - y0, 0.14, K.white);
  const arch = mesh(new THREE.TorusGeometry(r + 0.06, 0.08, 10, 40, Math.PI), K.white, g, 0, y1, 0.08); void arch;
  mesh(HI.sphere, K.pink, g, 0, y1 + r + 0.12, 0.1, 0.2, 0.2, 0.12); // keystone
  cube(g, 0, y0 - 0.06, 0.14, w + 0.5, 0.12, 0.3, K.white);         // sill
  for (const sx of [-1, 1]) { // louvred shutters
    const sxp = sx * (w / 2 + 0.75);
    cube(g, sxp, (y0 + y1) / 2 + 0.2, 0.06, 1.2, y1 - y0 + 0.4, 0.06, K.shutter);
    for (let yy = y0 + 0.2; yy < y1 + 0.35; yy += 0.22) inst(g, boxG, K.white, sxp, yy, 0.11, 0.95, 0.05, 0.03, 0, null, { rx: -0.5 });
  }
  cube(g, 0, y0 - 0.45, 0.35, w + 0.4, 0.55, 0.6, K.pink);           // flower box
  for (let i = 0; i < 12; i++) inst(g, HI.midSphere, K.white, -w / 2 + 0.05 + i * (w / 11), y0 - 0.1 + (i % 2) * 0.1, 0.35 + (i % 3 - 1) * 0.12, 0.2, 0.18, 0.2, 0, SPRINKLES[i % 5]);
  for (let i = 0; i < 6; i++) inst(g, HI.midSphere, K.leaf, -w / 2 + 0.2 + i * (w / 5.5), y0 - 0.25, 0.55, 0.25, 0.16, 0.12);
}

// A giant frosted cupcake with a cherry for the bakery roof.
function cupcake(parent, x, y, z, s) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  mesh(HI.cupWrap, mat('#8fd0e8', 0.5), g, 0, 0, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; inst(g, boxG, K.white, Math.cos(a) * 0.93, 0.7, Math.sin(a) * 0.93, 0.04, 1.25, 0.04, -a, null, { rz: 0, rx: 0 }); }
  mesh(HI.sphere, K.vanilla, g, 0, 1.38, 0, 1.0, 0.28, 1.0);
  [[1.0, 1.5], [0.82, 1.85], [0.62, 2.15], [0.42, 2.42], [0.22, 2.62]].forEach(([r, yy]) => mesh(new THREE.TorusGeometry(r, 0.24, 16, 48), K.frosting, g, 0, yy, 0).rotation.x = Math.PI / 2);
  mesh(HI.sphere, K.frosting, g, 0, 2.72, 0, 0.18, 0.22, 0.18);
  mesh(HI.sphere, K.cherry, g, 0, 3.02, 0, 0.3, 0.3, 0.3);
  const stem = mesh(HI.smallCyl, K.leaf, g, 0.08, 3.4, 0, 0.04, 0.5, 0.04); stem.rotation.z = -0.35;
  for (let i = 0; i < 70; i++) {
    const t = i / 70, a = i * 2.4, r = 1.05 - t * 0.9, yy = 1.55 + t * 1.15;
    inst(g, HI.smallCyl, K.white, Math.cos(a) * r, yy, Math.sin(a) * r, 0.06, 0.2, 0.06, a, SPRINKLES[i % 6], { rx: 1.2 + (i % 5) * 0.3, rz: (i % 3) * 0.7 });
  }
}

function standMixer(parent, x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  const body = mat('#f37c9c', 0.25, { metalness: 0.15 });
  mesh(HI.cyl, body, g, 0, 0.08, 0, 0.9, 0.16, 0.6);
  mesh(HI.cyl, body, g, -0.3, 0.6, 0, 0.32, 1.0, 0.32);
  const head = mesh(HI.sphere, body, g, -0.02, 1.15, 0, 0.62, 0.26, 0.24); void head;
  mesh(HI.bowl, K.steel, g, 0.12, 0.16, 0, 0.62, 0.62, 0.62).material.side = THREE.DoubleSide;
  mesh(HI.smallCyl, K.steel, g, 0.12, 0.75, 0, 0.05, 0.4, 0.05);
  mesh(HI.sphere, K.vanilla, g, 0.12, 0.33, 0, 0.27, 0.1, 0.27);
  mesh(HI.cyl, K.steel, g, -0.3, 1.15, 0.26, 0.08, 0.04, 0.08).rotation.x = Math.PI / 2;
}

function layerCake(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(HI.cyl, K.white, g, 0, 0.35, 0, 0.12, 0.7, 0.12);
  mesh(HI.cyl, K.white, g, 0, 0.02, 0, 0.55, 0.04, 0.55);
  mesh(HI.cyl, K.white, g, 0, 0.72, 0, 1.2, 0.04, 1.2);
  [[1.0, 0.26, '#fff1dc'], [0.78, 0.26, '#f9c6d3'], [0.56, 0.24, '#fff1dc']].reduce((yy, [d, h, c]) => {
    mesh(HI.cyl, mat(c, 0.55), g, 0, yy + h / 2, 0, d, h, d);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; inst(g, HI.midSphere, K.frosting, Math.cos(a) * d / 2, yy + h, Math.sin(a) * d / 2, 0.06, 0.05, 0.06); }
    return yy + h;
  }, 0.74);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; inst(g, HI.midSphere, K.cherry, Math.cos(a) * 0.17, 1.55, Math.sin(a) * 0.17, 0.06, 0.06, 0.06); }
}

// ---------------------------------------------------------------------------
// The makeover
// ---------------------------------------------------------------------------
export function dressCandyShop(candy) {
  const g = candy.g, F = candy.facade, R = candy.roof;

  // ---- Seams: cornices along the roofline, corner columns at the back, a base course ----
  for (const sx of [-1, 1]) {
    roll(g, 'z', sx * 20.32, 7.96, -25.1, 50.5, 0.26, K.white);
    roll(g, 'z', sx * 20.3, 0.32, -25.1, 50.4, 0.16, K.rose);
    const x = sx * 20.25;
    mesh(HI.cyl, K.cream, g, x, 4.1, -50.25, 1.2, 8.2, 1.2);
    for (const y of [0.25, 4.0, 8.0]) mesh(HI.cyl, K.pink, g, x, y, -50.25, 1.36, 0.3, 1.36);
    mesh(HI.sphere, K.frosting, g, x, 8.55, -50.25, 0.7, 0.5, 0.7);
    mesh(HI.sphere, K.cherry, g, x, 9.1, -50.25, 0.2, 0.2, 0.2);
  }
  roll(g, 'x', 0, 7.96, -50.32, 40.5, 0.26, K.white);
  roll(g, 'x', 0, 0.32, -50.3, 40.5, 0.16, K.rose);
  // A belt course of white trim and a row of candy dots between floors on the sides.
  for (const sx of [-1, 1]) {
    cube(g, sx * 20.3, 6.3, -25.1, 0.08, 0.16, 50.3, K.white, false);
    for (let z = -1.5; z > -49.5; z -= 1.2) inst(g, HI.midSphere, K.white, sx * 20.32, 6.65, z, 0.07, 0.12, 0.12, 0, SPRINKLES[Math.abs(Math.round(z)) % 5]);
  }
  // Capitals and bases on the front pilasters (the facade hides while you're inside).
  for (const x of [-16.9, -6.1, -2.5, 2.5, 6.1, 16.9]) {
    cube(F, x, 0.3, 0.38, 0.85, 0.6, 0.32, K.white);
    cube(F, x, 7.7, 0.38, 0.85, 0.35, 0.32, K.white);
    mesh(HI.sphere, K.gold, F, x, 7.25, 0.46, 0.14, 0.14, 0.1);
  }
  // Rounded frame around the door, with a candy swirl above it.
  for (const sx of [-1, 1]) mesh(HI.cyl, caneMat(SCALE.doorHeight), F, sx * 2.38, SCALE.doorHeight / 2 + 0.05, 0.34, 0.26, SCALE.doorHeight, 0.26);
  mesh(HI.cyl, swirlMat, F, 0, 7.05, 0.32, 1.3, 0.08, 1.3).rotation.x = Math.PI / 2;

  // ---- Shuttered windows down both sides ----
  for (const z of [-12.5, -20.5, -35, -43]) { sideWindow(g, -20.25, z, -Math.PI / 2); sideWindow(g, 20.25, z, Math.PI / 2); }
  sideWindow(g, 20.25, -5, Math.PI / 2);

  // ---- Roof: candy-cane railing round the bakery deck, a giant cupcake ----
  const rail = caneMat(1.1);
  const post = (x, z) => { mesh(HI.cyl, rail, R, x, 8.95, z, 0.16, 1.1, 0.16); mesh(HI.sphere, K.white, R, x, 9.55, z, 0.12, 0.12, 0.12); };
  for (let z = -28; z >= -49.6; z -= 2.4) for (const sx of [-1, 1]) post(sx * 19.9, z);
  for (let x = -19.9; x <= 19.91; x += 2.49) post(x, -50.1);
  for (const sx of [-1, 1]) roll(R, 'z', sx * 19.9, 9.45, -38.9, 21.6, 0.06, K.pink);
  roll(R, 'x', 0, 9.45, -50.1, 39.8, 0.06, K.pink);
  cupcake(R, -9, 8.4, -40, 2.7);

  // ---- Shop floor: medallion, border ribbon, wall panelling, crown details, pendants ----
  mesh(new THREE.CircleGeometry(2.6, 64), swirlMat, g, 0, 0.306, -13.5).rotation.x = -Math.PI / 2;
  const ribbon = mat('#f2b6c4', 0.5, { polygonOffset: true, polygonOffsetFactor: -1 });
  for (const sx of [-1, 1]) cube(g, sx * 18.9, 0.302, -14, 0.3, 0.01, 26.2, ribbon, false);
  for (const z of [-1.1, -26.9]) cube(g, 0, 0.302, z, 38.1, 0.01, 0.3, ribbon, false);
  // Raised panels and a chair rail on the rose wainscot; white baseboards.
  for (const sx of [-1, 1]) {
    for (let z = -1.3; z > -27.3; z -= 1.55) panelFrame(g, 'z', sx * 19.7, z, 1.0, 1.25, 0.95, -sx * 0.03, K.white);
    cube(g, sx * 19.66, 1.73, -14, 0.1, 0.1, 27.5, K.white, false);
    cube(g, sx * 19.68, 0.42, -14, 0.08, 0.24, 27.5, K.white, false);
    for (let x = sx * 5.9; Math.abs(x) < 19.3; x += sx * 1.55) panelFrame(g, 'x', -27.77, x, 1.0, 1.25, 0.95, 0.03, K.white);
    cube(g, sx * 12.4, 1.73, -27.72, 14.7, 0.1, 0.1, K.white, false);
    cube(g, sx * 12.4, 0.42, -27.74, 14.7, 0.24, 0.08, K.white, false);
    // A row of dentils under the crown band.
    for (let z = -0.6; z > -27.5; z -= 0.42) inst(g, boxG, K.white, sx * 19.66, 7.6, z, 0.1, 0.16, 0.2);
    for (let x = sx * 5.3; Math.abs(x) < 19.6; x += sx * 0.42) inst(g, boxG, K.white, x, 7.6, -27.74, 0.2, 0.16, 0.1);
  }
  for (const [x, z] of [[-9, -9], [9, -10.5], [-9, -18.5], [9, -18.5], [0, -13.5]]) pendant(g, x, z);
  // Fancier shelves, skirted tables and a dressed-up checkout.
  for (const [x, z, len, rot] of [[-19.15, -14, 8, Math.PI / 2], [-19.15, -23.2, 8, Math.PI / 2], [19.15, -21, 8, -Math.PI / 2], [-12.5, -27.2, 7, 0], [12.5, -27.2, 7, 0]]) dressShelf(g, x, z, len, rot, K.wood, K.gold);
  for (const [x, z] of [[-9, -9], [-9, -18.5], [9, -18.5]]) skirtTable(g, x, z, 4.4, 2.2);
  for (const zf of [-6.75, -8.25]) {
    const out = zf > -7.5 ? 0.03 : -0.03;
    for (let i = 0; i < 4; i++) panelFrame(g, 'x', zf, 9.5 + i * 2, 0.95, 1.5, 0.72, out, K.gold);
  }
  for (const x of [8.45, 16.55]) for (const z of [-6.7, -8.3]) { mesh(HI.cyl, caneMat(1.3), g, x, 0.95, z, 0.2, 1.3, 0.2); mesh(HI.sphere, K.white, g, x, 1.66, z, 0.12, 0.12, 0.12); }

  // ---- Bakery: backsplash, cabinets, range hood, pot rack, pendants, mixer and a cake ----
  const splash = (x, zc, len) => cube(g, x, 2.75, zc, 0.05, 2.3, len, brickMaterial('#f9fdfd', '#bcdcdc', len, 2.3), false);
  splash(-19.68, -39.5, 15); splash(19.68, -36.5, 9);
  for (const [x, zc, len] of [[-19.66, -39.5, 15], [19.66, -36.5, 9]]) cube(g, x, 3.95, zc, 0.1, 0.12, len, K.teal, false);
  cabinetFront(g, 'z', -18.15, 0.03, -46.7, -32.3, K.white);
  cabinetFront(g, 'z', 18.15, -0.03, -40.7, -32.3, K.white);
  cabinetFront(g, 'x', -35.0, 0.03, -4.3, 4.3, K.white);
  cabinetFront(g, 'x', -37.4, -0.03, -4.3, 4.3, K.white);
  // Range hood over the oven.
  const hood = new THREE.Group(); hood.position.set(18.75, 0, -30.3); g.add(hood);
  const hoodShape = new THREE.CylinderGeometry(0.55, 1.6, 1.2, 4, 1); hoodShape.rotateY(Math.PI / 4);
  mesh(hoodShape, K.steel, hood, -0.1, 5.7, 0, 1.25, 1, 2.1);
  cube(hood, 0, 5.08, 0, 2.2, 0.08, 3.3, K.steel);
  cube(hood, 0.2, 7.0, 0, 0.8, 1.9, 1.0, K.steel);
  cube(hood, -1.02, 5.16, 0, 0.04, 0.1, 3.0, K.copper, false);
  // Copper pots on a wall rail above the canister shelves (out of the camera's way).
  roll(g, 'z', -19.3, 7.35, -39.5, 13, 0.06, K.brass);
  for (const z of [-45.8, -33.2]) cube(g, -19.55, 7.35, z, 0.4, 0.12, 0.12, K.brass);
  [[-44.5, 0.75], [-42.2, 0.6], [-39.8, 0.85], [-37.3, 0.62], [-34.9, 0.72]].forEach(([z, s]) => {
    mesh(HI.torus, K.copper, g, -19.3, 7.25, z, 0.08, 0.08, 0.08).rotation.y = Math.PI / 2;
    mesh(HI.smallCyl, K.copper, g, -19.3, 7.12 - 0.1 * s, z, 0.03, 0.22, 0.03);
    mesh(HI.pot, K.copper, g, -19.25, 6.95 - 0.42 * s, z, s * 0.6, s * 0.6, s * 0.6).material.side = THREE.DoubleSide;
  });
  for (const [x, z] of [[-9, -40], [9, -40], [-9, -32.5], [9, -32.5]]) pendant(g, x, z, { y: 7.1, shade: K.teal });
  standMixer(g, -18.95, 0.3 + SCALE.counter, -34.2, Math.PI / 2);
  layerCake(g, 18.9, 0.3 + SCALE.counter, -33.1);
}


// ---------------------------------------------------------------------------
// Polish: reflections, glossy candy, stucco walls and a warm glow after dark.
// ---------------------------------------------------------------------------
// Soft plaster noise (light greys, so it multiplies the wall colour without darkening it).
export const stuccoMap = (() => {
  const t = canvasTex(256, (ctx, S) => {
    ctx.fillStyle = '#f4f4f4'; ctx.fillRect(0, 0, S, S);
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 1400; i++) {
      const x = r() * S, y = r() * S, rad = 1 + r() * 5, v = 225 + Math.floor(r() * 30);
      ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, rad, 0, Math.PI * 2); ctx.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); return t;
})();

// Give the shop's materials a studio reflection so metal, glass, glaze and candy catch light.
// Shiny and metal surfaces reflect more; matte ones barely at all.
export function polishMaterials(root, envMap) {
  const seen = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || seen.has(m) || !m.isMeshStandardMaterial) continue;
      seen.add(m);
      m.envMap = envMap;
      m.envMapIntensity = m.metalness > 0.25 ? 0.9 + (1 - m.roughness) * 0.6 : 0.08 + (1 - m.roughness) * 0.22;
      m.needsUpdate = true;
    }
  });
}

// Hard-candy and icing finishes (clearcoat) for the pieces that should look edible.
for (const key of ['frosting', 'cherry', 'pink', 'deep', 'shutter']) {
  const old = K[key];
  const glossy = new THREE.MeshPhysicalMaterial({ color: old.color, roughness: old.roughness, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  K[key] = glossy;
}

// Windows and pendant globes glow brighter as night falls (n: 0 day → 1 night).
export function candyShopGlow(n) {
  K.windowGlass.emissiveIntensity = 0.22 + n * 0.9;
  K.glowGlass.emissiveIntensity = 0.55 + n * 0.8;
  K.bulb.emissiveIntensity = 0.9 + n * 0.8;
}
