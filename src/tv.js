import * as THREE from 'three';

/*
 * Sugarbell TV: five animated stations drawn live onto the screen of whichever TV you're
 * watching. Everything is procedural canvas drawing, and some shows mention your own shop.
 */
export const STATIONS = [
  { name: 'Sugarbell News', short: 'NEWS' },
  { name: 'Wild Sugarbell', short: 'WILDLIFE' },
  { name: 'Gummy & Pop!', short: 'CARTOONS' },
  { name: 'Sugarbell Sports', short: 'SPORTS' },
  { name: 'Business Report', short: 'BUSINESS' },
];

const W = 640, H = 376; // matches the TV's 1.7 : 1 screen
const font = (size, weight = 800) => `${weight} ${size}px "Fredoka", "DM Sans", Arial, sans-serif`;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const wave = (t, s = 1) => Math.sin(t * s);

export function createTV() {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  let switchedAt = -1, lastDraw = -1;
  // A random-walk price line for the business channel.
  const market = Array.from({ length: 80 }, (_, i) => 50 + Math.sin(i / 6) * 8 + Math.sin(i / 2.3) * 3);
  let marketClock = 0;
  const score = { home: 2, away: 1, nextGoal: 18 };

  function bug(n) { // station logo in the corner
    g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, W - 112, 12, 98, 30, 10); g.fill();
    g.fillStyle = '#c2456b'; g.font = font(17); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`SBN ${n + 1}`, W - 63, 28);
  }
  function ticker(items, t, bg, fg) {
    g.fillStyle = bg; g.fillRect(0, H - 34, W, 34);
    g.fillStyle = fg; g.font = font(17, 700); g.textAlign = 'left'; g.textBaseline = 'middle';
    const text = items.join('   •   ') + '   •   ';
    const tw = g.measureText(text).width, x = -((t * 70) % tw);
    g.fillText(text, x, H - 17); g.fillText(text, x + tw, H - 17);
  }
  function caption(text, y = H - 70) {
    g.font = font(19, 700); g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + 28;
    g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, W / 2 - w / 2, y - 17, w, 34, 10); g.fill();
    g.fillStyle = '#fff'; g.fillText(text, W / 2, y);
  }
  const cycle = (list, t, every) => list[Math.floor(t / every) % list.length];

  // 1 — News: an anchor at the desk, a headline graphic and a scrolling ticker.
  function news(t, dt, info) {
    const bgd = g.createLinearGradient(0, 0, 0, H); bgd.addColorStop(0, '#1f4e8c'); bgd.addColorStop(1, '#0d2546');
    g.fillStyle = bgd; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
    for (let x = -40; x < W; x += 46) { g.beginPath(); g.moveTo(x + (t * 8) % 46, 0); g.lineTo(x + 120 + (t * 8) % 46, H); g.stroke(); }
    // Over-the-shoulder graphic.
    g.fillStyle = '#fff'; rr(g, 360, 46, 230, 140, 14); g.fill();
    g.fillStyle = '#ffe3ea'; rr(g, 368, 54, 214, 124, 10); g.fill();
    const story = cycle(['candy', 'sun', 'gazebo'], t, 6);
    g.save(); g.translate(475, 116);
    if (story === 'candy') { g.rotate(wave(t, 2) * 0.15); g.fillStyle = '#e0577f'; rr(g, -60, -18, 120, 36, 8); g.fill(); g.fillStyle = '#e5ad55'; g.fillRect(-70, -18, 14, 36); g.fillRect(56, -18, 14, 36); g.fillStyle = '#fff4e6'; g.fillRect(-18, -18, 36, 36); }
    else if (story === 'sun') { g.fillStyle = '#ffd166'; g.beginPath(); g.arc(0, -6, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; for (const [dx, r] of [[-30, 18], [0, 24], [30, 18]]) { g.beginPath(); g.arc(dx, 26, r, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) { g.fillStyle = ['#f37c9c', '#7bd389', '#8fb8ff'][i % 3]; g.fillRect(-40 + i * 16, 44 + ((t * 40 + i * 13) % 20), 4, 9); } }
    else { g.fillStyle = '#e98aa3'; g.beginPath(); g.moveTo(-60, -10); g.lineTo(0, -48); g.lineTo(60, -10); g.fill(); g.fillStyle = '#fff'; for (const x of [-48, -16, 16, 48]) g.fillRect(x - 3, -10, 6, 54); g.fillRect(-64, 40, 128, 8); }
    g.restore();
    // Anchor.
    const ax = 190, talk = Math.abs(wave(t, 11)) * (wave(t, 1.3) > -0.4 ? 1 : 0.1);
    g.fillStyle = '#c95676'; rr(g, ax - 70, 170, 140, 140, 40); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(ax - 20, 172); g.lineTo(ax, 205); g.lineTo(ax + 20, 172); g.fill();
    g.fillStyle = '#f3cfae'; g.beginPath(); g.arc(ax, 128, 50, 0, 7); g.fill();
    g.fillStyle = '#5a3a26'; g.beginPath(); g.arc(ax, 112, 54, Math.PI, 0); g.fill(); g.fillRect(ax - 54, 110, 16, 50); g.fillRect(ax + 38, 110, 16, 50);
    const blink = (t % 4) < 0.12 ? 1 : 7;
    g.fillStyle = '#2a1e1c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(ax + s * 18, 128, 6, blink, 0, 0, 7); g.fill(); }
    g.fillStyle = '#8a3a3a'; g.beginPath(); g.ellipse(ax, 152, 12, 2 + talk * 7, 0, 0, 7); g.fill();
    // Desk.
    g.fillStyle = '#e8eef7'; rr(g, 40, 250, 560, 80, 16); g.fill();
    g.fillStyle = '#c2456b'; g.fillRect(40, 268, 560, 10);
    // Lower third and ticker.
    g.fillStyle = '#d4544c'; g.fillRect(0, H - 92, 150, 40); g.fillStyle = '#fff'; g.fillRect(150, H - 92, W - 150, 40);
    g.font = font(18); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('BREAKING', 75, H - 72);
    g.textAlign = 'left'; g.fillStyle = '#1d2a44';
    g.fillText(cycle(info.headlines, t, 6), 164, H - 72);
    ticker(info.headlines, t, '#0d2546', '#ffe9a8');
    bug(0);
  }

  // 2 — Wildlife: a meadow at golden hour, a grazing deer, birds, butterflies, a narrator.
  function wildlife(t) {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8fd0f0'); sky.addColorStop(0.7, '#fde6b8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(520, 90, 38, 0, 7); g.fill();
    const hills = (color, base, amp, speed, freq) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 10) g.lineTo(x, base + Math.sin((x + t * speed) / freq) * amp + Math.sin((x + t * speed) / (freq * 0.43)) * amp * 0.4);
      g.lineTo(W, H); g.fill();
    };
    hills('#9cc4a0', 190, 22, 6, 90); hills('#7fb36a', 235, 18, 14, 70); hills('#5e9a5a', 285, 12, 26, 55);
    // Trees drifting by.
    for (let i = 0; i < 5; i++) {
      const x = ((i * 170 - t * 26) % (W + 120) + W + 120) % (W + 120) - 60;
      g.fillStyle = '#6b4a34'; g.fillRect(x - 5, 232, 10, 40);
      g.fillStyle = '#3f7a52'; g.beginPath(); g.arc(x, 222, 30, 0, 7); g.fill();
    }
    // Deer grazing (head dips down and up).
    const dx = 300, dy = 270, dip = (Math.sin(t * 0.8) + 1) / 2;
    g.fillStyle = '#b07a4e';
    rr(g, dx - 55, dy - 50, 110, 46, 22); g.fill();
    for (const lx of [-40, -22, 22, 40]) g.fillRect(dx + lx - 4, dy - 10, 8, 48);
    g.save(); g.translate(dx + 46, dy - 40); g.rotate(-0.6 + dip * 1.4);
    g.fillRect(-6, -40, 14, 44); g.beginPath(); g.ellipse(4, -46, 18, 12, 0.4, 0, 7); g.fill();
    g.strokeStyle = '#6b4a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -56); g.lineTo(-10, -76); g.moveTo(-6, -66); g.lineTo(-16, -70); g.moveTo(10, -56); g.lineTo(14, -78); g.stroke();
    g.fillStyle = '#2a1e1c'; g.beginPath(); g.arc(10, -48, 2.5, 0, 7); g.fill();
    g.restore();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(dx - 56, dy - 40, 9, 7, 0, 0, 7); g.fill();
    // Birds and butterflies.
    g.strokeStyle = '#3a3a44'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const bx = ((t * 45 + i * 140) % (W + 100)) - 50, by = 70 + i * 22 + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 10 + i) * 8;
      g.beginPath(); g.moveTo(bx - 14, by - f); g.quadraticCurveTo(bx - 6, by - 4, bx, by); g.quadraticCurveTo(bx + 6, by - 4, bx + 14, by - f); g.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const bx = 120 + i * 180 + Math.sin(t * 0.9 + i * 2) * 50, by = 300 + Math.cos(t * 1.3 + i) * 20, f = Math.abs(Math.sin(t * 14 + i));
      g.fillStyle = ['#f37c9c', '#ffd166', '#c98bdb'][i];
      g.beginPath(); g.ellipse(bx - 6 * f, by, 7 * f + 1, 9, -0.4, 0, 7); g.ellipse(bx + 6 * f, by, 7 * f + 1, 9, 0.4, 0, 7); g.fill();
    }
    caption(cycle(['The meadow deer wakes with the sunrise…', 'Songbirds return to the orchards every spring.', 'Butterflies love the flowers in Sugarbell Park.', 'Quietly, she nibbles the sweetest clover.'], t, 6));
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = font(22); g.textAlign = 'left'; g.fillText('Wild Sugarbell', 18, 30);
    bug(1);
  }

  // 3 — Cartoons: Gummy the gumdrop chases Pop the lollipop across candy hills.
  function cartoons(t) {
    g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const cx = ((i * 200 - t * 20) % (W + 200) + W + 200) % (W + 200) - 100; g.fillStyle = '#fff'; for (const [dx, r] of [[0, 26], [26, 20], [-26, 18]]) { g.beginPath(); g.arc(cx + dx, 60 + i * 12, r, 0, 7); g.fill(); } }
    g.fillStyle = '#ffb3cf'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, 280 + Math.sin((x + t * 120) / 60) * 14);
    g.lineTo(W, H); g.fill();
    for (let x = -40; x < W + 40; x += 40) { g.fillStyle = '#fff'; g.fillRect(((x - t * 120) % (W + 80) + W + 80) % (W + 80) - 40, 300, 18, 8); }
    const run = (t * 1.4) % 6, ph = run / 6, pop = 80 + ph * 520, gum = pop - 150 + Math.sin(t * 3) * 20;
    // Pop the lollipop, hopping.
    const py = 240 - Math.abs(Math.sin(t * 7)) * 34;
    g.fillStyle = '#fff'; g.fillRect(pop - 3, py, 6, 46);
    g.save(); g.translate(pop, py); g.rotate(t * 6);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#e0457d'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 28, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.fill(); }
    g.restore();
    g.fillStyle = '#2a1e1c'; for (const s of [-1, 1]) { g.beginPath(); g.arc(pop + s * 9, py - 4, 4, 0, 7); g.fill(); }
    // Gummy the gumdrop, squashing and stretching.
    const squash = 1 + Math.sin(t * 9) * 0.18, gy = 280;
    g.save(); g.translate(gum, gy); g.scale(1 / squash, squash);
    g.fillStyle = '#7bd389'; g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(-34, -70, 0, -72); g.quadraticCurveTo(34, -70, 34, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; for (const [x, y] of [[-14, -40], [8, -55], [16, -22], [-6, -18]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.restore();
    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(gum + s * 11, gy - 40 * squash, 8, 0, 7); g.fill(); }
    g.fillStyle = '#2a1e1c'; for (const s of [-1, 1]) { g.beginPath(); g.arc(gum + s * 11 + 3, gy - 40 * squash, 4, 0, 7); g.fill(); }
    g.strokeStyle = '#2a1e1c'; g.lineWidth = 3; g.beginPath(); g.arc(gum, gy - 24 * squash, 9, 0.2, Math.PI - 0.2); g.stroke();
    if (run > 5.2) { g.fillStyle = '#ffd166'; g.font = font(54); g.textAlign = 'center'; g.fillText('BOING!', W / 2, 150 + Math.sin(t * 20) * 4); }
    g.fillStyle = '#e0457d'; g.font = font(34); g.textAlign = 'left'; g.textBaseline = 'top';
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeText('Gummy & Pop!', 18, 14); g.fillText('Gummy & Pop!', 18, 14);
    caption(cycle(['"Come back here, Pop!"', '"You\'ll never catch me, Gummy!"', '(audience giggles)', '"Wait for meee!"'], t, 4.5), H - 30);
    bug(2);
  }

  // 4 — Sports: Sugarbell Sprinkles vs Maple Mints, live from the pitch.
  function sports(t, dt) {
    g.fillStyle = '#4f9a4f'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5aa55a' : '#4f9a4f'; g.fillRect(i * W / 8, 40, W / 8, H - 40); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
    g.strokeRect(20, 52, W - 40, H - 72); g.beginPath(); g.moveTo(W / 2, 52); g.lineTo(W / 2, H - 20); g.stroke();
    g.beginPath(); g.arc(W / 2, (H + 32) / 2, 40, 0, 7); g.stroke();
    for (const x of [20, W - 20]) { g.strokeRect(x === 20 ? 20 : W - 90, 140, 70, 140); g.fillStyle = '#fff'; g.fillRect(x === 20 ? 8 : W - 20, 180, 12, 60); }
    const bx = W / 2 + Math.sin(t * 0.7) * 230 + Math.sin(t * 1.9) * 40, by = (H + 32) / 2 + Math.sin(t * 1.1) * 90;
    for (let i = 0; i < 10; i++) {
      const team = i < 5, homeX = team ? 140 + (i % 5) * 60 : W - 140 - (i % 5) * 60, homeY = 100 + ((i * 53) % 230);
      const px = homeX + (bx - homeX) * 0.35 + Math.sin(t * 1.5 + i) * 18, py = homeY + (by - homeY) * 0.35 + Math.cos(t * 1.3 + i) * 14;
      g.fillStyle = team ? '#e86a92' : '#5cc8c8'; g.beginPath(); g.arc(px, py, 11, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = font(11); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i % 5 + 7), px, py);
    }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.stroke();
    score.nextGoal -= dt;
    if (score.nextGoal <= 0) { if (Math.random() < 0.55) score.home++; else score.away++; score.nextGoal = 16 + Math.random() * 14; score.flash = 2.2; }
    g.fillStyle = 'rgba(20,20,30,.85)'; rr(g, 14, 8, 300, 34, 8); g.fill();
    g.font = font(17); g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#ffb3cf'; g.fillText('SPRINKLES', 24, 25); g.fillStyle = '#fff'; g.fillText(`${score.home} – ${score.away}`, 128, 25);
    g.fillStyle = '#a8f0f0'; g.fillText('MINTS', 182, 25); g.fillStyle = '#ffd166'; g.fillText(`${45 + Math.floor(t / 2) % 45}'`, 262, 25);
    if ((score.flash ?? 0) > 0) { score.flash -= dt; g.fillStyle = '#ffd166'; g.font = font(70); g.textAlign = 'center'; g.strokeStyle = '#c2456b'; g.lineWidth = 8; g.strokeText('GOAL!', W / 2, 190); g.fillText('GOAL!', W / 2, 190); }
    caption(cycle(['What a pass down the wing!', 'The Sprinkles are pressing forward…', 'Big save by the Mints keeper!', 'The crowd is on its feet here in Sugarbell!'], t, 5), H - 40);
    bug(3);
  }

  // 5 — Business: market chart, ingredient prices and a report on your own shop.
  function business(t, dt, info) {
    g.fillStyle = '#0f1b33'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = font(24); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('Sugarbell Business Report', 18, 14);
    marketClock += dt;
    while (marketClock > 0.25) { marketClock -= 0.25; market.shift(); market.push(Math.max(20, Math.min(80, market[market.length - 1] + (Math.random() - 0.47) * 4))); }
    const cx = 18, cy = 60, cw = 380, ch = 190;
    g.fillStyle = '#16264a'; rr(g, cx, cy, cw, ch, 10); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(cx, cy + i * ch / 4); g.lineTo(cx + cw, cy + i * ch / 4); g.stroke(); }
    const up = market[market.length - 1] >= market[market.length - 20];
    g.strokeStyle = up ? '#7bd389' : '#ff8f7a'; g.lineWidth = 3; g.beginPath();
    market.forEach((v, i) => { const x = cx + 6 + i * (cw - 12) / (market.length - 1), y = cy + ch - 8 - (v - 20) / 60 * (ch - 16); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    g.fillStyle = '#cfe0ff'; g.font = font(15, 700); g.fillText(`CANDY INDEX  ${market[market.length - 1].toFixed(1)}  ${up ? '▲' : '▼'}`, cx + 12, cy + 10);
    const rows = [
      ['COCOA', `$${info.prices.chocolate.toFixed(2)}`, wave(t, 0.7) > 0], ['SUGAR', `$${info.prices.sugar.toFixed(2)}`, wave(t, 0.5) > 0.2],
      ['CHOC BAR', `$${info.prices.bar.toFixed(2)}`, true], ['GUMDROP CO', `$${(12 + wave(t, 0.3) * 2).toFixed(2)}`, wave(t, 0.3) > 0],
    ];
    rows.forEach(([name, price, upp], i) => {
      const y = 66 + i * 46; g.fillStyle = '#16264a'; rr(g, 414, y, 208, 38, 8); g.fill();
      g.fillStyle = '#fff'; g.font = font(16); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(name, 426, y + 19);
      g.textAlign = 'right'; g.fillStyle = upp ? '#7bd389' : '#ff8f7a'; g.fillText(`${price} ${upp ? '▲' : '▼'}`, 610, y + 19);
    });
    g.fillStyle = '#ffe9a8'; rr(g, 18, 262, 604, 44, 10); g.fill();
    g.fillStyle = '#5a3a1c'; g.font = font(18); g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(`${info.shopName}: $${info.coins} in the bank · ${info.sold} bar${info.sold === 1 ? '' : 's'} sold`, 32, 284);
    ticker(['Cocoa futures steady', 'Sugar harvest looks sweet this year', 'Small shops lead the Candy Festival boom', `${info.shopName} opens on Sugarbell Lane`, 'Analysts: "Sprinkles are a growth market"'], t, '#c2456b', '#fff');
    bug(4);
  }

  function noise(amount) {
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i] * (1 - amount) + v * amount; d[i + 1] = d[i + 1] * (1 - amount) + v * amount; d[i + 2] = d[i + 2] * (1 - amount) + v * amount; }
    g.putImageData(img, 0, 0);
  }

  return {
    material,
    switched(now) { switchedAt = now; },
    // Draw the station at ~24 fps.
    draw(station, now, info) {
      if (now - lastDraw < 1 / 24) return;
      const dt = lastDraw < 0 ? 0 : Math.min(0.2, now - lastDraw); lastDraw = now;
      [news, wildlife, cartoons, sports, business][station](now, dt, info);
      const since = now - switchedAt;
      if (since < 0.35) noise(1 - since / 0.35 * 0.6);
      texture.needsUpdate = true;
    },
  };
}
