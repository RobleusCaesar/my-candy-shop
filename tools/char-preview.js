/*
 * Dev-only character sheet: renders a grid of characters over the page, large, so looks can
 * be compared side by side. In the dev server's console:
 *   const p = await import('/my-candy-shop/tools/char-preview.js'); p.sheet([{ hair: 'bob' }, ...], { angle: 0.4 })
 *   p.close()
 */
import * as THREE from 'three';
import { buildCharacter, DEFAULT_LOOK } from '../src/character.js';

let overlay = null, renderer = null;
export function close() { overlay?.remove(); overlay = null; renderer?.dispose(); renderer = null; }

export function sheet(looks, { angle = 0.35, frame = 'full', cols = Math.min(4, looks.length), w = innerWidth, h = innerHeight, bg = '#f6e6ec' } = {}) {
  close();
  overlay = document.createElement('div');
  Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: 9999, background: bg });
  document.body.append(overlay);
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true;
  renderer.setScissorTest(true);
  overlay.append(renderer.domElement);
  const rows = Math.ceil(looks.length / cols), cw = Math.floor(w / cols), chh = Math.floor(h / rows);
  const frames = { full: [[0, 1.8, 8.6], [0, 1.62, 0]], head: [[0, 2.5, 4.3], [0, 2.35, 0]], feet: [[0.8, 0.8, 2.6], [0, 0.35, 0]] };
  looks.forEach((lk, i) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
    scene.add(new THREE.HemisphereLight('#ffffff', '#e2c4cc', 1.9));
    const key = new THREE.DirectionalLight('#fff4e6', 2.6); key.position.set(3, 6, 5); scene.add(key);
    const rim = new THREE.DirectionalLight('#ffd6e6', 1.2); rim.position.set(-4, 3, -4); scene.add(rim);
    const model = new THREE.Group(); scene.add(model);
    buildCharacter(model, { ...DEFAULT_LOOK, accessory: 'none', apron: 'none', ...lk });
    model.rotation.y = typeof angle === 'number' ? angle : angle[i % angle.length];
    const cam = new THREE.PerspectiveCamera(30, cw / chh, 0.1, 50);
    const [p, t] = Array.isArray(frame) ? frame : frames[frame]; cam.position.set(...p); cam.lookAt(...t);
    const x = (i % cols) * cw, y = h - (Math.floor(i / cols) + 1) * chh;
    renderer.setViewport(x, y, cw, chh); renderer.setScissor(x, y, cw, chh);
    renderer.render(scene, cam);
  });
  return `${looks.length} characters`;
}
