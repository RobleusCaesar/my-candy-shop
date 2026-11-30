import * as THREE from 'three';
import { mat, mesh, ball, cube, sphereGeo, cylGeo, coneGeo } from './kit.js';

/*
 * Small animals: dogs out on a walk (on a leash, trotting beside their owner) and rabbits
 * that hop about the lawns and gardens, nibbling the grass.
 */

const DOG_COATS = [
  { body: '#c98a4e', ear: '#8a5a32' }, { body: '#f4ead8', ear: '#c9a77a' }, { body: '#3a3330', ear: '#1e1a18' },
  { body: '#e3b66a', ear: '#b88a42' }, { body: '#ffffff', ear: '#3a3330', spots: true },
];

export function makeDog(random = Math.random) {
  const coat = DOG_COATS[Math.floor(random() * DOG_COATS.length)];
  const body = mat(coat.body, 0.85), ear = mat(coat.ear, 0.85), dark = mat('#2a1e1c', 0.4), collar = mat(['#e0457d', '#5b9bd5', '#ffd166'][Math.floor(random() * 3)], 0.5);
  const root = new THREE.Group(), model = new THREE.Group(); root.add(model);
  ball(model, 0, 0.72, 0, 0.36, 0.32, 0.62, body);
  if (coat.spots) for (const [x, z] of [[0.2, 0.1], [-0.15, -0.25]]) ball(model, x, 0.86, z, 0.16, 0.12, 0.18, ear);
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.6); model.add(head);
  ball(head, 0, 0, 0, 0.3, 0.28, 0.3, body);
  ball(head, 0, -0.06, 0.26, 0.16, 0.13, 0.18, body);
  ball(head, 0, -0.02, 0.43, 0.06, 0.05, 0.05, dark);
  for (const sx of [-1, 1]) { ball(head, sx * 0.12, 0.08, 0.24, 0.045, 0.05, 0.03, dark); const e = ball(head, sx * 0.24, 0.05, -0.02, 0.09, 0.2, 0.13, ear); e.rotation.z = sx * 0.3; }
  mesh(cylGeo, collar, model, 0, 0.92, 0.45, 0.42, 0.08, 0.36).rotation.x = 0.9;
  const legs = [];
  for (const [x, z] of [[-0.18, 0.38], [0.18, 0.38], [-0.18, -0.38], [0.18, -0.38]]) {
    const leg = new THREE.Group(); leg.position.set(x, 0.62, z); model.add(leg);
    mesh(cylGeo, body, leg, 0, -0.3, 0, 0.14, 0.6, 0.14); ball(leg, 0, -0.6, 0.04, 0.09, 0.06, 0.12, body);
    legs.push(leg);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.86, -0.58); model.add(tail);
  mesh(coneGeo, body, tail, 0, 0.18, -0.05, 0.08, 0.4, 0.08).rotation.x = -0.6;
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, model, legs, tail, head, t: random() * 10 };
}

// Keep the dog trotting a little behind and beside its owner, with a drooping leash.
const tmp = new THREE.Vector3(), hand = new THREE.Vector3();
export function stepDog(dog, owner, dt, groundAt) {
  const yaw = owner.model.rotation.y, o = owner.root.position;
  const want = tmp.set(o.x - Math.sin(yaw) * 1.3 + Math.cos(yaw) * 0.75, 0, o.z - Math.cos(yaw) * 1.3 - Math.sin(yaw) * 0.75);
  const p = dog.root.position, dx = want.x - p.x, dz = want.z - p.z, d = Math.hypot(dx, dz);
  const moving = d > 0.08;
  if (moving) { const k = Math.min(1, dt * 5); p.x += dx * k; p.z += dz * k; }
  const face = moving && d > 0.3 ? Math.atan2(dx, dz) : yaw;
  dog.model.rotation.y += Math.atan2(Math.sin(face - dog.model.rotation.y), Math.cos(face - dog.model.rotation.y)) * Math.min(1, dt * 8);
  p.y = THREE.MathUtils.damp(p.y, groundAt(p.x, p.z), 20, dt);
  dog.t += dt * (moving ? 12 : 3);
  dog.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(dog.t + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0; });
  dog.tail.rotation.y = Math.sin(dog.t * 1.6) * 0.6;
  dog.head.rotation.x = moving ? 0 : Math.sin(dog.t * 0.4) * 0.15;
  // Leash from the owner's hand to the collar.
  owner.hand.parent.getWorldPosition(hand); hand.y -= 0.55;
  const collar = tmp.set(p.x + Math.sin(dog.model.rotation.y) * 0.45, p.y + 0.95, p.z + Math.cos(dog.model.rotation.y) * 0.45);
  const pos = dog.leash.geometry.attributes.position;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, sag = Math.sin(t * Math.PI) * 0.35;
    pos.setXYZ(i, hand.x + (collar.x - hand.x) * t, hand.y + (collar.y - hand.y) * t - sag, hand.z + (collar.z - hand.z) * t);
  }
  pos.needsUpdate = true;
}
export function makeLeash() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(27), 3));
  const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#c2456b' })); line.frustumCulled = false;
  return line;
}

// ---------------------------------------------------------------------------
// Rabbits
// ---------------------------------------------------------------------------
export function makeRabbit(random = Math.random) {
  const fur = mat(['#f4f1ec', '#b89a7a', '#8a7360', '#d9c7b0'][Math.floor(random() * 4)], 0.95), pink = mat('#f6a9bd', 0.8), dark = mat('#2a1e1c', 0.4);
  const root = new THREE.Group(), model = new THREE.Group(); root.add(model);
  ball(model, 0, 0.32, -0.05, 0.26, 0.26, 0.34, fur);
  ball(model, 0, 0.55, 0.26, 0.19, 0.18, 0.2, fur);
  for (const sx of [-1, 1]) {
    const ear = ball(model, sx * 0.08, 0.86, 0.2, 0.05, 0.2, 0.07, fur); ear.rotation.z = -sx * 0.15;
    ball(model, sx * 0.08, 0.86, 0.24, 0.025, 0.15, 0.02, pink).rotation.z = -sx * 0.15;
    ball(model, sx * 0.09, 0.6, 0.42, 0.03, 0.03, 0.02, dark);
  }
  ball(model, 0, 0.53, 0.45, 0.03, 0.025, 0.02, pink);
  ball(model, 0, 0.36, -0.4, 0.1, 0.1, 0.1, mat('#ffffff', 0.95));
  for (const sx of [-1, 1]) cube(model, sx * 0.14, 0.08, 0.02, 0.1, 0.12, 0.3, fur, false);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, model, hop: 0, target: null, rest: random() * 2, life: 50 + random() * 70 };
}
// Hop toward a target, pause to nibble, pick a new nearby spot. `canStand(x, z)` keeps it on grass.
export function stepRabbit(r, dt, canStand, random = Math.random) {
  const p = r.root.position;
  r.life -= dt;
  if (!r.target) {
    if ((r.rest -= dt) > 0) { r.model.rotation.x = Math.sin(performance.now() / 160) * 0.05 + 0.08; return; } // nibbling
    for (let i = 0; i < 8; i++) {
      const a = random() * Math.PI * 2, d = 1.2 + random() * 2.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (canStand(x, z)) { r.target = { x, z }; break; }
    }
    if (!r.target) { r.rest = 1; return; }
    r.model.rotation.y = Math.atan2(r.target.x - p.x, r.target.z - p.z);
  }
  const dx = r.target.x - p.x, dz = r.target.z - p.z, d = Math.hypot(dx, dz), step = 2.6 * dt;
  if (d <= step) { p.x = r.target.x; p.z = r.target.z; r.target = null; r.rest = 1.5 + random() * 4; p.y = 0; r.model.rotation.x = 0; return; }
  p.x += dx / d * step; p.z += dz / d * step;
  r.hop += dt * 7;
  p.y = Math.abs(Math.sin(r.hop)) * 0.35;
  r.model.rotation.x = -Math.cos(r.hop) * 0.25;
}
