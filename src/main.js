import * as THREE from 'three';
import './style.css';
import './menu.css';
import {
  SCALE, SW, mat, M, boxGeo, sphereGeo, midSphere, cylGeo, capsuleGeo, domeGeo, coneGeo, mesh, cube, ball, label, tileMaterial, paver, rand,
  world, colliders, raised, rooms, doors, wallMeshes, block, slab, Site, quad, gableRoof, shelfUnit, counter, table, reservedSpot,
  awning, lantern, flower, flowerBed, flowerCircle, buildFlowers, PALETTES,
  fence, tree, bush, bench, trashcan, lamp, planter, grassMaterial, seats, exits, EXIT_MAT, doormat, brickMaterial,
} from './kit.js';
import { upgradeGeometry, polishMaterials, stuccoMap, candyShopGlow } from './candyshop.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { decorateTown, board } from './decor.js';
import { setPart } from './shops.js';
import { makeRobot, ROBOT_COLORS } from './southside.js';
import { makeMascotHead, parkRoute } from './funpark.js';
import { makeCharacter, setLook, animateWalk, turnToward, chocolateBar, randomLook, DEFAULT_LOOK, COSTUMES } from './character.js';
import { createMenus } from './menu.js';
import { setupMusic } from './music.js';
import { createTV, STATIONS } from './tv.js';
import { makeDog, stepDog, makeLeash, makeRabbit, stepRabbit } from './critters.js';
import * as DN from './daynight.js';
import { buildTown, POIS } from './townsfolk.js';
import * as Econ from './economy.js';
import { renderHud, toast, notice, floatCoins, SOUNDS, ICONS } from './hud.js';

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
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 });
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
  const len = sx < 0 ? 62 : 44.5, cx = sx < 0 ? -44 : 35.25; // east side ends at City Hall's plaza
  slab(cx, 2.25, len, 4.5, SW, paver(len, 4.5));             // Maple St north side
  slab(cx, 21.75, len, 4.5, SW, paver(len, 4.5));            // Maple St south side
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
  const a = i / 18 * Math.PI * 2, r = 160 + (i * 37 % 19) + (Math.sin(a) > 0.2 ? 75 : 0) + (Math.cos(a) < -0.5 ? 70 : 0) + (Math.cos(a) > 0.5 ? 70 : 0); // pushed back to the south, past the new block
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
  wall: mat('#f7d9c0', 0.85, { map: stuccoMap, bumpMap: stuccoMap, bumpScale: 0.6 }), inner: mat('#fff3e4', 0.85, { map: stuccoMap }), rose: mat('#e7a1b2'), trim: mat('#d97393'), frosting: new THREE.MeshPhysicalMaterial({ color: '#f49ab2', roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  wood: mat('#9a6a4c'), shelf: mat('#b3866a'), top: mat('#f5e6d3', 0.45), gold: mat('#e2b65e', 0.42, { metalness: 0.2 }),
  blueWall: mat('#6bbcc6'), blueTrim: mat('#2f8794'), steel: mat('#dfe8e6', 0.32, { metalness: 0.3 }),
};
candy.floor(0, -13.875, 40.5, 28.25, 0.3, tileMaterial('#f6e2cf', '#eeb6c5', 40.5, 28.25, 2, { grout: '#dfbcb0', roughness: 0.4 }));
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
cube(R, 0, 8.2, -25, 41.2, 0.4, 51.2, tileMaterial('#ea8ca5', '#e3829c', 41.2, 51.2, 1.4, { grout: '#f3b3c4', roughness: 0.6 }));
const dome = mesh(domeGeo, new THREE.MeshPhysicalMaterial({ color: '#f6a9bd', roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.25 }), R, 0, 8.35, -14, 15, 7, 12.5);
dome.castShadow = true;
for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; ball(R, Math.sin(a) * 15, 8.5, -14 + Math.cos(a) * 12.5, 1.1, 0.7, 1.1, M.white); }
for (let i = 0; i < 22; i++) {
  const a = rand() * Math.PI * 2, el = 0.25 + rand() * 0.9;
  ball(R, Math.sin(a) * Math.cos(el) * 15, 8.35 + Math.sin(el) * 7, -14 + Math.cos(a) * Math.cos(el) * 12.5, 1.0, 0.35, 0.9, M.white);
}
mesh(cylGeo, M.white, R, 0, 9.1, -1.6, 4.6, 0.2, 4.6).rotation.x = Math.PI / 2 - 0.25;
mesh(cylGeo, M.glass, R, 0, 9.1, -1.5, 3.9, 0.22, 3.9).rotation.x = Math.PI / 2 - 0.25;
cube(R, 12, 10.2, -42, 2.4, 4.4, 2.4, brickMaterial('#d98f7a', '#f3d9cf', 2.4, 4.4));
cube(R, 12, 12.45, -42, 2.9, 0.3, 2.9, C.trim);
cube(R, 12, 12.75, -42, 2.6, 0.3, 2.6, C.wall);
for (const dx of [-0.55, 0.55]) mesh(cylGeo, mat('#c8705a'), R, 12 + dx, 13.35, -42, 0.6, 0.9, 0.6);
for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ball(R, 12 + Math.cos(a) * 1.35, 12.62, -42 + Math.sin(a) * 1.35, 0.32, 0.26, 0.32, C.frosting); }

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
counter(candy, 18.95, -36.5, 1.6, 9, C.blueTrim, C.steel);   // shorter: the marketing board is beside it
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
doormat(spice, 0, -1.6, 0.3, 3.2, 1.3, 'spice');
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
const decor = decorateTown({ scene, candy, spice, C, S, prices: { chocolate: Econ.ITEMS.chocolate.buyPrice, sugar: Econ.ITEMS.sugar.buyPrice, gelatin: Econ.ITEMS.gelatin.buyPrice, coloring: Econ.ITEMS.colorRed.buyPrice } });

buildFlowers();

// ---------------------------------------------------------------------------
// Spots the next sprint will use (world coordinates).
// ---------------------------------------------------------------------------
const spot = (site, x, z) => site.toWorld(x, z);
export const SPOTS = {
  heroStart: { x: 0, z: 30 },
  customerHomes: decor.homes.map(h => h.door), // customers walk out of these front doors
  candyShopDoor: spot(candy, 0, 2.5),
  candyCheckout: spot(candy, 14.4, -9.3),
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
// Gelatin on the centre island (it faces the door side), food coloring on the right-hand wall.
const GEL = { box: mat('#fbe7c6', 0.8), band: mat('#f3a6bd', 0.7), cap: mat('#ffffff', 0.5) };
shelfVisuals.gelatin = [];
for (const [y, zs] of [[1.5, [-2.2, -0.75, 0.75, 2.2]], [2.4, [-1.2, 1.2]]]) for (const dz of zs) {
  const gbox = new THREE.Group(); gbox.position.set(-1.4, y, -8.6 + dz); spice.g.add(gbox);
  cube(gbox, 0, 0.36, 0, 0.36, 0.72, 0.55, GEL.box); cube(gbox, 0, 0.42, 0, 0.37, 0.22, 0.56, GEL.band, false);
  shelfVisuals.gelatin.push(gbox);
}
label(spice.g, `GELATIN · $${Econ.ITEMS.gelatin.buyPrice}`, -0.9, 4.45, -8.6, 2.6, 0.55, '#31685f', '#fff1d2').rotation.y = Math.PI / 2;
const COLOR_COLUMNS = Econ.GUMMY_COLORS.map((c, i) => ({ ...c, z: -13.2 + i * 1.1 }));
for (const c of COLOR_COLUMNS) {
  const bottle = mat(c.hex, 0.35);
  shelfVisuals[c.id] = [];
  for (const [y, dzs] of [[1.5, [-0.28, 0, 0.28]], [2.4, [-0.15, 0.15]]]) for (const dz of dzs) {
    const b = new THREE.Group(); b.position.set(9.0, y, c.z + dz); spice.g.add(b);
    mesh(cylGeo, bottle, b, 0, 0.26, 0, 0.24, 0.52, 0.24); mesh(cylGeo, GEL.cap, b, 0, 0.6, 0, 0.1, 0.18, 0.1);
    shelfVisuals[c.id].push(b);
  }
}
label(spice.g, `FOOD COLORING · $${Econ.ITEMS.colorRed.buyPrice} EACH`, 8.52, 4.0, -11, 3.6, 0.36, '#fff2d8', '#31685f').rotation.y = -Math.PI / 2;
// Bags of gumballs on a little round table by the bulk bins (to refill your gumball machines).
{
  const t = spice.toWorld(0, 0); void t;
  mesh(cylGeo, mat('#d8b07a', 0.7), spice.g, -5.4, 1.35, -4.6, 1.6, 0.1, 1.6); mesh(cylGeo, mat('#8a5a3c'), spice.g, -5.4, 0.8, -4.6, 0.16, 1.0, 0.16); mesh(cylGeo, mat('#8a5a3c'), spice.g, -5.4, 0.33, -4.6, 0.8, 0.06, 0.8);
  spice.solid(-5.4, -4.6, 1.6, 1.6);
  shelfVisuals.gumballs = [];
  const film = new THREE.MeshStandardMaterial({ color: '#eef8ff', roughness: 0.1, transparent: true, opacity: 0.4, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, bag = new THREE.Group(); bag.position.set(-5.4 + Math.cos(a) * 0.48, 1.4, -4.6 + Math.sin(a) * 0.48); spice.g.add(bag);
    mesh(boxGeo, film, bag, 0, 0.28, 0, 0.36, 0.56, 0.22, false);
    for (let k = 0; k < 6; k++) ball(bag, -0.09 + (k % 2) * 0.18, 0.1 + Math.floor(k / 2) * 0.15, 0, 0.08, 0.08, 0.08, mat(['#f37c9c', '#ffd166', '#7bd389', '#8fb8ff', '#c98bdb', '#ff9f80'][(k + i) % 6], 0.35));
    cube(bag, 0, 0.6, 0, 0.2, 0.06, 0.12, mat('#e0457d'));
    shelfVisuals.gumballs.push(bag);
  }
  label(spice.g, `GUMBALLS · $${Econ.ITEMS.gumballs.buyPrice} A BAG`, -5.4, 2.55, -3.75, 2.4, 0.4, '#31685f', '#fff1d2');
}
for (const [item, shelfX, shelfZ, r] of [['chocolate', -5, -13.1, 2.7], ['sugar', 5, -13.1, 2.7], ['gelatin', 0.4, -8.6, 2.0], ['gumballs', -5.4, -4.6, 2.6],
  ...COLOR_COLUMNS.map(c => [c.id, 7.95, c.z, 1.1])]) {
  const p = spice.toWorld(shelfX, shelfZ);
  interactables.push({
    ...p, r,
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

// ---------------------------------------------------------------------------
// Gummy Bear Machine (bay 3): bought for $20. A rainbow machine with a glass dome of tumbling
// bears, five colour nozzles, a conveyor of marching bears and a spinning swirl on top.
// ---------------------------------------------------------------------------
const GUMMY_HEX = Object.fromEntries(Econ.GUMMY_COLORS.map(c => [c.id, c.hex]));
const bearMats = Object.fromEntries(Econ.GUMMY_COLORS.map(c => [c.id, mat(c.hex, 0.25, { transparent: true, opacity: 0.88 })]));
function bear(parent, x, y, z, colorId, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const m = bearMats[colorId] ?? bearMats.colorRed;
  ball(g, 0, 0, 0, 0.16, 0.2, 0.13, m); ball(g, 0, 0.22, 0, 0.12, 0.11, 0.1, m);
  for (const sx of [-1, 1]) { ball(g, sx * 0.08, 0.31, 0, 0.045, 0.045, 0.04, m); ball(g, sx * 0.14, 0.04, 0.02, 0.05, 0.08, 0.05, m); ball(g, sx * 0.08, -0.18, 0.02, 0.06, 0.06, 0.05, m); }
  g.traverse(o => { o.castShadow = false; });
  return g;
}
// A clear bag of gummy bears in the given colours, tied with a pink bow.
const bagFilm = new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false });
function gummyBagModel(colors, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  mesh(boxGeo, bagFilm, g, 0, 0.36, 0, 0.6, 0.72, 0.3, false);
  for (let i = 0; i < 9; i++) bear(g, -0.17 + (i % 3) * 0.17, 0.12 + Math.floor(i / 3) * 0.2, (i % 2) * 0.06 - 0.03, colors[i % colors.length], 0.55);
  cube(g, 0, 0.76, 0, 0.32, 0.08, 0.2, M.pink, false); ball(g, 0, 0.82, 0, 0.12, 0.07, 0.06, M.pink);
  return g;
}
const GM = {
  steel: C.steel, white: mat('#fffaf4', 0.5), dark: mat('#3e4547', 0.5), pink: mat('#ff8fb6', 0.45),
  dome: new THREE.MeshStandardMaterial({ color: '#e8f8ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
};
const gummyMachine = new THREE.Group(); gummyMachine.position.set(7.5, 0.3, -46.6); candy.g.add(gummyMachine);
cube(gummyMachine, 0, 0.15, 0, 4.4, 0.3, 3.2, GM.steel);
Econ.GUMMY_COLORS.forEach((c, i) => cube(gummyMachine, 0, 0.45 + i * 0.42, -0.25, 3.8, 0.42, 2.5, mat(c.hex, 0.5)));   // rainbow body
cube(gummyMachine, 0, 1.45, 1.0, 3.2, 1.7, 0.06, GM.white);
label(gummyMachine, 'GUMMY BEAR MACHINE', 0, 2.08, 1.05, 3.0, 0.42, null, '#c2456b', 900);
cube(gummyMachine, 0, 2.62, -0.25, 4.0, 0.12, 2.7, GM.steel);
// Glass dome full of tumbling bears.
mesh(domeGeo, GM.dome, gummyMachine, 0, 2.7, -0.3, 1.45, 1.6, 1.25, false);
mesh(new THREE.TorusGeometry(1.45, 0.07, 8, 40), GM.pink, gummyMachine, 0, 2.7, -0.3).rotation.x = Math.PI / 2;
const tumble = new THREE.Group(); tumble.position.set(0, 3.25, -0.3); gummyMachine.add(tumble);
Econ.GUMMY_COLORS.forEach((c, i) => { for (let k = 0; k < 3; k++) { const a = (i * 3 + k) / 15 * Math.PI * 2; bear(tumble, Math.cos(a) * (0.45 + (k % 2) * 0.4), (k - 1) * 0.3, Math.sin(a) * 0.45, c.id, 0.9).rotation.set(a, a * 2, 0); } });
// Swirl lollipop on top.
const swirl = new THREE.Group(); swirl.position.set(0, 4.85, -0.3); gummyMachine.add(swirl);
mesh(cylGeo, GM.white, gummyMachine, 0, 4.45, -0.3, 0.1, 0.5, 0.1);
for (let i = 0; i < 8; i++) { const seg = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 12, 1, false, i * Math.PI / 4, Math.PI / 4), i % 2 ? GM.white : GM.pink, swirl, 0, 0, 0); seg.rotation.x = Math.PI / 2; }
// Five colour nozzles feeding a mould tray, and a conveyor of marching bears.
Econ.GUMMY_COLORS.forEach((c, i) => { const n = mesh(coneGeo, mat(c.hex, 0.4), gummyMachine, -1.2 + i * 0.6, 1.25, 1.25, 0.14, 0.3, 0.14); n.rotation.x = Math.PI; });
cube(gummyMachine, 0, 0.82, 1.45, 3.6, 0.14, 0.7, GM.dark);
for (const sx of [-1.75, 1.75]) mesh(cylGeo, GM.steel, gummyMachine, sx, 0.82, 1.45, 0.26, 0.7, 0.26).rotation.x = Math.PI / 2;
const conveyor = new THREE.Group(); conveyor.position.set(0, 0.98, 1.45); gummyMachine.add(conveyor);
const marchers = Array.from({ length: 8 }, (_, i) => bear(conveyor, -1.6 + i * 0.45, 0, 0, Econ.GUMMY_COLORS[i % 5].id, 0.8));
// Chase lights round the base, a status light, and the output tray.
const chase = Array.from({ length: 12 }, (_, i) => ball(gummyMachine, -2.1 + (i % 6) * 0.84, 0.32, i < 6 ? 1.62 : -1.62, 0.09, 0.09, 0.09, mat('#ffffff', 0.4, { emissive: Econ.GUMMY_COLORS[i % 5].hex, emissiveIntensity: 0.2 })));
const gummyLight = ball(gummyMachine, 1.7, 2.9, 0.7, 0.2, 0.2, 0.2, mat('#d7c9cc', 0.4, { emissive: '#000000' }));
cube(gummyMachine, 1.6, 0.98, 2.05, 1.1, 0.08, 0.8, GM.steel);
const gummyTray = new THREE.Group(); gummyTray.position.set(1.6, 1.02, 2.05); gummyMachine.add(gummyTray);
const gummyProgress = new THREE.Group(); gummyProgress.position.set(0, 5.7, 0.4); gummyMachine.add(gummyProgress);
const gpBg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshBasicMaterial({ color: '#4a3a40', transparent: true, opacity: 0.75 }));
const gpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.2), new THREE.MeshBasicMaterial({ color: '#ff8fb6' })); gpFill.position.z = 0.01;
gummyProgress.add(gpBg, gpFill);
// Before it's bought: a "for sale" pad with a price sign.
const gummyForSale = machineForSale(7.5, 'GUMMY BEAR MACHINE', Econ.UPGRADES.gummyMachine.price);
candy.solid(7.5, -46.7, 4.5, 3.6);
interactables.push({
  ...candy.toWorld(7.5, -43.6), r: 2.9,
  prompt() {
    const price = Econ.UPGRADES.gummyMachine.price;
    if (!state.owned.gummyMachine) return state.coins >= price ? { ok: true, text: `Buy the Gummy Bear Machine — $${price}` } : { ok: false, text: `Gummy Bear Machine — $${price} (you have $${state.coins})` };
    const g = state.gummy;
    if (g.state === 'running') return { ok: false, text: `Making gummy bears… ${Math.round(Econ.gummyProgress(state) * 100)}%` };
    if (g.state === 'ready') return Econ.spaceLeft(state) > 0 ? { ok: true, text: 'Collect your bag of gummy bears' } : { ok: false, text: 'Your bag is full — make room to collect' };
    const missing = Econ.missingFor(state, 'gummyBag');
    if (missing.length) return { ok: false, text: `Gummy Bear Machine — needs ${missing.join(' and ')}, plus food coloring` };
    if (!Econ.colorsCarried(state).length) return { ok: false, text: 'Gummy Bear Machine — needs at least one food coloring' };
    return { ok: true, text: 'Make gummy bears  ·  choose your colors' };
  },
  use() {
    if (!state.owned.gummyMachine) {
      const r = Econ.buyUpgrade(state, 'gummyMachine'); if (!r.ok) return fail(r.reason);
      SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.gummyMachine.price); notice(`🎒 Your bag now holds ${Econ.bagSize(state)} things!`);
      toast('You bought the Gummy Bear Machine! Bring gelatin, sugar and food coloring to make gummy bears.', 'good');
      return changed();
    }
    if (state.gummy.state === 'ready') {
      const r = Econ.collectGummy(state); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); toast(state.owned.gummyShelf ? 'Got a bag of gummy bears! Put it on the gummy shelf in your shop.' : 'Got a bag of gummy bears! Buy a gummy shelf in your shop to sell it.', 'good');
      return changed();
    }
    openPicker('gummy');
  },
});
// Bloom & Petal Flowers is for sale. Once it's yours, it's being got ready (no interior yet).
interactables.push({
  ...decor.flowerShopDoor, r: 2.6, when: () => !state.owned.flowerShop,
  prompt() {
    const price = Econ.UPGRADES.flowerShop.price;
    if (state.owned.flowerShop) return { ok: true, text: 'Go inside your Flower Shop' };
    const lock = Econ.businessLock(state); if (lock) return { ok: false, text: `Flower Shop · $${price} — ${lock}` };
    return state.coins >= price ? { ok: true, text: `Buy Flower Shop for $${price}` } : { ok: false, text: `Buy Flower Shop for $${price} (you have $${state.coins})` };
  },
  use() {
    if (state.owned.flowerShop) return toast('Getting the Flower Shop ready for you… check back soon!');
    const r = Econ.buyUpgrade(state, 'flowerShop'); if (!r.ok) return fail(r.reason);
    SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.flowerShop.price);
    celebrate('Congratulations!', 'You own Bloom & Petal Flowers! Come inside and fix it up.'); syncShops();
    changed();
  },
});
// The old coffee shop is for sale too ($250).
interactables.push({
  ...decor.coffeeShopDoor, r: 2.6, when: () => !state.owned.coffeeShop,
  prompt() {
    const price = Econ.UPGRADES.coffeeShop.price;
    if (state.owned.coffeeShop) return { ok: true, text: 'Go inside your Coffee Shop' };
    const lock = Econ.businessLock(state); if (lock) return { ok: false, text: `Coffee Shop · $${price} — ${lock}` };
    return state.coins >= price ? { ok: true, text: `Buy the Coffee Shop for $${price}` } : { ok: false, text: `Buy the Coffee Shop for $${price} (you have $${state.coins})` };
  },
  use() {
    if (state.owned.coffeeShop) return toast('Getting the Coffee Shop ready for you… check back soon!');
    const r = Econ.buyUpgrade(state, 'coffeeShop'); if (!r.ok) return fail(r.reason);
    SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.coffeeShop.price);
    celebrate('Congratulations!', 'You own the coffee shop! Come inside and fix it up.', '☕✨🍩'); syncShops();
    changed();
  },
});
// Houses: your first home is open; the others are $50 each, locked until you buy them.
const ownsHome = h => !!state.homes?.[h.name];
function syncHomeLocks() { for (const h of decor.homes) h.lock.off = ownsHome(h); }
for (const h of decor.homes) {
  interactables.push({
    ...h.site.toWorld(0, 2.2), r: 2.4,
    when: () => !ownsHome(h),
    prompt() {
      const price = Econ.homePrice(h.name);
      return state.coins >= price ? { ok: true, text: `Buy ${h.name} for $${price}` } : { ok: false, text: `${h.name} is locked — buy it for $${price} (you have $${state.coins})` };
    },
    use() {
      const r = Econ.buyHome(state, h.name); if (!r.ok) return fail(r.reason);
      SOUNDS.machineDone(); floatCoins(-Econ.homePrice(h.name)); syncHomeLocks();
      celebrate('Congratulations!', `${h.name} is yours! Come on in.`, '🏡💖🔑');
      changed();
    },
  });
}
syncHomeLocks();
const celebrateEl = document.getElementById('celebrate');
let celebrateTimer = 0;
function celebrate(big, small, burst = '🌷🌸🌼') {
  celebrateEl.innerHTML = `<span class="burst">${burst}</span><span class="big">${big}</span><span class="small">${small}</span>`;
  celebrateEl.hidden = false; celebrateEl.classList.remove('show'); void celebrateEl.offsetWidth; celebrateEl.classList.add('show');
  clearTimeout(celebrateTimer); celebrateTimer = setTimeout(() => { celebrateEl.hidden = true; }, 4200);
}
let gummyClock = 0, trayColors = null, marchColors = null;
function animateGummy(dt) {
  const owned = state.owned.gummyMachine, g = state.gummy, running = g.state === 'running', ready = g.state === 'ready';
  gummyMachine.visible = owned; gummyForSale.visible = !owned;
  if (!owned) return;
  gummyClock += dt;
  const speed = running ? 1 : 0.15;
  tumble.rotation.y += dt * 2.2 * speed; tumble.rotation.x = Math.sin(gummyClock * 1.3) * 0.25 * speed;
  swirl.rotation.z -= dt * (running ? 6 : 0.8);
  // The marching bears are the colours you chose for this batch.
  if (running && marchColors !== g.colors.join()) {
    marchColors = g.colors.join();
    marchers.forEach((b, i) => { const m = bearMats[g.colors[i % g.colors.length]] ?? bearMats.colorRed; b.traverse(o => { if (o.isMesh) o.material = m; }); });
  }
  marchers.forEach((b, i) => { b.visible = running; b.position.x = ((i * 0.45 + gummyClock * (running ? 0.9 : 0.12)) % 3.6) - 1.8; b.position.y = Math.abs(Math.sin(gummyClock * 6 + i)) * 0.05; });
  chase.forEach((c, i) => { c.material.emissiveIntensity = (running ? 1.4 : 0.35) * (Math.floor(gummyClock * (running ? 10 : 3)) % 12 === i ? 1 : 0.25); });
  gummyProgress.visible = running;
  const p = Econ.gummyProgress(state); gpFill.scale.x = Math.max(0.001, p); gpFill.position.x = -1.24 * (1 - p);
  gummyLight.material.emissive.set(running ? (Math.sin(gummyClock * 8) > 0 ? '#ff6fa3' : '#7a2a4a') : ready ? '#ffbf3a' : '#000000');
  // The finished bag on the tray shows the colours you chose.
  const want = ready ? g.colors.join() : null;
  if (want !== trayColors) {
    trayColors = want; while (gummyTray.children.length) gummyTray.remove(gummyTray.children[0]);
    if (ready) gummyTray.add(gummyBagModel(g.colors, 1));
  }
}

// The colour picker that opens at the Gummy Bear Machine.
const picker = document.querySelector('#gummy-picker');
let pickerOpen = false, picked = new Set(), pickerMode = 'gummy';
function renderPicker() {
  const have = id => state.inv[id] > 0;
  if (pickerMode === 'cotton') {
    const c = Econ.GUMMY_COLORS.find(g => picked.has(g.id));
    picker.innerHTML = `<div class="picker-card" role="dialog" aria-label="Choose a cotton candy color">
    <h2>Choose your cotton candy color</h2>
    <p>Uses 1 sugar and 1 food coloring, and spins 1 big cotton candy.</p>
    <div class="picker-colors">${Econ.GUMMY_COLORS.map(g => `<button class="pick${picked.has(g.id) ? ' on' : ''}" data-color="${g.id}" ${have(g.id) ? '' : 'disabled'} style="--c:${g.hex}"><i></i><span>${g.name}</span><small>${state.inv[g.id]} in bag</small></button>`).join('')}</div>
    <div class="picker-preview">${c ? `<b class="floss" style="--c:${flossHex(c.id)}"></b>` : '<b class="none floss"></b>'}</div>
    <div class="picker-actions"><button data-act="cancel">Cancel</button><button data-act="make" class="primary" ${c ? '' : 'disabled'}>Spin cotton candy</button></div>
  </div>`;
    return;
  }
  if (pickerMode === 'lolly') {
    const c = Econ.GUMMY_COLORS.find(g => picked.has(g.id));
    picker.innerHTML = `<div class="picker-card" role="dialog" aria-label="Choose a lollipop color">
    <h2>Choose your lollipop color</h2>
    <p>Uses 1 sugar and 1 food coloring, and makes ${Econ.RECIPES.lollipop.makes} lollipops.</p>
    <div class="picker-colors">${Econ.GUMMY_COLORS.map(g => `<button class="pick${picked.has(g.id) ? ' on' : ''}" data-color="${g.id}" ${have(g.id) ? '' : 'disabled'} style="--c:${g.hex}"><i></i><span>${g.name}</span><small>${state.inv[g.id]} in bag</small></button>`).join('')}</div>
    <div class="picker-preview">${[0, 1, 2].map(() => c ? `<b class="lolly" style="--c:${c.hex}"></b>` : '<b class="none lolly"></b>').join('')}</div>
    <div class="picker-actions"><button data-act="cancel">Cancel</button><button data-act="make" class="primary" ${c ? '' : 'disabled'}>Make ${Econ.RECIPES.lollipop.makes} lollipops</button></div>
  </div>`;
    return;
  }
  picker.innerHTML = `<div class="picker-card" role="dialog" aria-label="Choose gummy bear colors">
    <h2>Choose your gummy bear colors</h2>
    <p>Each color uses one bottle of food coloring. Pick one for a single-color bag, or mix as many as you like.</p>
    <div class="picker-colors">${Econ.GUMMY_COLORS.map(c => `<button class="pick${picked.has(c.id) ? ' on' : ''}" data-color="${c.id}" ${have(c.id) ? '' : 'disabled'} style="--c:${c.hex}"><i></i><span>${c.name}</span><small>${state.inv[c.id]} in bag</small></button>`).join('')}</div>
    <div class="picker-preview">${[...Array(10)].map((_, i) => { const list = [...picked]; return list.length ? `<b style="--c:${GUMMY_HEX[list[i % list.length]]}"></b>` : '<b class="none"></b>'; }).join('')}</div>
    <div class="picker-actions"><button data-act="all">Mixed bag (all I have)</button><button data-act="cancel">Cancel</button><button data-act="make" class="primary" ${picked.size ? '' : 'disabled'}>Make gummy bears</button></div>
  </div>`;
}
function openPicker(mode = 'gummy') {
  pickerMode = mode;
  picked = new Set(mode === 'lolly' || mode === 'cotton' ? Econ.colorsCarried(state).slice(0, 1) : Econ.colorsCarried(state));
  pickerOpen = true; picker.hidden = false; renderPicker(); releaseAll();
}
function closePicker() { pickerOpen = false; picker.hidden = true; mkPanel.hidden = true; renPanel.hidden = true; pantryPanel.hidden = true; ridePanel.hidden = true; talkPanel.hidden = true; }
picker.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.color && (pickerMode === 'lolly' || pickerMode === 'cotton')) { picked = new Set([b.dataset.color]); return renderPicker(); }
  if (b.dataset.color) { picked.has(b.dataset.color) ? picked.delete(b.dataset.color) : picked.add(b.dataset.color); return renderPicker(); }
  if (b.dataset.act === 'all') { picked = new Set(Econ.colorsCarried(state)); return renderPicker(); }
  if (b.dataset.act === 'cancel') return closePicker();
  if (b.dataset.act === 'make' && pickerMode === 'cotton') {
    const color = [...picked][0], r = Econ.startCotton(state, color);
    closePicker();
    if (!r.ok) return fail(r.reason);
    SOUNDS.machineStart(); changed();
    return toast(`Spinning ${Econ.GUMMY_COLORS.find(c => c.id === color).name.toLowerCase()} cotton candy… watch it whirl! Ready in ${Econ.RECIPES.cottonCandy.seconds} seconds`);
  }
  if (b.dataset.act === 'make' && pickerMode === 'lolly') {
    const color = [...picked][0], r = Econ.startLolly(state, color);
    closePicker();
    if (!r.ok) return fail(r.reason);
    SOUNDS.machineStart(); changed();
    return toast(`Making ${Econ.GUMMY_COLORS.find(c => c.id === color).name.toLowerCase()} lollipops… watch the wheel! Ready in ${Econ.RECIPES.lollipop.seconds} seconds`);
  }
  if (b.dataset.act === 'make') {
    const colors = [...picked], r = Econ.startGummy(state, colors);
    closePicker();
    if (!r.ok) return fail(r.reason);
    SOUNDS.machineStart(); changed();
    const names = colors.map(id => Econ.GUMMY_COLORS.find(c => c.id === id).name.toLowerCase());
    toast(`Making ${colors.length === 1 ? `${names[0]}` : colors.length === 5 ? 'rainbow' : names.join(' & ')} gummy bears… ready in ${Econ.RECIPES.gummyBag.seconds} seconds`);
  }
});

// ---------------------------------------------------------------------------
// Lollipops. One shared model: a stick and a round candy with a white swirl.
// ---------------------------------------------------------------------------
const lollyStick = mat('#fffaf0', 0.6), lollySwirl = mat('#fffaf0', 0.3), lollyMats = {};
const lollyMat = hex => (lollyMats[hex] ??= mat(hex, 0.22, { emissive: hex, emissiveIntensity: 0.08 }));
const SWIRL_RINGS = [new THREE.TorusGeometry(0.17, 0.025, 5, 20), new THREE.TorusGeometry(0.08, 0.025, 5, 14)];
function makeLolly(colorId, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  mesh(cylGeo, lollyStick, g, 0, 0.35, 0, 0.05, 0.7, 0.05, false);
  mesh(cylGeo, lollyMat(GUMMY_HEX[colorId] ?? '#e8455a'), g, 0, 0.88, 0, 0.5, 0.1, 0.5, false).rotation.x = Math.PI / 2;
  for (const z of [-0.055, 0.055]) for (const geo of SWIRL_RINGS) mesh(geo, lollySwirl, g, 0, 0.88, z, 1, 1, 1, false);
  return g;
}
// A "for sale" pad with a price sign, used for machines that haven't been bought yet.
function machineForSale(x, title, price, color = '#e86a92', z = -46.4, ry = 0) {
  const pad = new THREE.Group(); pad.position.set(x, 0, z); pad.rotation.y = ry; candy.g.add(pad);
  cube(pad, 0, 0.31, 0, 5, 0.02, 4.2, mat('#fff6dc', 0.7), false);
  for (const [px, pz, w, d] of [[0, -2.1, 5, 0.14], [0, 2.1, 5, 0.14], [-2.5, 0, 0.14, 4.2], [2.5, 0, 0.14, 4.2]]) cube(pad, px, 0.325, pz, w, 0.02, d, mat(color, 0.6), false);
  mesh(cylGeo, M.dark, pad, 0, 1.3, 1.2, 0.1, 2.0, 0.1);
  label(pad, title, 0, 2.55, 1.25, 2.8, 0.42, '#fff8ec', '#c2456b');
  label(pad, `$${price}`, 0, 2.05, 1.25, 1.2, 0.5, color, '#ffffff');
  return pad;
}

// ---------------------------------------------------------------------------
// Lollipop Machine (bay 2): bought for $10. A mint-and-pink carousel: coloured syrup bubbles
// in a copper kettle while a candy-cane paddle stirs it, sparkles swirl round the top, and a
// big Ferris wheel out front fills up with fresh lollipops as they're made. 1 sugar + 1 food
// coloring makes 3 lollipops in that colour.
// ---------------------------------------------------------------------------
const LM = {
  mint: mat('#8fd9c9', 0.5), white: mat('#fff7fb', 0.45), pink: mat('#ff8fb6', 0.45), red: mat('#e8455a', 0.45),
  copper: mat('#e9a27a', 0.35, { metalness: 0.4 }), dark: mat('#3e4547', 0.5),
  syrup: mat('#e8455a', 0.15, { emissive: '#e8455a', emissiveIntensity: 0.35 }),
  bubble: mat('#e8455a', 0.1, { transparent: true, opacity: 0.75, emissive: '#e8455a', emissiveIntensity: 0.3 }),
};
const lollyMachine = new THREE.Group(); lollyMachine.position.set(0, 0.3, -46.6); candy.g.add(lollyMachine);
mesh(cylGeo, LM.mint, lollyMachine, 0, 0.25, -0.2, 3.9, 0.5, 3.4);                       // oval carousel base
mesh(cylGeo, LM.white, lollyMachine, 0, 1.55, -0.5, 2.6, 2.1, 2.2);                      // body
for (const y of [0.85, 1.55, 2.25]) mesh(cylGeo, LM.pink, lollyMachine, 0, y, -0.5, 2.66, 0.16, 2.26, false);
// Copper syrup kettle on top, with bubbles and a stirring candy cane.
mesh(cylGeo, LM.copper, lollyMachine, 0, 3.05, -0.5, 2.0, 0.9, 2.0);
mesh(new THREE.TorusGeometry(1.0, 0.08, 8, 32), LM.copper, lollyMachine, 0, 3.5, -0.5).rotation.x = Math.PI / 2;
const syrup = mesh(cylGeo, LM.syrup, lollyMachine, 0, 3.42, -0.5, 1.86, 0.04, 1.86, false);
const lollyBubbles = Array.from({ length: 7 }, (_, i) => ball(lollyMachine, Math.cos(i * 2.3) * 0.55, 3.5, -0.5 + Math.sin(i * 2.3) * 0.5, 0.1, 0.1, 0.1, LM.bubble));
const stirrer = new THREE.Group(); stirrer.position.set(0, 3.3, -0.5); lollyMachine.add(stirrer);
for (let i = 0; i < 6; i++) mesh(cylGeo, i % 2 ? LM.white : LM.red, stirrer, 0.4, 0.1 + i * 0.2, 0, 0.13, 0.2, 0.13, false);
mesh(new THREE.TorusGeometry(0.2, 0.065, 6, 14, Math.PI), LM.red, stirrer, 0.2, 1.3, 0, 1, 1, 1, false);
// Candy-cane poles holding the sign.
for (const sx of [-1, 1]) {
  for (let i = 0; i < 10; i++) mesh(cylGeo, i % 2 ? LM.white : LM.red, lollyMachine, sx * 1.9, 0.72 + i * 0.44, 0.95, 0.2, 0.44, 0.2);
  ball(lollyMachine, sx * 1.9, 5.15, 0.95, 0.24, 0.24, 0.24, LM.pink);
}
cube(lollyMachine, 0, 4.75, 0.95, 3.6, 0.72, 0.12, LM.white);
label(lollyMachine, 'LOLLIPOP MAKER', 0, 4.75, 1.02, 3.3, 0.5, null, '#c2456b', 900);
const lollyLight = ball(lollyMachine, 0, 5.3, 0.95, 0.18, 0.18, 0.18, mat('#d7c9cc', 0.4, { emissive: '#000000' }));
// The lollipop Ferris wheel. Its seats are empty until a batch is being made.
const wheel = new THREE.Group(); wheel.position.set(0, 2.45, 1.2); lollyMachine.add(wheel);
mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 36), LM.pink, wheel, 0, 0, 0);
mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 28), LM.white, wheel, 0, 0, 0, 1, 1, 1, false);
mesh(cylGeo, LM.copper, wheel, 0, 0, 0, 0.42, 0.3, 0.42).rotation.x = Math.PI / 2;
for (let i = 0; i < 4; i++) cube(wheel, 0, 0, 0, 0.06, 2.0, 0.05, LM.white, false).rotation.z = i * Math.PI / 4;
const wheelSeats = Array.from({ length: 8 }, (_, i) => {
  const a = i / 8 * Math.PI * 2, seat = new THREE.Group();
  seat.position.set(Math.cos(a), Math.sin(a), 0.1); seat.rotation.z = a - Math.PI / 2; wheel.add(seat);
  ball(wheel, Math.cos(a), Math.sin(a), 0.05, 0.08, 0.08, 0.08, LM.red);
  return seat;
});
// Chase lights round the carousel base, sparkles that swirl over the kettle while it works.
const lollyChase = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return ball(lollyMachine, Math.cos(a) * 1.95, 0.42, -0.2 + Math.sin(a) * 1.7, 0.1, 0.1, 0.1, mat('#ffffff', 0.4, { emissive: Econ.GUMMY_COLORS[i % 5].hex, emissiveIntensity: 0.2 })); });
const sparkleMat = new THREE.MeshBasicMaterial({ color: '#fff7c2', transparent: true, opacity: 0.9 });
const sparkles = Array.from({ length: 10 }, () => mesh(new THREE.OctahedronGeometry(0.09), sparkleMat, lollyMachine, 0, 3.6, -0.5, 1, 1, 1, false));
// Output: a pink cup on a little stand, where the finished three lollipops wait.
cube(lollyMachine, 1.45, 0.62, 2.15, 1.0, 0.64, 0.8, LM.mint);
const lollyCup = new THREE.Group(); lollyCup.position.set(1.45, 0.94, 2.15); lollyMachine.add(lollyCup);
mesh(cylGeo, LM.pink, lollyCup, 0, 0.2, 0, 0.45, 0.4, 0.45);
const cupSeats = [-0.12, 0, 0.12].map(dx => { const h = new THREE.Group(); h.position.set(dx, 0.15, 0); h.rotation.z = -dx * 2.5; lollyCup.add(h); return h; });
const lollyProgressBar = new THREE.Group(); lollyProgressBar.position.set(0, 5.9, 0.6); lollyMachine.add(lollyProgressBar);
const lpBg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshBasicMaterial({ color: '#4a3a40', transparent: true, opacity: 0.75 }));
const lpFill = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.2), new THREE.MeshBasicMaterial({ color: '#8fd9c9' })); lpFill.position.z = 0.01;
lollyProgressBar.add(lpBg, lpFill);
const lollyForSale = machineForSale(0, 'LOLLIPOP MACHINE', Econ.UPGRADES.lollipopMachine.price, '#2f9f8c');
candy.solid(0, -46.5, 4.4, 4.4);
interactables.push({
  ...candy.toWorld(0, -43.4), r: 2.9,
  prompt() {
    const price = Econ.UPGRADES.lollipopMachine.price;
    if (!state.owned.lollipopMachine) return state.coins >= price ? { ok: true, text: `Buy the Lollipop Machine — $${price}` } : { ok: false, text: `Lollipop Machine — $${price} (you have $${state.coins})` };
    const L = state.lolly, n = Econ.RECIPES.lollipop.makes;
    if (L.state === 'running') return { ok: false, text: `Making lollipops… ${Math.round(Econ.lollyProgress(state) * 100)}%` };
    if (L.state === 'ready') return Econ.spaceLeft(state) >= n ? { ok: true, text: `Collect your ${n} lollipops` } : { ok: false, text: `Make room for ${n} lollipops in your bag` };
    if (state.inv.sugar < 1 && !Econ.colorsCarried(state).length) return { ok: false, text: 'Lollipop Machine — needs 1 sugar and 1 food coloring' };
    if (state.inv.sugar < 1) return { ok: false, text: 'Lollipop Machine — needs 1 sugar' };
    if (!Econ.colorsCarried(state).length) return { ok: false, text: 'Lollipop Machine — needs 1 food coloring' };
    return { ok: true, text: `Make ${n} lollipops  ·  choose a color` };
  },
  use() {
    if (!state.owned.lollipopMachine) {
      const r = Econ.buyUpgrade(state, 'lollipopMachine'); if (!r.ok) return fail(r.reason);
      SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.lollipopMachine.price); notice(`🎒 Your bag now holds ${Econ.bagSize(state)} things!`);
      toast('You bought the Lollipop Machine!', 'good');
      notice('Lollipops: bring 1 sugar and 1 food coloring to the Lollipop Machine — it makes 3 at a time. Buy a lollipop stand in the shop ($10) to sell them.');
      return changed();
    }
    if (state.lolly.state === 'ready') {
      const r = Econ.collectLolly(state); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); toast(state.owned.lollyStand0 || state.owned.lollyStand1 ? 'Got 3 lollipops! Put them on a lollipop stand in your shop.' : 'Got 3 lollipops! Buy a lollipop stand in your shop to sell them.', 'good');
      return changed();
    }
    openPicker('lolly');
  },
});
let lollyClock = 0, wheelColor = null, cupColor = null;
function animateLolly(dt) {
  const owned = state.owned.lollipopMachine, L = state.lolly, running = L.state === 'running', ready = L.state === 'ready';
  lollyMachine.visible = owned; lollyForSale.visible = !owned;
  if (!owned) return;
  lollyClock += dt;
  const color = L.color ?? 'colorRed', hex = GUMMY_HEX[color] ?? '#e8455a';
  if (running && wheelColor !== color) { wheelColor = color; for (const s of wheelSeats) { s.clear(); s.add(makeLolly(color, 0.72)); } }
  const p = Econ.lollyProgress(state), shown = running ? Math.max(1, Math.ceil(p * wheelSeats.length)) : 0;
  wheelSeats.forEach((s, i) => { s.visible = i < shown; s.scale.setScalar(i === shown - 1 ? Math.min(1, (p * wheelSeats.length) % 1 * 3 + 0.2) : 1); });
  wheel.rotation.z -= dt * (running ? 1.4 : 0.1);
  stirrer.rotation.y += dt * (running ? 4.5 : 0);
  syrup.visible = running;
  for (const m of [LM.syrup, LM.bubble]) { m.color.set(hex); m.emissive.set(hex); }
  lollyBubbles.forEach((b, i) => {
    const t = (lollyClock * 0.9 + i / lollyBubbles.length) % 1;
    b.visible = running; b.position.y = 3.45 + t * 0.9; b.scale.setScalar(0.06 + t * 0.12);
  });
  sparkles.forEach((s, i) => {
    const a = lollyClock * 1.6 + i / sparkles.length * Math.PI * 2;
    s.visible = running; s.position.set(Math.cos(a) * 1.5, 3.7 + Math.sin(lollyClock * 3 + i) * 0.45, -0.5 + Math.sin(a) * 1.3);
    s.rotation.y += dt * 5; s.scale.setScalar(0.7 + Math.abs(Math.sin(lollyClock * 6 + i)) * 0.8);
  });
  lollyChase.forEach((c, i) => { c.material.emissiveIntensity = (running ? 1.4 : 0.3) * (Math.floor(lollyClock * (running ? 12 : 3)) % lollyChase.length === i ? 1 : 0.25); });
  lollyProgressBar.visible = running; lpFill.scale.x = Math.max(0.001, p); lpFill.position.x = -1.24 * (1 - p);
  lollyLight.material.emissive.set(running ? (Math.sin(lollyClock * 8) > 0 ? '#5fe0c4' : '#1f6b5c') : ready ? '#ffbf3a' : '#000000');
  lollyCup.visible = ready;
  if (ready && cupColor !== color) { cupColor = color; for (const s of cupSeats) { s.clear(); s.add(makeLolly(color, 0.6)); } }
}

// ---------------------------------------------------------------------------
// Lollipop stands in the middle of the shop ($10 each). Two candy-striped poles with
// slowly turning tiers; lollipops you put out stand in the holes, tilted out to the room.
// ---------------------------------------------------------------------------
const LOLLY_STANDS = [{ x: 5.4, z: -13.2 }, { x: -5.4, z: -13.8 }];
const LOLLY_HOLES = [...[0, 1, 2, 3, 4].map(i => ({ tier: 0, a: i / 5 * Math.PI * 2 })), ...[0, 1, 2].map(i => ({ tier: 1, a: i / 3 * Math.PI * 2 + 0.5 }))];
const TIERS = [{ y: 1.3, r: 0.74 }, { y: 2.25, r: 0.46 }];
const LS = { pot: mat('#ff8fb6', 0.5), cream: mat('#fff3e4', 0.55), red: mat('#e8455a', 0.45), mint: mat('#8fd9c9', 0.5), gold: mat('#f2c45a', 0.35, { metalness: 0.3 }) };
const lollyStands = LOLLY_STANDS.map((p, k) => {
  const root = new THREE.Group(); root.position.set(p.x, 0.3, p.z); candy.g.add(root);
  candy.solid(p.x, p.z, 1.6, 1.6);
  // Bought: the stand.
  const stand = new THREE.Group(); root.add(stand);
  mesh(cylGeo, LS.pot, stand, 0, 0.3, 0, 1.3, 0.6, 1.3);
  mesh(new THREE.TorusGeometry(0.65, 0.07, 8, 28), LS.cream, stand, 0, 0.6, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) mesh(cylGeo, i % 2 ? LS.cream : LS.red, stand, 0, 0.7 + i * 0.25, 0, 0.16, 0.25, 0.16);
  const spin = new THREE.Group(); stand.add(spin);
  const seats = [];
  TIERS.forEach((t, ti) => {
    mesh(cylGeo, ti ? LS.mint : LS.cream, spin, 0, t.y, 0, t.r * 2.3, 0.14, t.r * 2.3);
    const n = ti ? 10 : 14;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ball(spin, Math.cos(a) * t.r * 1.15, t.y - 0.06, Math.sin(a) * t.r * 1.15, 0.1, 0.08, 0.1, i % 2 ? LS.pot : LS.cream); }
  });
  for (const h of LOLLY_HOLES) {
    const t = TIERS[h.tier], holder = new THREE.Group();
    holder.position.set(Math.cos(h.a) * t.r, t.y + 0.05, Math.sin(h.a) * t.r); holder.rotation.y = Math.PI / 2 - h.a; spin.add(holder);
    mesh(cylGeo, LM.dark, holder, 0, 0.075, 0, 0.1, 0.01, 0.1, false);
    const seat = new THREE.Group(); seat.rotation.x = 0.28; holder.add(seat); seat.userData.shown = null; seats.push(seat);
  }
  // A gold bow on top and a price sign facing the door.
  ball(stand, 0, 2.95, 0, 0.12, 0.12, 0.12, LS.gold);
  for (const sx of [-1, 1]) ball(stand, sx * 0.22, 2.97, 0, 0.22, 0.14, 0.08, LS.pot).rotation.z = sx * 0.35;
  cube(stand, 0, 3.45, 0, 1.5, 0.5, 0.06, LS.cream);
  label(stand, `LOLLIPOPS · $${Econ.ITEMS.lollipop.sellPrice}`, 0, 3.45, 0.04, 1.4, 0.4, null, '#c2456b', 900);
  mesh(cylGeo, LS.gold, stand, 0, 3.12, 0, 0.05, 0.2, 0.05);
  // Not bought yet: a round floor marker and a price sign.
  const forSale = new THREE.Group(); root.add(forSale);
  mesh(cylGeo, mat('#fff6dc', 0.7), forSale, 0, 0.02, 0, 1.8, 0.02, 1.8, false);
  mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 32), mat('#e86a92', 0.6), forSale, 0, 0.03, 0, 1, 1, 1, false).rotation.x = Math.PI / 2;
  mesh(cylGeo, M.dark, forSale, 0, 0.6, 0, 0.08, 1.2, 0.08);
  label(forSale, 'LOLLIPOP STAND', 0, 1.45, 0.05, 2.2, 0.4, '#fff8ec', '#c2456b');
  label(forSale, `$${Econ.UPGRADES[`lollyStand${k}`].price}`, 0, 1.0, 0.05, 1.0, 0.42, '#e86a92', '#ffffff');
  return { stand, spin, seats, forSale };
});
LOLLY_STANDS.forEach((p, k) => {
  const id = `lollyStand${k}`;
  interactables.push({
    ...candy.toWorld(p.x, p.z), r: 2.7,
    when: () => !!(state.owned.lollipopMachine || state.owned[id]),
    prompt() {
      const price = Econ.UPGRADES[id].price;
      if (!state.owned[id]) return state.coins >= price ? { ok: true, text: `Buy a lollipop stand — $${price}` } : { ok: false, text: `Lollipop stand — $${price} (you have $${state.coins})` };
      const list = Econ.standEntries(state, k), n = list.length, max = Econ.RULES.lollySlots, sell = Econ.ITEMS.lollipop.sellPrice;
      if (state.inv.lollipop > 0 && n < max) return { ok: true, text: `Put out ${Math.min(max - n, state.inv.lollipop)} lollipop${Math.min(max - n, state.inv.lollipop) === 1 ? '' : 's'} — $${sell} each  ·  ${n}/${max}` };
      if (state.inv.lollipop > 0) return { ok: false, text: 'This lollipop stand is full — wait for customers' };
      if (n && !DN.isOpen(state.clock)) return { ok: false, text: `${n} on the stand  ·  the shop is closed until morning` };
      if (n) return { ok: false, text: `${n} lollipop${n === 1 ? '' : 's'} on the stand  ·  ${list.some(d => d.customer) ? 'a customer is on the way!' : `next customer in about ${Math.ceil(Math.min(...list.map(d => d.sellIn)))}s`}` };
      return { ok: false, text: 'Lollipop stand — make lollipops in the bakery to sell here' };
    },
    use() {
      if (!state.owned[id]) {
        const r = Econ.buyUpgrade(state, id); if (!r.ok) return fail(r.reason);
        SOUNDS.place(); floatCoins(-Econ.UPGRADES[id].price); toast('Your lollipop stand is ready for lollipops!', 'good');
        return changed();
      }
      const r = Econ.placeLollies(state, k); if (!r.ok) return fail(r.reason);
      SOUNDS.place(); toast(`${r.n} lollipop${r.n === 1 ? ' is' : 's are'} out! Customers will come by over the next couple of minutes.`, 'good'); changed();
    },
  });
});
function syncLollyStands(dt = 0) {
  lollyStands.forEach((s, k) => {
    const owned = state.owned[`lollyStand${k}`];
    s.stand.visible = owned; s.forSale.visible = !owned && !!state.owned.lollipopMachine;
    if (!owned) return;
    s.spin.rotation.y += dt * 0.35;
    const list = Econ.standEntries(state, k);
    s.seats.forEach((seat, i) => {
      const key = list[i]?.color ?? null;
      if (seat.userData.shown === key) return;
      seat.userData.shown = key; seat.clear();
      if (key) seat.add(makeLolly(key, 0.9));
    });
  });
}

// ---------------------------------------------------------------------------
// Cotton candy and marshmallow rockets. Shared candy models first.
// ---------------------------------------------------------------------------
const WHITE = new THREE.Color('#ffffff'), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const flossHex = id => '#' + new THREE.Color(GUMMY_HEX[id] ?? '#e8455a').lerp(WHITE, 0.2).getHexString();
const flossMats = {};
const flossMat = id => (flossMats[id] ??= mat(flossHex(id), 0.95, { emissive: flossHex(id), emissiveIntensity: 0.14 }));
const CC = { cone: mat('#fff8ec', 0.8), stripe: mat('#f37c9c', 0.7) };
const PUFFS = [[0, 0.86, 0, 0.3], [0.17, 0.78, 0.05, 0.21], [-0.16, 0.8, -0.04, 0.21], [0.04, 0.78, -0.17, 0.2], [-0.05, 0.76, 0.16, 0.2], [0.06, 1.06, 0.02, 0.19], [-0.1, 1.0, 0.08, 0.15]];
// A paper cone with a fluffy cloud of cotton candy in the chosen colour.
function makeCottonCandy(colorId, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  mesh(coneGeo, CC.cone, g, 0, 0.32, 0, 0.13, 0.64, 0.13, false).rotation.x = Math.PI;
  mesh(cylGeo, CC.stripe, g, 0, 0.47, 0, 0.2, 0.05, 0.2, false);
  mesh(cylGeo, CC.stripe, g, 0, 0.3, 0, 0.13, 0.04, 0.13, false);
  const fm = flossMat(colorId);
  for (const [x, y, z, r] of PUFFS) mesh(midSphere, fm, g, x, y, z, r, r * 0.92, r, false);
  return g;
}
// A marshmallow shaped like a rocket ship: soft white body, pink sugar nose and fins, a round window.
const RK = {
  body: mat('#fffaf2', 0.97), pink: mat('#ff8fb6', 0.75), window: mat('#8fd3ff', 0.2, { emissive: '#8fd3ff', emissiveIntensity: 0.3 }),
  nozzle: mat('#e8d7c2', 0.85), flame: new THREE.MeshBasicMaterial({ color: '#ffb347' }), flame2: new THREE.MeshBasicMaterial({ color: '#fff1a8' }),
};
const ringGeo = new THREE.TorusGeometry(0.075, 0.018, 6, 18);
function makeRocket(s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s);
  mesh(cylGeo, RK.body, g, 0, 0.5, 0, 0.38, 0.56, 0.38, false);
  ball(g, 0, 0.78, 0, 0.19, 0.12, 0.19, RK.body).castShadow = false;
  ball(g, 0, 0.22, 0, 0.19, 0.07, 0.19, RK.body).castShadow = false;
  mesh(coneGeo, RK.pink, g, 0, 1.0, 0, 0.17, 0.36, 0.17, false);
  ball(g, 0, 1.19, 0, 0.035, 0.035, 0.035, RK.pink).castShadow = false;
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + Math.PI / 3;
    const fin = cube(g, Math.sin(a) * 0.25, 0.27, Math.cos(a) * 0.25, 0.045, 0.32, 0.17, RK.pink, false); fin.rotation.y = a;
  }
  mesh(cylGeo, RK.window, g, 0, 0.6, 0.18, 0.15, 0.03, 0.15, false).rotation.x = Math.PI / 2;
  mesh(ringGeo, RK.pink, g, 0, 0.6, 0.19, 1, 1, 1, false);
  mesh(cylGeo, RK.nozzle, g, 0, 0.12, 0, 0.24, 0.12, 0.24, false);
  const flame = new THREE.Group(); flame.name = 'flame'; flame.visible = false; g.add(flame);
  mesh(coneGeo, RK.flame, flame, 0, -0.08, 0, 0.1, 0.3, 0.1, false).rotation.x = Math.PI;
  mesh(coneGeo, RK.flame2, flame, 0, -0.03, 0, 0.05, 0.16, 0.05, false).rotation.x = Math.PI;
  return g;
}
const stripes = (parent, x, y, z, n, h, d, a, b) => { for (let i = 0; i < n; i++) mesh(cylGeo, i % 2 ? b : a, parent, x, y + i * h + h / 2, z, d, h, d); };
const progressBar = (parent, y, z, color) => {
  const g = new THREE.Group(); g.position.set(0, y, z); parent.add(g);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshBasicMaterial({ color: '#4a3a40', transparent: true, opacity: 0.75 }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 0.2), new THREE.MeshBasicMaterial({ color })); fill.position.z = 0.01;
  g.add(bg, fill);
  return { g, set(p) { fill.scale.x = Math.max(0.001, p); fill.position.x = -1.24 * (1 - p); } };
};
// Striped carnival canopy: alternating wedges with scalloped edges.
function canopy(parent, y, r, h, n, a, b) {
  for (let k = 0; k < n; k++) mesh(new THREE.ConeGeometry(r, h, n, 1, true, k / n * Math.PI * 2, Math.PI * 2 / n), k % 2 ? b : a, parent, 0, y, 0, 1, 1, 1).material.side = THREE.DoubleSide;
  for (let k = 0; k < n * 2; k++) { const t = (k + 0.5) / (n * 2) * Math.PI * 2; ball(parent, Math.sin(t) * r * 0.97, y - h / 2 - 0.04, Math.cos(t) * r * 0.97, r * 0.09, r * 0.065, r * 0.09, Math.floor(k / 2) % 2 ? b : a); }
}

// ---------------------------------------------------------------------------
// Cotton Candy Machine (by the bakery doorway, $30). A carnival cart: a steel spinning bowl
// under a clear bubble shield, a striped canopy with chase lights, and a giant cotton candy
// on top. The spinner head glows, threads of floss whirl round the bowl, and a paper cone
// twirls through them, gathering a fluffy cloud. 1 sugar + 1 food coloring = 1 cotton candy.
// ---------------------------------------------------------------------------
const CM = {
  red: mat('#f2577f', 0.45), white: mat('#fff7fb', 0.45), steel: mat('#dfe6ea', 0.2, { metalness: 0.85 }), yellow: mat('#ffd166', 0.45),
  glass: mat('#eaf7ff', 0.05, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  heat: mat('#ff8a5c', 0.3, { emissive: '#ff3b1f', emissiveIntensity: 0 }),
  floss: mat('#ffc8dc', 0.95, { transparent: true, opacity: 0.88, emissive: '#ffc8dc', emissiveIntensity: 0.15, depthWrite: false }),
  sugar: mat('#ffffff', 0.9),
};
const cottonMachine = new THREE.Group(); cottonMachine.position.set(-9.6, 0.3, -31.6); cottonMachine.rotation.y = Math.PI; candy.g.add(cottonMachine);
cube(cottonMachine, 0, 1.2, 0, 3.6, 1.3, 2.4, CM.red);                                  // cart body
for (let i = -3; i <= 3; i++) cube(cottonMachine, i * 0.5, 1.2, 1.21, 0.22, 1.3, 0.02, CM.white, false);
cube(cottonMachine, 0, 1.25, 1.24, 2.7, 0.62, 0.04, CM.white, false);
label(cottonMachine, 'COTTON CANDY', 0, 1.25, 1.27, 2.5, 0.5, null, '#e0457d', 900);
for (const x of [-1.3, 1.3]) for (const z of [-1.27, 1.27]) {                          // spoked wheels
  mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 28), CM.yellow, cottonMachine, x, 0.42, z);
  ball(cottonMachine, x, 0.42, z, 0.1, 0.1, 0.1, CM.red);
  for (let k = 0; k < 3; k++) cube(cottonMachine, x, 0.42, z, 0.04, 0.78, 0.04, CM.white, false).rotation.z = k * Math.PI / 3;
}
cube(cottonMachine, 0, 1.9, 0, 3.8, 0.1, 2.6, CM.steel);                                // counter
mesh(new THREE.CylinderGeometry(1.05, 0.75, 0.6, 40, 1, true), CM.steel, cottonMachine, 0, 2.25, 0).material = mat('#dfe6ea', 0.2, { metalness: 0.85, side: THREE.DoubleSide });
mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 48), CM.steel, cottonMachine, 0, 2.55, 0).rotation.x = Math.PI / 2;
mesh(cylGeo, CM.steel, cottonMachine, 0, 1.97, 0, 1.5, 0.04, 1.5, false);
const spinner = new THREE.Group(); spinner.position.set(0, 2.0, 0); cottonMachine.add(spinner);
mesh(cylGeo, CM.steel, spinner, 0, 0.18, 0, 0.5, 0.34, 0.5);
mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 24), CM.heat, spinner, 0, 0.24, 0).rotation.x = Math.PI / 2;
ball(spinner, 0, 0.37, 0, 0.14, 0.08, 0.14, CM.steel);
for (let k = 0; k < 6; k++) cube(spinner, Math.cos(k) * 0.24, 0.12, Math.sin(k) * 0.24, 0.05, 0.08, 0.05, CM.steel, false);
// Floss: a whirling ring of cotton candy and fine threads, tinted to the batch colour.
const flossRing = mesh(new THREE.TorusGeometry(0.72, 0.2, 10, 40), CM.floss, cottonMachine, 0, 2.35, 0, 1, 1, 1, false); flossRing.rotation.x = Math.PI / 2;
const wisps = Array.from({ length: 6 }, (_, i) => {
  const w = mesh(new THREE.TorusGeometry(0.45 + i * 0.08, 0.018, 4, 40), CM.floss, cottonMachine, 0, 2.35 + (i % 3) * 0.06, 0, 1, 1, 1, false);
  w.rotation.set(Math.PI / 2 + (i - 2.5) * 0.12, (i % 2 ? 0.2 : -0.2), 0); return w;
});
// Clear bubble shield over the bowl.
mesh(new THREE.SphereGeometry(1.22, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), CM.glass, cottonMachine, 0, 2.55, 0, 1, 0.72, 1, false);
mesh(new THREE.TorusGeometry(1.2, 0.04, 6, 48), CM.white, cottonMachine, 0, 2.56, 0, 1, 1, 1, false).rotation.x = Math.PI / 2;
// The cone that twirls through the floss while it spins.
const twirl = new THREE.Group(); cottonMachine.add(twirl);
const twirlCone = new THREE.Group(); twirl.add(twirlCone);
mesh(coneGeo, CC.cone, twirlCone, 0, 0.32, 0, 0.13, 0.64, 0.13, false).rotation.x = Math.PI;
const twirlFloss = new THREE.Group(); twirlCone.add(twirlFloss);
for (const [x, y, z, r] of PUFFS) mesh(midSphere, CM.floss, twirlFloss, x, y - 0.1, z, r, r * 0.92, r, false);
// Sugar bin and scoop (left), a stack of paper cones (right).
cube(cottonMachine, -1.45, 2.15, 0.6, 0.7, 0.4, 0.7, CM.steel);
cube(cottonMachine, -1.45, 2.34, 0.6, 0.6, 0.04, 0.6, CM.sugar, false);
mesh(cylGeo, CM.steel, cottonMachine, -1.35, 2.42, 0.55, 0.16, 0.12, 0.16, false);
mesh(cylGeo, CM.steel, cottonMachine, -1.2, 2.45, 0.45, 0.05, 0.3, 0.05, false).rotation.z = 1.1;
for (let i = 0; i < 5; i++) mesh(coneGeo, CC.cone, cottonMachine, 1.5, 2.25 + i * 0.09, -0.6, 0.13, 0.5, 0.13, false).rotation.x = Math.PI;
// Candy-cane poles, striped canopy, chase lights and a giant cotton candy on top.
for (const [x, z] of [[-1.75, -1.15], [1.75, -1.15], [-1.75, 1.15], [1.75, 1.15]]) stripes(cottonMachine, x, 1.95, z, 9, 0.36, 0.14, CM.red, CM.white);
cube(cottonMachine, 0, 4.45, 1.18, 3.7, 0.5, 0.08, CM.white);
label(cottonMachine, 'FRESH SPUN!', 0, 4.45, 1.23, 3.2, 0.42, null, '#e0457d', 900);
const ccCanopy = new THREE.Group(); ccCanopy.position.set(0, 0, 0); cottonMachine.add(ccCanopy);
canopy(ccCanopy, 5.55, 2.55, 0.95, 8, CM.red, CM.white);
const ccChase = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return ball(cottonMachine, Math.sin(a) * 2.3, 4.98, Math.cos(a) * 2.3, 0.08, 0.08, 0.08, mat('#ffffff', 0.4, { emissive: Econ.GUMMY_COLORS[i % 5].hex, emissiveIntensity: 0.2 })); });
const ccTopper = makeCottonCandy('colorRed', 1.1); ccTopper.position.set(0, 5.95, 0); cottonMachine.add(ccTopper);
const ccLight = ball(cottonMachine, 1.55, 4.45, 1.25, 0.16, 0.16, 0.16, mat('#d7c9cc', 0.4, { emissive: '#000000' }));
// Finished cotton candy waits in a holder at the front of the counter.
mesh(cylGeo, CM.steel, cottonMachine, 1.25, 2.05, 1.0, 0.36, 0.2, 0.36);
const ccTray = new THREE.Group(); ccTray.position.set(1.25, 2.0, 1.0); cottonMachine.add(ccTray);
const ccBar = progressBar(cottonMachine, 3.95, 1.3, '#ff9fc2');
const cottonForSale = machineForSale(-9.6, 'COTTON CANDY MACHINE', Econ.UPGRADES.cottonMachine.price, '#e0457d', -31.6, Math.PI);
candy.solid(-9.6, -31.6, 4.2, 3.0);
interactables.push({
  ...candy.toWorld(-9.6, -34.6), r: 2.9,
  prompt() {
    const price = Econ.UPGRADES.cottonMachine.price;
    if (!state.owned.cottonMachine) return state.coins >= price ? { ok: true, text: `Buy the Cotton Candy Machine — $${price}` } : { ok: false, text: `Cotton Candy Machine — $${price} (you have $${state.coins})` };
    const c = state.cotton;
    if (c.state === 'running') return { ok: false, text: `Spinning cotton candy… ${Math.round(Econ.cottonProgress(state) * 100)}%` };
    if (c.state === 'ready') return Econ.spaceLeft(state) > 0 ? { ok: true, text: 'Collect your cotton candy' } : { ok: false, text: 'Your bag is full — make room to collect' };
    if (state.inv.sugar < 1 && !Econ.colorsCarried(state).length) return { ok: false, text: 'Cotton Candy Machine — needs 1 sugar and 1 food coloring' };
    if (state.inv.sugar < 1) return { ok: false, text: 'Cotton Candy Machine — needs 1 sugar' };
    if (!Econ.colorsCarried(state).length) return { ok: false, text: 'Cotton Candy Machine — needs 1 food coloring' };
    return { ok: true, text: 'Spin cotton candy  ·  choose a color' };
  },
  use() {
    if (!state.owned.cottonMachine) {
      const r = Econ.buyUpgrade(state, 'cottonMachine'); if (!r.ok) return fail(r.reason);
      SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.cottonMachine.price); notice(`🎒 Your bag now holds ${Econ.bagSize(state)} things!`);
      toast('You bought the Cotton Candy Machine!', 'good');
      notice(`Cotton candy: bring 1 sugar and 1 food coloring to the machine. Sell it from the cotton candy stand on a table in your shop ($${Econ.UPGRADES.cottonCart.price}).`);
      return changed();
    }
    if (state.cotton.state === 'ready') {
      const r = Econ.collectCotton(state); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); toast(state.owned.cottonCart ? 'Got a cotton candy! Put it on the cotton candy stand in your shop.' : 'Got a cotton candy! Buy the cotton candy stand in your shop to sell it.', 'good');
      return changed();
    }
    openPicker('cotton');
  },
});
let cottonClock = 0, ccTrayColor = null;
function animateCotton(dt) {
  const owned = !!state.owned.cottonMachine, c = state.cotton, running = c.state === 'running', ready = c.state === 'ready';
  cottonMachine.visible = owned; cottonForSale.visible = !owned;
  if (!owned) return;
  cottonClock += dt;
  const p = Econ.cottonProgress(state), hex = flossHex(c.color ?? 'colorRed');
  CM.floss.color.set(hex); CM.floss.emissive.set(hex);
  spinner.rotation.y += dt * (running ? 22 : 0.3);
  CM.heat.emissiveIntensity = running ? 1.2 + Math.sin(cottonClock * 9) * 0.3 : 0;
  flossRing.visible = running; flossRing.rotation.z += dt * 6; flossRing.scale.set(0.5 + p * 0.6, 0.5 + p * 0.6, 0.4 + p * 0.9);
  wisps.forEach((w, i) => { w.visible = running; w.rotation.z += dt * (8 + i * 1.5) * (i % 2 ? 1 : -1); });
  twirl.visible = running;
  if (running) { // the cone circles the bowl, tilted, spinning on its own stick as the floss builds up
    const a = cottonClock * 1.8;
    twirl.position.set(Math.cos(a) * 0.45, 2.45, Math.sin(a) * 0.45); twirl.rotation.set(0, -a, 0.5);
    twirlCone.rotation.y += dt * 9; twirlFloss.scale.setScalar(0.15 + p * 0.85);
  }
  ccTopper.rotation.y += dt * 0.6; ccTopper.position.y = 5.95 + Math.sin(cottonClock * 1.5) * 0.06;
  ccChase.forEach((l, i) => { l.material.emissiveIntensity = (running ? 1.4 : 0.35) * (Math.floor(cottonClock * (running ? 12 : 3)) % ccChase.length === i ? 1 : 0.25); });
  ccBar.g.visible = running; ccBar.set(p);
  ccLight.material.emissive.set(running ? (Math.sin(cottonClock * 8) > 0 ? '#ff6fa3' : '#7a2a4a') : ready ? '#ffbf3a' : '#000000');
  ccTray.visible = ready;
  if (ready && ccTrayColor !== c.color) { ccTrayColor = c.color; ccTray.clear(); ccTray.add(makeCottonCandy(c.color ?? 'colorRed', 0.9)); }
}

// ---------------------------------------------------------------------------
// Marshmallow Rocket Machine (by the bakery doorway, $40). A launch pad: a mixer whips sugar
// and gelatin into fluffy marshmallow, a pipe carries it to a glass launch tube where the
// rocket takes shape, the gantry's countdown lights climb, and when it's done the rocket
// lifts off and hovers on a little flame. 1 gelatin + 1 sugar = 1 marshmallow rocket.
// ---------------------------------------------------------------------------
const RM = {
  navy: mat('#34406b', 0.55), yellow: mat('#ffd166', 0.45), white: mat('#fff7fb', 0.45), red: mat('#ef5a6f', 0.45), pink: mat('#ff8fb6', 0.45),
  steel: mat('#dfe6ea', 0.2, { metalness: 0.85 }), cream: mat('#fffaf2', 0.95),
  glass: mat('#eaf7ff', 0.05, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  puff: mat('#ffffff', 0.95, { transparent: true, opacity: 0.7, depthWrite: false }),
};
const rocketMachine = new THREE.Group(); rocketMachine.position.set(9.6, 0.3, -31.6); rocketMachine.rotation.y = Math.PI; candy.g.add(rocketMachine);
mesh(cylGeo, RM.navy, rocketMachine, 0, 0.2, 0, 4.2, 0.4, 3.2);                          // launch pad
for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; cube(rocketMachine, Math.sin(a) * 2.0, 0.41, Math.cos(a) * 1.52, 0.3, 0.02, 0.14, k % 2 ? RM.yellow : RM.navy, false).rotation.y = a; }
for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; mesh(new THREE.OctahedronGeometry(0.12), RM.yellow, rocketMachine, Math.sin(a) * 1.2, 0.43, Math.cos(a) * 0.95, 1, 0.3, 1, false); }
// Mixer: a glass bowl of whipped marshmallow with a spinning whisk.
mesh(cylGeo, RM.white, rocketMachine, -1.2, 1.1, 0.25, 0.7, 1.4, 0.7);
mesh(new THREE.CylinderGeometry(0.72, 0.48, 0.7, 32, 1, true), RM.glass, rocketMachine, -1.2, 2.15, 0.25, 1, 1, 1, false);
mesh(cylGeo, RM.steel, rocketMachine, -1.2, 1.82, 0.25, 0.98, 0.06, 0.98, false);
const cream = ball(rocketMachine, -1.2, 2.1, 0.25, 0.55, 0.28, 0.55, RM.cream);
mesh(cylGeo, RM.pink, rocketMachine, -1.95, 2.3, 0.25, 0.3, 2.4, 0.3);                   // mixer column
cube(rocketMachine, -1.45, 3.45, 0.25, 1.3, 0.42, 0.55, RM.pink);                         // mixer head
const whisk = new THREE.Group(); whisk.position.set(-1.2, 2.25, 0.25); rocketMachine.add(whisk);
mesh(cylGeo, RM.steel, whisk, 0, 0.6, 0, 0.06, 1.0, 0.06, false);
for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.22, 0.015, 4, 20), RM.steel, whisk, 0, 0.05, 0, 0.7, 1.3, 1, false).rotation.y = k * Math.PI / 4;
// Glass launch tube, with the rocket that forms inside it.
const TUBE = { x: 0.55, z: 0 };
mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.4, 28, 1, true), RM.glass, rocketMachine, TUBE.x, 1.6, TUBE.z, 1, 1, 1, false);
for (const y of [0.42, 2.8]) mesh(new THREE.TorusGeometry(0.47, 0.06, 8, 32), RM.steel, rocketMachine, TUBE.x, y, TUBE.z).rotation.x = Math.PI / 2;
const forming = makeRocket(1.05); forming.position.set(TUBE.x, 0.45, TUBE.z); rocketMachine.add(forming);
// Pipe from the mixer to the top of the tube, with blobs of marshmallow travelling along it.
const pipeCurve = new THREE.CatmullRomCurve3([V3(-1.2, 3.25, 0.25), V3(-0.7, 3.75, 0.2), V3(0.1, 3.55, 0.1), V3(TUBE.x, 3.0, TUBE.z)]);
mesh(new THREE.TubeGeometry(pipeCurve, 30, 0.09, 8, false), RM.pink, rocketMachine, 0, 0, 0);
const blobs = Array.from({ length: 4 }, () => ball(rocketMachine, 0, 0, 0, 0.1, 0.1, 0.1, RM.cream));
// Launch gantry with countdown lights and a beacon.
for (const dz of [-0.35, 0.35]) mesh(cylGeo, RM.red, rocketMachine, 1.75, 2.45, dz, 0.16, 4.1, 0.16);
mesh(cylGeo, RM.pink, rocketMachine, -1.95, 4.0, 0.25, 0.16, 1.0, 0.16);                    // sign supports
for (let i = 0; i < 6; i++) cube(rocketMachine, 1.75, 0.8 + i * 0.6, 0, 0.08, 0.08, 0.98, RM.red, false).rotation.x = i % 2 ? 0.55 : -0.55;
for (const y of [1.3, 2.4]) cube(rocketMachine, 1.25, y, 0, 0.9, 0.1, 0.12, RM.red);
const countdown = Array.from({ length: 5 }, (_, i) => ball(rocketMachine, 1.75, 1.0 + i * 0.6, 0.5, 0.11, 0.11, 0.11, mat('#9aa3ab', 0.4, { emissive: '#000000' })));
const beacon = ball(rocketMachine, 1.55, 5.5, 0, 0.18, 0.18, 0.18, mat('#ffffff', 0.4, { emissive: '#000000' }));
// Sign across the top, and a control panel with a big red button out front.
cube(rocketMachine, -0.1, 4.85, 0.1, 4.1, 0.75, 0.12, RM.navy);
label(rocketMachine, 'ROCKET MALLOWS', -0.1, 4.85, 0.17, 3.6, 0.58, null, '#ffd166', 900);
for (let k = 0; k < 6; k++) mesh(new THREE.OctahedronGeometry(0.07), RM.yellow, rocketMachine, -1.85 + k * 0.6, 5.34, 0.12, 1, 1, 0.4, false);
cube(rocketMachine, 0.2, 0.75, 1.4, 1.5, 0.7, 0.45, RM.white);
const bigButton = mesh(cylGeo, RM.red, rocketMachine, -0.15, 1.12, 1.4, 0.32, 0.12, 0.32);
for (const x of [0.4, 0.75]) mesh(cylGeo, RM.yellow, rocketMachine, x, 0.9, 1.63, 0.18, 0.04, 0.18, false).rotation.x = Math.PI / 2;
// Smoke puffs that billow round the base while it works and at lift-off.
const smoke = Array.from({ length: 7 }, () => ball(rocketMachine, 0, 0, 0, 0.2, 0.2, 0.2, RM.puff));
const rmBar = progressBar(rocketMachine, 6.0, 0.4, '#ffd166');
const rocketForSale = machineForSale(9.6, 'MARSHMALLOW ROCKET MACHINE', Econ.UPGRADES.rocketMachine.price, '#34406b', -31.6, Math.PI);
candy.solid(9.6, -31.6, 4.4, 3.4);
interactables.push({
  ...candy.toWorld(9.6, -34.6), r: 2.9,
  prompt() {
    const price = Econ.UPGRADES.rocketMachine.price;
    if (!state.owned.rocketMachine) return state.coins >= price ? { ok: true, text: `Buy the Marshmallow Rocket Machine — $${price}` } : { ok: false, text: `Marshmallow Rocket Machine — $${price} (you have $${state.coins})` };
    const r = state.rocket;
    if (r.state === 'running') return { ok: false, text: `Building a marshmallow rocket… ${Math.round(Econ.rocketProgress(state) * 100)}%` };
    if (r.state === 'ready') return Econ.spaceLeft(state) > 0 ? { ok: true, text: 'Catch your marshmallow rocket' } : { ok: false, text: 'Your bag is full — make room to collect' };
    const missing = Econ.missingFor(state, 'marshmallow');
    if (missing.length) return { ok: false, text: `Marshmallow Rocket Machine — needs ${missing.join(' and ')}` };
    return { ok: true, text: 'Make a marshmallow rocket  ·  1 gelatin + 1 sugar' };
  },
  use() {
    if (!state.owned.rocketMachine) {
      const r = Econ.buyUpgrade(state, 'rocketMachine'); if (!r.ok) return fail(r.reason);
      SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.rocketMachine.price); notice(`🎒 Your bag now holds ${Econ.bagSize(state)} things!`);
      toast('You bought the Marshmallow Rocket Machine!', 'good');
      notice(`Marshmallow rockets: bring 1 gelatin and 1 sugar to the machine. Sell them from the rocket launch display on a table in your shop ($${Econ.UPGRADES.rocketPad.price}).`);
      return changed();
    }
    if (state.rocket.state === 'ready') {
      const r = Econ.collectRocket(state); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); toast(state.owned.rocketPad ? 'Got a marshmallow rocket! Put it on the rocket display in your shop.' : 'Got a marshmallow rocket! Buy the rocket launch display in your shop to sell it.', 'good');
      return changed();
    }
    const r = Econ.startRocket(state); if (!r.ok) return fail(r.reason);
    SOUNDS.machineStart(); changed();
    toast(`Whipping up a marshmallow rocket… watch the countdown! Ready in ${Econ.RECIPES.marshmallow.seconds} seconds`);
  },
});
let rocketClock = 0, liftT = 0;
function animateRocket(dt) {
  const owned = !!state.owned.rocketMachine, r = state.rocket, running = r.state === 'running', ready = r.state === 'ready';
  rocketMachine.visible = owned; rocketForSale.visible = !owned;
  if (!owned) return;
  rocketClock += dt;
  const p = Econ.rocketProgress(state);
  whisk.rotation.y += dt * (running ? 14 : 0);
  cream.scale.set(0.45 + (running ? Math.sin(rocketClock * 7) * 0.04 : 0), running ? 0.3 + Math.sin(rocketClock * 5) * 0.05 : 0.22, 0.45);
  cream.rotation.y += dt * (running ? 3 : 0);
  blobs.forEach((b, i) => { b.visible = running; if (running) b.position.copy(pipeCurve.getPoint((rocketClock * 0.5 + i / blobs.length) % 1)); });
  // The rocket grows in the tube while it's made, then lifts off and hovers once it's ready.
  liftT = ready ? Math.min(1, liftT + dt * 0.8) : 0;
  forming.visible = running || ready;
  const flame = forming.getObjectByName('flame');
  if (running) { forming.position.y = 0.45; forming.scale.set(1.05 * (0.6 + p * 0.4), 1.05 * Math.max(0.08, p), 1.05 * (0.6 + p * 0.4)); forming.rotation.y += dt * 0.8; flame.visible = false; }
  if (ready) {
    const ease = 1 - Math.pow(1 - liftT, 3);
    forming.scale.setScalar(1.05); forming.position.y = 0.45 + ease * 2.75 + Math.sin(rocketClock * 2.5) * 0.06 * ease;
    flame.visible = true; flame.scale.set(1, 0.7 + Math.random() * 0.6, 1);
  }
  countdown.forEach((l, i) => l.material.emissive.set(running ? (p * 5 > i ? '#ffd166' : '#2a2a2a') : ready ? (Math.sin(rocketClock * 6) > 0 ? '#5fe0c4' : '#1f6b5c') : '#000000'));
  beacon.material.emissive.set(running ? (Math.sin(rocketClock * 7) > 0 ? '#ff4d4d' : '#4a1010') : ready ? '#ffbf3a' : '#000000');
  bigButton.position.y = running && Math.sin(rocketClock * 4) > 0.8 ? 1.07 : 1.12;
  const puffing = running || (ready && liftT < 1);
  smoke.forEach((s, i) => {
    const t = (rocketClock * 0.6 + i / smoke.length) % 1, a = i * 2.4;
    s.visible = puffing;
    s.position.set(TUBE.x + Math.cos(a) * (0.5 + t * 0.6), 0.5 + t * 0.9, TUBE.z + Math.sin(a) * (0.5 + t * 0.6));
    s.scale.setScalar(0.12 + t * 0.3); s.material.opacity = 0.7 * (1 - t);
  });
  rmBar.g.visible = running; rmBar.set(p);
}

// ---------------------------------------------------------------------------
// The cotton candy stand and the rocket launch display sit on the two spare tables on the
// left of the shop (opposite the gummy shelf). Their "for sale" signs only appear once you
// own the matching machine, so it's clear which table to buy next.
// ---------------------------------------------------------------------------
const TABLE_TOP = 0.3 + SCALE.table;
const CART_AT = { x: -9, z: -9 }, PAD_AT = { x: -9, z: -18.5 };
function tableForSale(at, title, price, color) {
  const g = new THREE.Group(); g.position.set(at.x, TABLE_TOP, at.z); candy.g.add(g);
  mesh(cylGeo, M.dark, g, 0, 0.5, 0, 0.08, 1.0, 0.08);
  label(g, title, 0, 1.25, 0.05, 2.8, 0.4, '#fff8ec', '#c2456b');
  label(g, `$${price}`, 0, 0.82, 0.05, 1.0, 0.42, color, '#ffffff');
  return g;
}
// Cotton candy stand: a candy-striped box with a rack of six cones and a little umbrella.
const cart = new THREE.Group(); cart.position.set(CART_AT.x, TABLE_TOP, CART_AT.z); candy.g.add(cart);
cube(cart, 0, 0.25, 0, 3.9, 0.5, 1.6, CM.white);
for (let i = -4; i <= 4; i++) for (const z of [-0.81, 0.81]) cube(cart, i * 0.45, 0.25, z, 0.2, 0.5, 0.02, CM.red, false);
cube(cart, 0, 0.52, 0, 4.0, 0.06, 1.7, CM.red);
const CART_SLOTS = [0.38, -0.38].flatMap(z => [-1.25, 0, 1.25].map(x => ({ x, z }))); // front row fills first
for (const s of CART_SLOTS) mesh(cylGeo, CM.white, cart, s.x, 0.56, s.z, 0.32, 0.03, 0.32, false);
const cartSeats = CART_SLOTS.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0.4, s.z); cart.add(g); g.userData.shown = null; return g; });
stripes(cart, -1.9, 0.55, -0.7, 6, 0.36, 0.1, CM.red, CM.white);
const umbrella = new THREE.Group(); umbrella.position.set(-1.9, 0, -0.7); cart.add(umbrella);
canopy(umbrella, 2.95, 1.15, 0.5, 8, CM.white, CM.red);
ball(umbrella, 0, 3.24, 0, 0.09, 0.09, 0.09, CM.red);
cube(cart, 0.6, 1.75, -0.78, 3.0, 0.5, 0.08, CM.white);
for (const x of [-0.8, 2.0]) stripes(cart, x, 0.55, -0.78, 3, 0.4, 0.08, CM.red, CM.white);
label(cart, `COTTON CANDY · $${Econ.ITEMS.cottonCandy.sellPrice}`, 0.6, 1.75, -0.73, 2.8, 0.42, null, '#e0457d', 900);
const cartForSale = tableForSale(CART_AT, 'COTTON CANDY STAND', Econ.UPGRADES.cottonCart.price, '#e0457d');
// Rocket launch display: a starry launch pad with six rockets on pedestals and a gantry sign.
const pad = new THREE.Group(); pad.position.set(PAD_AT.x, TABLE_TOP, PAD_AT.z); candy.g.add(pad);
cube(pad, 0, 0.12, 0, 4.0, 0.24, 1.9, RM.navy);
for (let k = 0; k < 14; k++) for (const z of [-0.96, 0.96]) cube(pad, -1.86 + k * 0.286, 0.12, z, 0.14, 0.24, 0.02, k % 2 ? RM.yellow : RM.navy, false);
for (let k = 0; k < 6; k++) mesh(new THREE.OctahedronGeometry(0.06), RM.yellow, pad, -1.7 + k * 0.68, 0.25, (k % 2 ? 0.75 : -0.75), 1, 0.3, 1, false);
const PAD_SLOTS = [0.42, -0.42].flatMap(z => [-1.25, 0, 1.25].map(x => ({ x, z }))); // front row fills first
for (const s of PAD_SLOTS) mesh(cylGeo, RM.steel, pad, s.x, 0.3, s.z, 0.5, 0.12, 0.5);
const padSeats = PAD_SLOTS.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0.36, s.z); pad.add(g); g.userData.shown = null; return g; });
for (const x of [-1.9, 1.9]) mesh(cylGeo, RM.red, pad, x, 1.15, -0.85, 0.12, 2.1, 0.12);
for (let i = 0; i < 3; i++) cube(pad, 1.9, 0.5 + i * 0.55, -0.85, 0.06, 0.06, 0.5, RM.red, false).rotation.x = i % 2 ? 0.6 : -0.6;
cube(pad, 0, 1.95, -0.85, 3.9, 0.55, 0.1, RM.navy);
label(pad, `ROCKETS · $${Econ.ITEMS.marshmallow.sellPrice}`, 0, 1.95, -0.79, 3.4, 0.46, null, '#ffd166', 900);
const padBeacon = ball(pad, 1.9, 2.35, -0.85, 0.13, 0.13, 0.13, mat('#ffffff', 0.4, { emissive: '#000000' }));
const padLights = Array.from({ length: 12 }, (_, i) => ball(pad, -1.95 + (i % 6) * 0.78, 0.26, i < 6 ? 0.9 : -0.9, 0.05, 0.05, 0.05, mat('#ffffff', 0.4, { emissive: '#ffd166', emissiveIntensity: 0.2 })));
const padForSale = tableForSale(PAD_AT, 'ROCKET LAUNCH DISPLAY', Econ.UPGRADES.rocketPad.price, '#34406b');
const tableStand = (at, id, machine, item, label1, place, list, slots) => interactables.push({
  ...candy.toWorld(at.x, at.z), r: 3.5,
  when: () => !!(state.owned[machine] || state.owned[id]),
  prompt() {
    const price = Econ.UPGRADES[id].price, n = list().length, max = Econ.RULES[slots], sell = Econ.ITEMS[item].sellPrice, have = state.inv[item];
    if (!state.owned[id]) return state.coins >= price ? { ok: true, text: `Buy a ${Econ.UPGRADES[id].name} — $${price}` } : { ok: false, text: `${label1} — $${price} (you have $${state.coins})` };
    if (have > 0 && n < max) return { ok: true, text: `Put out ${Math.min(max - n, have)} ${Econ.ITEMS[item].name.toLowerCase()}${Math.min(max - n, have) > 1 && item === 'marshmallow' ? 's' : ''} — $${sell} each  ·  ${n}/${max}` };
    if (have > 0) return { ok: false, text: `The ${Econ.UPGRADES[id].name} is full — wait for customers` };
    if (n && !DN.isOpen(state.clock)) return { ok: false, text: `${n} out  ·  the shop is closed until morning` };
    if (n) return { ok: false, text: `${n} out  ·  ${list().some(d => d.customer) ? 'a customer is on the way!' : `next customer in about ${Math.ceil(Math.min(...list().map(d => d.sellIn)))}s`}` };
    return { ok: false, text: `${label1} — make ${Econ.ITEMS[item].plural.toLowerCase()} in the bakery to sell here` };
  },
  use() {
    if (!state.owned[id]) {
      const r = Econ.buyUpgrade(state, id); if (!r.ok) return fail(r.reason);
      SOUNDS.place(); floatCoins(-Econ.UPGRADES[id].price); toast(`Your ${Econ.UPGRADES[id].name} is ready!`, 'good');
      return changed();
    }
    const r = place(state); if (!r.ok) return fail(r.reason);
    SOUNDS.place(); toast(`${r.n} out! Customers will come by over the next couple of minutes.`, 'good'); changed();
  },
});
tableStand(CART_AT, 'cottonCart', 'cottonMachine', 'cottonCandy', 'Cotton candy stand', Econ.placeCotton, () => state.cottonDisplay, 'cottonSlots');
tableStand(PAD_AT, 'rocketPad', 'rocketMachine', 'marshmallow', 'Rocket launch display', Econ.placeRockets, () => state.rocketDisplay, 'rocketSlots');
let frontClock = 0;
function syncFrontDisplays(dt = 0) {
  frontClock += dt;
  cart.visible = !!state.owned.cottonCart; cartForSale.visible = !state.owned.cottonCart && !!state.owned.cottonMachine;
  pad.visible = !!state.owned.rocketPad; padForSale.visible = !state.owned.rocketPad && !!state.owned.rocketMachine;
  cartSeats.forEach((g, i) => {
    const key = state.cottonDisplay[i]?.color ?? null;
    if (g.userData.shown !== key) { g.userData.shown = key; g.clear(); if (key) g.add(makeCottonCandy(key, 1.0)); }
  });
  padSeats.forEach((g, i) => {
    const key = state.rocketDisplay[i] ? 'r' : null;
    if (g.userData.shown !== key) { g.userData.shown = key; g.clear(); if (key) g.add(makeRocket(1.05)); }
  });
  umbrella.rotation.y += dt * 0.25;
  padBeacon.material.emissive.set(Math.sin(frontClock * 3) > 0.3 ? '#ff4d4d' : '#3a0d0d');
  padLights.forEach((l, i) => { l.material.emissiveIntensity = Math.floor(frontClock * 6) % padLights.length === i ? 1.3 : 0.25; });
}

// The gummy bear shelf sits on the spare display table near a lollipop stand ($20).
const gummyShelf = new THREE.Group(); gummyShelf.position.set(9, 1.4, -18.5); candy.g.add(gummyShelf);
cube(gummyShelf, 0, 0.12, 0.25, 3.9, 0.24, 1.2, GM.white); cube(gummyShelf, 0, 0.36, -0.45, 3.9, 0.48, 0.8, GM.white);
for (let i = 0; i < 8; i++) cube(gummyShelf, -1.7 + i * 0.49, 0.12, 0.86, 0.24, 0.25, 0.02, M.pink, false);
mesh(cylGeo, GM.pink, gummyShelf, -1.85, 0.75, -0.75, 0.1, 1.5, 0.1); mesh(cylGeo, GM.pink, gummyShelf, 1.85, 0.75, -0.75, 0.1, 1.5, 0.1);
cube(gummyShelf, 0, 1.45, -0.75, 3.9, 0.5, 0.08, M.white);
label(gummyShelf, `GUMMY BEARS · $${Econ.ITEMS.gummyBag.sellPrice}`, 0, 1.45, -0.7, 3.6, 0.45, null, '#c2456b', 900);
const GUMMY_SLOTS = [[-0.9, 0.24, 0.3], [0.9, 0.24, 0.3], [-0.9, 0.6, -0.45], [0.9, 0.6, -0.45]];
const gummySlotGroups = GUMMY_SLOTS.map(([x, y, z]) => { const g = new THREE.Group(); g.position.set(x, y, z); gummyShelf.add(g); g.userData.shown = null; return g; });
const shelfForSale = new THREE.Group(); shelfForSale.position.set(9, 1.4, -18.5); candy.g.add(shelfForSale);
mesh(cylGeo, M.dark, shelfForSale, 0, 0.5, 0, 0.08, 1.0, 0.08);
label(shelfForSale, 'GUMMY BEAR SHELF', 0, 1.25, 0.05, 2.4, 0.4, '#fff8ec', '#c2456b');
label(shelfForSale, `$${Econ.UPGRADES.gummyShelf.price}`, 0, 0.82, 0.05, 1.0, 0.42, '#e86a92', '#ffffff');
interactables.push({
  ...candy.toWorld(9, -18.5), r: 3.5,
  when: () => !!(state.owned.gummyMachine || state.owned.gummyShelf),
  prompt() {
    const price = Econ.UPGRADES.gummyShelf.price;
    if (!state.owned.gummyShelf) return state.coins >= price ? { ok: true, text: `Buy a gummy bear shelf — $${price}` } : { ok: false, text: `Gummy bear shelf — $${price} (you have $${state.coins})` };
    const n = state.gummyDisplay.length, max = Econ.RULES.gummySlots, sell = Econ.ITEMS.gummyBag.sellPrice;
    if (state.inv.gummyBag > 0 && n < max) return { ok: true, text: `Put out a bag of gummy bears — sells for $${sell}  ·  ${n}/${max}` };
    if (state.inv.gummyBag > 0) return { ok: false, text: 'The gummy shelf is full — wait for a customer' };
    if (n && !DN.isOpen(state.clock)) return { ok: false, text: `${n} on the shelf  ·  the shop is closed until morning` };
    if (n) return { ok: false, text: `${n} bag${n === 1 ? '' : 's'} on the shelf  ·  ${state.gummyDisplay.some(d => d.customer) ? 'a customer is on the way!' : `a customer comes in about ${Math.ceil(Math.min(...state.gummyDisplay.map(d => d.sellIn)))}s`}` };
    return { ok: false, text: 'Gummy shelf — make gummy bears in the bakery to sell here' };
  },
  use() {
    if (!state.owned.gummyShelf) {
      const r = Econ.buyUpgrade(state, 'gummyShelf'); if (!r.ok) return fail(r.reason);
      SOUNDS.place(); floatCoins(-Econ.UPGRADES.gummyShelf.price); toast('Your gummy bear shelf is ready for bags of gummy bears!', 'good');
      return changed();
    }
    const r = Econ.placeGummy(state); if (!r.ok) return fail(r.reason);
    SOUNDS.place(); toast('Gummy bears are out! A customer will come by in a minute or two.', 'good'); changed();
  },
});
function syncGummyShelf() {
  const owned = state.owned.gummyShelf;
  gummyShelf.visible = owned; shelfForSale.visible = !owned && !!state.owned.gummyMachine;
  gummySlotGroups.forEach((g, i) => {
    const entry = state.gummyDisplay[i], key = entry ? entry.colors.join() : null;
    if (g.userData.shown === key) return;
    g.userData.shown = key; while (g.children.length) g.remove(g.children[0]);
    if (entry) g.add(gummyBagModel(entry.colors, 1.1));
  });
}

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
  checkout: [{ x: -4.5, z: -48.4 }, { x: 2, z: -50.8 }, candy.toWorld(7.2, -5.4), candy.toWorld(7.2, -9.4), candy.toWorld(14.4, -9.3)],
  gummyCheckout: [candy.toWorld(7.2, -12), candy.toWorld(7.2, -9.4), candy.toWorld(14.4, -9.3)],
  lollyCheckout: [candy.toWorld(7.2, -9.4), candy.toWorld(14.4, -9.3)],
  // From the cotton candy stand or the rocket display on the left, across to the register.
  cottonCheckout: [candy.toWorld(-5.5, -11.2), candy.toWorld(-2.5, -8), candy.toWorld(3, -6.5), candy.toWorld(7.2, -6.5), candy.toWorld(7.2, -9.4), candy.toWorld(14.4, -9.3)],
  rocketCheckout: [candy.toWorld(-3, -16.5), candy.toWorld(-2.5, -8), candy.toWorld(3, -6.5), candy.toWorld(7.2, -6.5), candy.toWorld(7.2, -9.4), candy.toWorld(14.4, -9.3)],
  home: home => [candy.toWorld(7.2, -9.4), candy.toWorld(7.2, -5.4), { x: 3, z: -49 }, { x: 0, z: -46.5 }, ...routeFromHome(home).slice(0, -2).reverse()],
};
// Where customers stand to look at the display (front side, then the end), so several can browse at once.
const BROWSE_SPOTS = [
  { ...candy.toWorld(-5.8, -4.4), face: -Math.PI / 2 },
  { ...candy.toWorld(-7.9, -2.6), face: Math.PI },
  { ...candy.toWorld(-10.2, -2.6), face: Math.PI },
];
// ...and around the gummy shelf.
const GUMMY_SPOTS = [
  { ...candy.toWorld(9, -16.4), face: Math.PI },
  { ...candy.toWorld(6.2, -18.5), face: Math.PI / 2 },
];
// ...and at each lollipop stand.
const LOLLY_SPOTS = [
  [{ ...candy.toWorld(5.4, -11.3), face: Math.PI }, { ...candy.toWorld(3.5, -13.2), face: Math.PI / 2 }],
  [{ ...candy.toWorld(-5.4, -11.9), face: Math.PI }, { ...candy.toWorld(-3.5, -13.8), face: -Math.PI / 2 }],
];
// ...and at the cotton candy stand and the rocket display (some spots need a detour round the furniture).
const COTTON_SPOTS = [{ ...candy.toWorld(-6.2, -9), face: -Math.PI / 2 }, { ...candy.toWorld(-9, -11.2), face: 0, via: [candy.toWorld(-5.5, -11.2)] }];
const ROCKET_SPOTS = [{ ...candy.toWorld(-9, -16.4), face: Math.PI }, { ...candy.toWorld(-6.2, -18.5), face: -Math.PI / 2, via: [candy.toWorld(-2.5, -16)] }];
const spotsFor = entry => entry.kind === 'cotton' ? COTTON_SPOTS : entry.kind === 'rocket' ? ROCKET_SPOTS : entry.kind === 'gummy' ? GUMMY_SPOTS : entry.kind === 'lolly' ? LOLLY_SPOTS[entry.stand] : entry.kind === 'gumball' ? GUM_BROWSE[entry.machine] : BROWSE_SPOTS;
const allEntries = () => [...state.display, ...state.gummyDisplay, ...state.lollyDisplay, ...state.cottonDisplay, ...state.rocketDisplay, ...gumEntries.filter(e => state.owned[`gumball${e.machine}`] && state.gumball[e.machine] > 0)];
const pathLength = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);
const travelTime = (home, entry) => pathLength([...routeFromHome(home), spotsFor(entry)[0]]) / CUSTOMER_SPEED + 1.5; // arrive right as the sale is due
// Customers get a random look from the same options the player chooses from.
const customers = [];
let lastSpawn = -99, gameTime = 0;
// Townsfolk take ~50 ms each to build, which shows up as a stutter when someone appears.
// So a pool of them is built while the title or pause menu is up, and walkers who go home
// are put back in the pool instead of being thrown away.
const charPool = [], POOL_SIZE = 14;
function buildPooled() {
  const ch = makeCharacter(nextLook());
  ch.root.traverse(o => { if (o.material?.map) renderer.initTexture(o.material.map); }); // upload now, not on first sight
  charPool.push(ch);
}
function takeCharacter() {
  const ch = charPool.pop() ?? makeCharacter(nextLook());
  ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.visible = true;
  ch.model.position.set(0, 0, 0); ch.model.rotation.set(0, 0, 0); ch.model.scale.set(1, 1, 1);
  for (const l of ch.limbs ?? []) l.rotation.x = 0;
  if (ch.hand) ch.hand.visible = false;
  return ch;
}
function recycleCharacter(c) {
  world.remove(c.root);
  if (c.carry) { c.carry.parent?.remove(c.carry); c.carry = null; }
  if (c.ch && charPool.length < POOL_SIZE + 6) charPool.push(c.ch);
}
(function fillPool() { // keep topping the pool up whenever a menu is open (or before play starts)
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 300 }) : f => setTimeout(f, 30);
  idle(() => { if (charPool.length < POOL_SIZE && (menus.active || pickerOpen)) buildPooled(); setTimeout(fillPool, charPool.length < POOL_SIZE ? 0 : 1000); });
})();
function spawnCustomer(entry) {
  const ch = takeCharacter();
  const inPath = routeFromHome(entry.home);
  ch.root.position.set(inPath[0].x, 0, inPath[0].z); world.add(ch.root);
  const browse = pickBrowse(entry);
  const c = { ...ch, ch, entry, home: entry.home, browse, inPath, path: [...inPath.slice(1), ...(browse.via ?? []), browse], phase: 'arriving', wait: 0 };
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
  p.y = THREE.MathUtils.damp(p.y, groundAt(p.x, p.z, p.y), 20, dt);
  return c.path.length === 0;
}
// When the candy shop closes, anyone still outside on their way in turns around and heads home.
function turnAwayAtClosing(c) {
  if (DN.isOpen(state.clock) || insideCandy(c.root)) return;
  if (c.kind === 'stroller') {
    if (c.phase !== 'walk' || !(c.goal === 'SHOP_IN' || String(c.goal).startsWith('SI_'))) return;
    c.plan = []; c.goal = c.home.node; c.path = town.route(c.at, c.goal);
    if (!c.path.length) { removeWalker(c); c.gone = true; }
    return;
  }
  if (c.phase !== 'arriving' || !c.inPath) return;
  const at = c.inPath.indexOf(c.path[0]), next = at < 0 ? c.inPath.length : at; // the route point they're heading to
  c.entry.customer = null; c.entry = null;
  c.phase = 'leaving'; c.path = c.inPath.slice(0, Math.max(1, next)).reverse();
}
function stepCustomer(c, dt) {
  turnAwayAtClosing(c);
  if (c.kind === 'flowerBuyer') return stepFlowerBuyer(c, dt);
  if (c.kind === 'rider') return stepRider(c, dt);
  if (c.kind === 'churchgoer') return stepChurchgoer(c, dt);
  if (c.hurt) return hurtPose(c, dt); // waiting for the mayor's help
  if (c.kind === 'stroller') return stepStroller(c, dt);
  if (!walk(c, dt, CUSTOMER_SPEED)) return;
  if (c.phase === 'arriving') { c.phase = 'browsing'; c.wait = 1.6; }
  else if (c.phase === 'browsing') {
    turnToward(c.model, c.browse.face, dt, 8);
    if ((c.wait -= dt) <= 0) {
      if (c.entry.kind === 'gumball') return buyGumball(c);
      Econ.takeFromDisplay(state, c.entry); changed();
      if (c.entry.kind === 'gummy') { c.carry = gummyBagModel(c.entry.colors, 0.7); c.carry.position.set(0.02, -0.95, 0.18); c.hand.parent.add(c.carry); }
      else if (c.entry.kind === 'lolly') { c.carry = makeLolly(c.entry.color, 0.6); c.carry.position.set(0.02, -1.0, 0.12); c.hand.parent.add(c.carry); }
      else if (c.entry.kind === 'cotton') { c.carry = makeCottonCandy(c.entry.color, 0.6); c.carry.position.set(0.02, -1.05, 0.12); c.hand.parent.add(c.carry); }
      else if (c.entry.kind === 'rocket') { c.carry = makeRocket(0.55); c.carry.position.set(0.02, -1.0, 0.14); c.hand.parent.add(c.carry); }
      else c.hand.visible = true;
      c.phase = 'toCheckout'; c.path = (c.entry.kind === 'cotton' ? route.cottonCheckout : c.entry.kind === 'rocket' ? route.rocketCheckout : c.entry.kind === 'gummy' ? route.gummyCheckout : c.entry.kind === 'lolly' ? route.lollyCheckout : route.checkout).slice();
    }
  } else if (c.phase === 'toCheckout') { c.phase = 'paying'; c.wait = 1.3; }
  else if (c.phase === 'paying') {
    turnToward(c.model, 0, dt, 8);
    if ((c.wait -= dt) <= 0) {
      const gummy = c.entry.kind === 'gummy', lolly = c.entry.kind === 'lolly', cotton = c.entry.kind === 'cotton', rocket = c.entry.kind === 'rocket';
      const price = gummy ? Econ.pay(state, 'gummyBag', c.entry.colors) : lolly ? Econ.pay(state, 'lollipop', c.entry) : cotton ? Econ.pay(state, 'cottonCandy', c.entry) : rocket ? Econ.pay(state, 'marshmallow') : Econ.pay(state);
      SOUNDS.sale(); // they keep what they bought in hand until they're home floatCoins(price); clerkWave();
      toast(`A customer bought ${gummy ? 'a bag of gummy bears' : lolly ? 'a lollipop' : cotton ? 'a cotton candy' : rocket ? 'a marshmallow rocket' : 'a chocolate bar'}! +$${price}`, 'good'); changed();
      c.phase = 'leaving'; c.path = route.home(c.home);
    }
  } else if (c.phase === 'leaving') { recycleCharacter(c); c.gone = true; }
}
// ---------------------------------------------------------------------------
// Townsfolk: in the morning people come out of their houses and stroll around downtown —
// the square, the park and gazebo, the shops — and sometimes pop into your candy shop.
// A stroller who finds a bar on your display buys it.
// ---------------------------------------------------------------------------
const town = buildTown(decor.homes);
const STROLL_SPEED = 3.4;
let morningCrowd = 0, crowdTimer = 0, ambientTimer = 15;
const pickBrowse = entry => {
  const spots = spotsFor(entry);
  const taken = new Set(customers.filter(o => o.phase === 'arriving' || o.phase === 'browsing').map(o => o.browse));
  return spots.find(b => !taken.has(b)) || spots[0];
};
// Every 5th to 10th person out and about is wearing a silly costume.
let costumeIn = 5 + Math.floor(Math.random() * 6);
function nextLook() {
  const look = randomLook();
  if (--costumeIn <= 0) { costumeIn = 5 + Math.floor(Math.random() * 6); look.costume = COSTUMES[Math.floor(Math.random() * COSTUMES.length)]; }
  return look;
}
function spawnStroller() {
  const home = decor.homes[Math.floor(Math.random() * decor.homes.length)];
  const ch = takeCharacter(), look = ch.look;
  ch.root.position.set(home.door.x, groundAt(home.door.x, home.door.z), home.door.z); world.add(ch.root);
  const c = { ...ch, ch, kind: 'stroller', home, at: home.node, plan: town.planOuting(Math.random, Math.min(0.85, 0.36 * Econ.salePace(state))), path: [], phase: 'walk', wait: 0 };
  // Now and then someone is out walking their dog (dogs wait outside, so no shop visits).
  if ((!look.costume || look.costume === 'none') && Math.random() < 0.22) {
    c.plan = c.plan.filter(stop => stop !== 'SHOP' && stop !== 'SS_LOOK');
    c.dog = makeDog(); c.dog.root.position.copy(ch.root.position); world.add(c.dog.root);
    c.dog.leash = makeLeash(); world.add(c.dog.leash);
  }
  nextLeg(c); customers.push(c);
}
function removeWalker(c) {
  recycleCharacter(c);
  if (c.dog) { world.remove(c.dog.root); world.remove(c.dog.leash); }
}
function nextLeg(c) {
  const stop = DN.isOpen(state.clock) ? c.plan.shift() : undefined;
  c.goal = stop === undefined ? c.home.node : stop === 'SHOP' ? 'SHOP_IN' : stop;
  c.path = town.route(c.at, c.goal); c.phase = 'walk';
  if (!c.path.length && c.goal !== c.at) c.goal = c.home.node;
}
function stepStroller(c, dt) {
  if (c.dog) stepDog(c.dog, c, dt, groundAt);
  if (c.phase === 'idle') {
    animateWalk(c, false, dt); turnToward(c.model, c.face, dt, 6);
    if ((c.wait -= dt) <= 0) nextLeg(c);
    return;
  }
  if (!walk(c, dt, STROLL_SPEED)) return;
  c.at = c.goal;
  if (c.goal === c.home.node) { removeWalker(c); c.gone = true; return; }
  if (c.goal === 'SHOP_IN') {
    const options = DN.isOpen(state.clock) ? allEntries().filter(d => !d.customer) : [];
    const entry = options[Math.floor(Math.random() * options.length)];
    if (entry) { // they spot some candy on display and decide to buy it
      Object.assign(c, { kind: 'buyer', entry, browse: pickBrowse(entry), phase: 'arriving' });
      entry.customer = c; entry.home = c.home; c.path = [...(c.browse.via ?? []), c.browse];
      return;
    }
    c.plan.unshift(Math.random() < 0.5 ? 'SI_BARRELS' : 'SI_LOLLI');
    return nextLeg(c);
  }
  const poi = POIS[c.goal];
  c.phase = 'idle'; c.face = poi?.face ?? c.model.rotation.y;
  c.wait = poi ? poi.wait[0] + Math.random() * (poi.wait[1] - poi.wait[0]) : 2;
}
// ---------------------------------------------------------------------------
// Penny, the shop employee: walks in from her house when the shop opens, minds the
// register while customers pay, and heads home at closing time.
// ---------------------------------------------------------------------------
const CLERK_LOOK = { hair: 'buns', hairColor: '#2b2321', eyes: '#7a4a2a', eyeStyle: 'lashes', skin: '#c98e64', blush: true, freckles: false, smile: 'grin', top: '#f9b4c6', apron: 'apron', apronColor: '#e86a92', bottoms: 'skirt', bottomsColor: '#4a4a52', shoes: '#ffffff', accessory: 'headband', accessoryColor: '#e86a92' };
const clerk = makeCharacter(CLERK_LOOK); clerk.root.visible = false; clerk.path = []; world.add(clerk.root);
const REGISTER = { ...candy.toWorld(14.7, -5.9), face: Math.PI };
const toRegister = [candy.toWorld(7, -4.5), candy.toWorld(14.7, -4.9), REGISTER];
let clerkState = 'away', clerkWaveT = 0;
function clerkCommute() {
  const home = decor.homes[Math.floor(Math.random() * decor.homes.length)];
  clerk.home = home; clerk.root.visible = true;
  clerk.root.position.set(home.door.x, groundAt(home.door.x, home.door.z), home.door.z);
  clerk.path = [...town.route(home.node, 'SHOP_IN'), ...toRegister]; clerkState = 'arriving';
}
function clerkAtRegister() { clerk.home ??= decor.homes[Math.floor(Math.random() * decor.homes.length)]; clerk.root.visible = true; clerk.root.position.set(REGISTER.x, groundAt(REGISTER.x, REGISTER.z), REGISTER.z); clerk.model.rotation.y = REGISTER.face; clerk.path = []; clerkState = 'working'; }
function sendClerkHome(instantly = false) {
  if (instantly || !clerk.home) { clerk.root.visible = false; clerkState = 'away'; return; }
  if (clerkState === 'away' || clerkState === 'leaving') return;
  clerk.path = [...toRegister.slice(0, -1).reverse(), ...town.route('SHOP_IN', clerk.home.node)]; clerkState = 'leaving';
}
function clerkWave() { clerkWaveT = 1.2; }
function updateClerk(dt) {
  const open = DN.isOpen(state.clock);
  if (!open && (clerkState === 'working' || clerkState === 'arriving')) sendClerkHome();
  if (clerkState === 'away') return;
  if (clerk.path.length) { walk(clerk, dt, CUSTOMER_SPEED); return; }
  if (clerkState === 'leaving') { clerk.root.visible = false; clerkState = 'away'; return; }
  clerkState = 'working';
  animateWalk(clerk, false, dt); turnToward(clerk.model, REGISTER.face, dt, 6);
  // A friendly wave when a customer pays.
  clerkWaveT = Math.max(0, clerkWaveT - dt);
  clerk.limbs[3].rotation.x = clerkWaveT > 0 ? -2.6 + Math.sin(clerkWaveT * 18) * 0.35 : THREE.MathUtils.damp(clerk.limbs[3].rotation.x, 0, 6, dt);
}

// ---------------------------------------------------------------------------
// Garden rabbits: now and then a bunny hops about the park or a garden lawn.
// ---------------------------------------------------------------------------
const rabbits = [];
const GARDENS = [[16, 49, 27, 63], [-56, -30, -26, -17], [34, 57, -26, -17], [22, 30, -95, -56], [-30, -22, -95, -56], [-56, -30, 41, 64]];
const onLawn = (x, z) => groundAt(x, z) === 0 && !hits(x, z) && !(Math.abs(x) < 9 && z > -33 && z < 75) && Math.abs(z - 12) > 8 && Math.abs(x) < 56 && z > -102 && z < 68;
let rabbitTimer = 6;
function updateRabbits(dt, open) {
  if (!open || DN.darkness(state.clock) > 0.5) { for (const r of rabbits) world.remove(r.root); rabbits.length = 0; return; }
  if ((rabbitTimer -= dt) <= 0) {
    rabbitTimer = 25 + Math.random() * 30;
    if (rabbits.length < 2) {
      const [x0, x1, z0, z1] = GARDENS[Math.floor(Math.random() * GARDENS.length)];
      for (let i = 0; i < 12; i++) {
        const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0);
        if (onLawn(x, z)) { const r = makeRabbit(); r.root.position.set(x, 0, z); r.model.rotation.y = Math.random() * 6; world.add(r.root); rabbits.push(r); break; }
      }
    }
  }
  for (let i = rabbits.length - 1; i >= 0; i--) {
    const r = rabbits[i]; stepRabbit(r, dt, onLawn);
    if (r.life <= 0 && !r.target) { world.remove(r.root); rabbits.splice(i, 1); }
  }
}
function updateCustomers(dt) {
  const open = DN.isOpen(state.clock);
  // Send a customer for each bar whose sale is due, a few seconds apart so they don't bunch up.
  for (const d of allEntries()) d.home ??= decor.homes[Math.floor(Math.random() * decor.homes.length)];
  const due = open && allEntries().find(d => !d.customer && d.sellIn <= travelTime(d.home, d));
  if (due && gameTime - lastSpawn > 6) spawnCustomer(due);
  if (open) {
    if (morningCrowd > 0 && (crowdTimer -= dt) <= 0) { spawnStroller(); morningCrowd--; crowdTimer = 3 + Math.random() * 3; }
    if ((ambientTimer -= dt) <= 0) {
      const pace = Econ.salePace(state);
      ambientTimer = (30 + Math.random() * 24) / pace;
      if (customers.filter(c => c.kind === 'stroller').length < Math.round(3 * pace)) spawnStroller();
    }
  }
  updateClerk(dt);
  updateRabbits(dt, open);
  for (const c of customers) stepCustomer(c, dt);
  for (let i = customers.length - 1; i >= 0; i--) if (customers[i].gone) customers.splice(i, 1);
}

function syncVisuals() {
  for (const [item, slots] of Object.entries(shelfVisuals)) slots.forEach((s, i) => { s.visible = i < state.stock[item]; });
  displayBars.forEach((b, i) => { b.visible = i < state.display.length; });
  syncGummyShelf();
  syncLollyStands();
  syncPantry();
  syncBouquets();
  syncFrontDisplays();
  hero.hand.visible = state.inv.chocolateBar > 0;
}
function changed() { hudDirty = true; Econ.save(state); }
function fail(reason) { SOUNDS.nope(); toast(reason, 'bad'); }
// Remove everyone from the streets (new game, sleeping). Bars a customer was carrying go back on display.
function clearCustomers() {
  for (const c of customers) {
    removeWalker(c);
    if (c.bouquet) { c.bouquet.customer = null; c.bouquet.taken = false; }
    if (c.kind === 'stroller' || !c.entry) continue;
    if (c.phase === 'toCheckout' || c.phase === 'paying') Econ.returnToDisplay(state, c.entry);
    else c.entry.customer = null;
  }
  customers.length = 0;
  for (const r of rabbits) world.remove(r.root);
  rabbits.length = 0;
  sendClerkHome(true);
}
function onMorning(fromSleep) {
  morningCrowd = 3 + Math.round(2 * Econ.salePace(state)); crowdTimer = fromSleep ? 2.5 : 1; ambientTimer = 35;
  clerkCommute();
  if (state.mayor) { // the mayor's salary
    state.coins += Econ.MAYOR_SALARY; state.earned += Econ.MAYOR_SALARY;
    setTimeout(() => { floatCoins(Econ.MAYOR_SALARY); notice(`🏛️ Good morning, ${mayorTitle()}! Your $${Econ.MAYOR_SALARY} mayor's salary is in the bank.`); }, 1500);
  }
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
  player.position.set(b.side.x, groundAt(b.side.x, b.side.z, b.top), b.side.z);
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
for (const b of [...decor.homes.flatMap(h => h.beds), ...decor.westside.college.beds]) {
  interactables.push({
    ...b.side, r: 2.8, y: b.level,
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
  player.position.set(tv.stand.x, groundAt(tv.stand.x, tv.stand.z, tv.seatY), tv.stand.z);
  camera.fov = fovBeforeTV; camera.updateProjectionMatrix(); cameraSnap = true;
  tvOsd.hidden = true;
}
function changeStation(n) {
  tvStation = (n + STATIONS.length) % STATIONS.length;
  tvSet.switched(nowSec()); showOsd(); SOUNDS.place();
}
for (const h of decor.homes) for (const tv of h.tvs) {
  interactables.push({
    ...tv.stand, r: 2.0, y: tv.level,
    prompt() { return watching?.tv === tv ? { ok: true, text: 'Get up' } : { ok: true, text: tv.label ?? 'Sit on the couch and watch TV' }; },
    use() { if (watching) return stopWatching(); if (!resting && !sleeping) sitAndWatch(tv); },
  });
}

// ---------------------------------------------------------------------------
// The bookstore is for sale too ($150) — boarded up for now.
// ---------------------------------------------------------------------------
interactables.push({
  ...decor.bookShopDoor, r: 2.6, when: () => !state.owned.bookShop,
  prompt() {
    const price = Econ.UPGRADES.bookShop.price;
    if (state.owned.bookShop) return { ok: true, text: 'Go inside your Bookstore' };
    const lock = Econ.businessLock(state); if (lock) return { ok: false, text: `Bookstore · $${price} — ${lock}` };
    return state.coins >= price ? { ok: true, text: `Buy the Bookstore for $${price}` } : { ok: false, text: `Buy the Bookstore for $${price} (you have $${state.coins})` };
  },
  use() {
    if (state.owned.bookShop) return toast('Getting the Bookstore ready for you… check back soon!');
    const r = Econ.buyUpgrade(state, 'bookShop'); if (!r.ok) return fail(r.reason);
    SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES.bookShop.price);
    celebrate('Congratulations!', 'You own Chapter & Verse Books! Come inside and fix it up.', '📚✨📖'); syncShops();
    changed();
  },
});

// ---------------------------------------------------------------------------
// The kiddie ride out front, to the right of the door, like the old coin-operated rides
// outside grocery stores. Pick one animal (duck, horse or lion): it pops into place on a
// springy base and rocks back and forth while someone rides it. Townsfolk pay for each ride;
// you ride for free.
// ---------------------------------------------------------------------------
const RIDE_AT = candy.toWorld(7.0, 3.8);                     // world spot of the ride
const RIDE_MOUNT = { x: RIDE_AT.x - 2.1, z: RIDE_AT.z };     // where riders climb on (door side)
const RD = {
  red: mat('#ef5a6f', 0.4), yellow: mat('#ffd166', 0.4), white: mat('#fff7fb', 0.45), dark: mat('#2a2326', 0.5),
  brass: mat('#e2b65e', 0.3, { metalness: 0.6 }), steel: mat('#dfe6ea', 0.25, { metalness: 0.8 }), blue: mat('#5b9bd5', 0.45),
  eye: mat('#1d1a1f', 0.2), shine: mat('#ffffff', 0.2), pinkCheek: mat('#ff9fb8', 0.6),
};
const rideRoot = new THREE.Group(); rideRoot.position.set(RIDE_AT.x, 0, RIDE_AT.z); world.add(rideRoot);
// The base: a rounded red platform with yellow trim, a coil spring and a coin box with lights.
const rideBase = new THREE.Group(); rideRoot.add(rideBase);
mesh(cylGeo, RD.red, rideBase, 0, 0.18, 0, 3.0, 0.36, 2.3);
mesh(new THREE.TorusGeometry(1.0, 0.06, 8, 48), RD.yellow, rideBase, 0, 0.36, 0, 1.5, 1.15, 1).rotation.x = Math.PI / 2;
mesh(cylGeo, RD.white, rideBase, 0, 0.4, 0, 2.5, 0.06, 1.85, false);
for (let k = 0; k < 5; k++) mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 20), RD.steel, rideBase, 0, 0.5 + k * 0.1, 0, 1, 1, 1, false).rotation.x = Math.PI / 2;
mesh(cylGeo, RD.steel, rideBase, 0, 0.8, 0, 0.18, 0.6, 0.18);
const coinBox = new THREE.Group(); coinBox.position.set(1.25, 0.36, 0.7); rideBase.add(coinBox);
cube(coinBox, 0, 0.45, 0, 0.5, 0.9, 0.45, RD.yellow);
cube(coinBox, 0, 0.93, 0, 0.56, 0.08, 0.5, RD.red);
cube(coinBox, 0, 0.65, 0.23, 0.08, 0.2, 0.02, RD.dark, false);
const rideLabel = new THREE.Group(); coinBox.add(rideLabel);
const rideBulbs = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return ball(rideBase, Math.sin(a) * 1.42, 0.3, Math.cos(a) * 1.09, 0.06, 0.06, 0.06, mat('#ffffff', 0.4, { emissive: ['#ff6fa3', '#ffd166', '#5fe0c4', '#8fb8ff'][i % 4], emissiveIntensity: 0.3 })); });
// The rocking part: pivots on top of the spring. Faces the street (+z).
const rocker = new THREE.Group(); rocker.position.set(0, 1.08, 0); rideRoot.add(rocker);
const RIDE_SCALE = 1.3; // child-sized, but big enough for a grown-up character to sit on
const saddle = new THREE.Object3D(); saddle.position.set(0, 0.55 * RIDE_SCALE, -0.05); rocker.add(saddle); // where a rider sits
const animal = new THREE.Group(); animal.scale.setScalar(RIDE_SCALE); rocker.add(animal);
// Shared bits: a saddle with stirrups and a brass handlebar through the neck.
function rideSaddle(g, color) {
  const m = mat(color, 0.45);
  cube(g, 0, 0.5, -0.05, 0.75, 0.1, 0.8, m); cube(g, 0, 0.42, -0.05, 0.85, 0.06, 0.9, RD.brass, false);
  cube(g, 0, 0.62, -0.42, 0.6, 0.18, 0.1, m);
  for (const sx of [-1, 1]) { cube(g, sx * 0.46, 0.15, 0.05, 0.04, 0.6, 0.04, RD.dark, false); mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 14), RD.brass, g, sx * 0.48, -0.17, 0.05, 1, 1, 1, false).rotation.y = Math.PI / 2; }
}
function rideBar(g, y, z) {
  mesh(cylGeo, RD.brass, g, 0, y, z, 0.07, 1.1, 0.07).rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) ball(g, sx * 0.56, y, z, 0.07, 0.07, 0.07, RD.red);
}
const eyes = (g, x, y, z, s = 1) => { for (const sx of [-1, 1]) { ball(g, sx * x, y, z, 0.07 * s, 0.08 * s, 0.05 * s, RD.eye); ball(g, sx * x + 0.02 * s, y + 0.03 * s, z + 0.035 * s, 0.022 * s, 0.022 * s, 0.015 * s, RD.shine); } };
const legs = (g, color, h, splay = 0.12) => { for (const [lx, lz, a] of [[-0.3, 0.55, -0.5], [0.3, 0.55, -0.35], [-0.3, -0.55, 0.3], [0.3, -0.55, 0.45]]) { const leg = mesh(capsuleGeo, color, g, lx, -0.05, lz, 0.2, h, 0.2); leg.rotation.x = a; leg.rotation.z = Math.sign(lx) * splay; } };
const ANIMALS = {
  horse(g) {
    const body = mat('#fff8f2', 0.45), mane = mat('#ff8fb6', 0.5), hoof = mat('#c9a04a', 0.4);
    mesh(capsuleGeo, body, g, 0, 0.2, 0, 0.75, 1.05, 0.75).rotation.x = Math.PI / 2;              // body
    const neck = mesh(capsuleGeo, body, g, 0, 0.75, 0.62, 0.45, 0.65, 0.45); neck.rotation.x = 0.55;   // neck
    const head = new THREE.Group(); head.position.set(0, 1.18, 0.95); head.rotation.x = 0.35; g.add(head);
    mesh(capsuleGeo, body, head, 0, 0, 0.18, 0.42, 0.5, 0.44).rotation.x = Math.PI / 2;
    ball(head, 0, -0.05, 0.5, 0.2, 0.17, 0.16, mat('#ffe3ea', 0.5));                                  // muzzle
    for (const sx of [-1, 1]) { mesh(coneGeo, body, head, sx * 0.14, 0.27, -0.02, 0.07, 0.22, 0.05, false); ball(head, sx * 0.07, -0.06, 0.64, 0.025, 0.025, 0.02, RD.eye); }
    eyes(head, 0.17, 0.08, 0.27, 0.9);
    cube(head, 0, 0.02, 0.18, 0.46, 0.05, 0.05, RD.blue, false); cube(head, 0, -0.08, 0.45, 0.42, 0.05, 0.05, RD.blue, false); // bridle
    for (let k = 0; k < 7; k++) ball(g, 0, 0.62 + k * 0.1, 0.36 + k * 0.1, 0.13, 0.12, 0.11, k % 2 ? mane : RD.yellow);            // mane
    ball(head, 0, 0.28, 0.14, 0.12, 0.1, 0.12, mane);
    const tail = new THREE.Group(); tail.position.set(0, 0.35, -0.95); tail.rotation.x = -0.8; g.add(tail);
    for (let k = 0; k < 4; k++) ball(tail, 0, -k * 0.13, -k * 0.05, 0.12 - k * 0.015, 0.14, 0.12 - k * 0.015, k % 2 ? RD.yellow : mane);
    legs(g, body, 0.55);
    for (const [lx, lz] of [[-0.3, 0.75], [0.3, 0.72], [-0.3, -0.7], [0.3, -0.74]]) ball(g, lx * 1.1, -0.36, lz, 0.1, 0.07, 0.1, hoof);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) ball(g, sx * 0.37, 0.15 + k * 0.12, 0.35 - k * 0.3, 0.05, 0.05, 0.05, k % 2 ? RD.blue : RD.yellow); // painted dots
    rideSaddle(g, '#e8455a'); rideBar(g, 0.95, 0.66);
  },
  duck(g) {
    const body = mat('#ffd84a', 0.45), bill = mat('#ff9f43', 0.4);
    ball(g, 0, 0.2, -0.05, 0.62, 0.52, 0.85, body);                                                  // round body
    ball(g, 0, 0.42, -0.75, 0.32, 0.28, 0.3, body).rotation.x = -0.6;                                  // tail tuft
    mesh(capsuleGeo, body, g, 0, 0.7, 0.55, 0.42, 0.45, 0.42).rotation.x = 0.2;                         // neck
    const head = new THREE.Group(); head.position.set(0, 1.18, 0.66); g.add(head);
    ball(head, 0, 0, 0, 0.4, 0.38, 0.38, body);
    ball(head, 0, -0.08, 0.4, 0.24, 0.07, 0.22, bill); ball(head, 0, -0.14, 0.36, 0.2, 0.05, 0.18, bill);  // bill
    eyes(head, 0.17, 0.08, 0.31);
    for (const sx of [-1, 1]) ball(head, sx * 0.25, -0.05, 0.25, 0.07, 0.05, 0.03, RD.pinkCheek);
    mesh(cylGeo, RD.white, head, 0, 0.32, -0.02, 0.5, 0.16, 0.5); mesh(cylGeo, RD.blue, head, 0, 0.27, -0.02, 0.52, 0.06, 0.52, false); // sailor hat
    ball(head, 0, 0.42, -0.02, 0.06, 0.06, 0.06, RD.red);
    for (const sx of [-1, 1]) { const w = ball(g, sx * 0.6, 0.28, -0.05, 0.12, 0.32, 0.55, body); w.rotation.z = sx * 0.25; }   // wings
    for (const sx of [-1, 1]) { mesh(cylGeo, bill, g, sx * 0.25, -0.22, 0.1, 0.08, 0.3, 0.08, false); cube(g, sx * 0.25, -0.38, 0.22, 0.25, 0.05, 0.35, bill, false); } // feet
    rideSaddle(g, '#5b9bd5'); rideBar(g, 0.98, 0.55);
  },
  lion(g) {
    const body = mat('#f2b552', 0.5), mane = mat('#c8632d', 0.6), mane2 = mat('#e07b39', 0.6), nose = mat('#6b3a2e', 0.4);
    mesh(capsuleGeo, body, g, 0, 0.2, 0, 0.8, 1.0, 0.8).rotation.x = Math.PI / 2;
    const head = new THREE.Group(); head.position.set(0, 0.95, 0.75); g.add(head);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; ball(head, Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.08, 0.2, 0.2, 0.16, k % 2 ? mane : mane2); } // big mane
    ball(head, 0, 0, -0.12, 0.45, 0.45, 0.2, mane);
    ball(head, 0, 0, 0.05, 0.36, 0.34, 0.3, body);                                                     // face
    ball(head, 0, -0.1, 0.3, 0.18, 0.13, 0.12, mat('#fff0d6', 0.5));                                    // muzzle
    ball(head, 0, -0.03, 0.4, 0.07, 0.05, 0.04, nose);
    for (const sx of [-1, 1]) ball(head, sx * 0.25, 0.27, 0.0, 0.1, 0.1, 0.06, body);                  // ears
    eyes(head, 0.13, 0.09, 0.3);
    for (const sx of [-1, 1]) ball(head, sx * 0.2, -0.06, 0.25, 0.06, 0.04, 0.03, RD.pinkCheek);
    const tail = new THREE.Group(); tail.position.set(0, 0.35, -0.95); tail.rotation.x = -0.4; g.add(tail);
    mesh(cylGeo, body, tail, 0, 0.3, -0.1, 0.07, 0.65, 0.07).rotation.x = -0.4; ball(tail, 0, 0.6, -0.25, 0.13, 0.15, 0.13, mane);
    legs(g, body, 0.5, 0.08);
    for (const [lx, lz] of [[-0.3, 0.75], [0.3, 0.72], [-0.3, -0.7], [0.3, -0.74]]) ball(g, lx * 1.1, -0.36, lz, 0.13, 0.08, 0.14, body);
    const crown = mat('#ffd166', 0.3, { metalness: 0.5 });
    for (let k = 0; k < 5; k++) mesh(coneGeo, crown, head, -0.16 + k * 0.08, 0.5, -0.05, 0.04, 0.14, 0.04, false); // a little gold crown
    mesh(cylGeo, crown, head, 0, 0.43, -0.05, 0.42, 0.06, 0.1, false);
    rideSaddle(g, '#7b4fd1'); rideBar(g, 0.72, 0.45);
  },
};
// For sale: a pad marked out with a sign, until an animal is picked.
const rideForSale = new THREE.Group(); rideForSale.position.set(RIDE_AT.x, 0, RIDE_AT.z); world.add(rideForSale);
for (const [px, pz, w, d] of [[0, -1.2, 3.2, 0.12], [0, 1.2, 3.2, 0.12], [-1.6, 0, 0.12, 2.4], [1.6, 0, 0.12, 2.4]]) cube(rideForSale, px, 0.02, pz, w, 0.02, d, RD.red, false);
mesh(cylGeo, M.dark, rideForSale, 0, 1.0, 0, 0.1, 2.0, 0.1);
label(rideForSale, 'KIDDIE RIDE', 0, 2.3, 0.06, 2.6, 0.45, '#fff8ec', '#c2456b');
label(rideForSale, 'Duck · Horse · Lion', 0, 1.8, 0.06, 2.6, 0.4, '#ef5a6f', '#ffffff');
const ridePlaced = { done: false };
const rideState = { rider: null, hero: false, t: 0, pop: 1, built: null, sparks: [] };
const sparkMat = new THREE.MeshBasicMaterial({ color: '#fff3a8' });
function buildRide(id) {
  animal.clear(); ANIMALS[id](animal);
  animal.traverse(o => { if (o.isMesh) o.castShadow = true; });
  rideLabel.clear();
  label(rideLabel, `${Econ.RIDES[id].name.toUpperCase()} RIDE`, 0, 0.62, 0.235, 0.48, 0.16, null, '#c2456b', 900);
  label(rideLabel, `$${Econ.RIDES[id].pay}`, 0, 0.32, 0.235, 0.36, 0.2, null, '#c2456b', 900);
  rideState.built = id;
}
function syncRide(dt) {
  if (!ridePlaced.done) { ridePlaced.done = true; const y = groundAt(RIDE_AT.x, RIDE_AT.z); rideRoot.position.y = y; rideForSale.position.y = y; }
  const id = state.ride;
  rideRoot.visible = !!id; rideForSale.visible = !id;
  if (!id) return;
  if (rideState.built !== id) buildRide(id);
  // Pop into place: grow with a springy overshoot and a burst of sparkles.
  if (rideState.pop < 1) {
    rideState.pop = Math.min(1, rideState.pop + dt * 1.6);
    const t = rideState.pop, s = t < 1 ? 1 + Math.sin(t * Math.PI * 2.5) * (1 - t) * 0.35 : 1;
    rocker.scale.setScalar(Math.min(t * 3, 1) * s); rideBase.scale.setScalar(Math.min(t * 4, 1));
  }
  for (const sp of rideState.sparks) {
    sp.userData.t += dt; const k = sp.userData.t;
    sp.position.set(sp.userData.dx * k * 3, 1.2 + sp.userData.dy * k * 3 - k * k * 3, sp.userData.dz * k * 3);
    sp.visible = k < 1; sp.rotation.y += dt * 8;
  }
  // Rock back and forth while someone is on it.
  const busy = rideState.hero || rideState.rider?.phase === 'riding';
  rideState.t += dt;
  const target = busy ? Math.sin(rideState.t * 4.2) * 0.26 : 0;
  rocker.rotation.x = busy ? target : THREE.MathUtils.damp(rocker.rotation.x, 0, 4, dt);
  rocker.position.y = 1.08 + (busy ? Math.abs(Math.sin(rideState.t * 4.2)) * 0.06 : 0);
  rideBulbs.forEach((b, i) => { b.material.emissiveIntensity = busy ? (Math.floor(rideState.t * 10) % rideBulbs.length === i ? 1.6 : 0.4) : 0.3; });
}
function popRide() {
  rideState.pop = 0; rocker.scale.setScalar(0.01); rideBase.scale.setScalar(0.01);
  for (const sp of rideState.sparks) rideRoot.remove(sp);
  rideState.sparks = Array.from({ length: 16 }, (_, i) => {
    const a = i / 16 * Math.PI * 2, sp = mesh(new THREE.OctahedronGeometry(0.1), sparkMat, rideRoot, 0, 1.2, 0, 1, 1, 1, false);
    sp.userData = { t: 0, dx: Math.cos(a) * 0.9, dz: Math.sin(a) * 0.9, dy: 0.9 + (i % 3) * 0.3 };
    return sp;
  });
}
// Sitting astride: legs out to the sides, hands on the handlebar.
const _saddleAt = new THREE.Vector3();
const HIP = 0.9; // a character's hips sit this far above their feet
function seatRider(ch, dt) {
  saddle.getWorldPosition(_saddleAt);
  const a = rocker.rotation.x; // tilt with the ride, pivoting at the hips on the saddle
  ch.root.position.set(_saddleAt.x, _saddleAt.y - HIP * Math.cos(a), _saddleAt.z - HIP * Math.sin(a));
  ch.model.rotation.set(a, 0, 0);
  ch.limbs[0].rotation.set(-0.75, 0, -0.45); ch.limbs[1].rotation.set(-0.75, 0, 0.45);
  ch.limbs[2].rotation.set(-1.25, 0, 0); ch.limbs[3].rotation.set(-1.25, 0, 0);
}
function unseat(ch, x, z) {
  ch.model.rotation.set(0, Math.PI / 2, 0);
  for (const l of ch.limbs) l.rotation.set(0, 0, 0);
  ch.root.position.set(x, groundAt(x, z), z);
}
// The chooser: three animals, pick one.
const ridePanel = document.createElement('div'); ridePanel.className = 'picker'; ridePanel.hidden = true; document.querySelector('#game').append(ridePanel);
function openRidePanel() {
  ridePanel.innerHTML = `<div class="picker-card ride-card" role="dialog" aria-label="Choose a kiddie ride">
    <h2>Choose your kiddie ride</h2>
    <p>Pick one animal for outside your shop. Townsfolk pay each time they ride, and you can ride for free!</p>
    <div class="ride-choices">${Object.entries(Econ.RIDES).map(([id, r]) => `<button class="ride-choice" data-ride="${id}" ${state.coins >= r.price ? '' : 'disabled'}>
      <span class="ride-emoji">${r.icon}</span><b>${r.name}</b><small>${r.blurb}</small>
      <span class="ride-price">$${r.price}</span><span class="ride-pay">earns $${r.pay} a ride</span></button>`).join('')}</div>
    <p class="ride-bank">You have $${state.coins}</p>
    <div class="picker-actions"><button data-act="cancel">Not yet</button></div>
  </div>`;
  ridePanel.hidden = false; pickerOpen = true; releaseAll();
}
ridePanel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.act === 'cancel') return closePicker();
  if (b.dataset.ride) {
    const r = Econ.buyRide(state, b.dataset.ride);
    closePicker();
    if (!r.ok) return fail(r.reason);
    const ride = Econ.RIDES[state.ride];
    buildRide(state.ride); popRide(); SOUNDS.machineDone(); floatCoins(-ride.price);
    toast(`Ta-da! Your ${ride.name.toLowerCase()} ride is ready. Townsfolk will pay $${ride.pay} a ride, and you can hop on for free!`, 'good');
    rideTimer = 12; changed();
  }
});
// Climbing on and off yourself.
function mountHero() {
  rideState.hero = true; heroVel.x = heroVel.z = 0;
  avatar.rotation.set(0, 0, 0); seatRider(hero, 0);
}
function dismountHero() {
  rideState.hero = false;
  unseat(hero, RIDE_MOUNT.x, RIDE_MOUNT.z); avatar.rotation.set(0, -Math.PI / 2, 0);
}
interactables.push({
  x: RIDE_MOUNT.x + 0.4, z: RIDE_MOUNT.z, r: 2.4,
  prompt() {
    if (!state.ride) return { ok: true, text: 'Buy a kiddie ride — pick a duck, horse or lion' };
    const r = Econ.RIDES[state.ride];
    if (rideState.hero) return { ok: true, text: 'Hop off' };
    if (rideState.rider && rideState.rider.phase !== 'toRide') return { ok: false, text: `Someone's riding the ${r.name.toLowerCase()}! ($${r.pay} when they finish)` };
    return { ok: true, text: `Ride the ${r.name.toLowerCase()} — free for you!  ·  townsfolk pay $${r.pay}` };
  },
  use() {
    if (!state.ride) return openRidePanel();
    if (rideState.hero) return dismountHero();
    if (rideState.rider && rideState.rider.phase !== 'toRide') return fail('Wait your turn — someone is riding');
    mountHero(); SOUNDS.place();
  },
});
// Townsfolk riders: now and then someone walks over, climbs on, rides, pays and goes home.
let rideTimer = 20;
function spawnRider() {
  const home = decor.homes[Math.floor(Math.random() * decor.homes.length)];
  const ch = takeCharacter(), inPath = routeFromHome(home).slice(0, -3); // up the lane to the forecourt
  ch.root.position.set(inPath[0].x, 0, inPath[0].z); world.add(ch.root);
  const c = { ...ch, ch, kind: 'rider', home, phase: 'toRide', wait: 0, path: [...inPath.slice(1), RIDE_MOUNT], back: inPath.slice().reverse() };
  rideState.rider = c; customers.push(c);
}
function stepRider(c, dt) {
  const done = () => { if (rideState.rider === c) rideState.rider = null; };
  if (c.phase === 'toRide') {
    if (!walk(c, dt, CUSTOMER_SPEED)) return;
    if (rideState.hero) { animateWalk(c, false, dt); turnToward(c.model, Math.PI / 2, dt, 6); return; } // waiting for you to finish
    c.phase = 'climbing'; c.wait = 0.5; c.from = c.root.position.clone();
  } else if (c.phase === 'climbing') {
    c.wait -= dt; const k = 1 - Math.max(0, c.wait) / 0.5;
    saddle.getWorldPosition(_saddleAt); _saddleAt.y -= HIP;
    c.root.position.lerpVectors(c.from, _saddleAt, k); c.root.position.y += Math.sin(k * Math.PI) * 0.5;
    turnToward(c.model, 0, dt, 12);
    if (c.wait <= 0) { c.phase = 'riding'; c.wait = Econ.RIDE_SECONDS; }
  } else if (c.phase === 'riding') {
    seatRider(c, dt);
    if ((c.wait -= dt) <= 0) {
      const pay = Econ.payRide(state); SOUNDS.sale(); floatCoins(pay);
      toast(`Someone rode the ${Econ.RIDES[state.ride].name.toLowerCase()}! +$${pay}`, 'good'); changed();
      unseat(c, RIDE_MOUNT.x, RIDE_MOUNT.z); done();
      c.phase = 'leaving'; c.path = c.back.slice();
    }
  } else if (c.phase === 'leaving') {
    if (walk(c, dt, CUSTOMER_SPEED)) { recycleCharacter(c); c.gone = true; }
  }
}
function updateRide(dt) {
  syncRide(dt);
  if (rideState.hero) { seatRider(hero, dt); avatar.rotation.y = 0; }
  if (!state.ride) return;
  if (rideState.rider && (rideState.rider.gone || !customers.includes(rideState.rider))) rideState.rider = null; // cleared away (night, new game)
  if (DN.isOpen(state.clock) && !rideState.rider && (rideTimer -= dt) <= 0) {
    rideTimer = (40 + Math.random() * 40) / Econ.salePace(state);
    spawnRider();
  }
}
// The mayor's notice in City Hall: a hook for curious players (running for mayor comes later).
interactables.push({
  ...decor.cityHall.mayorNote, r: 2.2,
  prompt() { return { ok: true, text: 'Read the notice: Running for Mayor' }; },
  use() {
    const owned = 1 + Object.keys(Econ.BUSINESSES).filter(id => state.owned[id]).length;
    if (state.mayor) return notice(`📜 You're the mayor of Sugarbell! To step down, read the papers on your desk.`);
    if (owned >= 4) return askToBeMayor('📜 The notice');
    notice(owned >= 4
      ? `📜 Running for Mayor: only those who own 4 businesses in Sugarbell may run. You own ${owned}! The election isn't open yet — check back soon.`
      : `📜 Running for Mayor: only those who own 4 businesses in Sugarbell may run. You own ${owned} (your candy shop${owned > 1 ? ' and more' : ''}). Keep growing!`);
  },
});
candy.solid(7.0, 3.8, 3.0, 2.3);

// ---------------------------------------------------------------------------
// Benches: press E to sit down on any street or park bench.
// ---------------------------------------------------------------------------
let seated = null;
function sitOnBench(b) {
  seated = b;
  const fx = Math.sin(b.rot), fz = Math.cos(b.rot);
  player.position.set(b.x + fx * 0.12, b.y + 0.02, b.z + fz * 0.12);
  avatar.rotation.set(0, b.rot, 0); avatar.position.y = 0;
  hero.limbs.forEach((l, i) => { l.rotation.x = i < 2 ? -1.45 : -0.3; });
}
function standFromBench() {
  const b = seated; if (!b) return;
  seated = null;
  for (const l of hero.limbs) l.rotation.x = 0;
  const x = b.x + Math.sin(b.rot) * 1.15, z = b.z + Math.cos(b.rot) * 1.15;
  player.position.set(x, groundAt(x, z, b.y + 0.5), z);
}
for (const b of seats) {
  interactables.push({
    x: b.x + Math.sin(b.rot) * 1.0, z: b.z + Math.cos(b.rot) * 1.0, r: 1.5,
    prompt() { return seated === b ? { ok: true, text: 'Get up' } : { ok: true, text: 'Sit on the bench' }; },
    use() { if (seated === b) standFromBench(); else if (!seated && !watching && !resting && !peering) sitOnBench(b); },
  });
}

// ---------------------------------------------------------------------------
// Gumball machines by the door ($10 each, they come full). Now and then a townsperson pops
// in for a $1 gumball. When one runs dry, buy a bag of gumballs at Sugar & Spice to refill it.
// ---------------------------------------------------------------------------
const GUM_POS = [-1, 1].map(sx => ({ x: sx * 4.3, z: -0.95 }));
const GUM_BROWSE = GUM_POS.map(p => [{ ...candy.toWorld(p.x, p.z - 1.6), face: 0 }]);
const gumEntries = GUM_POS.map((p, k) => ({ kind: 'gumball', machine: k, sellIn: 40 + Math.random() * 40, customer: null }));
const GUM_COLS = ['#f37c9c', '#ffd166', '#7bd389', '#8fb8ff', '#c98bdb', '#ff9f80', '#5cc8c8', '#fffaf0'].map(c => mat(c, 0.3));
const gumMachines = GUM_POS.map((p, k) => {
  // Gumballs fill the glass globe from the bottom up.
  const balls = [];
  for (let layer = 0, i = 0; layer < 6; layer++) {
    const y = 2.04 + layer * 0.15, R = Math.sqrt(Math.max(0, 0.41 * 0.41 - (y - 2.45) ** 2)) - 0.03;
    const n = Math.max(1, Math.floor(2 * Math.PI * R / 0.23));
    for (let j = 0; j < n; j++, i++) { const a = j / n * Math.PI * 2 + layer; balls.push(ball(candy.g, p.x + Math.cos(a) * R * 0.85, y, p.z + Math.sin(a) * R * 0.85, 0.1, 0.1, 0.1, GUM_COLS[i % GUM_COLS.length])); }
    if (R > 0.25) { balls.push(ball(candy.g, p.x, y, p.z, 0.1, 0.1, 0.1, GUM_COLS[(i++) % GUM_COLS.length])); }
  }
  const forSale = new THREE.Group(); forSale.position.set(p.x, 0.3, p.z - 0.9); candy.g.add(forSale);
  mesh(cylGeo, M.dark, forSale, 0, 0.55, 0, 0.06, 1.1, 0.06);
  label(forSale, 'GUMBALL MACHINE', 0, 1.35, 0.04, 1.6, 0.3, '#fff8ec', '#c2456b');
  label(forSale, `$${Econ.UPGRADES.gumball0.price}`, 0, 1.0, 0.04, 0.8, 0.34, '#e86a92', '#ffffff');
  forSale.rotation.y = Math.PI;
  const empty = label(candy.g, 'EMPTY', p.x, 3.35, p.z, 0.9, 0.3, '#d4544c', '#ffffff'); empty.rotation.y = Math.PI;
  return { balls, forSale, empty, shown: -1 };
});
function buyGumball(c) {
  const k = c.entry.machine, got = Econ.sellGumball(state, k);
  if (got) {
    SOUNDS.place(); floatCoins(got);
    if (state.gumball[k] === 0) {
      toast('A gumball machine is empty! Buy a bag of gumballs at Sugar & Spice to refill it.', 'bad');
      notice('Gumball machine empty: buy a bag of gumballs at Sugar & Spice, then press E at the machine to refill it.');
    }
    changed();
  }
  c.entry.customer = null; c.entry.sellIn = 45 + Math.random() * 45;
  c.phase = 'leaving'; c.path = route.home(c.home).slice(2);
}
function updateGumballs(dt) {
  const open = DN.isOpen(state.clock), pace = Econ.salePace(state);
  gumMachines.forEach((g, k) => {
    const owned = !!state.owned[`gumball${k}`], n = owned ? state.gumball[k] : 0, e = gumEntries[k];
    if (open && n > 0 && !e.customer) e.sellIn = Math.max(0, e.sellIn - dt * pace); // time until someone wants a gumball
    g.forSale.visible = !owned; g.empty.visible = owned && n === 0;
    const show = Math.round(n / Econ.GUMBALL.cap * g.balls.length);
    if (show !== g.shown) { g.shown = show; g.balls.forEach((b, i) => { b.visible = i < show; }); }
  });
}
GUM_POS.forEach((p, k) => {
  const id = `gumball${k}`;
  interactables.push({
    ...candy.toWorld(p.x, p.z - 1.7), r: 1.5,
    prompt() {
      const price = Econ.UPGRADES[id].price, n = state.gumball[k], cap = Econ.GUMBALL.cap;
      if (!state.owned[id]) return state.coins >= price ? { ok: true, text: `Buy a gumball machine — $${price} (sells $1 gumballs)` } : { ok: false, text: `Gumball machine — $${price} (you have $${state.coins})` };
      if (n < cap && state.inv.gumballs > 0) return { ok: true, text: `Refill the gumball machine (uses 1 bag) · ${n}/${cap}` };
      if (n === 0) return { ok: false, text: 'Empty! Buy a bag of gumballs at Sugar & Spice to refill it' };
      return { ok: false, text: `Gumball machine · ${n}/${cap} gumballs · $1 each` };
    },
    use() {
      if (!state.owned[id]) {
        const r = Econ.buyGumballMachine(state, k); if (!r.ok) return fail(r.reason);
        SOUNDS.machineDone(); floatCoins(-Econ.UPGRADES[id].price);
        toast('Your gumball machine is full and ready! Townsfolk will pop in for $1 gumballs.', 'good');
        return changed();
      }
      const r = Econ.refillGumball(state, k); if (!r.ok) return fail(r.reason);
      SOUNDS.place(); toast('Refilled! 10 fresh gumballs.', 'good'); changed();
    },
  });
});

// ---------------------------------------------------------------------------
// Marketing: a chalkboard on the bakery wall with four ways to bring in more customers.
// ---------------------------------------------------------------------------
const mkCanvas = document.createElement('canvas'); mkCanvas.width = 1024; mkCanvas.height = 820;
const mkTex = new THREE.CanvasTexture(mkCanvas); mkTex.colorSpace = THREE.SRGBColorSpace; mkTex.anisotropy = 4;
function drawMarketingBoard() {
  const ctx = mkCanvas.getContext('2d');
  ctx.fillStyle = '#2f3b36'; ctx.fillRect(0, 0, 1024, 820);
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 30; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 120 + i * 130); ctx.lineTo(1024, 90 + i * 140); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd1dc'; ctx.font = '900 86px Fredoka, Arial'; ctx.fillText('MARKETING', 512, 100);
  ctx.font = '600 34px Fredoka, Arial'; ctx.fillStyle = '#cfe8d8'; ctx.fillText('Bring more customers to your shop!', 512, 150);
  Econ.MARKETING.forEach((mk, i) => {
    const y = 235 + i * 150, owned = state.owned[mk.id];
    ctx.textAlign = 'left'; ctx.font = '72px serif'; ctx.fillText(mk.icon, 50, y + 30);
    ctx.font = '800 54px Fredoka, Arial'; ctx.fillStyle = owned ? '#7bd389' : '#fff8ec'; ctx.fillText(mk.name, 160, y + 14);
    ctx.font = '600 32px Fredoka, Arial'; ctx.fillStyle = '#cfe8d8'; ctx.fillText(`+${Math.round(mk.boost * 100)}% customers`, 160, y + 58);
    ctx.textAlign = 'right'; ctx.font = '900 60px Fredoka, Arial'; ctx.fillStyle = owned ? '#7bd389' : '#ffd166'; ctx.fillText(owned ? '✓' : `$${mk.price}`, 970, y + 30);
    ctx.strokeStyle = 'rgba(255,248,236,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(60, y + 85); ctx.lineTo(964, y + 85); ctx.stroke();
  });
  mkTex.needsUpdate = true;
}
{
  const g = new THREE.Group(); g.position.set(19.5, 0, -44.6); g.rotation.y = -Math.PI / 2; candy.g.add(g);
  cube(g, 0, 3.6, -0.06, 5.9, 4.9, 0.12, mat('#8a5a3c'));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.4), new THREE.MeshStandardMaterial({ map: mkTex, roughness: 0.9 })); m.position.set(0, 3.6, 0.02); g.add(m);
  cube(g, 0, 1.25, 0.12, 5.6, 0.12, 0.3, mat('#8a5a3c')); for (let i = 0; i < 4; i++) cube(g, -2 + i * 0.4, 1.34, 0.12, 0.25, 0.06, 0.06, mat(['#ffffff', '#ffd1dc', '#ffd166', '#bfe6d9'][i]), false);
  drawMarketingBoard();
}
const mkPanel = document.createElement('div'); mkPanel.className = 'picker'; mkPanel.hidden = true; document.querySelector('#game').append(mkPanel);
function renderMarketing() {
  const pace = Econ.salePace(state);
  mkPanel.innerHTML = `<div class="picker-card mk-card" role="dialog" aria-label="Marketing">
    <h2>Marketing</h2>
    <p>Spread the word about your shop! ${pace > 1 ? `Customers already come <span class="mk-pace">${Math.round((pace - 1) * 100)}% more often</span>.` : 'Each one brings townsfolk into your shop more often.'}</p>
    <div class="mk-grid">${Econ.MARKETING.map(mk => { const owned = state.owned[mk.id]; return `<div class="mk-item${owned ? ' owned' : ''}"><span class="mk-icon">${mk.icon}</span><b>${mk.name}</b><small>${mk.blurb}</small><span class="mk-boost">+${Math.round(mk.boost * 100)}% customers</span>${owned ? '<span class="mk-owned">✓ Running</span>' : `<button data-buy="${mk.id}" ${state.coins >= mk.price ? '' : 'disabled'}>Buy · $${mk.price}</button>`}</div>`; }).join('')}</div>
    <div class="picker-actions"><button data-act="close" class="primary">Done</button></div></div>`;
}
function openMarketing() { pickerOpen = true; mkPanel.hidden = false; renderMarketing(); releaseAll(); }
mkPanel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.act === 'close') return closePicker();
  const mk = Econ.MARKETING.find(m => m.id === b.dataset.buy); if (!mk) return;
  const r = Econ.buyUpgrade(state, mk.id); if (!r.ok) return fail(r.reason);
  SOUNDS.machineDone(); floatCoins(-mk.price); changed();
  syncMarketing(); drawMarketingBoard(); renderMarketing();
  celebrate(`${mk.name}!`, 'More townsfolk will come to your shop.', `${mk.icon}✨${mk.icon}`);
});
interactables.push({
  ...candy.toWorld(17.0, -44.6), r: 2.6,
  prompt() { const left = Econ.MARKETING.filter(m => !state.owned[m.id]).length; return { ok: true, text: left ? 'Marketing board · spread the word' : 'Marketing board · everything is running!' }; },
  use() { openMarketing(); },
});

// The sandwich board: big, bright and topped with a giant lollipop and balloons.
const sandwich = new THREE.Group(); sandwich.position.set(-6.4, SW, -37.6); sandwich.rotation.y = 0.35; sandwich.scale.setScalar(1.2); world.add(sandwich);
const sandwichBlock = { x: -6.4, z: -37.6, w: 2.4, d: 2.0, off: true }; colliders.push(sandwichBlock);
{
  const frame = mat('#e86a92', 0.6), trim = mat('#ffd166', 0.5);
  for (const k of [1, -1]) {
    const leaf = new THREE.Group(); leaf.position.z = k * 0.68; leaf.rotation.x = -k * 0.2; sandwich.add(leaf); // the two panels meet just above the top
    cube(leaf, 0, 1.6, 0, 2.3, 3.2, 0.12, frame);
    board(leaf, [{ text: 'SWEET DEALS', size: 0.62, color: '#ffd1dc' }, { text: 'INSIDE!', size: 0.7, color: '#ffd166' }, { text: 'Chocolate · Gummies', size: 0.42 }, { text: 'Lollipops · Gumballs', size: 0.42 }, { text: 'Come on in! ➜', size: 0.5, color: '#bfe6d9' }], 0, 1.65, k * 0.07, 1.95, 2.8, '#2f3b36', '#fff8ec').rotation.y = k > 0 ? 0 : Math.PI;
    for (const sx of [-1, 1]) mesh(cylGeo, trim, leaf, sx * 1.15, 1.6, 0, 0.12, 3.2, 0.12);
  }
  // A hinge bar joins the two panels at the top; the lollipop's stick plugs into it.
  cube(sandwich, 0, 3.17, 0, 2.5, 0.22, 0.34, trim);
  const pop = new THREE.Group(); pop.position.set(0, 3.2, 0); sandwich.add(pop); // pivots at the hinge
  mesh(cylGeo, mat('#fffaf0'), pop, 0, 0.85, 0, 0.12, 1.7, 0.12);
  mesh(cylGeo, mat('#ff5f97', 0.3), pop, 0, 1.95, 0, 1.2, 0.18, 1.2).rotation.x = Math.PI / 2;
  for (const [r, c] of [[0.42, '#ffffff'], [0.24, '#ffd166']]) for (const z of [0.1, -0.1]) mesh(new THREE.TorusGeometry(r, 0.06, 8, 24), mat(c, 0.3), pop, 0, 1.95, z);
  sandwich.userData.pop = pop;
  // Three balloons tied together to the end of the hinge bar.
  const knot = new THREE.Vector3(1.15, 3.2, 0);
  ball(sandwich, knot.x, knot.y, knot.z, 0.08, 0.08, 0.08, mat('#ffffff'));
  sandwich.userData.knot = knot;
  sandwich.userData.balloons = ['#8fb8ff', '#7bd389', '#c98bdb'].map((c, i) => {
    const b = new THREE.Group(); sandwich.add(b);
    b.userData.home = new THREE.Vector3(0.75 + i * 0.55, 5.0 + (i % 2) * 0.55, (i - 1) * 0.45);
    ball(b, 0, 0, 0, 0.34, 0.42, 0.34, mat(c, 0.3)); mesh(coneGeo, mat(c, 0.3), b, 0, -0.45, 0, 0.07, 0.1, 0.07);
    const str = mesh(cylGeo, mat('#ffffff', 0.6), sandwich, 0, 0, 0, 0.025, 1, 0.025, false);
    b.userData.string = str;
    return b;
  });
}

// The candy mascot: a dancing wrapped sweet on the corner by the park, waving a sign.
const mascot = makeCharacter({ ...randomLook(), costume: 'candy' });
mascot.root.position.set(14.6, SW, 25.6); world.add(mascot.root);
const mascotBlock = { x: 14.6, z: 25.6, w: 2.0, d: 2.0, off: true }; colliders.push(mascotBlock);
const MASCOT_FACE = Math.atan2(-14.6, -13.6);
const mascotSign = new THREE.Group(); mascotSign.position.set(0.95, 0, 0.5); mascot.model.add(mascotSign); // held off to one side
mesh(cylGeo, mat('#fffaf0'), mascotSign, 0, 2.1, 0, 0.08, 2.6, 0.08);
cube(mascotSign, 0, 3.4, 0, 2.2, 1.3, 0.1, mat('#ff5f97'));
const mascotBoard = board(mascotSign, [{ text: 'CANDY!', size: 0.7, color: '#c2456b' }, { text: 'Sweet treats this way ➜', size: 0.42 }], 0, 3.4, 0.06, 2.0, 1.1, '#fff8ec', '#6a463e');
board(mascotSign, [{ text: 'CANDY!', size: 0.7, color: '#c2456b' }, { text: 'Sweet treats this way ➜', size: 0.42 }], 0, 3.4, -0.06, 2.0, 1.1, '#fff8ec', '#6a463e').rotation.y = Math.PI;
void mascotBoard;

// The hot-air balloon: candy-striped, drifting slowly round above the town.
const balloon = new THREE.Group(); world.add(balloon);
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const ctx = c.getContext('2d'); const cols = ['#ff5f97', '#fffaf0', '#ffd166', '#fffaf0', '#8fb8ff', '#fffaf0'];
  for (let i = 0; i < 12; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(i * 512 / 12, 0, 512 / 12 + 1, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const env = mesh(new THREE.SphereGeometry(1, 36, 24), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), balloon, 0, 9, 0, 6, 6.8, 6, false);
  void env;
  mesh(new THREE.CylinderGeometry(2.0, 0.9, 3, 24, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide }), balloon, 0, 2.2, 0, 1, 1, 1, false);
  cube(balloon, 0, -1.2, 0, 1.8, 1.2, 1.8, mat('#a0673f', 0.9), false);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const r = cube(balloon, sx * 0.85, 0.3, sz * 0.85, 0.05, 2.6, 0.05, mat('#5a4030'), false); r.rotation.set(sz * 0.08, 0, -sx * 0.08); }
  balloon.userData.banner = null;
}
function balloonBanner() {
  if (balloon.userData.banner) balloon.remove(balloon.userData.banner);
  const name = state.profile?.name ? `${state.profile.name}'s Candy Shop` : 'the Candy Shop';
  const g = new THREE.Group(); g.position.set(0, -4.2, 0); balloon.add(g);
  for (const sx of [-1, 1]) cube(g, sx * 3.2, 1.6, 0, 0.04, 3.0, 0.04, mat('#5a4030'), false);
  board(g, [{ text: `Visit ${name}!`, size: 0.6, color: '#c2456b' }, { text: 'On Sugarbell Lane', size: 0.42 }], 0, 0, 0, 7, 1.8, '#fff8ec', '#6a463e', { frame: '#ff5f97' });
  balloon.userData.banner = g; balloon.userData.bannerName = name;
}

function syncMarketing() {
  sandwich.visible = !!state.owned.mk_sandwich; sandwichBlock.off = !state.owned.mk_sandwich;
  decor.townFlags.visible = !!state.owned.mk_flags;
  mascot.root.visible = !!state.owned.mk_dancer; mascotBlock.off = !state.owned.mk_dancer;
  balloon.visible = !!state.owned.mk_balloon;
  if (balloon.visible && balloon.userData.bannerName !== (state.profile?.name ? `${state.profile.name}'s Candy Shop` : 'the Candy Shop')) balloonBanner();
}
let mkClock = 0;
const tmpV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function updateMarketing(dt) {
  mkClock += dt;
  if (sandwich.visible) {
    sandwich.userData.pop.rotation.z = Math.sin(mkClock * 1.5) * 0.07;
    const knot = sandwich.userData.knot;
    sandwich.userData.balloons.forEach((b, i) => {
      const h = b.userData.home;
      b.position.set(h.x + Math.sin(mkClock * 1.1 + i * 2) * 0.12, h.y + Math.sin(mkClock * 1.8 + i) * 0.15, h.z + Math.cos(mkClock * 0.9 + i) * 0.1);
      b.rotation.z = Math.sin(mkClock * 1.2 + i * 2) * 0.1;
      // The string runs from the knot up to the bottom of the balloon.
      const end = tmpV.set(b.position.x, b.position.y - 0.5, b.position.z), dir = end.clone().sub(knot), len = dir.length();
      const str = b.userData.string; str.position.copy(knot).addScaledVector(dir, 0.5); str.scale.set(0.025, len, 0.025);
      str.quaternion.setFromUnitVectors(UP, dir.normalize());
    });
  }
  if (mascot.root.visible) { // a happy little dance: bounce, sway, wave the sign
    const t = mkClock * 3.2;
    mascot.model.position.y = Math.abs(Math.sin(t)) * 0.35;
    mascot.model.rotation.y = MASCOT_FACE + Math.sin(t * 0.5) * 0.6;
    mascot.model.rotation.z = Math.sin(t) * 0.12;
    mascot.limbs[0].rotation.x = Math.sin(t) * 0.5; mascot.limbs[1].rotation.x = -Math.sin(t) * 0.5;
    mascot.limbs[2].rotation.x = -1.2 + Math.sin(t * 2) * 0.3; mascot.limbs[3].rotation.x = -1.3 - Math.sin(t * 2) * 0.3;
    mascotSign.rotation.z = Math.sin(t) * 0.25; mascotSign.position.y = Math.sin(t * 2) * 0.12;
  }
  if (balloon.visible) {
    const a = mkClock * 0.035;
    balloon.position.set(Math.cos(a) * 42, 34 + Math.sin(mkClock * 0.4) * 1.5, 10 + Math.sin(a) * 42);
    balloon.rotation.y = -a;
  }
}
syncMarketing();

// ---------------------------------------------------------------------------
// Finding the way out: from inside, the hidden front wall leaves a glowing door outline and
// an arrow on the floor. And after hours, Sugar & Spice and City Hall lock their doors (if
// you're inside at closing you can still get out).
// ---------------------------------------------------------------------------
for (const e of exits) e.arrow.position.y = groundAt(e.inside.x, e.inside.z, e.group.position.y + 1.2) - e.group.position.y + 0.03; // the floor just inside, not upstairs
const afterHours = [
  { site: spice, lock: spice.solidAt(0, -0.35, SCALE.doorWidth + 0.8, 0.5, -1, 9), door: spice.toWorld(0, 1.8), msg: 'Sugar & Spice is closed for the night. Come back when it opens at 6 AM!' },
  { site: decor.cityHall.site, lock: decor.cityHall.site.solidAt(0, -0.35, 4.8, 0.5, -1, 12), door: decor.cityHall.door, msg: 'City Hall is closed for the night. Come back when it opens at 6 AM!' },
  { site: decor.southside.robots.site, lock: decor.southside.robots.site.solidAt(-6, -0.35, SCALE.doorWidth + 0.8, 0.5, -1, 9), door: decor.southside.robots.door, msg: 'Bolt & Gear Robotics is closed for the night. Come back at 6 AM!' },
  { site: decor.southside.library.site, lock: decor.southside.library.site.solidAt(0, -0.35, 5.0, 0.5, -1, 9), door: decor.southside.library.door, msg: 'The library is closed for the night. Come back at 6 AM!' },
  { site: decor.southside.school.site, lock: decor.southside.school.site.solidAt(20.5, -0.35, SCALE.doorWidth + 0.8, 0.5, -1, 9), door: decor.southside.school.door, msg: 'Coal Creek Elementary is closed for the night. School starts again at 6 AM!' },
  { site: decor.southside.birdie.site, lock: decor.southside.birdie.site.solidAt(0, -0.35, SCALE.doorWidth + 0.8, 0.5, -1, 9), door: decor.southside.birdie.door, msg: 'The Birdie Bar is closed for the night. Come back at 6 AM!' },
];
for (const a of afterHours) {
  a.lock.off = true;
  interactables.push({ ...a.door, r: 2.8, when: () => !DN.isOpen(state.clock) && currentRoom?.site !== a.site, prompt: () => ({ ok: false, text: a.msg }), use() {} });
}
function updateExitsAndLocks() {
  const pulse = 0.55 + Math.sin(performance.now() / 300) * 0.3, py = player.position.y;
  EXIT_MAT.opacity = pulse;
  for (const e of exits) e.group.visible = !e.site.facade.visible && py < e.group.position.y + 3.5;
  const open = DN.isOpen(state.clock);
  for (const a of afterHours) a.lock.off = open || currentRoom?.site === a.site;
}

// ---------------------------------------------------------------------------
// The shops you can buy and fix up (flower shop, coffee shop, bookstore). Each starts run
// down inside; the fix-up plan by the door lists renovations that make it lovely.
// ---------------------------------------------------------------------------
const SHOP_NAMES = { flowerShop: 'Bloom & Petal Flowers', coffeeShop: 'The Daily Grind', bookShop: 'Chapter & Verse Books' };
const DULL = new THREE.Color('#8a8680');
function syncShops() {
  for (const [kind, shop] of Object.entries(decor.shops)) {
    const owned = !!state.owned[kind], list = Econ.RENOVATIONS[kind], front = state.owned[list[0].id];
    shop.lock.off = owned;
    shop.boarded.sale.visible = !owned;
    for (const g of shop.boarded.rundown) g.visible = !front;
    for (const m of shop.site.paint) { m.userData.orig ??= m.color.clone(); m.color.copy(m.userData.orig); if (!front) m.color.lerp(DULL, m.map ? 0.25 : 0.45).multiplyScalar(0.88); }
    for (const r of list) { const f = shop.inside.fix[r.id]; if (!f) continue; setPart(f.before, !state.owned[r.id]); setPart(f.after, !!state.owned[r.id]); }
    const lightsFixed = list.some(r => r.id.endsWith('_lights') && state.owned[r.id]);
    shop.inside.light.intensity = lightsFixed ? 12 : 3;
  }
}
const renPanel = document.createElement('div'); renPanel.className = 'picker'; renPanel.hidden = true; document.querySelector('#game').append(renPanel);
let renKind = null;
function renderRenovations() {
  const list = Econ.RENOVATIONS[renKind], done = list.filter(r => state.owned[r.id]).length;
  renPanel.innerHTML = `<div class="picker-card mk-card" role="dialog" aria-label="Fix-up plan">
    <h2>Fix up ${SHOP_NAMES[renKind]}</h2>
    <p>${done === list.length ? '<span class="mk-pace">All fixed up — it looks wonderful!</span>' : `Pick something to fix up or add. <span class="mk-pace">${done} of ${list.length} done</span> · you have $${state.coins}`}</p>
    <div class="mk-grid">${list.map(r => { const owned = state.owned[r.id]; return `<div class="mk-item${owned ? ' owned' : ''}"><span class="mk-icon">${r.icon}</span><b>${r.name}</b><small>${r.blurb}</small>${owned ? '<span class="mk-owned">✓ Done</span>' : `<button data-fix="${r.id}" ${state.coins >= r.price ? '' : 'disabled'}>Fix · $${r.price}</button>`}</div>`; }).join('')}</div>
    <div class="picker-actions"><button data-act="close" class="primary">Done</button></div></div>`;
}
renPanel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.act === 'close') return closePicker();
  const r = Econ.RENOVATIONS[renKind].find(x => x.id === b.dataset.fix); if (!r) return;
  const res = Econ.buyUpgrade(state, r.id); if (!res.ok) return fail(res.reason);
  SOUNDS.machineDone(); floatCoins(-r.price); changed(); syncShops(); renderRenovations();
  const list = Econ.RENOVATIONS[renKind];
  if (list.every(x => state.owned[x.id])) celebrate('All fixed up!', `${SHOP_NAMES[renKind]} looks wonderful.`, '✨🏆✨');
  else celebrate(`${r.icon} ${r.name}!`, 'Looking better already.', '✨🔨✨');
});
for (const [kind, shop] of Object.entries(decor.shops)) {
  interactables.push({
    ...shop.inside.clipboard, r: 2.2,
    prompt() { const list = Econ.RENOVATIONS[kind], done = list.filter(r => state.owned[r.id]).length; return { ok: true, text: done === list.length ? 'Fix-up plan · all done!' : `Fix-up plan · ${done}/${list.length} done` }; },
    use() { renKind = kind; pickerOpen = true; renPanel.hidden = false; renderRenovations(); releaseAll(); },
  });
}
syncShops();

// ---------------------------------------------------------------------------
// Flowers: pick them from pots, beds and fields around town (they grow back), put them out
// as bouquets on the flower shop's bucket stands, and townsfolk come in to buy them from the
// florist at the counter.
// ---------------------------------------------------------------------------
const FS = decor.shops.flowerShop, FSI = FS.inside;
const fw = (x, z) => FS.site.toWorld(x, z);
const BLOOMS = ['#f37c9c', '#ffd166', '#c98bdb', '#ff8a65', '#8fb8ff', '#fffaf0', '#e8455a', '#ffb3c8', '#9fd9a8'];
const bloomMats = {}, bloomMat = c => (bloomMats[c] ??= mat(c, 0.45));
const FLOWER_MAT = { wrap: mat('#fff3e4', 0.7), wrapPink: mat('#f9c6d3', 0.7), stem: mat('#5f9a5c', 0.8), leaf: mat('#78a969', 0.8), pot: mat('#c8714f', 0.8), soil: mat('#6b4a3a', 1), eye: mat('#ffd166', 0.5) };
// A wrapped bouquet: paper cone, stems and a handful of blooms (seed picks the colours).
function makeBouquet(seed, sc = 1) {
  const g = new THREE.Group(); g.scale.setScalar(sc);
  const cone = mesh(coneGeo, seed % 2 ? FLOWER_MAT.wrap : FLOWER_MAT.wrapPink, g, 0, 0.34, 0, 0.26, 0.62, 0.26); cone.rotation.x = Math.PI;
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, r = k ? 0.13 : 0;
    ball(g, Math.cos(a) * r, 0.72 + (k % 3) * 0.05, Math.sin(a) * r, 0.11, 0.09, 0.11, bloomMat(BLOOMS[(seed + k * (1 + seed % 3)) % BLOOMS.length]));
  }
  for (const sx of [-1, 1]) ball(g, sx * 0.17, 0.62, 0, 0.07, 0.14, 0.05, FLOWER_MAT.leaf);
  g.traverse(o => { o.castShadow = false; });
  return g;
}
// Bouquets for sale on the front tier of the bucket stands.
const bouquetSlots = FSI.slots.map((p, i) => { const b = makeBouquet(i * 3 + 1, 1.2); b.position.set(p.x, p.y, p.z); b.visible = false; FS.site.g.add(b); return b; });
function syncBouquets() {
  const shown = new Set(state.flowerDisplay.filter(d => !d.taken).map(d => d.slot));
  bouquetSlots.forEach((b, i) => { b.visible = !!state.owned.fl_buckets && shown.has(i); });
}

// Flower patches and pots around town. Each spot is nudged to the nearest clear ground.
const onStreet = (x, z) => (Math.abs(x) < 9 && z > -33 && z < 75) || Math.abs(z - 12) < 8;
function clearSpot(x0, z0, pot) {
  for (let r = 0; r <= 8; r += 0.5) for (let a = 0; a < 6.28; a += 0.4) {
    const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
    const ground = groundAt(x, z);
    const ok = pot ? ground <= SW + 0.05 && !onStreet(x, z) : onLawn(x, z);
    if (ok && !hits(x, z) && !hits(x + 1, z) && !hits(x - 1, z) && !hits(x, z + 1) && !hits(x, z - 1)) return { x, z, y: ground };
  }
  return null;
}
const PATCH_SPOTS = [
  // pots on the paved squares and sidewalks
  [-10.8, -36, 1], [10.8, -36, 1], [-11, -2, 1], [11, 26, 1], [-11, 44, 1], [11, 63, 1], [24, 8, 1],
  // beds and lawns in the park, gardens and fields at the edge of town
  [28, 45, 0], [36, 30, 0], [36, 60, 0], [-30, -60, 0], [30, -62, 0], [-46, -22, 0], [46, -40, 0], [-40, 58, 0], [20, -84, 0], [-22, -86, 0], [-48, 30, 0],
];
const patchSparkleMat = new THREE.MeshBasicMaterial({ color: "#fff6c8" }), sparkleGeo = new THREE.OctahedronGeometry(0.16);
const patches = [];
function buildPatches() { // runs at the end of setup, once the collision boxes are all in
PATCH_SPOTS.forEach(([x0, z0, pot], i) => {
  const spot = clearSpot(x0, z0, pot); if (!spot) return;
  const g = new THREE.Group(); g.position.set(spot.x, spot.y, spot.z); world.add(g);
  const colors = [BLOOMS[i % BLOOMS.length], BLOOMS[(i + 3) % BLOOMS.length]];
  if (pot) {
    mesh(cylGeo, FLOWER_MAT.pot, g, 0, 0.35, 0, 1.0, 0.7, 1.0); mesh(cylGeo, FLOWER_MAT.pot, g, 0, 0.72, 0, 1.12, 0.12, 1.12);
    mesh(cylGeo, FLOWER_MAT.soil, g, 0, 0.75, 0, 0.9, 0.04, 0.9, false);
    colliders.push({ x: spot.x, z: spot.z, w: 1.1, d: 1.1 });
  } else for (let k = 0; k < 6; k++) ball(g, Math.cos(k) * 0.55, 0.12, Math.sin(k) * 0.55, 0.32, 0.16, 0.22, FLOWER_MAT.leaf);
  const base = pot ? 0.75 : 0.05;
  const heads = new THREE.Group(); heads.position.y = base; g.add(heads);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9, r = k ? 0.32 : 0, h = 0.45 + (k % 3) * 0.12;
    mesh(cylGeo, FLOWER_MAT.stem, heads, Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.04, h, 0.04, false);
    ball(heads, Math.cos(a) * r, h + 0.04, Math.sin(a) * r, 0.15, 0.08, 0.15, bloomMat(colors[k % 2]));
    ball(heads, Math.cos(a) * r, h + 0.09, Math.sin(a) * r, 0.05, 0.04, 0.05, FLOWER_MAT.eye);
  }
  const sparkle = mesh(sparkleGeo, patchSparkleMat, g, 0, base + 1.3, 0, 1, 1, 1, false);
  const p = { id: `p${i}`, x: spot.x, z: spot.z, g, heads, sparkle, phase: i * 1.7 };
  patches.push(p);
  interactables.push({
    x: spot.x, z: spot.z, r: 2.1,
    prompt() {
      const left = state.patches[p.id];
      if (left > 0) return { ok: false, text: `These flowers are growing back — ready in ${Math.ceil(left)}s` };
      return Econ.spaceLeft(state) > 0 ? { ok: true, text: 'Pick flowers 🌷' } : { ok: false, text: 'Your bag is full — make room to pick flowers' };
    },
    use() {
      const r = Econ.pickFlowers(state, p.id); if (!r.ok) return fail(r.reason);
      SOUNDS.pickup(); changed();
      toast(state.owned.fl_buckets ? 'Picked a bunch of flowers! Put them out at your flower shop.' : state.owned.flowerShop ? 'Picked a bunch of flowers! Add bucket stands to your flower shop to sell them.' : 'Picked a bunch of flowers!', 'good');
    },
  });
});
}
let flowerClock = 0;
function syncPatches(dt) {
  flowerClock += dt;
  for (const p of patches) {
    const left = state.patches[p.id] ?? 0, grown = left > 0 ? Math.max(0.08, 1 - left / Econ.RULES.flowerRegrow) : 1;
    p.heads.scale.setScalar(grown); p.sparkle.visible = left <= 0;
    if (left <= 0) { p.sparkle.rotation.y = flowerClock * 2 + p.phase; p.sparkle.position.y = (p.heads.position.y + 1.3) + Math.sin(flowerClock * 2.5 + p.phase) * 0.12; }
  }
}

// Putting bouquets out: press E near either stand.
for (const sx of [-1, 1]) interactables.push({
  ...fw(sx * 5.3, -6), r: 2.8, when: () => !!state.owned.flowerShop,
  prompt() {
    const n = state.flowerDisplay.length, max = Econ.RULES.flowerSlots, price = Econ.ITEMS.flowers.sellPrice;
    if (!state.owned.fl_buckets) return { ok: false, text: 'Add flower bucket stands (fix-up plan by the door) to sell bouquets' };
    if (state.inv.flowers > 0 && n < max) { const k = Math.min(max - n, state.inv.flowers); return { ok: true, text: `Put out ${k} bouquet${k === 1 ? '' : 's'} — $${price} each  ·  ${n}/${max}` }; }
    if (state.inv.flowers > 0) return { ok: false, text: 'The stands are full — wait for customers' };
    return { ok: false, text: `${n}/${max} bouquets  ·  pick flowers around town to make more` };
  },
  use() {
    const r = Econ.stockFlowers(state); if (!r.ok) return fail(r.reason);
    SOUNDS.place(); changed(); syncBouquets();
    toast(`Put out ${r.n} bouquet${r.n === 1 ? '' : 's'}! Customers will come buy them.`, 'good');
  },
});

// The florist minds the till while the shop is open.
const florist = makeCharacter({ ...randomLook(), costume: 'none', apron: 'apron', apronColor: '#7cc4a4' });
{ const p = fw(FSI.florist.x, FSI.florist.z); florist.root.position.set(p.x, groundAt(p.x, p.z, 1), p.z); florist.model.rotation.y = FS.site.rot; florist.root.visible = false; world.add(florist.root); }

// Flower customers: in from the sidewalk, look at the stand, take a bouquet, pay, and leave.
let lastFlowerSpawn = -99;
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function spawnFlowerBuyer(entry) {
  const side = Math.random() < 0.5 ? -1 : 1, slot = FSI.slots[entry.slot];
  const ch = takeCharacter(), start = fw(side * 12, 5.6);
  ch.root.position.set(start.x, groundAt(start.x, start.z), start.z); world.add(ch.root);
  const look = fw(slot.x - slot.side * 1.4, slot.z);
  const c = { ...ch, ch, kind: 'flowerBuyer', bouquet: entry, side, phase: 'arriving', wait: 0, faceTo: null,
    path: [fw(side * 3, 5.6), fw(0, 3.0), fw(0, -1.5), look], standYaw: yawTo(look, fw(slot.x, slot.z)) };
  entry.customer = c; customers.push(c); lastFlowerSpawn = gameTime;
}
const insideFlowerShop = c => { const l = FS.site; const dx = c.root.position.x - l.x, dz = c.root.position.z - l.z; return dx * l.s + dz * l.c < -0.5; }; // local z < 0
function stepFlowerBuyer(c, dt) {
  if (c.phase === 'arriving' && !DN.isOpen(state.clock) && !insideFlowerShop(c)) { // closed: head back home
    c.bouquet.customer = null; c.phase = 'leaving'; c.path = [fw(c.side * 12, 5.6)]; c.wait = 0;
  }
  if (c.wait > 0) { c.wait -= dt; animateWalk(c, false, dt); if (c.faceTo !== null) turnToward(c.model, c.faceTo, dt, 8); return; }
  if (!walk(c, dt, CUSTOMER_SPEED)) return;
  if (c.phase === 'arriving') { c.phase = 'browsing'; c.wait = 1.8; c.faceTo = c.standYaw; }
  else if (c.phase === 'browsing') {
    c.bouquet.taken = true; syncBouquets();
    c.carry = makeBouquet(c.bouquet.slot * 3 + 1, 0.55); c.carry.position.set(0.02, -1.0, 0.12); c.hand.parent.add(c.carry);
    c.phase = 'toTill'; c.path = [fw(1.6, -7.0), fw(FSI.till.x, FSI.till.z)];
  } else if (c.phase === 'toTill') { c.phase = 'paying'; c.wait = 1.4; c.faceTo = FS.site.rot + Math.PI; }
  else if (c.phase === 'paying') {
    const price = Econ.sellBouquet(state, c.bouquet); c.bouquet = null;
    if (Math.hypot(player.position.x - c.root.position.x, player.position.z - c.root.position.z) < 30) SOUNDS.sale();
    floatCoins(price); changed(); syncBouquets();
    c.phase = 'leaving'; c.path = [fw(0, -1.5), fw(0, 3.0), fw(-c.side * 3, 5.6), fw(-c.side * 12, 5.6)];
  } else if (c.phase === 'leaving') { recycleCharacter(c); c.gone = true; }
}
function updateFlowers(dt) {
  Econ.growFlowers(state, dt);
  syncPatches(dt);
  const open = DN.isOpen(state.clock), selling = state.owned.flowerShop && state.owned.fl_buckets;
  florist.root.visible = !!state.owned.flowerShop && open;
  if (!selling || !open) return;
  for (const d of state.flowerDisplay) if (!d.customer && !d.taken && d.sellIn > 0) d.sellIn -= dt;
  const due = state.flowerDisplay.find(d => !d.customer && !d.taken && d.sellIn <= 0);
  if (due && gameTime - lastFlowerSpawn > 7) spawnFlowerBuyer(due);
}
syncBouquets();

// ---------------------------------------------------------------------------
// The bakery shelves: put things from your bag away and take them back whenever you like.
// Press E anywhere near either shelf; a big tap-to-move panel does the rest.
// ---------------------------------------------------------------------------
const PANTRY_SHELVES = [-14, 14];
const pantrySlots = [];
for (const sx of PANTRY_SHELVES) for (const y of [1.15, 2.05, 0.25, 2.95]) for (const dx of [-2.2, -1.1, 0, 1.1, 2.2]) {
  const g = new THREE.Group(); g.position.set(sx + dx, 0.3 + y + 0.05, -49.0); candy.g.add(g); pantrySlots.push(g);
}
for (const sx of PANTRY_SHELVES) label(candy.g, 'MY BAKERY SHELF', sx, 4.32, -48.55, 3.4, 0.42, '#2f8f8a', '#ffffff');
const PM = { slab: mat('#5c3423', 0.55), square: mat('#7a4a32', 0.5), sack: mat('#fffaf0', 0.95), tie: mat('#c9b48e'), band: mat('#87b7cf'),
  box: mat('#fbe7c6', 0.8), boxBand: mat('#f3a6bd', 0.7), cap: mat('#ffffff', 0.5), bow: mat('#e0457d') };
const pantryMats = {};
function pantryModel(id, extra) {
  const g = new THREE.Group();
  if (id === 'chocolate') {
    cube(g, 0, 0.1, 0, 0.8, 0.2, 0.5, PM.slab);
    for (const x of [-0.26, 0, 0.26]) for (const z of [-0.12, 0.12]) cube(g, x, 0.21, z, 0.2, 0.04, 0.18, PM.square, false);
  } else if (id === 'sugar') {
    mesh(cylGeo, PM.sack, g, 0, 0.27, 0, 0.52, 0.54, 0.4); ball(g, 0, 0.57, 0, 0.21, 0.11, 0.17, PM.sack);
    mesh(cylGeo, PM.tie, g, 0, 0.63, 0, 0.09, 0.09, 0.09); cube(g, 0, 0.29, 0.2, 0.33, 0.19, 0.03, PM.band, false);
  } else if (id === 'gelatin') {
    cube(g, 0, 0.32, 0, 0.5, 0.64, 0.32, PM.box); cube(g, 0, 0.38, 0, 0.51, 0.2, 0.33, PM.boxBand, false);
  } else if (id.startsWith('color')) {
    const m = pantryMats[id] ??= mat(Econ.ITEMS[id].hex, 0.35);
    mesh(cylGeo, m, g, 0, 0.26, 0, 0.3, 0.52, 0.3); mesh(cylGeo, PM.cap, g, 0, 0.6, 0, 0.12, 0.18, 0.12);
  } else if (id === 'gumballs') {
    mesh(boxGeo, bagFilm, g, 0, 0.3, 0, 0.44, 0.6, 0.26, false);
    for (let k = 0; k < 6; k++) ball(g, -0.1 + (k % 2) * 0.2, 0.11 + Math.floor(k / 2) * 0.16, 0, 0.09, 0.09, 0.09, pantryMats['gb' + k] ??= mat(['#f37c9c', '#ffd166', '#7bd389', '#8fb8ff', '#c98bdb', '#ff9f80'][k], 0.35));
    cube(g, 0, 0.64, 0, 0.24, 0.07, 0.14, PM.bow);
  } else if (id === 'chocolateBar') {
    chocolateBar(g, 0, 0, 0, 0.95); chocolateBar(g, 0, 0.22, 0, 0.9).rotation.y = 0.15;
  } else if (id === 'gummyBag') {
    g.add(gummyBagModel(extra ?? ['colorRed'], 0.85));
  } else if (id === 'lollipop') {
    const l = makeLolly(extra ?? 'colorRed', 0.62); l.rotation.z = 0.12; g.add(l);
  } else if (id === 'cottonCandy') {
    g.add(makeCottonCandy(extra ?? 'colorRed', 0.55));
  } else if (id === 'marshmallow') {
    g.add(makeRocket(0.55));
  } else if (id === 'flowers') {
    g.add(makeBouquet(Math.floor(Math.random() * 9), 0.85));
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
let pantryShown = '';
function syncPantry() {
  const list = [];
  let bag = 0, lolly = 0, cot = 0;
  for (const id of Object.keys(Econ.ITEMS)) for (let i = 0; i < state.pantry[id]; i++) {
    list.push([id, id === 'gummyBag' ? state.pantryBags[bag++] : id === 'lollipop' ? state.pantryLollies[lolly++] : id === 'cottonCandy' ? state.pantryCottons[cot++] : undefined]);
  }
  const sig = JSON.stringify(list);
  if (sig === pantryShown) return;
  pantryShown = sig;
  pantrySlots.forEach((slot, i) => {
    const want = list[i] ? JSON.stringify(list[i]) : '';
    if (slot.userData.shown === want) return;
    slot.userData.shown = want;
    while (slot.children.length) slot.remove(slot.children[0]);
    if (list[i]) slot.add(pantryModel(...list[i]));
  });
}
const pantryPanel = document.createElement('div'); pantryPanel.className = 'picker'; pantryPanel.hidden = true; document.querySelector('#game').append(pantryPanel);
function pantryTiles(counts, act) {
  const ids = Object.keys(Econ.ITEMS).filter(id => counts[id] > 0);
  if (!ids.length) return `<p class="pantry-empty">${act === 'store' ? 'Your bag is empty.' : 'Nothing on the shelves yet.'}</p>`;
  return `<div class="pantry-tiles">${ids.map(id => `<button class="pantry-tile" data-${act}="${id}" title="${Econ.ITEMS[id].name}">${ICONS[id]}<span class="count">${counts[id]}</span><span class="name">${Econ.ITEMS[id].plural}</span></button>`).join('')}</div>`;
}
function renderPantry() {
  const MAKER = { lollipop: 'lollipopMachine', gummyBag: 'gummyMachine', cottonCandy: 'cottonMachine', marshmallow: 'rocketMachine' };
  const kits = Econ.KITS.filter(k => !MAKER[k.id] || state.owned[MAKER[k.id]]).map(k => { // only candies you have a machine for
    const plan = Econ.kitPlan(state, k);
    const note = plan.ready ? 'In your bag ✓' : plan.short.length ? `Needs ${plan.short.join(' + ')}` : `Takes ${plan.count}`;
    return `<button class="pantry-kit" data-kit="${k.id}" ${plan.ready || plan.short.length || plan.count > Econ.spaceLeft(state) ? 'disabled' : ''}>${ICONS[k.icon]}<b>${k.name}</b><small>${note}</small></button>`;
  }).join('');
  pantryPanel.innerHTML = `<div class="picker-card pantry-card" role="dialog" aria-label="Bakery shelves">
    <h2>My bakery shelves</h2>
    <p>Tap something to move it. Keep ingredients here so you're always ready to make candy.</p>
    <div class="pantry-cols">
      <section><h3>🎒 My bag <small>${Econ.carried(state)}/${Econ.bagSize(state)}</small></h3><small class="pantry-hint">Tap to put it on the shelf ➜</small>${pantryTiles(state.inv, 'store')}
        <button class="pantry-all" data-act="storeAll" ${Econ.carried(state) && Econ.pantryLeft(state) ? '' : 'disabled'}>Put everything away</button></section>
      <section><h3>🧺 Shelves <small>${Econ.stored(state)}/${Econ.RULES.pantryCap}</small></h3><small class="pantry-hint">⬅ Tap to put it in your bag</small>${pantryTiles(state.pantry, 'take')}
        <button class="pantry-all" data-act="takeAll" ${Econ.stored(state) && Econ.spaceLeft(state) ? '' : 'disabled'}>Take everything</button></section>
    </div>
    <h3 class="pantry-kits-title">Grab what I need to make…</h3>
    <div class="pantry-kits">${kits}</div>
    <div class="picker-actions"><button data-act="close" class="primary">Done</button></div></div>`;
}
pantryPanel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.act === 'close') return closePicker();
  let r;
  if (b.dataset.store) r = Econ.storeItem(state, b.dataset.store);
  else if (b.dataset.take) r = Econ.takeItem(state, b.dataset.take);
  else if (b.dataset.act === 'storeAll') r = Econ.storeAll(state);
  else if (b.dataset.act === 'takeAll') r = Econ.takeAll(state);
  else if (b.dataset.kit) r = Econ.takeKit(state, Econ.KITS.find(k => k.id === b.dataset.kit));
  if (!r) return;
  if (!r.ok) { renderPantry(); return fail(r.reason); }
  (b.dataset.store || b.dataset.act === 'storeAll' ? SOUNDS.place : SOUNDS.pickup)();
  changed(); syncPantry(); renderPantry();
});
function openPantry() { pickerOpen = true; pantryPanel.hidden = false; renderPantry(); releaseAll(); }
for (const sx of PANTRY_SHELVES) interactables.push({
  ...candy.toWorld(sx, -47.9), r: 3.6,
  prompt() { const n = Econ.stored(state); return { ok: true, text: n ? `My bakery shelves · ${n} thing${n === 1 ? '' : 's'} stored` : 'My bakery shelves · put things away for later' }; },
  use() { openPantry(); },
});

// ---------------------------------------------------------------------------
// The telescope in Maple Manor's front bedroom: zoom in on the town and the hills.
// ---------------------------------------------------------------------------
let peering = null, fovBeforeScope = 50;
function lookThrough(scope) {
  peering = { scope, yaw0: camYaw, pitch0: camPitch };
  player.position.set(scope.stand.x, groundAt(scope.stand.x, scope.stand.z, scope.level), scope.stand.z);
  avatar.rotation.set(0, scope.faceYaw, 0);
  fovBeforeScope = camera.fov; cameraSnap = false;
  toast('Wow, you can see all of Sugarbell! Drag to look around · E or WASD to step back.', 'good');
}
function stopPeering() {
  peering = null; camera.fov = fovBeforeScope; camera.updateProjectionMatrix(); cameraSnap = true;
}
for (const h of decor.homes) if (h.telescope) {
  const scope = h.telescope;
  interactables.push({
    ...scope.stand, r: 1.8, y: scope.level,
    prompt() { return peering ? { ok: true, text: 'Step back from the telescope' } : { ok: true, text: 'Look through the telescope' }; },
    use() { if (peering) stopPeering(); else if (!watching && !resting) lookThrough(scope); },
  });
}

// ---------------------------------------------------------------------------
// City Hall staff: townsfolk at their desks by day.
// ---------------------------------------------------------------------------
const hallWorkers = decor.cityHall.workers.map(spot => {
  const c = makeCharacter(randomLook());
  c.root.position.set(spot.x, spot.y, spot.z); c.model.rotation.y = spot.yaw; c.root.visible = false; world.add(c.root);
  return { ...c, spot, t: Math.random() * 10 };
});
const HALL = { x: 77, z: 12 };
// ---------------------------------------------------------------------------
// The south end of Sugarbell Lane (southside.js): Bolt & Gear Robotics, the library with its
// Teen Zone, and the Birdie Bar. People work and play there by day. You can build a robot,
// borrow a book, play video games, swing at the golf simulator, and grab pizza or a drink.
// ---------------------------------------------------------------------------
const SS = { robots: decor.southside.robots, lib: decor.southside.library, birdie: decor.southside.birdie, school: decor.southside.school };
const nearSouth = () => player.position.z > 55;
const clubMat = mat('#d7dde2', 0.3, { metalness: 0.7 });
function golfClub() {
  const g = new THREE.Group(); g.position.set(0.02, -0.74, 0.12); g.userData.keep = true;
  mesh(cylGeo, clubMat, g, 0, -0.55, 0.05, 0.05, 1.2, 0.05, false);
  cube(g, 0, -1.15, 0.14, 0.12, 0.1, 0.3, mat('#2b2f36', 0.4), false);
  return g;
}
function controller() {
  const g = new THREE.Group(); g.position.set(-0.1, -0.74, 0.22); g.userData.keep = true;
  cube(g, 0, 0, 0, 0.36, 0.08, 0.18, mat('#2b2f36', 0.4), false);
  for (const sx of [-1, 1]) ball(g, sx * 0.1, 0.05, 0, 0.03, 0.03, 0.03, mat(sx < 0 ? '#e8455a' : '#5b9bd5', 0.4));
  return g;
}
// A golf swing, k from 0 to 1: back, down through the ball, follow through.
function swingPose(ch, k, yaw) {
  let a, tw;
  if (k < 0.45) { const e = k / 0.45; a = -2.3 * e; tw = -0.7 * e; }
  else if (k < 0.6) { const e = (k - 0.45) / 0.15; a = -2.3 + 3.2 * e; tw = -0.7 + 1.4 * e; }
  else { const e = (k - 0.6) / 0.4; a = 0.9 * (1 - e); tw = 0.7 * (1 - e); }
  ch.limbs[2].rotation.x = ch.limbs[3].rotation.x = a; ch.model.rotation.y = yaw + tw;
}
const GOLF = [['HOLE IN ONE!', '#ffd166', 0.07], ['BIRDIE!', '#7cf0a0', 0.25], ['PAR', '#ffffff', 0.4], ['BOGEY', '#ffb38a', 1]];
function golfShot(bay) {
  const r = Math.random(), [text, color] = GOLF.find(g => r < g[2]);
  bay.scr.data.shot = { at: bay.scr.t, dx: Math.random() * 2 - 1, dy: Math.random() * 2 - 1, text, color };
  bay.ball.visible = false; bay.ballBack = 3.5;
  return text;
}
// The people who work and hang out down here.
const southFolk = [SS.robots, SS.lib, SS.birdie, SS.school].flatMap(b => b.workers).map((spot, i) => {
  const look = { ...randomLook(), costume: 'none' };
  if (spot.where === 'robot') Object.assign(look, { apron: 'apron', apronColor: '#f2994a', accessory: i % 2 ? 'glasses' : 'headphones' });
  if (spot.where === 'library' && spot.pose === 'stand') Object.assign(look, { accessory: 'glasses', topStyle: 'sweater', apron: 'none' });
  if (spot.where === 'teen') Object.assign(look, { accessory: i % 2 ? 'headphones' : 'none', topStyle: i % 2 ? 'hoodie' : 'varsity', apron: 'none' });
  if (spot.where === 'birdie' && spot.pose === 'stand') Object.assign(look, i % 2 ? { accessory: 'chefHat', apron: 'apron', apronColor: '#ffffff' } : { apron: 'apron', apronColor: '#2f7a4a', accessory: 'none' });
  if (spot.pose === 'swing') Object.assign(look, { topStyle: 'polo', accessory: 'horseCap', apron: 'none' });
  if (spot.pose === 'teach') Object.assign(look, { body: spot.body, hair: spot.body === 'boy' ? (i % 2 ? 'short' : 'swoop') : (i % 2 ? 'bob' : 'long'), topStyle: spot.body === 'boy' ? 'polo' : 'sweater', top: spot.color, apron: 'none', accessory: spot.body === 'boy' ? 'glasses' : 'none', bottoms: spot.body === 'boy' ? 'jeans' : 'skirt', bottomsColor: '#4a4a52' });
  if (spot.pose === 'study') Object.assign(look, { apron: 'none' });
  const c = makeCharacter(look);
  if (spot.teacher) { const tag = label(c.root, spot.teacher, 0, 3.75, 0, 2.2, 0.5, '#fffaf0', '#2a3a5a', 900); tag.rotation.y = spot.yaw; }
  c.root.position.set(spot.x, spot.y, spot.z); c.model.rotation.y = spot.yaw; c.root.visible = false; world.add(c.root);
  if (spot.pose === 'swing') c.limbs[3].add(golfClub());
  if (spot.pose === 'game') c.limbs[3].add(controller());
  return { ...c, spot, t: Math.random() * 10, next: 2 + Math.random() * 6, sw: -1 };
});
function updateSouthFolk(dt) {
  const open = DN.isOpen(state.clock), near = nearSouth(), libDown = currentRoom?.name === 'Sugarbell Library';
  for (const w of southFolk) {
    w.root.visible = open && near && !(libDown && w.spot.upstairs);
    if (!w.root.visible) continue;
    w.t += dt;
    const p = w.spot.pose, L = w.limbs, yaw = w.spot.yaw;
    if (p === 'sit' || p === 'read' || p === 'game') { L[0].rotation.x = L[1].rotation.x = -1.45; }
    if (p === 'sit') { // chatting, and now and then a sip
      L[2].rotation.x = -0.3 + Math.sin(w.t * 0.8) * 0.15; L[3].rotation.x = -0.4 - Math.max(0, Math.sin(w.t * 0.5)) * 1.3;
      w.model.rotation.y = yaw + Math.sin(w.t * 0.4) * 0.3;
    } else if (p === 'read') { L[2].rotation.x = L[3].rotation.x = -1.1; w.model.rotation.y = yaw; }
    else if (p === 'game') { L[2].rotation.x = L[3].rotation.x = -1.05 + Math.sin(w.t * 9) * 0.06; w.model.rotation.y = yaw + Math.sin(w.t * 1.3) * 0.1; }
    else if (p === 'study') { L[0].rotation.x = L[1].rotation.x = -1.45; L[2].rotation.x = -0.95; L[3].rotation.x = -0.95 + Math.sin(w.t * 6) * 0.12; w.model.rotation.y = yaw; } // writing
    else if (p === 'teach') { L[3].rotation.x = -1.9 + Math.sin(w.t * 1.2) * 0.35; L[3].rotation.z = 0.25; L[2].rotation.x = -0.3 + Math.sin(w.t * 0.8) * 0.2; w.model.rotation.y = yaw + 0.45 * Math.sin(w.t * 0.4); } // pointing at the board
    else if (p === 'work') { L[2].rotation.x = -1.1 + Math.sin(w.t * 5) * 0.25; L[3].rotation.x = -1.2 - Math.abs(Math.sin(w.t * 5)) * 0.5; w.model.rotation.y = yaw; }
    else if (p === 'swing') {
      if (w.sw < 0 && (w.next -= dt) <= 0) w.sw = 0;
      if (w.sw >= 0) {
        const before = w.sw / 1.1; w.sw += dt; const k = Math.min(1, w.sw / 1.1);
        swingPose(w, k, yaw);
        if (before < 0.55 && k >= 0.55) golfShot(SS.birdie.bays[w.spot.bay]);
        if (k >= 1) { w.sw = -1; w.next = 6 + Math.random() * 6; }
      } else { L[2].rotation.x = L[3].rotation.x = 0.15; w.model.rotation.y = yaw + Math.sin(w.t * 0.6) * 0.1; }
    } else { w.model.rotation.y = yaw + Math.sin(w.t * 0.45) * 0.4; animateWalk(w, false, dt); }
  }
}

// Things to carry: a slice of pizza or a frosty mug, held for a while.
let heroCarry = null;
function carry(obj, seconds = 30) {
  if (heroCarry) heroCarry.obj.parent?.remove(heroCarry.obj);
  obj.position.set(0.02, -0.78, 0.2); hero.limbs[3].add(obj); heroCarry = { obj, left: seconds };
}
function pizzaSlice() {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.2, 0.45); sh.quadraticCurveTo(0, 0.52, 0.2, 0.45); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
  const m1 = new THREE.Mesh(geo, mat('#ffd36b', 0.7)); m1.rotation.x = -Math.PI / 2 + 0.3; g.add(m1);
  for (let k = 0; k < 3; k++) ball(g, (k - 1) * 0.07, 0.06 + k * 0.03, -0.18 - k * 0.07, 0.04, 0.012, 0.04, mat('#b8352a', 0.5));
  return g;
}
function frostyMug() {
  const g = new THREE.Group();
  mesh(cylGeo, mat('#e8a73a', 0.2, { transparent: true, opacity: 0.85 }), g, 0, 0.18, 0, 0.26, 0.34, 0.26);
  mesh(cylGeo, mat('#ffffff', 0.9), g, 0, 0.37, 0, 0.27, 0.06, 0.27);
  mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 14), mat('#e8f6ff', 0.2, { transparent: true, opacity: 0.7 }), g, 0.16, 0.2, 0).rotation.y = Math.PI / 2;
  return g;
}

// Build-a-Bot: your robot comes together piece by piece, waves, and joins the Hall of Fame.
let building = null;
interactables.push({
  ...SS.robots.buildAt, r: 2.6,
  prompt() {
    if (building) return { ok: false, text: `Building your robot… ${Math.round(Math.min(1, building.t / 4.6) * 100)}%` };
    return { ok: true, text: 'Build a robot! 🤖' };
  },
  use() {
    if (building) return;
    const color = ROBOT_COLORS[(state.robotsBuilt || 0) % ROBOT_COLORS.length], r = makeRobot(color, 0.75); // a new colour each time
    r.pieces.forEach(p => { p.visible = false; });
    SS.robots.buildSlot.add(r.g); building = { t: 0, color, robot: r };
    SOUNDS.machineStart(); toast('Click, clank, whirr… your robot is coming together!');
  },
});
let hallShown = '';
function updateBuildABot(dt) {
  const sig = (state.robots ?? []).join();
  if (sig !== hallShown) {
    hallShown = sig;
    SS.robots.hallSlots.forEach((slot, i) => { slot.clear(); const c = state.robots?.[i]; if (c) { const r = makeRobot(c, 0.6); r.arms[1].rotation.z = 0.6; slot.add(r.g); } });
  }
  const b = building; if (!b) return;
  b.t += dt;
  b.robot.pieces.forEach((p, i) => {
    const at = i * 0.85; p.visible = b.t > at;
    const k = THREE.MathUtils.clamp((b.t - at) / 0.3, 0, 1); p.scale.setScalar(k < 1 ? 0.4 + k * 0.75 : 1);
  });
  if (b.t > 4.6 && !b.done) {
    b.done = true; state.robots = [...(state.robots ?? []), b.color].slice(-8); state.robotsBuilt = (state.robotsBuilt || 0) + 1; changed();
    SOUNDS.machineDone(); toast(`Beep boop! You built robot #${state.robotsBuilt}! It's on the Robot Hall of Fame shelf.`, 'good');
  }
  if (b.done) { b.robot.arms[1].rotation.z = 2.4 + Math.sin(b.t * 8) * 0.4; b.robot.g.rotation.y = Math.sin(b.t * 3) * 0.4; b.robot.g.position.y = Math.abs(Math.sin(b.t * 6)) * 0.08; }
  if (b.t > 7.2) { SS.robots.buildSlot.remove(b.robot.g); building = null; }
}

// Coal Creek Elementary: say hi to the teachers.
for (const t of SS.school.teachers) interactables.push({
  ...t.talkAt, r: 2.2, when: () => DN.isOpen(state.clock),
  prompt: () => ({ ok: true, text: `Say hi to ${t.teacher} 👋` }),
  use() { SOUNDS.pickup(); notice(`🍎 ${t.teacher}: “${t.hi[Math.floor(Math.random() * t.hi.length)]}”`); },
});
// The library: borrow a book; upstairs, sit on a beanbag and play.
const BOOK_TITLES = ['The Gumdrop Galaxy', 'Twelve Cupcakes and a Dragon', 'The Secret of Sugarbell Creek', "Robots Don't Eat Candy (Or Do They?)",
  'How to Train Your Marshmallow', 'The Lollipop Detective', 'Pirates of the Chocolate Sea', 'My Best Friend Is a Bunny', 'The Great Bake-Off Mystery', 'Moonlight at the Gazebo',
  'The Girl Who Ran the Candy Shop', 'A Rocket Made of Marshmallows'];
interactables.push({
  ...SS.lib.checkoutAt, r: 2.4, y: 0.3,
  prompt: () => ({ ok: true, text: 'Check out a book 📚' }),
  use() {
    const title = BOOK_TITLES[Math.floor(Math.random() * BOOK_TITLES.length)];
    state.booksRead = (state.booksRead || 0) + 1; changed(); SOUNDS.pickup();
    notice(`📚 You checked out “${title}”! That's ${state.booksRead} book${state.booksRead === 1 ? '' : 's'} borrowed from the library.`);
  },
});
for (const b of SS.lib.beanbags.map(b => ({ ...b, rot: b.yaw, game: true }))) interactables.push({
  x: b.x, z: b.z, r: 1.8, y: SS.lib.FL2,
  prompt() { return seated === b ? { ok: true, text: 'Stop playing' } : { ok: true, text: 'Play video games 🎮' }; },
  use() {
    if (seated === b) return standFromBench();
    if (seated || watching || resting || peering) return;
    sitOnBench(b); hero.limbs[2].rotation.x = hero.limbs[3].rotation.x = -1.05;
    if (!heroPad) { heroPad = controller(); } hero.limbs[3].add(heroPad);
    toast("You're playing Sugar Rush Racer! Walk to get up whenever you like.", 'good');
  },
});
let heroPad = null;

// The Birdie Bar: take a swing in bay 1, buy a drink or a slice of pizza.
let heroSwing = null, heroClub = null;
const bay1 = SS.birdie.bays[0];
interactables.push({
  x: bay1.x, z: bay1.z, r: 2.4,
  prompt: () => heroSwing ? { ok: false, text: 'Fore!' } : { ok: true, text: 'Take a swing! ⛳' },
  use() {
    if (heroSwing || seated) return;
    player.position.set(bay1.standAt.x, groundAt(bay1.standAt.x, bay1.standAt.z), bay1.standAt.z);
    heroClub ??= golfClub(); hero.limbs[3].add(heroClub);
    heroSwing = { t: 0, yaw: bay1.yaw + Math.PI, hit: false };
  },
});
const shop = (at, price, label, make, msg) => interactables.push({
  ...at, r: 2.4,
  prompt: () => state.mayor ? { ok: true, text: `${label} — free for the mayor!` } : state.coins >= price ? { ok: true, text: `${label} — $${price}` } : { ok: false, text: `${label} — $${price} (you have $${state.coins})` },
  use() {
    const cost = state.mayor ? 0 : price;
    if (state.coins < cost) return fail(`You need $${price}`);
    if (cost) { state.coins -= cost; floatCoins(-cost); }
    changed(); SOUNDS.pickup(); carry(make()); toast(state.mayor ? `${msg} (On the house for the mayor!)` : msg, 'good');
  },
});
shop(SS.birdie.barAt, 2, 'Order a frosty mug', frostyMug, 'Cheers! A frosty mug, fresh from the tap. 🍺');
shop(SS.birdie.pizzaAt, 3, 'Buy a slice of pizza', pizzaSlice, 'Mmm, a hot slice of pizza! 🍕');

let southTime = 0;
function updateSouthside(dt) {
  southTime += dt;
  const near = nearSouth();
  decor.southside.update(dt, southTime, near);
  if (!near && !heroSwing) return;
  updateSouthFolk(dt);
  updateBuildABot(dt);
  SS.lib.racer.data.player = !!seated?.game;
  if (heroPad && !seated?.game && heroPad.parent) heroPad.parent.remove(heroPad);
  for (const bay of SS.birdie.bays) if (bay.ballBack > 0 && (bay.ballBack -= dt) <= 0) bay.ball.visible = true;
  if (heroSwing) {
    const before = heroSwing.t / 1.1; heroSwing.t += dt; const k = Math.min(1, heroSwing.t / 1.1);
    swingPose(hero, k, heroSwing.yaw);
    if (before < 0.55 && k >= 0.55) {
      const text = golfShot(bay1); SOUNDS.place();
      const good = text === 'BIRDIE!' || text === 'HOLE IN ONE!';
      if (good) { state.birdies = (state.birdies || 0) + 1; changed(); }
      setTimeout(() => toast(text === 'HOLE IN ONE!' ? '⛳ HOLE IN ONE! The whole bar cheers!' : text === 'BIRDIE!' ? `🐦 Birdie! That's ${state.birdies} so far.` : text === 'PAR' ? 'Par — a solid shot!' : 'Bogey… try another swing!', good ? 'good' : undefined), 2400);
    }
    if (k >= 1) { heroSwing = null; heroClub?.parent?.remove(heroClub); for (const l of hero.limbs) l.rotation.x = 0; }
  }
  if (heroCarry && (heroCarry.left -= dt) <= 0) { heroCarry.obj.parent?.remove(heroCarry.obj); heroCarry = null; }
}

// ---------------------------------------------------------------------------
// West of the old barricade (westside.js): CU and Sugarbell Hospital. Elevators, your dorm room,
// the food court, lectures, the buffalo pool and its water slide, and hospital visits.
// ---------------------------------------------------------------------------
const WS = decor.westside, CU = WS.college, HOSP = WS.hospital, POOL = WS.pool;
const nearWest = () => player.position.x < -58;
// The people: CU staff and students, doctors, nurses, surgeons, moms, patients and swimmers.
const SCRUBS = { nurse: '#5aa68a', surgeon: '#4f9a6e', doctor: '#ffffff' };
const westFolk = [...CU.workers, ...HOSP.workers, ...POOL.swimmers].map((spot, i) => {
  const look = { ...randomLook(), costume: 'none', apron: 'none' };
  const r = spot.role;
  if (r === 'clerk') Object.assign(look, { topStyle: 'polo', top: '#cfb87c', accessory: 'none' });
  if (r === 'cook') Object.assign(look, { apron: 'apron', apronColor: '#ffffff', accessory: 'chefHat' });
  if (r === 'student' && spot.pose !== 'wade') Object.assign(look, { topStyle: i % 3 ? 'hoodie' : 'varsity', top: i % 2 ? '#1d1d22' : '#cfb87c' });
  if (r === 'student' && spot.pose === 'wade') Object.assign(look, { topStyle: 'tee', top: ['#ff6f9a', '#5b9bd5', '#ffd166'][i % 3], accessory: 'none' });
  if (r === 'professor') Object.assign(look, { topStyle: 'sweater', top: i % 2 ? '#7a4a3a' : '#2a3a5a', accessory: 'glasses', bottoms: 'jeans', bottomsColor: '#4a4a52' });
  if (r === 'nurse' || r === 'surgeon') Object.assign(look, { topStyle: 'tee', top: SCRUBS[r], bottoms: 'joggers', bottomsColor: SCRUBS[r], shoeStyle: 'sneakers', shoes: '#ffffff', accessory: 'none' });
  if (r === 'doctor') Object.assign(look, { topStyle: 'chefCoat', top: '#ffffff', accessory: 'glasses', bottoms: 'jeans', bottomsColor: '#3a4a6a' });
  if (r === 'mom' || r === 'patient') Object.assign(look, { topStyle: 'tee', top: '#bfe0f2', accessory: 'none' });
  if (r === 'mom') look.body = 'girl';
  const c = makeCharacter(look);
  if (r === 'surgeon') { // cap and mask
    cube(c.model, 0, 2.2, 0.36, 0.5, 0.3, 0.08, mat('#bfe8d6', 0.8), false);
    ball(c.model, 0, 2.78, -0.02, 0.62, 0.32, 0.62, mat('#4f9a6e', 0.8));
  }
  if (r === 'mom') { // and her brand-new baby
    const bb = new THREE.Group(); bb.position.set(0.05, 1.32, 0.42); c.model.add(bb);
    mesh(capsuleGeo, mat('#f6a9bd', 0.9), bb, 0, 0, 0, 0.36, 0.38, 0.32).rotation.z = Math.PI / 2;
    ball(bb, 0.3, 0.05, 0, 0.16, 0.16, 0.16, mat(look.skin ?? '#f3cfae', 0.6));
  }
  if (spot.label) { const tag = label(c.root, spot.label, 0, 3.75, 0, 2.4, 0.5, '#fffaf0', '#2a3a5a', 900); tag.rotation.y = spot.yaw; }
  if (spot.pose === 'lie') {
    const b = spot.bed;
    c.root.position.set(b.feet.x, b.top + 0.2, b.feet.z); c.root.rotation.y = b.yaw; c.model.rotation.set(-Math.PI / 2, 0, 0);
  } else { c.root.position.set(spot.x, spot.y, spot.z); c.model.rotation.y = spot.yaw; }
  if (spot.pose === 'wade') c.model.position.y = -0.6;
  if (spot.pose === 'game') c.limbs[3].add(controller());
  c.root.visible = false; world.add(c.root);
  return { ...c, spot, t: Math.random() * 10 };
});
function updateWestFolk(dt) {
  const open = DN.isOpen(state.clock), near = nearWest(), py = player.position.y, inSite = currentRoom?.site;
  for (const w of westFolk) {
    const s = w.spot, hospital = s.site === HOSP.site;
    // Upper floors hide while you're downstairs inside, so their people do too. The hospital never closes.
    w.root.visible = near && (open || hospital) && !(inSite && inSite === s.site && (s.y ?? 0) > py + 2);
    if (!w.root.visible) continue;
    w.t += dt;
    const p = s.pose, L = w.limbs, yaw = s.yaw;
    if (p === 'lie') { L[2].rotation.x = L[3].rotation.x = 0; if (s.role === 'mom') L[2].rotation.x = L[3].rotation.x = -0.9; w.model.rotation.set(-Math.PI / 2, 0, 0); w.head && (w.head.rotation.y = Math.sin(w.t * 0.4) * 0.3); continue; }
    if (p === 'wade') { w.model.position.y = -0.6 + Math.sin(w.t * 1.6) * 0.06; L[2].rotation.z = -0.6 - Math.sin(w.t * 2) * 0.3; L[3].rotation.z = 0.6 + Math.sin(w.t * 2) * 0.3; w.model.rotation.y = yaw + w.t * 0.25; continue; }
    if (p === 'sit' || p === 'game') L[0].rotation.x = L[1].rotation.x = -1.45;
    if (p === 'sit') { L[2].rotation.x = -0.3 + Math.sin(w.t * 0.8) * 0.15; L[3].rotation.x = -0.4 - Math.max(0, Math.sin(w.t * 0.5)) * 1.3; w.model.rotation.y = yaw + Math.sin(w.t * 0.4) * 0.3; }
    else if (p === 'game') { L[2].rotation.x = L[3].rotation.x = -1.05 + Math.sin(w.t * 9) * 0.06; w.model.rotation.y = yaw; }
    else if (p === 'study') { L[0].rotation.x = L[1].rotation.x = -1.45; L[2].rotation.x = -0.95; L[3].rotation.x = -0.95 + Math.sin(w.t * 6) * 0.12; w.model.rotation.y = yaw; }
    else if (p === 'teach') { L[3].rotation.x = -1.9 + Math.sin(w.t * 1.2) * 0.35; L[3].rotation.z = 0.25; L[2].rotation.x = -0.3 + Math.sin(w.t * 0.8) * 0.2; w.model.rotation.y = yaw + 0.45 * Math.sin(w.t * 0.4); }
    else if (p === 'work') { L[2].rotation.x = -1.2 + Math.sin(w.t * 2.5) * 0.15; L[3].rotation.x = -1.25 - Math.sin(w.t * 2.5 + 1) * 0.15; w.model.rotation.y = yaw; }
    else { w.model.rotation.y = yaw + Math.sin(w.t * 0.45) * 0.4; animateWalk(w, false, dt); }
  }
}
// Elevators: press E by the doors and pick a floor.
function elevatorStops(lift, place) {
  lift.stops.forEach((stop, k) => interactables.push({
    x: stop.x, z: stop.z, r: 2.2, y: stop.y,
    prompt: () => ({ ok: true, text: `Take the elevator 🛗 (floor ${k + 1})` }),
    use() {
      talk(`${place} elevator`, 'Which floor would you like?', [
        ...lift.stops.map((s, j) => ({ label: `${j + 1} · ${s.name}`, primary: j !== k, act: () => j !== k && rideElevator(s, j) })),
        { label: 'Stay here' },
      ]);
    },
  }));
}
function rideElevator(stop, j) {
  fadeEl.textContent = `Floor ${j + 1}`; fadeEl.classList.add('show'); SOUNDS.place();
  setTimeout(() => {
    player.position.set(stop.x, stop.y, stop.z); heroVel.x = heroVel.z = 0;
    setTimeout(() => { fadeEl.classList.remove('show'); SOUNDS.pickup(); toast(`Ding! Floor ${j + 1}: ${stop.name}.`); }, 350);
  }, 650);
}
elevatorStops(CU.lift, 'CU'); elevatorStops(HOSP.lift, 'Hospital');
// CU: check in at the front desk, eat at the food court, sit in on a lecture.
interactables.push({
  ...CU.checkIn, r: 2.6, when: () => DN.isOpen(state.clock),
  prompt: () => ({ ok: true, text: state.cuCheckedIn ? 'Talk to the front desk' : 'Check in at CU 🦬' }),
  use() {
    const first = !state.cuCheckedIn;
    state.cuCheckedIn = true; changed(); SOUNDS.pickup();
    talk('CU Front Desk', first
      ? `Welcome to CU${state.profile ? `, ${state.profile.name}` : ''}! You're all checked in. Here's your key: your dorm is <b>Room 203</b> on floor 2. Classes are on floor 3, the food court is right behind you, and the buffalo pool is out the back door. Go Buffs!`
      : 'Hi again! Room 203 is on floor 2: take the elevator in the back corner. Go Buffs! 🦬', [{ label: 'Thanks!', primary: true }]);
  },
});
function taco() {
  const g = new THREE.Group();
  const shell = mesh(cylGeo, mat('#f2c25a', 0.7), g, 0, 0.12, 0, 0.34, 0.08, 0.34); shell.rotation.z = Math.PI / 2;
  ball(g, 0, 0.2, 0, 0.05, 0.08, 0.14, mat('#6cc46a', 0.7)); ball(g, 0.02, 0.17, 0.05, 0.05, 0.06, 0.1, mat('#b8352a', 0.6));
  return g;
}
function smoothie() {
  const g = new THREE.Group();
  mesh(cylGeo, mat('#ff8fb3', 0.4, { transparent: true, opacity: 0.9 }), g, 0, 0.16, 0, 0.2, 0.32, 0.2);
  mesh(cylGeo, mat('#ffffff', 0.4), g, 0, 0.34, 0, 0.22, 0.04, 0.22);
  mesh(cylGeo, mat('#7cc4a4', 0.4), g, 0.04, 0.46, 0, 0.03, 0.3, 0.03).rotation.z = 0.2;
  return g;
}
const [cuPizza, cuTacos, cuSmoothies] = CU.food;
shop(cuPizza, 3, 'Buy a slice of pizza', pizzaSlice, 'A slice of CU pizza! 🍕');
shop(cuTacos, 3, 'Buy a taco', taco, 'Crunchy taco, coming right up! 🌮');
shop(cuSmoothies, 2, 'Buy a smoothie', smoothie, 'A strawberry smoothie! 🍓');
const LECTURE_FACTS = [
  'Professor Hale: “Sugar crystals form when hot syrup cools. That\'s how rock candy grows!”',
  'Professor Hale: “Cotton candy is just melted sugar spun so fast it turns into threads.”',
  'Professor Ortiz: “If a lollipop costs $1 to make and sells for $4, the profit is $3!”',
  'Professor Ortiz: “Happy customers come back. That\'s called loyalty!”',
  'Professor Hale: “Marshmallows get fluffy because whipping fills them with tiny air bubbles.”',
  'Professor Ortiz: “A good shop sign helps new customers find you. That\'s marketing!”',
];
for (const b of CU.lecture) interactables.push({
  x: b.x, z: b.z, r: 1.3, y: b.y, when: () => DN.isOpen(state.clock),
  prompt() { return seated === b ? { ok: true, text: 'Leave the lecture' } : { ok: true, text: 'Sit in on a lecture 📓' }; },
  use() {
    if (seated === b) return standFromBench();
    if (seated || watching || resting || peering) return;
    sitOnBench(b); hero.limbs[2].rotation.x = hero.limbs[3].rotation.x = -0.95;
    notice(`📓 ${LECTURE_FACTS[Math.floor(Math.random() * LECTURE_FACTS.length)]}`);
  },
});
// The hospital: check in, visit the babies, peek at surgery, cheer up patients, get a checkup.
const BABY_NAMES = ['Ruby', 'Milo', 'Hazel', 'Theo', 'Ivy', 'Leo', 'Poppy', 'Finn', 'Willow', 'Ezra', 'Daisy', 'Jasper'];
interactables.push({
  ...HOSP.checkIn, r: 2.8,
  prompt: () => ({ ok: true, text: 'Check in at the front desk 🏥' }),
  use() {
    SOUNDS.pickup();
    talk('Nurse Rosa', 'Welcome to Sugarbell Hospital! Take the elevator in the corner:<br>🍼 Floor 2: new babies<br>🩺 Floor 3: operating<br>🛏️ Floor 4: recovery<br>🍎 Floor 5: checkups', [{ label: 'Thank you!', primary: true }]);
  },
});
interactables.push({
  ...HOSP.nursery, r: 3.0,
  prompt: () => ({ ok: true, text: 'Visit the new babies 👶' }),
  use() {
    const name = BABY_NAMES[Math.floor(Math.random() * BABY_NAMES.length)], lb = 6 + Math.floor(Math.random() * 3), oz = Math.floor(Math.random() * 16);
    SOUNDS.pickup(); notice(`👶 Say hello to baby ${name}, born today at ${lb} lb ${oz} oz! Welcome to Sugarbell!`);
  },
});
interactables.push({
  ...HOSP.surgery, r: 2.8,
  prompt: () => ({ ok: true, text: 'Watch the operation 🩺' }),
  use() { SOUNDS.place(); setTimeout(() => { SOUNDS.machineDone(); notice('🩺 Beep… beep… beep. The surgeons give you a thumbs up: the operation went perfectly!'); }, 900); },
});
interactables.push({
  ...HOSP.recovery, r: 3.0,
  prompt: () => ({ ok: true, text: 'Cheer up the patients 💐' }),
  use() { SOUNDS.pickup(); notice(['💐 “Thank you for visiting! I feel better already.”', '🎈 “Those flowers are so pretty. I get to go home tomorrow!”', '😊 “Your smile made my whole day.”'][Math.floor(Math.random() * 3)]); },
});
interactables.push({
  ...HOSP.checkup, r: 2.6,
  prompt: () => ({ ok: true, text: 'Get a checkup 🍎' }),
  use() {
    fadeEl.textContent = 'Say “ahh”…'; fadeEl.classList.add('show');
    setTimeout(() => {
      fadeEl.classList.remove('show'); SOUNDS.machineDone();
      state.checkups = (state.checkups || 0) + 1; changed();
      talk('Dr. Patel', `All done! Your heart sounds strong, your ears are clean, and you read the eye chart all the way down to the tiny letters. You're perfectly healthy! Here's a sticker. ⭐${state.checkups > 1 ? `<br><br>(That's checkup #${state.checkups}!)` : ''}`, [{ label: 'Yay! Thank you!', primary: true }]);
    }, 1400);
  },
});
// CU locks its doors at night (the hospital never closes).
{
  const a = { site: CU.site, lock: CU.site.solidAt(0, -0.35, SCALE.doorWidth + 1.2, 0.5, -1, 9), door: CU.door, msg: 'CU is closed for the night. Come back at 6 AM, go Buffs!' };
  afterHours.push(a); a.lock.off = true;
  interactables.push({ ...a.door, r: 2.8, when: () => !DN.isOpen(state.clock) && currentRoom?.site !== a.site, prompt: () => ({ ok: false, text: a.msg }), use() {} });
}
// The water slide: climb the ladder, whoosh down the slide, splash into the buffalo pool.
let sliding = null, wading = 0;
const splashDrops = Array.from({ length: 14 }, () => { const d = ball(world, 0, 0, 0, 0.18, 0.18, 0.18, mat('#e8f8ff', 0.2, { transparent: true, opacity: 0.85 })); d.visible = false; return d; });
interactables.push({
  ...POOL.start, r: 2.2,
  when: () => !sliding,
  prompt: () => ({ ok: true, text: 'Ride the water slide! 🌊' }),
  use() {
    if (seated || resting || watching || peering) return;
    heroCarry?.obj.parent?.remove(heroCarry.obj); heroCarry = null;
    sliding = { t: 0, phase: 'climb', from: { x: POOL.top.x, z: POOL.top.z + 1.75 }, top: POOL.top, curve: POOL.curve }; heroVel.x = heroVel.z = 0;
  },
});
const slideTangent = new THREE.Vector3();
function updateSlide(dt) {
  const s = sliding; if (!s) return;
  s.t += dt;
  const L = hero.limbs, top = s.top, f = s.from;
  if (s.phase === 'climb') {
    const k = Math.min(1, s.t / 1.6);
    player.position.set(f.x + (top.x - f.x) * k * 0.7, k * top.y, f.z + (top.z - f.z) * k * 0.7);
    avatar.rotation.set(0, Math.atan2(top.x - f.x, top.z - f.z), 0);
    L[0].rotation.x = Math.sin(s.t * 10) * 0.6; L[1].rotation.x = -L[0].rotation.x; L[2].rotation.x = -2.6 + Math.sin(s.t * 10) * 0.4; L[3].rotation.x = -2.6 - Math.sin(s.t * 10) * 0.4;
    if (k >= 1) { s.phase = 'slide'; s.t = 0; SOUNDS.machineStart(); }
  } else if (s.phase === 'slide') {
    const u = Math.min(1, (s.t / 3.4) ** 1.25), p = s.curve.getPoint(u);
    s.curve.getTangent(u, slideTangent);
    player.position.set(p.x, p.y - 0.45, p.z);
    avatar.rotation.set(0, Math.atan2(slideTangent.x, slideTangent.z), 0);
    L[0].rotation.x = L[1].rotation.x = -1.45; L[2].rotation.x = L[3].rotation.x = -2.9 + Math.sin(s.t * 6) * 0.2;
    if (u >= 1) {
      s.phase = 'splash'; s.t = 0; SOUNDS.sale(); toast('SPLASH! 🌊 Wheee, that was awesome!', 'good');
      splashDrops.forEach((d, i) => { const a = i / splashDrops.length * Math.PI * 2; d.userData.v = { x: Math.cos(a) * (2 + Math.random() * 2), y: 4 + Math.random() * 3, z: Math.sin(a) * (2 + Math.random() * 2) }; d.position.set(p.x, 0.2, p.z); d.visible = true; });
    }
  } else {
    const k = Math.min(1, s.t / 0.5);
    player.position.y = Math.max(0, player.position.y - dt * 4);
    for (const l of L) l.rotation.x *= 1 - k;
    if (s.t > 0.6) { for (const l of L) l.rotation.x = 0; sliding = null; }
  }
}
function updateSplash(dt) {
  for (const d of splashDrops) {
    if (!d.visible) continue;
    const v = d.userData.v; v.y -= 14 * dt;
    d.position.x += v.x * dt; d.position.y += v.y * dt; d.position.z += v.z * dt;
    if (d.position.y < 0) d.visible = false;
  }
}
// In the buffalo pool you're waist-deep in the water.
function updateWading(dt) {
  const p = player.position, inWater = !sliding && !seated && !resting && p.y < 0.5 && (POOL.inPool(p.x, p.z) || decor.funpark.splash.inLagoon(p.x, p.z));
  const target = inWater ? -0.6 : 0;
  if (!inWater && wading === 0) return;
  wading = THREE.MathUtils.damp(wading, target, 10, dt);
  if (Math.abs(wading - target) < 0.01) wading = target;
  avatar.position.y = wading;
  if (inWater && !updateWading.told) { updateWading.told = true; toast(p.x > 0 ? 'Splash! The Splash Zone water is perfect. 💦' : 'Splish splash! The buffalo pool is just right. 🦬💦'); }
  if (!inWater) updateWading.told = false;
}
let westTime = 0;
function updateWestside(dt) {
  westTime += dt;
  const near = nearWest();
  WS.update(dt, near);
  updateSlide(dt); updateSplash(dt);
  if (!near) return;
  updateWestFolk(dt);
  updateWading(dt);
}

// ---------------------------------------------------------------------------
// Coal Creek Elementary's mascot: Pouncer the Puma. Every so often during the school day he
// comes out the front door, parades round the plaza waving at everyone, and heads back in.
// ---------------------------------------------------------------------------
// Mascot suits: hide everything of the wearer's own head (hair, face) so only the costume head shows.
function hideOwnHead(c) {
  if (c.head) c.head.visible = false;
  const box = new THREE.Box3(), mid = new THREE.Vector3();
  c.model.updateMatrixWorld(true);
  c.model.traverse(o => { if (!o.isMesh || !o.geometry) return; o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.getCenter(mid); if (mid.y - c.root.position.y > 1.95) o.visible = false; });
}
function makePuma() {
  const c = makeCharacter({ ...randomLook(), costume: 'none', body: 'boy', hair: 'short', topStyle: 'hoodie', top: '#c9935a', bottoms: 'joggers', bottomsColor: '#c9935a', shoeStyle: 'sneakers', shoes: '#1d1d22', apron: 'none', accessory: 'none' });
  const fur = mat('#c9935a', 0.9), light = mat('#f3e2c6', 0.9), dark = mat('#2a1d16', 0.6), H = 2.45;
  hideOwnHead(c);
  const head = new THREE.Group(); head.position.y = H; c.model.add(head);
  ball(head, 0, 0, 0, 0.82, 0.78, 0.78, fur);                                      // big mascot head (covers the face)
  ball(head, 0, -0.18, 0.56, 0.44, 0.32, 0.3, light);                             // muzzle
  ball(head, 0, -0.04, 0.82, 0.13, 0.09, 0.08, dark);                             // nose
  for (const sx of [-1, 1]) {
    ball(head, sx * 0.28, 0.18, 0.66, 0.16, 0.18, 0.08, mat('#ffffff', 0.4));      // eyes
    ball(head, sx * 0.28, 0.17, 0.72, 0.08, 0.1, 0.05, dark);
    ball(head, sx * 0.52, 0.62, -0.02, 0.22, 0.24, 0.1, fur);                      // ears
    ball(head, sx * 0.52, 0.6, 0.04, 0.12, 0.14, 0.06, light);
    ball(head, sx * 0.2, -0.3, 0.72, 0.1, 0.05, 0.04, light);
  }
  ball(c.model, 0, 1.35, 0.32, 0.4, 0.5, 0.16, light);                           // tummy
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.4); c.model.add(tail);
  mesh(cylGeo, fur, tail, 0, -0.1, -0.35, 0.12, 0.9, 0.12).rotation.x = 1.0;
  ball(tail, 0, -0.38, -0.75, 0.13, 0.13, 0.13, dark);
  // A "COAL CREEK" jersey stripe and a name tag.
  cube(c.model, 0, 1.55, 0.39, 0.62, 0.16, 0.04, mat('#24325f', 0.6), false);
  const tag = label(c.root, 'Pouncer the Puma', 0, 3.9, 0, 2.6, 0.5, '#24325f', '#ffd166', 900);
  return { ...c, tail, tag };
}
const PUMA = makePuma(); PUMA.root.visible = false; world.add(PUMA.root);
const pumaState = { out: false, wait: 25, path: [], t: 0, waved: false };
const PUMA_LOOP = [{ x: -14, z: 118.5 }, { x: -2, z: 121 }, { x: 10, z: 121.5 }, { x: 22, z: 120 }, { x: 14, z: 126 }, { x: 0, z: 125 }, { x: -10, z: 122 }];
function updatePuma(dt) {
  const near = nearSouth(), open = DN.isOpen(state.clock), door = SS.school.door;
  if (!pumaState.out) {
    if (open && near && (pumaState.wait -= dt) <= 0) {
      pumaState.out = true; pumaState.waved = false; PUMA.path = [...PUMA_LOOP, { ...door }];
      PUMA.root.position.set(door.x, groundAt(door.x, door.z), door.z); PUMA.root.visible = true;
      toast('🐾 Here comes Pouncer the Puma, the Coal Creek Elementary mascot!');
    }
    return;
  }
  pumaState.t += dt;
  PUMA.tag.rotation.y = Math.atan2(camera.position.x - PUMA.root.position.x, camera.position.z - PUMA.root.position.z);
  PUMA.tail.rotation.y = Math.sin(pumaState.t * 4) * 0.5;
  const d = Math.hypot(player.position.x - PUMA.root.position.x, player.position.z - PUMA.root.position.z);
  if (d < 5) { // stop and wave at you
    animateWalk(PUMA, false, dt); turnToward(PUMA.model, Math.atan2(player.position.x - PUMA.root.position.x, player.position.z - PUMA.root.position.z), dt, 6);
    PUMA.limbs[3].rotation.x = -2.8; PUMA.limbs[3].rotation.z = 0.3 + Math.sin(pumaState.t * 10) * 0.35;
    if (!pumaState.waved) { pumaState.waved = true; notice('🐾 Pouncer the Puma gives you a big high five! “Go Pumas!”'); }
    return;
  }
  PUMA.limbs[3].rotation.z = 0;
  if (walk(PUMA, dt, 2.2) || !open) { PUMA.root.visible = false; pumaState.out = false; pumaState.wait = 60 + Math.random() * 60; }
}

// ---------------------------------------------------------------------------
// Freya's Funland (funpark.js): a $20 ticket at the gate (free for the mayor) gets you in for
// the day. Ride everything, grab a treat, splash down the slides, and get Freya's autograph.
// ---------------------------------------------------------------------------
const FP = decor.funpark, PK = { z0: 36, x0: 57.5 };
const nearPark = () => player.position.x > 52 && player.position.z > 20;
const inPark = () => player.position.z > PK.z0 && player.position.x > PK.x0;
const hasTicket = () => !!state.mayor || state.parkTicketDay === state.day;
const PARK_PRICE = 20;
interactables.push({
  ...FP.gate, r: 3.4, when: () => !inPark(),
  prompt() {
    if (!DN.isOpen(state.clock)) return { ok: false, text: "Freya's Funland is closed for the night. It opens at 6 AM!" };
    if (hasTicket()) return { ok: true, text: "You have today's ticket. Walk right in! 🎟️" };
    if (state.mayor) return { ok: true, text: 'Enter the park: free for the mayor! 🎟️' };
    return state.coins >= PARK_PRICE ? { ok: true, text: `Buy a park ticket: $${PARK_PRICE} 🎟️` } : { ok: false, text: `A park ticket is $${PARK_PRICE} (you have $${state.coins})` };
  },
  use() {
    if (hasTicket()) return toast('Have fun in Freya\'s Funland! 🎡');
    if (state.coins < PARK_PRICE) return fail(`You need $${PARK_PRICE}`);
    state.coins -= PARK_PRICE; floatCoins(-PARK_PRICE); state.parkTicketDay = state.day; changed(); SOUNDS.sale();
    toast(`🎟️ Here's your ticket! It's good all day. Welcome to Freya's Funland!`, 'good');
  },
});
function updateGate(dt) {
  const open = (DN.isOpen(state.clock) && hasTicket()) || inPark();
  FP.gate.lock.off = open;
  for (const [i, b] of FP.gate.bars.entries()) b.rotation.y = THREE.MathUtils.damp(b.rotation.y, open ? (i ? -1.4 : 1.4) : 0, 6, dt);
}
// Riding: you sit in a seat that moves with the ride until it's over.
let heroRide = null;
const rideV = new THREE.Vector3(), rideQ = new THREE.Quaternion(), rideE = new THREE.Euler();
for (const r of Object.values(FP.rides)) interactables.push({
  ...r.boardAt, r: 2.6, when: () => !heroRide && DN.isOpen(state.clock),
  prompt: () => hasTicket() ? { ok: true, text: `Ride ${r.name}! ${r.key === 'coaster' ? '🎢' : r.key === 'ferris' ? '🎡' : '🎠'}` } : { ok: false, text: 'You need a park ticket from the gate' },
  use() {
    if (seated || resting || watching || peering || sliding) return;
    heroCarry?.obj.parent?.remove(heroCarry.obj); heroCarry = null;
    heroRide = { r, seat: r.heroSeat(), t: 0, lap: r.lapDone ?? 0 }; heroVel.x = heroVel.z = 0; avatar.position.y = 0;
    SOUNDS.machineStart();
    toast(r.key === 'coaster' ? 'Click, click, click… up the first hill! Hold on tight! 🎢' : `Wheee! You're riding ${r.name}!`, 'good');
  },
});
function updateHeroRide(dt) {
  const h = heroRide; if (!h) return;
  h.t += dt;
  h.seat.getWorldPosition(rideV); h.seat.getWorldQuaternion(rideQ); rideE.setFromQuaternion(rideQ, 'YXZ');
  player.position.copy(rideV); avatar.rotation.set(0, rideE.y, 0);
  const L = hero.limbs, coaster = h.r.key === 'coaster';
  L[0].rotation.x = L[1].rotation.x = -1.45;
  L[2].rotation.x = coaster ? -2.9 + Math.sin(h.t * 5) * 0.2 : -0.5; L[3].rotation.x = coaster ? -2.9 - Math.sin(h.t * 5) * 0.2 : -0.5;
  const done = coaster ? h.r.lapDone > h.lap && h.t > 4 : h.t > h.r.dur;
  if (done) {
    const e = h.r.exit; heroRide = null;
    for (const l of L) l.rotation.x = 0;
    player.position.set(e.x, groundAt(e.x, e.z), e.z);
    state.parkRides = (state.parkRides || 0) + 1; changed(); SOUNDS.machineDone();
    toast(coaster ? 'WOOHOO! What a ride! 🎢' : `That was so fun! (${state.parkRides} ride${state.parkRides === 1 ? '' : 's'} at Funland)`, 'good');
  }
}
// The Splash Zone slides (two of them, taking turns).
let splashTurn = 0;
interactables.push({
  ...FP.splash.start, r: 2.4, when: () => !sliding && !heroRide && DN.isOpen(state.clock),
  prompt: () => hasTicket() ? { ok: true, text: 'Ride a water slide! 🌊' } : { ok: false, text: 'You need a park ticket from the gate' },
  use() {
    if (seated || resting || watching || peering) return;
    heroCarry?.obj.parent?.remove(heroCarry.obj); heroCarry = null;
    const curve = FP.splash.curves[splashTurn++ % FP.splash.curves.length];
    sliding = { t: 0, phase: 'climb', from: { x: FP.splash.top.x + 2.1, z: FP.splash.top.z }, top: FP.splash.top, curve }; heroVel.x = heroVel.z = 0;
  },
});
// Treats.
function hotDog() { const g = new THREE.Group(); mesh(capsuleGeo, mat('#f2c27a', 0.6), g, 0, 0.1, 0, 0.16, 0.3, 0.16).rotation.x = Math.PI / 2; mesh(capsuleGeo, mat('#c4513a', 0.5), g, 0, 0.16, 0, 0.09, 0.42, 0.09).rotation.x = Math.PI / 2; cube(g, 0, 0.21, 0, 0.03, 0.02, 0.3, mat('#ffd166', 0.5), false); return g; }
function cottonCone() { const g = new THREE.Group(); mesh(cylGeo, mat('#fffaf0', 0.6), g, 0, 0.15, 0, 0.05, 0.4, 0.05); ball(g, 0, 0.5, 0, 0.26, 0.24, 0.26, mat('#ff9ec0', 0.95)); return g; }
function sodaCup() { const g = new THREE.Group(); mesh(cylGeo, mat('#e8455a', 0.4), g, 0, 0.16, 0, 0.2, 0.32, 0.2); mesh(cylGeo, mat('#ffffff', 0.4), g, 0, 0.34, 0, 0.22, 0.04, 0.22); mesh(cylGeo, mat('#ffd166', 0.4), g, 0.04, 0.46, 0, 0.025, 0.3, 0.025).rotation.z = 0.2; return g; }
function dotsCup() { const g = new THREE.Group(); mesh(cylGeo, mat('#8fb8ff', 0.4), g, 0, 0.12, 0, 0.22, 0.24, 0.22); for (let k = 0; k < 9; k++) ball(g, Math.cos(k * 2.3) * 0.07, 0.27 + (k % 3) * 0.02, Math.sin(k * 2.3) * 0.07, 0.04, 0.04, 0.04, mat(['#ff9ec0', '#ffd166', '#7cf0a0'][k % 3], 0.5)); return g; }
const [standHot, standCotton, standSoda, standDots] = FP.stands;
shop(standHot, 4, 'Buy a hot dog', hotDog, 'A hot dog with mustard! 🌭');
shop(standCotton, 3, 'Buy cotton candy', cottonCone, 'Fluffy pink cotton candy! 🍭');
shop(standSoda, 2, 'Buy a soda', sodaCup, 'An ice-cold soda! 🥤');
shop(standDots, 4, 'Buy Dippy Dots', dotsCup, 'A cup of Dippy Dots, the ice cream of the future! 🍨');

// People: vendors, guests strolling about (some with autograph books), riders, splashers.
const book = color => { const g = new THREE.Group(); g.position.set(0.02, -0.78, 0.2); g.userData.keep = true; cube(g, 0, 0, 0, 0.32, 0.4, 0.06, mat(color, 0.6), false); cube(g, 0, 0, 0.035, 0.26, 0.34, 0.01, mat('#fffaf0', 0.8), false); return g; };
const parkFolk = [];
for (const s of FP.stands) {
  const c = makeCharacter({ ...randomLook(), costume: 'none', apron: 'apron', apronColor: '#ffffff', accessory: 'chefHat' });
  c.root.position.set(s.vendor.x, 0, s.vendor.z); c.model.rotation.y = s.yaw; c.root.visible = false; world.add(c.root);
  parkFolk.push({ ...c, pose: 'vendor', yaw: s.yaw, t: Math.random() * 9 });
}
const riders = [];
for (const r of Object.values(FP.rides)) for (const s of r.riderSeats) {
  const c = makeCharacter({ ...randomLook(), costume: 'none', apron: 'none' });
  s.add(c.root); c.root.visible = false;
  riders.push({ ...c, coaster: r.key === 'coaster', t: Math.random() * 9 });
}
for (const [x, z] of [[76, 136], [72, 140], [84, 141]]) {
  const c = makeCharacter({ ...randomLook(), costume: 'none', apron: 'none', topStyle: 'tee' });
  c.root.position.set(x, 0, z); c.model.position.y = -0.6; c.root.visible = false; world.add(c.root);
  parkFolk.push({ ...c, pose: 'wade', yaw: Math.random() * 6, t: Math.random() * 9 });
}
const NODE_IDS = Object.keys(FP.nodes);
const guests = Array.from({ length: 12 }, (_, i) => {
  const c = makeCharacter({ ...randomLook(), costume: i === 3 ? COSTUMES[i % COSTUMES.length] : 'none', apron: 'none' });
  const node = NODE_IDS[(i * 5) % NODE_IDS.length], [x, z] = FP.nodes[node];
  c.root.position.set(x, 0, z); c.root.visible = false; world.add(c.root);
  const g = { ...c, node, path: [], wait: Math.random() * 4, hasBook: i % 2 === 0, held: false, signedAt: -999, t: 0, hop: 0 };
  if (g.hasBook) c.limbs[3].add(book(['#ff6f9a', '#5b9bd5', '#ffd166', '#8a5cd1'][i % 4]));
  return g;
});
function stepGuest(g, dt) {
  g.t += dt;
  if (g.path.length) { if (walk(g, dt, 2.1)) g.node = g.lastNode; return; }
  animateWalk(g, false, dt);
  if (g.hop > 0) { g.hop -= dt; g.model.position.y = Math.abs(Math.sin(g.hop * 9)) * 0.35; } else g.model.position.y = 0;
  if (g.held) return;
  if ((g.wait -= dt) <= 0) {
    const to = NODE_IDS[Math.floor(Math.random() * NODE_IDS.length)];
    if (to === g.node) return;
    g.path = parkRoute(g.node, to); g.lastNode = to; g.wait = 3 + Math.random() * 6;
  }
}

// Mascots: Freya the gray cat (the star: she signs autograph books), Ginger the cat, Biscuit the dog.
function makeMascot({ name, fur, light, eyes, kind, bow, bottoms, bottomsColor, tagColor }) {
  const c = makeCharacter({ ...randomLook(), costume: 'none', body: 'girl', hair: 'short', topStyle: 'hoodie', top: fur, bottoms, bottomsColor, shoeStyle: 'sneakers', shoes: light, apron: 'none', accessory: 'none' });
  hideOwnHead(c);
  const head = makeMascotHead({ fur, light, eyes, kind, bow }); head.position.y = 2.45; c.model.add(head);
  ball(c.model, 0, 1.35, 0.32, 0.4, 0.5, 0.16, mat(light, 0.9));
  const tail = new THREE.Group(); tail.position.set(0, 1.0, -0.4); c.model.add(tail);
  if (kind === 'cat') { mesh(cylGeo, mat(fur, 0.9), tail, 0, 0.35, -0.3, 0.12, 1.1, 0.12).rotation.x = -0.6; ball(tail, 0, 0.82, -0.62, 0.14, 0.14, 0.14, mat(light, 0.9)); }
  else { mesh(cylGeo, mat(fur, 0.9), tail, 0, 0.1, -0.3, 0.14, 0.6, 0.14).rotation.x = -1.0; }
  const tag = label(c.root, name, 0, 3.95, 0, 2.4, 0.5, tagColor, '#ffffff', 900);
  c.root.visible = false; world.add(c.root);
  return { ...c, name, tail, tag, node: 'm2', path: [], wait: 2, t: 0, phase: 'wander' };
}
const FREYA = makeMascot({ name: '★ Freya ★', fur: '#9a9ca6', light: '#e6e6ea', eyes: '#58b368', kind: 'cat', bow: '#ff6f9a', bottoms: 'tutu', bottomsColor: '#ff9ec0', tagColor: '#8a5cd1' });
const pen = (() => { const g = new THREE.Group(); g.position.set(0.02, -0.8, 0.2); g.userData.keep = true; mesh(cylGeo, mat('#ff6f9a', 0.4), g, 0, 0, 0, 0.05, 0.4, 0.05).rotation.x = 1.2; return g; })();
FREYA.limbs[3].add(pen);
const friends = [
  makeMascot({ name: 'Ginger the Cat', fur: '#f2a24a', light: '#fff3dc', eyes: '#6a4a2a', kind: 'cat', bottoms: 'joggers', bottomsColor: '#f2a24a', tagColor: '#e07b2a' }),
  makeMascot({ name: 'Biscuit the Dog', fur: '#c9935a', light: '#f3e2c6', eyes: '#3a2a22', kind: 'dog', bottoms: 'joggers', bottomsColor: '#5b9bd5', tagColor: '#5b9bd5' }),
];
friends[0].node = 'e2'; friends[1].node = 'm3';
for (const m of [FREYA, ...friends]) { const [x, z] = FP.nodes[m.node]; m.root.position.set(x, 0, z); }
let signing = null;
function faceEachOther(a, b, dt) { turnToward(a.model, Math.atan2(b.root.position.x - a.root.position.x, b.root.position.z - a.root.position.z), dt, 8); }
function sparkle(text, at) { const tag = label(world, text, at.x, at.y + 4.4, at.z, 3.2, 0.55, '#fffaf0', '#8a5cd1', 900); tag.userData.life = 2.2; freyaSparkles.push(tag); }
const freyaSparkles = [];
function stepFreya(dt) {
  const f = FREYA; f.t += dt;
  f.tail.rotation.y = Math.sin(f.t * 3) * 0.5;
  const toHero = Math.hypot(player.position.x - f.root.position.x, player.position.z - f.root.position.z);
  if (f.phase === 'hero') { // signing your book
    f.path = []; animateWalk(f, false, dt); turnToward(f.model, Math.atan2(player.position.x - f.root.position.x, player.position.z - f.root.position.z), dt, 8);
    f.limbs[3].rotation.x = -1.2 + Math.sin(f.t * 14) * 0.25;
    if ((f.signT -= dt) <= 0) { f.phase = 'wander'; f.wait = 2; f.limbs[3].rotation.x = 0; }
    return;
  }
  if (f.phase === 'sign') {
    const g = f.target; animateWalk(f, false, dt); faceEachOther(f, g, dt); faceEachOther(g, f, dt);
    f.limbs[3].rotation.x = -1.2 + Math.sin(f.t * 14) * 0.25; g.limbs[3].rotation.x = -1.3;
    if ((f.signT -= dt) <= 0) {
      g.limbs[3].rotation.x = 0; g.held = false; g.signedAt = f.t; g.hop = 1.2; g.wait = 1.5;
      sparkle('✍️ Signed by Freya!', g.root.position);
      f.phase = 'wander'; f.target = null; f.wait = 3; f.limbs[3].rotation.x = 0;
    }
    return;
  }
  if (f.path.length) { if (walk(f, dt, 2.0)) f.node = f.lastNode; return; }
  animateWalk(f, false, dt);
  if (f.target) {
    const g = f.target, d = Math.hypot(g.root.position.x - f.root.position.x, g.root.position.z - f.root.position.z);
    if (d < 2.6 && !g.path.length) { f.phase = 'sign'; f.signT = 3; return; }
    if (!g.path.length) { f.path = parkRoute(f.node, g.node); f.lastNode = g.node; const last = f.path[f.path.length - 1]; if (last) { last.x = g.root.position.x + 1.4; last.z = g.root.position.z + 0.6; } return; }
    return; // wait for them to stop walking
  }
  if ((f.wait -= dt) > 0) { if (toHero < 6) turnToward(f.model, Math.atan2(player.position.x - f.root.position.x, player.position.z - f.root.position.z), dt, 4); return; }
  const fans = guests.filter(g => g.hasBook && g.root.visible && f.t - g.signedAt > 60);
  if (fans.length) { const g = fans[Math.floor(Math.random() * fans.length)]; g.held = true; f.target = g; }
  else { const to = NODE_IDS[Math.floor(Math.random() * NODE_IDS.length)]; f.path = parkRoute(f.node, to); f.lastNode = to; f.wait = 4; }
}
function stepFriend(m, dt) {
  m.t += dt; m.tail.rotation.y = Math.sin(m.t * 4) * 0.6;
  const d = Math.hypot(player.position.x - m.root.position.x, player.position.z - m.root.position.z);
  if (d < 4.5) { animateWalk(m, false, dt); turnToward(m.model, Math.atan2(player.position.x - m.root.position.x, player.position.z - m.root.position.z), dt, 6); m.limbs[3].rotation.x = -2.8; m.limbs[3].rotation.z = 0.3 + Math.sin(m.t * 10) * 0.35; return; }
  m.limbs[3].rotation.z = 0;
  if (m.path.length) { if (walk(m, dt, 1.8)) m.node = m.lastNode; return; }
  animateWalk(m, false, dt);
  if ((m.wait -= dt) <= 0) { const to = NODE_IDS[Math.floor(Math.random() * NODE_IDS.length)]; m.path = parkRoute(m.node, to); m.lastNode = to; m.wait = 3 + Math.random() * 5; }
}
// Your own autograph from Freya.
interactables.push({
  get x() { return FREYA.root.position.x; }, get z() { return FREYA.root.position.z; }, r: 3.0,
  when: () => FREYA.root.visible && FREYA.phase !== 'sign',
  prompt: () => ({ ok: true, text: FREYA.phase === 'hero' ? 'Freya is signing your book… ✍️' : "Get Freya's autograph! ✍️" }),
  use() {
    if (FREYA.phase === 'hero') return;
    if (FREYA.target) { FREYA.target.held = false; FREYA.target = null; }
    FREYA.phase = 'hero'; FREYA.signT = 2.6; FREYA.path = [];
    state.freyaAutographs = (state.freyaAutographs || 0) + 1; changed(); SOUNDS.pickup();
    const n = state.freyaAutographs;
    setTimeout(() => { sparkle('✍️ Love, Freya ♥', player.position); notice(n === 1 ? '✍️ Freya signs your book with a big paw-print heart: "To my new best friend, love Freya! ♥"' : `✍️ Freya signs your book again! That's ${n} Freya autographs. She gives you a big hug! 🐱`); }, 2200);
  },
});
let parkTime = 0;
function updateFunpark(dt) {
  parkTime += dt;
  const near = nearPark(), open = DN.isOpen(state.clock);
  FP.update(dt, near);
  updateGate(dt); updateHeroRide(dt);
  for (const s of freyaSparkles) { s.userData.life -= dt; s.position.y += dt * 0.6; if (s.userData.life <= 0) { world.remove(s); } }
  for (let i = freyaSparkles.length - 1; i >= 0; i--) if (freyaSparkles[i].userData.life <= 0) freyaSparkles.splice(i, 1);
  const show = near && open;
  for (const w of parkFolk) w.root.visible = show;
  for (const r of riders) r.root.visible = show;
  for (const g of guests) g.root.visible = show;
  for (const m of [FREYA, ...friends]) m.root.visible = show;
  if (!show) return;
  for (const w of parkFolk) {
    w.t += dt;
    if (w.pose === 'wade') { w.model.position.y = -0.6 + Math.sin(w.t * 1.6) * 0.06; w.limbs[2].rotation.z = -0.6 - Math.sin(w.t * 2) * 0.3; w.limbs[3].rotation.z = 0.6 + Math.sin(w.t * 2) * 0.3; w.model.rotation.y = w.yaw + w.t * 0.25; }
    else { w.model.rotation.y = w.yaw + Math.sin(w.t * 0.5) * 0.3; animateWalk(w, false, dt); }
  }
  for (const r of riders) {
    r.t += dt; const L = r.limbs; L[0].rotation.x = L[1].rotation.x = -1.45;
    if (r.coaster) { L[2].rotation.x = -2.9 + Math.sin(r.t * 5) * 0.2; L[3].rotation.x = -2.9 - Math.sin(r.t * 5) * 0.2; } else { L[2].rotation.x = L[3].rotation.x = -0.5 + Math.sin(r.t * 2) * 0.1; }
  }
  for (const g of guests) stepGuest(g, dt);
  stepFreya(dt);
  for (const m of friends) stepFriend(m, dt);
  for (const m of [FREYA, ...friends]) m.tag.rotation.y = Math.atan2(camera.position.x - m.root.position.x, camera.position.z - m.root.position.z);
  updateWading(dt);
  if (inPark() && !updateFunpark.welcomed) { updateFunpark.welcomed = true; notice("🎡 Welcome to Freya's Funland! Look for Freya the gray cat, she loves signing autographs!"); }
}

// ---------------------------------------------------------------------------
// Becoming mayor. Once you own 4 businesses (your candy shop and the three on the west side),
// a councillor comes to ask you. As mayor you wear a sash, get a salary each morning, the town
// visits your shops more often, and the Birdie Bar treats you. In return you help townsfolk who
// get hurt and businesses having a slow week. Step down any time with the papers on your desk.
// ---------------------------------------------------------------------------
const MAYOR = decor.cityHall.mayor;
const businessesOwned = () => 1 + Object.keys(Econ.BUSINESSES).filter(id => state.owned[id]).length;
const canBeMayor = () => businessesOwned() >= 4;
const mayorTitle = () => (state.profile?.look?.body === 'boy' ? 'Mr. Mayor' : 'Madam Mayor');
// A little conversation box: who's talking, what they say, and buttons to answer.
const talkPanel = document.createElement('div'); talkPanel.className = 'picker'; talkPanel.hidden = true; document.querySelector('#game').append(talkPanel);
function talk(who, text, buttons) {
  talkPanel.innerHTML = `<div class="picker-card talk-card" role="dialog" aria-label="${who}"><div class="talk-who">${who}</div><p class="talk-text">${text}</p>
    <div class="picker-actions">${buttons.map((b, i) => `<button data-i="${i}" class="${b.primary ? 'primary' : ''}">${b.label}</button>`).join('')}</div></div>`;
  talkPanel.hidden = false; pickerOpen = true; releaseAll();
  talkPanel.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; const btn = buttons[+b.dataset.i]; closePicker(); btn.act?.(); };
}
// The councillor who comes to ask you (and welcomes you to the office).
const COUNCILLOR_NAME = 'Councillor Rosemary';
let councillor = null, askCheck = 4;
function makeCouncillor() {
  const ch = makeCharacter({ ...randomLook(), costume: 'none', body: 'girl', hair: 'bob', hairColor: '#d8d2cc', topStyle: 'sweater', top: '#24325f', apron: 'none', accessory: 'glasses', accessoryColor: '#3a2a2a', bottoms: 'skirt', bottomsColor: '#4a4a52', shoeStyle: 'maryjanes', shoes: '#4a4a52' });
  world.add(ch.root);
  return { ...ch, path: [], phase: 'coming', t: 0 };
}
function spawnCouncillor() {
  const p = player.position;
  let best = null, bd = Infinity;
  for (const [id, q] of Object.entries(town.pos)) {
    if (id.endsWith('_IN') || id.startsWith('SI_') || /^H\d/.test(id)) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 8 && d < 30 && d < bd) { best = q; bd = d; }
  }
  if (!best) return;
  councillor = makeCouncillor();
  councillor.root.position.set(best.x, groundAt(best.x, best.z), best.z);
  toast('Someone is hurrying over to talk to you…');
}
function councillorLeave() {
  const c = councillor; if (!c) return;
  const away = { x: c.root.position.x + (c.root.position.x - player.position.x) * 4, z: c.root.position.z + (c.root.position.z - player.position.z) * 4 };
  c.phase = 'leaving'; c.path = [away]; c.t = 0;
}
function askToBeMayor(who = COUNCILLOR_NAME) {
  talk(`🏛️ ${who}`, `Hey, you are awesome at this! You own ${businessesOwned()} businesses in Sugarbell. You should really become mayor!`, [
    { label: 'No thank you', act: () => { toast('No problem — maybe another day!'); councillorLeave(); } },
    { label: 'Yes!', primary: true, act: becomeMayor },
  ]);
}
function becomeMayor() {
  if (seated) standFromBench();
  fadeEl.textContent = '🏛️'; fadeEl.classList.add('show');
  setTimeout(() => {
    state.mayor = true; state.mayorSince = state.day; changed();
    const st = MAYOR.stand, aide = MAYOR.aide;
    player.position.set(st.x, groundAt(st.x, st.z), st.z); heroVel.x = heroVel.z = 0; cameraSnap = true;
    avatar.rotation.y = Math.atan2(aide.x - st.x, aide.z - st.z);
    councillor ??= makeCouncillor();
    councillor.root.position.set(aide.x, groundAt(aide.x, aide.z), aide.z); councillor.path = [];
    councillor.model.rotation.y = Math.atan2(st.x - aide.x, st.z - aide.z); councillor.phase = 'office'; councillor.t = 14;
    setTimeout(() => {
      fadeEl.classList.remove('show'); SOUNDS.machineDone();
      talk(`🏛️ ${COUNCILLOR_NAME}`, `Hello there, ${mayorTitle()}! 🎉 Welcome to your office.<br><br>As mayor you get a <b>$${Econ.MAYOR_SALARY} salary</b> every morning, more customers in your shops, and free pizza and drinks at the Birdie Bar. Keep an eye out for townsfolk who get hurt and businesses that need a hand — they'll need you!<br><br>You can be mayor for as long as you like. If you ever want to stop, read the papers on your desk.`,
        [{ label: 'Thank you!', primary: true }]);
    }, 700);
  }, 900);
}
function stepDown() {
  state.mayor = false; state.mayorAskedDay = state.day; changed();
  clearHurt(); clearStruggle();
  toast('You stepped down as mayor. Sugarbell thanks you for everything!', 'good');
}
function stepCouncillor(dt) {
  const c = councillor;
  if (c.phase === 'coming') {
    const p = player.position; c.path = [{ x: p.x, z: p.z }];
    walk(c, dt, CUSTOMER_SPEED * 1.15);
    const d = Math.hypot(c.root.position.x - p.x, c.root.position.z - p.z);
    if (d < 2.4 && !pickerOpen && !seated) {
      c.path = []; c.phase = 'asking';
      c.model.rotation.y = Math.atan2(p.x - c.root.position.x, p.z - c.root.position.z); avatar.rotation.y = c.model.rotation.y + Math.PI;
      state.mayorAskedDay = state.day; changed();
      askToBeMayor();
    }
    if ((c.t += dt) > 45 || currentRoom) councillorLeave();
  } else if (c.phase === 'asking') { animateWalk(c, false, dt); if (!pickerOpen) councillorLeave(); }
  else if (c.phase === 'leaving') { if (walk(c, dt, CUSTOMER_SPEED) || (c.t += dt) > 12) { world.remove(c.root); councillor = null; } }
  else if (c.phase === 'office') {
    animateWalk(c, false, dt);
    c.limbs[3].rotation.x = Math.sin(c.t * 3) * 0.2 - (c.t > 11 ? 2.4 : 0);   // a wave hello
    if ((c.t -= dt) <= 0) { world.remove(c.root); councillor = null; }
  }
}
// Running for mayor from City Hall's notice works too, once you qualify.
interactables.push({ ...MAYOR.desk, r: 2.0, when: () => !!state.mayor,
  prompt: () => ({ ok: true, text: 'Read the papers on your desk 📜' }),
  use() {
    talk('📜 Papers on the Mayor’s desk', `<b>Official business of the Town of Sugarbell</b><br><br>Do you want to stop being mayor?`, [
      { label: 'No, keep going!', primary: true, act: () => toast(`Back to work, ${mayorTitle()}!`, 'good') },
      { label: 'Yes, step down', act: stepDown },
    ]);
  },
});

// The mayor's sash and medal, and a banner on City Hall with your name.
const sash = new THREE.Group(); sash.position.y = 1.4; sash.rotation.z = 0.75;
{
  const band = mesh(new THREE.TorusGeometry(1, 0.12, 8, 40).rotateX(Math.PI / 2), mat('#c8102e', 0.5), sash, 0, 0, 0, 0.37, 0.37, 0.3, false);
  band.castShadow = false;
}
const medal = new THREE.Group(); medal.position.set(0.1, 1.2, 0.29);
mesh(cylGeo, mat('#f2c14e', 0.25, { metalness: 0.7 }), medal, 0, 0, 0, 0.17, 0.03, 0.17, false).rotation.x = Math.PI / 2;
mesh(new THREE.OctahedronGeometry(0.05), mat('#fff3c4', 0.3), medal, 0, 0, 0.025, 1, 1, 0.3, false);
let bannerName = null, banner = null;
function syncMayorLook() {
  const on = !!state.mayor;
  for (const part of [sash, medal]) { if (on && part.parent !== hero.model) hero.model.add(part); if (!on && part.parent) part.parent.remove(part); }
  MAYOR.papers.visible = on;
  const name = on ? (state.profile?.name ?? 'Mayor') : null;
  if (name !== bannerName) {
    bannerName = name; if (banner) world.remove(banner); banner = null;
    if (name) {
      const s = decor.cityHall.site, at = s.toWorld(0, 0.45);
      banner = new THREE.Group(); banner.position.set(at.x, 6.9, at.z); banner.rotation.y = s.rot; world.add(banner);
      label(banner, `MAYOR ${name.toUpperCase()}`, 0, 0, 0, 6.2, 0.9, '#c8102e', '#fff3c4', 900);
    }
  }
}

// Helping people: now and then someone trips and needs the mayor.
const hurtMark = new THREE.Group();
cube(hurtMark, 0, 0.32, 0, 0.14, 0.42, 0.06, new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), false);
ball(hurtMark, 0, 0, 0, 0.08, 0.08, 0.04, new THREE.MeshBasicMaterial({ color: '#ff3b3b' }));
let hurt = null, hurtTimer = 45;
function clearHurt() { if (hurt) { hurt.c.hurt = false; hurtMark.parent?.remove(hurtMark); } hurt = null; }
function hurtPose(c, dt) {
  const p = c.root.position; p.y = THREE.MathUtils.damp(p.y, groundAt(p.x, p.z) - 0.55, 10, dt);
  c.limbs[0].rotation.x = -1.45; c.limbs[1].rotation.x = -1.1;
  c.limbs[2].rotation.x = c.limbs[3].rotation.x = -0.9 + Math.sin(performance.now() / 180) * 0.15;   // rubbing a sore knee
}
function updateHurt(dt) {
  if (hurt && (hurt.c.gone || !customers.includes(hurt.c))) { hurt = null; hurtMark.parent?.remove(hurtMark); }
  if (!hurt && DN.isOpen(state.clock) && (hurtTimer -= dt) <= 0) {
    hurtTimer = 100 + Math.random() * 100;
    const pool = customers.filter(c => c.kind === 'stroller' && c.phase === 'walk' && c.root.visible && !insideCandy(c.root) && Math.hypot(c.root.position.x - player.position.x, c.root.position.z - player.position.z) < 60);
    const c = pool[Math.floor(Math.random() * pool.length)];
    if (!c) { hurtTimer = 15; return; }
    c.hurt = true; hurt = { c, t: 0 }; hurtMark.position.set(0, 3.4, 0); c.root.add(hurtMark);
    SOUNDS.nope(); toast(`🚑 Oh no! Someone tripped and hurt their knee. Go help them, ${mayorTitle()}! (Look for the red !)`);
  }
  if (hurt) {
    hurt.t += dt; hurtMark.position.y = 3.4 + Math.sin(hurt.t * 4) * 0.12; hurtMark.rotation.y += dt * 2;
    if (hurt.t > 180) clearHurt(); // someone else helped them up
  }
}
interactables.push({
  get x() { return hurt ? hurt.c.root.position.x : 1e9; }, get z() { return hurt ? hurt.c.root.position.z : 1e9; }, r: 2.6,
  when: () => !!hurt, prompt: () => ({ ok: true, text: 'Help them up 🩹' }),
  use() {
    const c = hurt.c;
    const bandage = cube(c.limbs[0], 0, -0.45, 0.1, 0.3, 0.12, 0.08, mat('#fff3e4', 0.8), false);
    setTimeout(() => bandage.parent?.remove(bandage), 30000);
    clearHurt();
    state.coins += 5; state.helped = (state.helped || 0) + 1; changed(); floatCoins(5); SOUNDS.sale();
    toast(`“Thank you, ${mayorTitle()}!” You patched them up with a bandage. 🩹 (+$5 from the town)`, 'good');
  },
});

// Helping businesses: now and then one has a slow week and could use the mayor's help.
const BIZ = () => [
  { name: 'Sugar & Spice', door: SPOTS.spiceDoor },
  { name: 'Bolt & Gear Robotics', door: SS.robots.door },
  { name: 'the library', door: SS.lib.door },
  { name: 'the Birdie Bar', door: SS.birdie.door },
  state.owned.flowerShop && { name: 'Bloom & Petal Flowers', door: decor.flowerShopDoor },
  state.owned.coffeeShop && { name: 'The Daily Grind', door: decor.coffeeShopDoor },
  state.owned.bookShop && { name: 'Chapter & Verse Books', door: decor.bookShopDoor },
].filter(Boolean);
const cloud = new THREE.Group();
for (const [x, y, r] of [[-0.6, 0, 0.6], [0.1, 0.25, 0.75], [0.75, 0, 0.55]]) ball(cloud, x, y, 0, r, r * 0.8, r * 0.8, mat('#9aa3ad', 0.9));
const drops = Array.from({ length: 6 }, (_, i) => mesh(cylGeo, new THREE.MeshBasicMaterial({ color: '#7fb8ff' }), cloud, -0.8 + i * 0.32, -0.6, 0, 0.05, 0.3, 0.05, false));
const sunny = new THREE.Group();
ball(sunny, 0, 0, 0, 0.55, 0.55, 0.55, new THREE.MeshBasicMaterial({ color: '#ffd166' }));
for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; cube(sunny, Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0, 0.3, 0.08, 0.08, new THREE.MeshBasicMaterial({ color: '#ffb347' }), false).rotation.z = a; }
let struggle = null, struggleTimer = 120;
function clearStruggle() { if (struggle) { world.remove(struggle.mark); } struggle = null; }
function updateStruggle(dt) {
  if (!struggle && DN.isOpen(state.clock) && (struggleTimer -= dt) <= 0) {
    struggleTimer = 180 + Math.random() * 120;
    const list = BIZ(), b = list[Math.floor(Math.random() * list.length)];
    const mark = new THREE.Group(); mark.position.set(b.door.x, 8.5, b.door.z); mark.add(cloud); world.add(mark);
    struggle = { ...b, mark, t: 0, fixed: 0 };
    toast(`🌧️ ${b.name[0].toUpperCase() + b.name.slice(1)} is having a slow week. Visit and help them out, ${mayorTitle()}!`);
  }
  if (!struggle) return;
  struggle.t += dt;
  if (struggle.fixed > 0) { sunny.rotation.z += dt; if ((struggle.fixed -= dt) <= 0) clearStruggle(); return; }
  cloud.position.y = Math.sin(struggle.t * 1.5) * 0.15;
  drops.forEach((d, i) => { d.position.y = -0.6 - ((struggle.t * 2 + i * 0.37) % 1) * 1.4; });
  if (struggle.t > 300) clearStruggle();
}
interactables.push({
  get x() { return struggle ? struggle.door.x : 1e9; }, get z() { return struggle ? struggle.door.z : 1e9; }, r: 3.2,
  when: () => !!struggle && !(struggle.fixed > 0), prompt: () => ({ ok: true, text: `Help ${struggle.name} 💪` }),
  use() {
    struggle.mark.remove(cloud); struggle.mark.add(sunny); struggle.fixed = 4;
    state.coins += 10; state.bizHelped = (state.bizHelped || 0) + 1; changed(); floatCoins(10); SOUNDS.machineDone();
    toast(`You cheered everyone up and put posters all over town. Business at ${struggle.name} is booming again! ☀️ (+$10 from the town)`, 'good');
  },
});

function updateMayor(dt) {
  syncMayorLook();
  if (!state.mayor && canBeMayor() && !councillor && DN.isOpen(state.clock) && state.mayorAskedDay !== state.day
    && !menus.active && !pickerOpen && !seated && !currentRoom && !sleeping && !resting && (askCheck -= dt) <= 0) { askCheck = 6; spawnCouncillor(); }
  if (councillor) stepCouncillor(dt);
  if (state.mayor) { updateHurt(dt); updateStruggle(dt); }
}

// ---------------------------------------------------------------------------
// Sugarbell Chapel (decor.js): the priest at his lectern, and the 7 o'clock service. Townsfolk
// walk over from their houses each morning, file into the pews by 7:00, sit through the
// service (about a minute of real time, since a game hour flies by in ~43 s), then go home.
// ---------------------------------------------------------------------------
const CHAPEL = decor.chapel;
const clockAtHour = h => (h - 6) / 14 * DN.DAY.daySeconds;
const SERVICE = { gather: clockAtHour(6.3), start: clockAtHour(7), end: clockAtHour(7) + 60 };
const nearChapel = () => Math.hypot(player.position.x - CHAPEL.door.x, player.position.z - CHAPEL.door.z) < 70;
const priest = makeCharacter({ ...randomLook(), costume: 'none', body: 'boy', hair: 'short', hairColor: '#cfc8c0', eyes: '#5a9a3a', skin: '#f3cfae', smile: 'smile',
  topStyle: 'tee', top: '#1d1d22', apron: 'none', bottoms: 'jeans', bottomsColor: '#1d1d22', shoeStyle: 'boots', shoes: '#2a2326', accessory: 'none' });
cube(priest.model, 0, 1.83, 0.15, 0.16, 0.09, 0.05, mat('#ffffff', 0.5), false);     // the white collar
priest.root.position.set(CHAPEL.priest.x, CHAPEL.priest.y, CHAPEL.priest.z); priest.model.rotation.y = CHAPEL.priest.yaw; priest.root.visible = false; world.add(priest.root);
let chapelDay = -1, bellDay = -1, chapelT = 0;
function spawnChurchgoers() {
  const free = CHAPEL.seats.map((seat, i) => ({ seat, row: Math.floor(i / 4) })).sort(() => Math.random() - 0.5).slice(0, 7);
  free.forEach(({ seat, row }, k) => setTimeout(() => {
    if (!DN.isOpen(state.clock) || state.clock > SERVICE.end) return;
    const home = decor.homes[Math.floor(Math.random() * decor.homes.length)];
    const ch = takeCharacter();
    ch.root.position.set(home.door.x, groundAt(home.door.x, home.door.z), home.door.z); world.add(ch.root);
    const inPath = [...town.route(home.node, 'CH'), CHAPEL.door, CHAPEL.inside, CHAPEL.aisle[row], seat];
    customers.push({ ...ch, ch, kind: 'churchgoer', home, seat, row, phase: 'toChapel', path: inPath });
  }, k * 1400));
}
function stepChurchgoer(c, dt) {
  if (c.phase === 'toChapel') {
    if (walk(c, dt, CUSTOMER_SPEED)) c.phase = 'seated';
    if (state.clock > SERVICE.end) c.phase = 'seated'; // too late: the service is over, they'll head home
    return;
  }
  if (c.phase === 'seated') {
    if (state.clock > SERVICE.end || !DN.isOpen(state.clock)) {
      c.phase = 'leaving'; c.path = [CHAPEL.aisle[c.row], CHAPEL.inside, CHAPEL.door, ...town.route('CH', c.home.node)];
      return;
    }
    const L = c.limbs; L[0].rotation.x = L[1].rotation.x = -1.45; L[2].rotation.x = L[3].rotation.x = -0.65;   // sitting, hands folded
    c.model.rotation.y = c.seat.yaw; c.model.position.y = 0;
    return;
  }
  if (c.phase === 'leaving' && walk(c, dt, CUSTOMER_SPEED)) { recycleCharacter(c); c.gone = true; }
}
// You can sit in the aisle seats of the pews too.
for (const b of [0, 1, 4, 5].map(i => CHAPEL.seats[i * 2]).map(seat => ({ ...seat, rot: seat.yaw, y: 0.3 }))) interactables.push({
  x: b.x, z: b.z, r: 1.3,
  prompt() { return seated === b ? { ok: true, text: 'Stand up' } : { ok: true, text: 'Sit in a pew' }; },
  use() { if (seated === b) standFromBench(); else if (!seated && !watching && !resting && !peering) sitOnBench(b); },
});
function updateChapel(dt) {
  chapelT += dt;
  const open = DN.isOpen(state.clock), near = nearChapel();
  if (open && state.clock >= SERVICE.gather && state.clock < SERVICE.start && chapelDay !== state.day) { chapelDay = state.day; spawnChurchgoers(); }
  if (open && state.clock >= SERVICE.start && state.clock < SERVICE.end && bellDay !== state.day) {
    bellDay = state.day; if (near) toast('🔔 The chapel bell rings: the 7 o\'clock service is starting!', 'good');
  }
  priest.root.visible = open && near;
  if (!priest.root.visible) return;
  CHAPEL.update(chapelT);
  // The priest gestures as he speaks: bigger and livelier during the service.
  const service = state.clock >= SERVICE.start && state.clock < SERVICE.end, t = chapelT, L = priest.limbs;
  const big = service ? 1 : 0.45;
  L[2].rotation.x = -0.4 - big * (0.6 + Math.sin(t * 1.7) * 0.5); L[2].rotation.z = -0.2 - big * Math.max(0, Math.sin(t * 0.9)) * 0.6;
  L[3].rotation.x = -0.4 - big * (0.6 + Math.sin(t * 1.7 + 1.4) * 0.5); L[3].rotation.z = 0.2 + big * Math.max(0, Math.sin(t * 0.9 + 1.2)) * 0.6;
  priest.model.rotation.y = CHAPEL.priest.yaw + Math.sin(t * 0.5) * 0.25;
  priest.head && (priest.head.rotation.x = Math.sin(t * 1.1) * 0.06);
}

function updateHallWorkers(dt) {
  const open = DN.isOpen(state.clock), near = Math.hypot(player.position.x - HALL.x, player.position.z - HALL.z) < 75;
  const downstairsInside = currentRoom?.name === 'City Hall';
  for (const w of hallWorkers) {
    w.root.visible = open && near && !(downstairsInside && w.spot.y > 3);
    if (!w.root.visible) continue;
    w.t += dt;
    w.model.rotation.y = w.spot.yaw + Math.sin(w.t * 0.45) * 0.4;   // looking about, chatting
    w.model.position.y = Math.abs(Math.sin(w.t * 1.7)) * 0.02;
    animateWalk(w, false, dt);
  }
}

// ---------------------------------------------------------------------------
// Title screen, character creator and pause menu (menu.js).
// ---------------------------------------------------------------------------
const menus = createMenus({
  root, hero, world, camera,
  setLook: look => setLook(hero, look),
  getSave: () => (state.profile ? state : null),
  getSlots: () => { Econ.save(state); return Econ.listSlots(); },
  activeSlot: () => Econ.activeSlot(),
  // Switch to another player's saved game (the current one is saved first).
  loadSlot(i) {
    if (i !== Econ.activeSlot() || !state.profile) {
      Econ.save(state); clearCustomers();
      Econ.useSlot(i); state = Econ.load(); changed();
    }
  },
  onStart(profile, isNew, slot) {
    if (isNew) {
      if (slot !== undefined) { Econ.save(state); clearCustomers(); Econ.useSlot(slot); }
      resetGame(profile); onMorning(false);
    }
    else { state.profile = profile; changed(); placeHeroAtShop(); }
    setLook(hero, profile.look); syncHomeLocks(); syncMarketing(); drawMarketingBoard(); syncShops();
    toast(isNew ? `Welcome to Sugarbell, ${profile.name}! Start by buying chocolate and sugar at Sugar & Spice.` : `Looking sweet, ${profile.name}!`, 'good');
  },
  onResume(fromPause) {
    setLook(hero, state.profile?.look ?? DEFAULT_LOOK); syncHomeLocks(); syncMarketing(); drawMarketingBoard(); syncShops();
    if (fromPause) { cameraSnap = true; camera.clearViewOffset(); camera.updateProjectionMatrix(); }
    else { placeHeroAtShop(); if (DN.isOpen(state.clock)) { morningCrowd = 3; crowdTimer = 1; clerkAtRegister(); } }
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
// tab losing focus), so those clear every key.
//
// A lost release is also spotted from auto-repeat. The keyboard only auto-repeats the most
// recently pressed key, so a key going quiet is normal while another key has been pressed
// since (holding W, then adding D silences W). Only the latest key going quiet means its
// release went missing. (Treating any quiet key as released made the hero stop while W was
// still held, the moment you let go of D.)
const MOVE_KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const KEY_FALLBACK = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', g: 'KeyG', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight' };
const held = new Map(); // code → { last: time of the latest keydown, repeats: auto-repeat seen, seq: press order }
const codeOf = e => e.code || KEY_FALLBACK[(e.key || '').toLowerCase()] || '';
const releaseAll = () => { held.clear(); runKey = false; };
// Running: hold Shift (or switch on the Run button). Jumping: Space (or the Jump button).
const ONE = new THREE.Vector3(1, 1, 1);
let runKey = false, runToggle = false, jumpBuffer = 0, heroVy = 0, airborne = false;
const JUMP_SPEED = 11.5, GRAVITY = 30; // about a 2.2-unit-high hop: clears a counter
const runBtn = document.querySelector('#btn-run'), jumpBtn = document.querySelector('#btn-jump');
runBtn.addEventListener('click', () => { runToggle = !runToggle; runBtn.setAttribute('aria-pressed', String(runToggle)); runBtn.blur(); });
jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); jumpBuffer = 0.15; });
jumpBtn.addEventListener('click', () => jumpBtn.blur());
let pressSeq = 0, latestKey = ''; // latestKey: the last key pressed (any key), the only one the keyboard repeats
// The press order of the newest held key for a direction (0 = not held).
const dirSeq = name => { let n = 0; for (const [c, h] of held) if (MOVE_KEYS[c] === name && h.seq > n) n = h.seq; return n; };
const heldDir = name => dirSeq(name) > 0;
function pruneStaleKeys() {
  const h = held.get(latestKey);
  // A release went missing, so others may have too: let go of everything (holding a key again picks it back up).
  if (h && h.repeats && performance.now() - h.last > 1000) releaseAll();
}
let camYaw = 0, camPitch = 0, dragging = false, lastX = 0, lastY = 0, cameraSnap = true, currentRoom = null;
const cam = { dist: 10, height: 4.6 };
// Festival barricades, the creek and orchard fences mark these (City Hall sits past the east end;
// the south end of the lane runs on to its own fence at z = 160, which colliders close off).
const BOUNDS = { minX: -149.5, maxX: 155.5, minZ: -104, maxZ: 159.5 };

// The walkable height at (x, z) for someone currently at height `fromY`: the highest surface
// they can step up onto (so a floor upstairs doesn't lift you while you walk beneath it).
function groundAt(x, z, fromY = Infinity) {
  let y = 0;
  for (const r of raised) {
    const inside = r.r ? (x - r.x) ** 2 + (z - r.z) ** 2 < r.r * r.r : Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2;
    if (inside && r.y > y && r.y <= fromY + 0.8) y = r.y;
  }
  return y;
}
// Colliders with y0/y1 only block someone standing between those heights (one floor of a building).
const hits = (x, z, y = 0) => { const r = SCALE.heroRadius; return colliders.some(o => !o.off && (o.y0 === undefined || (y < o.y1 && y + 2.6 > o.y0)) && x + r > o.x - o.w / 2 && x - r < o.x + o.w / 2 && z + r > o.z - o.d / 2 && z - r < o.z + o.d / 2); };
const roomAt = (x, z, y = 0) => rooms.find(r => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2 && (r.y0 === undefined || (y >= r.y0 && y < r.y1))) || null;

const raycaster = new THREE.Raycaster();
const isShown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const target = new THREE.Vector3(), desired = new THREE.Vector3(), dir = new THREE.Vector3();
let fixedCamera = null; // dev-only: {pos:[x,y,z], at:[x,y,z]} for overview shots
function updateCamera(dt) {
  if (peering) { // looking through the telescope: zoomed in, drag to look around
    const { eye, look } = peering.scope, dyaw = camYaw - peering.yaw0, dp = camPitch - peering.pitch0;
    const dx = look.x - eye.x, dz = look.z - eye.z, c = Math.cos(dyaw), s = Math.sin(dyaw);
    desired.set(eye.x, eye.y, eye.z);
    camera.position.lerp(desired, 1 - Math.exp(-6 * dt));
    camera.fov = THREE.MathUtils.damp(camera.fov, 16, 3, dt); camera.updateProjectionMatrix();
    camera.lookAt(eye.x + dx * c + dz * s, look.y - dp * 40, eye.z - dx * s + dz * c);
    return;
  }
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
  for (const it of interactables) {
    if (it.y !== undefined && Math.abs(p.y - it.y) > 2.2) continue; // things on another floor
    if (it.when && !it.when()) continue;
    const d = Math.hypot(p.x - it.x, p.z - it.z); if (d < it.r && d < bestD) { best = it; bestD = d; }
  }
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
// Inside, a building's roof and front come away (and, downstairs, the floor above).
const hiddenBy = r => r ? (r.hide ?? [r.site.roof, r.site.facade]) : [];
function setRoom(room) {
  if (room === currentRoom) return;
  const next = new Set(hiddenBy(room));
  for (const g of hiddenBy(currentRoom)) if (!next.has(g)) g.visible = true;
  for (const g of next) g.visible = false;
  currentRoom = room;
  locationChip.textContent = room ? room.name : 'Sugarbell Lane';
}

addEventListener('keydown', e => {
  if (menus.active) return;
  if (pickerOpen) { if (e.key === 'Escape') { e.stopImmediatePropagation(); closePicker(); } return; }
  const code = codeOf(e);
  if (MOVE_KEYS[code] || code === 'Space') e.preventDefault();
  if (!e.repeat) latestKey = code;
  runKey = e.shiftKey || code === 'ShiftLeft' || code === 'ShiftRight';
  if (code === 'Space' && !e.repeat) jumpBuffer = 0.15;
  if (MOVE_KEYS[code]) {
    const h = held.get(code);
    held.set(code, { last: performance.now(), repeats: e.repeat || !!h?.repeats, seq: h?.seq ?? ++pressSeq });
  }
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
  runKey = e.shiftKey && e.key !== 'Shift';
  if (['Meta', 'OS', 'Control', 'Alt'].includes(e.key)) releaseAll(); // keyups go missing while these are held
});
addEventListener('blur', releaseAll);
// Right-clicking the game shouldn't open a menu (it steals the key releases); elsewhere it clears the keys.
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('contextmenu', e => { if (!e.defaultPrevented) releaseAll(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
renderer.domElement.addEventListener('pointerdown', e => { if (menus.active) return; dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) renderer.domElement.addEventListener(ev, () => { dragging = false; });
renderer.domElement.addEventListener('pointermove', e => {
  if (!dragging) return;
  if (!e.buttons) { dragging = false; return; } // the button came up outside the window
  camYaw -= (e.clientX - lastX) * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - lastY) * 0.004, -1.0, 0.75);
  lastX = e.clientX; lastY = e.clientY;
});
renderer.domElement.addEventListener('wheel', e => { if (menus.active) return; camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.018, 38, 68); camera.updateProjectionMatrix(); }, { passive: true });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const heroVel = { x: 0, z: 0 };
// Move the hero by (dx, dz), sliding along walls and easing round corners instead of sticking.
function walkHero(dx, dz) {
  const p = player.position, stuck = hits(p.x, p.z, p.y); // already overlapping something: let her walk out
  const free = (x, z) => x > BOUNDS.minX && x < BOUNDS.maxX && z > BOUNDS.minZ && z < BOUNDS.maxZ && (stuck || !hits(x, z, p.y));
  if (free(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return; }
  const len = Math.hypot(dx, dz);
  let moved = 0;
  if (dx && free(p.x + dx, p.z)) { p.x += dx; moved += Math.abs(dx); }   // slide along the wall
  if (dz && free(p.x, p.z + dz)) { p.z += dz; moved += Math.abs(dz); }
  if (moved > len * 0.3) return;
  // Caught on a corner (a door frame, a table end): try a little to either side of where she's heading.
  for (const a of [0.5, -0.5, 1.0, -1.0]) {
    const c = Math.cos(a), s = Math.sin(a), rx = (dx * c - dz * s) * 0.85, rz = (dx * s + dz * c) * 0.85;
    if (free(p.x + rx, p.z + rz)) { p.x += rx; p.z += rz; return; }
  }
  // Pushing into a wall just beside an opening (a doorway, a gap between tables): slide
  // sideways toward the nearest spot with room to carry on forward.
  const fx = dx / len, fz = dz / len;
  for (let d = 0.25; d <= 2.5; d += 0.25) for (const side of [1, -1]) {
    const lx = -fz * side, lz = fx * side, ox = p.x + lx * d, oz = p.z + lz * d;
    if (free(ox, oz) && free(ox + fx * 0.7, oz + fz * 0.7)) {
      if (free(p.x + lx * len, p.z + lz * len)) { p.x += lx * len; p.z += lz * len; }
      return;
    }
  }
}
function moveHero(dt) {
  if (pickerOpen || watching || resting || peering || seated || rideState.hero) heroVel.x = heroVel.z = 0;
  if (rideState.hero) { if (['up', 'down', 'left', 'right'].some(heldDir)) dismountHero(); return; }
  if (heroSwing) { heroVel.x = heroVel.z = 0; return; } // mid golf swing
  if (sliding || heroRide) { heroVel.x = heroVel.z = 0; return; } // on a water slide or a ride
  if (seated) { if (['up', 'down', 'left', 'right'].some(heldDir)) standFromBench(); return; }
  if (peering) { animateWalk(hero, false, dt); if (['up', 'down', 'left', 'right'].some(heldDir)) stopPeering(); return; }
  if (pickerOpen) { animateWalk(hero, false, dt); return; }
  if (watching) {
    if (heldDir('up') || heldDir('down')) stopWatching();
    return;
  }
  if (resting) {
    if (!sleeping && ['up', 'down', 'left', 'right'].some(heldDir)) standUp();
    return;
  }
  pruneStaleKeys();
  // Each held direction counts. If opposite keys are both down, the one pressed last wins
  // (instead of cancelling out and stopping), so mashing keys always goes somewhere.
  const axis = (neg, pos) => { const a = dirSeq(neg), b = dirSeq(pos); return a || b ? (b > a ? 1 : -1) : 0; };
  let x = axis('left', 'right'), z = axis('up', 'down');
  const running = runKey || runToggle;
  const speed = (currentRoom ? 5 : 7) * (running ? 1.6 : 1); // running is a fast jog
  let wx = 0, wz = 0;
  if (x || z) {
    const len = Math.hypot(x, z); x /= len; z /= len;
    wx = (x * Math.cos(camYaw) + z * Math.sin(camYaw)) * speed; wz = (-x * Math.sin(camYaw) + z * Math.cos(camYaw)) * speed;
  }
  // Ease into and out of walking (about a tenth of a second), so switching keys blends
  // smoothly and a split-second gap between presses doesn't jolt the hero to a stop.
  const k = 1 - Math.exp(-(wx || wz ? 16 : 20) * dt);
  heroVel.x += (wx - heroVel.x) * k; heroVel.z += (wz - heroVel.z) * k;
  const v = Math.hypot(heroVel.x, heroVel.z);
  if (v < 0.05) { heroVel.x = heroVel.z = 0; }
  else {
    walkHero(heroVel.x * dt, heroVel.z * dt);
    if (v > 0.6) turnToward(avatar, Math.atan2(heroVel.x, heroVel.z), dt);
  }
  animateWalk(hero, v > 0.8 && !airborne, dt, running ? 1.6 : 1);
  // Jumping and falling: a real hop with gravity; small steps (stairs, curbs) still glide.
  const p = player.position, ground = groundAt(p.x, p.z, p.y);
  jumpBuffer = Math.max(0, jumpBuffer - dt);
  if (jumpBuffer > 0 && !airborne && p.y - ground < 0.2) { heroVy = JUMP_SPEED; airborne = true; jumpBuffer = 0; SOUNDS.jump(); }
  if (airborne || p.y - ground > 0.6) {
    airborne = true; heroVy -= GRAVITY * dt; p.y += heroVy * dt;
    if (p.y <= ground && heroVy <= 0) { p.y = ground; heroVy = 0; airborne = false; hero.model.scale.set(1.08, 0.9, 1.08); }
  } else p.y = THREE.MathUtils.damp(p.y, ground, 20, dt);
  if (airborne) { // tuck the legs and throw the arms up
    hero.limbs[0].rotation.x = -0.9; hero.limbs[1].rotation.x = 0.35;
    hero.limbs[2].rotation.x = -2.4; hero.limbs[3].rotation.x = -2.6;
    const st = THREE.MathUtils.clamp(heroVy / JUMP_SPEED, -1, 1) * 0.08; hero.model.scale.set(1 - st * 0.5, 1 + st, 1 - st * 0.5);
  } else hero.model.scale.lerp(ONE, 1 - Math.exp(-12 * dt));
}

// Locks that keep a building's door shut: closed for the night, for sale, or not bought yet.
const doorLocks = new Map();
const addDoorLock = (site, lock) => { if (!doorLocks.has(site)) doorLocks.set(site, []); doorLocks.get(site).push(lock); };
for (const a of afterHours) addDoorLock(a.site, a.lock);
for (const h of decor.homes) addDoorLock(h.site, h.lock);
for (const shop of Object.values(decor.shops)) addDoorLock(shop.site, shop.lock);
const doorShut = d => doorLocks.get(d.site)?.some(l => !l.off);
const insideCandy = r => r.position.z < -46.2 && Math.abs(r.position.x) < 20;
function updateDoors(dt) {
  const open = DN.isOpen(state.clock);
  for (const d of doors) {
    const who = d.site === candy && !open ? [player, clerk.root, ...customers.map(c => c.root).filter(insideCandy)] : [player, clerk.root, ...customers.map(c => c.root)];
    const near = !doorShut(d) && who.some(r => r.visible !== false && Math.hypot(r.position.x - d.x, r.position.z - d.z) < 4.5);
    d.t = THREE.MathUtils.damp(d.t, near ? 1 : 0, 7, dt);
    const e = d.t * d.t * (3 - 2 * d.t);
    for (const p of d.pivots) p.g.rotation.y = p.open * e;
  }
}

const sunOffset = new THREE.Vector3(-22, 38, 18), shadowAhead = new THREE.Vector3();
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
  candyShopGlow(n);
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
    setRoom(null); updateDoors(dt); animateMachine(0); animateGummy(0); animateLolly(0); animateCotton(0); animateRocket(0); syncLollyStands(); applyDaylight();
    sun.position.copy(shopFocus).add(sunOffset); sun.target.position.copy(shopFocus);
    if (!menus.update(dt)) updateCamera(dt);
    decor.update(dt, camera);
    return;
  }
  menus.update(dt);
  const gdt = dt * timeScale;
  gameTime += gdt;
  moveHero(dt);
  setRoom(roomAt(player.position.x, player.position.z, player.position.y));
  if (watching) tvSet.draw(tvStation, nowSec(), tvInfo());
  if (sleeping) updateSleep(dt);
  else for (const ev of DN.advance(state, gdt)) {
    if (ev === 'sunset') toast('The sun is setting — the shops close at 8 PM.');
    if (ev === 'closing') {
      toast('Closing time! The shop is closed for the night. Head home and sleep in your bed until morning.', 'good');
      for (const c of customers) if (c.kind === 'stroller') { c.plan = []; if (c.phase === 'idle') c.wait = 0; }
    }
    if (ev === 'morning') { onMorning(false); toast(`Good morning! Day ${state.day} — the shops are open.`, 'good'); }
    changed();
  }
  applyDaylight(); updateClockChip();
  for (const ev of Econ.tick(state, gdt, { open: DN.isOpen(state.clock) })) {
    if (ev.type === 'machineDone') {
      SOUNDS.machineDone();
      toast({ chocolateBar: 'Your chocolate bar is ready! Collect it from the machine.', gummyBag: 'Your gummy bears are ready! Collect the bag from the machine.', lollipop: 'Your lollipops are ready! Collect them from the Lollipop Machine.', cottonCandy: 'Your cotton candy is ready! Collect it from the Cotton Candy Machine.', marshmallow: 'Lift-off! Your marshmallow rocket is ready to catch.' }[ev.item] ?? 'Your candy is ready!', 'good');
    }
    changed();
  }
  updateCustomers(gdt);
  updateHallWorkers(gdt);
  updateGumballs(gdt);
  updateExitsAndLocks();
  updateMarketing(gdt);
  animateMachine(gdt);
  animateGummy(gdt); animateCotton(gdt); animateRocket(gdt); syncFrontDisplays(gdt);
  animateLolly(gdt);
  syncLollyStands(gdt);
  syncVisuals();
  updateDoors(dt);
  updateLamps();
  updateFlowers(dt);
  updateRide(dt);
  updateSouthside(gdt);
  updateWestside(gdt);
  updatePuma(gdt);
  updateFunpark(gdt);
  updateMayor(gdt);
  updateChapel(gdt);
  updateInteraction();
  if (hudDirty) { renderHud(state); hudDirty = false; }
  if ((saveClock += dt) > 3) { saveClock = 0; Econ.save(state); }
  // The shadow box follows the player, nudged ahead toward where the camera is looking.
  camera.getWorldDirection(shadowAhead); shadowAhead.y = 0; shadowAhead.normalize().multiplyScalar(12).add(player.position);
  sun.position.copy(shadowAhead).add(sunOffset); sun.target.position.copy(shadowAhead);
  updateCamera(dt);
  decor.update(dt, camera, DN.hourOf(state.clock));
}
const maxDpr = Math.min(devicePixelRatio, 1.8);
let dpr = maxDpr, slowFor = 0, fastFor = 0;
function adaptResolution(raw) {
  if (raw > 0.25 || document.hidden) return; // tab switches and breakpoints aren't slowness
  slowFor = raw > 1 / 42 ? slowFor + raw : Math.max(0, slowFor - raw * 0.5);
  fastFor = raw < 1 / 57 ? fastFor + raw : 0;
  if (slowFor > 1.5 && dpr > 0.75) { dpr = Math.max(0.75, +(dpr - 0.25).toFixed(2)); renderer.setPixelRatio(dpr); slowFor = 0; fastFor = 0; }
  else if (fastFor > 12 && dpr < maxDpr) { dpr = Math.min(maxDpr, +(dpr + 0.25).toFixed(2)); renderer.setPixelRatio(dpr); fastFor = 0; }
}
function animate() {
  requestAnimationFrame(animate);
  const raw = clock.getDelta();
  adaptResolution(raw);
  frame(Math.min(raw, 0.05));
  renderer.render(scene, camera);
}
buildPatches();
for (let i = 0; i < 8; i++) buildPooled(); // the first townsfolk are ready before play starts
upgradeGeometry(candy.g); // smooth, higher-poly shapes throughout the candy shop
{ // a soft studio reflection for the candy shop's glaze, glass and metal
  const pmrem = new THREE.PMREMGenerator(renderer);
  polishMaterials(candy.g, pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
  pmrem.dispose();
}
// Small things (cups, candies, knobs) don't need to cast shadows; skipping them roughly
// halves the cost of drawing the sun's shadow map.
world.updateMatrixWorld(true);
{
  const sc = new THREE.Vector3();
  world.traverse(o => {
    if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.getWorldScale(sc);
    if (o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < 0.6) o.castShadow = false;
  });
}
// Lamps: every point light in the scene costs every pixel, lit or not, and switching one on
// or off makes every material rebuild its shader (a freeze). So the ~18 lamps around town
// share four real lights, handed each frame to the lit lamps nearest the player.
const lamps = [];
world.traverse(o => { if (o.isPointLight) lamps.push(o); });
const lampInfo = lamps.map(l => ({ l, parent: l.parent, pos: l.getWorldPosition(new THREE.Vector3()), d: 0 }));
for (const l of lamps) l.parent.remove(l);
const lampSlots = Array.from({ length: 4 }, () => { const p = new THREE.PointLight('#ffffff', 0, 10, 1.6); scene.add(p); return p; });
const shownChain = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function updateLamps() {
  const p = player.position;
  for (const a of lampInfo) a.d = a.l.intensity > 0 && shownChain(a.parent) ? a.pos.distanceToSquared(p) : Infinity;
  lampInfo.sort((a, b) => a.d - b.d);
  lampSlots.forEach((slot, i) => {
    const a = lampInfo[i];
    if (!a || a.d === Infinity) { slot.intensity = 0; return; }
    slot.position.copy(a.pos); slot.color.copy(a.l.color); slot.intensity = a.l.intensity; slot.distance = a.l.distance; slot.decay = a.l.decay;
  });
}
// Compile every material's shader now, including things that start hidden (machines you
// haven't bought, marketing, night signs), so nothing freezes the first time it appears.
{
  const hidden = [];
  scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  renderer.compile(scene, camera);
  for (const o of hidden) o.visible = false;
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
    get state() { return state; }, get pool() { return charPool.length; }, patches, takeCharacter, makeDog, customers, interact, resetGame, changed, menus, music,
    speed(n) { timeScale = n; },
    setClock(c) { state.clock = c; changed(); }, clerk, rabbits, openPicker, spawnStroller, setLook, get pickerOpen() { return pickerOpen; }, get watching() { return watching; }, changeStation, get resting() { return resting; }, homes: decor.homes, town,
    step(seconds, dt = 0.05) { for (let t = 0; t < seconds; t += dt) frame(dt); renderer.render(scene, camera); },
    tick(dt) { frame(dt); }, // one frame without drawing (input simulations)
  };
}
