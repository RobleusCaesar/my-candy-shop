import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, mesh, cube, ball, sphereGeo, cylGeo, coneGeo, capsuleGeo } from './kit.js';

/*
 * Customizable chibi character shared by the hero and every customer.
 * A "look" is plain data (saved with the game); buildCharacter() turns it into meshes.
 * The model is ~3.1 units tall, faces local +z, and stands on y = 0.
 */

export const OPTIONS = {
  hair: [
    { id: 'ponytail', name: 'Ponytail' }, { id: 'braids', name: 'Braids' }, { id: 'buns', name: 'Space buns' },
    { id: 'long', name: 'Long waves' }, { id: 'bob', name: 'Bob' }, { id: 'short', name: 'Short' }, { id: 'curly', name: 'Curly' },
  ],
  hairColor: ['#e8c27a', '#9a6438', '#5a3a26', '#2b2321', '#b8452e', '#f2a7c3', '#9b6bd1', '#4f8fd6'],
  eyes: ['#7a4a2a', '#5a9a3a', '#3b8fd9', '#c08a2e', '#8a4fc8', '#3a3a44'],
  eyeStyle: [{ id: 'round', name: 'Round' }, { id: 'sparkle', name: 'Sparkly' }, { id: 'lashes', name: 'Lashes' }, { id: 'happy', name: 'Happy' }],
  skin: ['#fbe3d0', '#f3cfae', '#e3b08a', '#c98e64', '#a86e48', '#7a4b31'],
  smile: [{ id: 'smile', name: 'Smile' }, { id: 'grin', name: 'Big grin' }, { id: 'small', name: 'Little smile' }],
  top: ['#ffffff', '#f9b4c6', '#ffe0a3', '#bfe6d9', '#c9d8f7', '#e5c6f0', '#ff8f7a', '#4d8d82'],
  apron: [{ id: 'none', name: 'No apron' }, { id: 'apron', name: 'Apron' }],
  apronColor: ['#e86a92', '#f3a6bd', '#7cc4a4', '#ffd166', '#b18ad8', '#7fb1e3'],
  bottoms: [{ id: 'jeans', name: 'Jeans' }, { id: 'skirt', name: 'Skirt' }, { id: 'shorts', name: 'Shorts' }],
  bottomsColor: ['#3f5f8a', '#6d8fbf', '#f3a6bd', '#4a4a52', '#c9a37a', '#7cc4a4'],
  shoes: ['#e0577f', '#ffffff', '#ffd166', '#5b9bd5', '#4a4a52', '#9b6bd1'],
  accessory: [{ id: 'none', name: 'None' }, { id: 'bow', name: 'Bow' }, { id: 'chefHat', name: 'Chef hat' }, { id: 'headband', name: 'Headband' }, { id: 'glasses', name: 'Glasses' }, { id: 'flower', name: 'Flower clip' }],
  accessoryColor: ['#e0577f', '#ffd166', '#7cc4a4', '#5b9bd5', '#9b6bd1', '#ffffff'],
};

// Matches the concept art: ponytail, freckles, blue eyes, pink apron, rolled jeans, pink sneakers, pink bow.
export const DEFAULT_LOOK = {
  hair: 'ponytail', hairColor: '#9a6438', eyes: '#3b8fd9', eyeStyle: 'round', skin: '#f3cfae', blush: true, freckles: true,
  smile: 'smile', top: '#ffffff', apron: 'apron', apronColor: '#e86a92', bottoms: 'jeans', bottomsColor: '#3f5f8a',
  shoes: '#e0577f', accessory: 'bow', accessoryColor: '#e0577f', costume: 'none',
};

// Silly full-body costumes some townsfolk wear (not offered in the creator).
export const COSTUMES = ['bunny', 'banana', 'dino', 'hotdog'];
export function randomLook(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const id = list => pick(list).id;
  return {
    hair: id(OPTIONS.hair), hairColor: pick(OPTIONS.hairColor), eyes: pick(OPTIONS.eyes), eyeStyle: id(OPTIONS.eyeStyle),
    skin: pick(OPTIONS.skin), blush: random() < 0.6, freckles: random() < 0.3, smile: id(OPTIONS.smile),
    top: pick(OPTIONS.top), apron: random() < 0.2 ? 'apron' : 'none', apronColor: pick(OPTIONS.apronColor),
    bottoms: id(OPTIONS.bottoms), bottomsColor: pick(OPTIONS.bottomsColor), shoes: pick(OPTIONS.shoes),
    accessory: random() < 0.5 ? 'none' : id(OPTIONS.accessory.filter(a => a.id !== 'chefHat')), accessoryColor: pick(OPTIONS.accessoryColor),
  };
}
export const sanitizeLook = look => {
  const out = { ...DEFAULT_LOOK };
  if (look && typeof look === 'object') for (const k of Object.keys(DEFAULT_LOOK)) if (typeof look[k] === typeof DEFAULT_LOOK[k]) out[k] = look[k];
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
const halfDome = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
const backShell = new THREE.SphereGeometry(1, 28, 16, Math.PI, Math.PI, 0, Math.PI * 0.78);
const smileGeo = new THREE.TorusGeometry(1, 0.22, 6, 16, Math.PI);
const ringGeo = new THREE.TorusGeometry(1, 0.12, 8, 24);
const arcGeo = new THREE.TorusGeometry(1, 0.06, 6, 28, Math.PI);
const skirtGeo = new THREE.CylinderGeometry(0.36, 0.6, 0.52, 18);

// A wrapped chocolate bar, used on the machine tray, the display and in hands.
export function chocolateBar(parent, x = 0, y = 0, z = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cube(g, 0, 0.1, 0, 0.9, 0.2, 0.42, m('#e0577f', 0.5));
  for (const sx of [-1, 1]) cube(g, sx * 0.43, 0.1, 0, 0.1, 0.22, 0.44, m('#e5ad55', 0.35, { metalness: 0.4 }));
  cube(g, 0, 0.1, 0, 0.3, 0.215, 0.43, m('#fff4e6', 0.6));
  cube(g, 0, 0.21, 0, 0.16, 0.02, 0.16, m('#6b3f2a', 0.6));
  return g;
}

function buildHair(head, look) {
  const h = m(look.hairColor, 0.62), hd = m(shade(look.hairColor, 0.82), 0.62);
  const add = (geo, x, y, z, sx, sy, sz, mtl = h) => mesh(geo, mtl, head, x, y, z, sx, sy, sz);
  // Every style: a cap over the crown, a shell over the back, and side-swept bangs.
  add(halfDome, 0, 0.04, -0.02, 0.73, 0.76, 0.72);
  if (look.hair !== 'short') add(backShell, 0, 0.02, -0.03, 0.735, 0.74, 0.73);
  else add(backShell, 0, 0.06, -0.03, 0.73, 0.62, 0.72);
  for (const [x, y, s, r] of [[-0.42, 0.3, 0.2, 0.5], [-0.2, 0.42, 0.24, 0.25], [0.06, 0.44, 0.25, -0.1], [0.3, 0.38, 0.22, -0.4], [0.48, 0.24, 0.17, -0.7]]) {
    const b = add(sphereGeo, x, y, 0.5 - Math.abs(x) * 0.25, s, s * 0.62, s * 0.55); b.rotation.z = r;
  }
  for (const sx of [-1, 1]) add(sphereGeo, sx * 0.62, -0.05, 0.08, 0.16, 0.34, 0.24);
  switch (look.hair) {
    case 'ponytail': {
      add(cylGeo, 0, 0.42, -0.62, 0.22, 0.12, 0.22, m(look.accessoryColor)).rotation.x = 1.2;
      const tail = [[0, 0.36, -0.88, 0.34], [0.05, 0.08, -1.02, 0.36], [-0.04, -0.24, -1.02, 0.33], [0.06, -0.56, -0.95, 0.29], [-0.03, -0.84, -0.86, 0.24], [0.03, -1.06, -0.78, 0.17]];
      tail.forEach(([x, y, z, r], i) => add(sphereGeo, x, y, z, r * 1.05, r, r * 0.9, i % 2 ? hd : h));
      break;
    }
    case 'braids':
      for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) add(sphereGeo, sx * (0.56 - k * 0.02), -0.38 - k * 0.19, 0.06 + k * 0.035, 0.15 - k * 0.008, 0.13, 0.15, k % 2 ? hd : h);
      for (const sx of [-1, 1]) add(sphereGeo, sx * 0.46, -1.52, 0.27, 0.09, 0.09, 0.09, m(look.accessoryColor));
      break;
    case 'buns':
      for (const sx of [-1, 1]) { add(sphereGeo, sx * 0.42, 0.62, -0.12, 0.27, 0.27, 0.27); add(ringGeo, sx * 0.4, 0.5, -0.1, 0.2, 0.2, 0.2, hd).rotation.x = Math.PI / 2; }
      break;
    case 'long':
      add(sphereGeo, 0, -0.5, -0.36, 0.72, 1.05, 0.4);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) add(sphereGeo, sx * (0.6 - k * 0.03), -0.35 - k * 0.32, 0.12 - k * 0.04, 0.2, 0.26, 0.22, k % 2 ? hd : h);
      break;
    case 'bob':
      for (const sx of [-1, 1]) add(sphereGeo, sx * 0.55, -0.2, 0.05, 0.26, 0.42, 0.5);
      add(sphereGeo, 0, -0.22, -0.3, 0.74, 0.5, 0.52);
      break;
    case 'curly':
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, ring = i % 2;
        add(sphereGeo, Math.cos(a) * (0.62 - ring * 0.1), 0.25 + ring * 0.28 - Math.max(0, Math.sin(a)) * 0.05, Math.sin(a) * (0.58 - ring * 0.12) - 0.08, 0.2, 0.2, 0.2, i % 3 ? h : hd);
      }
      add(sphereGeo, 0, 0.62, -0.08, 0.36, 0.22, 0.36);
      break;
    default: // short
      for (const sx of [-0.25, 0, 0.25]) { const c = add(coneGeo, sx, 0.62, 0.28, 0.12, 0.3, 0.12); c.rotation.x = 0.9; }
  }
}

function buildFace(head, look) {
  const skin = m(look.skin, 0.6);
  const dark = m('#2a1e1c', 0.4), white = m('#ffffff', 0.3), iris = m(look.eyes, 0.3);
  for (const sx of [-1, 1]) {
    const x = sx * 0.24;
    if (look.eyeStyle === 'happy') {
      const a = mesh(arcGeo, dark, head, x, -0.02, 0.62, 0.11, 0.11, 0.11); a.rotation.z = 0;
    } else {
      ball(head, x, -0.02, 0.585, 0.13, 0.17, 0.07, white);
      ball(head, x, -0.035, 0.62, 0.115, 0.15, 0.05, iris);
      ball(head, x, -0.035, 0.66, 0.058, 0.08, 0.03, dark);
      ball(head, x + 0.045, 0.03, 0.675, 0.032, 0.036, 0.02, white);
      if (look.eyeStyle === 'sparkle') { ball(head, x - 0.04, -0.09, 0.672, 0.02, 0.02, 0.015, white); ball(head, x + 0.05, -0.08, 0.67, 0.016, 0.016, 0.012, white); }
      if (look.eyeStyle === 'lashes') for (let k = 0; k < 3; k++) { const l = cube(head, x + sx * (0.08 + k * 0.04), 0.15 - k * 0.025, 0.6, 0.07, 0.022, 0.02, dark, false); l.rotation.z = sx * (0.5 + k * 0.35); }
    }
    const brow = cube(head, x, 0.2, 0.6, 0.15, 0.035, 0.03, m(shade(look.hairColor, 0.75)), false); brow.rotation.z = -sx * 0.12;
    if (look.blush) mesh(sphereGeo, m('#f48aa0', 0.6, { transparent: true, opacity: 0.55 }), head, sx * 0.38, -0.17, 0.5, 0.12, 0.07, 0.05, false);
    if (look.freckles) for (let k = 0; k < 3; k++) ball(head, sx * (0.3 + k * 0.06), -0.12 - (k % 2) * 0.04, 0.56, 0.014, 0.014, 0.01, m('#a8664a'));
    ball(head, sx * 0.67, -0.04, 0, 0.1, 0.14, 0.08, skin); // ears
  }
  ball(head, 0, -0.12, 0.66, 0.045, 0.035, 0.03, m(shade(look.skin, 0.85)));
  if (look.smile === 'grin') {
    const g = mesh(new THREE.CircleGeometry(0.12, 16, Math.PI, Math.PI), dark, head, 0, -0.25, 0.65); g.rotation.x = -0.15;
    cube(head, 0, -0.27, 0.655, 0.15, 0.04, 0.005, white, false);
  } else {
    const s = look.smile === 'small' ? 0.065 : 0.1;
    const sm = mesh(smileGeo, dark, head, 0, -0.24, 0.64, s, s, s * 0.6); sm.rotation.z = Math.PI;
  }
}

function buildAccessory(head, look) {
  const c = m(look.accessoryColor, 0.5), cd = m(shade(look.accessoryColor, 0.8), 0.5);
  switch (look.accessory) {
    case 'bow': {
      const g = new THREE.Group();
      if (look.hair === 'ponytail') { g.position.set(0, 0.6, -0.55); g.rotation.set(-0.5, 0, 0); } else { g.position.set(0.42, 0.52, 0.12); g.rotation.set(0, 0.3, -0.4); }
      head.add(g);
      for (const sx of [-1, 1]) { const l = mesh(coneGeo, c, g, sx * 0.17, 0, 0, 0.13, 0.26, 0.09); l.rotation.z = sx * Math.PI / 2; ball(g, sx * 0.2, 0, 0, 0.1, 0.13, 0.08, c); }
      for (const sx of [-1, 1]) { const t = cube(g, sx * 0.07, -0.13, 0.02, 0.06, 0.18, 0.03, cd); t.rotation.z = sx * 0.4; }
      ball(g, 0, 0, 0.02, 0.07, 0.07, 0.07, cd);
      break;
    }
    case 'chefHat': {
      const w = m('#ffffff', 0.85);
      mesh(cylGeo, w, head, 0, 0.62, -0.02, 1.0, 0.32, 1.0);
      for (const [x, z] of [[-0.22, 0], [0.22, 0], [0, -0.2], [0, 0.18]]) ball(head, x, 0.92, z - 0.02, 0.32, 0.26, 0.32, w);
      ball(head, 0, 1.02, -0.02, 0.32, 0.24, 0.32, w);
      mesh(cylGeo, c, head, 0, 0.5, -0.02, 1.02, 0.07, 1.02);
      break;
    }
    case 'headband': {
      const hb = mesh(arcGeo, c, head, 0, 0.04, 0.12, 0.74, 0.76, 0.74); hb.scale.set(0.74, 0.76, 1.2); hb.rotation.y = 0;
      ball(head, 0.32, 0.65, 0.2, 0.1, 0.1, 0.1, c);
      break;
    }
    case 'glasses': {
      const f = m('#3a2a2a', 0.4);
      for (const sx of [-1, 1]) { mesh(ringGeo, f, head, sx * 0.24, -0.02, 0.69, 0.17, 0.17, 0.17); mesh(cylGeo, m('#dff3ff', 0.1, { transparent: true, opacity: 0.25 }), head, sx * 0.24, -0.02, 0.68, 0.32, 0.01, 0.32, false).rotation.x = Math.PI / 2; }
      cube(head, 0, 0.0, 0.7, 0.14, 0.025, 0.02, f, false);
      break;
    }
    case 'flower': {
      const g = new THREE.Group(); g.position.set(-0.46, 0.42, 0.34); g.rotation.set(0.3, -0.5, 0.2); head.add(g);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ball(g, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, 0.08, 0.08, 0.03, c); }
      ball(g, 0, 0, 0.02, 0.05, 0.05, 0.03, m('#ffd166'));
      break;
    }
    default:
  }
}

function buildApron(body, look) {
  const a = m(look.apronColor, 0.7), white = m('#ffffff', 0.8);
  cube(body, 0, 1.47, 0.31, 0.5, 0.44, 0.04, a);
  const skirt = cube(body, 0, 1.0, 0.33, 0.72, 0.56, 0.04, a); skirt.rotation.x = -0.08;
  cube(body, 0, 1.23, 0.34, 0.8, 0.07, 0.05, white);
  for (const sx of [-1, 1]) { const s = cube(body, sx * 0.2, 1.75, 0.12, 0.06, 0.04, 0.45, a, false); s.rotation.x = 0.6; }
  cube(body, 0, 1.47, 0.335, 0.5, 0.03, 0.02, white, false);
  for (const y of [0.76]) cube(body, 0, y, 0.345, 0.7, 0.04, 0.02, white, false);
  cube(body, 0, 0.95, 0.36, 0.3, 0.22, 0.02, m(shade(look.apronColor, 0.85)), false);
  // Little cupcake emblem on the bib.
  const cc = new THREE.Group(); cc.position.set(0, 1.47, 0.34); body.add(cc);
  const cup = mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.09, 10), m('#f5c46a'), cc, 0, -0.03, 0, 1, 1, 0.3); cup.castShadow = false;
  ball(cc, 0, 0.04, 0, 0.1, 0.07, 0.03, m('#fff3f6'));
  ball(cc, 0, 0.1, 0.005, 0.03, 0.03, 0.02, m('#d4544c'));
}

// ---------------------------------------------------------------------------
// Costumes: built over the normal body, leaving the face showing.
// ---------------------------------------------------------------------------
const hoodBack = new THREE.SphereGeometry(1, 24, 14, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.85);
// Banana suit: a tall shell open at the front (phi 0.75π..2.25π wraps the sides and back).
const bananaShell = new THREE.SphereGeometry(1, 28, 18, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI);
function buildCostume(model, head, kind) {
  const H = 2.38; // head centre height
  switch (kind) {
    case 'bunny': {
      const fur = m('#f1eef0', 0.95), pink = m('#f6a9bd', 0.8);
      mesh(capsuleGeo, fur, model, 0, 1.25, -0.02, 0.86, 0.7, 0.68);           // fuzzy suit
      ball(model, 0, 1.25, 0.3, 0.36, 0.42, 0.06, m('#ffffff', 0.95));          // belly patch
      mesh(hoodBack, fur, model, 0, H + 0.02, 0, 0.8, 0.8, 0.78);               // hood
      for (const sx of [-1, 1]) {
        const ear = mesh(capsuleGeo, fur, model, sx * 0.3, H + 1.0, -0.12, 0.26, 0.55, 0.14); ear.rotation.z = -sx * 0.18;
        const inner = mesh(capsuleGeo, pink, model, sx * 0.31, H + 1.0, -0.05, 0.15, 0.45, 0.06); inner.rotation.z = -sx * 0.18;
      }
      ball(model, 0, 1.0, -0.48, 0.22, 0.22, 0.22, m('#ffffff', 0.95));         // cotton tail
      ball(model, 0, H - 0.08, 0.68, 0.07, 0.05, 0.04, pink);                    // nose
      break;
    }
    case 'banana': {
      const peel = m('#f6d04d', 0.7), tip = m('#6b4a2a', 0.8);
      // A big curved banana body that wraps round the back and sides, with the face peeking out.
      const body = mesh(bananaShell, peel, model, 0.05, 2.1, -0.08, 0.98, 1.95, 0.9); body.rotation.z = 0.12;
      mesh(capsuleGeo, peel, model, 0, 1.3, 0.02, 0.9, 0.62, 0.7);
      for (const sx of [-1, 1]) { const ridge = mesh(capsuleGeo, m('#e8bd3a', 0.7), model, sx * 0.86, 2.1, -0.05, 0.08, 1.5, 0.08); ridge.rotation.z = 0.12; }
      const stem = mesh(cylGeo, tip, model, -0.38, 4.12, -0.08, 0.2, 0.42, 0.2); stem.rotation.z = 0.45;
      ball(model, -0.47, 4.32, -0.08, 0.12, 0.08, 0.12, tip);
      break;
    }
    case 'dino': {
      const scale = m('#6cc46a', 0.75), belly = m('#f6e3a1', 0.8), spike = m('#f5913e', 0.6);
      mesh(capsuleGeo, scale, model, 0, 1.25, -0.02, 0.86, 0.7, 0.68);
      ball(model, 0, 1.2, 0.3, 0.36, 0.45, 0.06, belly);
      mesh(hoodBack, scale, model, 0, H + 0.04, 0, 0.82, 0.82, 0.8);
      const snout = ball(model, 0, H + 0.5, 0.42, 0.42, 0.22, 0.3, scale); snout.rotation.x = -0.3;
      for (const sx of [-1, 1]) { ball(model, sx * 0.18, H + 0.62, 0.55, 0.08, 0.08, 0.06, m('#ffffff')); ball(model, sx * 0.18, H + 0.62, 0.6, 0.04, 0.04, 0.03, m('#2a1e1c')); }
      for (let i = 0; i < 6; i++) {
        const a = -0.2 + i * 0.32, y = H + 0.7 * Math.cos(a) - 0.1 - i * 0.18, z = -0.5 - 0.25 * Math.sin(a) - i * 0.02;
        mesh(coneGeo, spike, model, 0, Math.max(1.0, y), z, 0.12, 0.28, 0.12).rotation.x = -0.8 - i * 0.12;
      }
      for (let i = 0; i < 4; i++) ball(model, 0, 0.95 - i * 0.12, -0.55 - i * 0.32, 0.28 - i * 0.05, 0.24 - i * 0.04, 0.3, scale);
      break;
    }
    case 'hotdog': {
      const bun = m('#e2a55e', 0.85), sausage = m('#c4513a', 0.6), mustard = m('#f6d04d', 0.6);
      for (const sx of [-1, 1]) mesh(capsuleGeo, bun, model, sx * 0.62, 1.9, -0.05, 0.42, 1.25, 0.62);
      mesh(capsuleGeo, sausage, model, 0, 2.05, -0.42, 0.62, 1.35, 0.4);
      for (let i = 0; i < 7; i++) { const zig = cube(model, (i % 2 ? 0.08 : -0.08), 3.45 - i * 0.1, -0.2, 0.32, 0.06, 0.06, mustard, false); zig.rotation.z = i % 2 ? 0.6 : -0.6; }
      break;
    }
    default:
  }
}

/** Build a character into `model` (cleared first). Returns { limbs, hand }. */
export function buildCharacter(model, look) {
  look = sanitizeLook(look);
  while (model.children.length) model.remove(model.children[0]);
  const skin = m(look.skin, 0.6), top = m(look.top, 0.8), bottoms = m(look.bottomsColor, 0.85), shoe = m(look.shoes, 0.55), sole = m('#ffffff', 0.7);
  const limbs = [];
  // Legs (pivot at the hip so they swing).
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.19, 0.95, 0); leg.userData.phase = side < 0 ? 0 : Math.PI; leg.userData.keep = true; model.add(leg);
    const upper = look.bottoms === 'skirt' ? skin : bottoms, lower = look.bottoms === 'jeans' ? bottoms : skin;
    mesh(capsuleGeo, upper, leg, 0, -0.22, 0, 0.3, 0.26, 0.3);
    mesh(capsuleGeo, lower, leg, 0, -0.55, 0.01, 0.26, 0.26, 0.26);
    if (look.bottoms === 'jeans') mesh(cylGeo, m(shade(look.bottomsColor, 1.25), 0.85), leg, 0, -0.66, 0.01, 0.32, 0.12, 0.32);
    if (look.bottoms === 'shorts') mesh(cylGeo, bottoms, leg, 0, -0.28, 0, 0.34, 0.12, 0.34);
    cube(leg, 0, -0.84, 0.07, 0.28, 0.17, 0.46, shoe);
    ball(leg, 0, -0.82, 0.25, 0.14, 0.1, 0.12, shoe);
    cube(leg, 0, -0.925, 0.07, 0.3, 0.05, 0.5, sole);
    cube(leg, 0, -0.76, 0.2, 0.16, 0.02, 0.1, sole, false);
    limbs.push(leg);
  }
  // Hips and torso.
  if (look.bottoms === 'skirt') mesh(skirtGeo, bottoms, model, 0, 0.92, 0, 1, 1, 0.9);
  else mesh(capsuleGeo, bottoms, model, 0, 1.0, 0, 0.66, 0.2, 0.5);
  mesh(capsuleGeo, top, model, 0, 1.43, 0, 0.66, 0.42, 0.52);
  cube(model, 0, 1.79, 0.18, 0.26, 0.06, 0.06, m(shade(look.top, 0.9)), false);
  mesh(cylGeo, skin, model, 0, 1.86, 0, 0.2, 0.16, 0.2);
  if (look.apron === 'apron') buildApron(model, look);
  // Arms (pivot at the shoulder).
  let hand = null;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * 0.42, 1.7, 0); arm.rotation.z = side * 0.12; arm.userData.phase = side < 0 ? Math.PI : 0; arm.userData.keep = true; model.add(arm);
    mesh(capsuleGeo, top, arm, 0, -0.1, 0, 0.24, 0.16, 0.24);
    mesh(capsuleGeo, skin, arm, 0, -0.38, 0, 0.18, 0.3, 0.18);
    ball(arm, 0, -0.6, 0.02, 0.12, 0.13, 0.12, skin);
    if (side === 1) { hand = chocolateBar(arm, 0.02, -0.74, 0.18, 0.7); hand.rotation.set(0.2, Math.PI / 2, 0); hand.visible = false; hand.userData.keep = true; }
    limbs.push(arm);
  }
  // Head.
  const head = new THREE.Group(); head.position.set(0, 2.38, 0); model.add(head);
  mesh(sphereGeo, skin, head, 0, 0, 0, 0.68, 0.66, 0.64);
  buildFace(head, look);
  buildHair(head, look);
  if (look.costume && look.costume !== 'none') buildCostume(model, head, look.costume);
  else buildAccessory(head, look);
  // Merge static parts per material: ~100 meshes become ~30 draw calls per character.
  compact(model);
  for (const l of limbs) compact(l);
  return { limbs, hand, head };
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
        const g = c.geometry.index ? c.geometry.clone() : c.geometry.toNonIndexed();
        if (!c.geometry.index) continue;
        g.applyMatrix4(tmpM.multiplyMatrices(inv, c.matrixWorld));
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv) continue;
        const key = c.material.uuid;
        if (!buckets.has(key)) buckets.set(key, { material: c.material, cast: c.castShadow, geos: [] });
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
    const mm = new THREE.Mesh(merged, b.material); mm.castShadow = b.cast; mm.receiveShadow = true; group.add(mm);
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

export function animateWalk(ch, moving, dt) {
  if (moving) {
    ch.walkTime += dt * 11;
    for (const l of ch.limbs) l.rotation.x = Math.sin(ch.walkTime + l.userData.phase) * 0.45;
    ch.model.position.y = Math.abs(Math.sin(ch.walkTime)) * 0.07;
  } else {
    for (const l of ch.limbs) l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, dt);
    ch.model.position.y = THREE.MathUtils.damp(ch.model.position.y, 0, 8, dt);
  }
}
export const turnToward = (model, face, dt, rate = 14) => { model.rotation.y += Math.atan2(Math.sin(face - model.rotation.y), Math.cos(face - model.rotation.y)) * Math.min(1, dt * rate); };
