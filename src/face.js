import * as THREE from 'three';

/*
 * Painted faces. Eyes, brows, nose, mouth, blush and freckles are drawn on a canvas and
 * wrapped on a thin shell over the front of the head, so faces can have big glossy eyes,
 * lashes and soft blush like the concept art, while staying cheap to draw.
 */

// The head is an ellipsoid with these radii (centre at the head group's origin).
export const HR = { x: 0.69, y: 0.67, z: 0.64 };
// The face shell covers this patch of the head (degrees; phi 0 = straight ahead).
const PHI = 70, THETA0 = 50, THETA1 = 125;
const W = 768, H = 384;
const pxPerDegX = W / (2 * PHI), pxPerDegY = H / (THETA1 - THETA0);
const deg = r => r * 180 / Math.PI;
// Head-space point (x right, y up, on the face) → canvas pixel.
const U = (x, y) => [
  (deg(Math.asin(THREE.MathUtils.clamp(x / HR.x, -1, 1))) + PHI) * pxPerDegX,
  (deg(Math.acos(THREE.MathUtils.clamp(y / HR.y, -1, 1))) - THETA0) * pxPerDegY,
];
const SX = pxPerDegX * deg(1 / HR.x), SY = pxPerDegY * deg(1 / HR.y); // pixels per head unit

export const faceGeo = (() => {
  const g = new THREE.SphereGeometry(1, 36, 20, Math.PI / 2 - THREE.MathUtils.degToRad(PHI), THREE.MathUtils.degToRad(2 * PHI), THREE.MathUtils.degToRad(THETA0), THREE.MathUtils.degToRad(THETA1 - THETA0));
  g.scale(HR.x * 1.006, HR.y * 1.006, HR.z * 1.006);
  return g;
})();

const shade = (hex, f) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;
const lighten = (hex, f) => { const c = new THREE.Color(hex); return `#${c.lerp(new THREE.Color('#ffffff'), f).getHexString()}`; };

function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2); }
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

function paintEye(ctx, look, side) {
  const [cx, cy] = U(side * 0.245, -0.035);
  const w = 0.205 * SX, h = 0.25 * SY, ink = '#2a1a1e';
  const girl = look.body !== 'boy';
  if (look.eyeStyle === 'happy') {
    ctx.strokeStyle = ink; ctx.lineWidth = h * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.12, w * 0.46, h * 0.3, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    if (girl || look.eyeStyle === 'lashes') { ctx.lineWidth = h * 0.06; ctx.beginPath(); ctx.moveTo(cx + side * w * 0.42, cy + h * 0.02); ctx.lineTo(cx + side * w * 0.6, cy - h * 0.1); ctx.stroke(); }
    return;
  }
  // White of the eye with a soft shadow under the lid.
  ellipse(ctx, cx, cy, w / 2, h / 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); ellipse(ctx, cx, cy, w / 2, h / 2); ctx.clip();
  const sh = ctx.createLinearGradient(0, cy - h / 2, 0, cy); sh.addColorStop(0, 'rgba(120,90,110,.35)'); sh.addColorStop(1, 'rgba(120,90,110,0)');
  ctx.fillStyle = sh; ctx.fillRect(cx - w, cy - h, w * 2, h);
  // Iris: deep at the top, glowing toward the bottom.
  const ix = cx, iy = cy + h * 0.07, ir = w * 0.43, iry = h * 0.42;
  const g = ctx.createRadialGradient(ix, iy + iry * 0.45, 0, ix, iy, iry * 1.05);
  g.addColorStop(0, lighten(look.eyes, 0.55)); g.addColorStop(0.45, look.eyes); g.addColorStop(1, shade(look.eyes, 0.45));
  ellipse(ctx, ix, iy, ir, iry); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = w * 0.035; ctx.strokeStyle = shade(look.eyes, 0.35); ctx.stroke();
  ellipse(ctx, ix, iy + h * 0.02, ir * 0.46, iry * 0.5); ctx.fillStyle = '#1b1216'; ctx.fill();
  // Shine.
  ctx.fillStyle = '#ffffff';
  if (look.eyeStyle === 'sparkle') { star(ctx, ix + ir * 0.35, iy - iry * 0.35, w * 0.2); star(ctx, ix - ir * 0.4, iy + iry * 0.42, w * 0.09); ellipse(ctx, ix - ir * 0.05, iy + iry * 0.1, w * 0.04, w * 0.04); ctx.fill(); }
  else { ellipse(ctx, ix + ir * 0.32, iy - iry * 0.32, w * 0.15, h * 0.13); ctx.fill(); ctx.globalAlpha = 0.85; ellipse(ctx, ix - ir * 0.35, iy + iry * 0.42, w * 0.07, h * 0.06); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
  // Upper lid line, thicker at the outer corner.
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2 + 1, h / 2 + 1, 0, Math.PI * 1.02, Math.PI * 1.98);
  ctx.ellipse(cx, cy + h * 0.06, w / 2 * 0.98, h / 2 * 0.9, 0, Math.PI * 1.98, Math.PI * 1.02, true);
  ctx.closePath(); ctx.fill();
  ctx.lineCap = 'round'; ctx.strokeStyle = ink;
  const ox = cx + side * w * 0.47, oy = cy - h * 0.12;
  if (look.eyeStyle === 'lashes' || girl) {
    const n = look.eyeStyle === 'lashes' ? 3 : 1;
    for (let k = 0; k < n; k++) {
      ctx.lineWidth = h * (0.07 - k * 0.012);
      ctx.beginPath(); ctx.moveTo(ox - side * k * w * 0.13, oy - k * h * 0.1);
      ctx.quadraticCurveTo(ox + side * w * (0.12 - k * 0.04), oy - h * (0.08 + k * 0.1), ox + side * w * (0.2 - k * 0.07), oy - h * (0.2 + k * 0.1));
      ctx.stroke();
    }
  }
  // A faint lower lash line.
  ctx.lineWidth = h * 0.025; ctx.strokeStyle = 'rgba(42,26,30,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
}

function paintFace(look) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const boy = look.body === 'boy';
  // Blush.
  if (look.blush) for (const sx of [-1, 1]) {
    const [bx, by] = U(sx * 0.37, -0.165), r = 0.12 * SX;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, 'rgba(244,128,150,.6)'); g.addColorStop(1, 'rgba(244,128,150,0)');
    ctx.fillStyle = g; ellipse(ctx, bx, by, r, r * 0.7); ctx.fill();
  }
  // Freckles.
  if (look.freckles) { ctx.fillStyle = 'rgba(166,98,70,.75)'; for (const sx of [-1, 1]) for (const [x, y] of [[0.27, -0.12], [0.33, -0.15], [0.39, -0.115], [0.31, -0.09], [0.36, -0.07]]) { const [fx, fy] = U(sx * x, y); ellipse(ctx, fx, fy, 3.2, 3); ctx.fill(); } }
  for (const sx of [-1, 1]) paintEye(ctx, look, sx);
  // Brows.
  ctx.strokeStyle = shade(look.hairColor, 0.62); ctx.lineCap = 'round'; ctx.lineWidth = boy ? 11 : 7.5;
  for (const sx of [-1, 1]) {
    const [a0, b0] = U(sx * 0.17, 0.165), [a1, b1] = U(sx * 0.25, 0.2), [a2, b2] = U(sx * 0.34, 0.165);
    ctx.beginPath(); ctx.moveTo(a0, b0); ctx.quadraticCurveTo(a1, b1 - 6, a2, b2 + (boy ? 0 : 3)); ctx.stroke();
  }
  // Nose: a soft little shadow with a highlight.
  { const [nx, ny] = U(0, -0.125); ctx.fillStyle = shade(look.skin, 0.78); ctx.globalAlpha = 0.55; ellipse(ctx, nx, ny + 3, 0.035 * SX, 0.022 * SY); ctx.fill(); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; ellipse(ctx, nx - 3, ny - 4, 4, 3); ctx.fill(); ctx.globalAlpha = 1; }
  // Mouth.
  const [mx, my] = U(0, -0.25), lip = '#7a2a38';
  ctx.lineCap = 'round'; ctx.strokeStyle = lip;
  if (look.smile === 'grin') {
    const mw = 0.1 * SX, mh = 0.1 * SY;
    ctx.beginPath(); ctx.moveTo(mx - mw, my - mh * 0.15); ctx.quadraticCurveTo(mx, my - mh * 0.35, mx + mw, my - mh * 0.15); ctx.quadraticCurveTo(mx + mw * 0.8, my + mh * 1.0, mx, my + mh * 1.0); ctx.quadraticCurveTo(mx - mw * 0.8, my + mh * 1.0, mx - mw, my - mh * 0.15); ctx.closePath();
    ctx.fillStyle = '#8a2a3a'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - mw, my - mh * 0.4, mw * 2, mh * 0.42);
    ctx.fillStyle = '#f07a8e'; ellipse(ctx, mx, my + mh * 0.95, mw * 0.6, mh * 0.45); ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = '#5a1e28'; ctx.stroke();
  } else {
    const r = (look.smile === 'small' ? 0.055 : 0.085) * SX;
    ctx.lineWidth = look.smile === 'small' ? 6 : 7;
    ctx.beginPath(); ctx.arc(mx, my - r * 0.75, r, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

const faceCache = new Map();
/** The face material for a look (shared between characters with the same face). */
export function faceMaterial(look) {
  const key = ['body', 'eyes', 'eyeStyle', 'hairColor', 'skin', 'blush', 'freckles', 'smile'].map(k => look[k]).join('|');
  if (!faceCache.has(key)) {
    faceCache.set(key, new THREE.MeshStandardMaterial({
      map: paintFace(look), transparent: true, roughness: 0.55, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
  }
  return faceCache.get(key);
}
