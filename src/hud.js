import { ITEMS, GUMMY_COLORS, carried, bagSize, goalStep } from './economy.js';

// Small inline icons so the HUD needs no image files.
export const ICONS = {
  chocolate: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="9" width="26" height="22" rx="3" fill="#6b3f2a"/><path d="M7 16h26M7 23h26M16 9v22M24 9v22" stroke="#4a2a1b" stroke-width="2"/><rect x="9" y="11" width="5" height="3" rx="1" fill="#8a5a40"/></svg>`,
  sugar: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11 12c0-3 18-3 18 0l3 20c0 3-24 3-24 0z" fill="#fffaf0" stroke="#d9cdb7" stroke-width="1.5"/><path d="M13 12c2-4 12-4 14 0" fill="none" stroke="#d9cdb7" stroke-width="2"/><rect x="12" y="19" width="16" height="7" rx="2" fill="#87b7cf"/></svg>`,
  gelatin: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="8" width="22" height="26" rx="3" fill="#fbe7c6" stroke="#d9b98a" stroke-width="1.5"/><rect x="9" y="15" width="22" height="9" fill="#f3a6bd"/><circle cx="20" cy="29" r="3" fill="#f6d04d"/></svg>`,
  gummyBag: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 12h20l2 22H8z" fill="#eaf6ff" stroke="#9fc6e6" stroke-width="1.5"/><path d="M12 9h16v4H12z" fill="#e0457d"/><circle cx="15" cy="20" r="3.2" fill="#e8455a"/><circle cx="24" cy="19" r="3.2" fill="#5cc46a"/><circle cx="19" cy="27" r="3.2" fill="#f6d04d"/><circle cx="26" cy="28" r="3.2" fill="#9b6bd1"/></svg>`,
  ...Object.fromEntries(GUMMY_COLORS.map(c => [c.id, `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="16" y="4" width="8" height="9" rx="2" fill="#fffaf0" stroke="#ccc"/><path d="M12 14h16v18a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="${c.hex}"/><rect x="14" y="20" width="12" height="7" rx="1.5" fill="#fff" opacity=".85"/></svg>`])),
  gumballs: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 13h22l2 21H7z" fill="#eef8ff" stroke="#9fc6e6" stroke-width="1.5"/><rect x="13" y="9" width="14" height="5" rx="2" fill="#e0457d"/><circle cx="14" cy="21" r="3.4" fill="#f37c9c"/><circle cx="22" cy="20" r="3.4" fill="#ffd166"/><circle cx="27" cy="27" r="3.4" fill="#8fb8ff"/><circle cx="17" cy="28" r="3.4" fill="#7bd389"/></svg>`,
  lollipop: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="18.5" y="20" width="3" height="17" rx="1.5" fill="#fffaf0" stroke="#d9cdb7"/><circle cx="20" cy="15" r="11" fill="#f37c9c"/><circle cx="20" cy="15" r="6.5" fill="none" stroke="#fffaf0" stroke-width="2.2"/><circle cx="20" cy="15" r="2.4" fill="#fffaf0"/></svg>`,
  flowers: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 22l6 16 6-16z" fill="#fff3e4" stroke="#e0b9a6" stroke-width="1.2"/><path d="M20 30v-9M17 31l-3-8M23 31l3-8" stroke="#5f9a5c" stroke-width="1.6"/><circle cx="13" cy="18" r="5" fill="#f37c9c"/><circle cx="27" cy="18" r="5" fill="#c98bdb"/><circle cx="20" cy="13" r="5.5" fill="#ffd166"/><circle cx="13" cy="18" r="1.6" fill="#fff8ec"/><circle cx="27" cy="18" r="1.6" fill="#fff8ec"/><circle cx="20" cy="13" r="1.8" fill="#e8834a"/></svg>`,
  cottonCandy: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 21l5 17 5-17z" fill="#fff8ec" stroke="#e0b9a6" stroke-width="1.2"/><path d="M16.5 25l7-2M17.6 29l5-1.5" stroke="#f37c9c" stroke-width="1.6"/><circle cx="14" cy="15" r="6" fill="#ffb3cf"/><circle cx="26" cy="15" r="6" fill="#ffb3cf"/><circle cx="20" cy="10" r="7" fill="#ffc8dc"/><circle cx="20" cy="17" r="6.5" fill="#ff9fc2"/><circle cx="17" cy="9" r="2" fill="#fff" opacity=".7"/></svg>`,
  marshmallow: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3c5 4 7 9 7 14v11H13V17c0-5 2-10 7-14z" fill="#fffaf2" stroke="#d9cdb7" stroke-width="1.3"/><path d="M15.5 9.5h9c-1-2.5-2.5-4.5-4.5-6.3-2 1.8-3.5 3.8-4.5 6.3z" fill="#ff8fb6"/><circle cx="20" cy="16" r="3.2" fill="#8fd3ff" stroke="#f37c9c" stroke-width="1.4"/><path d="M13 21l-5 8v3l5-2zM27 21l5 8v3l-5-2z" fill="#ff8fb6"/><path d="M16 28h8l-1 4h-6z" fill="#cfc4b5"/><path d="M17 32h6l-3 6z" fill="#ffb347"/></svg>`,
  chocolateBar: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="13" width="32" height="14" rx="2" fill="#e0577f"/><rect x="4" y="13" width="5" height="14" fill="#e5ad55"/><rect x="31" y="13" width="5" height="14" fill="#e5ad55"/><rect x="15" y="13" width="10" height="14" fill="#fff4e6"/><rect x="17" y="17" width="6" height="6" rx="1" fill="#6b3f2a"/></svg>`,
};

const $ = sel => document.querySelector(sel);
const els = { label: $('.bank-label'), coins: $('#coins'), sold: $('#sold'), inv: $('#inventory'), goals: $('#goals'), toast: $('#toast'), bank: $('#bank') };

const GOALS = [
  'Buy chocolate and sugar at Sugar & Spice',
  'Make a chocolate bar with the machine in the bakery',
  'Put the bar on the display in your shop',
  'Wait for a customer to buy it',
];

let shownCoins = null;
export function renderHud(s) {
  if (shownCoins !== s.coins) {
    els.coins.textContent = `$${s.coins}`;
    if (shownCoins !== null) { els.bank.classList.remove('bump'); void els.bank.offsetWidth; els.bank.classList.add('bump'); }
    shownCoins = s.coins;
  }
  els.label.textContent = s.profile?.name ? `${s.profile.name}'s bank` : 'Bank account';
  els.sold.textContent = s.sold ? `${s.sold} sold · $${s.earned} earned` : 'No sales yet';
  // Always show the basics; anything else appears once you're carrying it.
  const shown = Object.keys(ITEMS).filter(id => ['chocolate', 'sugar', 'chocolateBar'].includes(id) || s.inv[id] > 0);
  els.inv.innerHTML = shown.map(id => `
    <div class="slot${s.inv[id] ? '' : ' empty'}" title="${ITEMS[id].name}">
      ${ICONS[id]}<span class="count">${s.inv[id]}</span><span class="name">${ITEMS[id].plural}</span>
    </div>`).join('') + `<div class="capacity">${carried(s)}/${bagSize(s)}</div>`;
  const step = goalStep(s);
  if (step !== goalState.step) {
    // The "first sale" message shows for 20 seconds when it happens (not when loading a game that's past it).
    if (step >= GOALS.length && goalState.step >= 0 && goalState.step < GOALS.length) goalState.doneUntil = performance.now() + NOTICE_MS;
    goalState.step = step;
  }
  renderGoals();
}

// The top-left card: tutorial goals while learning, then a space for short notices that
// go away by themselves after 20 seconds.
const NOTICE_MS = 20000;
const goalState = { step: -1, doneUntil: 0, notice: null, noticeUntil: 0, timer: 0 };
function renderGoals() {
  const now = performance.now(), g = goalState;
  let html = '';
  if (g.notice && now < g.noticeUntil) html = `<li class="done-all">${g.notice}</li>`;
  else if (g.step >= 0 && g.step < GOALS.length) html = GOALS.map((t, i) => `<li class="${i < g.step ? 'done' : i === g.step ? 'now' : ''}">${t}</li>`).join('');
  else if (now < g.doneUntil) html = '<li class="done-all">Your first sale! Buy more ingredients and keep the shop stocked.</li>';
  if (els.goals.innerHTML !== html) els.goals.innerHTML = html;
  els.goals.hidden = !html;
  clearTimeout(g.timer);
  const next = Math.min(...[g.noticeUntil, g.doneUntil].filter(t => t > now));
  if (Number.isFinite(next)) g.timer = setTimeout(renderGoals, next - now + 30);
}
export function notice(text, seconds = NOTICE_MS / 1000) {
  goalState.notice = text; goalState.noticeUntil = performance.now() + seconds * 1000; renderGoals();
}

let toastTimer = 0;
export function toast(message, kind = 'info') {
  els.toast.textContent = message; els.toast.dataset.kind = kind; els.toast.hidden = false;
  els.toast.classList.remove('show'); void els.toast.offsetWidth; els.toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2600);
}

export function floatCoins(amount) {
  const f = document.createElement('div');
  f.className = `coin-float ${amount < 0 ? 'minus' : ''}`;
  f.textContent = `${amount < 0 ? '−' : '+'}$${Math.abs(amount)}`;
  els.bank.append(f); setTimeout(() => f.remove(), 1400);
}

// Tiny synthesized sounds (no audio files). Browsers allow audio after the first key press.
let actx = null;
export function chime(notes, dur = 0.09, type = 'triangle') {
  try {
    actx ||= new AudioContext();
    let t = actx.currentTime;
    for (const f of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.6);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur * 1.7); t += dur;
    }
  } catch { /* audio is optional */ }
}
export const SOUNDS = {
  buy: () => chime([660, 880]),
  nope: () => chime([220, 180], 0.1, 'square'),
  machineStart: () => chime([330, 392, 440], 0.08),
  machineDone: () => chime([523, 659, 784, 1047], 0.09),
  pickup: () => chime([784, 988]),
  place: () => chime([587, 740]),
  sale: () => chime([988, 1319, 1568], 0.08, 'sine'),
  jump: () => chime([523, 784], 0.05, 'sine'),
  land: () => chime([330], 0.04, 'sine'),
};
