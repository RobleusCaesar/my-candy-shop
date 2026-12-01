import * as THREE from 'three';
import {
  SW, mat, M, boxGeo, cylGeo, coneGeo, domeGeo, mesh, cube, ball, label, world, raised, Site, gableRoof,
  inst, brickMaterial, stripeMaterial, sidingMaterial, plankMaterial, tileMaterial, flower, PALETTES,
} from './kit.js';
import { board, D, HOUSE, WINDOW_GLOW, bushAt } from './decor.js';
import { doormat } from './kit.js';

/*
 * The bigger buildings you can walk all through:
 *   - Maple Manor: two houses merged into one two-storey home (living room, kitchen, office,
 *     library; upstairs two bedrooms, a bathroom and a playroom, with a telescope).
 *   - Sugarbell City Hall: two grand floors at the east end of Maple Street, with a clock,
 *     a portico of four columns and the mayor's office looking out over the fields.
 *   - The old coffee shop: boarded up and for sale.
 *
 * Multi-storey buildings put everything upstairs in `site.upper`, which hides while you're
 * downstairs (so the camera can see in), and give their walls and furniture colliders that
 * only apply on their own floor.
 */

const pick = (list, i) => list[i % list.length];
const BOOKS = ['#c95367', '#4d8d82', '#dda951', '#6c7d9a', '#7a4a32', '#e87991', '#5b9bd5', '#9b6bd1'];
export const W = {
  wood: mat('#8a5a3c'), oak: mat('#b07a4e'), darkWood: mat('#5e3f2e'), white: mat('#fffaf0', 0.6), cream: mat('#fff3e4'),
  tile: mat('#f4f7f6', 0.3), porcelain: mat('#ffffff', 0.25), chrome: mat('#cfd8dc', 0.25, { metalness: 0.6 }),
  brass: mat('#c9a04a', 0.35, { metalness: 0.5 }), green: mat('#3f6a52', 0.6), leather: mat('#7a3e2e', 0.5), navy: mat('#2f3e66', 0.6),
  rail: mat('#fffaf0', 0.5), stair: mat('#c9a47c', 0.7), stone: mat('#e8e2d6', 0.7), marble: mat('#f2efe8', 0.25),
};

// ---------------------------------------------------------------------------
// Furniture (site-local coordinates; `fl` is the floor height; parent is a floor's group)
// ---------------------------------------------------------------------------
function bed(par, s, x, z, fl, accent, { w = 2.6, len = 4.1 } = {}) {
  cube(par, x, fl + 0.3, z, w, 0.45, len, HOUSE.bedFrame, false);
  cube(par, x, fl + 0.66, z, w - 0.2, 0.3, len - 0.2, HOUSE.mattress, false);
  cube(par, x, fl + 0.84, z + 0.55, w - 0.12, 0.1, len - 1.4, accent, false);
  ball(par, x, fl + 0.98, z - len / 2 + 0.6, w * 0.33, 0.2, 0.42, M.white);
  cube(par, x, fl + 0.95, z - len / 2 - 0.05, w + 0.1, 1.7, 0.18, HOUSE.bedFrame, false);
  s.solidAt(x, z, w + 0.1, len + 0.1, fl - 0.3, fl + 2);
  return { site: s, ...s.toWorld(x, z), feet: s.toWorld(x, z + len / 2 - 0.35), side: s.toWorld(x + w / 2 + 0.9, z + 0.6), top: fl + 1.0, yaw: s.rot, level: fl };
}
export function bookshelf(par, s, x, z, fl, w, facing = 1, h = 3.4) { // along local x, books facing +z (facing 1) or -z
  const d = 0.6;
  cube(par, x, fl + h / 2, z, w, h, d, W.darkWood, false);
  for (let r = 0; r < 4; r++) {
    const y = fl + 0.35 + r * (h - 0.4) / 4;
    cube(par, x, y - 0.06, z + facing * 0.02, w - 0.12, 0.06, d - 0.04, W.oak, false);
    let bx = x - w / 2 + 0.2;
    for (let i = 0; bx < x + w / 2 - 0.25; i++) {
      const bw = 0.12 + ((i * 7 + r * 3) % 4) * 0.03, bh = 0.45 + ((i * 5 + r) % 3) * 0.08;
      inst(par, boxGeo, D.white, bx + bw / 2, y + bh / 2, z + facing * 0.05, bw - 0.01, bh, 0.42, 0, pick(BOOKS, i * 3 + r));
      bx += bw + 0.01;
    }
  }
  s.solidAt(x, z, w, d + 0.1, fl - 0.3, fl + h);
}
export function bookshelfZ(par, s, x, z, fl, len, facing = 1, h = 3.4) { // along local z, books facing +x (facing 1) or -x
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2; par.add(g);
  const fake = { solidAt() {} };
  bookshelf(g, fake, 0, 0, fl, len, 1, h);
  s.solidAt(x, z, 0.7, len, fl - 0.3, fl + h);
}
export function rug(par, x, z, fl, w, d, color, border = '#fff3e4') {
  cube(par, x, fl + 0.012, z, w, 0.02, d, mat(border, 0.95), false);
  cube(par, x, fl + 0.022, z, w - 0.4, 0.02, d - 0.4, mat(color, 0.95), false);
}
export function plant(par, s, x, z, fl, size = 1) {
  mesh(cylGeo, D.terracotta, par, x, fl + 0.35 * size, z, 0.7 * size, 0.7 * size, 0.7 * size);
  ball(par, x, fl + 1.1 * size, z, 0.5 * size, 0.6 * size, 0.5 * size, D.leaf);
  ball(par, x + 0.2 * size, fl + 1.5 * size, z - 0.1, 0.32 * size, 0.4 * size, 0.32 * size, D.leaf2);
  s.solidAt(x, z, 0.8 * size, 0.8 * size, fl - 0.3, fl + 2);
}
export function armchair(par, s, x, z, fl, color, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, fl, z); g.rotation.y = ry; par.add(g);
  const m = mat(color, 0.8);
  cube(g, 0, 0.35, 0, 1.3, 0.5, 1.2, m, false); cube(g, 0, 0.95, -0.5, 1.3, 1.0, 0.25, m, false);
  for (const sx of [-1, 1]) cube(g, sx * 0.58, 0.65, 0, 0.22, 0.5, 1.2, m, false);
  cube(g, 0, 0.64, 0.06, 1.0, 0.12, 0.95, mat('#fff3e4', 0.9), false);
  s.solidAt(x, z, 1.3, 1.3, fl - 0.3, fl + 1.5);
}
export function chair(par, x, z, fl, ry, color = W.wood) {
  const g = new THREE.Group(); g.position.set(x, fl, z); g.rotation.y = ry; par.add(g);
  cube(g, 0, 0.7, 0, 0.7, 0.08, 0.7, color, false);
  for (const lx of [-0.28, 0.28]) for (const lz of [-0.28, 0.28]) cube(g, lx, 0.35, lz, 0.07, 0.7, 0.07, W.darkWood, false);
  cube(g, 0, 1.15, -0.32, 0.7, 0.9, 0.07, color, false);
}
export function table(par, s, x, z, fl, w, d, top = W.oak, h = 1.05) {
  cube(par, x, fl + h, z, w, 0.1, d, top, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cube(par, x + sx * (w / 2 - 0.15), fl + h / 2, z + sz * (d / 2 - 0.15), 0.12, h, 0.12, W.darkWood, false);
  s.solidAt(x, z, w, d, fl - 0.3, fl + h + 0.4);
}
function windowGlowZ(par, s, x, y, z, w, h) { cube(par, x, y, z, 0.02, h, w, WINDOW_GLOW, false); }

// A TV on a stand or a wall, set up like the cottages' TVs (see main.js sitAndWatch).
function tvScreen(par, x, y, z, ry, w = 1.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g);
  cube(g, 0, 0, 0, w + 0.16, w * 0.62, 0.12, HOUSE.screen, false);
  const screen = cube(g, 0, 0, 0.07, w, w * 0.54, 0.02, HOUSE.tvGlow, false);
  return screen;
}

// ---------------------------------------------------------------------------
// Maple Manor: two storeys where two cottages used to stand.
// ---------------------------------------------------------------------------
export function mapleManor({ x, z, name }) {
  const s = new Site(x, z, 0);
  const w = 24, d = 16, FL1 = 0.55, FL2 = 6.2, H = 12, t = 0.3, hw = w / 2;
  s.upper = new THREE.Group(); s.g.add(s.upper);
  const up = s.upper, g = s.g;
  const siding = sidingMaterial('#f2dfe8', w, H), trim = M.white, accent = mat('#7a5a9a'), roofMat = mat('#6f6a8f');
  const lower = FL2;                       // height of the lower band of the outside walls
  const win = (c, y0 = 2.0, y1 = 4.3, ww = 2.2) => ({ c, w: ww, y0, y1 });
  const upWin = (c, ww = 2.2) => ({ c, w: ww, y0: 1.2, y1: 3.6 });

  // ---- Outside walls: a lower band (blocks every floor) and an upper band ----
  s.wall('x', 0, -hw, hw, lower, t, siding, [{ c: 0, w: 2.8, y0: 0, y1: 4.4 }, win(-7.5), win(7.5)], s.facade);
  s.wallAt('x', 0, -hw, hw, lower, H - lower, t, siding, [upWin(-7.5), upWin(0, 1.8), upWin(7.5)], s.facade);
  s.door(0, 0.05, 2.6, 4.4, M.white, accent);
  s.wall('x', -d, -hw - 0.15, hw + 0.15, lower, t, siding, [win(-11, 2.0, 4.3, 1.6), win(7.5)]); // office TV hangs at x -8
  s.wallAt('x', -d, -hw - 0.15, hw + 0.15, lower, H - lower, t, siding, [upWin(-7.5), upWin(7.5)]);
  for (const sx of [-1, 1]) {
    s.wall('z', sx * hw, -d, 0, lower, t, siding, [win(-4), win(-12)]);
    s.wallAt('z', sx * hw, -d, 0, lower, H - lower, t, siding, [upWin(-4), upWin(-12)]);
  }
  // Trim band between the storeys and corner boards.
  cube(s.facade, 0, lower, 0.18, w + 0.4, 0.3, 0.12, trim);
  for (const sx of [-1, 1]) cube(g, sx * (hw + 0.1), H / 2, -d / 2, 0.15, 0.3, d + 0.3, trim);
  // Roof (ridge along x) with two chimneys.
  gableRoof(s.roof, -d / 2, w, d, H, 4.2, roofMat, sidingMaterial('#f2dfe8', d, 4));
  for (const cx of [-7, 8]) cube(s.roof, cx, H + 3.6, -d / 2 - 1.5, 1.3, 3, 1.3, brickMaterial('#a65e4a', '#e2d3c0', 1.3, 3));
  // Shutters and glowing panes on the outside.
  for (const sx of [-1, 1]) for (const [y, yy] of [[3.15, 0], [lower + 2.4, 1]]) {
    s.box(sx * 7.5, y, 0.17, 2.0, 2.2, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
    for (const k of [-1, 1]) cube(s.facade, sx * 7.5 + k * 1.45, y, 0.2, 0.55, 2.4, 0.06, accent);
    if (yy) s.box(0, y, 0.17, 1.6, 2.2, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
  }
  // Front porch across the middle, with posts, a little roof and steps.
  s.floor(0, 1.3, 11, 2.6, FL1, plankMaterial('#d8c3a2', 11, 2.6));
  for (const px of [-5.3, 5.3]) { cube(g, px, 2.85, 2.45, 0.24, 4.6, 0.24, M.white); s.solid(px, 2.45, 0.3, 0.3); }
  cube(s.facade, 0, 5.1, 1.35, 11.6, 0.22, 3.0, roofMat);
  s.floor(0, 2.95, 2.4, 0.7, 0.28, M.stone);
  for (const sx of [-1, 1]) { cube(g, sx * 3.6, 1.4, 2.5, 3.2, 0.1, 0.1, M.white); for (let i = 0; i < 6; i++) cube(g, sx * (2.2 + i * 0.55), 1.0, 2.5, 0.08, 0.8, 0.08, M.white); s.solid(sx * 3.6, 2.5, 3.2, 0.3); }
  board(s.facade, [{ text: name, size: 0.6 }], 3.2, 3.6, 0.2, 1.6, 0.45, '#fffaf0', '#5a4a6a');

  // ---- Ground floor ----
  s.floor(0, -d / 2, w - 0.3, d - 0.3, FL1, plankMaterial('#c9a47c', w, d));
  const gh = FL2 - FL1 - 0.3; // interior wall height downstairs
  const paperA = stripeMaterial('#fff8ef', '#fde4ea', '#f1d6c0', 8, gh), paperB = stripeMaterial('#fff8ef', '#e4f1ea', '#d9e6d2', 8, gh);
  s.wallAt('z', -3, -d, 0, FL1, gh, 0.2, paperA, [{ c: -4, w: 2.4, y0: 0, y1: 4 }, { c: -13, w: 2.4, y0: 0, y1: 4 }], g);
  s.wallAt('z', 3, -d, 0, FL1, gh, 0.2, paperB, [{ c: -1.5, w: 2.2, y0: 0, y1: 4 }, { c: -14, w: 2.4, y0: 0, y1: 4 }], g);
  s.wallAt('x', -8, -hw, -3, FL1, gh, 0.2, paperA, [], g);
  s.wallAt('x', -8, 3, hw, FL1, gh, 0.2, paperB, [], g);
  // Stairs up the middle, from the hall toward the back.
  s.stairs(1.5, -3.0, -11.8, 2.4, FL1, FL2, W.stair, W.rail, g);
  doormat(s, 0, -1.2, FL1, 2.4, 1.1, 'leaves');
  // Coat rack and a little hall table by the door.
  mesh(cylGeo, W.darkWood, g, -2.4, FL1 + 1.6, -0.8, 0.12, 3.2, 0.12); for (let k = 0; k < 4; k++) ball(g, -2.4 + Math.cos(k * 1.6) * 0.2, FL1 + 3.1, -0.8 + Math.sin(k * 1.6) * 0.2, 0.08, 0.08, 0.08, W.brass);
  s.solidAt(-2.4, -0.8, 0.5, 0.5, FL1 - 0.3, FL1 + 3);

  // Living room (front left): couch facing a TV, armchair, rug, fireplace.
  const ux = -11.2, uz = -4.2;
  const couch = mat('#7a5a9a', 0.85);
  cube(g, ux, FL1 + 0.35, uz, 1.1, 0.5, 2.8, couch, false); cube(g, ux - 0.4, FL1 + 0.95, uz, 0.3, 0.8, 2.8, couch, false);
  for (const k of [-1, 1]) cube(g, ux + 0.05, FL1 + 0.7, uz + k * 1.3, 1.0, 0.45, 0.25, couch, false);
  for (const k of [-0.6, 0.6]) cube(g, ux + 0.08, FL1 + 0.66, uz + k, 0.95, 0.14, 1.1, mat('#fff3e4', 0.9), false);
  s.solidAt(ux, uz, 1.2, 2.9, FL1 - 0.3, FL1 + 1.5);
  const tvx = -6.2;
  cube(g, tvx, FL1 + 0.4, uz, 0.7, 0.8, 2.2, HOUSE.bedFrame, false); s.solidAt(tvx, uz, 0.8, 2.3, FL1 - 0.3, FL1 + 2.6);
  const screen = tvScreen(g, tvx, FL1 + 1.6, uz, -Math.PI / 2, 1.9);
  rug(g, (ux + tvx) / 2, uz, FL1, 3.6, 3.4, '#c9d8f7');
  armchair(g, s, -6.8, -1.2, FL1, '#e86a92', Math.PI);
  plant(g, s, -11.2, -0.9, FL1);
  plant(g, s, -3.9, -7.2, FL1, 0.8);
  // Kitchen and dining (front right).
  const fx = 11.2;
  cube(g, fx, FL1 + 1.7, -7.25, 1.2, 3.4, 1.1, HOUSE.fridge, false); cube(g, fx - 0.42, FL1 + 2.2, -6.67, 0.06, 1.2, 0.06, HOUSE.handle, false);
  s.solidAt(fx, -7.25, 1.3, 1.2, FL1 - 0.3, FL1 + 3.5);
  cube(g, 7.0, FL1 + 0.6, -7.3, 6.0, 1.2, 1.0, HOUSE.cabinet, false); cube(g, 7.0, FL1 + 1.25, -7.3, 6.1, 0.1, 1.08, HOUSE.counterTop, false);
  for (const dx of [-2, -1.4]) mesh(cylGeo, HOUSE.stove, g, 7 + dx, FL1 + 1.31, -7.3, 0.4, 0.03, 0.4);
  cube(g, 8.6, FL1 + 1.29, -7.3, 1.0, 0.04, 0.6, HOUSE.handle, false);
  mesh(cylGeo, mat('#e86a92', 0.4), g, 6.4, FL1 + 1.48, -7.3, 0.3, 0.32, 0.3);
  for (let i = 0; i < 5; i++) cube(g, 4.6 + i * 1.2, FL1 + 3.3, -7.62, 1.1, 1.0, 0.5, HOUSE.cabinet, false);
  s.solidAt(7.0, -7.3, 6.1, 1.1, FL1 - 0.3, FL1 + 3.5);
  table(g, s, 7.5, -3.4, FL1, 3.0, 1.6);
  mesh(cylGeo, mat('#fff1c9'), g, 7.5, FL1 + 1.25, -3.4, 0.3, 0.3, 0.3);
  for (const [cx, cz, ry] of [[6.6, -2.0, Math.PI], [8.4, -2.0, Math.PI], [6.6, -4.8, 0], [8.4, -4.8, 0]]) chair(g, cx, cz, FL1, ry, W.oak);
  // Office (back left): a desk facing a TV on the far wall.
  const deskZ = -12.6, chairZ = -11.2, ox = -8.2;
  cube(g, ox, FL1 + 1.0, deskZ, 3.2, 0.12, 1.3, W.darkWood, false);
  for (const sx of [-1, 1]) cube(g, ox + sx * 1.45, FL1 + 0.5, deskZ, 0.2, 1.0, 1.2, W.darkWood, false);
  cube(g, ox - 0.5, FL1 + 1.08, deskZ - 0.1, 0.9, 0.04, 0.6, mat('#3a3a44', 0.4), false);              // laptop base
  const lid = cube(g, ox - 0.5, FL1 + 1.35, deskZ - 0.38, 0.9, 0.55, 0.04, mat('#3a3a44', 0.4), false); lid.rotation.x = -0.25;
  mesh(cylGeo, W.brass, g, ox + 1.0, FL1 + 1.3, deskZ - 0.3, 0.1, 0.5, 0.1); mesh(coneGeo, mat('#3f6a52', 0.5), g, ox + 1.0, FL1 + 1.6, deskZ - 0.3, 0.3, 0.3, 0.3);
  s.solidAt(ox, deskZ, 3.3, 1.4, FL1 - 0.3, FL1 + 1.4);
  chair(g, ox, chairZ, FL1, Math.PI, W.leather);
  const officeScreen = tvScreen(g, ox, FL1 + 2.9, -d + 0.25, 0, 2.2);
  bookshelfZ(g, s, -11.55, -12, FL1, 5, 1);
  rug(g, ox, -11.8, FL1, 4.2, 3.2, '#a8d5c8');
  plant(g, s, -4.0, -15.2, FL1, 0.8);
  // Library (back right): shelves on two walls, reading chairs, a globe.
  bookshelf(g, s, 7.6, -15.55, FL1, 7.6, 1);
  bookshelfZ(g, s, 11.55, -11.6, FL1, 6, -1);
  armchair(g, s, 6.0, -10.0, FL1, '#4d8d82', Math.PI * 0.85);
  armchair(g, s, 9.0, -10.0, FL1, '#c95367', -Math.PI * 0.85);
  mesh(cylGeo, W.darkWood, g, 7.5, FL1 + 0.5, -11.5, 0.9, 1.0, 0.9); s.solidAt(7.5, -11.5, 1.0, 1.0, FL1 - 0.3, FL1 + 1.2);
  mesh(cylGeo, W.brass, g, 4.4, FL1 + 0.6, -14.8, 0.12, 1.2, 0.12); ball(g, 4.4, FL1 + 1.6, -14.8, 0.45, 0.45, 0.45, mat('#5b9bd5', 0.4));
  s.solidAt(4.4, -14.8, 0.9, 0.9, FL1 - 0.3, FL1 + 2);
  rug(g, 7.5, -11.8, FL1, 5, 4, '#e8c9a0');

  // ---- Upstairs (hidden while you're downstairs) ----
  const floorMat = plankMaterial('#d4b18a', w, d);
  for (const [cx, cz, fw, fd] of [[-5.85, -8, 12.3, 16], [7.35, -8, 9.3, 16], [1.5, -1.5, 2.4, 3], [1.5, -13.9, 2.4, 4.2]]) s.floorAt(cx, cz, fw, fd, FL2, floorMat, up);
  // Railing round the top of the stairwell.
  s.solidAt(1.5, -2.9, 2.6, 0.2, FL2 - 0.5, FL2 + 3);
  cube(up, 1.5, FL2 + 1.1, -2.9, 2.6, 0.12, 0.12, W.rail, false);
  for (let i = 0; i < 6; i++) cube(up, 0.3 + i * 0.48, FL2 + 0.55, -2.9, 0.08, 1.1, 0.08, W.rail, false);
  const uh = H - FL2 - 0.2;
  const paperC = stripeMaterial('#fffaf2', '#e7ecfb', '#d8dff0', 8, uh), paperD = stripeMaterial('#fffaf2', '#fff1cf', '#f1e0b8', 8, uh);
  s.wallAt('z', -3, -d, 0, FL2, uh, 0.2, paperC, [{ c: -4, w: 2.4, y0: 0, y1: 4 }, { c: -13, w: 2.4, y0: 0, y1: 4 }], up);
  s.wallAt('z', 3, -d, 0, FL2, uh, 0.2, paperD, [{ c: -1.5, w: 2.2, y0: 0, y1: 4 }, { c: -14, w: 2.4, y0: 0, y1: 4 }], up);
  s.wallAt('x', -8, -hw, -3, FL2, uh, 0.2, paperC, [], up);
  s.wallAt('x', -8, 3, hw, FL2, uh, 0.2, paperD, [], up);
  // Bedroom one (front left), with a telescope at the window.
  const bed1 = bed(up, s, -10.0, -5.8, FL2, mat('#e86a92', 0.85));
  cube(up, -11.4, FL2 + 0.45, -7.6, 0.8, 0.9, 0.7, HOUSE.bedFrame, false); s.solidAt(-11.4, -7.6, 0.9, 0.8, FL2 - 0.3, FL2 + 1);
  rug(up, -7.0, -4.2, FL2, 3, 4, '#ffd6e2');
  const tele = new THREE.Group(); tele.position.set(-7.5, FL2, -1.3); up.add(tele);
  for (let k = 0; k < 3; k++) { const leg = cube(tele, Math.cos(k * 2.1) * 0.35, 0.75, Math.sin(k * 2.1) * 0.35, 0.06, 1.6, 0.06, W.darkWood, false); leg.rotation.set(Math.sin(k * 2.1) * 0.25, 0, -Math.cos(k * 2.1) * 0.25); }
  const tube = mesh(cylGeo, W.brass, tele, 0, 1.75, 0.15, 0.28, 1.6, 0.28); tube.rotation.x = Math.PI / 2 - 0.35;
  mesh(cylGeo, W.navy, tele, 0, 1.47, -0.6, 0.12, 0.3, 0.12).rotation.x = Math.PI / 2 - 0.35;
  mesh(cylGeo, M.glass, tele, 0, 2.03, 0.9, 0.3, 0.02, 0.3).rotation.x = Math.PI / 2 - 0.35;
  s.solidAt(-7.5, -1.3, 0.9, 0.9, FL2 - 0.3, FL2 + 2.2);
  // Bedroom two (back left).
  const bed2 = bed(up, s, -10.0, -13.85, FL2, mat('#5b9bd5', 0.85));
  cube(up, -5.0, FL2 + 0.8, -15.4, 2.4, 1.6, 0.9, W.oak, false); s.solidAt(-5.0, -15.4, 2.5, 1.0, FL2 - 0.3, FL2 + 1.8);
  for (let i = 0; i < 3; i++) cube(up, -5.0, FL2 + 0.4 + i * 0.5, -14.94, 2.2, 0.03, 0.02, W.darkWood, false);
  rug(up, -7.0, -11.5, FL2, 3, 3, '#c9e3d6');
  // Bathroom (front right): tub, toilet, sink and mirror.
  cube(up, 10.6, FL2 + 0.55, -5.0, 1.8, 1.1, 4.0, W.porcelain, false); cube(up, 10.6, FL2 + 1.0, -5.0, 1.4, 0.3, 3.6, mat('#9fd3e6', 0.1, { transparent: true, opacity: 0.8 }), false);
  mesh(cylGeo, W.chrome, up, 10.6, FL2 + 1.7, -6.8, 0.08, 0.6, 0.08); s.solidAt(10.6, -5.0, 1.9, 4.1, FL2 - 0.3, FL2 + 1.6);
  cube(up, 4.6, FL2 + 0.45, -7.4, 0.8, 0.9, 0.6, W.porcelain, false); cube(up, 4.6, FL2 + 0.5, -6.9, 0.7, 0.2, 0.8, W.porcelain, false); cube(up, 4.6, FL2 + 1.25, -7.6, 0.8, 0.8, 0.3, W.porcelain, false);
  s.solidAt(4.6, -7.2, 0.9, 1.2, FL2 - 0.3, FL2 + 1.6);
  cube(up, 7.4, FL2 + 0.55, -7.45, 2.2, 1.1, 0.9, W.white, false); cube(up, 7.4, FL2 + 1.12, -7.45, 2.3, 0.08, 1.0, W.marble, false);
  mesh(cylGeo, W.porcelain, up, 7.4, FL2 + 1.18, -7.4, 0.8, 0.06, 0.6); mesh(cylGeo, W.chrome, up, 7.4, FL2 + 1.35, -7.75, 0.06, 0.35, 0.06);
  cube(up, 7.4, FL2 + 2.6, -7.86, 1.8, 1.4, 0.04, mat('#dff3ff', 0.05, { metalness: 0.6 }), false);
  s.solidAt(7.4, -7.45, 2.3, 1.0, FL2 - 0.3, FL2 + 1.6);
  cube(up, 7.6, FL2 + 0.015, -4.8, 1.6, 0.02, 1.0, mat('#7fd1c4', 0.95), false);
  for (const zz of [-3.6, -2.8]) cube(up, 11.85, FL2 + 2.4, zz, 0.06, 1.0, 0.5, mat(zz < -3 ? '#f9b4c6' : '#bfe6d9', 0.95), false);
  // Playroom (back right): toy chest, beanbags, a rocking horse and an easel.
  cube(up, 10.8, FL2 + 0.5, -15.2, 2.0, 1.0, 1.0, mat('#e0577f', 0.7), false); cube(up, 10.8, FL2 + 1.05, -15.2, 2.1, 0.1, 1.1, mat('#ffd166', 0.6), false);
  s.solidAt(10.8, -15.2, 2.1, 1.1, FL2 - 0.3, FL2 + 1.3);
  for (const [bx, bz, c] of [[5.0, -10.0, '#7cc4a4'], [6.6, -9.4, '#ffd166']]) { ball(up, bx, FL2 + 0.45, bz, 0.75, 0.5, 0.75, mat(c, 0.95)); s.solidAt(bx, bz, 1.3, 1.3, FL2 - 0.3, FL2 + 1); }
  const horse = new THREE.Group(); horse.position.set(9.0, FL2, -11.2); horse.rotation.y = -0.6; up.add(horse);
  for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 20, Math.PI * 0.6), W.oak, horse, sx * 0.3, 0.95, 0); r.rotation.set(0, Math.PI / 2, Math.PI * 1.2); }
  ball(horse, 0, 1.0, 0, 0.32, 0.3, 0.7, mat('#f6e3c8')); ball(horse, 0, 1.45, 0.6, 0.22, 0.32, 0.22, mat('#f6e3c8'));
  ball(horse, 0, 1.6, 0.85, 0.15, 0.13, 0.2, mat('#f6e3c8')); cube(horse, 0, 1.55, 0.45, 0.08, 0.4, 0.3, mat('#e86a92'), false);
  s.solidAt(9.0, -11.2, 1.4, 1.4, FL2 - 0.3, FL2 + 1.8);
  cube(up, 4.5, FL2 + 1.3, -15.3, 1.4, 1.8, 0.08, mat('#fffaf0'), false);
  for (let i = 0; i < 4; i++) ball(up, 4.1 + i * 0.25, FL2 + 1.4 + (i % 2) * 0.3, -15.24, 0.12, 0.12, 0.02, mat(pick(BOOKS, i * 2)));
  for (const sx of [-1, 1]) cube(up, 4.5 + sx * 0.6, FL2 + 0.9, -15.45, 0.06, 1.8, 0.06, W.oak, false);
  s.solidAt(4.5, -15.3, 1.5, 0.5, FL2 - 0.3, FL2 + 2);
  rug(up, 7.5, -12.0, FL2, 4.5, 3.5, '#f3c9d3');

  // Rooms: downstairs hides the upstairs; upstairs just the roof and front.
  s.room(name, 0, -d / 2, w - 0.4, d - 0.4, { y0: -1, y1: FL2 - 0.6, hide: [s.roof, s.facade, up] });
  s.room(`${name} · upstairs`, 0, -d / 2, w - 0.4, d - 0.4, { y0: FL2 - 0.6, y1: 99, hide: [s.roof, s.facade] });
  const lights = [];
  for (const y of [FL2 - 0.6, H - 0.6]) { const l = new THREE.PointLight('#ffd9a0', 0, 18, 1.6); l.position.set(0, y, -d / 2); (y > FL2 ? up : g).add(l); lights.push(l); }

  // ---- Yard: path, picket fence with a gate, bushes and flowers ----
  const pathLen = 3.6;
  const p = s.rect(0, 3.3 + pathLen / 2, 2.0, pathLen);
  for (let i = 0; i < 4; i++) { const q = s.toWorld(0, 3.6 + i * 0.95); mesh(cylGeo, M.stone, world, q.x, 0.04, q.z, 1.3, 0.08, 1.0, false); }
  raised.push({ ...p, y: 0.04 });
  const fz = 3.3 + pathLen - 0.15;
  for (const [a, b] of [[-hw - 0.5, -1.3], [1.3, hw + 0.5]]) {
    const n = Math.floor((b - a) / 0.5);
    for (let i = 0; i <= n; i++) { const q = s.toWorld(a + (b - a) * i / n, fz); inst(world, boxGeo, M.white, q.x, 0.5, q.z, 0.14, 1.0, 0.14); }
    const m = s.toWorld((a + b) / 2, fz);
    inst(world, boxGeo, M.white, m.x, 0.75, m.z, b - a, 0.08, 0.06); inst(world, boxGeo, M.white, m.x, 0.35, m.z, b - a, 0.08, 0.06);
    s.solid((a + b) / 2, fz, b - a, 0.3);
  }
  for (const sx of [-1, 1]) {
    for (const k of [0, 1]) { const q = s.toWorld(sx * (8 + k * 3), 0.9); bushAt(q.x, q.z, 0.8); }
    for (let i = 0; i < 10; i++) { const f = s.toWorld(sx * (6.5 + (i % 5) * 0.9), 2.2 + Math.floor(i / 5) * 0.6); flower(f.x, f.z, PALETTES.candy[i % 5], 0.9); }
  }
  for (const o of g.children) if (o.isMesh && o !== s.roof && o !== s.facade && o !== s.walls) o.castShadow = false;
  up.traverse(o => { if (o.isMesh) o.castShadow = false; });

  const door = s.toWorld(0, 0.8), gate = s.toWorld(0, fz + 0.9);
  // Watching TV: the couch in the living room and the desk in the office.
  const faceX = Math.PI / 2; // facing local +x (site isn't rotated)
  const tvs = [
    { screen, idleMaterial: HOUSE.tvGlow, faceYaw: faceX, seatY: FL1 + 0.73, name, level: FL1,
      seat: s.toWorld(ux + 0.15, uz), stand: s.toWorld(ux + 1.35, uz + 1.6),
      screenPos: { ...s.toWorld(tvx, uz), y: FL1 + 1.6 }, camPos: { ...s.toWorld(ux - 0.2, uz + 2.2), y: FL1 + 3.3 } },
    { screen: officeScreen, idleMaterial: HOUSE.tvGlow, faceYaw: Math.PI, seatY: FL1 + 0.78, name, level: FL1, label: 'Sit at the desk and watch TV',
      seat: s.toWorld(ox, chairZ), stand: s.toWorld(ox + 1.4, chairZ + 0.6),
      screenPos: { ...s.toWorld(ox, -d + 0.3), y: FL1 + 2.9 }, camPos: { ...s.toWorld(ox + 0.6, chairZ + 2.6), y: FL1 + 3.2 } },
  ];
  const telescope = { stand: s.toWorld(-7.5, -2.6), level: FL2, eye: { ...s.toWorld(-7.5, -1.0), y: FL2 + 2.2 }, look: { ...s.toWorld(-7.5, 60), y: FL2 + 1.5 }, faceYaw: 0 };
  return { door, gate, site: s, bed: bed1, beds: [bed1, bed2], light: lights[0], lights, name, tv: tvs[0], tvs, telescope, lock: lockDoor(s, 0) };
}

// A collider in a doorway that keeps you out until you own the place.
export function lockDoor(s, z = 0) { return s.solidAt(0, z - 0.35, 2.8, 0.5, -1, 8); }

// ---------------------------------------------------------------------------
// Sugarbell City Hall: east end of Maple Street, facing back down the street.
// ---------------------------------------------------------------------------
export function cityHall({ x, z }) {
  const s = new Site(x, z, -Math.PI / 2); // local +z (the front) faces west, down Maple Street
  const w = 28, d = 26, FL1 = 0.9, FL2 = 7.4, H = 14, t = 0.4, hw = w / 2;
  s.upper = new THREE.Group(); s.g.add(s.upper);
  const up = s.upper, g = s.g;
  const stoneWall = brickMaterial('#f1e6d2', '#ddd0b8', w, H), trim = mat('#fffaf0', 0.55), roofMat = mat('#6f9a8a', 0.5);
  const cream = mat('#fbf4e6', 0.7), slate = mat('#5f6f86', 0.6), red = mat('#c95367', 0.6);
  const win = (c, ww = 2.4) => ({ c, w: ww, y0: FL1 + 1.4, y1: FL1 + 4.8 });
  const upWin = (c, ww = 2.4, y0 = 1.4, y1 = 4.8) => ({ c, w: ww, y0, y1 });

  // ---- Outside walls ----
  s.wall('x', 0, -hw, hw, FL2, t, stoneWall, [{ c: 0, w: 4.4, y0: 0, y1: FL1 + 5.0 }, win(-6.5), win(6.5), win(-11), win(11)], s.facade);
  s.wallAt('x', 0, -hw, hw, FL2, H - FL2, t, stoneWall, [upWin(-11), upWin(-6.5), upWin(0, 3), upWin(6.5), upWin(11)], s.facade);
  s.wall('x', -d, -hw - 0.2, hw + 0.2, FL2, t, stoneWall, [win(-9), win(-4.5), win(4.5), win(9)]);
  // The mayor's office: a wall of tall windows looking out over the fields and mountains.
  s.wallAt('x', -d, -hw - 0.2, hw + 0.2, FL2, H - FL2, t, stoneWall, [upWin(-10, 3.2, 0.8, 5.2), upWin(-5, 3.2, 0.8, 5.2), upWin(0, 3.2, 0.8, 5.2), upWin(5, 3.2, 0.8, 5.2), upWin(10, 3.2, 0.8, 5.2)]);
  for (const sx of [-1, 1]) {
    s.wall('z', sx * hw, -d, 0, FL2, t, stoneWall, [win(-5), win(-13), win(-21)]);
    s.wallAt('z', sx * hw, -d, 0, FL2, H - FL2, t, stoneWall, [upWin(-5), upWin(-13), upWin(-21)]);
  }
  // Cornice, a band between floors, and a flat roof.
  cube(s.roof, 0, H + 0.3, -d / 2, w + 1.2, 0.6, d + 1.2, trim);
  cube(s.roof, 0, H + 0.05, -d / 2, w, 0.1, d, mat('#c9c2b4'));
  cube(s.facade, 0, FL2, 0.25, w + 0.4, 0.4, 0.2, trim);
  for (const sx of [-1, 1]) cube(g, sx * (hw + 0.15), FL2, -d / 2, 0.2, 0.4, d + 0.4, trim);
  // Glowing window panes from outside.
  for (const c of [-11, -6.5, 6.5, 11]) for (const y of [FL1 + 3.1, FL2 + 3.1]) s.box(c, y, 0.25, 2.2, 3.2, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
  // Front doors.
  const dg = new THREE.Group(); dg.position.y = FL1; s.facade.add(dg);
  s.door(0, 0.05, 4.2, 5.0, trim, mat('#5a3a2a'), dg);

  // ---- The portico: steps, four columns, pediment and the town clock ----
  s.floor(0, 2.6, 18, 5.2, FL1, tileMaterial('#ece4d4', '#e2d8c4', 18, 5.2, 1.3, { grout: '#d2c6ae' }));
  for (const [i, y] of [[0, 0.6], [1, 0.3]]) s.floor(0, 5.6 + i * 0.8, 20 + i * 2, 0.8, y, W.stone);
  for (const cx of [-6.3, -2.1, 2.1, 6.3]) {
    mesh(cylGeo, trim, g, cx, FL1 + 0.25, 4.4, 1.5, 0.5, 1.5);
    const col = mesh(cylGeo, mat('#fffcf5', 0.5), g, cx, FL1 + 5.4, 4.4, 1.0, 10.0, 1.0); col.castShadow = true;
    mesh(cylGeo, trim, g, cx, FL1 + 10.5, 4.4, 1.4, 0.4, 1.4);
    s.solid(cx, 4.4, 1.1, 1.1);
  }
  cube(g, 0, FL1 + 11.0, 2.4, 16.4, 1.0, 5.2, trim);
  const ped = new THREE.Group(); ped.position.set(0, FL1 + 11.5, 4.95); g.add(ped);
  const shape = new THREE.Shape(); shape.moveTo(-8.2, 0); shape.lineTo(8.2, 0); shape.lineTo(0, 3.0); shape.lineTo(-8.2, 0);
  const pg = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 5.2, bevelEnabled: false }), trim); pg.position.z = -5.2; pg.castShadow = true; ped.add(pg);
  label(g, 'SUGARBELL CITY HALL', 0, FL1 + 11.0, 5.02, 12, 0.75, null, '#6a463e', 900, 'Georgia, serif');
  // A friendly candy heart in the pediment.
  ball(ped, -0.32, 1.1, 0.06, 0.45, 0.45, 0.1, red); ball(ped, 0.32, 1.1, 0.06, 0.45, 0.45, 0.1, red);
  mesh(coneGeo, red, ped, 0, 0.75, 0.06, 0.62, 0.7, 0.1).rotation.z = Math.PI;
  // Clock tower on the roof, facing down Maple Street.
  const tw = new THREE.Group(); tw.position.set(0, H + 0.6, -3.5); s.roof.add(tw);
  cube(tw, 0, 2.8, 0, 5.4, 5.6, 5.4, cream);
  cube(tw, 0, 5.75, 0, 6.0, 0.4, 6.0, trim);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cube(tw, sx * 2.5, 7.2, sz * 2.5, 0.4, 2.6, 0.4, trim);
  cube(tw, 0, 8.6, 0, 6.0, 0.4, 6.0, trim);
  mesh(domeGeo, roofMat, tw, 0, 8.8, 0, 3.0, 2.6, 3.0).castShadow = true;
  mesh(cylGeo, W.brass, tw, 0, 12.0, 0, 0.14, 1.6, 0.14); ball(tw, 0, 12.9, 0, 0.3, 0.3, 0.3, W.brass);
  mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 16), mat('#e8c25a', 0.35, { metalness: 0.5 }), tw, 0, 7.0, 0, 1, 1, 1);  // the bell
  const clock = new THREE.Group(); clock.position.set(0, 2.9, 2.75); tw.add(clock);
  mesh(cylGeo, mat('#fffaf0', 0.4), clock, 0, 0, 0.05, 4.0, 0.12, 4.0).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(2.0, 0.16, 10, 48), W.brass, clock, 0, 0, 0.12);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cube(clock, Math.sin(a) * 1.65, Math.cos(a) * 1.65, 0.14, i % 3 ? 0.1 : 0.18, i % 3 ? 0.3 : 0.45, 0.04, mat('#3a2a2a', 0.5), false).rotation.z = -a; }
  const hand = (len, wid) => { const p = new THREE.Group(); p.position.z = 0.2; clock.add(p); cube(p, 0, len / 2 - 0.15, 0, wid, len, 0.05, mat('#2a1e1c', 0.4), false); return p; };
  const hourHand = hand(1.05, 0.16), minuteHand = hand(1.55, 0.1);
  ball(clock, 0, 0, 0.25, 0.16, 0.16, 0.06, W.brass);
  // Flags either side of the steps, planters and lamps.
  const flags = [];
  for (const sx of [-1, 1]) {
    mesh(cylGeo, trim, g, sx * 10.2, 5.3, 6.6, 0.2, 10.6, 0.2); s.solid(sx * 10.2, 6.6, 0.4, 0.4);
    const f = board(g, [{ text: '❀', size: 0.9, color: '#ffffff' }], sx * 10.2 + 1.2, 9.6, 6.6, 2.2, 1.4, sx < 0 ? '#e87991' : '#7cc4a4', '#fff'); flags.push(f);
    for (const k of [0, 1]) {
      const px = sx * (7.6 + k * 1.2);
      cube(g, px, FL1 + 0.5, 1.2, 1.0, 1.0, 1.6, cream);
      for (let i = 0; i < 6; i++) { const q = s.toWorld(px + (i % 2 - 0.5) * 0.4, 0.7 + Math.floor(i / 2) * 0.5); flower(q.x, q.z, PALETTES.candy[(i + k) % 5], 0.9, FL1 + 1.0); }
      s.solid(px, 1.2, 1.1, 1.7);
    }
  }
  board(g, [{ text: 'WELCOME TO CITY HALL', size: 0.55 }, { text: 'Open daily · All are welcome!', size: 0.45 }], -3.6, FL1 + 2.2, 0.32, 2.4, 1.1, '#fffaf0', '#6a463e', { frame: '#e87991' });

  // ---- Ground floor: lobby, clerk's office, records, planning, community room ----
  s.floor(0, -d / 2, w - 0.4, d - 0.4, FL1, tileMaterial('#f6f1e6', '#e9dfcc', w, d, 2, { grout: '#d8ccb4' }));
  const gh = FL2 - FL1 - 0.3;
  const wallA = stripeMaterial('#fffaf0', '#f3e6d8', '#e6d2bd', 10, gh), wallB = stripeMaterial('#fffaf0', '#e4efe8', '#d0e0d6', 10, gh);
  for (const sx of [-1, 1]) {
    s.wallAt('z', sx * 5, -d, 0, FL1, gh, 0.3, sx < 0 ? wallA : wallB, [{ c: -6.5, w: 3, y0: 0, y1: 4.6 }, { c: -19.5, w: 3, y0: 0, y1: 4.6 }], g);
    s.wallAt('x', -13, sx < 0 ? -hw : 5, sx < 0 ? -5 : hw, FL1, gh, 0.3, sx < 0 ? wallA : wallB, [], g);
  }
  // A grand staircase rising from the lobby straight up to the mayor's office.
  s.stairs(0, -6, -16, 3.6, FL1, FL2, mat('#c9a47c', 0.7), trim, g);
  for (let i = 0; i < 10; i++) cube(g, 0, FL1 + 0.02 + i * 0.001, -6.3 - i * 1.0, 1.6, 0.02, 0.9, mat('#c95367', 0.9), false); // runner
  // Lobby: a big rug with the town flower, benches, plants, an information desk at the back.
  rug(g, 0, -3.6, FL1, 8, 4.0, '#e87991', '#fff3e4');
  doormat(s, 0, -0.9, FL1, 4.2, 1.2, 'red');
  ball(g, 0, FL1 + 0.04, -2.8, 1.0, 0.01, 1.0, mat('#ffffff', 0.9));
  for (const sx of [-1, 1]) {
    cube(g, sx * 4.3, FL1 + 0.5, -10, 0.9, 0.12, 3.0, W.oak, false); cube(g, sx * 4.7, FL1 + 0.95, -10, 0.12, 0.8, 3.0, W.oak, false);
    for (const k of [-1, 1]) cube(g, sx * 4.3, FL1 + 0.25, -10 + k * 1.3, 0.8, 0.5, 0.12, W.darkWood, false);
    s.solidAt(sx * 4.4, -10, 1.0, 3.1, FL1 - 0.3, FL1 + 1.4);
    plant(g, s, sx * 4.2, -0.9, FL1);
  }
  cube(g, 0, FL1 + 0.6, -22.5, 6, 1.2, 1.2, W.darkWood, false); cube(g, 0, FL1 + 1.25, -22.5, 6.3, 0.1, 1.4, W.marble, false);
  board(g, [{ text: 'INFORMATION', size: 0.6 }], 0, FL1 + 1.0, -21.88, 2.4, 0.45, '#fffaf0', '#6a463e');
  s.solidAt(0, -22.5, 6.3, 1.4, FL1 - 0.3, FL1 + 1.6);
  // Hall of fame on the back wall.
  board(g, [{ text: 'SUGARBELL HALL OF FAME', size: 0.55 }, { text: 'Sweetest shopkeepers since 1892', size: 0.42 }], 0, FL1 + 4.3, -25.75, 6, 1.3, '#fff3e4', '#6a463e', { frame: '#c9a04a' });
  for (const [i, c] of ['#f9b4c6', '#bfe6d9', '#ffe0a3', '#c9d8f7'].entries()) { cube(g, -4.5 + i * 3, FL1 + 2.4, -25.72, 1.4, 1.7, 0.06, W.brass, false); cube(g, -4.5 + i * 3, FL1 + 2.4, -25.68, 1.1, 1.4, 0.04, mat(c), false); ball(g, -4.5 + i * 3, FL1 + 2.6, -25.64, 0.3, 0.36, 0.02, mat('#f3cfae')); }
  // Town clerk (front left): a counter and two desks.
  cube(g, -9.5, FL1 + 0.6, -8.0, 7.6, 1.2, 1.0, W.oak, false); cube(g, -9.5, FL1 + 1.25, -8.0, 7.8, 0.1, 1.2, W.marble, false);
  s.solidAt(-9.5, -8.0, 7.8, 1.2, FL1 - 0.3, FL1 + 1.6);
  board(g, [{ text: 'TOWN CLERK', size: 0.6 }, { text: 'Permits · Licenses · Shop deeds', size: 0.4 }], -9.5, FL1 + 4.2, -12.75, 4, 1.1, '#fffaf0', '#6a463e', { frame: '#7cc4a4' });
  for (const dx of [-11.6, -7.4]) { table(g, s, dx, -10.6, FL1, 2.2, 1.1, W.oak); cube(g, dx, FL1 + 1.4, -10.9, 0.9, 0.6, 0.06, mat('#3a3a44', 0.4), false); }
  // Records (back left): filing cabinets in rows.
  for (const row of [-15.5, -19, -22.5]) for (let i = 0; i < 4; i++) { const cx = -12.6 + i * 1.3; cube(g, cx, FL1 + 1.2, row, 1.1, 2.4, 0.9, mat('#8c97a6', 0.5, { metalness: 0.3 }), false); for (let k = 0; k < 4; k++) cube(g, cx, FL1 + 0.35 + k * 0.58, row + 0.46, 0.5, 0.06, 0.04, W.chrome, false); }
  for (const row of [-15.5, -19, -22.5]) s.solidAt(-10.65, row, 5.2, 1.0, FL1 - 0.3, FL1 + 2.6);
  board(g, [{ text: 'TOWN RECORDS', size: 0.65 }], -9.5, FL1 + 4.0, -13.25, 3.6, 0.6, '#fffaf0', '#6a463e');
  // Town planning (front right): a big model of Sugarbell on a table.
  table(g, s, 9.5, -6.5, FL1, 5.2, 3.6, W.oak);
  cube(g, 9.5, FL1 + 1.12, -6.5, 5.0, 0.04, 3.4, mat('#9cc97a'), false);
  for (const [mx, mz, c, h] of [[8.4, -6.5, '#f6b7c8', 0.7], [10.2, -7.4, '#7cc4a4', 0.5], [10.8, -5.6, '#c9d8f7', 0.45], [8.2, -5.2, '#ffe0a3', 0.4], [9.6, -5.4, '#fffaf0', 0.9]]) cube(g, mx, FL1 + 1.14 + h / 2, mz, 0.6, h, 0.6, mat(c), false);
  cube(g, 9.5, FL1 + 1.15, -6.5, 0.4, 0.02, 3.2, mat('#8a8d8b'), false); cube(g, 9.5, FL1 + 1.15, -6.5, 4.8, 0.02, 0.35, mat('#8a8d8b'), false);
  board(g, [{ text: 'TOWN PLANNING', size: 0.6 }, { text: 'Sugarbell: what shall we build next?', size: 0.4 }], 9.5, FL1 + 4.2, -12.75, 4.2, 1.1, '#fffaf0', '#6a463e', { frame: '#5b9bd5' });
  for (const dx of [7.0, 12.0]) { table(g, s, dx, -11.0, FL1, 2.0, 1.0, W.oak); }
  // Community room (back right): rows of chairs, a podium, a notice board.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) chair(g, 7.6 + i * 1.5, -17.5 - r * 1.6, FL1, Math.PI, mat('#e86a92', 0.7));
  s.solidAt(9.85, -19.1, 5.6, 4.4, FL1 - 0.3, FL1 + 1.4);
  cube(g, 9.5, FL1 + 0.8, -24.0, 1.4, 1.6, 0.9, W.darkWood, false); s.solidAt(9.5, -24.0, 1.5, 1.0, FL1 - 0.3, FL1 + 2);
  board(g, [{ text: 'COMMUNITY ROOM', size: 0.55 }, { text: 'Candy Festival meeting · 7 pm', size: 0.42 }, { text: 'Bake-off sign-ups here!', size: 0.42 }], 9.5, FL1 + 3.4, -25.72, 4.4, 1.8, '#f6e9cf', '#4a3a40', { frame: '#6e4c3a' });

  // ---- Upstairs: gallery, council chamber, history museum, the mayor's office ----
  const upFloor = tileMaterial('#f4ecdd', '#eadcc4', w, d, 2, { grout: '#d8ccb4' });
  for (const [cx, cz, fw, fd] of [[-7.9, -13, 12.2, 26], [7.9, -13, 12.2, 26], [0, -3, 3.6, 6], [0, -21, 3.6, 10]]) s.floorAt(cx, cz, fw, fd, FL2, upFloor, up);
  s.solidAt(0, -5.9, 3.8, 0.2, FL2 - 0.5, FL2 + 3); // balcony rail over the stairwell
  cube(up, 0, FL2 + 1.1, -5.9, 3.8, 0.12, 0.14, trim, false);
  for (let i = 0; i < 8; i++) cube(up, -1.75 + i * 0.5, FL2 + 0.55, -5.9, 0.08, 1.1, 0.08, trim, false);
  const uh = H - FL2 - 0.2;
  const wallC = stripeMaterial('#fffaf0', '#e7ecfb', '#d4dcef', 10, uh), wallD = stripeMaterial('#fffaf0', '#fbe6ec', '#efcfd8', 10, uh), wallM = stripeMaterial('#fbf6ee', '#efe3cf', '#e2d0b4', 10, uh);
  for (const sx of [-1, 1]) s.wallAt('z', sx * 5, -18, 0, FL2, uh, 0.3, sx < 0 ? wallC : wallD, [{ c: -8, w: 3, y0: 0, y1: 4.6 }], up);
  s.wallAt('x', -18, -hw, hw, FL2, uh, 0.3, wallM, [{ c: 0, w: 3.4, y0: 0, y1: 5.0 }], up);
  board(up, [{ text: 'OFFICE OF THE MAYOR', size: 0.6 }], 0, FL2 + 5.4, -17.82, 5, 0.7, '#fffaf0', '#6a463e', { frame: '#c9a04a' });
  for (const sx of [-1, 1]) plant(up, s, sx * 3.6, -1.2, FL2);
  // Council chamber (left): a horseshoe of desks round a speaker's stand.
  const cc = mat('#7a4a32', 0.6);
  cube(up, -9.5, FL2 + 0.55, -14.5, 7.0, 1.1, 1.1, cc, false); s.solidAt(-9.5, -14.5, 7.1, 1.2, FL2 - 0.3, FL2 + 1.5);
  for (const sx of [-1, 1]) { cube(up, -9.5 + sx * 3.0, FL2 + 0.55, -10.5, 1.1, 1.1, 7.0, cc, false); s.solidAt(-9.5 + sx * 3.0, -10.5, 1.2, 7.1, FL2 - 0.3, FL2 + 1.5); }
  for (let i = 0; i < 5; i++) chair(up, -12.0 + i * 1.25, -15.6, FL2, 0, W.navy);
  cube(up, -9.5, FL2 + 0.7, -4.0, 1.2, 1.4, 0.9, W.darkWood, false); s.solidAt(-9.5, -4.0, 1.3, 1.0, FL2 - 0.3, FL2 + 2);
  mesh(cylGeo, W.brass, up, -9.5, FL2 + 1.45, -4.0, 0.25, 0.1, 0.25);
  board(up, [{ text: 'COUNCIL CHAMBER', size: 0.6 }], -9.5, FL2 + 4.6, -17.82, 4.4, 0.7, '#fffaf0', '#6a463e');
  // History museum (right): display cases with the town's candy treasures.
  const cases = [[7.5, -4, 'The first lollipop, 1892', '#f37c9c'], [11.5, -4, 'Founder\'s gumball machine', '#7bd389'], [7.5, -11, 'Golden chocolate mould', '#e2b65e'], [11.5, -11, 'Festival crown, 1950', '#c98bdb']];
  for (const [cx, cz, text, c] of cases) {
    cube(up, cx, FL2 + 0.5, cz, 1.6, 1.0, 1.6, W.darkWood, false);
    cube(up, cx, FL2 + 1.55, cz, 1.4, 1.1, 1.4, D.glass, false);
    ball(up, cx, FL2 + 1.5, cz, 0.35, 0.35, 0.35, mat(c, 0.35, { metalness: 0.3 }));
    board(up, [{ text, size: 0.5 }], cx, FL2 + 0.6, cz + 0.82, 1.5, 0.35, '#fff3e4', '#4a3a40');
    s.solidAt(cx, cz, 1.7, 1.7, FL2 - 0.3, FL2 + 2.2);
  }
  board(up, [{ text: 'SUGARBELL HISTORY', size: 0.6 }, { text: 'A sweet town since 1892', size: 0.42 }], 9.5, FL2 + 4.4, -17.82, 4.4, 1.1, '#fffaf0', '#6a463e', { frame: '#e87991' });
  // The mayor's office (back): a grand desk under the windows, flags, sofas, bookshelves.
  rug(up, 0, -22, FL2, 14, 6.4, '#c95367', '#e8c25a');
  cube(up, 0, FL2 + 0.6, -22.4, 5.0, 1.2, 1.8, W.darkWood, false); cube(up, 0, FL2 + 1.25, -22.4, 5.2, 0.12, 2.0, mat('#4a2e22', 0.4), false);
  s.solidAt(0, -22.4, 5.2, 2.0, FL2 - 0.3, FL2 + 1.6);
  board(up, [{ text: 'MAYOR', size: 0.7 }], 0, FL2 + 1.45, -21.35, 1.4, 0.3, '#e8c25a', '#4a2e22');
  // Papers on the desk (shown while you're mayor): "Do you want to stop being mayor?"
  const papers = new THREE.Group(); papers.position.set(-1.2, FL2 + 1.31, -22.1); papers.visible = false; up.add(papers);
  for (let k = 0; k < 4; k++) cube(papers, Math.sin(k) * 0.05, 0.012 + k * 0.012, Math.cos(k * 2) * 0.04, 0.85, 0.01, 1.1, mat(k === 3 ? '#fffaf0' : '#f3ead8', 0.9), false).rotation.y = k * 0.12 - 0.15;
  ball(papers, 0.18, 0.06, 0.3, 0.09, 0.02, 0.09, mat('#c95367', 0.4));                   // a wax seal
  const quill = mesh(cylGeo, mat('#fffaf0', 0.8), papers, 0.45, 0.12, -0.2, 0.05, 0.7, 0.05); quill.rotation.set(0.2, 0, 1.2);
  const throne = new THREE.Group(); throne.position.set(0, FL2, -24.2); up.add(throne);
  cube(throne, 0, 0.75, 0, 1.4, 0.2, 1.3, W.leather, false); cube(throne, 0, 1.9, -0.55, 1.4, 2.4, 0.25, W.leather, false);
  for (const sx of [-1, 1]) cube(throne, sx * 0.65, 1.1, 0, 0.2, 0.7, 1.3, W.leather, false);
  s.solidAt(0, -24.2, 1.5, 1.4, FL2 - 0.3, FL2 + 2);
  mesh(cylGeo, W.brass, up, 1.8, FL2 + 1.45, -22.6, 0.12, 0.3, 0.12); ball(up, 1.8, FL2 + 1.75, -22.6, 0.28, 0.28, 0.28, mat('#5b9bd5', 0.4)); // desk globe
  for (const sx of [-1, 1]) {
    mesh(cylGeo, W.brass, up, sx * 4.2, FL2 + 2.2, -24.8, 0.1, 4.4, 0.1);
    board(up, [{ text: '❀', size: 0.9, color: '#ffffff' }], sx * 4.2 + sx * 0.75, FL2 + 3.6, -24.8, 1.4, 1.0, sx < 0 ? '#e87991' : '#7cc4a4', '#fff');
    s.solidAt(sx * 4.2, -24.8, 0.4, 0.4, FL2 - 0.3, FL2 + 4);
  }
  for (const sx of [-1, 1]) {
    bookshelfZ(up, s, sx * 13.55, -22, FL2, 6.6, -sx);
    const sofa = mat('#4d8d82', 0.8);
    cube(up, sx * 9.0, FL2 + 0.35, -19.9, 3.4, 0.5, 1.1, sofa, false); cube(up, sx * 9.0, FL2 + 0.95, -19.45, 3.4, 0.8, 0.3, sofa, false);
    s.solidAt(sx * 9.0, -19.8, 3.5, 1.3, FL2 - 0.3, FL2 + 1.5);
    table(up, s, sx * 9.0, -21.8, FL2, 2.2, 1.1, W.oak, 0.55);
  }
  board(up, [{ text: 'Become mayor one day!', size: 0.5 }, { text: 'Own 4 businesses in Sugarbell', size: 0.4 }], -6.5, FL2 + 4.4, -17.82, 4.0, 1.0, '#fff3e4', '#6a463e', { frame: '#e8c25a' });
  // A notice on a brass easel beside the desk: the rule for running for mayor (main.js lets you read it).
  const easel = new THREE.Group(); easel.position.set(3.6, FL2, -20.6); easel.rotation.y = -0.35; up.add(easel);
  for (const sx of [-1, 1]) { const leg = mesh(cylGeo, W.brass, easel, sx * 0.45, 1.05, 0.12, 0.07, 2.2, 0.07); leg.rotation.z = -sx * 0.12; leg.rotation.x = -0.12; }
  mesh(cylGeo, W.brass, easel, 0, 1.0, -0.22, 0.06, 2.1, 0.06).rotation.x = 0.25;
  cube(easel, 0, 0.95, 0.2, 1.3, 0.06, 0.12, W.brass, false);
  board(easel, [{ text: 'NOTICE', size: 0.45, color: '#c95367' }, { text: 'Running for Mayor', size: 0.36 }, { text: 'Only those who own', size: 0.27 }, { text: '4 businesses in town', size: 0.27 }, { text: 'may run for mayor.', size: 0.27 }], 0, 1.75, 0.2, 1.25, 1.45, '#fbf1dc', '#4a2e22', { frame: '#e8c25a' }).rotation.x = -0.12;
  ball(easel, 0, 2.43, 0.25, 0.06, 0.06, 0.03, mat('#c95367', 0.4)); // a red pin
  s.solidAt(3.6, -20.6, 1.1, 0.8, FL2 - 0.3, FL2 + 2.5);
  // Lights.
  const lights = [];
  for (const [lx, lz, y, par] of [[0, -8, FL2 - 0.8, g], [0, -21, H - 0.8, up]]) { const l = new THREE.PointLight('#fff0d5', 0, 30, 1.4); l.position.set(lx, y, lz); par.add(l); lights.push(l); }

  s.room('City Hall', 0, -d / 2, w - 0.6, d - 0.6, { y0: -1, y1: FL2 - 0.6, hide: [s.roof, s.facade, up] });
  s.room('City Hall · upstairs', 0, -d / 2, w - 0.6, d - 0.6, { y0: FL2 - 0.6, y1: 99, hide: [s.roof, s.facade] });
  for (const o of g.children) if (o.isMesh && o.parent === g && o !== s.roof) o.castShadow = o.castShadow && false;
  up.traverse(o => { if (o.isMesh) o.castShadow = false; });

  // People who work here (main.js puts townsfolk in these spots by day).
  const workers = [
    { ...s.toWorld(0, -23.9), y: FL1, face: 'front' },        // information desk
    { ...s.toWorld(-9.5, -9.0), y: FL1, face: 'front' },      // clerk's counter
    { ...s.toWorld(-7.4, -11.7), y: FL1, face: 'front' },     // clerk's desk
    { ...s.toWorld(-11.2, -17.2), y: FL1, face: 'back' },     // records
    { ...s.toWorld(9.5, -9.0), y: FL1, face: 'front' },       // looking at the model
    { ...s.toWorld(9.5, -24.9), y: FL1, face: 'front' },      // at the community room podium
    { ...s.toWorld(-9.5, -12.2), y: FL2, face: 'back' },      // council chamber
    { ...s.toWorld(9.5, -7.5), y: FL2, face: 'front' },       // museum guide
  ].map(p => ({ ...p, yaw: s.rot + (p.face === 'front' ? 0 : Math.PI) }));
  return {
    site: s, lights, workers, flags,
    door: s.toWorld(0, 1.5),
    mayorNote: { ...s.toWorld(3.6, -19.4), y: FL2 },
    mayor: { papers, desk: { ...s.toWorld(-1.2, -20.6), y: FL2 }, stand: s.toWorld(0.6, -20.4), aide: s.toWorld(2.6, -18.6), yaw: s.rot, FL2 },
    setTime(hours) { // the town clock shows the game's time
      minuteHand.rotation.z = -((hours % 1) * Math.PI * 2);
      hourHand.rotation.z = -((hours % 12) / 12 * Math.PI * 2);
    },
  };
}

// ---------------------------------------------------------------------------
// The old coffee shop (was the post office): boarded up, faded, for sale.
// ---------------------------------------------------------------------------
export function boardedUp(s, w, { sign = 'C  FFEE', price = 250 } = {}) {
  const plank = mat('#9a7a5a', 0.95), plank2 = mat('#866849', 0.95), grime = mat('#6b5e52', 1, { transparent: true, opacity: 0.35 });
  const ww = (w - 4.4) / 2 - 0.6;
  const R = new THREE.Group(); s.facade.add(R);          // the run-down bits (gone once the front is fixed up)
  const sale = new THREE.Group(); s.facade.add(sale);    // the FOR SALE sign (gone once you buy it)
  const weeds = new THREE.Group(); world.add(weeds);
  for (const sx of [-1, 1]) {
    const wx = sx * (1.95 + 0.3 + ww / 2 + 0.05);
    // Boards nailed across the display windows.
    for (const [y, r] of [[2.3, 0.08], [3.2, -0.06], [4.0, 0.1]]) { const b = cube(R, wx, y, 0.3, ww + 0.2, 0.32, 0.08, r > 0 ? plank : plank2); b.rotation.z = r; }
    const x1 = cube(R, wx, 3.1, 0.36, Math.hypot(ww, 2.6), 0.26, 0.06, plank2); x1.rotation.z = Math.atan2(2.6, ww);
    // Grimy stains down the wall.
    cube(R, wx + 0.4, 5.6, 0.2, 0.5, 1.2, 0.02, grime, false);
  }
  // A crooked old sign and a FOR SALE sign.
  const old = board(R, [{ text: sign, size: 0.8, color: '#7a5a3a', font: 'Georgia, serif' }], 0, 7.4, 0.35, 4.6, 1.0, '#d8c7a6', '#7a5a3a', { frame: '#8a6a4a' });
  old.rotation.z = 0.12;
  board(sale, [{ text: 'FOR SALE', size: 0.7, color: '#c2453c' }, { text: `$${price} · ask at the door`, size: 0.45 }], 3.6, 2.2, 0.42, 1.9, 1.0, '#fffaf0', '#4a3a40', { frame: '#c2453c' });
  // Cobwebs in the doorway corners and weeds along the wall.
  for (const sx of [-1, 1]) { const web = cube(R, sx * 1.2, 4.6, 0.16, 0.7, 0.02, 0.02, mat('#f4f4f4', 1, { transparent: true, opacity: 0.6 }), false); web.rotation.z = sx * 0.78; }
  for (let i = 0; i < 18; i++) { const lx = -w / 2 + 0.6 + i * (w - 1.2) / 17; const q = s.toWorld(lx, 0.45 + (i % 2) * 0.2); mesh(coneGeo, mat(i % 3 ? '#6f8a4a' : '#8a9a5a'), weeds, q.x, SW + 0.25, q.z, 0.12, 0.5 + (i % 3) * 0.15, 0.12, false); }
  // An old cracked sandwich board, tipped over.
  const tb = board(R, [{ text: 'CLOSED', size: 0.7 }], -4.6, SW + 0.15, 1.9, 1.4, 0.8, '#5a4a40', '#d8c7a6'); tb.rotation.x = -Math.PI / 2 + 0.1;
  return { rundown: [R, weeds], sale };
}
