import * as THREE from 'three';

/*
 * Building kit shared by the town (main.js) and its dressing (decor.js):
 * materials, primitive helpers, signs, textures, the Site frame, furniture and flowers.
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

// ---------------------------------------------------------------------------
// Materials and primitive helpers
// ---------------------------------------------------------------------------
export const mat = (color, roughness = 0.88, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
export const M = {
  grass: mat('#8dbb70'), lawn: mat('#9cc97a'), road: mat('#7a7d7b'), line: mat('#f2ecdc'), curb: mat('#cfc4ae'),
  pink: mat('#e87991'), deepPink: mat('#c95676'), blush: mat('#f6b8c6'), peach: mat('#f7d9c0'), cream: mat('#fff0d7'),
  white: mat('#fffaf0'), gold: mat('#e5ad55', 0.5, { metalness: 0.18 }), dark: mat('#4c5150'), wood: mat('#986c50'),
  darkWood: mat('#6e4c3a'), leaf: mat('#50865c'), leaf2: mat('#78a969'), hedge: mat('#5f9a5f'), soil: mat('#795847'),
  stone: mat('#d8cdb7'), water: mat('#8fd3e6', 0.15, { metalness: 0.1 }), red: mat('#cf735c'), mint: mat('#a9c9ae'),
  blue: mat('#87b7cf'), roof: mat('#815e55'),
  glass: new THREE.MeshStandardMaterial({ color: '#bfe6f0', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
};
export const boxGeo = new THREE.BoxGeometry(1, 1, 1);
export const sphereGeo = new THREE.SphereGeometry(1, 16, 12);
export const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 18);
export const capsuleGeo = new THREE.CapsuleGeometry(0.5, 1, 5, 10);
export const domeGeo = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
export const coneGeo = new THREE.ConeGeometry(1, 1, 18);
// Low-poly versions for tiny, numerous props (petals, candies, grass) where detail is invisible.
export const lowSphere = new THREE.SphereGeometry(1, 7, 5);
export const midSphere = new THREE.SphereGeometry(1, 10, 7);
export const lowCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
export const lowCone = new THREE.ConeGeometry(1, 1, 5);

export function mesh(geometry, material, parent, x, y, z, sx = 1, sy = 1, sz = 1, cast = true) {
  const o = new THREE.Mesh(geometry, material);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = cast; o.receiveShadow = true;
  parent.add(o); return o;
}
export const cube = (parent, x, y, z, sx, sy, sz, material, cast = true) => mesh(boxGeo, material, parent, x, y, z, sx, sy, sz, cast);
export const ball = (parent, x, y, z, sx, sy, sz, material) => mesh(sphereGeo, material, parent, x, y, z, sx, sy, sz);

// Canvas text sign; the canvas keeps the plane's aspect so text is never squashed.
export function label(parent, text, x, y, z, width, height, bg, fg, weight = 800, family = '"DM Sans", Arial') {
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
export function tileMaterial(a, b, w, d, cell, { grout = null, roughness = 0.75 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = a; ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = b; ctx.fillRect(64, 0, 64, 64); ctx.fillRect(0, 64, 64, 64);
  if (grout) { ctx.strokeStyle = grout; ctx.lineWidth = 3; for (const p of [1.5, 64]) { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 128); ctx.moveTo(0, p); ctx.lineTo(128, p); ctx.stroke(); } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / (cell * 2), d / (cell * 2)); tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness });
}
export const paver = (w, d) => tileMaterial('#e6dbc6', '#dccfb8', w, d, 1.5, { grout: '#c8baa0' });

// Small deterministic random so the town looks the same on every load.
let seed = 20261129;
export const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------------------------------------------------------------------------
// World registries: collisions, walkable heights, rooms, doors.
// ---------------------------------------------------------------------------
export const world = new THREE.Group();
export const colliders = [];   // {x,z,w,d[,y0,y1]} world-space boxes the hero cannot enter (y0/y1: only at those heights; off: disabled)
export const raised = [];      // walkable surfaces above the grass: {x,z,w,d,y} or {x,z,r,y}
export const rooms = [];       // interiors: when the hero is inside, that building's roof and facade hide ([y0,y1): one floor; hide: groups to hide)
export const doors = [];       // automatic doors
export const wallMeshes = [];  // used to keep the camera from clipping through walls
export const seats = [];       // benches you can sit on: {x, z, rot, y} (you face local +z)
export const exits = [];       // glowing door outlines shown from inside a building: {site, group, arrow, inside}
// The way out, shown when you're inside and the front wall is hidden.
export const EXIT_MAT = new THREE.MeshBasicMaterial({ color: '#ff6fa3', transparent: true, opacity: 0.85, depthWrite: false });
const ARROW_GEO = (() => { const s = new THREE.Shape(); s.moveTo(-0.28, -0.55); s.lineTo(0.28, -0.55); s.lineTo(0.28, 0.05); s.lineTo(0.62, 0.05); s.lineTo(0, 0.75); s.lineTo(-0.62, 0.05); s.lineTo(-0.28, 0.05); s.closePath(); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; })();

// Welcome mats: each building gets its own design. Drawn on a canvas; reads as you come in.
const MAT_STYLES = {
  coir: { bg: '#c99a5e', border: '#7a5a3a', text: 'WELCOME', fg: '#5a3a24' },
  hearts: { bg: '#f6b7c8', border: '#e0577f', text: 'HOME SWEET HOME', fg: '#ffffff', deco: 'hearts' },
  stripes: { bg: '#bfe6d9', stripes: '#7cc4a4', text: 'HELLO!', fg: '#31685f' },
  paws: { bg: '#e8d6bd', border: '#a0673f', text: 'WIPE YOUR PAWS', fg: '#6b4a2a', deco: 'paws' },
  rainbow: { bg: '#fff3e4', border: '#c98bdb', text: 'HI THERE!', fg: '#c2456b', deco: 'rainbow' },
  leaves: { bg: '#7aa85a', border: '#4d7a3a', text: 'MAPLE MANOR', fg: '#fff8ec', deco: 'leaves' },
  spice: { bg: '#31685f', border: '#dda951', text: 'FINE BAKING', fg: '#fff1d2', deco: 'dots' },
  red: { bg: '#b8323a', border: '#e8c25a', text: 'WELCOME TO SUGARBELL', fg: '#ffe7a8' },
};
const matMats = {};
function matMaterial(style) {
  if (matMats[style]) return matMats[style];
  const st = MAT_STYLES[style] ?? MAT_STYLES.coir, c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = st.bg; ctx.fillRect(0, 0, 512, 256);
  if (st.stripes) { ctx.fillStyle = st.stripes; for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 30, 256); }
  if (st.deco === 'rainbow') ['#e8455a', '#f5913e', '#f6d04d', '#5cc46a', '#5b9bd5', '#9b6bd1'].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(256, 250, 210 - i * 13, Math.PI, 0); ctx.stroke(); });
  const draw = (f, n) => { for (let i = 0; i < n; i++) f(40 + (i % 2 ? 432 : 0), 50 + Math.floor(i / 2) * 75); };
  if (st.deco === 'hearts') { ctx.fillStyle = '#e0577f'; draw((x, y) => { ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.bezierCurveTo(x - 22, y - 8, x - 8, y - 22, x, y - 8); ctx.bezierCurveTo(x + 8, y - 22, x + 22, y - 8, x, y + 12); ctx.fill(); }, 6); }
  if (st.deco === 'paws') { ctx.fillStyle = '#a0673f'; draw((x, y) => { ctx.beginPath(); ctx.ellipse(x, y + 6, 12, 10, 0, 0, Math.PI * 2); ctx.fill(); for (const [dx, dy] of [[-12, -10], [-4, -16], [4, -16], [12, -10]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 5, 0, Math.PI * 2); ctx.fill(); } }, 6); }
  if (st.deco === 'leaves') { ctx.fillStyle = '#c9773a'; draw((x, y) => { ctx.beginPath(); ctx.ellipse(x, y, 16, 9, 0.6, 0, Math.PI * 2); ctx.fill(); }, 6); }
  if (st.deco === 'dots') { ctx.fillStyle = '#dda951'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(20 + (i * 53) % 472, 20 + (i * 37) % 216, 4, 0, Math.PI * 2); ctx.fill(); } }
  if (st.border) { ctx.strokeStyle = st.border; ctx.lineWidth = 18; ctx.strokeRect(14, 14, 484, 228); }
  ctx.fillStyle = st.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = 78; ctx.font = `900 ${size}px Fredoka, Arial`;
  while (ctx.measureText(st.text).width > 400) { size -= 4; ctx.font = `900 ${size}px Fredoka, Arial`; }
  ctx.fillText(st.text, 256, st.deco === 'rainbow' ? 170 : 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (matMats[style] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
}
export function doormat(site, x, z, y, w, d, style) {
  cube(site.g, x, y + 0.015, z, w + 0.06, 0.03, d + 0.06, M.dark ?? mat('#4c5150'), false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matMaterial(style));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.035, z); m.receiveShadow = true; site.g.add(m);
  return m;
}

export const block = (x, z, w, d) => colliders.push({ x, z, w, d });
export function slab(x, z, w, d, top, material) { // world-space raised surface (sidewalks, paths)
  cube(world, x, top - 0.13, z, w, 0.26, d, material, false);
  raised.push({ x, z, w, d, y: top });
}

// A building site with its own local frame: the front faces local +z.
export class Site {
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
    // Low things (under ~1.8 high, like counters) only block up to their top, so you can jump over them.
    if (solid) colliders.push(h <= 1.8 ? { ...this.rect(x, z, w, d), y0: y - h / 2 - 0.3, y1: y + h / 2 } : this.rect(x, z, w, d));
    return m;
  }
  solid(x, z, w, d) { colliders.push(this.rect(x, z, w, d)); }
  floor(x, z, w, d, top, material) { this.box(x, top - 0.15, z, w, 0.3, d, material, { cast: false }); raised.push({ ...this.rect(x, z, w, d), y: top }); }
  room(name, x, z, w, d, extra = {}) { rooms.push({ name, site: this, ...this.rect(x, z, w, d), ...extra }); }

  // ---- Buildings with more than one floor ----
  // A collider that only applies between heights y0 and y1 (one floor's walls and furniture).
  solidAt(x, z, w, d, y0, y1) { const c = { ...this.rect(x, z, w, d), y0, y1 }; colliders.push(c); return c; }
  // A floor slab whose top is at `top` (walkable), drawn into `parent`.
  floorAt(x, z, w, d, top, material, parent = this.g, thick = 0.3) {
    cube(parent, x, top - thick / 2, z, w, thick, d, material, false);
    raised.push({ ...this.rect(x, z, w, d), y: top });
  }
  // A wall standing on `base` (like wall(), but its colliders only block that floor).
  wallAt(axis, at, from, to, base, h, t, material, openings = [], parent = this.walls) {
    const seg = (a, b, y0, y1, solid) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const c = (a + b) / 2, len = b - a, cy = base + (y0 + y1) / 2, hh = y1 - y0;
      const m = axis === 'x' ? cube(parent, c, cy, at, len, hh, t, material) : cube(parent, at, cy, c, t, hh, len, material);
      wallMeshes.push(m);
      if (solid) { if (axis === 'x') this.solidAt(c, at, len, t, base - 0.2, base + h); else this.solidAt(at, c, t, len, base - 0.2, base + h); }
    };
    let cur = from;
    for (const o of [...openings].sort((p, q) => p.c - q.c)) {
      const a = o.c - o.w / 2, b = o.c + o.w / 2;
      seg(cur, a, 0, h, true);
      if (o.y0 > 0) { seg(a, b, 0, o.y0, true); this.pane(axis, at, o.c, o.w, base + o.y0, base + o.y1, t, parent); }
      seg(a, b, o.y1, h, false);
      cur = b;
    }
    seg(cur, to, 0, h, true);
  }
  // A straight flight of stairs along local z, from z0 (height y0) up to z1 (height y1), with
  // banisters on both sides. Under the top end it's solid on the lower floor.
  stairs(x, z0, z1, width, y0, y1, material, railMat, parent = this.g) {
    const n = Math.max(2, Math.round((y1 - y0) / 0.34)), rise = (y1 - y0) / n, run = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const top = y0 + rise * (i + 1), zc = z0 + run * (i + 0.5);
      cube(parent, x, (y0 + top) / 2, zc, width, top - y0, Math.abs(run) + 0.02, material, false);
      raised.push({ ...this.rect(x, zc, width, Math.abs(run)), y: top });
    }
    const len = Math.abs(z1 - z0), zm = (z0 + z1) / 2, slope = Math.atan2(y1 - y0, len);
    for (const sx of [-1, 1]) {
      const bx = x + sx * (width / 2 + 0.08);
      this.solidAt(bx, zm, 0.2, len, y0 - 0.5, y1 + 3);
      const rail = cube(parent, bx, (y0 + y1) / 2 + 1.1, zm, 0.12, 0.12, Math.hypot(len, y1 - y0), railMat, false);
      rail.rotation.x = z1 < z0 ? slope : -slope;
      for (let i = 0; i <= n; i += 2) { const t = i / n; cube(parent, bx, y0 + (y1 - y0) * t + 0.55, z0 + (z1 - z0) * t, 0.08, 1.1, 0.08, railMat, false); }
    }
    // Lower floor: you can't walk into the high end from beneath.
    this.solidAt(x, z1 + Math.sign(z1 - z0) * 0.3, width, 0.6, y0 - 0.5, y1 - 1.0);
  }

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
    for (const side of [-1, 1]) cube(parent, x + side * (w / 2 + 0.11), (h + 0.14) / 2, z - 0.05, 0.22, h + 0.14, 0.58, frameMat);
    cube(parent, x, h + 0.07, z - 0.05, w + 0.44, 0.14, 0.58, frameMat);
    doors.push({ pivots, ...this.toWorld(x, z), t: 0, site: this });
    // A glowing outline of the doorway and an arrow on the floor, for finding the way out from inside.
    const ex = new THREE.Group(); ex.position.set(x, parent.position.y, z); ex.visible = false; this.g.add(ex);
    for (const sx of [-1, 1]) cube(ex, sx * (w / 2 + 0.05), h / 2, 0, 0.14, h, 0.14, EXIT_MAT, false);
    cube(ex, 0, h + 0.05, 0, w + 0.24, 0.14, 0.14, EXIT_MAT, false);
    const wo = label(ex, 'WAY OUT', 0, h + 0.55, 0, 1.8, 0.5, '#ff6fa3', '#ffffff', 900); wo.rotation.y = Math.PI; wo.material.side = THREE.FrontSide; // readable from inside only
    const arrow = new THREE.Mesh(ARROW_GEO, EXIT_MAT); arrow.position.set(0, 0.6, -1.6); arrow.scale.setScalar(1.3); ex.add(arrow);
    exits.push({ site: this, group: ex, arrow, inside: this.toWorld(x, z - 1.6) });
  }
}

// Pitched roof with gable ends; ridge runs along local x.
export function quad(parent, pts, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  g.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function gableRoof(parent, cz, w, d, eave, rise, roofMat, endMat, overhang = 0.7) {
  const hw = w / 2 + overhang, hd = d / 2 + overhang, top = eave + rise;
  const rm = roofMat.clone(); rm.side = THREE.DoubleSide;
  const em = endMat.clone(); em.side = THREE.DoubleSide;
  quad(parent, [[-hw, eave, cz + hd], [hw, eave, cz + hd], [hw, top, cz], [-hw, top, cz]], rm);
  quad(parent, [[-hw, top, cz], [hw, top, cz], [hw, eave, cz - hd], [-hw, eave, cz - hd]], rm);
  for (const x of [-w / 2, w / 2]) quad(parent, [[x, eave, cz + d / 2], [x, top, cz], [x, eave, cz - d / 2]], em);
  cube(parent, 0, top + 0.08, cz, w + overhang * 2 + 0.1, 0.18, 0.3, roofMat);
}

// Interior furniture, all built in a site's local frame. rot is 0 or ±π/2.
export function shelfUnit(site, x, z, len, rot, frame, board, trim) {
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
export function counter(site, x, z, w, d, body, top, { kick = null } = {}) {
  site.box(x, 0.3 + (SCALE.counter - 0.1) / 2, z, w, SCALE.counter - 0.1, d, body, { solid: true });
  site.box(x, 0.3 + SCALE.counter - 0.05, z, w + 0.14, 0.1, d + 0.14, top);
  raised.push({ ...site.rect(x, z, w + 0.14, d + 0.14), y: 0.3 + SCALE.counter }); // land on top after a jump
  if (kick) site.box(x, 0.38, z, w - 0.1, 0.16, d + 0.02, kick, { cast: false });
}
export function table(site, x, z, w, d, legs, top) {
  for (const dx of [-w / 2 + 0.2, w / 2 - 0.2]) for (const dz of [-d / 2 + 0.2, d / 2 - 0.2]) site.box(x + dx, 0.3 + (SCALE.table - 0.12) / 2, z + dz, 0.16, SCALE.table - 0.12, 0.16, legs);
  site.box(x, 0.3 + SCALE.table - 0.06, z, w, 0.12, d, top);
  site.box(x, 0.3 + 0.35, z, w - 0.4, 0.06, d - 0.4, legs);
  site.solid(x, z, w, d);
}
// Floor marking for spots reserved for next sprint's machines and displays.
export function reservedSpot(site, x, z, w, d, text, color = '#e6b74f', flip = false) {
  const m = mat(color, 0.6);
  site.box(x, 0.31, z, w, 0.02, d, mat('#fff6dc', 0.7), { cast: false });
  for (const [px, pz, pw, pd] of [[x, z - d / 2, w, 0.14], [x, z + d / 2, w, 0.14], [x - w / 2, z, 0.14, d], [x + w / 2, z, 0.14, d]]) site.box(px, 0.325, pz, pw, 0.02, pd, m, { cast: false });
  const l = label(site.g, text, x, 0.34, flip ? z - d / 2 + 0.55 : z + d / 2 - 0.55, Math.min(w - 0.4, 4.2), 0.6, null, color, 800);
  l.rotation.x = -Math.PI / 2; if (flip) l.rotation.z = Math.PI; // flip: reads from the -z side
}
export function awning(parent, x, y, z, w, depth, a, b, stripes) {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const m = i % 2 ? b : a;
    const s = cube(parent, x - w / 2 + sw * (i + 0.5), y, z + depth / 2 - 0.1, sw, 0.12, depth, m);
    s.rotation.x = 0.32;
    const f = mesh(cylGeo, m, parent, x - w / 2 + sw * (i + 0.5), y - depth * 0.32 - 0.12, z + depth * 0.95, sw * 0.5, 0.2, sw * 0.5);
    f.rotation.z = Math.PI / 2; f.scale.set(sw / 2, sw, sw / 2);
  }
}
export function lantern(parent, x, y, z) {
  cube(parent, x, y + 0.55, z - 0.15, 0.12, 0.12, 0.5, M.dark);
  mesh(cylGeo, M.dark, parent, x, y + 0.36, z + 0.05, 0.36, 0.08, 0.36);
  mesh(cylGeo, mat('#ffe1a0', 0.3, { emissive: '#ffcf7a', emissiveIntensity: 0.6 }), parent, x, y, z + 0.05, 0.28, 0.6, 0.28);
  mesh(cylGeo, M.dark, parent, x, y - 0.33, z + 0.05, 0.32, 0.07, 0.32);
}

// ---------------------------------------------------------------------------
// Detailed flowers, batched into a few instanced meshes.
// ---------------------------------------------------------------------------
export const flowerBatches = { stem: [], leaf: [], petal: [], center: [] };
export const dummy = new THREE.Object3D();
export const pushPart = (list, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, color) => {
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  list.push({ m: dummy.matrix.clone(), color });
};
export const PALETTES = {
  candy: ['#f37c9c', '#ffd166', '#fffaf0', '#c98bdb', '#ff9f80'],
  pink: ['#f37c9c', '#f9a8c0', '#fffaf0'],
  sunny: ['#ffd166', '#ff9f80', '#fffaf0'],
  cool: ['#c98bdb', '#8fb8ff', '#fffaf0'],
};
export function flower(x, z, color, s = 1, base = 0) {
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
export function flowerBed(x, z, w, d, palette, { edge = M.stone, solid = true, density = 2.4 } = {}) {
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
export function flowerCircle(x, z, r, palette) {
  mesh(cylGeo, M.stone, world, x, 0.25, z, r * 2, 0.5, r * 2, false);
  mesh(cylGeo, M.soil, world, x, 0.4, z, r * 2 - 0.4, 0.22, r * 2 - 0.4, false);
  for (let ring = 0; ring < 4; ring++) {
    const rr = (r - 0.45) * (ring + 0.5) / 4, n = Math.max(4, Math.round(rr * 7));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + ring; flower(x + Math.cos(a) * rr, z + Math.sin(a) * rr, palette[(i + ring) % palette.length], 1.05, 0.5); }
  }
  block(x, z, r * 1.8, r * 1.8);
}
export function buildFlowers() {
  const make = (list, geometry, material, colored) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((p, i) => { im.setMatrixAt(i, p.m); if (colored) im.setColorAt(i, new THREE.Color(p.color)); });
    im.castShadow = false; im.receiveShadow = true; world.add(im);
  };
  make(flowerBatches.stem, lowCyl, mat('#4f8a4d'));
  make(flowerBatches.leaf, lowSphere, mat('#69a45a'));
  make(flowerBatches.petal, lowSphere, mat('#ffffff', 0.7), true);
  make(flowerBatches.center, lowSphere, mat('#f2b33d', 0.6));
}

export const SW = 0.2; // sidewalk / path top height

// ---------------------------------------------------------------------------
// Street furniture and greenery
// ---------------------------------------------------------------------------
// Low white picket fence along both streets, with gaps at the paths.
export function fence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.55), along = x1 !== x0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    cube(world, x, 0.55, z, 0.16, 1.1, 0.12, M.white);
  }
  for (const y of [0.45, 0.85]) cube(world, (x0 + x1) / 2, y, (z0 + z1) / 2, along ? len : 0.08, 0.1, along ? 0.08 : len, M.white);
  block((x0 + x1) / 2, (z0 + z1) / 2, along ? len : 0.3, along ? 0.3 : len);
}
export function tree(x, z, s = 1, pit = false) {
  const t = new THREE.Group(); t.position.set(x, 0, z); world.add(t);
  if (pit) { cube(t, 0, 0.21, 0, 1.9, 0.04, 1.9, M.soil, false); }
  mesh(cylGeo, M.wood, t, 0, 2.1 * s, 0, 0.5 * s, 4.2 * s, 0.5 * s);
  ball(t, -0.9 * s, 5.0 * s, 0, 1.8 * s, 1.6 * s, 1.6 * s, M.leaf);
  ball(t, 0.8 * s, 5.4 * s, 0.25 * s, 1.85 * s, 1.75 * s, 1.7 * s, M.leaf2);
  ball(t, 0, 6.5 * s, -0.15 * s, 1.6 * s, 1.5 * s, 1.6 * s, M.leaf);
  block(x, z, 0.9 * s + 0.3, 0.9 * s + 0.3);
}
export function bush(x, z, s = 1) {
  ball(world, x - 0.5 * s, 0.62 * s, z, 0.8 * s, 0.65 * s, 0.7 * s, M.leaf2);
  ball(world, x + 0.42 * s, 0.6 * s, z + 0.2 * s, 0.75 * s, 0.6 * s, 0.75 * s, M.leaf);
  ball(world, x, 0.85 * s, z - 0.3 * s, 0.7 * s, 0.6 * s, 0.65 * s, M.leaf2);
  block(x, z, 2 * s, 1.6 * s);
}
// rot: the direction the sitter faces (bench front is local +z).
export function bench(x, z, rot, y = SW) {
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
  seats.push({ x, z, rot, y });
}
export function trashcan(x, z, y = SW) {
  const b = new THREE.Group(); b.position.set(x, y, z); world.add(b);
  mesh(cylGeo, mat('#4d5c58', 0.7, { metalness: 0.35 }), b, 0, 0.72, 0, 0.9, 1.35, 0.9);
  mesh(cylGeo, M.dark, b, 0, 1.45, 0, 1.0, 0.14, 1.0);
  mesh(cylGeo, M.gold, b, 0, 0.22, 0, 0.98, 0.1, 0.98);
  block(x, z, 1.1, 1.1);
}
// Street lamps share one glow material and a halo sprite each, so night can brighten them all.
export const LAMP_GLOW = mat('#ffe7b0', 0.3, { emissive: '#ffd27a', emissiveIntensity: 0.45 });
export const lampHalos = [];
let haloTex = null;
function lampHalo() {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,226,160,1)'); grd.addColorStop(0.35, 'rgba(255,210,130,.45)'); grd.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }));
  s.scale.set(4.5, 4.5, 1); lampHalos.push(s); return s;
}
export function lamp(x, z, y = SW) {
  const l = new THREE.Group(); l.position.set(x, y, z); world.add(l);
  mesh(cylGeo, M.dark, l, 0, 0.25, 0, 0.5, 0.5, 0.5);
  mesh(cylGeo, M.dark, l, 0, 2.9, 0, 0.18, 5.6, 0.18);
  mesh(cylGeo, M.dark, l, 0, 5.75, 0, 0.7, 0.12, 0.7);
  ball(l, 0, 6.15, 0, 0.42, 0.5, 0.42, LAMP_GLOW);
  const halo = lampHalo(); halo.position.set(0, 6.15, 0); l.add(halo);
  mesh(coneGeo, M.dark, l, 0, 6.78, 0, 0.55, 0.42, 0.55);
  block(x, z, 0.6, 0.6);
}
export function planter(x, z, rot, palette) {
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

// ---------------------------------------------------------------------------
// Instancing: many small repeated props (jars, candies, pickets, orchard trees)
// collapse into one draw call per (parent, geometry, material).
// ---------------------------------------------------------------------------
const instBatches = new Map();
const instDummy = new THREE.Object3D();
export function inst(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, color = null, { rx = 0, rz = 0, cast = false } = {}) {
  const key = `${parent.uuid}|${geometry.uuid}|${material.uuid}`;
  let b = instBatches.get(key);
  if (!b) { b = { parent, geometry, material, cast, items: [] }; instBatches.set(key, b); }
  b.cast ||= cast;
  instDummy.position.set(x, y, z); instDummy.rotation.set(rx, ry, rz); instDummy.scale.set(sx, sy, sz); instDummy.updateMatrix();
  b.items.push({ m: instDummy.matrix.clone(), color });
}
export function flushInstances() {
  for (const b of instBatches.values()) {
    const im = new THREE.InstancedMesh(b.geometry, b.material, b.items.length);
    const tmp = new THREE.Color();
    b.items.forEach((it, i) => { im.setMatrixAt(i, it.m); if (it.color) im.setColorAt(i, tmp.set(it.color)); });
    im.castShadow = b.cast; im.receiveShadow = true; b.parent.add(im);
  }
  instBatches.clear();
}

// ---------------------------------------------------------------------------
// More surface textures. Each returns a material tiled to `w` × `h` world units.
// ---------------------------------------------------------------------------
function canvasMaterial(draw, size, w, h, cell, extra = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / cell, h / cell); tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, ...extra });
}
// Running-bond brick; one texture tile = 2 × 2 units.
export const brickMaterial = (base, mortar, w, h) => canvasMaterial((ctx, S) => {
  ctx.fillStyle = mortar; ctx.fillRect(0, 0, S, S);
  const rows = 8, bh = S / rows, bw = S / 4;
  for (let r = 0; r < rows; r++) for (let i = -1; i < 5; i++) {
    const x = i * bw + (r % 2 ? bw / 2 : 0);
    const shade = 0.88 + ((r * 7 + i * 13) % 9) / 40;
    const c = new THREE.Color(base).multiplyScalar(shade);
    ctx.fillStyle = `#${c.getHexString()}`; ctx.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
  }
}, 256, w, h, 2);
// Vertical wallpaper stripes with a thin accent line; one tile = 1.6 units wide.
export const stripeMaterial = (a, b, line, w, h) => canvasMaterial((ctx, S) => {
  ctx.fillStyle = a; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = b; ctx.fillRect(S / 2, 0, S / 2, S);
  ctx.fillStyle = line; ctx.fillRect(S / 2 - 3, 0, 6, S); ctx.fillRect(S - 3, 0, 6, S);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let y = 16; y < S; y += 64) for (const x of [S / 4, S * 3 / 4]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
}, 128, w, h, 1.6);
// Horizontal clapboard siding; one tile = 2 units.
export const sidingMaterial = (base, w, h) => canvasMaterial((ctx, S) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += S / 8) { ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(0, y + S / 8 - 5, S, 5); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, y, S, 3); }
}, 128, w, h, 2);
// Wood planks for porches and floors; one tile = 2 units.
export const plankMaterial = (base, w, h) => canvasMaterial((ctx, S) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += S / 6) { ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(x, 0, 3, S); }
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(i * S / 6, ((i * 53) % S), S / 6, 3); }
}, 128, w, h, 2);
// Soft mottled grass so large lawns don't read as flat colour; one tile = 12 units.
export const grassMaterial = (w, h) => canvasMaterial((ctx, S) => {
  ctx.fillStyle = '#8dbb70'; ctx.fillRect(0, 0, S, S);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, rad = 6 + r() * 22;
    ctx.fillStyle = r() < 0.5 ? 'rgba(160,205,120,.22)' : 'rgba(95,150,80,.18)';
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, rad, 0, Math.PI * 2); ctx.fill(); }
  }
}, 256, w, h, 12, { roughness: 1 });

// A flat triangle, for bunting pennants.
export const triGeo = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1, 0], 3));
  g.computeVertexNormals(); return g;
})();
