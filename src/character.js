import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, mesh, cube, ball, cylGeo, coneGeo, capsuleGeo } from './kit.js';
import { V, sweep, lathe, extrude, smoothSphere, midSphere, tinySphere, cached } from './sculpt.js';
import { HR, faceGeo, faceMaterial } from './face.js';
import { hairParts, PONYTAIL_TIE } from './hair.js';

/*
 * Customizable chibi character shared by the hero and every customer.
 * A "look" is plain data (saved with the game); buildCharacter() turns it into meshes.
 * The model is ~3.1 units tall, faces local +z, and stands on y = 0.
 *
 * Smooth, rounded shapes throughout: a painted face (face.js), hair made of swept locks
 * (hair.js), lathed clothes and tapered limbs (sculpt.js).
 */

export const OPTIONS = {
  body: [{ id: 'girl', name: 'Girl' }, { id: 'boy', name: 'Boy' }],
  hair: [
    { id: 'ponytail', name: 'Ponytail' }, { id: 'pigtails', name: 'Pigtails' }, { id: 'braids', name: 'Braids' }, { id: 'buns', name: 'Space buns' },
    { id: 'long', name: 'Long waves' }, { id: 'bob', name: 'Bob' }, { id: 'curly', name: 'Curly' },
    { id: 'short', name: 'Short' }, { id: 'swoop', name: 'Swoop' }, { id: 'spiky', name: 'Spiky' },
    { id: 'afro', name: 'Afro puff' }, { id: 'mohawk', name: 'Mohawk' }, { id: 'sideTail', name: 'Side pony' },
    { id: 'ballerina', name: 'Ballerina bun' }, { id: 'twintails', name: 'Twin tails' }, { id: 'locs', name: 'Locs' },
  ],
  hairColor: ['#e8c27a', '#a8703e', '#8a5530', '#5a3a26', '#2b2321', '#b8452e', '#f2a7c3', '#9b6bd1', '#4f8fd6'],
  eyes: ['#7a4a2a', '#5a9a3a', '#3b8fd9', '#c08a2e', '#8a4fc8', '#3a3a44'],
  eyeStyle: [{ id: 'round', name: 'Round' }, { id: 'sparkle', name: 'Sparkly' }, { id: 'lashes', name: 'Lashes' }, { id: 'happy', name: 'Happy' }],
  skin: ['#fbe3d0', '#f3cfae', '#e3b08a', '#c98e64', '#a86e48', '#7a4b31'],
  smile: [{ id: 'smile', name: 'Smile' }, { id: 'grin', name: 'Big grin' }, { id: 'small', name: 'Little smile' }],
  topStyle: [
    { id: 'tee', name: 'T-shirt' }, { id: 'stripes', name: 'Stripes' }, { id: 'polo', name: 'Polo' },
    { id: 'hoodie', name: 'Hoodie' }, { id: 'jersey', name: 'Jersey' }, { id: 'dress', name: 'Dress' },
    { id: 'sweater', name: 'Cable sweater' }, { id: 'raincoat', name: 'Raincoat' }, { id: 'chefCoat', name: 'Chef coat' },
    { id: 'sailor', name: 'Sailor top' }, { id: 'varsity', name: 'Varsity jacket' }, { id: 'hero', name: 'Superhero' },
  ],
  top: ['#ffffff', '#f9b4c6', '#ffe0a3', '#bfe6d9', '#c9d8f7', '#e5c6f0', '#ff8f7a', '#4d8d82', '#f26a2e', '#24325f'],
  apron: [{ id: 'none', name: 'No apron' }, { id: 'apron', name: 'Apron' }],
  apronColor: ['#e86a92', '#f3a6bd', '#7cc4a4', '#ffd166', '#b18ad8', '#7fb1e3'],
  bottoms: [{ id: 'jeans', name: 'Jeans' }, { id: 'shorts', name: 'Shorts' }, { id: 'skirt', name: 'Skirt' }, { id: 'leggings', name: 'Leggings' }, { id: 'overalls', name: 'Overalls' },
    { id: 'tutu', name: 'Tutu' }, { id: 'plaid', name: 'Plaid skirt' }, { id: 'joggers', name: 'Joggers' }],
  bottomsColor: ['#3f5f8a', '#6d8fbf', '#f3a6bd', '#4a4a52', '#c9a37a', '#7cc4a4', '#24325f'],
  shoeStyle: [{ id: 'sneakers', name: 'Sneakers' }, { id: 'hightops', name: 'High-tops' }, { id: 'boots', name: 'Boots' },
    { id: 'rainboots', name: 'Rain boots' }, { id: 'maryjanes', name: 'Mary Janes' }, { id: 'sandals', name: 'Sandals' },
    { id: 'skates', name: 'Roller skates' }, { id: 'cowboy', name: 'Cowboy boots' }, { id: 'slippers', name: 'Bunny slippers' }],
  shoes: ['#e0577f', '#ffffff', '#ffd166', '#5b9bd5', '#4a4a52', '#9b6bd1', '#f26a2e', '#a0673f'],
  accessory: [
    { id: 'none', name: 'None' }, { id: 'bow', name: 'Bow' }, { id: 'horseCap', name: 'Horse cap' }, { id: 'beanie', name: 'Beanie' },
    { id: 'headband', name: 'Headband' }, { id: 'glasses', name: 'Glasses' }, { id: 'flower', name: 'Flower clip' }, { id: 'chefHat', name: 'Chef hat' },
    { id: 'crown', name: 'Crown' }, { id: 'headphones', name: 'Headphones' }, { id: 'catEars', name: 'Cat ears' }, { id: 'heartShades', name: 'Heart shades' },
    { id: 'wizardHat', name: 'Wizard hat' }, { id: 'propellerCap', name: 'Propeller cap' }, { id: 'flowerCrown', name: 'Flower crown' },
  ],
  accessoryColor: ['#e0577f', '#ffd166', '#7cc4a4', '#5b9bd5', '#9b6bd1', '#ffffff', '#f26a2e', '#24325f'],
};
export const GIRL_HAIR = ['ponytail', 'pigtails', 'braids', 'buns', 'long', 'bob', 'sideTail', 'ballerina', 'twintails'];
export const BOY_HAIR = ['short', 'swoop', 'spiky', 'curly', 'mohawk'];
const ANY_HAIR = ['afro', 'locs'];
const HATS = ['horseCap', 'beanie', 'chefHat', 'wizardHat', 'propellerCap'];
const LONG_SLEEVES = ['hoodie', 'sweater', 'raincoat', 'chefCoat', 'varsity'];
export const SKIRTS = ['skirt', 'tutu', 'plaid'];

// Matches the concept art: ponytail, freckles, blue eyes, pink apron, rolled jeans, pink sneakers, pink bow.
export const DEFAULT_LOOK = {
  body: 'girl', hair: 'ponytail', hairColor: '#a8703e', eyes: '#3b8fd9', eyeStyle: 'round', skin: '#f3cfae', blush: true, freckles: true,
  smile: 'smile', topStyle: 'tee', top: '#ffffff', apron: 'apron', apronColor: '#e86a92', bottoms: 'jeans', bottomsColor: '#3f5f8a',
  shoeStyle: 'sneakers', shoes: '#e0577f', accessory: 'bow', accessoryColor: '#e0577f', costume: 'none',
};
export const DEFAULT_BOY = { ...DEFAULT_LOOK, body: 'boy', hair: 'swoop', hairColor: '#8a5530', freckles: false, blush: false, topStyle: 'tee', top: '#c9d8f7', apron: 'apron', apronColor: '#7fb1e3', shoes: '#5b9bd5', accessory: 'horseCap', accessoryColor: '#24325f' };

// Silly full-body costumes some townsfolk wear (not offered in the creator).
export const COSTUMES = ['bunny', 'banana', 'dino', 'hotdog'];
export function randomLook(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const id = list => pick(list).id;
  const body = random() < 0.5 ? 'boy' : 'girl';
  const hairPool = random() < 0.12 ? OPTIONS.hair.map(h => h.id) : body === 'boy' ? [...BOY_HAIR, ...ANY_HAIR] : [...GIRL_HAIR, 'curly', ...ANY_HAIR];
  const accessories = OPTIONS.accessory.filter(a => a.id !== 'chefHat' && (body === 'girl' || !['bow', 'flower'].includes(a.id)));
  const topStyle = body === 'girl' ? id(OPTIONS.topStyle) : id(OPTIONS.topStyle.filter(t => t.id !== 'dress'));
  return {
    body, hair: pick(hairPool), hairColor: pick(OPTIONS.hairColor.slice(0, 6).concat(random() < 0.2 ? OPTIONS.hairColor.slice(6) : [])),
    eyes: pick(OPTIONS.eyes), eyeStyle: body === 'girl' ? id(OPTIONS.eyeStyle) : pick(['round', 'round', 'sparkle', 'happy']),
    skin: pick(OPTIONS.skin), blush: random() < (body === 'girl' ? 0.7 : 0.3), freckles: random() < 0.3, smile: id(OPTIONS.smile),
    topStyle, top: pick(OPTIONS.top), apron: random() < 0.15 ? 'apron' : 'none', apronColor: pick(OPTIONS.apronColor),
    bottoms: body === 'girl' ? id(OPTIONS.bottoms) : pick(['jeans', 'jeans', 'shorts', 'overalls', 'joggers']), bottomsColor: pick(OPTIONS.bottomsColor),
    shoeStyle: id(OPTIONS.shoeStyle), shoes: pick(OPTIONS.shoes),
    accessory: random() < 0.55 ? 'none' : id(accessories), accessoryColor: pick(OPTIONS.accessoryColor),
  };
}
const ID_KEYS = ['body', 'hair', 'eyeStyle', 'smile', 'topStyle', 'apron', 'bottoms', 'shoeStyle', 'accessory'];
export const sanitizeLook = look => {
  const out = { ...DEFAULT_LOOK };
  if (look && typeof look === 'object') for (const k of Object.keys(DEFAULT_LOOK)) if (typeof look[k] === typeof DEFAULT_LOOK[k]) out[k] = look[k];
  for (const k of ID_KEYS) if (!OPTIONS[k].some(o => o.id === out[k])) out[k] = DEFAULT_LOOK[k];
  if (!['none', ...COSTUMES, 'candy'].includes(out.costume)) out.costume = 'none';
  return out;
};

// Materials are shared per colour so many characters stay cheap.
const cache = new Map();
const m = (color, roughness = 0.7, extra) => {
  const key = `${color}|${roughness}|${extra ? JSON.stringify(extra) : ''}`;
  if (!cache.has(key)) cache.set(key, mat(color, roughness, extra));
  return cache.get(key);
};
const shade = (hex, f) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;
const tint = (hex, f) => `#${new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), f).getHexString()}`;
const isLight = hex => new THREE.Color(hex).getHSL({}).l > 0.6;
const ringGeo = new THREE.TorusGeometry(1, 0.12, 8, 24);
const arcGeo = new THREE.TorusGeometry(1, 0.06, 6, 28, Math.PI);
const add = (geo, mtl, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => mesh(geo, mtl, parent, x, y, z, sx, sy, sz);
const sph = (parent, x, y, z, sx, sy, sz, mtl) => mesh(Math.max(sx, sy, sz) < 0.06 ? tinySphere : Math.max(sx, sy, sz) < 0.17 ? midSphere : smoothSphere, mtl, parent, x, y, z, sx, sy, sz);

// A wrapped chocolate bar, used on the machine tray, the display and in hands.
export function chocolateBar(parent, x = 0, y = 0, z = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cube(g, 0, 0.1, 0, 0.9, 0.2, 0.42, m('#e0577f', 0.5));
  for (const sx of [-1, 1]) cube(g, sx * 0.43, 0.1, 0, 0.1, 0.22, 0.44, m('#e5ad55', 0.35, { metalness: 0.4 }));
  cube(g, 0, 0.1, 0, 0.3, 0.215, 0.43, m('#fff4e6', 0.6));
  cube(g, 0, 0.21, 0, 0.16, 0.02, 0.16, m('#6b3f2a', 0.6));
  return g;
}

// ---------------------------------------------------------------------------
// Fabric textures (stripes, jersey number), made once per colour.
// ---------------------------------------------------------------------------
const texCache = new Map();
function fabric(kind, color) {
  const key = `${kind}|${color}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 256);
  const accent = isLight(color) ? '#e0577f' : '#ffffff';
  if (kind === 'stripes') { ctx.fillStyle = accent; for (let y = 8; y < 256; y += 36) ctx.fillRect(0, y, 512, 15); }
  if (kind === 'jersey') {
    const other = color === '#24325f' ? '#f26a2e' : color === '#f26a2e' ? '#24325f' : accent;
    ctx.fillStyle = other; ctx.fillRect(0, 0, 512, 14);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const [x, size] of [[256, 120], [0, 50], [512, 50]]) { // big number on the back, small on the chest
      ctx.font = `900 ${size}px "Arial Black", Arial`; ctx.lineWidth = size * 0.1; ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = other; ctx.strokeText('7', x, 118); ctx.fillText('7', x, 118);
    }
  }
  if (kind === 'knit') { // cable-knit: twisted ropes between ribbed columns
    const dark = shade(color, 0.82), light = tint(color, 0.18);
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = dark; ctx.fillRect(x, 0, 6, 256); ctx.fillRect(x + 58, 0, 6, 256);
      for (let y = -16; y < 256; y += 32) for (const sx of [-1, 1]) {
        ctx.strokeStyle = sx < 0 ? light : dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + 32 + sx * 12, y); ctx.bezierCurveTo(x + 32 + sx * 12, y + 14, x + 32 - sx * 12, y + 18, x + 32 - sx * 12, y + 32); ctx.stroke();
      }
    }
  }
  if (kind === 'plaid') { // tartan: wide bands both ways, thin pale lines
    const dark = shade(color, 0.62), pale = tint(color, 0.55);
    ctx.globalAlpha = 0.5; ctx.fillStyle = dark;
    for (let i = 0; i < 512; i += 64) ctx.fillRect(i, 0, 26, 256);
    for (let i = 0; i < 256; i += 64) ctx.fillRect(0, i, 512, 26);
    ctx.globalAlpha = 0.85; ctx.fillStyle = pale;
    for (let i = 40; i < 512; i += 64) ctx.fillRect(i, 0, 4, 256);
    for (let i = 40; i < 256; i += 64) ctx.fillRect(0, i, 512, 4);
    ctx.globalAlpha = 1;
  }
  if (kind === 'varsity') { // a big chenille "S" for Sugarbell on the chest
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = '900 92px "Arial Black", Arial';
    for (const x of [0, 512]) { ctx.lineWidth = 14; ctx.strokeStyle = '#fff3e0'; ctx.strokeText('S', x - 40 * Math.sign(x - 1), 112); ctx.fillStyle = isLight(color) ? '#c2456b' : '#ffd166'; ctx.fillText('S', x - 40 * Math.sign(x - 1), 112); }
    ctx.fillStyle = '#fff3e0'; for (const y of [0, 238]) ctx.fillRect(0, y, 512, 18);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (kind === 'plaid') { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); }
  const material = new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'knit' ? 0.95 : 0.85 });
  texCache.set(key, material);
  return material;
}

// ---------------------------------------------------------------------------
// Body parts (geometry cached; shapes in model space).
// ---------------------------------------------------------------------------
const torsoGeo = boy => cached(`torso|${boy}`, () => {
  const sh = boy ? 0.375 : 0.345;
  return lathe([[0, 0.9], [0.29, 0.91], [0.31, 1.0], [0.325, 1.2], [0.335, 1.4], [sh, 1.56], [sh - 0.025, 1.66], [0.3, 1.73], [0.22, 1.8], [0.13, 1.85], [0, 1.865]], { segs: 36, squash: 0.78 });
});
const hipsGeo = cached('hips', () => lathe([[0, 0.8], [0.24, 0.8], [0.285, 0.86], [0.295, 0.93], [0.285, 1.0], [0, 1.02]], { segs: 32, squash: 0.78 }));
const skirtGeo = (long) => cached(`skirt|${long}`, () => lathe([[0.0, 0.64], [0.58, 0.64], [0.56, 0.68], [0.44, 0.86], [0.34, 1.0], [0.3, long ? 1.08 : 1.04]], { segs: 48, squash: 0.85, pleats: 14, pleatDepth: 0.06 }));
const tube = (key, pts, o) => cached(key, () => sweep(pts, { flat: 1, swell: 0, radial: 12, segs: 6, ease: 1, ...o }));
// A slice of a cylinder hugging the torso front (apron bib, overall bib).
const panelGeo = (key, rTop, rBot, y0, y1, arc) => cached(key, () => { const g = new THREE.CylinderGeometry(rTop, rBot, y1 - y0, 24, 2, true, -arc / 2, arc); g.translate(0, (y0 + y1) / 2, 0); g.scale(1, 1, 0.8); return g; });

function buildLegs(model, look, limbs) {
  const glossy = ['rainboots', 'maryjanes'].includes(look.shoeStyle);
  const skin = m(look.skin, 0.6), pants = m(look.bottomsColor, 0.85), shoe = m(look.shoes, glossy ? 0.18 : 0.5, glossy ? { metalness: 0.05 } : undefined);
  const sole = m(['boots', 'cowboy'].includes(look.shoeStyle) ? '#5a4030' : look.shoeStyle === 'rainboots' ? shade(look.shoes, 0.7) : '#ffffff', 0.7);
  const bare = SKIRTS.includes(look.bottoms) || look.topStyle === 'dress' && look.bottoms !== 'leggings';
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.16, 0.95, 0); leg.userData.phase = side < 0 ? 0 : Math.PI; leg.userData.keep = true; model.add(leg);
    add(tube('leg', [V(0, 0, 0), V(0, -0.4, 0.01), V(0, -0.82, 0.02)], { r0: 0.125, r1: 0.095 }), skin, leg);
    if (!bare) {
      const kind = look.bottoms === 'overalls' ? 'jeans' : look.bottoms;
      if (kind === 'jeans') {
        add(tube('jeans', [V(0, 0.04, 0), V(0, -0.32, 0.01), V(0, -0.64, 0.02)], { r0: 0.165, r1: 0.15, radial: 16 }), pants, leg);
        const cuff = add(cached('cuff', () => new THREE.TorusGeometry(0.15, 0.045, 10, 22)), m(tint(look.bottomsColor, 0.25), 0.85), leg, 0, -0.64, 0.02); cuff.rotation.x = Math.PI / 2;
      } else if (kind === 'shorts') {
        add(tube('shorts', [V(0, 0.04, 0), V(0, -0.15, 0), V(0, -0.32, 0.01)], { r0: 0.175, r1: 0.18, radial: 16 }), pants, leg);
        add(cached('shortHem', () => new THREE.TorusGeometry(0.175, 0.025, 8, 22).rotateX(Math.PI / 2)), m(shade(look.bottomsColor, 0.85), 0.85), leg, 0, -0.32, 0.01);
      } else if (kind === 'leggings') {
        add(tube('leggings', [V(0, 0.04, 0), V(0, -0.4, 0.01), V(0, -0.8, 0.02)], { r0: 0.138, r1: 0.105 }), pants, leg);
      } else if (kind === 'joggers') { // roomy, tapering to elastic cuffs, with a stripe down the side
        add(tube('joggers', [V(0, 0.04, 0), V(0, -0.35, 0.01), V(0, -0.68, 0.02)], { r0: 0.17, r1: 0.125, radial: 16, swell: 0.15 }), pants, leg);
        add(cached('joggerCuff', () => new THREE.TorusGeometry(0.115, 0.04, 8, 20).rotateX(Math.PI / 2)), m(shade(look.bottomsColor, 0.8), 0.9), leg, 0, -0.7, 0.02);
        add(tube(`joggerStripe${side}`, [V(side * 0.165, 0.0, 0), V(side * 0.16, -0.35, 0.01), V(side * 0.122, -0.66, 0.02)], { r0: 0.018, r1: 0.016, radial: 6 }), m('#ffffff', 0.7), leg);
      }
    }
    // Socks peek out of sneakers; Mary Janes come with frilly ankle socks.
    if (look.shoeStyle === 'sneakers') add(cylGeo, m('#ffffff', 0.8), leg, 0, -0.78, 0.02, 0.21, 0.1, 0.21);
    if (look.shoeStyle === 'maryjanes') { add(cylGeo, m('#ffffff', 0.8), leg, 0, -0.76, 0.02, 0.215, 0.14, 0.215); add(cached('frill', () => new THREE.TorusGeometry(0.125, 0.03, 6, 24).rotateX(Math.PI / 2)), m('#ffffff', 0.8), leg, 0, -0.69, 0.02); }
    buildShoe(leg, look, shoe, sole, side);
    limbs.push(leg);
  }
}
const soleGeo = cached('sole', () => lathe([[0, -0.045], [0.88, -0.045], [1, -0.01], [0.97, 0.03], [0, 0.035]], { segs: 32 }));
function buildShoe(leg, look, shoe, sole, side) {
  const y = -0.95, st = look.shoeStyle; // ground, in leg space
  const white = m('#ffffff', 0.6), skin = m(look.skin, 0.6);
  const shaft = (top, r = 0.145, mtl = shoe) => add(tube(`shaft${top}${r}`, [V(0, y + 0.12, -0.02), V(0, y + (top + 0.12) / 2, -0.02), V(0, y + top, -0.01)], { r0: r, r1: r - 0.005 }), mtl, leg);
  if (st === 'sandals') { // bare toes, a chunky coloured sole and straps
    add(soleGeo, shoe, leg, 0, y + 0.06, 0.07, 0.165, 1.6, 0.3);
    sph(leg, 0, y + 0.14, 0.08, 0.12, 0.085, 0.25, skin);
    for (let k = 0; k < 4; k++) sph(leg, -0.07 + k * 0.047, y + 0.14, 0.3 - Math.abs(k - 1.5) * 0.015, 0.03, 0.028, 0.03, skin);
    for (const [z, w] of [[0.2, 0.27], [0.04, 0.29]]) cube(leg, 0, y + 0.19, z, w, 0.05, 0.06, shoe, false);
    add(cached('sandalAnkle', () => new THREE.TorusGeometry(0.11, 0.025, 6, 20).rotateX(Math.PI / 2)), shoe, leg, 0, y + 0.24, -0.03);
    sph(leg, side * 0.13, y + 0.2, 0.2, 0.03, 0.03, 0.02, m('#ffd166', 0.3, { metalness: 0.4 }));
    return;
  }
  if (st === 'slippers') { // fluffy bunny slippers with ears and a pink nose
    const fluff = m(tint(look.shoes, 0.55), 0.95);
    sph(leg, 0, y + 0.13, 0.07, 0.17, 0.14, 0.3, fluff);
    for (const ex of [-1, 1]) { const e = sph(leg, ex * 0.07, y + 0.32, 0.12, 0.045, 0.14, 0.035, fluff); e.rotation.z = -ex * 0.25; sph(leg, ex * 0.07, y + 0.32, 0.15, 0.025, 0.1, 0.01, m('#ffb3c6', 0.7)); }
    for (const ex of [-1, 1]) sph(leg, ex * 0.06, y + 0.2, 0.3, 0.025, 0.03, 0.015, m('#1d1a1f', 0.3));
    sph(leg, 0, y + 0.16, 0.36, 0.035, 0.028, 0.02, m('#ff8fb6', 0.5));
    return;
  }
  add(soleGeo, sole, leg, 0, y + 0.05, 0.07, 0.165, 1, 0.3);
  if (st === 'cowboy') { // a pointed toe, a heel, and swirly stitching up the shaft
    sph(leg, 0, y + 0.13, 0.05, 0.145, 0.13, 0.26, shoe);
    const toe = add(coneGeo, shoe, leg, 0, y + 0.11, 0.3, 0.09, 0.2, 0.07); toe.rotation.x = Math.PI / 2;
    cube(leg, 0, y + 0.05, -0.14, 0.2, 0.12, 0.12, sole, false);
    shaft(0.5, 0.15);
    const stitch = m(tint(look.shoes, 0.55), 0.6);
    for (const sx of [-1, 1]) add(tube(`stitch${sx}`, [V(sx * 0.152, y + 0.2, 0.0), V(sx * 0.155, y + 0.32, 0.04), V(sx * 0.152, y + 0.44, -0.02)], { r0: 0.01, r1: 0.01, radial: 5 }), stitch, leg);
    add(cached('cowboyRim', () => new THREE.TorusGeometry(0.15, 0.03, 8, 22).rotateX(Math.PI / 2)), m(shade(look.shoes, 0.8), 0.6), leg, 0, y + 0.5, -0.01);
    return;
  }
  if (st === 'rainboots') { // tall, glossy wellies with a chunky tread and a pull tab
    sph(leg, 0, y + 0.13, 0.06, 0.16, 0.13, 0.28, shoe);
    shaft(0.62, 0.165);
    add(cached('wellyRim', () => new THREE.TorusGeometry(0.165, 0.035, 8, 24).rotateX(Math.PI / 2)), m(shade(look.shoes, 0.85), 0.2), leg, 0, y + 0.62, -0.01);
    cube(leg, 0, y + 0.66, -0.17, 0.08, 0.1, 0.02, m(shade(look.shoes, 0.85), 0.2), false);
    sph(leg, side * 0.16, y + 0.4, 0.0, 0.02, 0.06, 0.06, white); // a little white dot on the side
    return;
  }
  if (st === 'maryjanes') { // round glossy toes, a strap and a gold button
    sph(leg, 0, y + 0.11, 0.08, 0.145, 0.1, 0.27, shoe);
    cube(leg, 0, y + 0.18, 0.06, 0.3, 0.035, 0.07, shoe, false);
    sph(leg, side * 0.15, y + 0.18, 0.06, 0.03, 0.03, 0.02, m('#ffd166', 0.3, { metalness: 0.5 }));
    return;
  }
  sph(leg, 0, y + 0.13, 0.06, 0.15, 0.13, 0.28, shoe);                       // rounded upper
  if (st === 'skates') { // high-top skates on a plate with four wheels and a toe stopper
    shaft(0.36);
    add(cached('shaftRim', () => new THREE.TorusGeometry(0.14, 0.035, 8, 22).rotateX(Math.PI / 2)), white, leg, 0, y + 0.36, -0.01);
    for (let k = 0; k < 3; k++) { const l = add(cylGeo, white, leg, 0, y + 0.235 - k * 0.025, 0.03 + k * 0.07, 0.035, 0.16, 0.035); l.rotation.z = Math.PI / 2; l.rotation.x = -0.3; }
    cube(leg, 0, y + 0.0, 0.07, 0.12, 0.03, 0.5, m('#c9ccd2', 0.3, { metalness: 0.7 }), false);
    const wheel = m(look.shoes === '#ffd166' ? '#ff8fb6' : '#ffd166', 0.4);
    for (const wz of [-0.12, 0.26]) for (const wx of [-0.1, 0.1]) add(cylGeo, wheel, leg, wx, y - 0.01, wz, 0.17, 0.07, 0.17).rotation.z = Math.PI / 2;
    sph(leg, 0, y + 0.02, 0.38, 0.05, 0.05, 0.05, m('#e0457d', 0.5));
    return;
  }
  if (st !== 'boots') {
    sph(leg, 0, y + 0.1, 0.24, 0.135, 0.075, 0.11, white);         // toe cap
    for (let k = 0; k < 3; k++) { const l = add(cylGeo, white, leg, 0, y + 0.235 - k * 0.025, 0.03 + k * 0.07, 0.035, 0.16, 0.035); l.rotation.z = Math.PI / 2; l.rotation.x = -0.3; }
    const stripe = sph(leg, side * 0.135, y + 0.14, 0.04, 0.02, 0.04, 0.12, m(isLight(look.shoes) ? '#e0577f' : '#ffffff', 0.6)); stripe.rotation.x = -0.25;
  }
  if (st === 'hightops' || st === 'boots') {
    shaft(0.36);
    const rim = add(cached('shaftRim', () => new THREE.TorusGeometry(0.14, 0.035, 8, 22).rotateX(Math.PI / 2)), st === 'boots' ? m(shade(look.shoes, 0.8), 0.7) : white, leg, 0, y + 0.36, -0.01);
    rim.castShadow = false;
  } else {
    add(cached('collar', () => new THREE.TorusGeometry(0.115, 0.035, 8, 20).rotateX(Math.PI / 2 - 0.25)), shoe, leg, 0, y + 0.2, -0.04);
  }
}

function buildArms(model, look, limbs) {
  const skin = m(look.skin, 0.6), topMat = topMaterial(look), boy = look.body === 'boy';
  const sleeve = LONG_SLEEVES.includes(look.topStyle) ? 'long' : 'short';
  const sleeveMat = look.topStyle === 'varsity' ? m('#fff3e0', 0.85) : topMat;
  let hand = null;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * (boy ? 0.39 : 0.37), 1.66, 0); arm.rotation.z = side * 0.14;
    arm.userData.phase = side < 0 ? Math.PI : 0; arm.userData.keep = true; model.add(arm);
    sph(arm, 0, -0.02, 0, 0.145, 0.14, 0.145, sleeveMat);
    add(tube('arm', [V(0, 0, 0), V(0, -0.3, 0.015), V(0, -0.58, 0.03)], { r0: 0.1, r1: 0.085 }), skin, arm);
    sph(arm, 0, -0.66, 0.03, 0.1, 0.115, 0.085, skin);                       // hand
    sph(arm, -side * 0.06, -0.62, 0.085, 0.042, 0.06, 0.042, skin);         // thumb
    if (sleeve === 'long') {
      add(tube('sleeveLong', [V(0, 0.04, 0), V(0, -0.25, 0.015), V(0, -0.52, 0.03)], { r0: 0.145, r1: 0.12, radial: 16 }), sleeveMat, arm);
      const cuff = look.topStyle === 'varsity' ? m(look.top, 0.85) : look.topStyle === 'raincoat' ? m(shade(look.top, 0.85), 0.3) : m(shade(look.top, 0.88), 0.9);
      add(cylGeo, cuff, arm, 0, -0.54, 0.03, look.topStyle === 'raincoat' ? 0.27 : 0.23, look.topStyle === 'sweater' ? 0.1 : 0.07, look.topStyle === 'raincoat' ? 0.27 : 0.23);
    } else {
      add(tube('sleeve', [V(0, 0.04, 0), V(0, -0.1, 0.005), V(0, -0.23, 0.01)], { r0: 0.15, r1: 0.14, radial: 16 }), topMat, arm);
      if (look.topStyle === 'sailor') add(cached('sleeveTrim', () => new THREE.TorusGeometry(0.14, 0.02, 8, 20).rotateX(Math.PI / 2)), m(sailorCollar(look), 0.7), arm, 0, -0.2, 0.01);
      if (look.topStyle === 'jersey' || look.topStyle === 'polo') add(cached('sleeveTrim', () => new THREE.TorusGeometry(0.14, 0.02, 8, 20).rotateX(Math.PI / 2)), m(trimColor(look), 0.7), arm, 0, -0.23, 0.01);
    }
    if (side === 1) { hand = chocolateBar(arm, 0.02, -0.74, 0.18, 0.7); hand.rotation.set(0.2, Math.PI / 2, 0); hand.visible = false; hand.userData.keep = true; }
    limbs.push(arm);
  }
  return hand;
}
const trimColor = look => look.topStyle === 'jersey' ? (look.top === '#24325f' ? '#f26a2e' : look.top === '#f26a2e' ? '#24325f' : isLight(look.top) ? '#e0577f' : '#ffffff') : shade(look.top, 0.85);
const topMaterial = look => look.topStyle === 'stripes' ? fabric('stripes', look.top) : look.topStyle === 'jersey' ? fabric('jersey', look.top)
  : look.topStyle === 'sweater' ? fabric('knit', look.top) : look.topStyle === 'varsity' ? fabric('varsity', look.top)
  : look.topStyle === 'raincoat' ? m(look.top, 0.22, { metalness: 0.05 }) : m(look.top, 0.85);
const accentOf = hex => (new THREE.Color(hex).getHSL({}).h > 0.9 || new THREE.Color(hex).getHSL({}).h < 0.05) && !isLight(hex) ? '#ffd166' : '#e8455a';

function buildTorso(model, look) {
  const boy = look.body === 'boy', topMat = topMaterial(look), skin = m(look.skin, 0.6);
  const pants = m(look.bottomsColor, 0.85);
  // Hips under the shirt (bare legs under a skirt or dress still get hips in the skirt colour).
  const skirt = SKIRTS.includes(look.bottoms) && look.topStyle !== 'dress';
  if (look.topStyle !== 'dress' && !skirt) add(hipsGeo, pants, model);
  if (skirt && look.bottoms === 'skirt') add(skirtGeo(false), m(look.bottomsColor, 0.85), model);
  if (skirt && look.bottoms === 'plaid') { add(skirtGeo(false), fabric('plaid', look.bottomsColor), model); add(cached('plaidBand', () => new THREE.TorusGeometry(0.31, 0.035, 8, 32).rotateX(Math.PI / 2)), m(shade(look.bottomsColor, 0.6), 0.8), model, 0, 1.0, 0, 1, 1, 0.8); }
  if (skirt && look.bottoms === 'tutu') buildTutu(model, look);
  if (look.topStyle === 'dress') add(skirtGeo(true), topMat, model);
  add(torsoGeo(boy), topMat, model);
  add(cylGeo, skin, model, 0, 1.92, 0, 0.21, 0.2, 0.2);                          // neck
  const neckRing = add(cached('neckRing', () => new THREE.TorusGeometry(0.135, 0.03, 8, 24).rotateX(Math.PI / 2)), m(trimColor(look), 0.8), model, 0, 1.845, 0, 1, 1, 0.85);
  neckRing.castShadow = false;
  switch (look.topStyle) {
    case 'polo': {
      for (const sx of [-1, 1]) { const f = sph(model, sx * 0.08, 1.82, 0.13, 0.1, 0.03, 0.07, m(trimColor(look), 0.8)); f.rotation.set(0.6, 0, -sx * 0.5); }
      for (const y of [1.74, 1.66]) sph(model, 0, y, 0.255, 0.018, 0.018, 0.01, m('#ffffff', 0.4));
      break;
    }
    case 'hoodie': {
      // The hood rests behind the head: a soft shell with a rolled rim.
      const hoodMat = m(look.top, 0.85, { side: THREE.DoubleSide });
      // (three.js spheres put phi = 1.5π at -z, i.e. behind the character.)
      add(cached('hoodDown', () => new THREE.SphereGeometry(1, 32, 16, Math.PI * 1.1, Math.PI * 0.8, 0.1, Math.PI * 0.62)), hoodMat, model, 0, 2.0, -0.28, 0.6, 0.64, 0.52);
      add(cached('hoodLining', () => new THREE.SphereGeometry(1, 32, 16, Math.PI * 1.1, Math.PI * 0.8, 0.1, Math.PI * 0.62)), m(shade(look.top, 0.72), 0.9, { side: THREE.BackSide }), model, 0, 2.0, -0.28, 0.58, 0.62, 0.5);
      sph(model, 0, 1.14, 0.25, 0.19, 0.1, 0.02, m(shade(look.top, 0.9), 0.85));  // pocket
      for (const sx of [-1, 1]) {
        add(tube(`string${sx}`, [V(sx * 0.06, 1.81, 0.19), V(sx * 0.065, 1.7, 0.255), V(sx * 0.07, 1.56, 0.272)], { r0: 0.012, r1: 0.012, radial: 6, segs: 6 }), m('#ffffff', 0.7), model);
        sph(model, sx * 0.07, 1.55, 0.275, 0.02, 0.03, 0.02, m('#ffffff', 0.7));
      }
      break;
    }
    case 'dress': {
      for (const sx of [-1, 1]) { const c = sph(model, sx * 0.08, 1.82, 0.14, 0.1, 0.03, 0.075, m('#ffffff', 0.8)); c.rotation.set(0.55, 0, -sx * 0.35); }
      add(cached('sash', () => new THREE.TorusGeometry(0.32, 0.035, 8, 32).rotateX(Math.PI / 2)), m('#ffffff', 0.8), model, 0, 1.06, 0, 1, 1, 0.8);
      break;
    }
    case 'sweater': {
      add(cached('turtleneck', () => new THREE.TorusGeometry(0.16, 0.07, 10, 28).rotateX(Math.PI / 2)), m(shade(look.top, 0.9), 0.95), model, 0, 1.87, 0, 1, 1.2, 0.9);
      add(cached('knitHem', () => new THREE.TorusGeometry(0.31, 0.05, 8, 32).rotateX(Math.PI / 2)), m(shade(look.top, 0.88), 0.95), model, 0, 0.94, 0, 1, 1, 0.8);
      break;
    }
    case 'raincoat': {
      // A shiny slicker that flares past the hips, with big buttons and a turned-up collar.
      const slick = m(look.top, 0.22, { metalness: 0.05, side: THREE.DoubleSide });
      add(cached('coatSkirt', () => { const g = new THREE.CylinderGeometry(0.33, 0.47, 0.5, 36, 1, true); g.translate(0, 0.8, 0); g.scale(1, 1, 0.82); return g; }), slick, model);
      add(cached('coatHem', () => new THREE.TorusGeometry(0.47, 0.03, 8, 36).rotateX(Math.PI / 2)), m(shade(look.top, 0.82), 0.3), model, 0, 0.55, 0, 1, 1, 0.82);
      for (let k = 0; k < 4; k++) sph(model, 0.06, 1.62 - k * 0.24, 0.28 - (k > 2 ? -0.06 : 0), 0.045, 0.045, 0.02, m('#fff3e0', 0.4));
      cube(model, 0, 1.15, 0.27, 0.025, 0.95, 0.02, m(shade(look.top, 0.8), 0.3), false);
      for (const sx of [-1, 1]) { const col = sph(model, sx * 0.13, 1.84, 0.08, 0.16, 0.08, 0.13, m(shade(look.top, 0.9), 0.25)); col.rotation.set(0.3, 0, -sx * 0.6); }
      break;
    }
    case 'chefCoat': {
      // Double-breasted with two rows of buttons, a stand-up collar and a neckerchief.
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) sph(model, sx * 0.12, 1.55 - k * 0.2, 0.275, 0.032, 0.032, 0.018, m(isLight(look.top) ? '#3a2a2a' : '#fff3e0', 0.4));
      add(cached('chefCollar', () => new THREE.CylinderGeometry(0.16, 0.18, 0.1, 24, 1, true)), m(shade(look.top, 0.92), 0.8, { side: THREE.DoubleSide }), model, 0, 1.88, 0, 1, 1, 0.9);
      const tie = m(accentOf(look.top), 0.7);
      sph(model, 0, 1.8, 0.17, 0.09, 0.07, 0.05, tie);
      const flap = add(coneGeo, tie, model, 0, 1.7, 0.2, 0.08, 0.16, 0.03); flap.rotation.x = Math.PI;
      break;
    }
    case 'sailor': {
      // A big square sailor collar over the back with stripes, and a knotted scarf at the front.
      const col = m(sailorCollar(look), 0.8, { side: THREE.DoubleSide }), stripe = m('#ffffff', 0.7);
      cube(model, 0, 1.66, -0.25, 0.62, 0.36, 0.03, col); cube(model, 0, 1.52, -0.265, 0.56, 0.03, 0.01, stripe, false); cube(model, 0, 1.56, -0.265, 0.56, 0.015, 0.01, stripe, false);
      for (const sx of [-1, 1]) { const lap = cube(model, sx * 0.15, 1.7, 0.2, 0.22, 0.3, 0.03, col); lap.rotation.set(-0.35, sx * 0.35, sx * 0.55); }
      const scarf = m(accentOf(sailorCollar(look)), 0.6);
      sph(model, 0, 1.6, 0.28, 0.06, 0.05, 0.04, scarf);
      for (const sx of [-1, 1]) { const end = add(coneGeo, scarf, model, sx * 0.05, 1.5, 0.29, 0.05, 0.16, 0.02); end.rotation.set(Math.PI, 0, sx * 0.3); }
      break;
    }
    case 'varsity': {
      // A letterman jacket: striped ribbing at the collar and waist, snaps down the front.
      const rib = m('#fff3e0', 0.9), band = m(look.top, 0.9);
      add(cached('varsityHem', () => new THREE.TorusGeometry(0.31, 0.05, 8, 32).rotateX(Math.PI / 2)), band, model, 0, 0.95, 0, 1, 1, 0.8);
      add(cached('varsityHem2', () => new THREE.TorusGeometry(0.312, 0.014, 6, 32).rotateX(Math.PI / 2)), rib, model, 0, 0.95, 0, 1, 1, 0.8);
      add(cached('varsityNeck', () => new THREE.TorusGeometry(0.15, 0.045, 8, 28).rotateX(Math.PI / 2)), band, model, 0, 1.85, 0, 1, 1, 0.86);
      for (let k = 0; k < 4; k++) sph(model, 0, 1.6 - k * 0.18, 0.278, 0.025, 0.025, 0.015, m('#e5ad55', 0.35, { metalness: 0.5 }));
      break;
    }
    case 'hero': {
      // Superhero: a star on the chest and a flowing cape.
      const accent = accentOf(look.top), capeMat = m(accent, 0.6, { side: THREE.DoubleSide });
      add(cached('heroStar', () => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.055 : 0.13; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const g = new THREE.ShapeGeometry(sh); g.translate(0, 1.42, 0.285); return g; }), m('#ffd166', 0.4, { side: THREE.DoubleSide }), model);
      add(cached('cape', () => {
        const g = new THREE.CylinderGeometry(0.34, 0.78, 1.45, 28, 8, true, Math.PI * 0.55, Math.PI * 0.9), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), drop = (0.725 - y) / 1.45; p.setZ(i, p.getZ(i) - drop * 0.25 + Math.sin(x * 9) * 0.04 * drop); }
        g.computeVertexNormals(); g.translate(0, 1.1, -0.04); return g;
      }), capeMat, model);
      for (const sx of [-1, 1]) sph(model, sx * 0.2, 1.8, 0.13, 0.05, 0.05, 0.03, m('#ffd166', 0.3, { metalness: 0.4 }));
      add(cached('heroBelt', () => new THREE.TorusGeometry(0.3, 0.035, 8, 32).rotateX(Math.PI / 2)), m('#ffd166', 0.4), model, 0, 1.0, 0, 1, 1, 0.8);
      break;
    }
    default:
  }
  if (look.bottoms === 'overalls' && look.topStyle !== 'dress') buildBib(model, pants, look.bottomsColor, false);
  if (look.apron === 'apron') buildApron(model, look);
}
const sailorCollar = look => (isLight(look.top) ? '#24325f' : '#ffffff');
// A ballet tutu: layers of stiff, frilly tulle in lighter and lighter shades.
function buildTutu(model, look) {
  add(hipsGeo, m(look.bottomsColor, 0.6), model);
  [[0.0, 0.62, 0.86], [0.18, 0.58, 0.9], [0.36, 0.52, 0.93]].forEach(([t, r, y], i) => {
    const tulle = m(tint(look.bottomsColor, t), 0.9, { transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    add(cached(`tutu${i}`, () => {
      const g = new THREE.CylinderGeometry(0.28, r, 0.16, 56, 1, true), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const a = Math.atan2(p.getZ(k), p.getX(k)); p.setY(k, p.getY(k) + Math.sin(a * 14) * 0.03); }
      g.computeVertexNormals(); g.translate(0, y, 0); g.scale(1, 1, 0.85); return g;
    }), tulle, model);
  });
  add(cached('tutuBand', () => new THREE.TorusGeometry(0.29, 0.04, 8, 32).rotateX(Math.PI / 2)), m(shade(look.bottomsColor, 0.9), 0.6), model, 0, 0.98, 0, 1, 1, 0.8);
}
// A bib on the chest with straps over the shoulders (overalls, and the apron's top).
function buildBib(model, material, color, apron) {
  add(panelGeo(`bib|${apron}`, 0.345, 0.34, 1.02, 1.46, 1.35), material, model, 0, 0, 0, 1.06, 1, 1.06);
  for (const sx of [-1, 1]) {
    add(tube(`strap${apron}${sx}`, [V(sx * 0.16, 1.45, 0.25), V(sx * 0.2, 1.68, 0.2), V(sx * 0.21, 1.79, 0), V(sx * 0.18, 1.6, -0.27), V(sx * 0.1, 1.3, -0.29)], { r0: 0.03, r1: 0.03, flat: 0.35, radial: 8, segs: 14, hint: V(0, 0, 1) }), material, model);
    if (!apron) sph(model, sx * 0.15, 1.44, 0.29, 0.03, 0.03, 0.015, m('#e5ad55', 0.35, { metalness: 0.5 }));
  }
  if (!apron) sph(model, 0, 1.26, 0.29, 0.1, 0.07, 0.012, m(shade(color, 0.85), 0.85)); // bib pocket
}
function buildApron(model, look) {
  const a = m(look.apronColor, 0.75, { side: THREE.DoubleSide }), white = m('#ffffff', 0.8);
  buildBib(model, a, look.apronColor, true);
  add(panelGeo('apronSkirt', 0.34, 0.5, 0.62, 1.08, 2.2), a, model, 0, 0, 0, 1.08, 1, 1.08);
  add(panelGeo('apronHem', 0.505, 0.51, 0.6, 0.65, 2.2), white, model, 0, 0, 0, 1.08, 1, 1.08);
  add(cached('apronBand', () => new THREE.TorusGeometry(0.33, 0.03, 8, 32).rotateX(Math.PI / 2)), white, model, 0, 1.08, 0, 1.06, 1, 0.86);
  sph(model, 0, 0.86, 0.36, 0.14, 0.1, 0.02, m(shade(look.apronColor, 0.85), 0.8));  // pocket
  // Cupcake emblem on the bib.
  const cc = new THREE.Group(); cc.position.set(0, 1.28, 0.295); model.add(cc);
  add(cached('cupcakeCup', () => new THREE.CylinderGeometry(0.075, 0.055, 0.08, 14)), m('#f5c46a', 0.6), cc, 0, -0.03, 0, 1, 1, 0.3);
  sph(cc, 0, 0.035, 0, 0.09, 0.06, 0.025, m('#fff3f6', 0.6));
  sph(cc, 0, 0.09, 0.005, 0.025, 0.025, 0.018, m('#d4544c', 0.5));
}

// ---------------------------------------------------------------------------
// Head: skin, painted face, ears, hair and accessory.
// ---------------------------------------------------------------------------
const headGeo = cached('head', () => {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // soft chibi cheeks: a touch fuller low on the face
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cheek = 1 + 0.04 * Math.max(0, -y) * Math.max(0, z);
    p.setXYZ(i, x * HR.x * cheek, y * HR.y, z * HR.z);
  }
  g.computeVertexNormals();
  return g;
});
// The crown of each snug hat as an ellipsoid (centre, radii) and the height of its brim.
const HAT_SHELL = {
  horseCap: { c: V(0, -0.04, -0.02), r: V(HR.x * 1.2, HR.y * 1.16, HR.z * 1.2), brim: 0.08 },
  beanie: { c: V(0, 0.03, -0.01), r: V(HR.x * 1.2, HR.y * 1.24, HR.z * 1.2), brim: 0.16 },
  propellerCap: { c: V(0, 0.03, -0.01), r: V(HR.x * 1.2, HR.y * 1.24, HR.z * 1.2), brim: 0.16 },
  wizardHat: { c: V(0, 0.0, -0.01), r: V(HR.x * 1.16, HR.y * 1.2, HR.z * 1.16), brim: 0.32 },
};
// Hair under a hat: anything above the brim is pressed in beneath the crown, so the hair
// comes out from under the hat instead of poking through it.
const tuckCache = new Map();
function tuckUnderHat(geo, hatId) {
  const shell = HAT_SHELL[hatId]; if (!shell) return geo;
  const key = `${geo.uuid}|${hatId}`;
  if (tuckCache.has(key)) return tuckCache.get(key);
  const g = geo.clone(), p = g.attributes.position, { c, r, brim } = shell, inside = 0.94;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - c.x, dy = p.getY(i) - c.y, dz = p.getZ(i) - c.z;
    const k = Math.hypot(dx / r.x, dy / r.y, dz / r.z);
    if (k <= inside) continue;
    const w = THREE.MathUtils.smoothstep(p.getY(i), brim - 0.16, brim + 0.02); // fades out below the brim
    const f = THREE.MathUtils.lerp(1, inside / k, w);
    p.setXYZ(i, c.x + dx * f, c.y + dy * f, c.z + dz * f);
  }
  g.computeVertexNormals();
  tuckCache.set(key, g);
  return g;
}
function buildHair(head, look) {
  const hat = HATS.includes(look.accessory);
  const tones = { a: m(look.hairColor, 0.48), b: m(tint(look.hairColor, 0.09), 0.45), c: m(shade(look.hairColor, 0.8), 0.5), tie: m(look.accessoryColor, 0.5) };
  for (const p of hairParts(look.hair)) {
    if (hat && p.top) continue;
    add(hat ? tuckUnderHat(p.geo, look.accessory) : p.geo, tones[p.tone], head);
  }
}

// An original fiery horse-head emblem for the ball cap: a sleek head facing right with a
// mane of flame-like locks streaming back, in the spirit of a team crest.
const horseShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.2, 0);                                         // back of the neck, flaring out
  s.lineTo(0.58, 0);                                        // base of the neck
  s.bezierCurveTo(0.53, 0.14, 0.56, 0.26, 0.66, 0.3);       // throat to jaw
  s.quadraticCurveTo(0.78, 0.27, 0.86, 0.3);                // under the jaw
  s.quadraticCurveTo(0.92, 0.31, 0.95, 0.36);               // chin
  s.lineTo(0.9, 0.39);                                      // mouth
  s.quadraticCurveTo(0.98, 0.4, 1.0, 0.47);                 // upper lip
  s.quadraticCurveTo(1.0, 0.55, 0.93, 0.58);                // nose
  s.bezierCurveTo(0.85, 0.62, 0.76, 0.72, 0.68, 0.8);       // nose bridge
  s.quadraticCurveTo(0.63, 0.86, 0.64, 0.92);               // brow
  s.lineTo(0.62, 1.06);                                     // ear tip
  s.quadraticCurveTo(0.54, 0.98, 0.5, 0.88);                // back of the ear
  s.bezierCurveTo(0.4, 0.78, 0.28, 0.48, 0.2, 0);           // back of the neck
  return s;
})();
const maneShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.5, 0.9);
  s.quadraticCurveTo(0.3, 1.02, 0.04, 0.96);   // flame 1
  s.quadraticCurveTo(0.24, 0.88, 0.3, 0.78);
  s.quadraticCurveTo(0.14, 0.78, -0.04, 0.66); // flame 2
  s.quadraticCurveTo(0.16, 0.62, 0.24, 0.56);
  s.quadraticCurveTo(0.1, 0.5, -0.02, 0.36);   // flame 3
  s.quadraticCurveTo(0.12, 0.34, 0.2, 0.28);
  s.quadraticCurveTo(0.1, 0.2, 0.06, 0.06);    // flame 4
  s.quadraticCurveTo(0.16, 0.1, 0.24, 0.1);
  s.bezierCurveTo(0.3, 0.42, 0.37, 0.7, 0.5, 0.9);
  return s;
})();
// A fierce almond eye, slanting down toward the nose.
const eyeShape = (() => { const s = new THREE.Shape(); s.moveTo(0.56, 0.75); s.quadraticCurveTo(0.66, 0.63, 0.75, 0.7); s.quadraticCurveTo(0.66, 0.8, 0.56, 0.75); return s; })();
const dotShape = (x, y, rx, ry) => { const s = new THREE.Shape(); s.absellipse(x, y, rx, ry, 0, Math.PI * 2); return s; };
// Wrap a flat emblem layer onto the cap's crown so it lies flush like embroidery.
// u/v are the emblem's own units; `lift` raises the layer just above the fabric.
const LOGO = { size: 0.4, theta: 0.9, ox: -0.5, oy: -0.52 };
// Split triangles across their longest edge until no edge is longer than `max`.
function subdivide(g, max) {
  const src = g.attributes.position.array, stack = [], out = [];
  for (let t = 0; t < src.length; t += 9) stack.push([[src[t], src[t + 1]], [src[t + 3], src[t + 4]], [src[t + 6], src[t + 7]]]);
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  while (stack.length) {
    const [a, b, c] = stack.pop(), e = [d(a, b), d(b, c), d(c, a)], i = e.indexOf(Math.max(...e));
    if (e[i] <= max) { out.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], 0); continue; }
    const [p, q, r] = i === 0 ? [a, b, c] : i === 1 ? [b, c, a] : [c, a, b], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    stack.push([p, mid, r], [mid, q, r]);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return geo;
}
// Push a polygon's points outward by d (for the border round the emblem).
function offsetPolygon(pts, d) {
  if (THREE.ShapeUtils.isClockWise(pts)) pts = [...pts].reverse();
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const e1 = new THREE.Vector2(p1.x - p0.x, p1.y - p0.y).normalize(), e2 = new THREE.Vector2(p2.x - p1.x, p2.y - p1.y).normalize();
    const nrm = new THREE.Vector2(e1.y + e2.y, -(e1.x + e2.x)); // outward for counter-clockwise points
    const l = nrm.length() || 1; nrm.divideScalar(l);
    const k = Math.min(2.5, 1 / Math.max(0.3, nrm.dot(new THREE.Vector2(e1.y, -e1.x))));
    out.push(new THREE.Vector2(p1.x + nrm.x * d * k, p1.y + nrm.y * d * k));
  }
  return out;
}
function stitchedLayer(key, shape, outline, lift, border = 0.045) {
  return cached(`logo|${key}`, () => {
    // Flat layer, split into small triangles so it can bend over the crown without dipping under it.
    // An outline layer is the shape grown outward by `border`, for the stitched edge.
    const flat = outline ? new THREE.ShapeGeometry(new THREE.Shape(offsetPolygon(shape.getPoints(16), border)), 1) : new THREE.ShapeGeometry(shape, 16);
    const g = subdivide(flat.toNonIndexed(), 0.1);
    const p = g.attributes.position, { c, r } = HAT_SHELL.horseCap, n = V(0, 0, 0);
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + LOGO.ox) * LOGO.size, v = (p.getY(i) + LOGO.oy) * LOGO.size;
      const theta = LOGO.theta - v / r.y, phi = u / (r.x * Math.sin(LOGO.theta));
      const x = r.x * Math.sin(theta) * Math.sin(phi), y = r.y * Math.cos(theta), z = r.z * Math.sin(theta) * Math.cos(phi);
      n.set(x / (r.x * r.x), y / (r.y * r.y), z / (r.z * r.z)).normalize();
      const out = lift;
      p.setXYZ(i, c.x + x + n.x * out, c.y + y + n.y * out, c.z + z + n.z * out);
    }
    g.computeVertexNormals();
    return g;
  });
}
// Embroidery thread: fine diagonal satin-stitch lines over the emblem colours.
let threadTex = null;
const threadMats = new Map();
function threadMat(color) {
  if (!threadTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = 3;
    for (let k = -64; k < 128; k += 8) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 64, 64); x.stroke(); }
    threadTex = new THREE.CanvasTexture(cv); threadTex.wrapS = threadTex.wrapT = THREE.RepeatWrapping; threadTex.repeat.set(9, 9); threadTex.colorSpace = THREE.SRGBColorSpace;
  }
  // Drawn like a decal: each layer is painted over the cap in order (renderOrder) and doesn't
  // write depth, so the layers never fight each other; the cap's depth still hides it from behind.
  if (!threadMats.has(color)) threadMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.62, map: threadTex, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
  return threadMats.get(color);
}
function buildHorseCap(head, look) {
  const capColor = look.accessoryColor, cap = m(capColor, 0.75);
  // Team colours: an orange horse with a navy mane on a navy cap; navy and orange on any other.
  const navy = capColor === '#24325f';
  const horseColor = navy ? '#f26a2e' : '#24325f', maneColor = navy ? '#1a2547' : '#f26a2e', edge = '#ffffff';
  const crown = cached('capCrown', () => { const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, 1.42); g.scale(HR.x * 1.2, HR.y * 1.16, HR.z * 1.2); return g; });
  add(crown, cap, head, 0, -0.04, -0.02);
  // Six stitched panel seams running up to the button.
  const seam = m(shade(capColor, 0.78), 0.8);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + Math.PI / 6;
    const g = cached(`capSeam${k}`, () => {
      const { c, r } = HAT_SHELL.horseCap, pts = [];
      for (let j = 0; j <= 12; j++) { const th = 0.06 + j / 12 * 1.3; pts.push(V(c.x + r.x * 1.004 * Math.sin(th) * Math.sin(a), c.y + r.y * 1.004 * Math.cos(th), c.z + r.z * 1.004 * Math.sin(th) * Math.cos(a))); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 4, false);
    });
    add(g, seam, head).castShadow = false;
  }
  // Seams and the top button.
  sph(head, 0, HR.y * 1.16 - 0.03, -0.02, 0.06, 0.04, 0.06, m(shade(capColor, 0.85), 0.7));
  // Curved bill.
  const bill = cached('capBill', () => {
    const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.5, 0.58, 0, 0.62); s.quadraticCurveTo(0.5, 0.58, 0.5, 0); s.quadraticCurveTo(0, 0.12, -0.5, 0);
    const g = extrude(s, 0.035, 0.012); g.rotateX(Math.PI / 2); // flat, pointing +z
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) - 0.18 * x * x - 0.05 * z * z * 0); }
    g.computeVertexNormals();
    return g;
  });
  const b = add(bill, cap, head, 0, 0.17, 0.5); b.rotation.x = 0.1;
  // The horse emblem, embroidered flat onto the front panel: a white border, the head,
  // the flaming mane, then the eye and nostril on top.
  const layers = [
    [stitchedLayer('edgeHead', horseShape, true, 0.002), edge],
    [stitchedLayer('edgeMane', maneShape, true, 0.002), edge],
    [stitchedLayer('head', horseShape, false, 0.004), horseColor],
    [stitchedLayer('maneLine', maneShape, true, 0.005, 0.022), edge],
    [stitchedLayer('mane', maneShape, false, 0.006), maneColor],
    [stitchedLayer('eye', eyeShape, false, 0.008), '#ffffff'],
    [stitchedLayer('pupil', dotShape(0.68, 0.71, 0.02, 0.022), false, 0.01), '#1d1a2e'],
    [stitchedLayer('nostril', dotShape(0.955, 0.5, 0.022, 0.016), false, 0.008), shade(horseColor, 0.55)],
  ];
  layers.forEach(([g, color], i) => { const o = add(g, threadMat(color), head); o.castShadow = false; o.receiveShadow = true; o.renderOrder = 1 + i; });
}
function buildAccessory(head, look) {
  const c = m(look.accessoryColor, 0.5), cd = m(shade(look.accessoryColor, 0.8), 0.5);
  switch (look.accessory) {
    case 'bow': {
      const g = new THREE.Group();
      if (look.hair === 'ponytail') { g.position.set(PONYTAIL_TIE.x, PONYTAIL_TIE.y + 0.1, PONYTAIL_TIE.z - 0.02); g.rotation.set(-0.6, 0, 0); }
      else { g.position.set(0.44, 0.52, 0.14); g.rotation.set(0, 0.35, -0.4); }
      head.add(g);
      for (const sx of [-1, 1]) {
        const loop = add(tube(`bowLoop${sx}`, [V(0, 0, 0), V(sx * 0.14, 0.11, 0), V(sx * 0.26, 0.06, 0), V(sx * 0.25, -0.08, 0), V(sx * 0.12, -0.07, 0), V(0, 0, 0)], { r0: 0.06, r1: 0.06, flat: 0.45, segs: 20, radial: 10, hint: V(0, 0, 1) }), c, g);
        loop.scale.setScalar(1);
        const t = add(tube(`bowTail${sx}`, [V(0, -0.02, 0), V(sx * 0.06, -0.12, 0.01), V(sx * 0.09, -0.22, 0.02)], { r0: 0.04, r1: 0.035, flat: 0.35, radial: 8, hint: V(0, 0, 1) }), cd, g);
        t.castShadow = false;
      }
      sph(g, 0, 0, 0.01, 0.06, 0.06, 0.05, cd);
      break;
    }
    case 'chefHat': {
      const w = m('#ffffff', 0.85);
      add(cylGeo, w, head, 0, 0.66, -0.02, 1.02, 0.32, 1.0);
      for (const [x, z] of [[-0.22, 0], [0.22, 0], [0, -0.2], [0, 0.18]]) sph(head, x, 0.96, z - 0.02, 0.32, 0.26, 0.32, w);
      sph(head, 0, 1.06, -0.02, 0.32, 0.24, 0.32, w);
      add(cylGeo, c, head, 0, 0.54, -0.02, 1.04, 0.07, 1.02);
      break;
    }
    case 'horseCap': buildHorseCap(head, look); break;
    case 'beanie': {
      const crown = cached('beanie', () => { const g = new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, 1.3); g.scale(HR.x * 1.2, HR.y * 1.24, HR.z * 1.2); return g; });
      add(crown, m(look.accessoryColor, 0.95), head, 0, 0.03, -0.01);
      const cuff = add(cached('beanieCuff', () => new THREE.TorusGeometry(1, 0.11, 10, 40).rotateX(Math.PI / 2)), cd, head, 0, 0.22, -0.01, HR.x * 1.17, 1, HR.z * 1.17);
      cuff.rotation.x = -0.12;
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; sph(head, Math.cos(a) * 0.08, 0.92 + (k % 2) * 0.04, Math.sin(a) * 0.08, 0.1, 0.1, 0.1, m(tint(look.accessoryColor, 0.45), 0.95)); }
      sph(head, 0, 0.97, 0, 0.12, 0.11, 0.12, m(tint(look.accessoryColor, 0.45), 0.95));
      break;
    }
    case 'headband': {
      const hb = add(arcGeo, c, head, 0, 0.04, 0.1, HR.x * 1.1, HR.y * 1.12, 1); hb.scale.set(HR.x * 1.1, HR.y * 1.14, 1.3);
      sph(head, 0.34, 0.66, 0.22, 0.1, 0.1, 0.1, c);
      break;
    }
    case 'glasses': {
      const f = m('#3a2a2a', 0.4);
      for (const sx of [-1, 1]) { add(ringGeo, f, head, sx * 0.245, -0.035, 0.665, 0.165, 0.18, 0.165); add(cylGeo, m('#dff3ff', 0.1, { transparent: true, opacity: 0.22 }), head, sx * 0.245, -0.035, 0.655, 0.31, 0.01, 0.34).rotation.x = Math.PI / 2; }
      cube(head, 0, 0.0, 0.69, 0.12, 0.025, 0.02, f, false);
      for (const sx of [-1, 1]) cube(head, sx * 0.47, 0.0, 0.38, 0.02, 0.025, 0.5, f, false).rotation.y = sx * 0.45;
      break;
    }
    case 'flower': {
      const g = new THREE.Group(); g.position.set(-0.47, 0.44, 0.34); g.rotation.set(0.3, -0.5, 0.2); head.add(g);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; sph(g, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, 0.085, 0.085, 0.03, c); }
      sph(g, 0, 0, 0.02, 0.05, 0.05, 0.03, m('#ffd166'));
      break;
    }
    case 'crown': { // a little gold crown with gems in your colour
      const gold = m('#f2c14e', 0.28, { metalness: 0.65 }), gem = m(look.accessoryColor, 0.15, { emissive: look.accessoryColor, emissiveIntensity: 0.25 });
      const g = new THREE.Group(); g.position.set(0, 0.74, -0.04); g.rotation.set(-0.12, 0, 0.08); head.add(g);
      add(cached('crownBand', () => new THREE.CylinderGeometry(0.34, 0.31, 0.16, 32, 1, true)), m('#f2c14e', 0.28, { metalness: 0.65, side: THREE.DoubleSide }), g);
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2;
        add(coneGeo, gold, g, Math.sin(a) * 0.33, 0.16, Math.cos(a) * 0.33, 0.07, 0.18, 0.07);
        sph(g, Math.sin(a) * 0.335, 0.27, Math.cos(a) * 0.335, 0.035, 0.035, 0.035, gold);
        sph(g, Math.sin(a + 0.63) * 0.34, 0.0, Math.cos(a + 0.63) * 0.34, 0.045, 0.045, 0.03, gem);
      }
      break;
    }
    case 'headphones': { // big cushy headphones with a padded band
      const band = m(look.accessoryColor, 0.45), pad = m(shade(look.accessoryColor, 0.6), 0.9), silver = m('#d7dde2', 0.3, { metalness: 0.6 });
      add(cached('phoneBand', () => new THREE.TorusGeometry(1, 0.06, 10, 32, Math.PI)), band, head, 0, 0.0, -0.04, 0.8, 0.86, 1.4);
      for (const sx of [-1, 1]) {
        const cup = add(cylGeo, band, head, sx * 0.76, -0.02, -0.04, 0.42, 0.18, 0.42); cup.rotation.z = Math.PI / 2;
        const cush = add(cylGeo, pad, head, sx * 0.68, -0.02, -0.04, 0.38, 0.08, 0.38); cush.rotation.z = Math.PI / 2;
        const ring = add(ringGeo, silver, head, sx * 0.86, -0.02, -0.04, 0.12, 0.12, 0.12); ring.rotation.y = Math.PI / 2;
      }
      break;
    }
    case 'catEars': { // a headband with two pointy cat ears
      const band = m(look.accessoryColor, 0.5), inner = m('#ffb3c6', 0.7);
      const hb = add(arcGeo, band, head, 0, 0.04, 0.05); hb.scale.set(HR.x * 1.1, HR.y * 1.14, 1.3);
      for (const sx of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(sx * 0.36, 0.66, 0.0); g.rotation.set(-0.15, 0, -sx * 0.35); head.add(g);
        add(coneGeo, band, g, 0, 0.12, 0, 0.16, 0.3, 0.07);
        add(coneGeo, inner, g, 0, 0.1, 0.045, 0.1, 0.2, 0.02);
      }
      break;
    }
    case 'heartShades': { // heart-shaped sunglasses
      const frame = m(look.accessoryColor, 0.35), lens = m(shade(look.accessoryColor, 0.55), 0.1, { transparent: true, opacity: 0.75 });
      const heart = cached('heartLens', () => { const h = new THREE.Shape(); h.moveTo(0, -0.14); h.bezierCurveTo(-0.08, -0.06, -0.2, 0.0, -0.17, 0.09); h.bezierCurveTo(-0.15, 0.16, -0.04, 0.17, 0, 0.08); h.bezierCurveTo(0.04, 0.17, 0.15, 0.16, 0.17, 0.09); h.bezierCurveTo(0.2, 0.0, 0.08, -0.06, 0, -0.14); return new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 12 }); });
      for (const sx of [-1, 1]) { add(heart, frame, head, sx * 0.245, -0.02, 0.65, 1.12, 1.12, 1); add(heart, lens, head, sx * 0.245, -0.02, 0.67, 0.92, 0.92, 1); }
      cube(head, 0, 0.02, 0.69, 0.12, 0.03, 0.02, frame, false);
      for (const sx of [-1, 1]) cube(head, sx * 0.47, 0.02, 0.38, 0.025, 0.03, 0.5, frame, false).rotation.y = sx * 0.45;
      break;
    }
    case 'wizardHat': { // a tall starry wizard hat with a floppy tip
      const felt = m(look.accessoryColor, 0.85), star = m('#ffd166', 0.3, { emissive: '#ffd166', emissiveIntensity: 0.35 });
      add(cylGeo, felt, head, 0, 0.36, -0.01, 2.0, 0.04, 1.9);                                         // brim
      add(cached('wizCone', () => new THREE.ConeGeometry(0.6, 1.5, 32, 1, true)), m(look.accessoryColor, 0.85, { side: THREE.DoubleSide }), head, 0, 1.12, -0.04);
      const tip = add(coneGeo, felt, head, 0.16, 1.92, -0.14, 0.12, 0.42, 0.12); tip.rotation.set(-0.5, 0, -0.9);
      sph(head, 0.34, 1.98, -0.24, 0.07, 0.07, 0.07, star);
      add(cached('wizBand', () => new THREE.CylinderGeometry(0.56, 0.6, 0.12, 32, 1, true)), m('#ffd166', 0.4, { side: THREE.DoubleSide }), head, 0, 0.45, -0.02);
      for (const [x, y, z] of [[0.2, 0.8, 0.45], [-0.22, 1.1, 0.34], [0.06, 1.42, 0.2], [-0.35, 0.68, 0.45], [0.18, 1.2, 0.3]]) add(cached('wizStar', () => new THREE.OctahedronGeometry(0.06)), star, head, x, y, z, 1, 1, 0.5);
      break;
    }
    case 'propellerCap': { // a striped beanie cap with a propeller on top (it spins when you walk)
      const crown = cached('propCap', () => { const g = new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, 1.3); g.scale(HR.x * 1.2, HR.y * 1.24, HR.z * 1.2); return g; });
      add(crown, m(look.accessoryColor, 0.6), head, 0, 0.03, -0.01);
      for (let k = 0; k < 4; k++) add(cached(`propPanel${k}`, () => { const g = new THREE.SphereGeometry(1.005, 10, 18, k * Math.PI / 2, Math.PI / 4, 0, 1.3); g.scale(HR.x * 1.2, HR.y * 1.24, HR.z * 1.2); return g; }), m(['#ffd166', '#5b9bd5', '#7cc4a4', '#e0577f'][k], 0.6), head, 0, 0.03, -0.01);
      const visor = add(cylGeo, m(shade(look.accessoryColor, 0.8), 0.6), head, 0, 0.2, 0.62, 0.9, 0.04, 0.5); visor.rotation.x = 0.15;
      add(cylGeo, m('#d7dde2', 0.3, { metalness: 0.6 }), head, 0, 0.92, 0, 0.06, 0.16, 0.06);
      const prop = new THREE.Group(); prop.position.set(0, 1.0, 0); prop.userData.keep = true; prop.name = 'propeller'; head.add(prop);
      for (let k = 0; k < 3; k++) { const b = add(cylGeo, m(['#e8455a', '#ffd166', '#5b9bd5'][k], 0.4), prop, Math.cos(k * 2.094) * 0.2, 0, Math.sin(k * 2.094) * 0.2, 0.36, 0.02, 0.12); b.rotation.y = -k * 2.094; }
      sph(prop, 0, 0.02, 0, 0.05, 0.04, 0.05, m('#e8455a', 0.4));
      break;
    }
    case 'flowerCrown': { // a ring of little flowers and leaves
      const leaf = m('#6aa85a', 0.6), petals = [look.accessoryColor, '#ffffff', '#ffd166', '#f6a9bd', look.accessoryColor, '#c98bdb'];
      for (let k = 0; k < 11; k++) {
        const a = k / 11 * Math.PI * 2, g = new THREE.Group();
        g.position.set(Math.sin(a) * 0.62, 0.42 + Math.cos(a) * 0.05, Math.cos(a) * 0.6 - 0.04); g.lookAt(Math.sin(a) * 2, 1.4, Math.cos(a) * 2); head.add(g);
        const c = m(petals[k % petals.length], 0.6);
        for (let i = 0; i < 5; i++) { const pa = i / 5 * Math.PI * 2; sph(g, Math.cos(pa) * 0.085, Math.sin(pa) * 0.085, 0, 0.07, 0.07, 0.025, c); }
        sph(g, 0, 0, 0.02, 0.045, 0.045, 0.025, m('#ffd166', 0.5));
        const l = sph(head, Math.sin(a + 0.28) * 0.64, 0.4, Math.cos(a + 0.28) * 0.62 - 0.04, 0.06, 0.02, 0.1, leaf); l.rotation.y = a;
      }
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------------------
// Costumes: built over the normal body, leaving the face showing.
// ---------------------------------------------------------------------------
const hoodBack = new THREE.SphereGeometry(1, 40, 26, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.85);
const hoodGeo = hoodBack;
// Banana suit skin: yellow with faint ridges and a few freckles.
let bananaMat = null;
function bananaSkin() {
  if (bananaMat) return bananaMat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#e9c24a'); g.addColorStop(0.15, '#f8d855'); g.addColorStop(0.85, '#f8d855'); g.addColorStop(1, '#d9b23a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(200,150,30,.35)'; for (let i = 0; i < 5; i++) ctx.fillRect(i * 51.2 + 22, 0, 7, 512);
  ctx.fillStyle = 'rgba(120,80,30,.4)'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.ellipse((i * 83) % 256, (i * 151) % 512, 3 + (i % 3), 2, 0.5, 0, Math.PI * 2); ctx.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (bananaMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }));
}
// Banana suit: a tall shell open at the front (phi 0.75π..2.25π wraps the sides and back).
// The candy mascot's suit: a shiny wrapped sweet with a candy swirl.
let swirlMat = null;
function candySwirl() {
  if (swirlMat) return swirlMat;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff6fa'; ctx.fillRect(0, 0, 512, 256);
  const cols = ['#ff5f97', '#ff9ec0', '#ffd166'];
  for (let i = -8; i < 20; i++) { ctx.fillStyle = cols[((i % 3) + 3) % 3]; ctx.beginPath(); ctx.moveTo(i * 40, 0); ctx.lineTo(i * 40 + 22, 0); ctx.lineTo(i * 40 + 22 + 120, 256); ctx.lineTo(i * 40 + 120, 256); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc((i * 97) % 512, (i * 53) % 256, 3 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  swirlMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.22, metalness: 0.05 });
  return swirlMat;
}
function buildCostume(model, head, kind) {
  const H = 2.38; // head centre height
  switch (kind) {
    case 'candy': {
      const wrap = candySwirl(), foil = m('#ff7aa8', 0.25, { metalness: 0.35 }), gold = m('#ffd166', 0.3, { metalness: 0.4 });
      sph(model, 0, 1.42, 0, 0.98, 0.78, 0.82, wrap);                              // the round sweet
      mesh(hoodBack, wrap, model, 0, H + 0.02, -0.02, 0.92, 0.9, 0.86);            // hood in the same wrapper
      add(cached('candyFace', () => new THREE.TorusGeometry(0.66, 0.06, 10, 36)), gold, model, 0, H - 0.02, 0.32, 1, 1.02, 1);
      for (const sx of [-1, 1]) {                                                  // twisted wrapper ends
        const tw = add(coneGeo, foil, model, sx * 1.06, 1.42, 0, 0.16, 0.34, 0.16); tw.rotation.z = sx * Math.PI / 2;
        const fan = add(coneGeo, foil, model, sx * 1.42, 1.42, 0, 0.5, 0.5, 0.5); fan.rotation.z = sx * Math.PI / 2;
        const rim = add(cached('candyRim', () => new THREE.TorusGeometry(0.5, 0.05, 8, 24)), gold, model, sx * 1.67, 1.42, 0); rim.rotation.y = Math.PI / 2;
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; sph(model, sx * 1.68, 1.42 + Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.05, 0.12, 0.12, foil); }
      }
      // A big bow on top, and white gloves.
      for (const sx of [-1, 1]) { const l = sph(model, sx * 0.22, H + 0.78, 0, 0.2, 0.12, 0.1, foil); l.rotation.z = sx * 0.4; }
      sph(model, 0, H + 0.76, 0.02, 0.08, 0.08, 0.08, gold);
      break;
    }
    case 'bunny': {
      const fur = m('#f7f3f5', 0.9), pink = m('#f6a9bd', 0.7), white = m('#ffffff', 0.95);
      sph(model, 0, 1.36, -0.02, 0.54, 0.64, 0.47, fur);                         // plump, fuzzy suit
      sph(model, 0, 1.3, 0.24, 0.34, 0.46, 0.24, white);                          // belly patch
      mesh(hoodGeo, fur, model, 0, H + 0.02, -0.03, 0.93, 0.91, 0.87);            // hood
      add(cached('faceRim', () => new THREE.TorusGeometry(0.62, 0.075, 12, 48)), fur, model, 0, H - 0.03, 0.34, 1, 1.05, 1);
      for (const sx of [-1, 1]) {                                                // tall soft ears with pink insides
        const ear = [V(sx * 0.24, H + 0.55, -0.12), V(sx * 0.3, H + 1.0, -0.14), V(sx * 0.36, H + 1.45, -0.1), V(sx * 0.4, H + 1.62, -0.06)];
        add(cached(`bunEar${sx}`, () => sweep(ear, { r0: 0.17, r1: 0.05, flat: 0.42, swell: 0.3, segs: 18, radial: 14, hint: V(0, 0, 1) })), fur, model);
        add(cached(`bunEarIn${sx}`, () => sweep(ear.map(p => V(p.x, p.y, p.z + 0.05)), { r0: 0.1, r1: 0.03, flat: 0.25, swell: 0.3, segs: 18, radial: 12, hint: V(0, 0, 1) })), pink, model);
        sph(model, sx * 0.42, 0.06, 0.12, 0.17, 0.1, 0.24, white);                // fluffy slipper toes
      }
      sph(model, 0, 0.98, -0.48, 0.24, 0.24, 0.24, white);                       // pom-pom tail
      sph(model, 0, H - 0.09, 0.67, 0.07, 0.05, 0.04, pink);                       // nose
      break;
    }
    case 'banana': {
      const skin = bananaSkin(), tip = m('#5a3e22', 0.8), rim = m('#e2b53a', 0.5);
      // One tall curved banana wrapped round the wearer, with the face peeking out of the front.
      add(cached('bananaBody', () => sweep([V(0.04, 0.72, -0.05), V(0.02, 1.5, -0.08), V(0, 2.4, -0.3), V(-0.12, 3.25, -0.32), V(-0.34, 3.95, -0.2), V(-0.5, 4.3, -0.05)],
        { r0: 0.6, r1: 0.11, flat: 1, swell: 0.6, ease: 2, segs: 44, radial: 30, hint: V(0, 0, 1) })), skin, model);
      sph(model, 0.04, 0.72, -0.05, 0.6, 0.24, 0.6, skin);                        // rounded bottom
      add(cached('bananaStem', () => sweep([V(-0.5, 4.28, -0.05), V(-0.58, 4.48, 0.0), V(-0.64, 4.62, 0.04)], { r0: 0.11, r1: 0.08, flat: 1, segs: 6, radial: 10 })), tip, model);
      sph(model, 0.04, 0.5, -0.05, 0.12, 0.07, 0.12, tip);
      add(cached('bananaRim', () => new THREE.TorusGeometry(0.6, 0.07, 12, 48)), rim, model, 0, H - 0.04, 0.44, 1, 1.06, 1);
      break;
    }
    case 'dino': {
      const scale = m('#6cc46a', 0.55), belly = m('#f6e3a1', 0.7), spike = m('#f5913e', 0.45), white = m('#ffffff', 0.4), black = m('#1e1a18', 0.3);
      sph(model, 0, 1.36, -0.03, 0.56, 0.66, 0.5, scale);
      sph(model, 0, 1.3, 0.25, 0.36, 0.48, 0.24, belly);
      for (let i = 0; i < 4; i++) cube(model, 0, 1.0 + i * 0.22, 0.47 - Math.abs(i - 1.5) * 0.03, 0.5, 0.02, 0.04, m('#e2cf86', 0.7), false); // belly ridges
      mesh(hoodGeo, scale, model, 0, H + 0.03, -0.03, 0.94, 0.92, 0.88);
      // The dino's head sits on top like a hat: eyes, nostrils and a row of friendly teeth.
      sph(model, 0, H + 0.52, 0.16, 0.64, 0.32, 0.62, scale);
      sph(model, 0, H + 0.44, 0.62, 0.46, 0.21, 0.3, scale);
      for (const sx of [-1, 1]) {
        sph(model, sx * 0.3, H + 0.76, 0.4, 0.14, 0.15, 0.12, white); sph(model, sx * 0.3, H + 0.78, 0.5, 0.06, 0.08, 0.04, black);
        sph(model, sx * 0.12, H + 0.6, 0.86, 0.03, 0.025, 0.03, black);
      }
      for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.25; const t = add(coneGeo, white, model, Math.sin(a) * 0.5, H + 0.22, 0.48 + Math.cos(a) * 0.3, 0.06, 0.13, 0.06); t.rotation.x = Math.PI; }
      // Spikes down the back and along a long tail.
      const spikeAt = (y, z, ny, nz, s) => { const c = add(coneGeo, spike, model, 0, y, z, 0.13 * s, 0.32 * s, 0.13 * s); c.rotation.x = Math.atan2(nz, ny); };
      for (let i = 0; i < 5; i++) { const ph = 0.25 + i * 0.3; spikeAt(H + 0.86 * Math.cos(ph), -0.03 - 0.84 * Math.sin(ph), Math.cos(ph), -Math.sin(ph), 1.1 - i * 0.08); }
      for (let i = 0; i < 4; i++) { const ps = 0.9 + i * 0.3; spikeAt(1.36 + 0.66 * Math.cos(ps), -0.03 - 0.52 * Math.sin(ps), Math.cos(ps), -Math.sin(ps), 0.85 - i * 0.08); }
      const tail = [V(0, 1.05, -0.42), V(0, 0.82, -0.95), V(0.08, 0.55, -1.45), V(0.22, 0.38, -1.9)];
      add(cached('dinoTail', () => sweep(tail, { r0: 0.34, r1: 0.04, flat: 1, segs: 22, radial: 18, ease: 0.9 })), scale, model);
      for (let i = 1; i < 4; i++) { const t = i / 4, p = new THREE.CatmullRomCurve3(tail).getPoint(t); spikeAt(p.y + 0.3 * (1 - t) + 0.05, p.z, 0.9, -0.3, 0.6 - t * 0.3); }
      break;
    }
    case 'hotdog': {
      const bun = m('#d9934a', 0.7), crumb = m('#f6d9a8', 0.9), sausage = m('#c4513a', 0.35), mustard = m('#f6d04d', 0.35), ketchup = m('#d9343a', 0.35);
      for (const sx of [-1, 1]) {                                                // two soft bun halves
        sph(model, sx * 0.84, 2.02, -0.2, 0.4, 1.32, 0.66, bun);
        sph(model, sx * 0.55, 2.02, -0.2, 0.1, 1.2, 0.56, crumb);
        sph(model, sx * 0.95, 2.4, 0.18, 0.12, 0.5, 0.2, m('#e9b06a', 0.6));      // a toasty highlight
      }
      // The sausage arches up behind the head and over the top.
      const path = [V(0, 0.8, -0.55), V(0, 2.0, -0.66), V(0, 3.15, -0.5), V(0, 3.62, -0.02)];
      add(cached('sausage', () => sweep(path, { r0: 0.34, r1: 0.31, flat: 1, segs: 30, radial: 22, ease: 1 })), sausage, model);
      sph(model, 0, 3.62, -0.02, 0.32, 0.32, 0.32, sausage); sph(model, 0, 0.8, -0.55, 0.34, 0.34, 0.34, sausage);
      // A wiggly line of mustard and one of ketchup along the sausage.
      const curve = new THREE.CatmullRomCurve3(path), head = V(0, H, 0);
      const squiggle = (off, side) => {
        const pts = [];
        for (let i = 0; i <= 14; i++) {
          const t = 0.38 + i * 0.043, p = curve.getPoint(t), T = curve.getTangent(t), N = new THREE.Vector3().crossVectors(T, V(1, 0, 0)).normalize();
          if (N.dot(p.clone().sub(head)) < 0) N.negate();
          pts.push(p.clone().addScaledVector(N, 0.31).add(V((i % 2 ? 1 : -1) * 0.15 + side, 0, 0)));
        }
        return sweep(pts, { r0: 0.055, r1: 0.05, flat: 1, segs: 60, radial: 8, ease: 1 });
      };
      add(cached('mustard', () => squiggle(0, 0.06)), mustard, model);
      add(cached('ketchup', () => squiggle(0, -0.12)), ketchup, model);
      break;
    }
    default:
  }
}

// What someone in each costume wears on their arms and legs.
const COSTUME_OUTFIT = {
  bunny: { top: '#f7f3f5', bottomsColor: '#f7f3f5', shoes: '#ffffff' },
  banana: { top: '#f8d855', bottomsColor: '#f8d855', shoes: '#5a3e22', shoeStyle: 'boots' },
  dino: { top: '#6cc46a', bottomsColor: '#6cc46a', shoes: '#4fa04e', shoeStyle: 'boots' },
  hotdog: { top: '#d9934a', bottomsColor: '#c4513a', shoes: '#f6d04d' },
  candy: { top: '#ff9ec0', bottomsColor: '#fff6fa', shoes: '#ff5f97' },
};
/** Build a character into `model` (cleared first). Returns { limbs, hand, head }. */
export function buildCharacter(model, look) {
  look = sanitizeLook(look);
  if (look.costume !== 'none') look = { ...look, topStyle: 'hoodie', bottoms: 'leggings', shoeStyle: 'sneakers', apron: 'none', accessory: 'none', ...COSTUME_OUTFIT[look.costume] };
  while (model.children.length) model.remove(model.children[0]);
  const limbs = [];
  buildLegs(model, look, limbs);
  buildTorso(model, look);
  const hand = buildArms(model, look, limbs);
  const head = new THREE.Group(); head.position.set(0, 2.38, 0); model.add(head);
  add(headGeo, m(look.skin, 0.6), head);
  const face = add(faceGeo, faceMaterial(look), head); face.castShadow = false; face.renderOrder = 1;
  for (const sx of [-1, 1]) sph(head, sx * 0.67, -0.04, 0.0, 0.09, 0.13, 0.075, m(look.skin, 0.6)); // ears
  const costume = look.costume && look.costume !== 'none';
  if (!costume) buildHair(head, look);
  if (costume) buildCostume(model, head, look.costume);
  else buildAccessory(head, look);
  // Merge static parts per material: ~100 meshes become a few dozen draw calls per character.
  compact(model);
  for (const l of limbs) compact(l);
  return { limbs, hand, head, propeller: head.getObjectByName('propeller') ?? null };
}

// Merge every mesh under `group` (not descending into children marked userData.keep)
// into one mesh per material, so a crowd of townsfolk stays cheap to draw.
const tmpM = new THREE.Matrix4();
function compact(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map(), gone = [];
  const visit = o => {
    for (const c of [...o.children]) {
      if (c.userData.keep) continue;
      if (c.isMesh) {
        if (!c.geometry.index) continue;
        const g = c.geometry.clone();
        g.applyMatrix4(tmpM.multiplyMatrices(inv, c.matrixWorld));
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv || !g.attributes.normal) continue;
        const key = c.material.uuid;
        if (!buckets.has(key)) buckets.set(key, { material: c.material, cast: c.castShadow, order: c.renderOrder, geos: [] });
        buckets.get(key).geos.push(g); gone.push(c);
      }
      visit(c);
    }
  };
  visit(group);
  for (const c of gone) c.parent.remove(c);
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (!merged) continue;
    const mm = new THREE.Mesh(merged, b.material); mm.castShadow = b.cast; mm.receiveShadow = true; mm.renderOrder = b.order; group.add(mm);
  }
}

export function makeCharacter(look = DEFAULT_LOOK) {
  const root = new THREE.Group(), model = new THREE.Group(); root.add(model);
  const ch = { root, model, walkTime: 0, look: sanitizeLook(look) };
  Object.assign(ch, buildCharacter(model, ch.look));
  return ch;
}
export function setLook(ch, look) {
  ch.look = sanitizeLook(look);
  const handVisible = ch.hand?.visible;
  Object.assign(ch, buildCharacter(ch.model, ch.look));
  if (ch.hand) ch.hand.visible = !!handVisible;
}

// pace > 1 is a jog: quicker, bigger strides.
export function animateWalk(ch, moving, dt, pace = 1) {
  if (ch.propeller) ch.propeller.rotation.y += dt * (moving ? 14 * pace : 1.2);
  if (moving) {
    ch.walkTime += dt * 11 * pace;
    for (const l of ch.limbs) l.rotation.x = Math.sin(ch.walkTime + l.userData.phase) * 0.45 * Math.min(1.5, pace);
    ch.model.position.y = Math.abs(Math.sin(ch.walkTime)) * 0.07;
  } else {
    for (const l of ch.limbs) l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, dt);
    ch.model.position.y = THREE.MathUtils.damp(ch.model.position.y, 0, 8, dt);
  }
}
export const turnToward = (model, face, dt, rate = 14) => { model.rotation.y += Math.atan2(Math.sin(face - model.rotation.y), Math.cos(face - model.rotation.y)) * Math.min(1, dt * rate); };
