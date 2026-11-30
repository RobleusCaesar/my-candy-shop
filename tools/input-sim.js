/*
 * Keyboard simulations for the hero's movement (dev only).
 *
 * In the dev server's browser console, after starting a game:
 *   const sim = await import('/my-candy-shop/tools/input-sim.js'); sim.runAll()
 *
 * Each scenario plays key presses the way a real keyboard sends them: one keydown on press,
 * then — after a 0.5 s delay — auto-repeat keydowns every 33 ms, but only for the most
 * recently pressed key (that's how Windows and macOS behave), and a keyup on release.
 * Collisions are switched off so only the input handling is being measured.
 *
 * Counts, per scenario:
 *   stall — frames where a direction key is held but the hero stands still
 *   ghost — frames where nothing is held (for 0.4 s+) but the hero keeps walking
 */
const DIRS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const DT = 1 / 60;

function fire(type, code, repeat = false) {
  dispatchEvent(new KeyboardEvent(type, { code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code, repeat, bubbles: true }));
}

export function run(name, script, { dur = 6, lostKeyups = [], extra = [] } = {}) {
  const g = window.game, realNow = performance.now.bind(performance);
  let vt = realNow();
  performance.now = () => vt;
  const savedColliders = g.colliders.splice(0);
  const home = { x: 0, z: -17 };
  g.teleport(home.x, home.z, 0);
  const events = [...script, ...extra].sort((a, b) => a[0] - b[0]);
  const phys = new Map();
  let lastPressed = null, nextRepeat = Infinity, i = 0, lastChange = 0, stall = 0, ghost = 0, frames = 0;
  let prev = { x: home.x, z: home.z };
  try {
    for (let t = 0; t < dur; t += DT) {
      while (i < events.length && events[i][0] <= t) {
        const [, type, code] = events[i++];
        if (type === 'down') { if (phys.has(code)) continue; phys.set(code, t); lastPressed = code; nextRepeat = t + 0.5; fire('keydown', code); }
        else if (type === 'up') { if (!phys.has(code)) continue; phys.delete(code); if (code === lastPressed) nextRepeat = Infinity; if (!lostKeyups.includes(code)) fire('keyup', code); }
        else if (type === 'contextmenu') g.renderer.domElement.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
        lastChange = t;
      }
      if (t >= nextRepeat && phys.has(lastPressed)) { fire('keydown', lastPressed, true); nextRepeat += 0.033; }
      vt += DT * 1000;
      g.tick(DT);
      const p = g.player.position, moved = Math.hypot(p.x - prev.x, p.z - prev.z) > 0.01;
      prev = { x: p.x, z: p.z };
      if (Math.hypot(p.x - home.x, p.z - home.z) > 30) { g.teleport(home.x, home.z); prev = { ...home }; }
      const holding = [...phys.keys()].some(c => DIRS[c]);
      if (t - lastChange > 0.25) {
        frames++;
        if (holding && !moved) stall++;
        if (!holding && moved && t - lastChange > (lostKeyups.length ? 1.6 : 0.4)) ghost++;
      }
    }
  } finally {
    for (const c of phys.keys()) fire('keyup', c);
    g.colliders.push(...savedColliders);
    performance.now = realNow;
    for (let k = 0; k < 20; k++) g.tick(DT);
  }
  return { name, stall, ghost, frames };
}

// A child mashing keys: overlapping presses of random direction keys, held for random times.
function mash(seed) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
  const pool = rnd() < 0.5 ? codes.slice(0, 4) : codes;
  const out = [];
  let t = 0.1;
  while (t < 5) {
    const code = pool[Math.floor(rnd() * pool.length)], hold = 0.08 + rnd() ** 2 * 2.5;
    out.push([t, 'down', code], [t + hold, 'up', code]);
    t += 0.05 + rnd() * 0.7;
  }
  return out;
}

export const SCENARIOS = [
  ['hold W', [[0, 'down', 'KeyW'], [4, 'up', 'KeyW']]],
  ['hold W, add D, let go of D (W still held)', [[0, 'down', 'KeyW'], [1, 'down', 'KeyD'], [2.5, 'up', 'KeyD'], [5, 'up', 'KeyW']]],
  ['W + D together (diagonal)', [[0, 'down', 'KeyW'], [0.02, 'down', 'KeyD'], [4, 'up', 'KeyW'], [4, 'up', 'KeyD']]],
  ['hold D, tap W a few times', [[0, 'down', 'KeyD'], ...[1, 2, 3].flatMap(t => [[t, 'down', 'KeyW'], [t + 0.3, 'up', 'KeyW']]), [5, 'up', 'KeyD']]],
  ['hold W, press S too (opposite keys)', [[0, 'down', 'KeyW'], [1.5, 'down', 'KeyS'], [3, 'up', 'KeyS'], [5, 'up', 'KeyW']]],
  ['three keys at once: W + A + D', [[0, 'down', 'KeyW'], [0.5, 'down', 'KeyA'], [1, 'down', 'KeyD'], [3, 'up', 'KeyA'], [4, 'up', 'KeyD'], [5, 'up', 'KeyW']]],
  ['roll W → D → S → A, overlapping', [[0, 'down', 'KeyW'], [1, 'down', 'KeyD'], [1.3, 'up', 'KeyW'], [2.2, 'down', 'KeyS'], [2.5, 'up', 'KeyD'], [3.4, 'down', 'KeyA'], [3.7, 'up', 'KeyS'], [5, 'up', 'KeyA']]],
  ['arrow + WASD mix', [[0, 'down', 'ArrowUp'], [1, 'down', 'KeyD'], [2, 'up', 'ArrowUp'], [2.5, 'down', 'ArrowLeft'], [4, 'up', 'KeyD'], [5, 'up', 'ArrowLeft']]],
  ['right-click while walking', [[0, 'down', 'KeyW'], [4, 'up', 'KeyW']], { extra: [[1.5, 'contextmenu', '']] }],
  ['lost key-up (must stop by itself)', [[0, 'down', 'KeyW'], [1.5, 'up', 'KeyW']], { lostKeyups: ['KeyW'] }],
  ['walk W, tap E mid-walk', [[0, 'down', 'KeyW'], [1.2, 'down', 'KeyE'], [1.35, 'up', 'KeyE'], [5, 'up', 'KeyW']]],
  ['W + D, D release lost', [[0, 'down', 'KeyW'], [1, 'down', 'KeyD'], [2, 'up', 'KeyD'], [3, 'up', 'KeyW']], { lostKeyups: ['KeyD'] }],
  ['W + D, both releases lost', [[0, 'down', 'KeyW'], [1, 'down', 'KeyD'], [2, 'up', 'KeyD'], [2, 'up', 'KeyW']], { lostKeyups: ['KeyD', 'KeyW'] }],
  ...Array.from({ length: 30 }, (_, k) => [`random mashing #${k + 1}`, mash(k * 7919 + 13), { dur: 6 }]),
];

export function runAll() {
  const results = SCENARIOS.map(([name, script, opts]) => run(name, script, opts));
  const total = results.reduce((a, r) => ({ stall: a.stall + r.stall, ghost: a.ghost + r.ghost, frames: a.frames + r.frames }), { stall: 0, ghost: 0, frames: 0 });
  return { total, bad: results.filter(r => r.stall || r.ghost), results };
}
