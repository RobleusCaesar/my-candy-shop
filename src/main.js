import * as THREE from 'three';
import './style.css';
import './menu.css';
import {
  SCALE, SW, mat, M, boxGeo, sphereGeo, cylGeo, capsuleGeo, domeGeo, coneGeo, mesh, cube, ball, label, tileMaterial, paver, rand,
  world, colliders, raised, rooms, doors, wallMeshes, block, slab, Site, quad, gableRoof, shelfUnit, counter, table, reservedSpot,
  awning, lantern, flower, flowerBed, flowerCircle, buildFlowers, PALETTES,
  fence, tree, bush, bench, trashcan, lamp, planter, grassMaterial,
} from './kit.js';
import { decorateTown } from './decor.js';
import { makeCharacter, setLook, animateWalk, turnToward, chocolateBar, randomLook, DEFAULT_LOOK } from './character.js';
import { createMenus } from './menu.js';
import { setupMusic } from './music.js';
import { createTV, STATIONS } from './tv.js';
import * as DN from './daynight.js';
import { buildTown, POIS } from './townsfolk.js';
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
scene.add(world);
scene.background = new THREE.Color('#d6eef4'); // the sky dome (decor.js) covers this
scene.fog = new THREE.Fog('#d6eef4', 90, 235);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 440);
const hemi = new THREE.HemisphereLight('#eafaff', '#7c8b5a', 2.0); scene.add(hemi);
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
// Ground, roads and sidewalks
// ---------------------------------------------------------------------------
cube(world, 0, -0.3, -20, 260, 0.6, 260, grassMaterial(260, 260), false);
// Sugarbell Lane (north–south) and Maple Street (east–west).
cube(world, 0, -0.02, 20, 17, 0.1, 104, M.road, false);       // x ∈ [-8.5, 8.5], z ∈ [-32, 72]
cube(world, 0, -0.019, 12, 150, 0.1, 15, M.road, false);       // z ∈ [4.5, 19.5]
for (let z = -28; z < 72; z += 6) if (z < 0 || z > 24) cube(world, 0, 0.035, z, 0.2, 0.012, 2.6, M.line, false);
for (let x = 16; x < 76; x += 6) for (const sx of [-1, 1]) cube(world, sx * x, 0.035, 12, 2.6, 0.012, 0.2, M.line, false);
// Crosswalks on all four sides of the intersection.
for (const z of [2.25, 21.75]) for (let x = -7.2; x <= 7.3; x += 1.6) cube(world, x, 0.036, z, 0.75, 0.012, 3.3, M.line, false);
for (const x of [-10.75, 10.75]) for (let z = 5.6; z <= 18.5; z += 1.6) cube(world, x, 0.036, z, 3.3, 0.012, 0.75, M.line, false);
// Sidewalks: continuous along both sides of both streets, raised on a curb.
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
  const a = i / 18 * Math.PI * 2, r = 160 + (i * 37 % 19);
  const h = 9 + (i * 7 % 8);
  const hill = ball(world, Math.cos(a) * r, h * 0.3, -20 + Math.sin(a) * r, 38, h, 26, i % 2 ? M.leaf : M.lawn);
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
fence(14.6, 26, 14.6, 43); fence(14.6, 47, 14.6, 64);
fence(14.6, 25.4, 30, 25.4); fence(34, 25.4, 50, 25.4);

// ---------------------------------------------------------------------------
// Street furniture and greenery
// ---------------------------------------------------------------------------
const EAST = -Math.PI / 2, WEST = Math.PI / 2; // benches on the east side face west toward the lane, and vice versa

// Sidewalk furniture (x ≈ ±12 is the building-side edge of each sidewalk).
for (const z of [-24, -6, 28, 46, 64]) { lamp(-9.2, z); lamp(9.2, z + 3); }
for (const z of [-29, 44.5]) tree(-11.6, z, 1, true);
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
// Town dressing: neighbours, houses, landscaping, festival edge and sky (decor.js).
const decor = decorateTown({ scene, candy, spice, C, S, prices: { chocolate: Econ.ITEMS.chocolate.buyPrice, sugar: Econ.ITEMS.sugar.buyPrice } });

buildFlowers();

// ---------------------------------------------------------------------------
// Spots the next sprint will use (world coordinates).
// ---------------------------------------------------------------------------
const spot = (site, x, z) => site.toWorld(x, z);
export const SPOTS = {
  heroStart: { x: 0, z: 30 },
  customerHomes: decor.homes.map(h => h.door), // customers walk out of these front doors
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
// The hero uses the shared character model (character.js); the look comes from the creator.

const hero = makeCharacter(Econ.load().profile?.look ?? DEFAULT_LOOK);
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
      if (!DN.isOpen(state.clock)) return { ok: false, text: 'Sugar & Spice is closed for the night — it opens at 6 AM' };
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
    if (n && !DN.isOpen(state.clock)) return { ok: false, text: `${n} on display  ·  the shop is closed — customers come back in the morning` };
    if (n && state.display.some(d => d.customer)) return { ok: false, text: `${n} on display  ·  a customer is on the way!` };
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
// Customers are townsfolk: they walk out of a house on Maple Street, along the sidewalks
// (crossing at the crosswalk if they live on the south side), up the lane and into the shop.
function routeFromHome(home) {
  const s = home.side, sidewalkZ = home.south ? 21.8 : 2.2;
  const pts = [home.door, home.gate, { x: home.gate.x, z: sidewalkZ }, { x: s * 10.7, z: sidewalkZ }];
  if (home.south) pts.push({ x: s * 10.7, z: 2.2 });
  pts.push({ x: s * 10.6, z: -30.5 }, { x: s * 1.5, z: -40 }, { x: 0, z: -44.5 }, { x: -1, z: -48.6 });
  return pts;
}
const route = {
  checkout: [{ x: -4.5, z: -48.4 }, { x: 2, z: -50.8 }, candy.toWorld(12.5, -5.5)],
  home: home => [{ x: 3, z: -49 }, { x: 0, z: -46.5 }, ...routeFromHome(home).slice(0, -2).reverse()],
};
// Where customers stand to look at the display (front side, then the end), so several can browse at once.
const BROWSE_SPOTS = [
  { ...candy.toWorld(-5.8, -4.4), face: -Math.PI / 2 },
  { ...candy.toWorld(-7.9, -2.6), face: Math.PI },
  { ...candy.toWorld(-10.2, -2.6), face: Math.PI },
];
const pathLength = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
const travelTime = home => pathLength([...routeFromHome(home), BROWSE_SPOTS[0]]) / CUSTOMER_SPEED + 1.5; // arrive right as the sale is due
// Customers get a random look from the same options the player chooses from.
const customers = [];
let lastSpawn = -99, gameTime = 0;
function spawnCustomer(entry) {
  const ch = makeCharacter(randomLook());
  const inPath = routeFromHome(entry.home);
  ch.root.position.set(inPath[0].x, 0, inPath[0].z); world.add(ch.root);
  const taken = new Set(customers.filter(o => o.phase === 'arriving' || o.phase === 'browsing').map(o => o.browse));
  const browse = BROWSE_SPOTS.find(b => !taken.has(b)) || BROWSE_SPOTS[0];
  const c = { ...ch, entry, home: entry.home, browse, path: [...inPath.slice(1), browse], phase: 'arriving', wait: 0 };
  entry.customer = c; customers.push(c); lastSpawn = gameTime;
}
function walk(c, dt, speed) {
  const p = c.root.position;
  if (c.path.length) {
    const t = c.path[0], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = speed * dt;
    if (d <= step) { p.x = t.x; p.z = t.z; c.path.shift(); } else { p.x += dx / d * step; p.z += dz / d * step; }
    if (d > 0.01) turnToward(c.model, Math.atan2(dx, dz), dt, 10);
    animateWalk(c, true, dt);
  } else animateWalk(c, false, dt);
  p.y = THREE.MathUtils.damp(p.y, groundAt(p.x, p.z), 20, dt);
  return c.path.length === 0;
}
function stepCustomer(c, dt) {
  if (c.kind === 'stroller') return stepStroller(c, dt);
  if (!walk(c, dt, CUSTOMER_SPEED)) return;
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
      c.phase = 'leaving'; c.path = route.home(c.home);
    }
  } else if (c.phase === 'leaving') { world.remove(c.root); c.gone = true; }
}
// ---------------------------------------------------------------------------
// Townsfolk: in the morning people come out of their houses and stroll around downtown —
// the square, the park and gazebo, the shops — and sometimes pop into your candy shop.
// A stroller who finds a bar on your display buys it.
// ---------------------------------------------------------------------------
const town = buildTown(decor.homes);
const STROLL_SPEED = 3.4;
let morningCrowd = 0, crowdTimer = 0, ambientTimer = 15;
const pickBrowse = () => {
  const taken = new Set(customers.filter(o => o.phase === 'arriving' || o.phase === 'browsing').map(o => o.browse));
  return BROWSE_SPOTS.find(b => !taken.has(b)) || BROWSE_SPOTS[0];
};
function spawnStroller() {
  const home = decor.homes[Math.floor(Math.random() * decor.homes.length)];
  const ch = makeCharacter(randomLook());
  ch.root.position.set(home.door.x, groundAt(home.door.x, home.door.z), home.door.z); world.add(ch.root);
  const c = { ...ch, kind: 'stroller', home, at: home.node, plan: town.planOuting(), path: [], phase: 'walk', wait: 0 };
  nextLeg(c); customers.push(c);
}
function nextLeg(c) {
  const stop = DN.isOpen(state.clock) ? c.plan.shift() : undefined;
  c.goal = stop === undefined ? c.home.node : stop === 'SHOP' ? 'SHOP_IN' : stop;
  c.path = town.route(c.at, c.goal); c.phase = 'walk';
  if (!c.path.length && c.goal !== c.at) c.goal = c.home.node;
}
function stepStroller(c, dt) {
  if (c.phase === 'idle') {
    animateWalk(c, false, dt); turnToward(c.model, c.face, dt, 6);
    if ((c.wait -= dt) <= 0) nextLeg(c);
    return;
  }
  if (!walk(c, dt, STROLL_SPEED)) return;
  c.at = c.goal;
  if (c.goal === c.home.node) { world.remove(c.root); c.gone = true; return; }
  if (c.goal === 'SHOP_IN') {
    const entry = DN.isOpen(state.clock) && state.display.find(d => !d.customer);
    if (entry) { // they spot a bar on the display and decide to buy it
      Object.assign(c, { kind: 'buyer', entry, browse: pickBrowse(), phase: 'arriving' });
      entry.customer = c; entry.home = c.home; c.path = [c.browse];
      return;
    }
    c.plan.unshift(Math.random() < 0.5 ? 'SI_BARRELS' : 'SI_LOLLI');
    return nextLeg(c);
  }
  const poi = POIS[c.goal];
  c.phase = 'idle'; c.face = poi?.face ?? c.model.rotation.y;
  c.wait = poi ? poi.wait[0] + Math.random() * (poi.wait[1] - poi.wait[0]) : 2;
}
function updateCustomers(dt) {
  const open = DN.isOpen(state.clock);
  // Send a customer for each bar whose sale is due, a few seconds apart so they don't bunch up.
  for (const d of state.display) d.home ??= decor.homes[Math.floor(Math.random() * decor.homes.length)];
  const due = open && state.display.find(d => !d.customer && d.sellIn <= travelTime(d.home));
  if (due && gameTime - lastSpawn > 6) spawnCustomer(due);
  if (open) {
    if (morningCrowd > 0 && (crowdTimer -= dt) <= 0) { spawnStroller(); morningCrowd--; crowdTimer = 2 + Math.random() * 2.5; }
    if ((ambientTimer -= dt) <= 0) {
      ambientTimer = 18 + Math.random() * 16;
      if (customers.filter(c => c.kind === 'stroller').length < 6) spawnStroller();
    }
  }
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
// Remove everyone from the streets (new game, sleeping). Bars a customer was carrying go back on display.
function clearCustomers() {
  for (const c of customers) {
    world.remove(c.root);
    if (c.kind === 'stroller' || !c.entry) continue;
    if ((c.phase === 'toCheckout' || c.phase === 'paying') && state.selling > 0) { state.selling--; state.display.push({ sellIn: 5 }); }
    else c.entry.customer = null;
  }
  customers.length = 0;
}
function onMorning(fromSleep) {
  morningCrowd = 8; crowdTimer = fromSleep ? 2.5 : 1; ambientTimer = 25;
  changed();
}
// Put the hero in front of their shop, camera behind them looking at it.
function placeHeroAtShop() {
  player.position.set(0, groundAt(0, -33), -33); avatar.rotation.y = Math.PI; camYaw = 0; cameraSnap = true;
  camera.fov = 50; camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
function resetGame(profile = state.profile) { // fresh economy, same character
  clearCustomers();
  Econ.clearSave(); state = Econ.newState(profile); changed();
  placeHeroAtShop();
}

// ---------------------------------------------------------------------------
// Houses: any bed will do. Lie down to rest; at night, sleep until morning.
// ---------------------------------------------------------------------------
const fadeEl = document.querySelector('#transition');
let resting = null, sleeping = null;
function lieDown(b) {
  resting = b;
  player.position.set(b.feet.x, b.top + 0.2, b.feet.z); player.rotation.y = b.yaw;
  avatar.rotation.set(-Math.PI / 2, 0, 0); avatar.position.y = 0;
  for (const l of hero.limbs) l.rotation.x = 0;
}
function standUp() {
  const b = resting; if (!b) return;
  resting = null; player.rotation.y = 0;
  avatar.rotation.set(0, Math.atan2(Math.cos(b.yaw), -Math.sin(b.yaw)), 0);
  player.position.set(b.side.x, groundAt(b.side.x, b.side.z), b.side.z);
}
function startSleep() { sleeping = { t: 0, done: false }; fadeEl.textContent = 'Zzz…'; fadeEl.classList.add('show'); }
function updateSleep(dt) {
  sleeping.t += dt;
  if (!sleeping.done && sleeping.t > 1.5) {
    clearCustomers(); DN.sleepUntilMorning(state); onMorning(true); sleeping.done = true;
  }
  if (sleeping.t > 2.8) fadeEl.classList.remove('show');
  if (sleeping.t > 3.8) {
    sleeping = null; standUp();
    toast(`Good morning${state.profile ? `, ${state.profile.name}` : ''}! Day ${state.day} — the town is waking up.`, 'good');
  }
}
for (const h of decor.homes) {
  const b = h.bed;
  interactables.push({
    ...b.side, r: 2.8,
    prompt() {
      if (resting === b) return { ok: true, text: DN.isNight(state.clock) ? 'Sleep until morning' : 'Get up' };
      return { ok: true, text: DN.isNight(state.clock) ? 'Sleep until morning' : 'Lie down and rest' };
    },
    use() {
      if (sleeping) return;
      if (resting !== b) lieDown(b);
      else if (!DN.isNight(state.clock)) return standUp();
      if (DN.isNight(state.clock)) startSleep();
    },
  });
}

// ---------------------------------------------------------------------------
// Watching TV: sit on any couch; five stations play live on that house's screen.
// ---------------------------------------------------------------------------
const tvSet = createTV();
const tvOsd = document.querySelector('#tv-osd');
let watching = null, tvStation = 0, fovBeforeTV = 50;
const nowSec = () => performance.now() / 1000;
function tvInfo() {
  const shopName = state.profile?.name ? `${state.profile.name}'s Candy Shop` : 'My Candy Shop';
  return {
    shopName, coins: state.coins, sold: state.sold, day: state.day,
    prices: { chocolate: Econ.ITEMS.chocolate.buyPrice, sugar: Econ.ITEMS.sugar.buyPrice, bar: Econ.ITEMS.chocolateBar.sellPrice },
    headlines: [
      `Candy Festival continues — Day ${state.day}`,
      `${shopName} has sold ${state.sold} chocolate bar${state.sold === 1 ? '' : 's'}`,
      'Concert tonight at the Sugarbell Park gazebo',
      'Weather: sunny, with a chance of sprinkles',
      'Lost cat "Fudge" spotted near the bakery',
    ],
  };
}
function showOsd() {
  tvOsd.hidden = false;
  tvOsd.innerHTML = `<b>${tvStation + 1}</b><span class="tv-name">${STATIONS[tvStation].name}</span><span class="tv-help">← → or 1–5 change station · E or W/S to get up</span>`;
  tvOsd.classList.remove('flash'); void tvOsd.offsetWidth; tvOsd.classList.add('flash');
}
function sitAndWatch(tv) {
  watching = { tv };
  player.position.set(tv.seat.x, tv.seatY - 0.83, tv.seat.z);
  avatar.rotation.set(0, tv.faceYaw, 0); avatar.position.y = 0;
  hero.limbs.forEach((l, i) => { l.rotation.x = i < 2 ? -1.45 : -0.35; }); // legs forward, hands in lap
  tv.screen.material = tvSet.material; tvSet.switched(nowSec());
  fovBeforeTV = camera.fov; cameraSnap = false;
  showOsd();
}
function stopWatching() {
  const { tv } = watching; watching = null;
  tv.screen.material = tv.idleMaterial;
  for (const l of hero.limbs) l.rotation.x = 0;
  player.position.set(tv.stand.x, groundAt(tv.stand.x, tv.stand.z), tv.stand.z);
  camera.fov = fovBeforeTV; camera.updateProjectionMatrix(); cameraSnap = true;
  tvOsd.hidden = true;
}
function changeStation(n) {
  tvStation = (n + STATIONS.length) % STATIONS.length;
  tvSet.switched(nowSec()); showOsd(); SOUNDS.place();
}
for (const h of decor.homes) {
  const tv = h.tv;
  interactables.push({
    ...tv.stand, r: 2.0,
    prompt() { return watching?.tv === tv ? { ok: true, text: 'Get up' } : { ok: true, text: 'Sit on the couch and watch TV' }; },
    use() { if (watching) return stopWatching(); if (!resting && !sleeping) sitAndWatch(tv); },
  });
}

// ---------------------------------------------------------------------------
// Title screen, character creator and pause menu (menu.js).
// ---------------------------------------------------------------------------
const menus = createMenus({
  root, hero, world, camera,
  setLook: look => setLook(hero, look),
  getSave: () => (state.profile ? state : null),
  onStart(profile, isNew) {
    if (isNew) { resetGame(profile); onMorning(false); }
    else { state.profile = profile; changed(); placeHeroAtShop(); }
    setLook(hero, profile.look);
    toast(isNew ? `Welcome to Sugarbell, ${profile.name}! Start by buying chocolate and sugar at Sugar & Spice.` : `Looking sweet, ${profile.name}!`, 'good');
  },
  onResume(fromPause) {
    setLook(hero, state.profile?.look ?? DEFAULT_LOOK);
    if (fromPause) { cameraSnap = true; camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    else { placeHeroAtShop(); if (DN.isOpen(state.clock)) { morningCrowd = 4; crowdTimer = 1; } }
  },
});
document.querySelector('#reset').addEventListener('click', e => { e.currentTarget.blur(); menus.pause(); });
const music = setupMusic(document.querySelector('#music-toggle'));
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
// Movement keys are tracked by physical key (e.code), not by the character typed (e.key).
// Holding Option/Alt on a Mac (W types "∑") or some keyboard layouts change e.key between
// press and release, so the release never matched and the hero kept walking on its own.
// Releases can also go missing entirely (⌘ held on a Mac, a right-click menu, the window or
// tab losing focus), so those clear every key, and a held key whose auto-repeat stops
// arriving is treated as released.
const MOVE_KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const KEY_FALLBACK = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', g: 'KeyG', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
const held = new Map(); // code → { last: time of the latest keydown, repeats: auto-repeat seen }
const codeOf = e => e.code || KEY_FALLBACK[(e.key || '').toLowerCase()] || '';
const releaseAll = () => held.clear();
const heldDir = name => { for (const c of held.keys()) if (MOVE_KEYS[c] === name) return true; return false; };
function pruneStaleKeys() {
  const now = performance.now();
  for (const [c, h] of held) if (h.repeats && now - h.last > 1000) held.delete(c);
}
let camYaw = 0, camPitch = 0, dragging = false, lastX = 0, lastY = 0, cameraSnap = true, currentRoom = null;
const cam = { dist: 10, height: 4.6 };
const BOUNDS = { minX: -57, maxX: 57, minZ: -104, maxZ: 69 }; // festival barricades, creek and orchard fences mark these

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
  if (watching) {
    const { camPos, screenPos } = watching.tv;
    desired.set(camPos.x, camPos.y, camPos.z);
    camera.position.lerp(desired, 1 - Math.exp(-5 * dt));
    camera.fov = THREE.MathUtils.damp(camera.fov, 31, 4, dt); camera.updateProjectionMatrix();
    camera.lookAt(screenPos.x, screenPos.y, screenPos.z);
    return;
  }
  const inside = !!currentRoom;
  cam.dist = THREE.MathUtils.damp(cam.dist, inside ? 10 : 11, 4, dt);
  cam.height = THREE.MathUtils.damp(cam.height, inside ? 9 : 5.2, 4, dt);
  cam.ahead = THREE.MathUtils.damp(cam.ahead ?? 0, inside ? 4 : 1.5, 4, dt);
  target.set(player.position.x, player.position.y + 1.5, player.position.z);
  // camPitch tilts the camera around the hero: drag down to look from above, up to look up at the sky.
  const reach = Math.hypot(cam.dist, cam.height);
  const elev = THREE.MathUtils.clamp(Math.atan2(cam.height, cam.dist) + camPitch, 0.04, 1.4);
  desired.set(target.x + Math.sin(camYaw) * reach * Math.cos(elev), target.y + reach * Math.sin(elev), target.z + Math.cos(camYaw) * reach * Math.cos(elev));
  if (inside) { // pull the camera in front of any wall between it and the hero
    dir.subVectors(desired, target); const len = dir.length(); dir.normalize();
    raycaster.set(target, dir); raycaster.far = len;
    const hit = raycaster.intersectObjects(wallMeshes, false).find(h => isShown(h.object));
    if (hit) desired.copy(target).addScaledVector(dir, Math.max(1.5, hit.distance - 0.4));
  }
  if (cameraSnap) { camera.position.copy(desired); cameraSnap = false; }
  else camera.position.lerp(desired, 1 - Math.exp(-6 * dt));
  // Look a little past the hero so more of the room (or street) ahead is in view.
  const lookUp = Math.max(0, -(Math.atan2(cam.height, cam.dist) + camPitch - 0.04)) * 14;
  camera.lookAt(target.x - Math.sin(camYaw) * cam.ahead, target.y - 0.4 + lookUp, target.z - Math.cos(camYaw) * cam.ahead);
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
  if (menus.active) return;
  const code = codeOf(e);
  if (MOVE_KEYS[code] || code === 'Space') e.preventDefault();
  if (MOVE_KEYS[code]) held.set(code, { last: performance.now(), repeats: e.repeat || !!held.get(code)?.repeats });
  if (e.repeat) return;
  if (code === 'KeyG') debug.visible = !debug.visible;
  if (watching) {
    if (code === 'ArrowLeft' || code === 'KeyA') changeStation(tvStation - 1);
    if (code === 'ArrowRight' || code === 'KeyD') changeStation(tvStation + 1);
    const digit = /^(Digit|Numpad)([1-5])$/.exec(code);
    if (digit) changeStation(+digit[2] - 1);
  }
  if (code === 'KeyE') interact();
});
addEventListener('keyup', e => {
  held.delete(codeOf(e));
  if (['Meta', 'OS', 'Control', 'Alt'].includes(e.key)) releaseAll(); // keyups go missing while these are held
});
addEventListener('blur', releaseAll);
addEventListener('contextmenu', releaseAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
renderer.domElement.addEventListener('pointerdown', e => { if (menus.active) return; dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  camYaw -= (e.clientX - lastX) * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - lastY) * 0.004, -1.0, 0.75);
  lastX = e.clientX; lastY = e.clientY;
});
renderer.domElement.addEventListener('wheel', e => { if (menus.active) return; camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.018, 38, 68); camera.updateProjectionMatrix(); }, { passive: true });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

function moveHero(dt) {
  if (watching) {
    if (heldDir('up') || heldDir('down')) stopWatching();
    return;
  }
  if (resting) {
    if (!sleeping && ['up', 'down', 'left', 'right'].some(heldDir)) standUp();
    return;
  }
  let x = 0, z = 0;
  pruneStaleKeys();
  if (heldDir('up')) z -= 1;
  if (heldDir('down')) z += 1;
  if (heldDir('left')) x -= 1;
  if (heldDir('right')) x += 1;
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
// Blend sun, sky, fog, lamps and windows between day and night.
const LIGHT = {
  sunDay: new THREE.Color('#fff4d6'), sunNight: new THREE.Color('#8fa6ff'),
  skyDay: new THREE.Color('#eafaff'), skyNight: new THREE.Color('#3a4a8a'),
  groundDay: new THREE.Color('#7c8b5a'), groundNight: new THREE.Color('#1c2236'),
};
function applyDaylight() {
  const n = DN.darkness(state.clock), open = DN.isOpen(state.clock);
  sun.intensity = 3.2 - 2.55 * n; sun.color.copy(LIGHT.sunDay).lerp(LIGHT.sunNight, n);
  hemi.intensity = 2.0 - 1.1 * n; hemi.color.copy(LIGHT.skyDay).lerp(LIGHT.skyNight, n); hemi.groundColor.copy(LIGHT.groundDay).lerp(LIGHT.groundNight, n);
  fill.intensity = 0.7 - 0.55 * n;
  renderer.toneMappingExposure = 1.1 - 0.1 * n;
  const horizon = decor.setNight(n, open);
  scene.fog.color.copy(horizon); scene.background.copy(horizon);
}
const clockEl = document.querySelector('#clock'); let clockText = '';
function updateClockChip() {
  const open = DN.isOpen(state.clock);
  const text = `${open ? '☀' : '☾'}  Day ${state.day} · ${DN.clockLabel(state.clock)}${open ? '' : ' · Shop closed'}`;
  if (text !== clockText) { clockText = text; clockEl.textContent = text; clockEl.classList.toggle('night', !open); }
}
let timeScale = 1, saveClock = 0;
const clock = new THREE.Clock();
const shopFocus = new THREE.Vector3(0, 0, -36);
function frame(dt) {
  if (menus.active) { // the world holds still behind the menus
    releaseAll(); dragging = false;
    setRoom(null); updateDoors(dt); animateMachine(0); applyDaylight();
    sun.position.copy(shopFocus).add(sunOffset); sun.target.position.copy(shopFocus);
    if (!menus.update(dt)) updateCamera(dt);
    decor.update(dt, camera);
    return;
  }
  menus.update(dt);
  const gdt = dt * timeScale;
  gameTime += gdt;
  moveHero(dt);
  setRoom(roomAt(player.position.x, player.position.z));
  if (watching) tvSet.draw(tvStation, nowSec(), tvInfo());
  if (sleeping) updateSleep(dt);
  else for (const ev of DN.advance(state, gdt)) {
    if (ev === 'sunset') toast('The sun is setting — the shops close at 8 PM.');
    if (ev === 'closing') {
      toast('Closing time! The shop is closed for the night. Go into any house and sleep in a bed until morning.', 'good');
      for (const c of customers) if (c.kind === 'stroller') { c.plan = []; if (c.phase === 'idle') c.wait = 0; }
    }
    if (ev === 'morning') { onMorning(false); toast(`Good morning! Day ${state.day} — the shops are open.`, 'good'); }
    changed();
  }
  applyDaylight(); updateClockChip();
  for (const ev of Econ.tick(state, gdt, { open: DN.isOpen(state.clock) })) {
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
  decor.update(dt, camera);
}
function animate() {
  requestAnimationFrame(animate);
  frame(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
}
locationChip.textContent = 'Sugarbell Lane';
placeHeroAtShop();
updateCamera(1);
menus.openTitle();
animate();

if (import.meta.env.DEV) {
  window.game = {
    SPOTS, SCALE, player, colliders, rooms, renderer, scene, camera,
    teleport(x, z, yaw = camYaw) { player.position.set(x, groundAt(x, z), z); camYaw = yaw; cameraSnap = true; },
    look(yaw) { camYaw = yaw; cameraSnap = true; },
    view(pos, at) { fixedCamera = pos ? { pos, at } : null; cameraSnap = true; },
    get state() { return state; }, customers, interact, resetGame, changed, menus, music,
    speed(n) { timeScale = n; },
    setClock(c) { state.clock = c; changed(); }, get watching() { return watching; }, changeStation, get resting() { return resting; }, homes: decor.homes, town,
    step(seconds, dt = 0.05) { for (let t = 0; t < seconds; t += dt) frame(dt); renderer.render(scene, camera); },
  };
}
