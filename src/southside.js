import * as THREE from 'three';
import {
  SW, SCALE, mat, M, cylGeo, coneGeo, sphereGeo, mesh, cube, ball, label, world, Site, slab, paver, tileMaterial,
  brickMaterial, sidingMaterial, plankMaterial, grassMaterial, lamp, bench, tree, flowerBed, PALETTES, doormat, awning, block,
} from './kit.js';
import { board, WINDOW_GLOW } from './decor.js';
import { bookshelf, bookshelfZ, rug, plant, W } from './buildings.js';

/*
 * Sugarbell Lane, extended south past the old festival barricade:
 *   - Bolt & Gear Robotics (west): a robot workshop with a conveyor, a welding arm, a test
 *     track and a Build-a-Bot station.
 *   - Sugarbell Public Library (east): two floors; the Teen Zone upstairs has a giant game
 *     screen, beanbags and arcade cabinets.
 *   - The Birdie Bar (at the end of the lane): golf simulator bays, a bar and a pizza oven.
 * main.js wires up the things you can press E on and the people who work and play here.
 */

export const SOUTH = { laneEnd: 116, plazaEnd: 130, edge: 160, half: 40 };

// ---------------------------------------------------------------------------
// Little animated screens (games, golf simulator). Redrawn ~15 times a second when nearby.
// ---------------------------------------------------------------------------
export class Screen {
  constructor(w, h, draw) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.ctx = this.c.getContext('2d'); this.draw = draw; this.t = 0; this.acc = 1;
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });
    this.data = {};
    this.draw(this.ctx, 0, this.data, w, h); this.tex.needsUpdate = true;
  }
  update(dt) {
    this.t += dt; this.acc += dt;
    if (this.acc < 1 / 15) return;
    this.acc = 0; this.draw(this.ctx, this.t, this.data, this.c.width, this.c.height); this.tex.needsUpdate = true;
  }
}
export const screenPlane = (parent, scr, x, y, z, w, h, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), scr.mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
const round = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };

// "Sugar Rush Racer": a candy car hopping gumdrops along a sprinkle road.
function drawRacer(ctx, t, d, W_, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fd3ff'); g.addColorStop(1, '#ffd6ec');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W_, H);
  ctx.fillStyle = '#ffffffcc'; for (let i = 0; i < 4; i++) { const x = (i * 170 - t * 30) % (W_ + 120) - 60; round(ctx, x, 30 + i * 12, 90, 26, 13); }
  for (let i = 0; i < 6; i++) { const x = ((i * 120 - t * 60) % (W_ + 160)) - 80; ctx.fillStyle = i % 2 ? '#9ee6b8' : '#7cc4a4'; ctx.beginPath(); ctx.arc(x, H * 0.72, 70, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#ff9ec0'; ctx.fillRect(0, H * 0.72, W_, H * 0.28);
  for (let i = 0; i < 30; i++) { ctx.fillStyle = ['#fff', '#ffd166', '#8fb8ff', '#7cc4a4'][i % 4]; ctx.fillRect(((i * 37 - t * 180) % W_ + W_) % W_, H * 0.78 + (i % 3) * 14, 10, 4); }
  const jump = Math.max(0, Math.sin(t * 3)) * 60, cx = W_ * 0.3, cy = H * 0.72 - 22 - jump;
  for (let i = 0; i < 3; i++) { const gx = ((i * 260 - t * 180) % (W_ + 100) + W_ + 100) % (W_ + 100) - 50; ctx.fillStyle = ['#e8455a', '#f6d04d', '#9b6bd1'][i]; ctx.beginPath(); ctx.arc(gx, H * 0.72, 18, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#e0457d'; round(ctx, cx - 40, cy - 20, 80, 28, 10); ctx.fillStyle = '#fff6fa'; round(ctx, cx - 20, cy - 36, 40, 20, 8);
  ctx.fillStyle = '#2a2326'; for (const wx of [-24, 24]) { ctx.beginPath(); ctx.arc(cx + wx, cy + 10, 11, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = '900 28px Arial'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c2456b'; ctx.lineWidth = 6;
  const sc = `SCORE ${String(Math.floor(t * 37) % 100000).padStart(5, '0')}`; ctx.strokeText(sc, 20, 40); ctx.fillText(sc, 20, 40);
  ctx.strokeText(d.player ? 'P1  YOU!' : 'SUGAR RUSH RACER', W_ - (d.player ? 170 : 330), 40); ctx.fillText(d.player ? 'P1  YOU!' : 'SUGAR RUSH RACER', W_ - (d.player ? 170 : 330), 40);
}
// "Gumball Blaster": falling gumballs and a paddle.
function drawBlaster(ctx, t, d, W_, H) {
  ctx.fillStyle = '#1b1538'; ctx.fillRect(0, 0, W_, H);
  for (let i = 0; i < 30; i++) { ctx.fillStyle = '#ffffff55'; ctx.fillRect((i * 53) % W_, (i * 97 + t * 40) % H, 2, 2); }
  for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#ff6f9a', '#ffd166', '#7cc4a4', '#8fb8ff'][i % 4]; ctx.beginPath(); ctx.arc((i * 61 + 20) % W_, ((t * 70 + i * 47) % (H + 40)) - 20, 12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ff9ec0'; round(ctx, W_ / 2 - 40 + Math.sin(t * 2) * (W_ / 2 - 50), H - 26, 80, 14, 7);
  ctx.font = '900 22px Arial'; ctx.fillStyle = '#ffd166'; ctx.fillText('GUMBALL BLASTER', 14, 30);
}
// "Robo Dance": arrows scrolling up to a beat.
function drawDance(ctx, t, d, W_, H) {
  ctx.fillStyle = '#12202e'; ctx.fillRect(0, 0, W_, H);
  const cols = ['#ff6f9a', '#7cc4a4', '#ffd166', '#8fb8ff'];
  for (let c = 0; c < 4; c++) {
    ctx.strokeStyle = cols[c]; ctx.lineWidth = 3; ctx.strokeRect(30 + c * 50, 40, 36, 36);
    for (let k = 0; k < 4; k++) { const y = H - ((t * 90 + k * 70 + c * 33) % H); ctx.fillStyle = cols[c]; ctx.beginPath(); ctx.moveTo(48 + c * 50, y - 16); ctx.lineTo(64 + c * 50, y + 8); ctx.lineTo(32 + c * 50, y + 8); ctx.fill(); }
  }
  ctx.font = '900 20px Arial'; ctx.fillStyle = '#fff'; ctx.fillText('ROBO DANCE', 60, 26);
}
// The golf simulator: a fairway in perspective, and a ball flying toward the flag after a swing.
function drawGolf(ctx, t, d, W_, H) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, '#6fc3f5'); sky.addColorStop(1, '#d7f1ff');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W_, H);
  ctx.fillStyle = '#8fb5c9'; ctx.beginPath(); ctx.moveTo(0, H * 0.48); for (let x = 0; x <= W_; x += 40) ctx.lineTo(x, H * 0.4 - Math.sin(x * 0.02 + 1) * 18); ctx.lineTo(W_, H * 0.5); ctx.fill();
  ctx.fillStyle = '#6aa85a'; ctx.fillRect(0, H * 0.48, W_, H * 0.52);
  ctx.fillStyle = '#9fd17d'; ctx.beginPath(); ctx.moveTo(W_ * 0.47, H * 0.5); ctx.lineTo(W_ * 0.53, H * 0.5); ctx.lineTo(W_ * 0.85, H); ctx.lineTo(W_ * 0.15, H); ctx.fill();
  ctx.fillStyle = '#b7e39a'; ctx.beginPath(); ctx.ellipse(W_ * 0.5, H * 0.52, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2e3b3'; ctx.beginPath(); ctx.ellipse(W_ * 0.6, H * 0.6, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W_ * 0.5, H * 0.52); ctx.lineTo(W_ * 0.5, H * 0.4); ctx.stroke();
  ctx.fillStyle = '#e8455a'; ctx.beginPath(); ctx.moveTo(W_ * 0.5, H * 0.4); ctx.lineTo(W_ * 0.5 + 18, H * 0.43); ctx.lineTo(W_ * 0.5, H * 0.46); ctx.fill();
  const s = d.shot;
  if (s) {
    const k = Math.min(1, (t - s.at) / 2.4), e = 1 - Math.pow(1 - k, 2);
    const x = W_ * 0.5 + (s.dx * (1 - e)) * W_ * 0.4 * 0 + s.dx * e * 40, y = H * 0.95 - e * (H * 0.43 + s.dy * 8) - Math.sin(e * Math.PI) * H * 0.35;
    ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const ee = e * i / 20; ctx.lineTo(W_ * 0.5 + s.dx * ee * 40, H * 0.95 - ee * (H * 0.43 + s.dy * 8) - Math.sin(ee * Math.PI) * H * 0.35); }
    ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, Math.max(3, 9 - e * 6), 0, Math.PI * 2); ctx.fill();
    if (k >= 1 && t - s.at < 5.5) {
      ctx.font = '900 54px Arial'; ctx.textAlign = 'center'; ctx.lineWidth = 9; ctx.strokeStyle = '#1f5c3a'; ctx.fillStyle = s.color;
      ctx.strokeText(s.text, W_ / 2, H * 0.3); ctx.fillText(s.text, W_ / 2, H * 0.3); ctx.textAlign = 'left';
    }
  } else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W_ * 0.5, H * 0.95, 9, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = '800 18px Arial'; ctx.fillStyle = '#ffffffdd'; ctx.fillText(`HOLE ${d.hole ?? 7}  ·  PAR 3  ·  152 YDS`, 14, 24);
}

// ---------------------------------------------------------------------------
// Robots: boxy, friendly, in any colour. Built from pieces so the Build-a-Bot can add them one at a time.
// ---------------------------------------------------------------------------
const RB = { metal: mat('#d7dee5', 0.3, { metalness: 0.6 }), dark: mat('#3a4250', 0.5), screen: mat('#1d2633', 0.3) };
const glowMats = {};
export const glow = c => (glowMats[c] ??= new THREE.MeshBasicMaterial({ color: c }));
const bodyMats = {};
export const ROBOT_COLORS = ['#5b9bd5', '#e0577f', '#7cc4a4', '#ffd166', '#9b6bd1', '#f26a2e'];
export function makeRobot(color = '#5b9bd5', s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  const body = bodyMats[color] ??= mat(color, 0.35, { metalness: 0.3 });
  const base = new THREE.Group(); g.add(base);
  cube(base, 0, 0.17, 0, 0.66, 0.2, 0.46, RB.dark);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cylGeo, RB.dark, base, sx * 0.36, 0.13, sz * 0.15, 0.26, 0.1, 0.26).rotation.z = Math.PI / 2;
  const torso = new THREE.Group(); g.add(torso);
  cube(torso, 0, 0.62, 0, 0.78, 0.72, 0.52, body);
  cube(torso, 0, 0.66, 0.265, 0.42, 0.32, 0.02, RB.screen, false);
  ['#ff6f9a', '#ffd166', '#7cf0ff'].forEach((c, i) => ball(torso, -0.12 + i * 0.12, 0.66, 0.28, 0.035, 0.035, 0.02, glow(c)));
  const arms = new THREE.Group(); g.add(arms);
  const armPivots = [-1, 1].map(sx => {
    const p = new THREE.Group(); p.position.set(sx * 0.46, 0.88, 0); arms.add(p);
    ball(p, 0, 0, 0, 0.1, 0.1, 0.1, RB.metal);
    mesh(cylGeo, RB.metal, p, 0, -0.22, 0, 0.09, 0.42, 0.09);
    ball(p, 0, -0.47, 0, 0.09, 0.08, 0.09, body);
    return p;
  });
  const head = new THREE.Group(); head.position.y = 1.22; g.add(head);
  cube(head, 0, 0, 0, 0.6, 0.44, 0.48, RB.metal);
  cube(head, 0, 0, 0.245, 0.48, 0.3, 0.02, RB.screen, false);
  for (const sx of [-1, 1]) ball(head, sx * 0.11, 0.04, 0.26, 0.055, 0.065, 0.02, glow('#7cf0ff'));
  cube(head, 0, -0.07, 0.26, 0.16, 0.025, 0.01, glow('#7cf0ff'), false);
  for (const sx of [-1, 1]) mesh(cylGeo, body, head, sx * 0.32, 0, 0, 0.14, 0.06, 0.14).rotation.z = Math.PI / 2;
  const antenna = new THREE.Group(); antenna.position.y = 1.44; g.add(antenna);
  mesh(cylGeo, RB.dark, antenna, 0, 0.1, 0, 0.03, 0.2, 0.03);
  ball(antenna, 0, 0.22, 0, 0.055, 0.055, 0.055, glow('#ff6f9a'));
  return { g, pieces: [base, torso, arms, head, antenna], arms: armPivots, head };
}

// ---------------------------------------------------------------------------
// Shared building bits
// ---------------------------------------------------------------------------
// An inside lining just in from the walls so the room has its own colour.
export function lining(s, w, d, h, material, fl = 0.3) {
  for (const sx of [-1, 1]) cube(s.g, sx * (w / 2 - 0.3), fl + h / 2, -d / 2, 0.04, h, d - 0.7, material, false);
  cube(s.g, 0, fl + h / 2, -d + 0.3, w - 0.7, h, 0.04, material, false);
}
// A plain stool or chair with its seat at hip height, so seated townsfolk look right.
export function stool(par, x, z, fl, color, back = false, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, fl, z); g.rotation.y = ry; par.add(g);
  mesh(cylGeo, mat(color, 0.5), g, 0, 0.82, 0, 0.62, 0.1, 0.62);
  mesh(cylGeo, RB.metal, g, 0, 0.4, 0, 0.08, 0.8, 0.08);
  mesh(cylGeo, RB.metal, g, 0, 0.03, 0, 0.44, 0.04, 0.44, false);
  if (back) cube(g, 0, 1.25, -0.3, 0.6, 0.8, 0.08, mat(color, 0.5));
  return g;
}

// ---------------------------------------------------------------------------
// The street: the lane carries on south to a plaza in front of the Birdie Bar.
// ---------------------------------------------------------------------------
function street() {
  cube(world, 0, -0.3, 150, 260, 0.6, 80, grassMaterial(260, 80), false);       // more ground, z ∈ [110, 190]
  cube(world, 0, -0.02, 94, 17, 0.1, 44, M.road, false);                         // the lane, z ∈ [72, 116]
  for (let z = 76; z < 114; z += 6) cube(world, 0, 0.035, z, 0.2, 0.012, 2.6, M.line, false);
  for (const sx of [-1, 1]) {
    slab(sx * 10.75, 94, 4.5, 44, SW, paver(4.5, 44));
    cube(world, sx * 8.56, 0.11, 94, 0.14, 0.22, 44, M.curb, false);
    for (const z of [80, 104]) lamp(sx * 9.2, z);
    for (const z of [76, 112]) tree(sx * 11.6, z, 1, true);
  }
  bench(-12.2, 86, Math.PI / 2); bench(12.2, 86, -Math.PI / 2);
  // A big plaza where the lane ends, with a crosswalk-striped edge and a fountain of golf balls.
  slab(0, 123, 40, 14, SW, tileMaterial('#e9efe4', '#dbe7d4', 40, 14, 2, { grout: '#c6d4bf' }));
  slab(-16.75, 114.5, 7.5, 3, SW, paver(7.5, 3));                               // path to Coal Creek Elementary
  cube(world, 0, 0.11, 116.07, 17, 0.22, 0.14, M.curb, false);
  for (let x = -7.2; x <= 7.3; x += 1.6) cube(world, x, SW + 0.012, 117.4, 0.75, 0.012, 2.2, M.line, false);
  for (const x of [-18.6, 18.6]) lamp(x, 118.6);
}

// ---------------------------------------------------------------------------
// Bolt & Gear Robotics (west side of the lane). Local frame: front at z = 0 facing the lane.
// ---------------------------------------------------------------------------
function robotWorks() {
  const s = new Site(-14, 96, Math.PI / 2);
  const w = 22, d = 18, H = 7.5, hw = w / 2, g = s.g;
  const brick = brickMaterial('#7f97a8', '#62788a', w, H), inner = mat('#e9eef2', 0.8), orange = mat('#f2994a', 0.45), yellow = mat('#ffd166', 0.45);
  s.floor(0, -d / 2, w, d, 0.3, tileMaterial('#cfd8de', '#c4ced5', w, d, 2, { grout: '#aab6bf', roughness: 0.4 }));
  s.room('Bolt & Gear Robotics', 0, -d / 2, w - 0.6, d - 0.6);
  s.wall('x', 0, -hw, hw, H, 0.5, brick, [{ c: -6, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 }, { c: 3.5, w: 10, y0: 0.9, y1: 5.8 }], s.facade);
  s.door(-6, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, orange, mat('#3a4250'));
  doormat(s, -6, -1.4, 0.3, 3.2, 1.2, 'coir');
  for (const sx of [-1, 1]) s.wall('z', sx * hw, -d, 0, H, 0.5, brick, [{ c: -6, w: 4, y0: 2, y1: 5.2 }, { c: -13, w: 4, y0: 2, y1: 5.2 }]);
  s.wall('x', -d, -hw, hw, H, 0.5, brick);
  lining(s, w, d, H - 0.3, inner);
  // Sawtooth roof with skylights, and a giant gear sign that turns.
  cube(s.roof, 0, H + 0.1, -d / 2, w + 0.8, 0.3, d + 0.8, mat('#55636f'));
  for (let i = 0; i < 3; i++) {
    const z0 = -2 - i * 6;
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(5.6, 0); tri.lineTo(0, 2.2); tri.lineTo(0, 0);
    const tooth = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false }), mat('#6c7b88', 0.6)); tooth.rotation.y = Math.PI / 2; tooth.position.set(-hw, H + 0.25, z0); // runs the width of the building tooth.castShadow = true; s.roof.add(tooth);
    cube(s.roof, 0, H + 1.35, z0 - 0.02, w, 2.2, 0.06, M.glass, false);
  }
  cube(s.facade, 0, H + 0.6, 0.3, w + 0.6, 1.2, 0.3, orange);
  label(s.facade, 'BOLT & GEAR ROBOTICS', 1.5, H + 0.6, 0.47, 14, 0.9, null, '#2b3440', 900);
  const gear = new THREE.Group(); gear.position.set(-8.4, H + 1.4, 0.55); s.facade.add(gear);
  mesh(new THREE.TorusGeometry(1.0, 0.35, 10, 28), yellow, gear, 0, 0, 0);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; cube(gear, Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0, 0.45, 0.4, 0.3, yellow).rotation.z = a; }
  ball(gear, 0, 0, 0.1, 0.35, 0.35, 0.2, orange);
  // A rooftop robot waving at the street.
  const roofBot = makeRobot('#f26a2e', 1.8); roofBot.g.position.set(5, H + 0.25, -3); s.roof.add(roofBot.g);
  board(s.facade, [{ text: 'BUILD-A-BOT', size: 0.6, color: '#f2994a' }, { text: 'Come in and build your own robot!', size: 0.4 }], 3.5, 6.35, 0.32, 4.6, 1.0, '#2b3440', '#ffffff');
  for (let i = -2; i <= 2; i++) cube(s.facade, 3.5 + i * 2, 0.45, 0.35, 1.6, 0.06, 0.06, i % 2 ? yellow : M.dark, false); // hazard stripes under the window

  // Inside: yellow safety lines, an assembly conveyor along the back, a welding arm, workbenches.
  for (const z of [-3, -16.4]) cube(g, 0, 0.315, z, w - 1.6, 0.012, 0.18, yellow, false);
  const conveyor = new THREE.Group(); conveyor.position.set(0, 0.3, -16.4); g.add(conveyor);
  cube(conveyor, 0, 0.55, 0, 16, 0.3, 1.4, RB.dark);
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) cube(conveyor, -7 + k * 2.8, 0.25, sx * 0.55, 0.2, 0.5, 0.2, RB.metal, false);
  cube(conveyor, 0, 0.72, 0, 15.6, 0.04, 1.2, mat('#2a2f38', 0.8), false);
  const partMats = ROBOT_COLORS.map(c => mat(c, 0.4, { metalness: 0.3 }));
  const parts = Array.from({ length: 9 }, (_, i) => { const p = i % 3 === 0 ? ball(conveyor, 0, 0.9, 0, 0.18, 0.18, 0.18, partMats[i % 6]) : cube(conveyor, 0, 0.9, 0, 0.36, 0.3, 0.36, partMats[i % 6]); p.castShadow = false; return p; });
  s.solid(0, -16.4, 16.2, 1.6);
  const armBase = new THREE.Group(); armBase.position.set(3.5, 0.3, -14.4); g.add(armBase);
  mesh(cylGeo, orange, armBase, 0, 0.3, 0, 1.1, 0.6, 1.1);
  const arm1 = new THREE.Group(); arm1.position.y = 0.6; armBase.add(arm1);
  ball(arm1, 0, 0, 0, 0.32, 0.32, 0.32, RB.metal);
  const upper = cube(arm1, 0, 0.8, 0, 0.32, 1.6, 0.32, orange); upper.position.y = 0.8;
  const arm2 = new THREE.Group(); arm2.position.y = 1.6; arm1.add(arm2);
  ball(arm2, 0, 0, 0, 0.26, 0.26, 0.26, RB.metal);
  cube(arm2, 0, 0, 0.6, 0.26, 0.26, 1.2, orange);
  const torch = ball(arm2, 0, -0.1, 1.25, 0.12, 0.12, 0.12, RB.dark);
  const sparks = Array.from({ length: 10 }, () => mesh(new THREE.OctahedronGeometry(0.05), glow('#ffd27a'), g, 0, -10, 0, 1, 1, 1, false));
  s.solid(3.5, -14.4, 1.3, 1.3);
  // Three workbenches with robots in the middle of being built.
  const benchTop = plankMaterial('#c9a47c', 3, 1.4);
  const workers = [];
  for (const [bx, color] of [[-7, '#5b9bd5'], [0, '#e0577f'], [7, '#7cc4a4']]) {
    s.box(bx, 0.3 + 0.55, -9, 3.2, 1.1, 1.4, RB.dark, { solid: true });
    cube(g, bx, 1.45, -9, 3.4, 0.1, 1.6, benchTop);
    const bot = makeRobot(color, 0.8); bot.g.position.set(bx - 0.5, 1.5, -9); bot.pieces[3].visible = bx !== 0; bot.pieces[4].visible = false; g.add(bot.g);
    cube(g, bx + 0.9, 1.56, -8.8, 0.5, 0.12, 0.3, mat('#c94a3a', 0.5)); // toolbox
    mesh(cylGeo, RB.metal, g, bx + 1.2, 1.6, -9.3, 0.06, 0.3, 0.06).rotation.z = 1.2;    // screwdriver
    if (bx !== 7) workers.push({ ...s.toWorld(bx, -10.6), y: 0.3, yaw: s.rot, pose: 'work', where: 'robot' });
  }
  workers.push({ ...s.toWorld(-1.5, -13.6), y: 0.3, yaw: s.rot + 0.6, pose: 'stand', where: 'robot' });
  // A test track (front left) where a finished robot drives laps and waves.
  rug(g, -6, -5.2, 0.3, 5.6, 3.4, '#3a4250', '#ffd166');
  const tester = makeRobot('#ffd166', 0.9); g.add(tester.g);
  // Robot Hall of Fame (left wall): the robots you build stand here.
  const hall = new THREE.Group(); hall.position.set(-10.2, 0.3, -9); hall.rotation.y = Math.PI / 2; g.add(hall);
  for (const y of [1.0, 2.6]) cube(hall, 0, y, 0, 7.2, 0.12, 1.0, mat('#b07a4e', 0.6));
  for (const sx of [-1, 1]) cube(hall, sx * 3.6, 1.6, 0, 0.14, 3.2, 1.0, mat('#b07a4e', 0.6));
  board(hall, [{ text: 'ROBOT HALL OF FAME', size: 0.6, color: '#ffd166' }, { text: 'Robots built right here', size: 0.4 }], 0, 3.8, -0.4, 5.2, 1.0, '#2b3440', '#ffffff');
  const hallSlots = [];
  for (const y of [1.06, 2.66]) for (let k = 0; k < 4; k++) { const slot = new THREE.Group(); slot.position.set(-2.6 + k * 1.75, y, 0); hall.add(slot); hallSlots.push(slot); }
  s.solid(-10.2, -9, 1.2, 7.4);
  // The Build-a-Bot station (front right): a bench with a glowing pad where your robot comes together.
  const station = new THREE.Group(); station.position.set(6.5, 0.3, -5.2); g.add(station);
  s.box(6.5, 0.3 + 0.55, -5.2, 3.6, 1.1, 1.8, mat('#f2994a', 0.5), { solid: true });
  cube(station, 0, 1.15, 0, 3.8, 0.1, 2.0, mat('#fff3e0', 0.5));
  const pad = mesh(cylGeo, glow('#7cf0ff'), station, 0, 1.21, 0, 1.4, 0.02, 1.4, false);
  const buildSlot = new THREE.Group(); buildSlot.position.set(0, 1.22, 0); station.add(buildSlot);
  board(station, [{ text: 'BUILD-A-BOT', size: 0.65, color: '#f2994a' }, { text: 'Press E to build a robot!', size: 0.42 }], 0, 3.0, -0.8, 3.4, 1.1, '#2b3440', '#ffffff');
  for (const sx of [-1, 1]) mesh(cylGeo, RB.dark, station, sx * 1.6, 1.9, -0.8, 0.08, 1.6, 0.08);
  // Shelves of parts and spare heads on the right wall.
  for (const y of [1.2, 2.4, 3.6]) {
    cube(g, 10.4, y, -12, 0.9, 0.1, 6, mat('#b07a4e', 0.6));
    for (let k = 0; k < 5; k++) cube(g, 10.4, y + 0.22, -14.4 + k * 1.2, 0.5, 0.34, 0.5, partMats[(k + Math.round(y)) % 6]);
  }
  s.solid(10.4, -12, 1.0, 6.2);
  return {
    site: s, workers, door: s.toWorld(-6, 1.6), buildAt: s.toWorld(6.5, -3.3), buildSlot, pad, hallSlots, rot: s.rot,
    update(dt, t) {
      gear.rotation.z -= dt * 0.6;
      roofBot.arms[1].rotation.z = 2.4 + Math.sin(t * 4) * 0.4; roofBot.head.rotation.y = Math.sin(t * 0.7) * 0.4;
      parts.forEach((p, i) => { p.position.x = ((i / parts.length * 15.6 + t * 1.2) % 15.6) - 7.8; p.rotation.y = t + i; });
      arm1.rotation.y = Math.sin(t * 0.7) * 0.6; arm1.rotation.z = Math.sin(t * 0.9) * 0.25; arm2.rotation.x = 0.6 + Math.sin(t * 1.3) * 0.3;
      const tp = torch.getWorldPosition(new THREE.Vector3()); g.worldToLocal(tp);
      const welding = Math.sin(t * 1.3) > 0;
      sparks.forEach((sp, i) => { const k = (t * 3 + i / sparks.length) % 1; sp.visible = welding; sp.position.set(tp.x + Math.cos(i * 2.3) * k * 0.6, tp.y - k * 0.5 + Math.sin(k * 3) * 0.2, tp.z + Math.sin(i * 2.3) * k * 0.6); });
      const a = t * 0.9; tester.g.position.set(-6 + Math.cos(a) * 2.0, 0.32, -5.2 + Math.sin(a) * 1.1); tester.g.rotation.y = -a; tester.arms[0].rotation.z = -0.4 + Math.sin(t * 6) * 0.5;
      pad.material.color.setHSL(0.5, 1, 0.55 + Math.sin(t * 3) * 0.1);
    },
  };
}

// ---------------------------------------------------------------------------
// Sugarbell Public Library (east side). Two floors; the Teen Zone is upstairs.
// ---------------------------------------------------------------------------
function library() {
  const s = new Site(14, 96, -Math.PI / 2);
  const w = 24, d = 20, FL = 0.3, FL2 = 6.2, H = 12, hw = w / 2, g = s.g;
  s.upper = new THREE.Group(); g.add(s.upper); const up = s.upper;
  const stone = brickMaterial('#efe4cf', '#dccfb4', w, H), trim = mat('#fffaf0', 0.55), roofMat = mat('#4f6f8f', 0.5);
  const cream = mat('#fbf4e6', 0.8), teal = mat('#2f6f78', 0.6);
  // Walls: ground floor, then the upstairs on top. Front walls hide while you're inside.
  s.wall('x', 0, -hw, hw, FL2, 0.5, stone, [{ c: 0, w: 4.6, y0: 0, y1: SCALE.doorHeight + 0.4 }, { c: -7, w: 4, y0: 1.4, y1: 4.8 }, { c: 7, w: 4, y0: 1.4, y1: 4.8 }], s.facade);
  s.wallAt('x', 0, -hw, hw, FL2, H - FL2, 0.5, stone, [{ c: -7, w: 4, y0: 1.2, y1: 4.4 }, { c: 0, w: 4.8, y0: 0.8, y1: 4.8 }, { c: 7, w: 4, y0: 1.2, y1: 4.4 }], s.facade);
  for (const sx of [-1, 1]) {
    s.wall('z', sx * hw, -d, 0, FL2, 0.5, stone, [{ c: -6, w: 3.4, y0: 1.4, y1: 4.8 }, { c: -14, w: 3.4, y0: 1.4, y1: 4.8 }]);
    s.wallAt('z', sx * hw, -d, 0, FL2, H - FL2, 0.5, stone, [{ c: -6, w: 3.4, y0: 1.2, y1: 4.4 }, { c: -14, w: 3.4, y0: 1.2, y1: 4.4 }]);
  }
  s.wall('x', -d, -hw, hw, FL2, 0.5, stone); s.wallAt('x', -d, -hw, hw, FL2, H - FL2, 0.5, stone);
  const dg = new THREE.Group(); s.facade.add(dg);
  s.door(0, 0.05, 4.2, SCALE.doorHeight + 0.3, trim, mat('#2f5a48'), dg);
  // Portico: four columns, a pediment and the name; a book-shaped bench out front.
  s.floor(0, 1.6, 14, 3.2, 0.32, tileMaterial('#ece4d4', '#e2d8c4', 14, 3.2, 1.3, { grout: '#d2c6ae' }));
  for (const cx of [-5.6, -2.8, 2.8, 5.6]) { mesh(cylGeo, trim, g, cx, 0.3 + 2.9, 2.6, 0.8, 5.8, 0.8); s.solid(cx, 2.6, 0.8, 0.8); }
  cube(g, 0, FL2 + 0.2, 1.6, 13.2, 0.6, 3.4, trim);
  label(g, 'SUGARBELL PUBLIC LIBRARY', 0, FL2 + 0.2, 3.31, 12, 0.55, null, '#2f5a48', 900, 'Georgia, serif');
  cube(s.roof, 0, H + 0.25, -d / 2, w + 1.0, 0.5, d + 1.0, trim);
  cube(s.roof, 0, H + 0.6, -d / 2, w - 2, 0.3, d - 2, roofMat);
  board(s.facade, [{ text: 'TEEN ZONE', size: 0.75, color: '#ff6fd8' }, { text: 'games upstairs!', size: 0.45, color: '#7cf0ff' }], 7, FL2 + 4.8, 0.32, 3.6, 1.0, '#1b1538', '#ffffff');
  for (const c of [-7, 7]) s.box(c, 3.1, 0.25, 3.9, 3.3, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
  const bookBench = new THREE.Group(); bookBench.position.set(-9.5, SW, 3.2); g.add(bookBench);
  [['#c95367', 0.5], ['#4d8d82', 0.42], ['#dda951', 0.38]].forEach(([c, h], i) => cube(bookBench, 0, 0.25 + i * 0.4, 0, 3.0 - i * 0.2, h, 1.1 - i * 0.05, mat(c, 0.6)));
  s.solid(-9.5, 3.2, 3.0, 1.2);
  s.room('Sugarbell Library', 0, -d / 2, w - 0.6, d - 0.6, { y0: -1, y1: FL2 - 0.6, hide: [s.roof, s.facade, up] });
  s.room('Library · Teen Zone', 0, -d / 2, w - 0.6, d - 0.6, { y0: FL2 - 0.6, y1: 99, hide: [s.roof, s.facade] });

  // ---- Ground floor: shelves, reading tables, the checkout desk, a kids' corner ----
  s.floor(0, -d / 2, w - 0.4, d - 0.4, FL, plankMaterial('#c89a6a', w, d));
  lining(s, w, d, FL2 - 0.6, cream, FL);
  for (const sx of [-1, 1]) bookshelfZ(g, s, sx * 11.4, -11, FL, 14, -sx);
  bookshelf(g, s, -4.5, -19.4, FL, 8, 1);
  for (const z of [-11, -15]) bookshelf(g, s, -5, z, FL, 5, 1, 2.6);
  rug(g, -5, -6, FL, 7, 4.2, '#c95367', '#fff3e4');
  for (const z of [-5.2, -7]) {
    cube(g, -5, FL + 1.0, z, 4.2, 0.1, 1.2, mat('#b07a4e', 0.6));
    for (const sx of [-1.4, 1.4]) cube(g, -5 + sx, FL + 0.5, z, 0.12, 1.0, 1.0, mat('#5e3f2e'));
  }
  s.solidAt(-5, -6.1, 4.4, 3.2, FL - 0.3, FL + 1.3);
  // The checkout desk, with a librarian behind it, a stack of books and a stamp.
  cube(g, 6, FL + 0.6, -4.6, 5, 1.2, 1.4, mat('#5e3f2e', 0.6)); cube(g, 6, FL + 1.25, -4.6, 5.3, 0.1, 1.6, W.marble);
  s.solidAt(6, -4.6, 5.2, 1.6, FL - 0.3, FL + 1.4);
  for (let k = 0; k < 4; k++) cube(g, 4.5, FL + 1.37 + k * 0.13, -4.4, 0.9 - k * 0.05, 0.12, 0.65, mat(['#c95367', '#4d8d82', '#dda951', '#6c7d9a'][k], 0.6), false);
  board(g, [{ text: 'CHECK OUT HERE', size: 0.6 }, { text: 'Borrow any book, free!', size: 0.42 }], 6, FL + 3.6, -6.0, 3.6, 1.0, '#fffaf0', '#2f5a48', { frame: '#dda951' });
  // Kids' corner: beanbags, a rocket rug and picture books.
  rug(g, -7.8, -15.8, FL, 4.6, 3.6, '#7cc4a4', '#fff3e4');
  for (const [bx, bz, c] of [[-9, -15, '#ffd166'], [-6.6, -16.6, '#ff9ec0']]) ball(g, bx, FL + 0.35, bz, 0.7, 0.4, 0.7, mat(c, 0.95));
  plant(g, s, 10.6, -1.2, FL); plant(g, s, -10.6, -1.2, FL);
  // The staircase up to the Teen Zone (right side, rising toward the back).
  s.stairs(8.6, -8, -17.6, 3.0, FL, FL2, W.stair, trim, g);
  board(g, [{ text: '↑ TEEN ZONE', size: 0.7, color: '#c2456b' }], 8.6, FL + 3.2, -7.7, 2.6, 0.6, '#fffaf0', '#c2456b');
  const workers = [{ ...s.toWorld(6, -5.9), y: FL, yaw: s.rot, pose: 'stand', where: 'library' }];
  workers.push({ ...s.toWorld(-5, -9.0), y: FL, yaw: s.rot, pose: 'read', where: 'library' });

  // ---- Upstairs: the Teen Zone ----
  const upFloor = tileMaterial('#3b3366', '#463d78', w, d, 2, { grout: '#2c2650' });
  for (const [cx, cz, fw, fd] of [[-1.6, -10, w - 3.6 - 0.4, d - 0.4], [10.3, -3.85, 2.6, 7.3], [10.3, -18.9, 2.6, 1.8]]) s.floorAt(cx, cz, fw, fd, FL2, upFloor, up);
  s.floorAt(8.6, -3.85, 3.0, 7.3, FL2, upFloor, up);
  s.solidAt(7.0, -12.8, 0.2, 9.6, FL2 - 0.5, FL2 + 3);   // rail beside the stairwell
  cube(up, 7.0, FL2 + 1.1, -12.8, 0.14, 0.12, 9.6, trim, false);
  for (let i = 0; i < 10; i++) cube(up, 7.0, FL2 + 0.55, -8.2 - i * 1.0, 0.08, 1.1, 0.08, trim, false);
  for (const sx of [-1, 1]) cube(up, sx * (hw - 0.3), FL2 + 2.8, -d / 2, 0.04, 5.6, d - 0.7, mat('#2a2450', 0.8), false);
  cube(up, 0, FL2 + 2.8, -d + 0.3, w - 0.7, 5.6, 0.04, mat('#2a2450', 0.8), false);
  // Neon strips along the walls.
  for (const [c, y] of [['#ff6fd8', 4.6], ['#7cf0ff', 4.3]]) { cube(up, -hw + 0.36, FL2 + y, -d / 2, 0.05, 0.08, d - 1, glow(c), false); cube(up, 0, FL2 + y, -d + 0.36, w - 1, 0.08, 0.05, glow(c), false); }
  // The giant game screen with consoles, and beanbags to play from.
  const racer = new Screen(640, 320, drawRacer);
  cube(up, -1.5, FL2 + 2.6, -19.55, 9.4, 4.8, 0.2, mat('#111', 0.4));
  screenPlane(up, racer, -1.5, FL2 + 2.6, -19.43, 9.0, 4.5);
  cube(up, -1.5, FL2 + 0.4, -18.9, 6, 0.8, 1.0, mat('#2a2450', 0.6));
  for (const x of [-3.5, -1.5, 0.5]) { cube(up, x, FL2 + 0.86, -18.8, 0.9, 0.12, 0.5, mat('#f6f6f6', 0.3)); ball(up, x, FL2 + 0.95, -18.75, 0.06, 0.06, 0.06, glow('#7cf0ff')); }
  s.solidAt(-1.5, -18.9, 6.2, 1.2, FL2 - 0.3, FL2 + 1.2);
  const beanbags = [];
  [[-5, -13.6, '#ff6fd8'], [-2.4, -13.2, '#7cf0ff'], [0.2, -13.6, '#ffd166'], [2.8, -13.4, '#9ee6b8']].forEach(([bx, bz, c], i) => {
    ball(up, bx, FL2 + 0.35, bz, 0.85, 0.45, 0.85, mat(c, 0.95));
    ball(up, bx, FL2 + 0.6, bz - 0.55, 0.7, 0.45, 0.3, mat(c, 0.95));
    beanbags.push({ ...s.toWorld(bx, bz), y: FL2 - 0.42, yaw: s.rot + Math.PI, i });
  });
  // Arcade cabinets along the left wall.
  const arcades = [new Screen(256, 320, drawBlaster), new Screen(256, 320, drawDance)];
  arcades.forEach((scr, i) => {
    const ag = new THREE.Group(); ag.position.set(-10.9, FL2, -6 - i * 3.2); ag.rotation.y = Math.PI / 2; up.add(ag);
    cube(ag, 0, 1.4, 0, 1.6, 2.8, 1.2, mat(i ? '#2f6fd8' : '#e0457d', 0.4));
    cube(ag, 0, 2.95, 0.1, 1.6, 0.5, 1.0, mat('#1b1538', 0.4));
    label(ag, i ? 'ROBO DANCE' : 'GUMBALL BLASTER', 0, 2.95, 0.61, 1.5, 0.3, null, '#ffd166', 900);
    screenPlane(ag, scr, 0, 2.05, 0.55, 1.2, 1.3).rotation.x = -0.15;
    cube(ag, 0, 1.25, 0.65, 1.6, 0.12, 0.5, mat('#1b1538', 0.4));
    ball(ag, -0.4, 1.36, 0.7, 0.08, 0.08, 0.08, glow('#ff6f9a')); ball(ag, 0.3, 1.36, 0.7, 0.07, 0.07, 0.07, glow('#ffd166'));
    s.solidAt(-10.9, -6 - i * 3.2, 1.3, 1.7, FL2 - 0.3, FL2 + 3);
  });
  // A comfy sofa, a snack counter with sodas, posters.
  cube(up, 4.0, FL2 + 0.45, -3.2, 4.2, 0.6, 1.4, mat('#5b4fa8', 0.9)); cube(up, 4.0, FL2 + 1.05, -3.8, 4.2, 0.9, 0.3, mat('#5b4fa8', 0.9));
  s.solidAt(4.0, -3.3, 4.3, 1.5, FL2 - 0.3, FL2 + 1.4);
  cube(up, -7.5, FL2 + 0.6, -1.6, 4, 1.2, 1.2, mat('#2a2450', 0.6)); s.solidAt(-7.5, -1.6, 4.1, 1.3, FL2 - 0.3, FL2 + 1.4);
  for (let k = 0; k < 6; k++) mesh(cylGeo, mat(['#e8455a', '#7cc4a4', '#ffd166'][k % 3], 0.3), up, -9 + k * 0.55, FL2 + 1.42, -1.6, 0.22, 0.42, 0.22);
  for (const [px, c, t] of [[-6, '#ff6fd8', 'LEVEL UP!'], [3, '#7cf0ff', 'GAME ON']]) board(up, [{ text: t, size: 0.6, color: c }], px, FL2 + 3.4, -19.6, 2.4, 0.8, '#1b1538', '#fff');
  workers.push({ ...s.toWorld(-5, -13.6), y: FL2 - 0.42, yaw: s.rot + Math.PI, pose: 'game', where: 'teen', upstairs: true });
  workers.push({ ...s.toWorld(0.2, -13.6), y: FL2 - 0.42, yaw: s.rot + Math.PI, pose: 'game', where: 'teen', upstairs: true });
  beanbags.splice(2, 1); beanbags.splice(0, 1); // two are taken by the teens
  return {
    site: s, workers, door: s.toWorld(0, 2.0), checkoutAt: s.toWorld(6, -3.0), beanbags, racer, rot: s.rot, FL2,
    update(dt) { racer.update(dt); arcades.forEach(a => a.update(dt)); },
  };
}

// ---------------------------------------------------------------------------
// The Birdie Bar (end of the lane): golf simulator bays, a bar and a pizza oven.
// ---------------------------------------------------------------------------
function birdieBar() {
  const s = new Site(0, 130, Math.PI);
  const w = 30, d = 22, H = 7.2, hw = w / 2, g = s.g, FL = 0.3;
  const siding = sidingMaterial('#5aa673', w, H), trim = mat('#fffaf0', 0.55), green = mat('#2f7a4a', 0.5), dark = mat('#2b3a32', 0.6);
  s.floor(0, -d / 2, w, d, FL, plankMaterial('#8a5a3c', w, d));
  s.room('The Birdie Bar', 0, -d / 2, w - 0.6, d - 0.6);
  s.wall('x', 0, -hw, hw, H, 0.5, siding, [{ c: 0, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 }, { c: -9, w: 8, y0: 1.2, y1: 5.2 }, { c: 9, w: 8, y0: 1.2, y1: 5.2 }], s.facade);
  s.door(0, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, trim, green);
  doormat(s, 0, -1.4, FL, 3.2, 1.2, 'coir');
  for (const sx of [-1, 1]) s.wall('z', sx * hw, -d, 0, H, 0.5, siding, [{ c: -6, w: 3.6, y0: 1.6, y1: 4.8 }]);
  s.wall('x', -d, -hw, hw, H, 0.5, siding);
  lining(s, w, d, H - 0.3, mat('#f3ead8', 0.8), FL);
  cube(s.roof, 0, H + 0.2, -d / 2, w + 1.0, 0.4, d + 1.0, trim);
  cube(s.roof, 0, H + 0.45, -d / 2, w - 1, 0.2, d - 1, mat('#3f5a48'));
  // Big sign with a golf ball and a flag, an awning, and neon words.
  cube(s.facade, 0, H + 1.0, 0.3, 14, 1.8, 0.3, dark);
  label(s.facade, 'BIRDIE BAR', -0.6, H + 1.0, 0.47, 10, 1.4, null, '#fff3c4', 900);
  const signBall = ball(s.facade, 5.6, H + 1.05, 0.6, 0.75, 0.75, 0.75, mat('#ffffff', 0.35));
  for (let k = 0; k < 12; k++) ball(s.facade, 5.6 + Math.cos(k) * 0.5, H + 1.05 + Math.sin(k) * 0.5, 1.2, 0.07, 0.07, 0.03, mat('#dddddd'));
  mesh(cylGeo, trim, s.facade, 6.8, H + 2.2, 0.5, 0.08, 2.6, 0.08);
  const flag = cube(s.facade, 7.3, H + 3.1, 0.5, 1.0, 0.6, 0.04, mat('#e8455a', 0.6));
  board(s.facade, [{ text: 'GOLF · PIZZA · DRINKS', size: 0.7, color: '#ffd166' }], 0, H - 0.6, 0.33, 6, 0.6, '#1f3a2c', '#fff');
  awning(s.facade, -9, 5.4, 0.35, 8.4, 1.4, green, trim, 8);
  awning(s.facade, 9, 5.4, 0.35, 8.4, 1.4, green, trim, 8);
  for (const c of [-9, 9]) s.box(c, 3.2, 0.25, 7.8, 3.8, 0.02, WINDOW_GLOW, { parent: s.facade, cast: false });
  // Out front on the plaza: a little putting green and patio tables with umbrellas.
  const pg = new THREE.Group(); pg.position.set(-12, SW, 122); world.add(pg);
  mesh(cylGeo, mat('#6fbf5a', 0.95), pg, 0, 0.03, 0, 7, 0.06, 4.4, false);
  mesh(cylGeo, mat('#1b1b1b'), pg, 1.8, 0.065, 0.4, 0.3, 0.02, 0.3, false);
  mesh(cylGeo, trim, pg, 1.8, 0.8, 0.4, 0.05, 1.6, 0.05); cube(pg, 2.1, 1.45, 0.4, 0.55, 0.32, 0.03, mat('#e8455a', 0.6));
  for (const [bx, bz] of [[-1.6, -0.5], [-0.4, 0.9], [0.5, -1.0]]) ball(pg, bx, 0.14, bz, 0.09, 0.09, 0.09, mat('#ffffff', 0.35));
  for (const [x, c] of [[10, '#e8455a'], [16, '#ffd166']]) {
    const tg = new THREE.Group(); tg.position.set(x, SW, 122.5); world.add(tg);
    mesh(cylGeo, trim, tg, 0, 0.55, 0, 1.4, 0.08, 1.4); mesh(cylGeo, dark, tg, 0, 0.27, 0, 0.12, 0.55, 0.12);
    mesh(cylGeo, trim, tg, 0, 1.6, 0, 0.07, 2.2, 0.07);
    mesh(coneGeo, mat(c, 0.6), tg, 0, 2.9, 0, 1.4, 0.6, 1.4);
    block(x, 122.5, 1.4, 1.4);
  }

  // ---- Inside: three golf bays along the back, the bar on the left, pizza on the right ----
  const bays = [];
  [-9, -2, 5].forEach((bx, i) => {
    const scr = new Screen(512, 288, drawGolf); scr.data.hole = [3, 7, 12][i];
    cube(g, bx, FL + 3.0, -21.55, 6.6, 5.0, 0.12, mat('#111', 0.4));
    screenPlane(g, scr, bx, FL + 3.0, -21.45, 6.3, 3.6);
    for (const sx of [-1, 1]) { cube(g, bx + sx * 3.45, FL + 2.5, -18.2, 0.15, 5.0, 6.8, mat('#e9efe4', 0.7)); s.solid(bx + sx * 3.45, -18.2, 0.2, 6.8); }
    cube(g, bx, FL + 0.03, -16.8, 3.0, 0.06, 2.2, mat('#3f8f4a', 0.95), false);
    mesh(cylGeo, trim, g, bx, FL + 0.12, -16.8, 0.05, 0.14, 0.05);
    const ball_ = ball(g, bx, FL + 0.24, -16.8, 0.09, 0.09, 0.09, mat('#ffffff', 0.35));
    cube(g, bx, FL + 6.2, -17.6, 6.6, 0.15, 0.15, mat('#2b3a32'));
    label(g, `BAY ${i + 1}`, bx, FL + 5.8, -17.55, 1.6, 0.4, '#1f3a2c', '#ffd166', 900);
    bays.push({ scr, ball: ball_, ...s.toWorld(bx + 0.55, -15.6), standAt: s.toWorld(bx + 0.55, -15.9), yaw: s.rot });
  });
  // The bar: a long counter with taps, mugs, stools and a chalkboard.
  cube(g, -12.2, FL + 0.6, -9, 1.4, 1.2, 9, mat('#5e3f2e', 0.6)); cube(g, -12.2, FL + 1.25, -9, 1.6, 0.1, 9.2, mat('#3a2a22', 0.3));
  s.solidAt(-12.2, -9, 1.6, 9.2, FL - 0.3, FL + 1.4);
  cube(g, -14.6, FL + 2.2, -9, 0.4, 2.6, 8, mat('#3a2a22', 0.5));
  for (let k = 0; k < 4; k++) {
    mesh(cylGeo, W.chrome, g, -12.4, FL + 1.55, -11.5 + k * 1.2, 0.08, 0.5, 0.08);
    ball(g, -12.4, FL + 1.85, -11.5 + k * 1.2, 0.08, 0.12, 0.08, mat(['#e8455a', '#ffd166', '#7cc4a4', '#5b9bd5'][k], 0.4));
  }
  for (let k = 0; k < 5; k++) for (let r = 0; r < 2; r++) mesh(cylGeo, mat('#e8f6ff', 0.1, { transparent: true, opacity: 0.6 }), g, -14.5, FL + 2.0 + r * 0.6, -12 + k * 1.2, 0.3, 0.42, 0.3);
  board(g, [{ text: 'ON TAP', size: 0.55, color: '#ffd166' }, { text: 'Frosty mug · $2', size: 0.42 }, { text: 'Root beer float · $2', size: 0.42 }], -14.7, FL + 4.6, -9, 3.0, 1.4, '#1f2a24', '#fff3e4').rotation.y = Math.PI / 2;
  const stools = [];
  for (let k = 0; k < 4; k++) { stool(g, -10.6, -12 + k * 2, FL, '#e8455a'); stools.push(s.toWorld(-10.6, -12 + k * 2)); }
  s.solidAt(-10.6, -9, 0.8, 7, FL - 0.3, FL + 0.9);
  // The pizza oven (right front) with a counter of pies.
  const oven = new THREE.Group(); oven.position.set(12, FL, -6); g.add(oven);
  mesh(new THREE.SphereGeometry(1.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brickMaterial('#c46a4a', '#9a5038', 4, 2), oven, 0, 1.2, -0.2, 1, 1.1, 1);
  cube(oven, 0, 0.6, -0.2, 3.4, 1.2, 3.2, mat('#7a4a32', 0.7));
  const fire = ball(oven, 0, 1.5, 1.2, 0.55, 0.35, 0.1, glow('#ff9a3a'));
  mesh(cylGeo, mat('#3a3a3a'), oven, 0, 3.4, -0.4, 0.4, 1.4, 0.4);
  s.solid(12, -6.2, 3.5, 3.3);
  cube(g, 11.4, FL + 0.6, -10.4, 4.4, 1.2, 1.4, mat('#7a4a32', 0.6)); cube(g, 11.4, FL + 1.25, -10.4, 4.6, 0.1, 1.6, W.marble);
  s.solidAt(11.4, -10.4, 4.6, 1.6, FL - 0.3, FL + 1.4);
  const pizza = (par, x, y, z, sc = 1) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(sc); par.add(p);
    mesh(cylGeo, mat('#e2a45a', 0.7), p, 0, 0, 0, 1.0, 0.06, 1.0); mesh(cylGeo, mat('#e8453a', 0.6), p, 0, 0.035, 0, 0.86, 0.02, 0.86, false);
    mesh(cylGeo, mat('#ffe08a', 0.7), p, 0, 0.05, 0, 0.8, 0.02, 0.8, false);
    for (let k = 0; k < 7; k++) mesh(cylGeo, mat('#b8352a', 0.5), p, Math.cos(k * 2.4) * 0.25, 0.065, Math.sin(k * 2.4) * 0.25, 0.14, 0.02, 0.14, false);
    return p;
  };
  for (const [x, sc] of [[10.2, 1.2], [12.4, 1.0]]) pizza(g, x, FL + 1.32, -10.4, sc);
  board(g, [{ text: 'HOT PIZZA', size: 0.6, color: '#ff9a3a' }, { text: 'Slice · $3', size: 0.45 }], 11.4, FL + 3.2, -11.3, 2.6, 1.0, '#1f2a24', '#fff3e4');
  // Tables where friends hang out, with pizza and mugs.
  const seatsOut = [];
  for (const [tx, tz] of [[-3, -7], [4, -7], [-3, -11.5]]) {
    mesh(cylGeo, mat('#b07a4e', 0.6), g, tx, FL + 1.05, tz, 2.4, 0.1, 2.4); mesh(cylGeo, dark, g, tx, FL + 0.5, tz, 0.2, 1.0, 0.2);
    pizza(g, tx, FL + 1.13, tz, 0.7);
    for (const sx of [-1, 1]) { mesh(cylGeo, mat('#e8f6ff', 0.1, { transparent: true, opacity: 0.7 }), g, tx + sx * 0.75, FL + 1.3, tz + 0.5, 0.26, 0.38, 0.26); mesh(cylGeo, mat('#ffffff', 0.9), g, tx + sx * 0.75, FL + 1.5, tz + 0.5, 0.27, 0.06, 0.27); }
    s.solidAt(tx, tz, 2.4, 2.4, FL - 0.3, FL + 1.2);
    for (const sx of [-1, 1]) { stool(g, tx + sx * 1.7, tz, FL, '#2f7a4a', true, sx < 0 ? Math.PI / 2 : -Math.PI / 2); seatsOut.push({ ...s.toWorld(tx + sx * 1.7, tz), yaw: s.rot + (sx < 0 ? Math.PI / 2 : -Math.PI / 2) }); }
  }
  // Pennants of famous golf flags and a TV over the bar door.
  for (let k = 0; k < 8; k++) cube(g, -12 + k * 3.4, FL + 6.4, -0.6, 0.9, 0.6, 0.04, mat(['#e8455a', '#ffd166', '#7cc4a4', '#5b9bd5'][k % 4], 0.6), false);
  const workers = [
    { ...s.toWorld(-13.6, -9.5), y: FL, yaw: s.rot - Math.PI / 2, pose: 'stand', where: 'birdie' },                       // bartender
    { ...s.toWorld(12.6, -11.8), y: FL, yaw: s.rot, pose: 'stand', where: 'birdie' },                                    // pizza chef
    { ...bays[1].standAt, y: FL, yaw: s.rot + Math.PI, pose: 'swing', where: 'birdie', bay: 1 },
    { ...bays[2].standAt, y: FL, yaw: s.rot + Math.PI, pose: 'swing', where: 'birdie', bay: 2 },
    ...seatsOut.slice(0, 5).map(p => ({ ...p, y: FL, pose: 'sit', where: 'birdie' })),
    { ...stools[1], y: FL, yaw: s.rot - Math.PI / 2, pose: 'sit', where: 'birdie' },
  ];
  return {
    site: s, workers, bays, door: s.toWorld(0, 2.0), barAt: s.toWorld(-10.4, -8), pizzaAt: s.toWorld(11.4, -8.8), rot: s.rot,
    update(dt, t) {
      bays.forEach(b => b.scr.update(dt));
      fire.scale.set(0.55 + Math.sin(t * 9) * 0.05, 0.35 + Math.sin(t * 7) * 0.05, 0.1);
      flag.rotation.y = Math.sin(t * 2) * 0.25; signBall.rotation.y += dt;
    },
  };
}

// ---------------------------------------------------------------------------
// Coal Creek Elementary (west of the Birdie Bar, facing the plaza). A front office by the door,
// a long hallway with lockers, and five classrooms, 1st to 5th grade, each with its teacher.
// Local frame: front wall at z = 0 (world x = -20.5), the hallway runs along x.
// ---------------------------------------------------------------------------
export const CLASSES = [
  { grade: '1st Grade', teacher: 'Mrs. Bach', body: 'girl', color: '#ff9ec0', lesson: ['A B C D E F G', 'cat · hat · bat'], hi: ["Good morning! Let's practice our ABCs together!", 'Remember: every word starts with a letter sound!'] },
  { grade: '2nd Grade', teacher: 'Miss Lapine', body: 'girl', color: '#ffd166', lesson: ['2 + 3 = 5', '10 − 4 = 6'], hi: ['Hello! We are adding and taking away today!', 'Can you count to one hundred? We can!'] },
  { grade: '3rd Grade', teacher: 'Mr. O', body: 'boy', color: '#7cc4a4', lesson: ['3 × 4 = 12', 'Spelling: rainbow'], hi: ["Hey there! Today we're learning our times tables!", 'Spelling test on Friday: rainbow, sunshine, cupcake!'] },
  { grade: '4th Grade', teacher: 'Mrs. Gurney', body: 'girl', color: '#8fb8ff', lesson: ['½ + ¼ = ¾', 'The water cycle'], hi: ['Welcome! Did you know rain comes from clouds made of tiny water drops?', "We're cutting pizzas into fractions today. Yum!"] },
  { grade: '5th Grade', teacher: 'Mr. Witten', body: 'boy', color: '#c98bdb', lesson: ['Our Solar System', 'Read chapter 7'], hi: ['Hi there! There are eight planets in our solar system!', 'Science fair projects are due next week. Volcanoes welcome!'] },
];
function school() {
  const s = new Site(-20.5, 135, Math.PI / 2);
  const w = 46, d = 18.5, H = 6.2, hw = w / 2, g = s.g, FL = 0.3, HALL = -4, RW = 8.2, DOOR = 20.5;
  const brick = brickMaterial('#b5523b', '#e8d8c8', w, H), trim = mat('#fffaf0', 0.55), inner = mat('#f3efe4', 0.85), wood = mat('#b07a4e', 0.6);
  const rooms = CLASSES.map((c, i) => ({ ...c, cx: 18 - RW * (i + 0.5) }));
  s.floor(0, -d / 2, w, d, FL, tileMaterial('#ece7da', '#d6e3ee', w, d, 1.5, { grout: '#c9c6bc' }));
  // Outside walls: the front (hidden while you're inside) has the doors and hallway windows.
  s.wall('x', 0, -hw, hw, H, 0.5, brick, [{ c: DOOR, w: SCALE.doorWidth + 0.4, y0: 0, y1: SCALE.doorHeight + 0.1 }, ...rooms.map(r => ({ c: r.cx, w: 3.2, y0: 1.6, y1: 4.4 }))], s.facade);
  s.door(DOOR, 0.05, SCALE.doorWidth + 0.3, SCALE.doorHeight, trim, mat('#2f5fb3'));
  doormat(s, DOOR, -1.4, FL, 3.2, 1.2, 'coir');
  for (const sx of [-1, 1]) s.wall('z', sx * hw, -d, 0, H, 0.5, brick);
  s.wall('x', -d, -hw, hw, H, 0.5, brick, rooms.map(r => ({ c: r.cx, w: 3.4, y0: 1.8, y1: 4.6 })));
  cube(s.roof, 0, H + 0.15, -d / 2, w + 0.8, 0.3, d + 0.8, trim);
  cube(s.roof, 0, H + 0.35, -d / 2, w - 1, 0.15, d - 1, mat('#6c5a52'));
  // Sign with a big red apple, and a bell cupola on the roof.
  cube(s.facade, 2, H + 0.75, 0.3, 26, 1.3, 0.3, trim);
  label(s.facade, 'COAL CREEK ELEMENTARY', 0.5, H + 0.75, 0.47, 22, 1.0, null, '#2f5fb3', 900);
  ball(s.facade, 14.2, H + 0.8, 0.55, 0.6, 0.55, 0.3, mat('#d8343a', 0.35));
  mesh(cylGeo, mat('#6b4228'), s.facade, 14.2, H + 1.45, 0.55, 0.08, 0.3, 0.08); ball(s.facade, 14.45, H + 1.5, 0.55, 0.2, 0.08, 0.12, mat('#5cb35a', 0.5));
  const cup = new THREE.Group(); cup.position.set(0, H + 0.4, -d / 2); s.roof.add(cup);
  cube(cup, 0, 1.0, 0, 2.4, 2.0, 2.4, trim);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cube(cup, sx * 1.0, 2.6, sz * 1.0, 0.2, 1.4, 0.2, trim);
  mesh(cylGeo, mat('#c9a04a', 0.35, { metalness: 0.5 }), cup, 0, 2.6, 0, 0.8, 0.8, 0.8);
  mesh(coneGeo, mat('#b5523b'), cup, 0, 4.0, 0, 1.9, 1.4, 1.9).rotation.y = Math.PI / 4;
  // A flagpole by the door.
  const fp = s.toWorld(DOOR - 3.6, 2.4);
  mesh(cylGeo, mat('#d7dee5', 0.3, { metalness: 0.6 }), world, fp.x, 4.5, fp.z, 0.16, 9, 0.16); block(fp.x, fp.z, 0.4, 0.4);
  const flag = new THREE.Group(); flag.position.set(fp.x, 8.2, fp.z); flag.rotation.y = s.rot; world.add(flag);
  board(flag, [{ text: 'CC', size: 0.8, color: '#ffd166' }], 1.05, 0, 0, 2.0, 1.2, '#2f5fb3', '#fff');
  // ---- Inside: the office, the hallway and five classrooms ----
  s.room('Coal Creek Elementary', 0, HALL / 2, w - 0.6, -HALL - 0.2);
  s.room('Coal Creek Elementary · Office', 20.5, -11.25, 4.4, 14);
  lining(s, w, d, H - 0.3, inner, FL);
  s.wall('x', HALL, -hw, 18, H - 0.8, 0.3, inner, rooms.map(r => ({ c: r.cx + 2.3, w: 2.4, y0: 0, y1: 4.0 })));
  for (const at of [18, ...rooms.slice(0, 4).map(r => r.cx - RW / 2)]) s.wall('z', at, -d, HALL, H - 0.8, 0.3, inner);
  // The office: a counter, a trophy shelf, a bench and a welcome sign.
  cube(g, 20.5, FL + 0.6, -6.6, 3.6, 1.2, 1.0, wood); cube(g, 20.5, FL + 1.25, -6.6, 3.8, 0.1, 1.2, trim); s.solidAt(20.5, -6.6, 3.8, 1.2, FL - 0.3, FL + 1.4);
  for (let k = 0; k < 4; k++) { mesh(cylGeo, mat('#e2b65e', 0.3, { metalness: 0.6 }), g, 19.1 + k * 0.9, FL + 2.6, -18.1, 0.3, 0.6, 0.3); ball(g, 19.1 + k * 0.9, FL + 3.05, -18.1, 0.18, 0.12, 0.18, mat('#e2b65e', 0.3, { metalness: 0.6 })); }
  cube(g, 20.5, FL + 2.25, -18.1, 4.2, 0.1, 0.8, wood);
  board(g, [{ text: 'WELCOME TO', size: 0.4 }, { text: 'COAL CREEK ELEMENTARY', size: 0.55, color: '#2f5fb3' }, { text: 'Home of the Cubs!', size: 0.4 }], 20.5, FL + 3.6, -4.25, 4.0, 1.4, '#fffaf0', '#4a3a40', { frame: '#d8343a' }).rotation.y = Math.PI;
  // Hallway lockers, and a sign over each classroom door.
  const lockerCols = ['#2f5fb3', '#d8343a', '#2f8f6a'];
  rooms.forEach((r, i) => {
    for (let k = 0; k < 5; k++) { const lx = r.cx - 2.6 + k * 0.85; cube(g, lx, FL + 1.15, HALL + 0.45, 0.8, 2.3, 0.6, mat(lockerCols[i % 3], 0.45)); cube(g, lx + 0.25, FL + 1.25, HALL + 0.76, 0.06, 0.3, 0.02, M.white, false); }
    s.solidAt(r.cx - 0.9, HALL + 0.45, 4.3, 0.7, FL - 0.3, FL + 2.4);
    board(g, [{ text: r.grade, size: 0.5, color: r.color }, { text: r.teacher, size: 0.42 }], r.cx + 2.3, FL + 4.6, HALL + 0.2, 2.4, 0.9, '#2a3a5a', '#ffffff');
  });
  // Classrooms.
  const workers = [], teachers = [];
  rooms.forEach((r, i) => {
    const cx = r.cx;
    s.room(`${r.grade} · ${r.teacher}`, cx, (HALL - d) / 2, RW - 0.4, d + HALL - 0.4);
    board(g, [{ text: `${r.grade} · ${r.teacher}`, size: 0.34, color: '#c2456b' }, { text: r.lesson[0], size: 0.36 }, { text: r.lesson[1], size: 0.3 }], cx, FL + 3.0, -18.15, 6.0, 2.2, '#ffffff', '#2a3a5a', { frame: '#b9c2cc' });
    cube(g, cx, FL + 1.75, -18.1, 6.0, 0.08, 0.25, mat('#b9c2cc', 0.5));
    cube(g, cx, FL + 0.01, -10, 6.4, 0.02, 5.6, mat(tintHex(r.color), 0.95), false);
    // Teacher's desk with an apple and books.
    s.box(cx + 2.6, FL + 0.55, -15.8, 2.2, 1.1, 1.0, wood, { solid: true });
    ball(g, cx + 2.2, FL + 1.25, -15.8, 0.14, 0.14, 0.14, mat('#d8343a', 0.35));
    for (let k = 0; k < 3; k++) cube(g, cx + 3.1, FL + 1.18 + k * 0.1, -15.8, 0.6, 0.08, 0.45, mat(['#2f5fb3', '#ffd166', '#2f8f6a'][k], 0.6), false);
    // Six student desks facing the board, with chairs.
    let seat = 0;
    for (const dz of [-8.0, -11.0]) for (const dx of [-2.1, 0, 2.1]) {
      s.box(cx + dx, FL + 0.48, dz, 1.3, 0.96, 0.85, mat('#e6d3b5', 0.6), { solid: true });
      cube(g, cx + dx, FL + 0.98, dz, 1.4, 0.06, 0.95, mat(r.color, 0.5));
      stool(g, cx + dx, dz + 0.95, FL, r.color, true, Math.PI);
      if ((dz === -8 && dx !== 0) || (dz === -11 && dx === 0 && i % 2)) workers.push({ ...s.toWorld(cx + dx, dz + 0.95), y: FL, yaw: s.rot + Math.PI, pose: 'study', where: 'school', seat: seat++ });
    }
    // Something special for each grade.
    if (i === 0) for (let k = 0; k < 7; k++) board(g, [{ text: 'ABCDEFG'[k], size: 0.8, color: ['#e8455a', '#ffd166', '#5cb35a', '#5b9bd5', '#9b6bd1', '#f26a2e', '#e0577f'][k] }], cx - 3.0 + k, FL + 4.9, -18.15, 0.8, 0.8, '#ffffff', '#fff');
    if (i === 1) { cube(g, cx, FL + 4.6, -18.15, 6.0, 0.06, 0.05, mat('#2a3a5a'), false); for (let k = 0; k <= 10; k++) board(g, [{ text: String(k), size: 0.7 }], cx - 3 + k * 0.6, FL + 4.85, -18.12, 0.5, 0.45, '#fffaf0', '#2a3a5a'); }
    if (i === 2) { for (let k = 0; k < 3; k++) { mesh(cylGeo, mat('#c46a4a', 0.7), g, cx - 3.4, FL + 0.3, -16.5 + k * 1.1, 0.5, 0.6, 0.5); ball(g, cx - 3.4, FL + 0.9, -16.5 + k * 1.1, 0.4, 0.45, 0.4, mat('#5cb35a', 0.7)); } }
    if (i === 3) { mesh(cylGeo, wood, g, cx - 3.3, FL + 0.6, -16.5, 0.6, 1.2, 0.6); mesh(sphereGeo, mat('#5b9bd5', 0.4), g, cx - 3.3, FL + 1.65, -16.5, 0.45, 0.45, 0.45); mesh(new THREE.TorusGeometry(0.52, 0.03, 6, 24), mat('#c9a04a', 0.4, { metalness: 0.5 }), g, cx - 3.3, FL + 1.65, -16.5).rotation.y = Math.PI / 2; }
    if (i === 4) {
      const mob = new THREE.Group(); mob.position.set(cx, FL + 5.0, -11); g.add(mob);
      ball(mob, 0, 0, 0, 0.35, 0.35, 0.35, new THREE.MeshBasicMaterial({ color: '#ffd166' }));
      ['#b9a58f', '#e8b86a', '#5b9bd5', '#d8643a', '#e0b07a', '#e8d4a0', '#9fd6e8', '#5b7fd5'].forEach((c, k) => { const a = k * 0.8, rr = 0.7 + k * 0.32; mesh(cylGeo, mat('#888'), mob, Math.cos(a) * rr, 0.3, Math.sin(a) * rr, 0.02, 0.6, 0.02, false); ball(mob, Math.cos(a) * rr, -0.05, Math.sin(a) * rr, 0.1 + (k % 4) * 0.04, 0.1 + (k % 4) * 0.04, 0.1 + (k % 4) * 0.04, mat(c, 0.5)); });
      teachers.mobile = mob;
      mesh(cylGeo, mat('#2a2a2a'), g, cx - 3.3, FL + 1.25, -16.5, 0.3, 0.5, 0.3); cube(g, cx - 3.3, FL + 1.0, -16.5, 0.9, 0.06, 0.7, mat('#e6d3b5', 0.6));
    }
    const tspot = { ...s.toWorld(cx - 1.2, -16.4), y: FL, yaw: s.rot, pose: 'teach', where: 'school', teacher: r.teacher, body: r.body, hi: r.hi, color: r.color };
    workers.push(tspot); teachers.push({ ...tspot, talkAt: s.toWorld(cx - 1.2, -14.4) });
  });
  return {
    site: s, workers, teachers, door: s.toWorld(DOOR, 1.8),
    update(dt) { if (teachers.mobile) teachers.mobile.rotation.y += dt * 0.25; },
  };
}
const tintHex = hex => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.55).getHexString();
// A little playground across the plaza: swings, a slide and monkey bars.
function playground() {
  const g = new THREE.Group(); g.position.set(32.5, 0, 126); world.add(g);
  mesh(cylGeo, mat('#c9a77c', 0.95), g, 0, 0.03, 0, 11, 0.06, 18, false);
  const red = mat('#d8343a', 0.45), blue = mat('#2f5fb3', 0.45), yellow = mat('#ffd166', 0.45), steel = mat('#d7dee5', 0.3, { metalness: 0.6 });
  // Swing set with two swings.
  for (const sx of [-1, 1]) for (const k of [-1, 1]) { const leg = mesh(cylGeo, red, g, sx * 2.4 + k * 0.5, 1.6, -4, 0.14, 3.3, 0.14); leg.rotation.z = -k * 0.3; }
  mesh(cylGeo, red, g, 0, 3.1, -4, 0.16, 5.2, 0.16).rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) { for (const ox of [-0.25, 0.25]) mesh(cylGeo, steel, g, sx * 1.1 + ox, 2.0, -4, 0.03, 2.2, 0.03); cube(g, sx * 1.1, 0.9, -4, 0.7, 0.08, 0.35, blue); }
  block(32.5, 122, 5.6, 1.2);
  // Slide with a ladder.
  cube(g, -1.5, 1.4, 3, 1.4, 0.12, 1.4, yellow);
  for (const sx of [-1, 1]) mesh(cylGeo, blue, g, -1.5 + sx * 0.6, 0.7, 2.4, 0.1, 1.4, 0.1);
  for (let k = 0; k < 4; k++) cube(g, -1.5, 0.3 + k * 0.33, 2.25, 1.0, 0.06, 0.08, steel, false);
  const slide = cube(g, -1.5, 0.75, 4.6, 1.1, 0.08, 2.9, red); slide.rotation.x = 0.45;
  block(31, 129.3, 1.6, 4.5);
  // Monkey bars.
  for (const sx of [-1, 1]) for (const ex of [-1.6, 1.6]) mesh(cylGeo, blue, g, 2.6 + sx * 0.6, 1.3, 2.8 + ex, 0.1, 2.6, 0.1);
  for (const sx of [-1, 1]) mesh(cylGeo, blue, g, 2.6 + sx * 0.6, 2.6, 2.8, 0.1, 3.3, 0.1).rotation.x = Math.PI / 2;
  for (let k = 0; k < 6; k++) mesh(cylGeo, yellow, g, 2.6, 2.6, 1.4 + k * 0.55, 0.06, 1.2, 0.06).rotation.z = Math.PI / 2;
  block(35.1, 128.8, 1.4, 3.4);
  board(g, [{ text: 'COAL CREEK PLAYGROUND', size: 0.5, color: '#2f5fb3' }], 0, 2.2, 8.6, 4.2, 0.6, '#fffaf0', '#2f5fb3').rotation.y = Math.PI;
  mesh(cylGeo, steel, g, -1.8, 1.1, 8.6, 0.08, 2.2, 0.08); mesh(cylGeo, steel, g, 1.8, 1.1, 8.6, 0.08, 2.2, 0.08);
}

// ---------------------------------------------------------------------------
export function buildSouthside() {
  street();
  const robots = robotWorks(), lib = library(), birdie = birdieBar();
  // Lawns either side of the buildings: a few trees and flower beds.
  for (const [x, z] of [[-30, 76], [30, 76], [36, 112], [34, 145], [22, 152]]) tree(x, z, 1.1);
  flowerBed(27, 114, 6, 3, PALETTES.cool);
  const sch = school(); playground();
  return {
    robots, library: lib, birdie, school: sch,
    update(dt, t, near) { if (!near) return; robots.update(dt, t); lib.update(dt, t); birdie.update(dt, t); sch.update(dt, t); },
  };
}
