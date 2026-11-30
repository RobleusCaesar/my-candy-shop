/*
 * Game rules and state for the core loop:
 *   buy ingredients → make candy in a machine → put it on display → a customer buys it.
 *
 * Everything here is plain data and pure-ish functions (no Three.js, no DOM), so prices,
 * timings and recipes can be tuned in one place and checked without running the 3D scene.
 */

export const ITEMS = {
  chocolate: { name: 'Chocolate', plural: 'Chocolate', buyPrice: 2 },
  sugar: { name: 'Sugar', plural: 'Sugar', buyPrice: 1 },
  chocolateBar: { name: 'Chocolate bar', plural: 'Chocolate bars', sellPrice: 8 },
};

export const RECIPES = {
  chocolateBar: { inputs: { chocolate: 1, sugar: 1 }, seconds: 8 },
};

export const RULES = {
  startCoins: 10,       // enough for three chocolate + three sugar, with a dollar left
  inventoryCap: 12,     // total items the hero can carry
  shelfMax: { chocolate: 7, sugar: 7 },
  restockSeconds: 30,   // each ingredient shelf refills one unit this often
  displaySlots: 4,
  saleSeconds: [60, 120], // a displayed bar sells this long after it is put out
};

const SAVE_KEY = 'my-candy-shop.save.v1';

export function newState(profile = null) {
  return {
    profile,              // { name, look } from the character creator
    day: 1,               // day counter (daynight.js)
    clock: 0,             // seconds since 6 AM of the current day
    coins: RULES.startCoins,
    inv: { chocolate: 0, sugar: 0, chocolateBar: 0 },
    stock: { ...RULES.shelfMax },
    restock: { chocolate: 0, sugar: 0 },
    machine: { recipe: 'chocolateBar', state: 'idle', t: 0 }, // idle | running | ready
    display: [],          // [{ sellIn }] seconds until a customer buys it
    selling: 0,           // bars a customer has picked up but not paid for yet
    sold: 0,
    earned: 0,
  };
}

export const carried = s => Object.values(s.inv).reduce((a, b) => a + b, 0);
export const spaceLeft = s => RULES.inventoryCap - carried(s);
const fail = reason => ({ ok: false, reason });

export function buy(s, item) {
  const { buyPrice, name } = ITEMS[item];
  if (s.stock[item] <= 0) return fail(`${name} is sold out — the shelf restocks soon`);
  if (s.coins < buyPrice) return fail(`Not enough money — ${name.toLowerCase()} costs $${buyPrice}`);
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.coins -= buyPrice; s.stock[item] -= 1; s.inv[item] += 1;
  if (s.stock[item] === RULES.shelfMax[item] - 1) s.restock[item] = 0; // restock clock starts on the first sale
  return { ok: true };
}

export function missingFor(s, recipe) {
  return Object.entries(RECIPES[recipe].inputs).filter(([item, n]) => s.inv[item] < n).map(([item, n]) => `${n} ${ITEMS[item].name.toLowerCase()}`);
}

export function startMachine(s) {
  const m = s.machine;
  if (m.state !== 'idle') return fail('The machine is busy');
  const missing = missingFor(s, m.recipe);
  if (missing.length) return fail(`You need ${missing.join(' and ')}`);
  for (const [item, n] of Object.entries(RECIPES[m.recipe].inputs)) s.inv[item] -= n;
  m.state = 'running'; m.t = 0;
  return { ok: true };
}

export function collect(s) {
  const m = s.machine;
  if (m.state !== 'ready') return fail('Nothing to collect yet');
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.inv[m.recipe] += 1; m.state = 'idle'; m.t = 0;
  return { ok: true };
}

export function placeOnDisplay(s, random = Math.random) {
  if (s.inv.chocolateBar <= 0) return fail('You have no chocolate bars to display');
  if (s.display.length >= RULES.displaySlots) return fail('The display is full');
  const [lo, hi] = RULES.saleSeconds;
  s.inv.chocolateBar -= 1;
  s.display.push({ sellIn: lo + random() * (hi - lo) });
  return { ok: true };
}

// A customer takes a bar off the display (it stays theirs until they pay).
// `selling` counts bars a customer is carrying to the checkout, so a reload mid-sale
// puts them back on the display instead of losing them.
export function takeFromDisplay(s, entry) {
  const i = s.display.indexOf(entry);
  if (i >= 0) { s.display.splice(i, 1); s.selling += 1; }
}

export function pay(s, item = 'chocolateBar') {
  const price = ITEMS[item].sellPrice;
  s.coins += price; s.sold += 1; s.earned += price; s.selling = Math.max(0, s.selling - 1);
  return price;
}

export const machineProgress = s => s.machine.state === 'running' ? Math.min(1, s.machine.t / RECIPES[s.machine.recipe].seconds) : s.machine.state === 'ready' ? 1 : 0;

// Advance timers. Returns a list of events for the scene to react to.
export function tick(s, dt, { open = true } = {}) {
  const events = [];
  for (const item of Object.keys(s.stock)) {
    if (s.stock[item] >= RULES.shelfMax[item]) continue;
    s.restock[item] += dt;
    while (s.restock[item] >= RULES.restockSeconds && s.stock[item] < RULES.shelfMax[item]) {
      s.restock[item] -= RULES.restockSeconds; s.stock[item] += 1; events.push({ type: 'restock', item });
    }
    if (s.stock[item] >= RULES.shelfMax[item]) s.restock[item] = 0;
  }
  const m = s.machine;
  if (m.state === 'running') {
    m.t += dt;
    if (m.t >= RECIPES[m.recipe].seconds) { m.state = 'ready'; events.push({ type: 'machineDone', item: m.recipe }); }
  }
  if (open) for (const d of s.display) d.sellIn = Math.max(0, d.sellIn - dt); // sales wait while the shop is closed
  return events;
}

// Which step of the tutorial loop the player is on (0-based; 4 = loop learned).
export function goalStep(s) {
  if (s.sold > 0) return 4;
  if (s.display.length || s.selling) return 3;
  if (s.inv.chocolateBar || s.machine.state !== 'idle') return s.machine.state === 'running' ? 1 : 2;
  if (s.inv.chocolate && s.inv.sugar) return 1;
  return 0;
}

export function save(s) {
  // Bars in a customer's hands are saved back onto the display, due right away.
  const display = [...s.display.map(d => ({ sellIn: d.sellIn })), ...Array.from({ length: s.selling }, () => ({ sellIn: 0 }))];
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...s, display, selling: 0 })); } catch { /* storage may be unavailable */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return newState();
    const base = newState(), data = JSON.parse(raw);
    return {
      ...base, ...data,
      inv: { ...base.inv, ...data.inv }, stock: { ...base.stock, ...data.stock }, restock: { ...base.restock, ...data.restock },
      machine: { ...base.machine, ...data.machine },
      day: Number.isFinite(data.day) && data.day > 0 ? Math.floor(data.day) : 1,
      clock: Number.isFinite(data.clock) && data.clock >= 0 ? data.clock : 0,
      profile: data.profile && typeof data.profile.name === 'string' ? { name: data.profile.name.slice(0, 16), look: data.profile.look && typeof data.profile.look === 'object' ? data.profile.look : {} } : null,
      display: Array.isArray(data.display) ? data.display.slice(0, RULES.displaySlots).map(d => ({ sellIn: Number(d.sellIn) || 0 })) : [],
    };
  } catch { return newState(); }
}

export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
