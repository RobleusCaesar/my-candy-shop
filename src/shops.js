import * as THREE from 'three';
import { mat, M, boxGeo, cylGeo, coneGeo, lowSphere, midSphere, mesh, cube, ball, label, colliders, inst, stripeMaterial, plankMaterial, tileMaterial, brickMaterial } from './kit.js';
import { board, D } from './decor.js';
import { W, bookshelf, bookshelfZ, rug, plant, armchair, chair, table } from './buildings.js';

/*
 * The three shops you can buy on the west side (flower shop, coffee shop, bookstore).
 * Inside they start out run down: stained walls, dusty floors, junk and cobwebs. A "fix-up
 * plan" by the door lists renovations (economy.js RENOVATIONS); each one swaps a messy part
 * for a nice one or adds a display. Each shop has its own style.
 *
 * Every renovation is { before, after } parts: groups (and the colliders built with them)
 * that main.js shows or hides as you buy things.
 */

const FL = 0.3;
// A part: a group in the shop plus any colliders made while building it (so they come and go together).
function part(s, build) {
  const group = new THREE.Group(); s.g.add(group);
  const n0 = colliders.length; build(group); return { group, cols: colliders.slice(n0) };
}
export function setPart(p, on) { if (!p) return; p.group.visible = on; for (const c of p.cols) c.off = !on; }

// ---- Run-down bits ----
const grime = {};
function grungeMaterial(base, stain = '#8a6a48') {
  const key = base + stain; if (grime[key]) return grime[key];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 256);
  ctx.globalAlpha = 0.28; ctx.fillStyle = stain;
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse((i * 137) % 512, 30 + (i * 71) % 200, 18 + (i % 4) * 14, 30 + (i % 3) * 25, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#d8ccb8';
  for (let i = 0; i < 9; i++) ctx.fillRect((i * 61) % 512, 0, 10 + (i % 3) * 6, 60 + (i % 4) * 40); // peeling strips
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (grime[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
}
// Panels just inside the side and back walls (the front wall hides when you're inside).
function wallPanels(g, w, d, material, h = 6.2, y0 = FL) {
  const hw = w / 2 - 0.17;
  for (const sx of [-1, 1]) cube(g, sx * hw, y0 + h / 2, -d / 2, 0.02, h, d - 0.4, material, false);
  cube(g, 0, y0 + h / 2, -d + 0.17, w - 0.4, h, 0.02, material, false);
}
const dusty = mat('#a89a86', 1), cardboard = mat('#c9a374', 0.95), web = mat('#f4f4f4', 1, { transparent: true, opacity: 0.55 });
function crate(g, s, x, z, ry = 0, size = 1) {
  const b = cube(g, x, FL + 0.45 * size, z, 0.9 * size, 0.9 * size, 0.9 * size, mat('#9a7a5a', 0.95)); b.rotation.y = ry;
  for (const k of [-1, 1]) { const sl = cube(g, x, FL + 0.45 * size, z, 0.92 * size, 0.12, 0.92 * size, mat('#7a5a3a', 0.95), false); sl.position.y += k * 0.25 * size; sl.rotation.y = ry; }
  s.solidAt(x, z, 1.0 * size, 1.0 * size, FL - 0.3, FL + 0.9 * size);
}
function boxes(g, s, x, z) {
  cube(g, x, FL + 0.35, z, 1.0, 0.7, 0.8, cardboard); cube(g, x + 0.1, FL + 0.95, z - 0.05, 0.8, 0.5, 0.7, cardboard).rotation.y = 0.3;
  cube(g, x, FL + 0.71, z, 1.0, 0.03, 0.12, mat('#d8c7a6'), false);
  s.solidAt(x, z, 1.1, 0.9, FL - 0.3, FL + 1.2);
}
function dust(g, x, z, r = 0.6) { ball(g, x, FL + 0.02, z, r, 0.04, r * 0.7, dusty).castShadow = false; }
function cobweb(g, x, y, z, ry) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
  for (let i = 0; i < 4; i++) { const t = cube(c, 0, 0, 0, 1.2, 0.015, 0.015, web, false); t.rotation.z = -0.3 - i * 0.35; t.position.set(0.4 * Math.cos(-0.3 - i * 0.35) * 0, 0, 0); }
  for (const r of [0.35, 0.65]) { const a = mesh(new THREE.TorusGeometry(r, 0.008, 3, 12, Math.PI / 2), web, c, 0, 0, 0, 1, 1, 1, false); a.rotation.z = Math.PI; }
}
function cornerWebs(g, w, d, h = 6.2) {
  const hw = w / 2 - 0.25;
  for (const [x, z, ry] of [[-hw, -d + 0.25, 0], [hw, -d + 0.25, Math.PI / 2], [-hw, -0.6, -Math.PI / 2]]) cobweb(g, x, FL + h - 0.3, z, ry);
}
function bareBulb(g, x, z, y) {
  cube(g, x, y + 0.9, z, 0.02, 1.8, 0.02, mat('#2a2a2a'), false);
  ball(g, x, y - 0.05, z, 0.14, 0.18, 0.14, mat('#fff5d6', 0.4, { emissive: '#ffd98a', emissiveIntensity: 0.4 }));
}
// A bunch of flowers made of little balls (instanced into the part's group, so it hides with it).
function bunch(g, x, y, z, color, n = 7, spread = 0.18) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = Math.sqrt(i / n) * spread;
    inst(g, cylGeo, D.leaf, x + Math.cos(a) * r * 0.6, y + 0.2, z + Math.sin(a) * r * 0.6, 0.03, 0.4, 0.03);
    inst(g, lowSphere, D.white, x + Math.cos(a) * r, y + 0.45 + (i % 3) * 0.05, z + Math.sin(a) * r, 0.09, 0.08, 0.09, 0, color);
  }
}
const PETALS = ['#f37c9c', '#ffd166', '#c98bdb', '#ff9f80', '#fffaf0', '#e8455a', '#8fb8ff'];

// ---------------------------------------------------------------------------
// Bloom & Petal Flowers: a garden shop — terracotta, trellis green, baskets of blooms.
// ---------------------------------------------------------------------------
function flowerShop(s, w, d) {
  const hw = w / 2, fix = {};
  const deadPlant = (g, x, z) => { mesh(cylGeo, mat('#a05a3e', 0.9), g, x, FL + 0.3, z, 0.6, 0.6, 0.6); for (let i = 0; i < 4; i++) { const st = cube(g, x + (i - 1.5) * 0.08, FL + 0.8, z, 0.04, 0.6, 0.04, mat('#7a6a3a'), false); st.rotation.z = (i - 1.5) * 0.5; } s.solidAt(x, z, 0.7, 0.7, FL - 0.3, FL + 1.2); };
  fix.fl_floor = {
    before: part(s, g => { for (const [x, z, r] of [[-4, -4, 0.8], [3, -7, 0.6], [6, -3, 0.5], [-6, -10, 0.7]]) dust(g, x, z, r); for (let i = 0; i < 18; i++) ball(g, -6 + (i * 1.7) % 12, FL + 0.02, -2 - (i * 1.3) % 9, 0.12, 0.02, 0.08, mat('#8a6a3a')).castShadow = false; }),
    after: part(s, g => { cube(g, 0, FL + 0.006, -d / 2, w - 0.35, 0.01, d - 0.35, tileMaterial('#d9825a', '#f1dfc8', w, d, 1.2, { grout: '#c9b49a' }), false); }),
  };
  fix.fl_walls = {
    before: part(s, g => { wallPanels(g, w, d, grungeMaterial('#c9c2a8')); cornerWebs(g, w, d); }),
    after: part(s, g => {
      wallPanels(g, w, d, stripeMaterial('#eef7ea', '#d9ecd2', '#c4ddb8', 8, 6));
      // A white garden trellis on the back wall.
      for (let i = 0; i < 9; i++) { const b = cube(g, -6 + i * 1.5, FL + 3.0, -d + 0.22, 0.08, 5.2, 0.05, M.white, false); b.rotation.z = 0.6; const c = cube(g, -6 + i * 1.5, FL + 3.0, -d + 0.24, 0.08, 5.2, 0.05, M.white, false); c.rotation.z = -0.6; }
      for (let i = 0; i < 24; i++) inst(g, lowSphere, D.white, -7 + (i * 0.61) % 14, FL + 1.2 + (i * 0.73) % 4, -d + 0.3, 0.16, 0.12, 0.06, 0, i % 3 ? '#6aa85a' : '#8cc46a');
    }),
  };
  fix.fl_lights = {
    before: part(s, g => bareBulb(g, 0, -d / 2, FL + 5.0)),
    after: part(s, g => {
      for (const [x, z] of [[-4.5, -4], [4.5, -4], [-4.5, -9], [4.5, -9]]) {
        cube(g, x, FL + 5.6, z, 0.03, 1.4, 0.03, mat('#5a4a3a'), false);
        mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#a0673f', 0.9), g, x, FL + 4.9, z, 0.6, 0.45, 0.6);
        bunch(g, x, FL + 4.6, z, PETALS[(x > 0 ? 1 : 0) + (z < -6 ? 2 : 0)], 9, 0.45);
        for (let k = 0; k < 4; k++) inst(g, lowSphere, D.white, x + Math.cos(k * 1.6) * 0.5, FL + 4.3 - k * 0.15, z + Math.sin(k * 1.6) * 0.5, 0.08, 0.3, 0.08, 0, '#6aa85a');
      }
      for (const x of [-1.6, 1.6]) { cube(g, x, FL + 5.7, -6.5, 0.03, 1.0, 0.03, mat('#5a4a3a'), false); ball(g, x, FL + 5.1, -6.5, 0.18, 0.24, 0.18, mat('#ffe7b0', 0.4, { emissive: '#ffcf70', emissiveIntensity: 1.2 })); }
    }),
  };
  fix.fl_buckets = {
    before: part(s, g => { deadPlant(g, -7.2, -3); deadPlant(g, -7.4, -7); for (const [x, z] of [[-6.4, -5], [7.1, -6]]) { const b = mesh(cylGeo, D.steel, g, x, FL + 0.25, z, 0.5, 0.5, 0.5); b.rotation.z = Math.PI / 2; } crate(g, s, 7.0, -3.5, 0.4); }),
    after: part(s, g => {
      // Tiered stands along each side wall, stepping down toward the room so they face shoppers.
      // The low front tier holds the bouquets for sale (main.js fills `slots`); the tiers
      // behind are greenery.
      for (const sx of [-1, 1]) {
        const x = sx * (hw - 1.0);
        for (const [step, h] of [[0, 1.5], [1, 1.0], [2, 0.5]]) {
          cube(g, x - sx * step * 0.55, FL + h / 2, -6, 0.55, h, 6.4, W.oak, false);
          for (let i = 0; i < 6; i++) {
            const bx = x - sx * step * 0.55, bz = -8.6 + i * 1.05;
            mesh(cylGeo, D.steel, g, bx, FL + h + 0.22, bz, 0.42, 0.44, 0.42);
            if (step < 2) for (let k = 0; k < 5; k++) inst(g, lowSphere, D.white, bx + Math.cos(k * 1.3) * 0.12, FL + h + 0.55 + (k % 2) * 0.12, bz + Math.sin(k * 1.3) * 0.12, 0.12, 0.2, 0.12, 0, k % 2 ? '#6aa85a' : '#8cc46a');
          }
        }
        s.solidAt(x - sx * 0.55, -6, 1.8, 6.5, FL - 0.3, FL + 1.6);
      }
      // A round centre table of potted plants.
      mesh(cylGeo, W.oak, g, 0, FL + 1.0, -6.2, 2.2, 0.12, 2.2); mesh(cylGeo, W.darkWood, g, 0, FL + 0.5, -6.2, 0.25, 1.0, 0.25);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(cylGeo, D.terracotta, g, Math.cos(a) * 0.65, FL + 1.25, -6.2 + Math.sin(a) * 0.65, 0.34, 0.3, 0.34); bunch(g, Math.cos(a) * 0.65, FL + 1.1, -6.2 + Math.sin(a) * 0.65, PETALS[i], 5, 0.12); }
      s.solidAt(0, -6.2, 2.2, 2.2, FL - 0.3, FL + 1.4);
    }),
  };
  fix.fl_counter = {
    before: part(s, g => { boxes(g, s, 4.6, -10.6); crate(g, s, 2.4, -11.2, -0.3, 0.8); }),
    after: part(s, g => {
      cube(g, 4.4, FL + 0.6, -10.6, 5.0, 1.2, 1.2, mat('#fff3e4', 0.7), false); cube(g, 4.4, FL + 1.24, -10.6, 5.2, 0.08, 1.35, W.oak, false);
      cube(g, 4.4, FL + 0.6, -10.0, 4.8, 0.9, 0.02, mat('#8cc46a', 0.7), false);
      cube(g, 6.2, FL + 1.5, -10.8, 0.8, 0.45, 0.6, D.brass); cube(g, 6.2, FL + 1.85, -10.95, 0.6, 0.25, 0.3, D.brass);
      for (const [i, c] of ['#e86a92', '#ffd166', '#7cc4a4', '#c98bdb'].entries()) mesh(new THREE.TorusGeometry(0.14, 0.07, 8, 16), mat(c, 0.5), g, 2.6 + i * 0.4, FL + 1.42, -10.8);
      mesh(cylGeo, mat('#fffaf0', 0.8), g, 4.0, FL + 1.4, -10.9, 0.3, 1.6, 0.3).rotation.z = Math.PI / 2;
      bunch(g, 3.6, FL + 1.25, -10.4, '#f37c9c', 9, 0.2);
      s.solidAt(4.4, -10.6, 5.2, 1.4, FL - 0.3, FL + 1.6);
    }),
  };
  fix.fl_arch = {
    before: part(s, g => { const shelf = cube(g, -3.2, FL + 0.35, -11.8, 3.0, 0.7, 0.8, mat('#7a5a3a', 0.95)); shelf.rotation.z = 0.15; s.solidAt(-3.2, -11.8, 3.1, 0.9, FL - 0.3, FL + 1); dust(g, -3.2, -10.6, 0.9); }),
    after: part(s, g => {
      const arch = mesh(new THREE.TorusGeometry(2.6, 0.4, 14, 40, Math.PI), mat('#5f9a5c', 0.8), g, -3.0, FL + 0.2, -d + 0.55); arch.castShadow = false;
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; inst(g, midSphere, D.white, -3.0 + Math.cos(a) * 2.6, FL + 0.2 + Math.sin(a) * 2.6, -d + 0.75 + (i % 2) * 0.1, 0.22, 0.22, 0.14, 0, PETALS[i % PETALS.length]); }
      board(g, [{ text: 'BLOOM & PETAL', size: 0.7, color: '#c2456b', font: 'Georgia, serif' }], -3.0, FL + 3.6, -d + 0.3, 3.4, 0.6, '#fffaf0', '#c2456b', { frame: '#8cc46a' });
      cube(g, -3.0, FL + 0.45, -d + 1.2, 2.4, 0.15, 0.8, W.oak, false); for (const sx of [-1, 1]) cube(g, -3.0 + sx * 1.0, FL + 0.2, -d + 1.2, 0.12, 0.4, 0.7, W.darkWood, false); // a little bench
      s.solidAt(-3.0, -d + 1.0, 6.2, 1.4, FL - 0.3, FL + 1);
    }),
  };
  // Bouquet slots on the front tier, alternating sides: 12 spots for main.js to fill.
  const slots = [];
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) slots.push({ x: sx * (hw - 1.0 - 1.1), y: FL + 0.5 + 0.3, z: -8.6 + i * 1.05, side: sx });
  return { fix, light: { x: 0, z: -d / 2 }, slots, florist: { x: 4.4, z: -11.9 }, till: { x: 4.4, z: -9.3 }, FL };
}

// ---------------------------------------------------------------------------
// The coffee shop: a warm café — brick, polished wood, Edison bulbs, the smell of espresso.
// ---------------------------------------------------------------------------
function coffeeShop(s, w, d) {
  const hw = w / 2, fix = {};
  fix.cf_floor = {
    before: part(s, g => { for (const [x, z, r] of [[-3, -5, 0.9], [4, -8, 0.7], [-5, -10, 0.6]]) dust(g, x, z, r); for (let i = 0; i < 4; i++) { const b = cube(g, -1 + i * 1.3, FL + 0.03, -6.5 - (i % 2), 1.1, 0.06, 0.25, mat('#6a5a48'), false); b.rotation.y = i * 0.7; } }),
    after: part(s, g => cube(g, 0, FL + 0.006, -d / 2, w - 0.35, 0.01, d - 0.35, tileMaterial('#9a6a44', '#b5824f', w, d, 0.9, { grout: '#7a5232' }), false)),
  };
  fix.cf_walls = {
    before: part(s, g => { wallPanels(g, w, d, grungeMaterial('#b8ab95', '#6b5038')); cornerWebs(g, w, d); }),
    after: part(s, g => {
      for (const sx of [-1, 1]) cube(g, sx * (hw - 0.17), FL + 3.1, -d / 2, 0.02, 6.2, d - 0.4, stripeMaterial('#fbf1e0', '#f3e4c8', '#e6cfa8', 8, 6), false);
      cube(g, 0, FL + 3.1, -d + 0.17, w - 0.4, 6.2, 0.02, brickMaterial('#a5543c', '#e8dccb', w, 6.2), false);
      for (const sx of [-1, 1]) cube(g, sx * (hw - 0.2), FL + 1.3, -d / 2, 0.06, 0.08, d - 0.4, mat('#6b4a32'), false); // dado rail
    }),
  };
  fix.cf_lights = {
    before: part(s, g => bareBulb(g, 0, -d / 2, FL + 4.6)),
    after: part(s, g => {
      for (const z of [-3, -6.5, -10]) {
        for (let i = 0; i <= 8; i++) {
          const x = -hw + 0.8 + i * (w - 1.6) / 8, sag = Math.sin(i / 8 * Math.PI) * 0.6;
          ball(g, x, FL + 5.2 - sag, z, 0.12, 0.16, 0.12, mat('#ffe2a0', 0.3, { emissive: '#ffb84a', emissiveIntensity: 1.5 }));
          if (i < 8) { const x2 = -hw + 0.8 + (i + 1) * (w - 1.6) / 8, s2 = Math.sin((i + 1) / 8 * Math.PI) * 0.6, seg = cube(g, (x + x2) / 2, FL + 5.35 - (sag + s2) / 2, z, Math.hypot(x2 - x, s2 - sag), 0.02, 0.02, mat('#2a2a2a'), false); seg.rotation.z = -Math.atan2(s2 - sag, x2 - x); }
        }
      }
    }),
  };
  fix.cf_bar = {
    before: part(s, g => { boxes(g, s, 3.0, -10.8); boxes(g, s, 5.2, -11.2); const m = cube(g, 1.2, FL + 0.4, -11.2, 1.0, 0.8, 0.7, mat('#8a8f92', 0.6), false); m.rotation.z = 0.4; s.solidAt(1.2, -11.2, 1.1, 0.8, FL - 0.3, FL + 1); }),
    after: part(s, g => {
      cube(g, 3.0, FL + 0.6, -10.4, 7.0, 1.2, 1.3, mat('#6b4a32', 0.6), false); cube(g, 3.0, FL + 1.25, -10.4, 7.2, 0.1, 1.45, mat('#2f2a28', 0.3), false);
      for (let i = 0; i < 6; i++) cube(g, 0.2 + i * 1.1, FL + 0.6, -9.74, 0.9, 0.9, 0.02, mat('#7d5a40'), false);
      // The espresso machine: chrome, red top, two group heads and cups.
      const em = new THREE.Group(); em.position.set(4.6, FL + 1.3, -10.6); g.add(em);
      cube(em, 0, 0.45, 0, 1.6, 0.9, 0.8, mat('#d8e0e2', 0.2, { metalness: 0.8 })); cube(em, 0, 0.95, 0, 1.6, 0.12, 0.8, mat('#c2453c', 0.4));
      for (const sx of [-0.4, 0.4]) { mesh(cylGeo, mat('#3a3a3a', 0.3, { metalness: 0.6 }), em, sx, 0.35, 0.45, 0.14, 0.22, 0.14); cube(em, sx, 0.3, 0.6, 0.06, 0.06, 0.3, mat('#1e1a18'), false); mesh(cylGeo, mat('#ffffff', 0.4), em, sx, 0.06, 0.5, 0.18, 0.14, 0.18); }
      for (let i = 0; i < 6; i++) mesh(cylGeo, mat('#ffffff', 0.4), g, 6.0 + (i % 3) * 0.25, FL + 1.38 + Math.floor(i / 3) * 0.16, -10.7, 0.2, 0.16, 0.2);
      // A pastry case of croissants and muffins.
      cube(g, 1.4, FL + 1.65, -10.4, 2.2, 0.7, 1.1, D.glass, false);
      for (let i = 0; i < 6; i++) ball(g, 0.6 + (i % 3) * 0.75, FL + 1.42 + Math.floor(i / 3) * 0.28, -10.4, 0.22, 0.12, 0.16, mat(i % 2 ? '#d99a52' : '#8a5230', 0.7));
      board(g, [{ text: 'THE DAILY GRIND', size: 0.62, color: '#ffe7a8' }, { text: 'Espresso · Latte · Cocoa', size: 0.42 }, { text: 'Muffins · Croissants', size: 0.42 }], 3.0, FL + 4.0, -d + 0.25, 4.6, 2.0, '#2f3b36', '#fff8ec', { frame: '#8a5a3c' });
      s.solidAt(3.0, -10.4, 7.2, 1.5, FL - 0.3, FL + 1.6);
    }),
  };
  fix.cf_tables = {
    before: part(s, g => {
      // Chairs stacked upside-down on an old table.
      table(g, s, 2.0, -5.5, FL, 1.6, 1.6, mat('#7a6a58'));
      for (const sx of [-0.35, 0.35]) { const c = new THREE.Group(); c.position.set(2.0 + sx, FL + 1.1, -5.5); c.rotation.z = Math.PI; g.add(c); chair(c, 0, 0, -0.95, 0, mat('#7a6a58')); }
    }),
    after: part(s, g => {
      for (const [x, z] of [[1.6, -4.0], [4.6, -4.4], [3.0, -7.0]]) {
        mesh(cylGeo, mat('#f4f1ec', 0.25), g, x, FL + 1.05, z, 1.3, 0.08, 1.3); mesh(cylGeo, mat('#2a2a2a', 0.4), g, x, FL + 0.52, z, 0.12, 1.0, 0.12); mesh(cylGeo, mat('#2a2a2a', 0.4), g, x, FL + 0.03, z, 0.6, 0.06, 0.6);
        mesh(cylGeo, mat('#ffffff', 0.4), g, x + 0.2, FL + 1.17, z, 0.18, 0.14, 0.18);
        for (const sx of [-1, 1]) chair(g, x + sx * 0.95, z, FL, sx * Math.PI / 2, mat('#2f2a28', 0.5));
        s.solidAt(x, z, 1.4, 1.4, FL - 0.3, FL + 1.2);
      }
    }),
  };
  fix.cf_cozy = {
    before: part(s, g => { const bag = ball(g, -5.8, FL + 0.4, -4.0, 0.6, 0.4, 0.45, mat('#b89a6a', 1)); bag.rotation.z = 0.8; for (let i = 0; i < 12; i++) ball(g, -5 + (i % 4) * 0.2, FL + 0.03, -3.4 + Math.floor(i / 4) * 0.2, 0.06, 0.04, 0.05, mat('#4a2e1e')); cube(g, -6.6, FL + 1.0, -8.5, 0.06, 2.0, 0.06, W.oak, false); s.solidAt(-5.8, -4.0, 1.2, 1.0, FL - 0.3, FL + 1); }),
    after: part(s, g => {
      // A brick fireplace with a glowing fire on the left wall.
      cube(g, -hw + 0.6, FL + 1.6, -7.5, 1.0, 3.2, 3.0, brickMaterial('#a5543c', '#e8dccb', 3, 3.2));
      cube(g, -hw + 1.08, FL + 0.8, -7.5, 0.04, 1.2, 1.6, mat('#1e1a18'), false);
      ball(g, -hw + 1.0, FL + 0.55, -7.5, 0.2, 0.45, 0.55, mat('#ff9a3a', 0.4, { emissive: '#ff7a1a', emissiveIntensity: 1.6 }));
      cube(g, -hw + 0.7, FL + 3.25, -7.5, 1.3, 0.15, 3.4, W.darkWood, false);
      s.solidAt(-hw + 0.6, -7.5, 1.1, 3.1, FL - 0.3, FL + 3.4);
      armchair(g, s, -4.4, -5.4, FL, '#7a3e2e', -2.3); armchair(g, s, -4.4, -9.6, FL, '#3f6a52', -0.8);
      rug(g, -4.6, -7.5, FL, 3.4, 4.2, '#c95367', '#e8c25a');
      mesh(cylGeo, W.oak, g, -4.6, FL + 0.5, -7.5, 1.0, 0.08, 1.0); mesh(cylGeo, W.darkWood, g, -4.6, FL + 0.25, -7.5, 0.12, 0.5, 0.12);
    }),
  };
  return { fix, light: { x: 0, z: -d / 2 } };
}

// ---------------------------------------------------------------------------
// Chapter & Verse Books: a cosy old bookshop — deep green, wood panels, a red carpet.
// ---------------------------------------------------------------------------
function bookShop(s, w, d) {
  const hw = w / 2, fix = {};
  const pile = (g, x, z, n) => { for (let i = 0; i < n; i++) { const b = cube(g, x + (i % 2) * 0.05, FL + 0.07 + i * 0.13, z, 0.7, 0.12, 0.5, mat(['#7a4a32', '#6c7d9a', '#8a5a5a', '#5a6a4a'][i % 4], 0.9), false); b.rotation.y = i * 0.3; } };
  fix.bk_floor = {
    before: part(s, g => { for (const [x, z, r] of [[-2, -4, 0.8], [3, -8, 0.7], [-4, -11, 0.6]]) dust(g, x, z, r); }),
    after: part(s, g => { cube(g, 0, FL + 0.006, -d / 2, w - 0.35, 0.01, d - 0.35, mat('#e2b65e', 0.6), false); cube(g, 0, FL + 0.012, -d / 2, w - 1.2, 0.01, d - 1.2, mat('#a0283a', 0.95), false); }),
  };
  fix.bk_walls = {
    before: part(s, g => { wallPanels(g, w, d, grungeMaterial('#b5b39a', '#5a5a3a')); cornerWebs(g, w, d); }),
    after: part(s, g => {
      wallPanels(g, w, d, stripeMaterial('#2f5a48', '#2a5242', '#264a3c', 8, 6), 4.2, FL + 2.0);
      wallPanels(g, w, d, plankMaterial('#8a5a3c', 8, 2), 2.0, FL);
      for (const sx of [-1, 1]) cube(g, sx * (hw - 0.2), FL + 2.0, -d / 2, 0.06, 0.1, d - 0.4, W.oak, false);
      cube(g, 0, FL + 2.0, -d + 0.2, w - 0.4, 0.1, 0.06, W.oak, false);
    }),
  };
  fix.bk_lights = {
    before: part(s, g => bareBulb(g, 0, -d / 2, FL + 4.8)),
    after: part(s, g => {
      const ch = new THREE.Group(); ch.position.set(0, FL + 5.0, -d / 2); g.add(ch);
      cube(ch, 0, 0.7, 0, 0.04, 1.4, 0.04, D.brass, false);
      mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 32), D.brass, ch, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(ch, Math.cos(a) * 0.9, 0.18, Math.sin(a) * 0.9, 0.08, 0.14, 0.08, mat('#fff1c9', 0.3, { emissive: '#ffd98a', emissiveIntensity: 1.4 })); }
    }),
  };
  fix.bk_shelves = {
    before: part(s, g => { const fallen = cube(g, -hw + 1.6, FL + 0.35, -6, 3.2, 0.6, 1.0, mat('#6a5040', 0.95)); fallen.rotation.y = 0.3; s.solidAt(-hw + 1.6, -6, 3.2, 1.4, FL - 0.3, FL + 1); pile(g, -hw + 1.2, -9, 5); pile(g, hw - 1.4, -4, 4); boxes(g, s, hw - 1.5, -9.5); }),
    after: part(s, g => {
      bookshelfZ(g, s, -hw + 0.55, -6.6, FL, 9.5, 1, 4.6);
      bookshelfZ(g, s, hw - 0.55, -6.6, FL, 9.5, -1, 4.6);
      // A rolling library ladder on the left shelves.
      const lad = new THREE.Group(); lad.position.set(-hw + 1.4, FL, -5); lad.rotation.z = 0.18; g.add(lad);
      for (const sz of [-0.35, 0.35]) cube(lad, 0, 2.4, sz, 0.08, 4.8, 0.08, W.oak, false);
      for (let i = 0; i < 9; i++) cube(lad, 0, 0.4 + i * 0.5, 0, 0.06, 0.06, 0.7, W.oak, false);
    }),
  };
  fix.bk_nook = {
    before: part(s, g => { pile(g, -3.6, -2.6, 6); const globe = ball(g, -4.6, FL + 0.4, -11.6, 0.35, 0.35, 0.35, mat('#8a9a8a', 0.9)); globe.castShadow = false; dust(g, -4.2, -11, 0.7); }),
    after: part(s, g => {
      rug(g, -3.3, -11.0, FL, 3.6, 2.8, '#c9a04a', '#7a3e2e');
      armchair(g, s, -3.6, -11.6, FL, '#7a3e2e', 0.3);
      mesh(cylGeo, D.brass, g, -5.1, FL + 1.4, -11.9, 0.08, 2.8, 0.08); mesh(coneGeo, mat('#f6e3c8', 0.6, { emissive: '#ffd98a', emissiveIntensity: 0.4 }), g, -5.1, FL + 2.9, -11.9, 0.45, 0.5, 0.45);
      mesh(cylGeo, W.darkWood, g, -2.0, FL + 0.55, -11.6, 0.8, 0.06, 0.8); mesh(cylGeo, W.darkWood, g, -2.0, FL + 0.28, -11.6, 0.1, 0.55, 0.1);
      mesh(cylGeo, mat('#ffffff', 0.4), g, -2.0, FL + 0.68, -11.6, 0.2, 0.18, 0.2);
      s.solidAt(-2.0, -11.6, 0.8, 0.8, FL - 0.3, FL + 0.8); s.solidAt(-5.1, -11.9, 0.6, 0.6, FL - 0.3, FL + 3);
    }),
  };
  fix.bk_kids = {
    before: part(s, g => { boxes(g, s, 3.4, -11.4); crate(g, s, 1.6, -11.8, 0.5, 0.8); }),
    after: part(s, g => {
      rug(g, 3.2, -10.8, FL, 3.8, 3.2, '#8fb8ff', '#ffd166');
      for (const [x, z, c] of [[2.0, -10.0, '#e86a92'], [4.2, -9.8, '#7cc4a4']]) { ball(g, x, FL + 0.4, z, 0.65, 0.42, 0.65, mat(c, 0.95)); s.solidAt(x, z, 1.1, 1.1, FL - 0.3, FL + 0.8); }
      cube(g, 3.4, FL + 0.6, -12.0, 3.0, 1.2, 0.6, mat('#ffd166', 0.7), false); s.solidAt(3.4, -12.0, 3.1, 0.7, FL - 0.3, FL + 1.3);
      for (let i = 0; i < 10; i++) inst(g, boxGeo, D.white, 2.1 + i * 0.28, FL + 1.45, -12.0, 0.2, 0.5, 0.4, 0, ['#e8455a', '#5b9bd5', '#5cc46a', '#f5913e', '#9b6bd1'][i % 5]);
      // A little rocket to sit in.
      const r = new THREE.Group(); r.position.set(5.4, FL, -11.4); g.add(r);
      mesh(cylGeo, mat('#ffffff', 0.4), r, 0, 1.2, 0, 0.9, 2.0, 0.9); mesh(coneGeo, mat('#e8455a', 0.4), r, 0, 2.6, 0, 0.45, 0.8, 0.45);
      for (let k = 0; k < 3; k++) { const fin = cube(r, Math.cos(k * 2.1) * 0.5, 0.35, Math.sin(k * 2.1) * 0.5, 0.06, 0.7, 0.4, mat('#5b9bd5', 0.4)); fin.rotation.y = -k * 2.1; }
      mesh(cylGeo, mat('#8fd3f5', 0.1), r, 0, 1.5, 0.45, 0.35, 0.35, 0.05).rotation.x = Math.PI / 2;
      s.solidAt(5.4, -11.4, 1.1, 1.1, FL - 0.3, FL + 3);
    }),
  };
  return { fix, light: { x: 0, z: -d / 2 } };
}

const BUILD = { flowerShop, coffeeShop, bookShop };
/** Build a shop's interior. Returns { fix: { id: { before, after } }, clipboard, light }. */
export function shopInterior(s, kind, w, d) {
  const out = BUILD[kind](s, w, d);
  // The fix-up plan: a clipboard on a stand just inside the door.
  const hw = w / 2, cx = hw - 1.4, cz = -1.8;
  const st = new THREE.Group(); st.position.set(cx, FL, cz); st.rotation.y = -Math.PI / 4; s.g.add(st);
  for (const sx of [-1, 1]) { const leg = cube(st, sx * 0.3, 0.75, 0, 0.06, 1.5, 0.06, W.oak, false); leg.rotation.z = sx * 0.12; }
  const cb = board(st, [{ text: 'FIX-UP PLAN', size: 0.62, color: '#c2453c' }, { text: '☐ floor  ☐ walls', size: 0.45 }, { text: '☐ lights  ☐ displays', size: 0.45 }], 0, 1.75, 0.04, 0.9, 1.1, '#fffaf0', '#4a3a40', { frame: '#8a5a3c' });
  cb.rotation.x = -0.25;
  s.solidAt(cx, cz, 0.7, 0.7, FL - 0.3, FL + 2);
  const light = new THREE.PointLight('#ffe8c8', 3, 22, 1.5); light.position.set(out.light.x, FL + 5.6, out.light.z); s.g.add(light);
  return { ...out, clipboard: s.toWorld(cx - 0.9, cz - 0.9), light };
}
