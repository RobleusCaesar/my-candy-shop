import * as THREE from 'three';
import './style.css';
import * as Econ from './economy.js';
import { renderHud, toast, floatCoins, SOUNDS } from './hud.js';

/*
 * My Candy Shop — Sugarbell Lane (wireframe pass)
 *
 * One continuous town: every interior physically sits inside its building, so the
 * player (and, next sprint, customers) simply walk through the doors. Doors open
 * on their own as you approach; E stays free for game interactions.
 *
 * Layout (top-down, -z is north):
 *   Sugarbell Lane runs north–south along x = 0 and ends at the candy shop forecourt.
 *   Maple Street crosses it at z = 12.
 *   East of the lane: Sugar & Spice (ingredients), then the park south of Maple St.
 *   West of the lane: Flowers, Post Office, Books (facades only for now).
 *
 * Press G in game to show collision boxes drawn at hero height.
 */

// ---------------------------------------------------------------------------
// Scale guide. The hero is ~3.1 units tall (1 unit ≈ 0.55 m), so everything is
// sized against that. Use these when adding machines, displays and customers.
// ---------------------------------------------------------------------------
export const SCALE = {
  hero: 3.1,          // top of the character's head
  heroRadius: 0.5,    // collision radius used for walking
  doorWidth: 4.0,     // clear opening for shop doors (two people can pass)
  doorHeight: 4.8,
  wallHeight: 8,
  counter: 1.25,      // checkout and work counters (about waist height on the hero)
  table: 1.1,         // candy display tables
  shelfDepth: 1.1,
  shelfTop: 3.8,      // highest shelf board the hero can plausibly reach
  aisleMin: 3.5,      // keep walkways at least this wide
};

const root = document.querySelector('#game');
const prompt = document.querySelector('#interaction');
const locationChip = document.querySelector('#location');
const error = document.querySelector('#error');

if (!window.WebGLRenderingContext) {
  error.hidden = false;
  error.textContent = 'This browser does not support WebGL, which this little 3D world needs.';
  throw new Error('WebGL is not available');
}

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.domElement.setAttribute('aria-label', 'Sugarbell Lane. Use W A S D or arrow keys to walk and drag to look around.');
root.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9def4');
scene.fog = new THREE.Fog('#c4e5ee', 85, 210);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 320);
scene.add(new THREE.HemisphereLight('#eafaff', '#7c8b5a', 2.0));
const sun = new THREE.DirectionalLight('#fff4d6', 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 140 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#c6e5ff', 0.7);
fill.position.set(30, 20, -30);
scene.add(fill);

// ---------------------------------------------------------------------------
// Materials and primitive helpers
// ---------------------------------------------------------------------------
const mat = (color, roughness = 0.88, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const M = {
  grass: mat('#8dbb70'), lawn: mat('#9cc97a'), road: mat('#7a7d7b'), line: mat('#f2ecdc'), curb: mat('#cfc4ae'),
  pink: mat('#e87991'), deepPink: mat('#c95676'), blush: mat('#f6b8c6'), peach: mat('#f7d9c0'), cream: mat('#fff0d7'),
  white: mat('#fffaf0'), gold: mat('#e5ad55', 0.5, { metalness: 0.18 }), dark: mat('#4c5150'), wood: mat('#986c50'),
  darkWood: mat('#6e4c3a'), leaf: mat('#50865c'), leaf2: mat('#78a969'), hedge: mat('#5f9a5f'), soil: mat('#795847'),
  stone: mat('#d8cdb7'), water: mat('#8fd3e6', 0.15, { metalness: 0.1 }), red: mat('#cf735c'), mint: mat('#a9c9ae'),
  blue: mat('#87b7cf'), roof: mat('#815e55'),
  glass: new THREE.MeshStandardMaterial({ color: '#bfe6f0', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
};
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const sphereGeo = new THREE.SphereGeometry(1, 16, 12);
const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
const capsuleGeo = new THREE.CapsuleGeometry(0.5, 1, 5, 10);
const domeGeo = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
const coneGeo = new THREE.ConeGeometry(1, 1, 18);

function mesh(geometry, material, parent, x, y, z, sx = 1, sy = 1, sz = 1, cast = true) {
  const o = new THREE.Mesh(geometry, material);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = cast; o.receiveShadow = true;
  parent.add(o); return o;
}
const cube = (parent, x, y, z, sx, sy, sz, material, cast = true) => mesh(boxGeo, material, parent, x, y, z, sx, sy, sz, cast);
const ball = (parent, x, y, z, sx, sy, sz, material) => mesh(sphereGeo, material, parent, x, y, z, sx, sy, sz);

// Canvas text sign; the canvas keeps the plane's aspect so text is never squashed.
function label(parent, text, x, y, z, width, height, bg, fg, weight = 800, family = '"DM Sans", Arial') {
  const W = 1024, H = Math.max(64, Math.round(W * height / width));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(6, 6, W - 12, H - 12, Math.min(H * 0.22, 40)); ctx.fill(); }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = H * 0.58; ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > W * 0.9) { size *= 0.94; ctx.font = `${weight} ${size}px ${family}`; }
  ctx.fillText(text, W / 2, H / 2 + size * 0.04);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  m.position.set(x, y, z); parent.add(m); return m;
}

// Tiled surface textures (floors, pavers). `cell` is the tile size in world units.
function tileMaterial(a, b, w, d, cell, { grout = null, roughness = 0.75 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = a; ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = b; ctx.fillRect(64, 0, 64, 64); ctx.fillRect(0, 64, 64, 64);
  if (grout) { ctx.strokeStyle = grout; ctx.lineWidth = 3; for (const p of [1.5, 64]) { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 128); ctx.moveTo(0, p); ctx.lineTo(128, p); ctx.stroke(); } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / (cell * 2), d / (cell * 2)); tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness });
}
const paver = (w, d) => tileMaterial('#e6dbc6', '#dccfb8', w, d, 1.5, { grout: '#c8baa0' });

// Small deterministic random so the town looks the same on every load.
let seed = 20261129;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------------------------------------------------------------------------
// World registries: collisions, walkable heights, rooms, doors.
// ---------------------------------------------------------------------------
const world = new THREE.Group(); scene.add(world);
const colliders = [];   // {x,z,w,d} world-space boxes the hero cannot enter
const raised = [];      // walkable surfaces above the grass: {x,z,w,d,y} or {x,z,r,y}
const rooms = [];       // interiors: when the hero is inside, that building's roof and facade hide
const doors = [];       // automatic doors
const wallMeshes = [];  // used to keep the camera from clipping through walls

const block = (x, z, w, d) => colliders.push({ x, z, w, d });
function slab(x, z, w, d, top, material) { // world-space raised surface (sidewalks, paths)
  cube(world, x, top - 0.13, z, w, 0.26, d, material, false);
  raised.push({ x, z, w, d, y: top });
}

// A building site with its own local frame: the front faces local +z.
class Site {
  constructor(x, z, rot = 0) {
    Object.assign(this, { x, z, rot, c: Math.cos(rot), s: Math.sin(rot) });
    this.g = new THREE.Group(); this.g.position.set(x, 0, z); this.g.rotation.y = rot; world.add(this.g);
    this.roof = new THREE.Group(); this.facade = new THREE.Group(); this.walls = new THREE.Group();
    this.g.add(this.roof, this.facade, this.walls);
  }
  toWorld(lx, lz) { return { x: this.x + lx * this.c + lz * this.s, z: this.z - lx * this.s + lz * this.c }; }
  rect(lx, lz, w, d) { const p = this.toWorld(lx, lz), swap = Math.abs(this.s) > 0.5; return { x: p.x, z: p.z, w: swap ? d : w, d: swap ? w : d }; }
  box(x, y, z, w, h, d, material, { solid = false, parent = this.g, cast = true } = {}) {
    const m = cube(parent, x, y, z, w, h, d, material, cast);
    if (solid) colliders.push(this.rect(x, z, w, d));
    return m;
  }
  solid(x, z, w, d) { colliders.push(this.rect(x, z, w, d)); }
  floor(x, z, w, d, top, material) { this.box(x, top - 0.15, z, w, 0.3, d, material, { cast: false }); raised.push({ ...this.rect(x, z, w, d), y: top }); }
  room(name, x, z, w, d) { rooms.push({ name, site: this, ...this.rect(x, z, w, d) }); }

  // A straight wall along local x ('x') or z ('z') with door and window openings.
  // openings: [{c, w, y0, y1}] — c is the centre along the wall; y0 = 0 makes a doorway.
  wall(axis, at, from, to, h, t, material, openings = [], parent = this.walls) {
    const seg = (a, b, y0, y1, solid) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const c = (a + b) / 2, len = b - a, cy = (y0 + y1) / 2, hh = y1 - y0;
      const m = axis === 'x' ? this.box(c, cy, at, len, hh, t, material, { solid, parent }) : this.box(at, cy, c, t, hh, len, material, { solid, parent });
      wallMeshes.push(m);
    };
    let cur = from;
    for (const o of [...openings].sort((p, q) => p.c - q.c)) {
      const a = o.c - o.w / 2, b = o.c + o.w / 2;
      seg(cur, a, 0, h, true);
      if (o.y0 > 0) { seg(a, b, 0, o.y0, true); this.pane(axis, at, o.c, o.w, o.y0, o.y1, t, parent); }
      seg(a, b, o.y1, h, false);
      cur = b;
    }
    seg(cur, to, 0, h, true);
  }
  pane(axis, at, c, w, y0, y1, t, parent) {
    const put = (along, y, across, lw, lh, ld, m) => axis === 'x' ? this.box(along, y, at + across, lw, lh, ld, m, { parent, cast: false }) : this.box(at + across, y, along, ld, lh, lw, m, { parent, cast: false });
    put(c, (y0 + y1) / 2, 0, w, y1 - y0, 0.06, M.glass);
    for (const side of [-1, 1]) {
      put(c, y1 - 0.08, side * (t / 2 + 0.03), w + 0.2, 0.16, 0.08, M.white);            // header
      put(c, y0 + 0.06, side * (t / 2 + 0.06), w + 0.3, 0.14, 0.16, M.white);           // sill
      put(c - w / 2 + 0.06, (y0 + y1) / 2, side * (t / 2 + 0.03), 0.14, y1 - y0, 0.08, M.white);
      put(c + w / 2 - 0.06, (y0 + y1) / 2, side * (t / 2 + 0.03), 0.14, y1 - y0, 0.08, M.white);
      if (w > 3) put(c, (y0 + y1) / 2, side * (t / 2 + 0.03), 0.1, y1 - y0, 0.06, M.white); // mullion
    }
  }
  // Automatic double door set in a wall along local x at z; the leaves swing inward.
  door(x, z, w, h, frameMat, leafMat, parent = this.facade) {
    const pivots = [];
    for (const side of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(x + side * w / 2, 0, z); parent.add(g);
      const lw = w / 2, cx = -side * lw / 2;
      cube(g, cx, h / 2, 0, lw - 0.04, h, 0.16, frameMat);
      cube(g, cx, h / 2, 0.06, lw - 0.36, h - 0.4, 0.08, leafMat);
      cube(g, cx, h * 0.66, 0.11, lw - 0.6, h * 0.42, 0.04, M.glass, false);
      ball(g, -side * (lw - 0.28), h * 0.46, 0.16, 0.09, 0.09, 0.09, M.gold);
      pivots.push({ g, open: side < 0 ? 1.45 : -1.45 });
    }
    doors.push({ pivots, ...this.toWorld(x, z), t: 0 });
  }
}

// Pitched roof with gable ends; ridge runs along local x.
function quad(parent, pts, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function gableRoof(parent, cz, w, d, eave, rise, roofMat, endMat, overhang = 0.7) {
  const hw = w / 2 + overhang, hd = d / 2 + overhang, top = eave + rise;
  const rm = roofMat.clone(); rm.side = THREE.DoubleSide;
  const em = endMat.clone(); em.side = THREE.DoubleSide;
  quad(parent, [[-hw, eave, cz + hd], [hw, eave, cz + hd], [hw, top, cz], [-hw, top, cz]], rm);
  quad(parent, [[-hw, top, cz], [hw, top, cz], [hw, eave, cz - hd], [-hw, eave, cz - hd]], rm);
  for (const x of [-w / 2, w / 2]) quad(parent, [[x, eave, cz + d / 2], [x, top, cz], [x, eave, cz - d / 2]], em);
  cube(parent, 0, top + 0.08, cz, w + overhang * 2 + 0.1, 0.18, 0.3, roofMat);
}

// Interior furniture, all built in a site's local frame. rot is 0 or ±π/2.
function shelfUnit(site, x, z, len, rot, frame, board, trim) {
  const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = rot; site.g.add(g);
  const D = SCALE.shelfDepth;
  for (const sx of [-len / 2 + 0.09, len / 2 - 0.09]) cube(g, sx, SCALE.shelfTop / 2, 0, 0.18, SCALE.shelfTop, D, frame);
  cube(g, 0, SCALE.shelfTop / 2, -D / 2 + 0.05, len, SCALE.shelfTop, 0.1, frame);
  for (const y of [0.25, 1.15, 2.05, 2.95, SCALE.shelfTop - 0.05]) {
    cube(g, 0, y, 0.02, len - 0.2, 0.1, D - 0.1, board);
    if (trim && y > 0.3) cube(g, 0, y + 0.08, D / 2 - 0.04, len - 0.2, 0.08, 0.06, trim, false);
  }
  const turned = Math.abs(Math.sin(rot)) > 0.5;
  site.solid(x, z, turned ? D : len, turned ? len : D);
  return g;
}
function counter(site, x, z, w, d, body, top, { kick = null } = {}) {
  site.box(x, 0.3 + (SCALE.counter - 0.1) / 2, z, w, SCALE.counter - 0.1, d, body, { solid: true });
  site.box(x, 0.3 + SCALE.counter - 0.05, z, w + 0.14, 0.1, d + 0.14, top);
  if (kick) site.box(x, 0.38, z, w - 0.1, 0.16, d + 0.02, kick, { cast: false });
}
function table(site, x, z, w, d, legs, top) {
  for (const dx of [-w / 2 + 0.2, w / 2 - 0.2]) for (const dz of [-d / 2 + 0.2, d / 2 - 0.2]) site.box(x + dx, 0.3 + (SCALE.table - 0.12) / 2, z + dz, 0.16, SCALE.table - 0.12, 0.16, legs);
  site.box(x, 0.3 + SCALE.table - 0.06, z, w, 0.12, d, top);
  site.box(x, 0.3 + 0.35, z, w - 0.4, 0.06, d - 0.4, legs);
  site.solid(x, z, w, d);
}
// Floor marking for spots reserved for next sprint's machines and displays.
function reservedSpot(site, x, z, w, d, text, color = '#e6b74f') {
  const m = mat(color, 0.6);
  site.box(x, 0.31, z, w, 0.02, d, mat('#fff6dc', 0.7), { cast: false });
  for (const [px, pz, pw, pd] of [[x, z - d / 2, w, 0.14], [x, z + d / 2, w, 0.14], [x - w / 2, z, 0.14, d], [x + w / 2, z, 0.14, d]]) site.box(px, 0.325, pz, pw, 0.02, pd, m, { cast: false });
  const l = label(site.g, text, x, 0.34, z + d / 2 - 0.55, Math.min(w - 0.4, 4.2), 0.6, null, color, 800);
  l.rotation.x = -Math.PI / 2;
}
function awning(parent, x, y, z, w, depth, a, b, stripes) {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const m = i % 2 ? b : a;
    const s = cube(parent, x - w / 2 + sw * (i + 0.5), y, z + depth / 2 - 0.1, sw, 0.12, depth, m);
    s.rotation.x = 0.32;
    const f = mesh(cylGeo, m, parent, x - w / 2 + sw * (i + 0.5), y - depth * 0.32 - 0.12, z + depth * 0.95, sw * 0.5, 0.2, sw * 0.5);
    f.rotation.z = Math.PI / 2; f.scale.set(sw / 2, sw, sw / 2);
  }
}
function lantern(parent, x, y, z) {
  cube(parent, x, y + 0.55, z - 0.15, 0.12, 0.12, 0.5, M.dark);
  mesh(cylGeo, M.dark, parent, x, y + 0.36, z + 0.05, 0.36, 0.08, 0.36);
  mesh(cylGeo, mat('#ffe1a0', 0.3, { emissive: '#ffcf7a', emissiveIntensity: 0.6 }), parent, x, y, z + 0.05, 0.28, 0.6, 0.28);
  mesh(cylGeo, M.dark, parent, x, y - 0.33, z + 0.05, 0.32, 0.07, 0.32);
}

// ---------------------------------------------------------------------------
// Detailed flowers, batched into a few instanced meshes.
// ---------------------------------------------------------------------------
const flowerBatches = { stem: [], leaf: [], petal: [], center: [] };
const dummy = new THREE.Object3D();
const pushPart = (list, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, color) => {
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  list.push({ m: dummy.matrix.clone(), color });
};
const PALETTES = {
  candy: ['#f37c9c', '#ffd166', '#fffaf0', '#c98bdb', '#ff9f80'],
  pink: ['#f37c9c', '#f9a8c0', '#fffaf0'],
  sunny: ['#ffd166', '#ff9f80', '#fffaf0'],
  cool: ['#c98bdb', '#8fb8ff', '#fffaf0'],
};
function flower(x, z, color, s = 1, base = 0) {
  const h = (0.55 + rand() * 0.35) * s;
  pushPart(flowerBatches.stem, x, base + h / 2, z, 0.045 * s, h, 0.045 * s);
  const ry = rand() * Math.PI * 2;
  for (const side of [-1, 1]) pushPart(flowerBatches.leaf, x + Math.cos(ry) * side * 0.11 * s, base + h * 0.38, z + Math.sin(ry) * side * 0.11 * s, 0.15 * s, 0.035 * s, 0.07 * s, -ry, 0, side * 0.5);
  const petals = 5 + (rand() < 0.4 ? 1 : 0);
  for (let i = 0; i < petals; i++) {
    const a = ry + i * Math.PI * 2 / petals;
    pushPart(flowerBatches.petal, x + Math.cos(a) * 0.12 * s, base + h + 0.02 * s, z + Math.sin(a) * 0.12 * s, 0.12 * s, 0.035 * s, 0.075 * s, -a, 0, 0.25, color);
  }
  pushPart(flowerBatches.center, x, base + h + 0.05 * s, z, 0.065 * s, 0.05 * s, 0.065 * s);
}
function flowerBed(x, z, w, d, palette, { edge = M.stone, solid = true, density = 2.4 } = {}) {
  cube(world, x, 0.12, z, w, 0.24, d, edge, false);
  cube(world, x, 0.2, z, w - 0.3, 0.12, d - 0.3, M.soil, false);
  const nx = Math.max(1, Math.round((w - 0.5) * density)), nz = Math.max(1, Math.round((d - 0.5) * density));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const fx = x - (w - 0.6) / 2 + (i + 0.5) * (w - 0.6) / nx + (rand() - 0.5) * 0.18;
    const fz = z - (d - 0.6) / 2 + (j + 0.5) * (d - 0.6) / nz + (rand() - 0.5) * 0.18;
    flower(fx, fz, palette[Math.floor(rand() * palette.length)], 0.9 + rand() * 0.35, 0.26);
  }
  if (solid) block(x, z, w, d);
}
function flowerCircle(x, z, r, palette) {
  mesh(cylGeo, M.stone, world, x, 0.25, z, r * 2, 0.5, r * 2, false);
  mesh(cylGeo, M.soil, world, x, 0.4, z, r * 2 - 0.4, 0.22, r * 2 - 0.4, false);
  for (let ring = 0; ring < 4; ring++) {
    const rr = (r - 0.45) * (ring + 0.5) / 4, n = Math.max(4, Math.round(rr * 7));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ring; flower(x + Math.cos(a) * rr, z + Math.sin(a) * rr, palette[(i + ring) % palette.length], 1.05, 0.5); }
  }
  block(x, z, r * 1.8, r * 1.8);
}
function buildFlowers() {
  const make = (list, geometry, material, colored) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((p, i) => { im.setMatrixAt(i, p.m); if (colored) im.setColorAt(i, new THREE.Color(p.color)); });
    im.castShadow = true; im.receiveShadow = true; world.add(im);
  };
  make(flowerBatches.stem, cylGeo, mat('#4f8a4d'));
  make(flowerBatches.leaf, sphereGeo, mat('#69a45a'));
  make(flowerBatches.petal, sphereGeo, mat('#ffffff', 0.7), true);
  make(flowerBatches.center, sphereGeo, mat('#f2b33d', 0.6));
}

// ---------------------------------------------------------------------------
// Ground, roads and sidewalks
// ---------------------------------------------------------------------------
cube(world, 0, -0.3, -20, 260, 0.6, 260, M.grass, false);
// Sugarbell Lane (north–south) and Maple Street (east–west).
cube(world, 0, -0.02, 20, 17, 0.1, 104, M.road, false);       // x ∈ [-8.5, 8.5], z ∈ [-32, 72]
cube(world, 0, -0.019, 12, 150, 0.1, 15, M.road, false);       // z ∈ [4.5, 19.5]
for (let z = -28; z < 72; z += 6) if (z < 0 || z > 24) cube(world, 0, 0.035, z, 0.2, 0.012, 2.6, M.line, false);
for (let x = 16; x < 76; x += 6) for (const sx of [-1, 1]) cube(world, sx * x, 0.035, 12, 2.6, 0.012, 0.2, M.line, false);
// Crosswalks on all four sides of the intersection.
for (const z of [2.25, 21.75]) for (let x = -7.2; x <= 7.3; x += 1.6) cube(world, x, 0.036, z, 0.75, 0.012, 3.3, M.line, false);
for (const x of [-10.75, 10.75]) for (let z = 5.6; z <= 18.5; z += 1.6) cube(world, x, 0.036, z, 3.3, 0.012, 0.75, M.line, false);
// Sidewalks: continuous along both sides of both streets, raised on a curb.
const SW = 0.2;
for (const sx of [-1, 1]) {
  slab(sx * 10.75, -13.75, 4.5, 36.5, SW, paver(4.5, 36.5));   // z ∈ [-32, 4.5]
  slab(sx * 10.75, 45.75, 4.5, 52.5, SW, paver(4.5, 52.5));    // z ∈ [19.5, 72]
  slab(sx * 44, 2.25, 62, 4.5, SW, paver(62, 4.5));             // Maple St north side
  slab(sx * 44, 21.75, 62, 4.5, SW, paver(62, 4.5));            // Maple St south side
}
// Curb edges where sidewalks meet the road.
for (const sx of [-1, 1]) {
  cube(world, sx * 8.56, 0.11, -13.75, 0.14, 0.22, 36.5, M.curb, false);
  cube(world, sx * 8.56, 0.11, 45.75, 0.14, 0.22, 52.5, M.curb, false);
  cube(world, sx * 44, 0.11, 4.44, 62, 0.22, 0.14, M.curb, false);
  cube(world, sx * 44, 0.11, 19.56, 62, 0.22, 0.14, M.curb, false);
}
// Candy shop forecourt where the lane ends.
slab(0, -39, 52, 14, SW, tileMaterial('#f1e2cf', '#ead2c0', 52, 14, 2, { grout: '#d8c1ad' }));
cube(world, 0, 0.11, -32.07, 17, 0.22, 0.14, M.curb, false);

// Distant hills soften the horizon on every side.
for (let i = 0; i < 18; i++) {
  const a = i / 18 * Math.PI * 2, r = 135 + (i * 37 % 19);
  const h = 14 + (i * 7 % 11);
  const hill = ball(world, Math.cos(a) * r, h * 0.3, -20 + Math.sin(a) * r, 22, h, 16, i % 2 ? M.leaf : M.lawn);
  hill.castShadow = false;
}

// ---------------------------------------------------------------------------
// My Candy Shop — the main building at the end of the lane.
// Local frame: front wall at z = 0, shop floor z ∈ [-28, 0], bakery z ∈ [-50, -28].
// ---------------------------------------------------------------------------
const candy = new Site(0, -46, 0);
const C = {
  wall: mat('#f7d9c0'), inner: mat('#fff3e4'), rose: mat('#e7a1b2'), trim: mat('#d97393'), frosting: mat('#f49ab2', 0.6),
  wood: mat('#9a6a4c'), shelf: mat('#b3866a'), top: mat('#f5e6d3', 0.45), gold: mat('#e2b65e', 0.42, { metalness: 0.2 }),
  blueWall: mat('#6bbcc6'), blueTrim: mat('#2f8794'), steel: mat('#dfe8e6', 0.32, { metalness: 0.3 }),
};
candy.floor(0, -13.875, 40.5, 28.25, 0.3, tileMaterial('#f7e7d6', '#f1c9d1', 40.5, 28.25, 2, { grout: '#e5c8bd' }));
candy.floor(0, -39.125, 40.5, 22.25, 0.3, tileMaterial('#eef6f3', '#cfe9ea', 40.5, 22.25, 1.5, { grout: '#a9cdd0' }));
candy.room('My Candy Shop', 0, -14, 39.5, 27.6);
candy.room('Bakery', 0, -39, 39.5, 21.6);

// Front wall with a wide double door and two big display windows (hidden while inside).
candy.wall('x', 0, -20.25, 20.25, SCALE.wallHeight, 0.5, C.wall, [
  { c: 0, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 },
  { c: -11.5, w: 10, y0: 1.3, y1: 5.6 }, { c: 11.5, w: 10, y0: 1.3, y1: 5.6 },
], candy.facade);
candy.door(0, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, C.trim, C.frosting);
// Side walls (with windows into the shop floor), back wall and the bakery partition.
candy.wall('z', -20, -50.25, 0, SCALE.wallHeight, 0.5, C.wall, [{ c: -5, w: 5, y0: 1.8, y1: 5.4 }]);
candy.wall('z', 20, -50.25, 0, SCALE.wallHeight, 0.5, C.wall);
candy.wall('x', -50, -20.25, 20.25, SCALE.wallHeight, 0.5, C.wall);
candy.wall('x', -28, -19.75, 19.75, SCALE.wallHeight, 0.4, C.inner, [{ c: 0, w: 10, y0: 0, y1: 6 }]);

// Facade dressing: pastel plinth, pilasters, awnings, lanterns, parapet sign and frosting.
const F = candy.facade;
const pastel = ['#f9b4c6', '#ffe0a3', '#bfe6d9', '#c9d8f7', '#e5c6f0'].map(c => mat(c, 0.7));
for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) cube(F, sx * (7.5 + i * 2), 0.65, 0.3, 1.9, 1.3, 0.1, pastel[i], false);
for (const x of [-16.9, -6.1, -2.5, 2.5, 6.1, 16.9]) cube(F, x, SCALE.wallHeight / 2, 0.32, 0.55, SCALE.wallHeight, 0.18, C.trim);
for (const x of [-11.5, 11.5]) awning(F, x, 6.15, 0.35, 10.6, 1.9, M.pink, M.white, 12);
awning(F, 0, 5.55, 0.35, 5.2, 1.4, M.pink, M.white, 6);
for (const x of [-3.4, 3.4]) lantern(F, x, 3.6, 0.5);
cube(F, 0, 9.3, 0, 41, 2.6, 0.5, C.wall);                 // parapet
cube(F, 0, 8.05, 0.3, 41, 0.3, 0.2, C.trim);
cube(F, 0, 10.65, 0.28, 41.2, 0.25, 0.25, C.trim);
cube(F, 0, 9.3, 0.3, 19, 2.25, 0.14, M.white);
label(F, 'MY CANDY SHOP', 0, 9.3, 0.4, 18.2, 2.0, null, '#c2456b', 900, '"Playfair Display", Georgia, serif');
for (let x = -20; x <= 20.01; x += 1.25) { // frosting drips along the parapet
  const big = Math.round(x / 1.25) % 2 === 0;
  ball(F, x, 10.75, 0.25, 0.75, big ? 0.5 : 0.35, 0.4, C.frosting);
  if (big) ball(F, x, 10.25, 0.38, 0.22, 0.4, 0.2, C.frosting);
}
// Ice-cream-cone turrets frame the front corners.
for (const sx of [-1, 1]) {
  const x = sx * 21.1;
  mesh(cylGeo, C.wall, F, x, 5.8, -0.4, 3.2, 11.6, 3.2);
  for (const y of [1.2, 8.1, 11.6]) mesh(cylGeo, C.trim, F, x, y, -0.4, 3.45, 0.3, 3.45);
  ball(F, x, 12.2, -0.4, 1.9, 1.1, 1.9, C.frosting);
  const cone = mesh(coneGeo, mat('#e8b877'), F, x, 14.0, -0.4, 1.5, 2.6, 1.5); cone.rotation.x = Math.PI;
  ball(F, x, 15.6, -0.4, 1.35, 1.2, 1.35, M.blush);
  ball(F, x, 16.75, -0.4, 0.28, 0.28, 0.28, M.red);
  candy.solid(x, -0.4, 3.3, 3.3);
}
// Roof: flat deck over everything, a frosted dome over the shop floor, chimney over the bakery.
const R = candy.roof;
cube(R, 0, 8.2, -25, 41.2, 0.4, 51.2, mat('#e98aa3'));
const dome = mesh(domeGeo, mat('#f6a9bd', 0.6), R, 0, 8.35, -14, 15, 7, 12.5);
dome.castShadow = true;
for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; ball(R, Math.sin(a) * 15, 8.5, -14 + Math.cos(a) * 12.5, 1.1, 0.7, 1.1, M.white); }
for (let i = 0; i < 22; i++) {
  const a = rand() * Math.PI * 2, el = 0.25 + rand() * 0.9;
  ball(R, Math.sin(a) * Math.cos(el) * 15, 8.35 + Math.sin(el) * 7, -14 + Math.cos(a) * Math.cos(el) * 12.5, 1.0, 0.35, 0.9, M.white);
}
mesh(cylGeo, M.white, R, 0, 9.1, -1.6, 4.6, 0.2, 4.6).rotation.x = Math.PI / 2 - 0.25;
mesh(cylGeo, M.glass, R, 0, 9.1, -1.5, 3.9, 0.22, 3.9).rotation.x = Math.PI / 2 - 0.25;
cube(R, 12, 10, -42, 2.4, 4, 2.4, mat('#d9a38a'));
cube(R, 12, 12.1, -42, 2.8, 0.4, 2.8, C.trim);

// Shop floor interior: rose wainscot, empty wall shelves, display tables, checkout.
for (const sx of [-1, 1]) cube(candy.g, sx * 19.72, 1.0, -14, 0.06, 1.4, 27.5, C.rose, false);
cube(candy.g, -12.4, 1.0, -27.77, 14.7, 1.4, 0.06, C.rose, false);
cube(candy.g, 12.4, 1.0, -27.77, 14.7, 1.4, 0.06, C.rose, false);
label(candy.g, 'BAKERY', 0, 6.95, -27.74, 6, 1.4, '#c95676', '#fff7e9');
shelfUnit(candy, -19.15, -14, 8, Math.PI / 2, C.wood, C.shelf, C.gold);
shelfUnit(candy, -19.15, -23.2, 8, Math.PI / 2, C.wood, C.shelf, C.gold);
shelfUnit(candy, 19.15, -21, 8, -Math.PI / 2, C.wood, C.shelf, C.gold);
shelfUnit(candy, -12.5, -27.2, 7, 0, C.wood, C.shelf, C.gold);
shelfUnit(candy, 12.5, -27.2, 7, 0, C.wood, C.shelf, C.gold);
for (const x of [-11.5, 11.5]) counter(candy, x, -0.95, 9.6, 0.9, C.wood, C.top);  // empty window ledges
counter(candy, 12.5, -7.5, 8, 1.5, C.wood, C.top, { kick: C.trim });                    // checkout
cube(candy.g, 19.35, 0.3 + 2, -7.5, 0.6, 4, 8, C.shelf);                              // back bar behind checkout
candy.solid(19.35, -7.5, 0.7, 8);
table(candy, -9, -9, 4.4, 2.2, C.wood, C.top);
table(candy, -9, -18.5, 4.4, 2.2, C.wood, C.top);
table(candy, 9, -18.5, 4.4, 2.2, C.wood, C.top);
for (const [x, z] of [[-9, -14], [9, -14]]) { const p = new THREE.PointLight('#fff0d5', 18, 26, 1.6); p.position.set(x, 7, z); candy.g.add(p); }

// Bakery: turquoise tile, empty counters and shelves, three machine bays along the back.
for (const sx of [-1, 1]) cube(candy.g, sx * 19.72, 4, -39, 0.06, 8, 21.5, C.blueWall, false);
cube(candy.g, 0, 4, -49.72, 39.4, 8, 0.06, C.blueWall, false);
for (const sx of [-1, 1]) cube(candy.g, sx * 12.4, 4, -28.23, 14.7, 8, 0.06, C.blueWall, false);
for (const sx of [-1, 1]) cube(candy.g, sx * 19.72, 0.75, -39, 0.08, 0.9, 21.5, C.blueTrim, false);
counter(candy, -18.95, -39.5, 1.6, 15, C.blueTrim, C.steel);
counter(candy, 18.95, -39.5, 1.6, 15, C.blueTrim, C.steel);
counter(candy, 0, -36.2, 9, 2.4, C.blueTrim, C.steel);
shelfUnit(candy, -14, -49.15, 6, 0, C.blueTrim, C.steel);
shelfUnit(candy, 14, -49.15, 6, 0, C.blueTrim, C.steel);
for (const [x, z] of [[-9, -39], [9, -39]]) { const p = new THREE.PointLight('#f2fbff', 16, 24, 1.6); p.position.set(x, 7, z); candy.g.add(p); }

// Forecourt dressing: twin round flower beds, lamps and benches facing the lane.
flowerCircle(-14, -39, 2.8, PALETTES.candy);
flowerCircle(14, -39, 2.8, PALETTES.candy);

// ---------------------------------------------------------------------------
// Sugar & Spice — ingredient shop on the east side, facing the lane.
// Local frame: front wall z = 0 (world x = 16), interior z ∈ [-16, 0].
// ---------------------------------------------------------------------------
const spice = new Site(16, -15, -Math.PI / 2);
const S = {
  wall: mat('#f0dfba'), inner: mat('#fbf4e6'), mint: mat('#4d8d82'), deepMint: mat('#31685f'), roof: mat('#456b63'),
  trim: mat('#fff2d8'), brick: mat('#c99f78'), wood: mat('#8b5c3f'), shelf: mat('#b08a63'), top: mat('#efe1c5', 0.5),
};
spice.floor(0, -7.875, 20.5, 16.25, 0.3, tileMaterial('#efe6d6', '#e2d9c6', 20.5, 16.25, 1.5, { grout: '#cfc2a8' }));
spice.floor(0, 1.5, 20.5, 3, SW, paver(20.5, 3));   // apron joining the sidewalk to the door
spice.room('Sugar & Spice', 0, -8, 19.5, 15.5);
const SH = 7.5;
spice.wall('x', 0, -10.25, 10.25, SH, 0.5, S.wall, [
  { c: 0, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 },
  { c: -6.3, w: 5.4, y0: 1.4, y1: 5.0 }, { c: 6.3, w: 5.4, y0: 1.4, y1: 5.0 },
], spice.facade);
spice.door(0, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, S.deepMint, S.wood);
spice.wall('z', -10, -16.25, 0, SH, 0.5, S.wall);
spice.wall('z', 10, -16.25, 0, SH, 0.5, S.wall, [{ c: -4.5, w: 3.2, y0: 1.8, y1: 5 }]);
spice.wall('x', -16, -10.25, 10.25, SH, 0.5, S.wall);
// Storefront: brick plinth, mint pilasters, sign band, striped awnings and lanterns.
const SF = spice.facade;
for (const x of [-6.3, 6.3]) cube(SF, x, 0.7, 0.32, 5.6, 1.4, 0.14, S.brick);
for (const x of [-10.1, -2.75, 2.75, 10.1]) { cube(SF, x, SH / 2, 0.34, 0.6, SH, 0.2, S.mint); cube(SF, x, 0.35, 0.4, 0.8, 0.7, 0.3, S.trim); }
cube(SF, 0, 6.55, 0.36, 19.6, 1.5, 0.16, S.deepMint);
cube(SF, 0, 7.35, 0.4, 20.4, 0.16, 0.3, mat('#dda951', 0.46, { metalness: 0.2 }));
cube(SF, 0, 5.75, 0.4, 20.4, 0.16, 0.3, mat('#dda951', 0.46, { metalness: 0.2 }));
label(SF, 'SUGAR & SPICE', 0, 6.6, 0.46, 12, 1.1, null, '#fff1d2', 900);
label(SF, 'CANDY INGREDIENTS', -7.4, 6.55, 0.46, 3.8, 0.55, null, '#f6dfa8', 800);
label(SF, 'EST. 2026', 7.4, 6.55, 0.46, 3.0, 0.55, null, '#f6dfa8', 800);
for (const x of [-6.3, 6.3]) awning(SF, x, 5.45, 0.35, 5.8, 1.5, S.mint, S.trim, 8);
awning(SF, 0, 5.3, 0.35, 4.8, 1.1, S.deepMint, S.trim, 6);
for (const x of [-2.75, 2.75]) lantern(SF, x, 3.3, 0.65);
gableRoof(spice.roof, -8, 20.5, 16.5, SH, 3.8, S.roof, S.wall);
// Interior: empty wall shelving, one gondola, checkout by the door. Two shelf bays are
// reserved for next sprint's ingredients.
for (const sx of [-1, 1]) cube(spice.g, sx * 9.72, 1.0, -8, 0.06, 1.4, 15.5, S.mint, false);
cube(spice.g, 0, 1.0, -15.72, 19.5, 1.4, 0.06, S.mint, false);
shelfUnit(spice, -5, -15.15, 7.5, 0, S.wood, S.shelf, S.trim);
shelfUnit(spice, 5, -15.15, 7.5, 0, S.wood, S.shelf, S.trim);
shelfUnit(spice, -9.15, -8.5, 8, Math.PI / 2, S.wood, S.shelf, S.trim);
shelfUnit(spice, 9.15, -11, 6, -Math.PI / 2, S.wood, S.shelf, S.trim);
const gondola = shelfUnit(spice, -1.5, -8.6, 6, Math.PI / 2, S.wood, S.shelf, S.trim);
gondola.children.forEach(c => { if (c.scale.z === 0.1) c.visible = false; }); // open-backed island
counter(spice, 6, -3.6, 4.6, 1.4, S.deepMint, S.top, { kick: S.mint });
for (const [x, z] of [[-4, -8], [4, -8]]) { const p = new THREE.PointLight('#fff2db', 12, 20, 1.6); p.position.set(x, 6.4, z); spice.g.add(p); }
flowerBed(23.5, -2.6, 14, 2.6, PALETTES.sunny);   // bed between the shop and Maple St

// ---------------------------------------------------------------------------
// Neighbouring shops (facades for now), all facing the lane from the west side.
// ---------------------------------------------------------------------------
function storefront({ x, z, rot, w, d, h, wall, accent, roof, sign, awningColor }) {
  const s = new Site(x, z, rot);
  s.box(0, h / 2, -d / 2, w, h, d, wall, { solid: true });
  s.floor(0, 1.5, Math.min(w, 8), 3, SW, paver(8, 3));
  cube(s.g, 0, 2.45, 0.08, 3.4, 4.9, 0.16, accent);
  cube(s.g, 0, 2.4, 0.16, 2.8, 4.5, 0.1, M.wood);
  cube(s.g, 0, 3.3, 0.23, 2.0, 1.6, 0.04, M.glass, false);
  ball(s.g, 1.0, 2.3, 0.24, 0.1, 0.1, 0.1, M.gold);
  for (const sx of [-1, 1]) {
    const wx = sx * w * 0.29;
    cube(s.g, wx, 3.0, 0.07, w * 0.3, 3.2, 0.14, M.white);
    cube(s.g, wx, 3.0, 0.15, w * 0.3 - 0.4, 2.8, 0.06, M.glass, false);
    cube(s.g, wx, 1.25, 0.45, w * 0.3, 0.5, 0.7, M.wood);
    awning(s.g, wx, 4.95, 0.15, w * 0.3 + 0.4, 1.2, awningColor, M.white, 8);
  }
  cube(s.g, 0, h - 1.0, 0.12, 6.2, 1.1, 0.12, M.white);
  label(s.g, sign, 0, h - 1.0, 0.2, 5.8, 0.95, null, '#76524a', 900);
  gableRoof(s.g, -d / 2, w, d, h, 3.2, roof, wall);
  s.solid(0, -d / 2, w + 0.4, d + 0.4);
  return s;
}
storefront({ x: -16, z: -15, rot: Math.PI / 2, w: 18, d: 12, h: 7, wall: mat('#b7d3ea'), accent: mat('#e87991'), roof: mat('#cc855f'), sign: 'FLOWERS', awningColor: M.pink });
storefront({ x: -16, z: 34, rot: Math.PI / 2, w: 16, d: 12, h: 7, wall: mat('#eed4a6'), accent: mat('#c95f4f'), roof: mat('#a96d59'), sign: 'POST OFFICE', awningColor: M.red });
storefront({ x: -16, z: 54, rot: Math.PI / 2, w: 14, d: 11, h: 6.5, wall: mat('#cfe3c6'), accent: mat('#4d8d82'), roof: mat('#6c7d9a'), sign: 'BOOKS', awningColor: M.blue });

// ---------------------------------------------------------------------------
// Sugarbell Park — replaces the old lot south of Sugar & Spice.
// ---------------------------------------------------------------------------
cube(world, 32.5, 0.01, 45, 35, 0.04, 38, M.lawn, false);          // x ∈ [15, 50], z ∈ [26, 64]
slab(22.5, 45, 19, 3.6, SW, paver(19, 3.6));                       // path from the lane
slab(32, 31, 3.6, 14, SW, paver(3.6, 14));                         // path from Maple St
mesh(cylGeo, mat('#e8dcc5'), world, 32, 0.07, 45, 14, 0.26, 14, false);
raised.push({ x: 32, z: 45, r: 7, y: SW });
// Fountain
mesh(cylGeo, M.stone, world, 32, 0.6, 45, 7, 0.8, 7);
mesh(cylGeo, M.water, world, 32, 0.9, 45, 6.2, 0.1, 6.2, false);
mesh(cylGeo, M.stone, world, 32, 1.6, 45, 0.9, 2.2, 0.9);
mesh(cylGeo, M.stone, world, 32, 2.7, 45, 3, 0.3, 3);
mesh(cylGeo, M.water, world, 32, 2.86, 45, 2.6, 0.06, 2.6, false);
ball(world, 32, 3.4, 45, 0.45, 0.6, 0.45, M.water);
block(32, 45, 6.6, 6.6);
for (const [x, z] of [[22, 34], [42, 34], [22, 56], [42, 56]]) flowerBed(x, z, 8, 5.5, rand() < 0.5 ? PALETTES.pink : PALETTES.cool, { density: 2.6 });
// Low white picket fence along both streets, with gaps at the paths.
function fence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.55), along = x1 !== x0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    cube(world, x, 0.55, z, 0.16, 1.1, 0.12, M.white);
  }
  for (const y of [0.45, 0.85]) cube(world, (x0 + x1) / 2, y, (z0 + z1) / 2, along ? len : 0.08, 0.1, along ? 0.08 : len, M.white);
  block((x0 + x1) / 2, (z0 + z1) / 2, along ? len : 0.3, along ? 0.3 : len);
}
fence(14.6, 26, 14.6, 43); fence(14.6, 47, 14.6, 64);
fence(14.6, 25.4, 30, 25.4); fence(34, 25.4, 50, 25.4);

// ---------------------------------------------------------------------------
// Street furniture and greenery
// ---------------------------------------------------------------------------
function tree(x, z, s = 1, pit = false) {
  const t = new THREE.Group(); t.position.set(x, 0, z); world.add(t);
  if (pit) { cube(t, 0, 0.21, 0, 1.9, 0.04, 1.9, M.soil, false); }
  mesh(cylGeo, M.wood, t, 0, 2.1 * s, 0, 0.5 * s, 4.2 * s, 0.5 * s);
  ball(t, -0.9 * s, 5.0 * s, 0, 1.8 * s, 1.6 * s, 1.6 * s, M.leaf);
  ball(t, 0.8 * s, 5.4 * s, 0.25 * s, 1.85 * s, 1.75 * s, 1.7 * s, M.leaf2);
  ball(t, 0, 6.5 * s, -0.15 * s, 1.6 * s, 1.5 * s, 1.6 * s, M.leaf);
  block(x, z, 0.9 * s + 0.3, 0.9 * s + 0.3);
}
function bush(x, z, s = 1) {
  ball(world, x - 0.5 * s, 0.62 * s, z, 0.8 * s, 0.65 * s, 0.7 * s, M.leaf2);
  ball(world, x + 0.42 * s, 0.6 * s, z + 0.2 * s, 0.75 * s, 0.6 * s, 0.75 * s, M.leaf);
  ball(world, x, 0.85 * s, z - 0.3 * s, 0.7 * s, 0.6 * s, 0.65 * s, M.leaf2);
  block(x, z, 2 * s, 1.6 * s);
}
// rot: the direction the sitter faces (bench front is local +z).
function bench(x, z, rot, y = SW) {
  const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = rot; world.add(b);
  for (const xx of [-0.75, -0.38, 0, 0.38, 0.75]) cube(b, xx, 0.78, 0.05, 0.32, 0.12, 0.62, M.wood);
  for (const yy of [1.2, 1.55]) cube(b, 0, yy, -0.3, 2.3, 0.22, 0.1, M.wood);
  for (const xx of [-0.95, 0.95]) {
    cube(b, xx, 0.38, 0.05, 0.14, 0.76, 0.6, M.dark);
    cube(b, xx, 1.1, -0.32, 0.14, 1.0, 0.12, M.dark);
    cube(b, xx, 1.05, 0.05, 0.12, 0.08, 0.6, M.dark);
  }
  const turned = Math.abs(Math.sin(rot)) > 0.5;
  block(x, z, turned ? 0.9 : 2.4, turned ? 2.4 : 0.9);
}
function trashcan(x, z, y = SW) {
  const b = new THREE.Group(); b.position.set(x, y, z); world.add(b);
  mesh(cylGeo, mat('#4d5c58', 0.7, { metalness: 0.35 }), b, 0, 0.72, 0, 0.9, 1.35, 0.9);
  mesh(cylGeo, M.dark, b, 0, 1.45, 0, 1.0, 0.14, 1.0);
  mesh(cylGeo, M.gold, b, 0, 0.22, 0, 0.98, 0.1, 0.98);
  block(x, z, 1.1, 1.1);
}
function lamp(x, z, y = SW) {
  const l = new THREE.Group(); l.position.set(x, y, z); world.add(l);
  mesh(cylGeo, M.dark, l, 0, 0.25, 0, 0.5, 0.5, 0.5);
  mesh(cylGeo, M.dark, l, 0, 2.9, 0, 0.18, 5.6, 0.18);
  mesh(cylGeo, M.dark, l, 0, 5.75, 0, 0.7, 0.12, 0.7);
  ball(l, 0, 6.15, 0, 0.42, 0.5, 0.42, mat('#ffe7b0', 0.3, { emissive: '#ffd27a', emissiveIntensity: 0.45 }));
  mesh(coneGeo, M.dark, l, 0, 6.78, 0, 0.55, 0.42, 0.55);
  block(x, z, 0.6, 0.6);
}
function planter(x, z, rot, palette) {
  const turned = Math.abs(Math.sin(rot)) > 0.5, w = turned ? 1.2 : 2.8, d = turned ? 2.8 : 1.2;
  cube(world, x, SW + 0.35, z, w, 0.7, d, M.wood);
  cube(world, x, SW + 0.68, z, w + 0.12, 0.08, d + 0.12, M.darkWood);
  cube(world, x, SW + 0.68, z, w - 0.25, 0.06, d - 0.25, M.soil, false);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) {
    const a = (i + 0.5) / 7 - 0.5, b = (j + 0.5) / 2 - 0.5;
    flower(x + (turned ? b * 0.7 : a * 2.4), z + (turned ? a * 2.4 : b * 0.7), palette[(i + j) % palette.length], 0.95, SW + 0.7);
  }
  block(x, z, w, d);
}
const EAST = -Math.PI / 2, WEST = Math.PI / 2; // benches on the east side face west toward the lane, and vice versa

// Sidewalk furniture (x ≈ ±12 is the building-side edge of each sidewalk).
for (const z of [-24, -6, 28, 46, 64]) { lamp(-9.2, z); lamp(9.2, z + 3); }
for (const z of [-29, 44.5, 66]) tree(-11.6, z, 1, true);
for (const z of [-29, 31, 58]) tree(11.6, z, 1, true);
bench(-12.2, -27, WEST); trashcan(-12.2, -24.6);
bench(12.2, -26, EAST); trashcan(12.2, -23.6);
bench(-12.2, 40, WEST); trashcan(-12.2, 42.4);
bench(12.2, 38, EAST); bench(12.2, 52, EAST); trashcan(12.2, 54.4);
planter(-12.1, -20.5, WEST, PALETTES.pink); planter(-12.1, -9.5, WEST, PALETTES.pink);
planter(12.1, -10, EAST, PALETTES.sunny); planter(12.1, -20, EAST, PALETTES.sunny);
planter(-12.1, 29.5, WEST, PALETTES.candy);
// Forecourt and park benches, all facing the lane or the street.
bench(-21, -34.2, 0); bench(21, -34.2, 0);
lamp(-24, -38); lamp(24, -38);
bench(17.2, 38, EAST, 0); bench(17.2, 52, EAST, 0); bench(26, 27.4, Math.PI, 0); bench(40, 27.4, Math.PI, 0);
// Street-name sign at the corner by Sugar & Spice.
{
  const g = new THREE.Group(); g.position.set(12.4, SW, 3.9); world.add(g);
  mesh(cylGeo, M.dark, g, 0, 2.2, 0, 0.14, 4.4, 0.14);
  label(g, 'SUGARBELL LN', 0, 4.1, 0, 2.6, 0.5, '#3f7a54', '#ffffff').rotation.y = Math.PI / 2;
  label(g, 'MAPLE ST', 0, 3.5, 0, 2.6, 0.5, '#3f7a54', '#ffffff');
  block(12.4, 3.9, 0.4, 0.4);
}
// Greenery pushed well back from the candy shop, framing it rather than crowding it.
for (const [x, z, s] of [[-30, -40, 1.25], [30, -40, 1.2], [-31, -58, 1.1], [31, -60, 1.3], [-30, -80, 1.15], [30, -82, 1.05],
  [-14, -104, 1.3], [6, -106, 1.15], [24, -103, 1.2], [-34, -97, 1], [36, -96, 1.1]]) tree(x, z, s);
for (const [x, z, s] of [[-25.5, -48, 1.1], [25.5, -48, 1.1], [-25, -66, 1], [25, -70, 1], [-24, -88, 0.9], [24, -88, 0.95]]) bush(x, z, s);
// Behind and between the side-street buildings.
for (const [x, z, s] of [[-36, -12, 1.2], [-38, -4, 1], [-36, 30, 1.15], [-35, 52, 1.25], [-24, 66, 1], [38, -14, 1.1], [40, -28, 1.25],
  [18.5, 29.5, 1.05], [46.5, 29.5, 1.15], [46.5, 45, 1], [46.5, 61, 1.2], [19, 61, 1.1], [32, 61.5, 0.95], [60, 30, 1.2], [-58, 30, 1.1],
  [58, -10, 1.25], [-58, -12, 1.2], [-30, -26, 1], [24, -28.5, 1]]) tree(x, z, s);
for (const [x, z, s] of [[-30, -6, 1], [-30, 27, 0.9], [-27.5, 62, 0.9], [33, -26, 0.95]]) bush(x, z, s);

buildFlowers();

// ---------------------------------------------------------------------------
// Spots the next sprint will use (world coordinates).
// ---------------------------------------------------------------------------
const spot = (site, x, z) => site.toWorld(x, z);
export const SPOTS = {
  heroStart: { x: 0, z: 30 },
  customerSpawn: { x: 0, z: 70 },
  candyShopDoor: spot(candy, 0, 2.5),
  candyCheckout: spot(candy, 12.5, -5.6),
  firstCandyDisplay: spot(candy, -9, -4.4),
  displayTables: [spot(candy, -9, -9), spot(candy, -9, -18.5), spot(candy, 9, -18.5)],
  machineBays: [spot(candy, -7.5, -46.4), spot(candy, 0, -46.4), spot(candy, 7.5, -46.4)],
  spiceDoor: spot(spice, 0, 2),
  spiceCheckout: spot(spice, 6, -2.2),
  ingredientShelves: [spot(spice, -5, -14), spot(spice, 5, -14)],
};

// ---------------------------------------------------------------------------
// Hero
// ---------------------------------------------------------------------------
// A wrapped chocolate bar, used on the machine tray, the display and in hands.
function chocolateBar(parent, x = 0, y = 0, z = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cube(g, 0, 0.1, 0, 0.9, 0.2, 0.42, mat('#e0577f', 0.5));
  for (const sx of [-1, 1]) cube(g, sx * 0.43, 0.1, 0, 0.1, 0.22, 0.44, mat('#e5ad55', 0.35, { metalness: 0.4 }));
  cube(g, 0, 0.1, 0, 0.3, 0.215, 0.43, mat('#fff4e6', 0.6));
  cube(g, 0, 0.21, 0, 0.16, 0.02, 0.16, mat('#6b3f2a', 0.6));
  return g;
}

// Shared character model for the hero and customers. Front is local +z.
function makeCharacter(colors) {
  const c = { skin: '#f2c49c', hair: '#754b3a', coat: '#6b94c9', scarf: '#f0bd5c', pants: '#4e5e76', shoes: '#f5e7d0', ...colors };
  const m = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mat(v)]));
  const root = new THREE.Group(), model = new THREE.Group(); root.add(model);
  ball(model, 0, 2.35, 0, 0.62, 0.76, 0.52, m.skin); ball(model, 0, 2.76, -0.18, 0.67, 0.5, 0.56, m.hair); ball(model, 0, 2.24, 0.47, 0.47, 0.37, 0.13, m.hair);
  mesh(capsuleGeo, m.coat, model, 0, 1.15, 0, 0.72, 0.78, 0.62);
  cube(model, 0, 1.68, 0.28, 0.48, 0.22, 0.2, m.scarf);
  const limbs = []; let hand = null;
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.27, 0.68, 0); model.add(leg);
    mesh(capsuleGeo, m.pants, leg, 0, -0.28, 0, 0.28, 0.54, 0.3); cube(leg, 0, -0.68, 0.1, 0.43, 0.22, 0.64, m.shoes); limbs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * 0.58, 1.52, 0); model.add(arm);
    mesh(capsuleGeo, m.coat, arm, 0, -0.37, 0, 0.23, 0.5, 0.24); ball(arm, 0, -0.68, 0.02, 0.2, 0.21, 0.2, m.skin); limbs.push(arm);
    if (side === 1) { hand = chocolateBar(arm, 0.05, -0.86, 0.22, 0.75); hand.rotation.set(0.2, Math.PI / 2, 0); hand.visible = false; }
  }
  return { root, model, limbs, hand, walkTime: 0 };
}
function animateWalk(ch, moving, dt) {
  if (moving) {
    ch.walkTime += dt * 11;
    ch.limbs.forEach((l, i) => { l.rotation.x = Math.sin(ch.walkTime + (i % 2) * Math.PI) * 0.42; });
    ch.model.position.y = Math.abs(Math.sin(ch.walkTime * 2)) * 0.06;
  } else {
    for (const l of ch.limbs) l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, dt);
    ch.model.position.y = THREE.MathUtils.damp(ch.model.position.y, 0, 8, dt);
  }
}
const turnToward = (model, face, dt, rate = 14) => { model.rotation.y += Math.atan2(Math.sin(face - model.rotation.y), Math.cos(face - model.rotation.y)) * Math.min(1, dt * rate); };

const hero = makeCharacter();
const player = hero.root, avatar = hero.model;
world.add(player);
player.position.set(SPOTS.heroStart.x, 0, SPOTS.heroStart.z);
avatar.rotation.y = Math.PI;

// ---------------------------------------------------------------------------
// Gameplay objects: the ingredient shelves, the chocolate bar machine, the display.
// Rules and numbers live in economy.js; this section only builds and animates them.
// ---------------------------------------------------------------------------
let state = Econ.load();
let hudDirty = true;
const interactables = []; // { x, z, r, prompt: () => ({ text, ok }), use: () => void }

// Ingredient shelves in Sugar & Spice. Items sit on the two reachable shelf boards.
const shelfVisuals = {};
function stockShelf(item, shelfX, makeItem) {
  const slots = [];
  const rows = [{ y: 1.5, xs: [-2.7, -0.9, 0.9, 2.7] }, { y: 2.4, xs: [-1.8, 0, 1.8] }];
  for (const row of rows) for (const dx of row.xs) slots.push(makeItem(spice.g, shelfX + dx, row.y, -15.1));
  shelfVisuals[item] = slots;
}
const choc = { dark: mat('#5c3423', 0.55), light: mat('#7a4a32', 0.5), paper: mat('#f6e9cf', 0.8), sack: mat('#fffaf0', 0.95), tie: mat('#c9b48e'), blue: mat('#87b7cf') };
stockShelf('chocolate', -5, (parent, x, y, z) => {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  for (const [i, h] of [[0, 0.11], [1, 0.33]]) {
    cube(g, 0, h, 0, 1.05, 0.2, 0.62, choc.dark);
    for (const sx of [-0.33, 0, 0.33]) for (const sz of [-0.15, 0.15]) cube(g, sx, h + 0.11, sz, 0.26, 0.04, 0.24, choc.light, false);
    if (i === 0) cube(g, 0, h, 0, 0.5, 0.205, 0.625, choc.paper, false);
  }
  return g;
});
stockShelf('sugar', 5, (parent, x, y, z) => {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(cylGeo, choc.sack, g, 0, 0.38, 0, 0.72, 0.76, 0.56);
  ball(g, 0, 0.8, 0, 0.3, 0.16, 0.24, choc.sack);
  mesh(cylGeo, choc.tie, g, 0, 0.88, 0, 0.12, 0.12, 0.12);
  cube(g, 0, 0.4, 0.27, 0.46, 0.26, 0.04, choc.blue, false);
  return g;
});
label(spice.g, `CHOCOLATE · $${Econ.ITEMS.chocolate.buyPrice}`, -5, 4.55, -14.6, 3.6, 0.65, '#31685f', '#fff1d2');
label(spice.g, `SUGAR · $${Econ.ITEMS.sugar.buyPrice}`, 5, 4.55, -14.6, 3.6, 0.65, '#31685f', '#fff1d2');
for (const [item, shelfX] of [['chocolate', -5], ['sugar', 5]]) {
  const p = spice.toWorld(shelfX, -13.1);
  interactables.push({
    ...p, r: 2.7,
    prompt() {
      const { name, buyPrice } = Econ.ITEMS[item], stock = state.stock[item];
      if (stock <= 0) return { ok: false, text: `${name} sold out — restocks in ${Math.ceil(Econ.RULES.restockSeconds - state.restock[item])}s` };
      if (Econ.spaceLeft(state) <= 0) return { ok: false, text: 'Your bag is full' };
      if (state.coins < buyPrice) return { ok: false, text: `${name} costs $${buyPrice} — not enough money` };
      return { ok: true, text: `Buy ${name.toLowerCase()} — $${buyPrice}  ·  ${stock} on the shelf` };
    },
    use() {
      const r = Econ.buy(state, item);
      if (!r.ok) return fail(r.reason);
      SOUNDS.buy(); floatCoins(-Econ.ITEMS[item].buyPrice); changed();
    },
  });
}

// The chocolate bar machine in machine bay 1, at the back of the bakery.
const MC = { body: mat('#ef8fa8', 0.55), cream: mat('#fff3e4', 0.6), steel: C.steel, dark: mat('#3e4547', 0.5), brown: mat('#6b3f2a', 0.5) };
const machine = new THREE.Group(); machine.position.set(-7.5, 0.3, -46.6); candy.g.add(machine);
cube(machine, 0, 0.15, 0, 4.2, 0.3, 3.0, MC.steel);
cube(machine, 0, 1.55, -0.2, 3.6, 2.5, 2.4, MC.body);
cube(machine, 0, 1.6, 1.01, 3.1, 2.1, 0.05, MC.cream);
cube(machine, 0, 2.85, -0.2, 3.8, 0.12, 2.6, MC.steel);
const porthole = new THREE.Group(); porthole.position.set(-0.6, 1.75, 1.04); machine.add(porthole);
mesh(new THREE.TorusGeometry(0.62, 0.08, 10, 32), M.gold, porthole, 0, 0, 0);
const vat = mesh(cylGeo, MC.brown, porthole, 0, -0.15, -0.1, 1.1, 0.04, 1.1, false); vat.rotation.x = Math.PI / 2;
const mixer = new THREE.Group(); porthole.add(mixer);
for (const a of [0, Math.PI / 2]) { const blade = cube(mixer, 0, 0, -0.02, 1.0, 0.1, 0.04, MC.steel, false); blade.rotation.z = a; }
const glass = mesh(cylGeo, M.glass, porthole, 0, 0, 0.02, 1.2, 0.04, 1.2, false); glass.rotation.x = Math.PI / 2;
for (const [x, fill, text] of [[-0.85, MC.brown, 'CHOC'], [0.85, choc.sack, 'SUGAR']]) {
  const hopper = mesh(coneGeo, MC.steel, machine, x, 3.35, -0.5, 0.7, 0.9, 0.7); hopper.rotation.x = Math.PI;
  mesh(cylGeo, fill, machine, x, 3.78, -0.5, 1.2, 0.06, 1.2, false);
  label(machine, text, x, 3.35, 0.22, 1.05, 0.32, '#fff3e4', '#613849');
}
label(machine, 'CHOCOLATE BAR MAKER', 0, 2.45, 1.05, 2.9, 0.42, null, '#c2456b', 900);
const statusLight = ball(machine, 1.4, 3.05, 0.6, 0.2, 0.2, 0.2, mat('#d7c9cc', 0.4, { emissive: '#000000' }));
cube(machine, 0.9, 1.3, 1.06, 1.15, 0.55, 0.06, MC.dark, false);           // output chute
cube(machine, 0.9, 0.98, 1.5, 1.4, 0.08, 0.95, MC.steel);                  // output tray
for (const sx of [-1, 1]) cube(machine, 0.9 + sx * 0.68, 1.07, 1.5, 0.05, 0.12, 0.95, MC.steel);
const trayBar = chocolateBar(machine, 0.9, 1.02, 1.5, 0.95); trayBar.visible = false;
for (const [i, c] of ['#7bd389', '#ffd166', '#f37c9c'].entries()) cube(machine, 1.35, 1.0 + i * 0.28, 1.08, 0.16, 0.16, 0.08, mat(c, 0.4), false);
mesh(cylGeo, MC.steel, machine, -2.05, 1.6, -0.6, 0.22, 2.6, 0.22);
mesh(cylGeo, MC.steel, machine, 2.05, 1.6, -0.6, 0.22, 2.6, 0.22);
const progress = new THREE.Group(); progress.position.set(0, 4.55, 0.4); machine.add(progress);
const progressBg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshBasicMaterial({ color: '#4a3a40', transparent: true, opacity: 0.75 }));
const progressFill = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.2), new THREE.MeshBasicMaterial({ color: '#7bd389' }));
progressFill.position.z = 0.01; progress.add(progressBg, progressFill);
const steam = [0, 1, 2].map(i => { const s = ball(machine, -0.85 + i * 0.85, 3.9, -0.5, 0.25, 0.25, 0.25, new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.castShadow = false; return s; });
candy.solid(-7.5, -46.7, 4.3, 3.6);
interactables.push({
  ...candy.toWorld(-7.5, -43.6), r: 2.9,
  prompt() {
    const m = state.machine;
    if (m.state === 'running') return { ok: false, text: `Making a chocolate bar… ${Math.round(Econ.machineProgress(state) * 100)}%` };
    if (m.state === 'ready') return Econ.spaceLeft(state) > 0 ? { ok: true, text: 'Collect your chocolate bar' } : { ok: false, text: 'Your bag is full — make room to collect' };
    const missing = Econ.missingFor(state, m.recipe);
    return missing.length ? { ok: false, text: `Chocolate bar maker — needs ${missing.join(' and ')}` } : { ok: true, text: 'Make a chocolate bar  ·  uses 1 chocolate + 1 sugar' };
  },
  use() {
    if (state.machine.state === 'ready') {
      const r = Econ.collect(state); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); toast('Got a chocolate bar! Put it on the display in your shop.', 'good');
    } else {
      const r = Econ.startMachine(state); if (!r.ok) return fail(r.reason);
      SOUNDS.machineStart(); toast(`The machine is mixing… ready in ${Econ.RECIPES[state.machine.recipe].seconds} seconds`);
    }
    changed();
  },
});
let machineClock = 0;
function animateMachine(dt) {
  const m = state.machine, running = m.state === 'running', ready = m.state === 'ready';
  machineClock += dt;
  mixer.rotation.z -= dt * (running ? 9 : 0);
  vat.visible = running;
  machine.children[1].scale.x = 3.6 * (running ? 1 + Math.sin(machineClock * 40) * 0.004 : 1);
  progress.visible = running;
  const p = Econ.machineProgress(state);
  progressFill.scale.x = Math.max(0.001, p); progressFill.position.x = -1.24 * (1 - p);
  trayBar.visible = ready;
  statusLight.material.emissive.set(running ? (Math.sin(machineClock * 8) > 0 ? '#3fbf63' : '#1d5e30') : ready ? '#ffbf3a' : '#000000');
  statusLight.material.emissiveIntensity = ready ? 1.2 + Math.sin(machineClock * 6) * 0.6 : 1;
  steam.forEach((s, i) => {
    const t = (machineClock * 0.6 + i / 3) % 1;
    s.position.y = 3.9 + t * 1.6; s.scale.setScalar(0.2 + t * 0.35);
    s.material.opacity = running ? (1 - t) * 0.55 : 0;
  });
}
// Bays 2 and 3 stay marked for future machines.
reservedSpot(candy, 0, -46.4, 5, 4.2, 'FUTURE MACHINE', '#2f8794');
reservedSpot(candy, 7.5, -46.4, 5, 4.2, 'FUTURE MACHINE', '#2f8794');

// The first candy display, just inside the shop's front door.
const stand = new THREE.Group(); stand.position.set(-9, 0.3, -4.4); candy.g.add(stand);
cube(stand, 0, 0.5, 0, 4.2, 1.0, 2.0, C.wood);
for (const sz of [-1, 1]) cube(stand, 0, 0.55, sz * 1.01, 3.9, 0.7, 0.04, C.frosting, false);
cube(stand, 0, 1.05, 0, 4.4, 0.1, 2.2, C.top);
const doilies = Array.from({ length: Econ.RULES.displaySlots }, (_, i) => -1.5 + i);
for (const x of doilies) mesh(cylGeo, M.white, stand, x, 1.11, 0.1, 0.85, 0.02, 0.85, false);
const displayBars = doilies.map(x => { const b = chocolateBar(stand, x, 1.12, 0.1, 1); b.rotation.y = 0.25; b.visible = false; return b; });
cube(stand, 0, 1.45, -0.85, 0.06, 0.7, 0.06, C.wood);
label(stand, `CHOCOLATE BARS · $${Econ.ITEMS.chocolateBar.sellPrice}`, 0, 1.8, -0.82, 2.8, 0.5, '#fff8ec', '#c2456b');
candy.solid(-9, -4.4, 4.4, 2.2);
const nextSale = () => Math.min(...state.display.map(d => d.sellIn));
interactables.push({
  ...candy.toWorld(-9, -4.4), r: 3.5,
  prompt() {
    const n = state.display.length, max = Econ.RULES.displaySlots, price = Econ.ITEMS.chocolateBar.sellPrice;
    if (state.inv.chocolateBar > 0 && n < max) return { ok: true, text: `Put a chocolate bar on display — sells for $${price}  ·  ${n}/${max}` };
    if (state.inv.chocolateBar > 0) return { ok: false, text: 'The display is full — wait for a customer' };
    if (n) return { ok: false, text: `${n} on display  ·  a customer comes in about ${Math.ceil(nextSale())}s` };
    return { ok: false, text: 'Candy display — make chocolate bars in the bakery to sell here' };
  },
  use() {
    const r = Econ.placeOnDisplay(state); if (!r.ok) return fail(r.reason);
    SOUNDS.place(); toast('On display! A customer will come by in a minute or two.', 'good'); changed();
  },
});

// ---------------------------------------------------------------------------
// Customers walk up the lane, take a bar from the display, pay at the checkout and leave.
// ---------------------------------------------------------------------------
const CUSTOMER_SPEED = 4.6;
const route = {
  in: [{ x: 2.6, z: 76 }, { x: 2.6, z: -30 }, { x: 0.8, z: -40 }, { x: 0, z: -44.5 }, { x: -1, z: -48.6 }],
  checkout: [{ x: -4.5, z: -48.4 }, { x: 2, z: -50.8 }, candy.toWorld(12.5, -5.5)],
  out: [{ x: 3, z: -49 }, { x: 0, z: -46.5 }, { x: 0, z: -43.5 }, { x: -0.8, z: -40 }, { x: -2.6, z: -30 }, { x: -2.6, z: 78 }],
};
// Where customers stand to look at the display (front side, then the end), so several can browse at once.
const BROWSE_SPOTS = [
  { ...candy.toWorld(-5.8, -4.4), face: -Math.PI / 2 },
  { ...candy.toWorld(-7.9, -2.6), face: Math.PI },
  { ...candy.toWorld(-10.2, -2.6), face: Math.PI },
];
const pathLength = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
const TRAVEL_TIME = pathLength([...route.in, BROWSE_SPOTS[0]]) / CUSTOMER_SPEED + 1.5; // arrive right as the sale is due
const LOOKS = [
  { coat: '#e8a33d', hair: '#2f2a28', scarf: '#fffaf0' }, { coat: '#7cc4a4', hair: '#c96d3c', scarf: '#f37c9c' },
  { coat: '#b18ad8', hair: '#e6c27a', scarf: '#ffd166' }, { coat: '#e46a6a', hair: '#4b3025', scarf: '#87b7cf' },
  { coat: '#5b9bd5', hair: '#1f1b1a', skin: '#a66b47', scarf: '#ffd166' }, { coat: '#f0a3c0', hair: '#8b5a3c', skin: '#d79b72' },
];
const customers = [];
let lastSpawn = -99, gameTime = 0;
function spawnCustomer(entry) {
  const ch = makeCharacter(LOOKS[Math.floor(Math.random() * LOOKS.length)]);
  ch.root.position.set(route.in[0].x, 0, route.in[0].z); world.add(ch.root);
  const taken = new Set(customers.filter(o => o.phase === 'arriving' || o.phase === 'browsing').map(o => o.browse));
  const browse = BROWSE_SPOTS.find(b => !taken.has(b)) || BROWSE_SPOTS[0];
  const c = { ...ch, entry, browse, path: [...route.in.slice(1), browse], phase: 'arriving', wait: 0 };
  entry.customer = c; customers.push(c); lastSpawn = gameTime;
}
function stepCustomer(c, dt) {
  const p = c.root.position;
  if (c.path.length) {
    const t = c.path[0], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = CUSTOMER_SPEED * dt;
    if (d <= step) { p.x = t.x; p.z = t.z; c.path.shift(); } else { p.x += dx / d * step; p.z += dz / d * step; }
    if (d > 0.01) turnToward(c.model, Math.atan2(dx, dz), dt, 10);
    animateWalk(c, true, dt);
  } else animateWalk(c, false, dt);
  p.y = THREE.MathUtils.damp(p.y, groundAt(p.x, p.z), 20, dt);
  if (c.path.length) return;
  if (c.phase === 'arriving') { c.phase = 'browsing'; c.wait = 1.6; }
  else if (c.phase === 'browsing') {
    turnToward(c.model, c.browse.face, dt, 8);
    if ((c.wait -= dt) <= 0) {
      Econ.takeFromDisplay(state, c.entry); c.hand.visible = true; changed();
      c.phase = 'toCheckout'; c.path = route.checkout.slice();
    }
  } else if (c.phase === 'toCheckout') { c.phase = 'paying'; c.wait = 1.3; }
  else if (c.phase === 'paying') {
    turnToward(c.model, Math.PI, dt, 8);
    if ((c.wait -= dt) <= 0) {
      const price = Econ.pay(state); c.hand.visible = false;
      SOUNDS.sale(); floatCoins(price); toast(`A customer bought a chocolate bar! +$${price}`, 'good'); changed();
      c.phase = 'leaving'; c.path = route.out.slice();
    }
  } else if (c.phase === 'leaving') { world.remove(c.root); c.gone = true; }
}
function updateCustomers(dt) {
  // Send a customer for each bar whose sale is due, a few seconds apart so they don't bunch up.
  const due = state.display.find(d => !d.customer && d.sellIn <= TRAVEL_TIME);
  if (due && gameTime - lastSpawn > 6) spawnCustomer(due);
  for (const c of customers) stepCustomer(c, dt);
  for (let i = customers.length - 1; i >= 0; i--) if (customers[i].gone) customers.splice(i, 1);
}

function syncVisuals() {
  for (const [item, slots] of Object.entries(shelfVisuals)) slots.forEach((s, i) => { s.visible = i < state.stock[item]; });
  displayBars.forEach((b, i) => { b.visible = i < state.display.length; });
  hero.hand.visible = state.inv.chocolateBar > 0;
}
function changed() { hudDirty = true; Econ.save(state); }
function fail(reason) { SOUNDS.nope(); toast(reason, 'bad'); }
function resetGame() {
  for (const c of customers) world.remove(c.root);
  customers.length = 0;
  Econ.clearSave(); state = Econ.newState(); changed();
  player.position.set(SPOTS.heroStart.x, 0, SPOTS.heroStart.z); avatar.rotation.y = Math.PI; camYaw = 0; cameraSnap = true;
  toast('New game — you have $' + state.coins + ' to start your candy empire!', 'good');
}
document.querySelector('#reset').addEventListener('click', e => {
  e.currentTarget.blur();
  if (confirm('Start a new game? Your money, items and displayed candy will be cleared.')) resetGame();
});
addEventListener('beforeunload', () => Econ.save(state));

// ---------------------------------------------------------------------------
// Debug overlay (G): colliders drawn as boxes at hero height.
// ---------------------------------------------------------------------------
const debug = new THREE.Group(); debug.visible = false; scene.add(debug);
const edgeGeo = new THREE.EdgesGeometry(boxGeo), edgeMat = new THREE.LineBasicMaterial({ color: '#ff3b7f' });
for (const c of colliders) { const l = new THREE.LineSegments(edgeGeo, edgeMat); l.position.set(c.x, SCALE.hero / 2, c.z); l.scale.set(c.w, SCALE.hero, c.d); debug.add(l); }

// ---------------------------------------------------------------------------
// Movement, camera, doors and rooms
// ---------------------------------------------------------------------------
const keys = new Set();
let camYaw = 0, dragging = false, lastX = 0, cameraSnap = true, currentRoom = null;
const cam = { dist: 10, height: 4.6 };
const BOUNDS = { minX: -62, maxX: 62, minZ: -100, maxZ: 72 };

function groundAt(x, z) {
  let y = 0;
  for (const r of raised) {
    const inside = r.r ? (x - r.x) ** 2 + (z - r.z) ** 2 < r.r * r.r : Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2;
    if (inside && r.y > y) y = r.y;
  }
  return y;
}
const hits = (x, z) => { const r = SCALE.heroRadius; return colliders.some(o => x + r > o.x - o.w / 2 && x - r < o.x + o.w / 2 && z + r > o.z - o.d / 2 && z - r < o.z + o.d / 2); };
const roomAt = (x, z) => rooms.find(r => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2) || null;

const raycaster = new THREE.Raycaster();
const isShown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const target = new THREE.Vector3(), desired = new THREE.Vector3(), dir = new THREE.Vector3();
let fixedCamera = null; // dev-only: {pos:[x,y,z], at:[x,y,z]} for overview shots
function updateCamera(dt) {
  if (fixedCamera) { camera.position.set(...fixedCamera.pos); camera.lookAt(...fixedCamera.at); return; }
  const inside = !!currentRoom;
  cam.dist = THREE.MathUtils.damp(cam.dist, inside ? 10 : 11, 4, dt);
  cam.height = THREE.MathUtils.damp(cam.height, inside ? 9 : 5.2, 4, dt);
  cam.ahead = THREE.MathUtils.damp(cam.ahead ?? 0, inside ? 4 : 1.5, 4, dt);
  target.set(player.position.x, player.position.y + 1.5, player.position.z);
  desired.set(target.x + Math.sin(camYaw) * cam.dist, target.y + cam.height, target.z + Math.cos(camYaw) * cam.dist);
  if (inside) { // pull the camera in front of any wall between it and the hero
    dir.subVectors(desired, target); const len = dir.length(); dir.normalize();
    raycaster.set(target, dir); raycaster.far = len;
    const hit = raycaster.intersectObjects(wallMeshes, false).find(h => isShown(h.object));
    if (hit) desired.copy(target).addScaledVector(dir, Math.max(1.5, hit.distance - 0.4));
  }
  if (cameraSnap) { camera.position.copy(desired); cameraSnap = false; }
  else camera.position.lerp(desired, 1 - Math.exp(-6 * dt));
  // Look a little past the hero so more of the room (or street) ahead is in view.
  camera.lookAt(target.x - Math.sin(camYaw) * cam.ahead, target.y - 0.4, target.z - Math.cos(camYaw) * cam.ahead);
}

let shownPrompt = '';
function setPrompt(show, text = '', ok = true) {
  const key = show ? `${ok}|${text}` : '';
  if (key === shownPrompt) return;
  shownPrompt = key; prompt.hidden = !show;
  prompt.classList.toggle('disabled', !ok);
  if (show) prompt.innerHTML = `<span class="key">E</span><span>${text}</span>`;
}
// The nearest interactable in reach, if any.
let focus = null;
function updateInteraction() {
  const p = player.position;
  let best = null, bestD = Infinity;
  for (const it of interactables) { const d = Math.hypot(p.x - it.x, p.z - it.z); if (d < it.r && d < bestD) { best = it; bestD = d; } }
  focus = best;
  if (!best) return setPrompt(false);
  const { text, ok } = best.prompt();
  setPrompt(true, text, ok);
}
function interact() {
  updateInteraction(); // re-check reach at the moment E is pressed
  if (!focus) return;
  const { ok, text } = focus.prompt();
  if (ok) focus.use(); else fail(text);
}
function setRoom(room) {
  if (room === currentRoom) return;
  for (const r of [currentRoom, room]) if (r) { r.site.roof.visible = r !== room; r.site.facade.visible = r !== room; }
  // Moving between two rooms of the same building keeps it opened up.
  if (room) { room.site.roof.visible = false; room.site.facade.visible = false; }
  currentRoom = room;
  locationChip.textContent = room ? room.name : 'Sugarbell Lane';
}

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  const k = e.key.toLowerCase(); keys.add(k);
  if (k === 'g') debug.visible = !debug.visible;
  if (k === 'e' && !e.repeat) interact();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', e => { if (dragging) { camYaw -= (e.clientX - lastX) * 0.006; lastX = e.clientX; } });
renderer.domElement.addEventListener('wheel', e => { camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.018, 38, 68); camera.updateProjectionMatrix(); }, { passive: true });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

function moveHero(dt) {
  let x = 0, z = 0;
  if (keys.has('w') || keys.has('arrowup')) z -= 1;
  if (keys.has('s') || keys.has('arrowdown')) z += 1;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  const speed = currentRoom ? 5 : 7;
  if (x || z) {
    const len = Math.hypot(x, z); x /= len; z /= len;
    const dx = (x * Math.cos(camYaw) + z * Math.sin(camYaw)) * speed * dt, dz = (-x * Math.sin(camYaw) + z * Math.cos(camYaw)) * speed * dt;
    const p = player.position;
    if (p.x + dx > BOUNDS.minX && p.x + dx < BOUNDS.maxX && !hits(p.x + dx, p.z)) p.x += dx;
    if (p.z + dz > BOUNDS.minZ && p.z + dz < BOUNDS.maxZ && !hits(p.x, p.z + dz)) p.z += dz;
    turnToward(avatar, Math.atan2(dx, dz), dt);
  }
  animateWalk(hero, !!(x || z), dt);
  player.position.y = THREE.MathUtils.damp(player.position.y, groundAt(player.position.x, player.position.z), 20, dt);
}

function updateDoors(dt) {
  for (const d of doors) {
    const near = [player, ...customers.map(c => c.root)].some(r => Math.hypot(r.position.x - d.x, r.position.z - d.z) < 4.5);
    d.t = THREE.MathUtils.damp(d.t, near ? 1 : 0, 7, dt);
    const e = d.t * d.t * (3 - 2 * d.t);
    for (const p of d.pivots) p.g.rotation.y = p.open * e;
  }
}

const sunOffset = new THREE.Vector3(-22, 38, 18);
let timeScale = 1, saveClock = 0;
const clock = new THREE.Clock();
function frame(dt) {
  const gdt = dt * timeScale;
  gameTime += gdt;
  moveHero(dt);
  setRoom(roomAt(player.position.x, player.position.z));
  for (const ev of Econ.tick(state, gdt)) {
    if (ev.type === 'machineDone') { SOUNDS.machineDone(); toast('Your chocolate bar is ready! Collect it from the machine.', 'good'); }
    changed();
  }
  updateCustomers(gdt);
  animateMachine(gdt);
  syncVisuals();
  updateDoors(dt);
  updateInteraction();
  if (hudDirty) { renderHud(state); hudDirty = false; }
  if ((saveClock += dt) > 3) { saveClock = 0; Econ.save(state); }
  sun.position.copy(player.position).add(sunOffset); sun.target.position.copy(player.position);
  updateCamera(dt);
}
function animate() {
  requestAnimationFrame(animate);
  frame(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
}
locationChip.textContent = 'Sugarbell Lane';
updateCamera(1);
animate();

if (import.meta.env.DEV) {
  window.game = {
    SPOTS, SCALE, player, colliders, rooms,
    teleport(x, z, yaw = camYaw) { player.position.set(x, groundAt(x, z), z); camYaw = yaw; cameraSnap = true; },
    look(yaw) { camYaw = yaw; cameraSnap = true; },
    view(pos, at) { fixedCamera = pos ? { pos, at } : null; cameraSnap = true; },
    get state() { return state; }, customers, interact, resetGame, changed,
    speed(n) { timeScale = n; },
    step(seconds, dt = 0.05) { for (let t = 0; t < seconds; t += dt) frame(dt); renderer.render(scene, camera); },
  };
}
