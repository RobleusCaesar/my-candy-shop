/*
 * Game rules and state for the core loop:
 *   buy ingredients → make candy in a machine → put it on display → a customer buys it.
 *
 * Three candies so far:
 *   Chocolate bar  = 1 chocolate + 1 sugar                     (Chocolate Bar Maker, owned from the start)
 *   3 lollipops    = 1 sugar + 1 food colouring              (Lollipop Machine $10, stands $10 each)
 *   Gummy bear bag = 1 gelatin + 1 sugar + 1–5 food colourings  (Gummy Bear Machine and shelf, $20 each)
 *   Cotton candy   = 1 sugar + 1 food colouring             (Cotton Candy Machine $30, table stand $25)
 *   Marshmallow rocket = 1 gelatin + 1 sugar                (Marshmallow Rocket Machine $40, table display $30)
 *
 * Everything here is plain data and pure-ish functions (no Three.js, no DOM), so prices,
 * timings and recipes can be tuned in one place and checked without running the 3D scene.
 */

export const GUMMY_COLORS = [
  { id: 'colorRed', name: 'Red', hex: '#e8455a' },
  { id: 'colorOrange', name: 'Orange', hex: '#f5913e' },
  { id: 'colorYellow', name: 'Yellow', hex: '#f6d04d' },
  { id: 'colorGreen', name: 'Green', hex: '#5cc46a' },
  { id: 'colorPurple', name: 'Purple', hex: '#9b6bd1' },
];
const COLOR_IDS = GUMMY_COLORS.map(c => c.id);

export const ITEMS = {
  chocolate: { name: 'Chocolate', plural: 'Chocolate', buyPrice: 2 },
  sugar: { name: 'Sugar', plural: 'Sugar', buyPrice: 1 },
  gelatin: { name: 'Gelatin', plural: 'Gelatin', buyPrice: 2 },
  gumballs: { name: 'Bag of gumballs', plural: 'Gumballs', buyPrice: 5 },
  ...Object.fromEntries(GUMMY_COLORS.map(c => [c.id, { name: `${c.name} food coloring`, plural: `${c.name} coloring`, buyPrice: 1, hex: c.hex }])),
  chocolateBar: { name: 'Chocolate bar', plural: 'Chocolate bars', sellPrice: 8 },
  gummyBag: { name: 'Bag of gummy bears', plural: 'Gummy bags', sellPrice: 15 },
  lollipop: { name: 'Lollipop', plural: 'Lollipops', sellPrice: 3 },
  flowers: { name: 'Bunch of flowers', plural: 'Flowers', sellPrice: 6 }, // picked around town, sold as bouquets
  cottonCandy: { name: 'Cotton candy', plural: 'Cotton candy', sellPrice: 18 },
  marshmallow: { name: 'Marshmallow rocket', plural: 'Rockets', sellPrice: 22 },
};

export const RECIPES = {
  chocolateBar: { inputs: { chocolate: 1, sugar: 1 }, seconds: 8 },
  gummyBag: { inputs: { gelatin: 1, sugar: 1 }, seconds: 10 }, // plus one of each chosen colour
  lollipop: { inputs: { sugar: 1 }, seconds: 10, makes: 3 },    // plus one food colouring
  cottonCandy: { inputs: { sugar: 1 }, seconds: 12 },          // plus one food colouring
  marshmallow: { inputs: { gelatin: 1, sugar: 1 }, seconds: 12 },
};

// Marketing brings more townsfolk into the shop: each one speeds up sales by its boost.
export const MARKETING = [
  { id: 'mk_sandwich', name: 'Sandwich board', price: 10, boost: 0.15, blurb: 'A big, bright chalkboard sign by your door', icon: '🪧' },
  { id: 'mk_flags', name: 'Town flags', price: 40, boost: 0.2, blurb: 'Candy-coloured flags strung across the streets', icon: '🎏' },
  { id: 'mk_dancer', name: 'Candy mascot', price: 100, boost: 0.3, blurb: 'A dancing wrapped candy waving a sign at the park', icon: '🍬' },
  { id: 'mk_balloon', name: 'Hot-air balloon', price: 250, boost: 0.45, blurb: "Your shop's name floating high over Sugarbell", icon: '🎈' },
];
export const MAYOR_SALARY = 25;   // paid each morning while you're mayor
export const salePace = s => 1 + MARKETING.reduce((a, m) => a + (s.owned[m.id] ? m.boost : 0), 0) + (s.mayor ? 0.25 : 0); // the mayor's shops are popular
// Gumball machines by the door: $1 a gumball, 10 to a machine, refilled with a bag from Sugar & Spice.
export const GUMBALL = { cap: 10, price: 1 };
// The kiddie ride outside the shop: pick one animal. Fancier animals cost more and earn more a ride.
export const RIDES = {
  duck: { name: 'Duck', price: 30, pay: 2, icon: '🦆', blurb: 'A happy yellow duck in a sailor hat' },
  horse: { name: 'Horse', price: 50, pay: 3, icon: '🐴', blurb: 'A classic painted pony with a red saddle' },
  lion: { name: 'Lion', price: 80, pay: 5, icon: '🦁', blurb: 'A golden lion with a big fluffy mane' },
};
export const RIDE_SECONDS = 7; // how long one ride lasts

// Fixing up the shops you buy: each renovation swaps a run-down part for a nice one, or adds a display.
export const RENOVATIONS = {
  flowerShop: [
    { id: 'fl_front', name: 'Take down the boards', price: 20, icon: '🔨', blurb: 'Boards off, fresh paint and a straight sign out front' },
    { id: 'fl_floor', name: 'Terracotta tiles', price: 15, icon: '🧱', blurb: 'Sweep up and lay warm terracotta tiles' },
    { id: 'fl_walls', name: 'Trellis wallpaper', price: 20, icon: '🌿', blurb: 'Fresh green walls with a garden trellis' },
    { id: 'fl_lights', name: 'Hanging baskets', price: 10, icon: '🏮', blurb: 'Flower baskets and glowing lanterns overhead' },
    { id: 'fl_buckets', name: 'Flower bucket stands', price: 25, icon: '💐', blurb: 'Tiered stands of bright flower buckets' },
    { id: 'fl_counter', name: 'Wrapping counter', price: 20, icon: '🎀', blurb: 'A counter with ribbons, paper and a till' },
    { id: 'fl_arch', name: 'Flower wall arch', price: 30, icon: '🌸', blurb: 'A blooming arch across the back wall' },
  ],
  coffeeShop: [
    { id: 'cf_front', name: 'Take down the boards', price: 20, icon: '🔨', blurb: 'Boards off, fresh paint and a proper sign out front' },
    { id: 'cf_floor', name: 'Polished wood floor', price: 15, icon: '🪵', blurb: 'Sand and polish a herringbone floor' },
    { id: 'cf_walls', name: 'Brick and cream walls', price: 20, icon: '🧱', blurb: 'Exposed brick and warm cream paint' },
    { id: 'cf_lights', name: 'Edison bulb lights', price: 10, icon: '💡', blurb: 'Strings of glowing bulbs across the ceiling' },
    { id: 'cf_bar', name: 'Espresso bar', price: 30, icon: '☕', blurb: 'A shiny espresso machine and a pastry case' },
    { id: 'cf_tables', name: 'Bistro tables', price: 20, icon: '🪑', blurb: 'Little marble tables for sipping and chatting' },
    { id: 'cf_cozy', name: 'Fireplace corner', price: 25, icon: '🔥', blurb: 'A crackling fireplace with comfy armchairs' },
  ],
  bookShop: [
    { id: 'bk_front', name: 'Take down the boards', price: 20, icon: '🔨', blurb: 'Boards off, fresh paint and a proper sign out front' },
    { id: 'bk_floor', name: 'Cosy red carpet', price: 15, icon: '🟥', blurb: 'A soft red carpet with a golden border' },
    { id: 'bk_walls', name: 'Wood panelling', price: 20, icon: '🪵', blurb: 'Warm wood panels and deep green paint' },
    { id: 'bk_lights', name: 'Chandelier and lamps', price: 10, icon: '🕯️', blurb: 'A chandelier and green reading lamps' },
    { id: 'bk_shelves', name: 'Tall bookshelves', price: 25, icon: '📚', blurb: 'Walls of books and a rolling ladder' },
    { id: 'bk_nook', name: 'Reading nook', price: 20, icon: '🛋️', blurb: 'A big armchair, a lamp and a cup of tea' },
    { id: 'bk_kids', name: "Kids' corner", price: 15, icon: '🚀', blurb: 'Beanbags, picture books and a little rocket' },
  ],
};

export const UPGRADES = {
  ...Object.fromEntries(Object.values(RENOVATIONS).flat().map(r => [r.id, { name: r.name, price: r.price }])),
  ...Object.fromEntries(MARKETING.map(m => [m.id, { name: m.name, price: m.price }])),
  gumball0: { name: 'gumball machine', price: 10 },
  gumball1: { name: 'gumball machine', price: 10 },
  bookShop: { name: 'Bookstore', price: 150 },
  lollipopMachine: { name: 'Lollipop Machine', price: 10 },
  lollyStand0: { name: 'lollipop stand', price: 10 },
  lollyStand1: { name: 'lollipop stand', price: 10 },
  gummyMachine: { name: 'Gummy Bear Machine', price: 20 },
  gummyShelf: { name: 'gummy bear shelf', price: 20 },
  cottonMachine: { name: 'Cotton Candy Machine', price: 30 },
  cottonCart: { name: 'cotton candy stand', price: 25 },
  rocketMachine: { name: 'Marshmallow Rocket Machine', price: 40 },
  rocketPad: { name: 'rocket launch display', price: 30 },
  flowerShop: { name: 'Flower Shop', price: 100 },
  coffeeShop: { name: 'Coffee Shop', price: 250 },
};

export const RULES = {
  startCoins: 10,       // enough for three chocolate + three sugar, with a dollar left
  bagStart: 10,         // things the hero can carry at first...
  bagPerMachine: 5,     // ...plus this many for each candy machine bought...
  bagMax: 30,           // ...up to this many
  pantryCap: 40,        // the two storage shelves in the bakery (20 each)
  shelfMax: { chocolate: 7, sugar: 7, gelatin: 6, gumballs: 6, ...Object.fromEntries(COLOR_IDS.map(id => [id, 5])) },
  restockSeconds: 30,   // each ingredient shelf refills one unit this often
  displaySlots: 4,      // chocolate bar display
  gummySlots: 4,        // gummy bear shelf
  lollySlots: 8,        // each lollipop stand
  cottonSlots: 6,       // the cotton candy stand
  rocketSlots: 6,       // the marshmallow rocket display
  saleSeconds: [75, 140], // a displayed candy sells about this long after it is put out (marketing makes it sooner)
  flowerSlots: 12,      // bouquets on the flower shop's bucket stands
  flowerSale: [45, 100], // a bouquet sells about this long after it is put out
  flowerRegrow: 90,     // seconds for a picked flower patch to bloom again
  starterBouquets: 4,   // bouquets the bucket stands come with
};

// Up to four saved games, one per player. The old single save (from before slots) becomes slot 1.
export const SLOT_COUNT = 4;
const LEGACY_KEY = 'my-candy-shop.save.v1';
const ACTIVE_KEY = 'my-candy-shop.activeSlot';
const slotKey = i => `my-candy-shop.slot${i + 1}.v1`;
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage may be unavailable */ } },
  del: k => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
(function migrateLegacySave() {
  const old = store.get(LEGACY_KEY);
  if (old && !store.get(slotKey(0))) { store.set(slotKey(0), old); store.set(ACTIVE_KEY, '0'); }
  // The old key is left in place as a backup.
})();
let slot = Math.max(0, Math.min(SLOT_COUNT - 1, Math.floor(Number(store.get(ACTIVE_KEY))) || 0));
export const activeSlot = () => slot;
export function useSlot(i) { slot = i; store.set(ACTIVE_KEY, String(i)); }
// What the title screen shows for each slot: { name, look, coins, day } or null when empty.
export function listSlots() {
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    try {
      const d = JSON.parse(store.get(slotKey(i)));
      if (!d?.profile || typeof d.profile.name !== 'string') return null;
      return { name: d.profile.name.slice(0, 16), look: d.profile.look ?? {}, coins: Number(d.coins) || 0, day: Number(d.day) || 1 };
    } catch { return null; }
  });
}
const zeroes = ids => Object.fromEntries(ids.map(id => [id, 0]));

export function newState(profile = null) {
  return {
    profile,              // { name, look } from the character creator
    day: 1,               // day counter (daynight.js)
    clock: 0,             // seconds since 6 AM of the current day
    coins: RULES.startCoins,
    inv: zeroes(Object.keys(ITEMS)), // how many of each item the hero is carrying
    bags: [],             // colours of each gummy bag being carried (same order as inv.gummyBag)
    lollies: [],          // colour of each lollipop being carried (same order as inv.lollipop)
    pantry: zeroes(Object.keys(ITEMS)), // things put away on the bakery shelves
    pantryBags: [],       // colours of gummy bags on the bakery shelves
    pantryLollies: [],    // colours of lollipops on the bakery shelves
    cottons: [],          // colour of each cotton candy being carried
    pantryCottons: [],    // colours of cotton candy on the bakery shelves
    stock: { ...RULES.shelfMax },
    restock: zeroes(Object.keys(RULES.shelfMax)),
    owned: Object.fromEntries(Object.keys(UPGRADES).map(id => [id, false])), // every upgrade, so nothing new shows up as if bought
    homes: { [STARTING_HOME]: true }, // houses you own (by name)
    gumball: [0, 0],      // gumballs left in each machine by the door
    ride: null,           // the kiddie ride out front: null until you pick 'duck', 'horse' or 'lion'
    rides: 0,             // paid rides so far
    robots: [],           // colours of the robots you built at Bolt & Gear (the last 8 stand on the shelf)
    robotsBuilt: 0, booksRead: 0, birdies: 0,
    mayor: false, mayorSince: 0, mayorAskedDay: 0, helped: 0, bizHelped: 0, // being mayor (see main.js)
    machine: { recipe: 'chocolateBar', state: 'idle', t: 0 }, // idle | running | ready
    gummy: { state: 'idle', t: 0, colors: [] },
    lolly: { state: 'idle', t: 0, color: null },
    cotton: { state: 'idle', t: 0, color: null },
    rocket: { state: 'idle', t: 0 },
    display: [],          // [{ sellIn }] chocolate bars on display
    gummyDisplay: [],     // [{ sellIn, colors, kind: 'gummy' }] bags on the gummy shelf
    lollyDisplay: [],     // [{ sellIn, color, stand, kind: 'lolly' }] lollipops on the two stands
    flowerDisplay: [],    // [{ sellIn, slot }] bouquets on the flower shop's bucket stands
    cottonDisplay: [],    // [{ sellIn, color, kind: 'cotton' }] cones on the cotton candy stand
    rocketDisplay: [],    // [{ sellIn, kind: 'rocket' }] marshmallow rockets on the rocket display
    patches: {},          // flower patch id → seconds until it blooms again (missing = in bloom)
    selling: 0,           // bars a customer has picked up but not paid for yet
    sellingGummy: [],     // colours of bags a customer is carrying to the checkout
    sellingLolly: [],     // { color, stand } of lollipops on their way to the checkout
    sellingCotton: [],    // colours of cotton candy on its way to the checkout
    sellingRocket: 0,     // rockets on their way to the checkout
    sold: 0,
    earned: 0,
  };
}

export const carried = s => Object.values(s.inv).reduce((a, b) => a + b, 0);
// The bag grows with the candy shop: 10 at first, 5 more for each machine bought, 30 at most.
export const MACHINES = ['lollipopMachine', 'gummyMachine', 'cottonMachine', 'rocketMachine']; // new candy machines go here too
export const bagSize = s => Math.min(RULES.bagMax, RULES.bagStart + RULES.bagPerMachine * MACHINES.filter(id => s.owned[id]).length);
export const spaceLeft = s => bagSize(s) - carried(s);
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

// Houses: you start with one; the others are $50 each.
export const STARTING_HOME = '6 Maple Street';
export const HOME_PRICE = 50;
export const homePrice = name => (name === 'Maple Manor' ? 150 : HOME_PRICE);
export function buyHome(s, name) {
  const price = homePrice(name);
  if (s.homes[name]) return fail(`You already own ${name}`);
  if (s.coins < price) return fail(`${name} costs $${price} — keep selling to save up`);
  s.coins -= price; s.homes[name] = true;
  return { ok: true };
}

export function buyGumballMachine(s, k) {
  const r = buyUpgrade(s, `gumball${k}`);
  if (r.ok) s.gumball[k] = GUMBALL.cap; // it comes full
  return r;
}
export function buyRide(s, id) {
  const r = RIDES[id];
  if (!r) return fail('Pick an animal');
  if (s.ride) return fail(`You already have the ${RIDES[s.ride].name.toLowerCase()} ride`);
  if (s.coins < r.price) return fail(`The ${r.name.toLowerCase()} ride costs $${r.price} — keep selling to save up`);
  s.coins -= r.price; s.ride = id;
  return { ok: true };
}
export function payRide(s) {
  const pay = RIDES[s.ride]?.pay ?? 0;
  s.coins += pay; s.earned += pay; s.rides = (s.rides || 0) + 1;
  return pay;
}
export function refillGumball(s, k) {
  if (!s.owned[`gumball${k}`]) return fail('Buy this gumball machine first');
  if (s.gumball[k] >= GUMBALL.cap) return fail("It's already full");
  if (s.inv.gumballs < 1) return fail('You need a bag of gumballs — Sugar & Spice sells them');
  s.inv.gumballs -= 1; s.gumball[k] = GUMBALL.cap;
  return { ok: true };
}
export function sellGumball(s, k) {
  if (s.gumball[k] <= 0) return 0;
  s.gumball[k] -= 1; s.coins += GUMBALL.price; s.earned += GUMBALL.price;
  return GUMBALL.price;
}

// The bakery shelves: put things from your bag away for later, and take them back out.
export const stored = s => Object.values(s.pantry).reduce((a, b) => a + b, 0);
export const pantryLeft = s => RULES.pantryCap - stored(s);
const moveColors = (from, to, n) => { if (n > 0) to.push(...from.splice(from.length - n, n)); };
export function storeItem(s, id, n = 1) {
  if (!(s.inv[id] > 0)) return fail(`You don't have any ${ITEMS[id].plural.toLowerCase()}`);
  n = Math.min(n, s.inv[id], pantryLeft(s));
  if (n <= 0) return fail('The bakery shelves are full');
  s.inv[id] -= n; s.pantry[id] += n;
  if (id === 'gummyBag') moveColors(s.bags, s.pantryBags, n);
  if (id === 'lollipop') moveColors(s.lollies, s.pantryLollies, n);
  if (id === 'cottonCandy') moveColors(s.cottons, s.pantryCottons, n);
  return { ok: true, n };
}
export function takeItem(s, id, n = 1) {
  if (!(s.pantry[id] > 0)) return fail(`There are no ${ITEMS[id].plural.toLowerCase()} on the shelves`);
  n = Math.min(n, s.pantry[id], spaceLeft(s));
  if (n <= 0) return fail('Your bag is full');
  s.pantry[id] -= n; s.inv[id] += n;
  if (id === 'gummyBag') moveColors(s.pantryBags, s.bags, n);
  if (id === 'lollipop') moveColors(s.pantryLollies, s.lollies, n);
  if (id === 'cottonCandy') moveColors(s.pantryCottons, s.cottons, n);
  return { ok: true, n };
}
export function storeAll(s) {
  let moved = 0;
  for (const id of Object.keys(ITEMS)) if (s.inv[id] > 0 && pantryLeft(s) > 0) moved += storeItem(s, id, s.inv[id]).n ?? 0;
  return moved ? { ok: true, n: moved } : fail(carried(s) ? 'The bakery shelves are full' : 'Your bag is already empty');
}
export function takeAll(s) {
  let moved = 0;
  for (const id of Object.keys(ITEMS)) if (s.pantry[id] > 0 && spaceLeft(s) > 0) moved += takeItem(s, id, s.pantry[id]).n ?? 0;
  return moved ? { ok: true, n: moved } : fail(stored(s) ? 'Your bag is full' : 'The shelves are empty');
}
// "Grab a set": take just what's missing from your bag to make one batch of a candy.
export const KITS = [
  { id: 'chocolateBar', name: 'Chocolate bar', icon: 'chocolateBar', needs: { chocolate: 1, sugar: 1 } },
  { id: 'lollipop', name: 'Lollipops', icon: 'lollipop', needs: { sugar: 1 }, color: true },
  { id: 'gummyBag', name: 'Gummy bears', icon: 'gummyBag', needs: { gelatin: 1, sugar: 1 }, color: true },
  { id: 'cottonCandy', name: 'Cotton candy', icon: 'cottonCandy', needs: { sugar: 1 }, color: true },
  { id: 'marshmallow', name: 'Marshmallow rocket', icon: 'marshmallow', needs: { gelatin: 1, sugar: 1 } },
];
export function kitPlan(s, kit) {
  const take = {};
  for (const [id, n] of Object.entries(kit.needs)) if (s.inv[id] < n) take[id] = n - s.inv[id];
  if (kit.color && !colorsCarried(s).length) { const c = COLOR_IDS.find(id => s.pantry[id] > 0); take[c ?? 'colorRed'] = 1; }
  const short = Object.entries(take).filter(([id, n]) => s.pantry[id] < n).map(([id]) => ITEMS[id].name.toLowerCase());
  const count = Object.values(take).reduce((a, b) => a + b, 0);
  return { take, count, short, ready: count === 0 };
}
export function takeKit(s, kit) {
  const plan = kitPlan(s, kit);
  if (plan.ready) return fail(`You already have what you need for ${kit.name.toLowerCase()}`);
  if (plan.short.length) return fail(`The shelves need ${plan.short.join(' and ')} for ${kit.name.toLowerCase()}`);
  if (plan.count > spaceLeft(s)) return fail('Your bag is too full');
  for (const [id, n] of Object.entries(plan.take)) takeItem(s, id, n);
  return { ok: true, n: plan.count };
}

// Businesses open one at a time: the second needs the candy shop's lollipop and gummy bear
// machines, and each one after that needs every business you already own fully fixed up.
export const BUSINESSES = { flowerShop: 'Bloom & Petal Flowers', coffeeShop: 'The Daily Grind', bookShop: 'Chapter & Verse Books' };
export const fixedUp = (s, id) => RENOVATIONS[id].filter(r => s.owned[r.id]).length;
export function businessLock(s) {
  if (!s.owned.lollipopMachine || !s.owned.gummyMachine) {
    const need = [!s.owned.lollipopMachine && 'lollipop machine', !s.owned.gummyMachine && 'gummy bear machine'].filter(Boolean);
    return `First add the ${need.join(' and ')} to your candy shop`;
  }
  const unfinished = Object.keys(BUSINESSES).filter(id => s.owned[id] && fixedUp(s, id) < RENOVATIONS[id].length);
  if (unfinished.length) return `First finish fixing up ${unfinished.map(id => `${BUSINESSES[id]} (${fixedUp(s, id)}/${RENOVATIONS[id].length})`).join(' and ')}`;
  return null;
}

// Flowers: pick them around town, put them out as bouquets, a customer buys each one.
const saleIn = ([a, b], s) => (a + Math.random() * (b - a)) / salePace(s);
export function pickFlowers(s, id) {
  if (s.patches[id] > 0) return fail(`These flowers are growing back — ready in ${Math.ceil(s.patches[id])}s`);
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.inv.flowers += 1; s.patches[id] = RULES.flowerRegrow;
  return { ok: true };
}
export function growFlowers(s, dt) {
  for (const id in s.patches) if ((s.patches[id] -= dt) <= 0) delete s.patches[id];
}
const freeSlot = s => { const used = new Set(s.flowerDisplay.map(d => d.slot)); for (let i = 0; i < RULES.flowerSlots; i++) if (!used.has(i)) return i; return -1; };
function addBouquet(s) { const slot = freeSlot(s); if (slot < 0) return false; s.flowerDisplay.push({ sellIn: saleIn(RULES.flowerSale, s), slot }); return true; }
export function stockFlowers(s) {
  if (!s.owned.fl_buckets) return fail('Add the flower bucket stands first (fix-up plan by the door)');
  if (s.inv.flowers < 1) return fail('Pick flowers around town first — look for blooming patches and pots');
  let n = 0;
  while (s.inv.flowers > 0 && addBouquet(s)) { s.inv.flowers -= 1; n++; }
  return n ? { ok: true, n } : fail('The stands are full — wait for customers');
}
export function sellBouquet(s, entry) {
  const i = s.flowerDisplay.indexOf(entry); if (i >= 0) s.flowerDisplay.splice(i, 1);
  const price = ITEMS.flowers.sellPrice;
  s.coins += price; s.earned += price; s.sold += 1;
  return price;
}

export function buyUpgrade(s, id) {
  const u = UPGRADES[id];
  if (s.owned[id]) return fail(`You already own the ${u.name}`);
  if (BUSINESSES[id]) { const lock = businessLock(s); if (lock) return fail(lock); }
  if (s.coins < u.price) return fail(`The ${u.name} costs $${u.price} — keep selling to save up`);
  s.coins -= u.price; s.owned[id] = true;
  if (id === 'fl_buckets') for (let i = 0; i < RULES.starterBouquets; i++) addBouquet(s);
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

// Gummy bears: the player picks the colours (any 1–5 they are carrying).
export const colorsCarried = s => COLOR_IDS.filter(id => s.inv[id] > 0);
export function startGummy(s, colors) {
  const g = s.gummy;
  if (!s.owned.gummyMachine) return fail('Buy the Gummy Bear Machine first');
  if (g.state !== 'idle') return fail('The gummy machine is busy');
  const missing = missingFor(s, 'gummyBag');
  if (missing.length) return fail(`You need ${missing.join(' and ')}`);
  colors = [...new Set(colors)].filter(id => COLOR_IDS.includes(id));
  if (!colors.length) return fail('Pick at least one food coloring');
  const lacking = colors.filter(id => s.inv[id] < 1);
  if (lacking.length) return fail(`You don't have ${lacking.map(id => ITEMS[id].plural.toLowerCase()).join(' or ')}`);
  for (const [item, n] of Object.entries(RECIPES.gummyBag.inputs)) s.inv[item] -= n;
  for (const id of colors) s.inv[id] -= 1;
  Object.assign(g, { state: 'running', t: 0, colors });
  return { ok: true };
}
export function collectGummy(s) {
  const g = s.gummy;
  if (g.state !== 'ready') return fail('Nothing to collect yet');
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.inv.gummyBag += 1; s.bags.push(g.colors);
  Object.assign(g, { state: 'idle', t: 0, colors: [] });
  return { ok: true };
}

// Lollipops: one sugar and one food colouring make three lollipops of that colour.
export function startLolly(s, color) {
  const L = s.lolly;
  if (!s.owned.lollipopMachine) return fail('Buy the Lollipop Machine first');
  if (L.state !== 'idle') return fail('The lollipop machine is busy');
  if (s.inv.sugar < 1) return fail('You need 1 sugar');
  if (!COLOR_IDS.includes(color)) return fail('Pick a food coloring');
  if (s.inv[color] < 1) return fail(`You don't have any ${ITEMS[color].plural.toLowerCase()}`);
  s.inv.sugar -= 1; s.inv[color] -= 1;
  Object.assign(L, { state: 'running', t: 0, color });
  return { ok: true };
}
export function collectLolly(s) {
  const L = s.lolly, n = RECIPES.lollipop.makes;
  if (L.state !== 'ready') return fail('Nothing to collect yet');
  if (spaceLeft(s) < n) return fail(`Make room for ${n} lollipops in your bag`);
  s.inv.lollipop += n; for (let i = 0; i < n; i++) s.lollies.push(L.color);
  Object.assign(L, { state: 'idle', t: 0, color: null });
  return { ok: true, n };
}
// Cotton candy: one sugar and one food colouring spin into a cone of that colour.
export function startCotton(s, color) {
  const c = s.cotton;
  if (!s.owned.cottonMachine) return fail('Buy the Cotton Candy Machine first');
  if (c.state !== 'idle') return fail('The cotton candy machine is busy');
  if (s.inv.sugar < 1) return fail('You need 1 sugar');
  if (!COLOR_IDS.includes(color)) return fail('Pick a food coloring');
  if (s.inv[color] < 1) return fail(`You don't have any ${ITEMS[color].plural.toLowerCase()}`);
  s.inv.sugar -= 1; s.inv[color] -= 1;
  Object.assign(c, { state: 'running', t: 0, color });
  return { ok: true };
}
export function collectCotton(s) {
  const c = s.cotton;
  if (c.state !== 'ready') return fail('Nothing to collect yet');
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.inv.cottonCandy += 1; s.cottons.push(c.color ?? 'colorRed');
  Object.assign(c, { state: 'idle', t: 0, color: null });
  return { ok: true };
}
// Marshmallow rockets: one gelatin and one sugar, whipped and shaped like a rocket ship.
export function startRocket(s) {
  const r = s.rocket;
  if (!s.owned.rocketMachine) return fail('Buy the Marshmallow Rocket Machine first');
  if (r.state !== 'idle') return fail('The rocket machine is busy');
  const missing = missingFor(s, 'marshmallow');
  if (missing.length) return fail(`You need ${missing.join(' and ')}`);
  for (const [item, n] of Object.entries(RECIPES.marshmallow.inputs)) s.inv[item] -= n;
  Object.assign(r, { state: 'running', t: 0 });
  return { ok: true };
}
export function collectRocket(s) {
  const r = s.rocket;
  if (r.state !== 'ready') return fail('Nothing to collect yet');
  if (spaceLeft(s) <= 0) return fail('Your bag is full');
  s.inv.marshmallow += 1;
  Object.assign(r, { state: 'idle', t: 0 });
  return { ok: true };
}
// The two table displays take everything you're carrying that fits.
export function placeCotton(s, random = Math.random) {
  if (!s.owned.cottonCart) return fail('Buy the cotton candy stand first');
  if (s.inv.cottonCandy <= 0) return fail('You have no cotton candy');
  const free = RULES.cottonSlots - s.cottonDisplay.length;
  if (free <= 0) return fail('The cotton candy stand is full');
  const n = Math.min(free, s.inv.cottonCandy), [lo, hi] = RULES.saleSeconds;
  for (let i = 0; i < n; i++) { s.inv.cottonCandy -= 1; s.cottonDisplay.push({ sellIn: lo + random() * (hi - lo), color: s.cottons.shift() ?? 'colorRed', kind: 'cotton' }); }
  return { ok: true, n };
}
export function placeRockets(s, random = Math.random) {
  if (!s.owned.rocketPad) return fail('Buy the rocket launch display first');
  if (s.inv.marshmallow <= 0) return fail('You have no marshmallow rockets');
  const free = RULES.rocketSlots - s.rocketDisplay.length;
  if (free <= 0) return fail('The rocket display is full');
  const n = Math.min(free, s.inv.marshmallow), [lo, hi] = RULES.saleSeconds;
  for (let i = 0; i < n; i++) { s.inv.marshmallow -= 1; s.rocketDisplay.push({ sellIn: lo + random() * (hi - lo), kind: 'rocket' }); }
  return { ok: true, n };
}
export const cottonProgress = s => s.cotton.state === 'running' ? Math.min(1, s.cotton.t / RECIPES.cottonCandy.seconds) : s.cotton.state === 'ready' ? 1 : 0;
export const rocketProgress = s => s.rocket.state === 'running' ? Math.min(1, s.rocket.t / RECIPES.marshmallow.seconds) : s.rocket.state === 'ready' ? 1 : 0;

export const standEntries = (s, stand) => s.lollyDisplay.filter(d => d.stand === stand);
// Fills the stand with as many of the lollipops you're carrying as it has room for.
export function placeLollies(s, stand, random = Math.random) {
  if (!s.owned[`lollyStand${stand}`]) return fail('Buy this lollipop stand first');
  if (s.inv.lollipop <= 0) return fail('You have no lollipops');
  const free = RULES.lollySlots - standEntries(s, stand).length;
  if (free <= 0) return fail('This lollipop stand is full');
  const n = Math.min(free, s.inv.lollipop), [lo, hi] = RULES.saleSeconds;
  for (let i = 0; i < n; i++) {
    s.inv.lollipop -= 1;
    s.lollyDisplay.push({ sellIn: lo + random() * (hi - lo), color: s.lollies.shift() ?? 'colorRed', stand, kind: 'lolly' });
  }
  return { ok: true, n };
}

export function placeOnDisplay(s, random = Math.random) {
  if (s.inv.chocolateBar <= 0) return fail('You have no chocolate bars to display');
  if (s.display.length >= RULES.displaySlots) return fail('The display is full');
  const [lo, hi] = RULES.saleSeconds;
  s.inv.chocolateBar -= 1;
  s.display.push({ sellIn: lo + random() * (hi - lo) });
  return { ok: true };
}
export function placeGummy(s, random = Math.random) {
  if (!s.owned.gummyShelf) return fail('Buy a gummy bear shelf first');
  if (s.inv.gummyBag <= 0) return fail('You have no bags of gummy bears');
  if (s.gummyDisplay.length >= RULES.gummySlots) return fail('The gummy shelf is full');
  const [lo, hi] = RULES.saleSeconds;
  s.inv.gummyBag -= 1;
  s.gummyDisplay.push({ sellIn: lo + random() * (hi - lo), colors: s.bags.shift() ?? ['colorRed'], kind: 'gummy' });
  return { ok: true };
}

// A customer takes candy off a display (it stays theirs until they pay). What's in hand is
// tracked, so a reload mid-sale puts it back on display instead of losing it.
export function takeFromDisplay(s, entry) {
  let i = s.display.indexOf(entry);
  if (i >= 0) { s.display.splice(i, 1); s.selling += 1; return; }
  i = s.gummyDisplay.indexOf(entry);
  if (i >= 0) { s.gummyDisplay.splice(i, 1); s.sellingGummy.push(entry.colors); return; }
  i = s.lollyDisplay.indexOf(entry);
  if (i >= 0) { s.lollyDisplay.splice(i, 1); s.sellingLolly.push({ color: entry.color, stand: entry.stand }); return; }
  i = s.cottonDisplay.indexOf(entry);
  if (i >= 0) { s.cottonDisplay.splice(i, 1); s.sellingCotton.push(entry.color); return; }
  i = s.rocketDisplay.indexOf(entry);
  if (i >= 0) { s.rocketDisplay.splice(i, 1); s.sellingRocket += 1; }
}
// Undo takeFromDisplay (a customer was cleared away before paying).
const lollyIndex = (s, e) => s.sellingLolly.findIndex(x => x.color === e.color && x.stand === e.stand);
export function returnToDisplay(s, entry) {
  if (entry.kind === 'cotton') {
    const i = s.sellingCotton.indexOf(entry.color); if (i >= 0) s.sellingCotton.splice(i, 1);
    if (s.cottonDisplay.length < RULES.cottonSlots) s.cottonDisplay.push({ sellIn: 5, color: entry.color, kind: 'cotton' });
  } else if (entry.kind === 'rocket') {
    s.sellingRocket = Math.max(0, s.sellingRocket - 1);
    if (s.rocketDisplay.length < RULES.rocketSlots) s.rocketDisplay.push({ sellIn: 5, kind: 'rocket' });
  } else if (entry.kind === 'lolly') {
    const i = lollyIndex(s, entry); if (i >= 0) s.sellingLolly.splice(i, 1);
    if (standEntries(s, entry.stand).length < RULES.lollySlots) s.lollyDisplay.push({ sellIn: 5, color: entry.color, stand: entry.stand, kind: 'lolly' });
  } else if (entry.kind === 'gummy') {
    const i = s.sellingGummy.indexOf(entry.colors);
    if (i >= 0) s.sellingGummy.splice(i, 1);
    if (s.gummyDisplay.length < RULES.gummySlots) s.gummyDisplay.push({ sellIn: 5, colors: entry.colors, kind: 'gummy' });
  } else {
    s.selling = Math.max(0, s.selling - 1);
    if (s.display.length < RULES.displaySlots) s.display.push({ sellIn: 5 });
  }
}

// `extra` is the bag's colours for gummy bears, or the { color, stand } of a lollipop.
export function pay(s, item = 'chocolateBar', extra = null) {
  const colors = extra;
  const price = ITEMS[item].sellPrice;
  s.coins += price; s.sold += 1; s.earned += price;
  if (item === 'gummyBag') { const i = s.sellingGummy.indexOf(colors); s.sellingGummy.splice(i >= 0 ? i : 0, 1); }
  else if (item === 'lollipop') { const i = lollyIndex(s, extra ?? {}); s.sellingLolly.splice(i >= 0 ? i : 0, 1); }
  else if (item === 'cottonCandy') { const i = s.sellingCotton.indexOf(extra?.color); s.sellingCotton.splice(i >= 0 ? i : 0, 1); }
  else if (item === 'marshmallow') s.sellingRocket = Math.max(0, s.sellingRocket - 1);
  else s.selling = Math.max(0, s.selling - 1);
  return price;
}

export const machineProgress = s => s.machine.state === 'running' ? Math.min(1, s.machine.t / RECIPES[s.machine.recipe].seconds) : s.machine.state === 'ready' ? 1 : 0;
export const lollyProgress = s => s.lolly.state === 'running' ? Math.min(1, s.lolly.t / RECIPES.lollipop.seconds) : s.lolly.state === 'ready' ? 1 : 0;
export const gummyProgress = s => s.gummy.state === 'running' ? Math.min(1, s.gummy.t / RECIPES.gummyBag.seconds) : s.gummy.state === 'ready' ? 1 : 0;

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
  const g = s.gummy;
  if (g.state === 'running') {
    g.t += dt;
    if (g.t >= RECIPES.gummyBag.seconds) { g.state = 'ready'; events.push({ type: 'machineDone', item: 'gummyBag' }); }
  }
  const L = s.lolly;
  if (L.state === 'running') {
    L.t += dt;
    if (L.t >= RECIPES.lollipop.seconds) { L.state = 'ready'; events.push({ type: 'machineDone', item: 'lollipop' }); }
  }
  for (const [m, recipe] of [[s.cotton, 'cottonCandy'], [s.rocket, 'marshmallow']]) {
    if (m.state !== 'running') continue;
    m.t += dt;
    if (m.t >= RECIPES[recipe].seconds) { m.state = 'ready'; events.push({ type: 'machineDone', item: recipe }); }
  }
  const pace = salePace(s);
  if (open) for (const d of [...s.display, ...s.gummyDisplay, ...s.lollyDisplay, ...s.cottonDisplay, ...s.rocketDisplay]) d.sellIn = Math.max(0, d.sellIn - dt * pace); // sales wait while the shop is closed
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
  // Candy in a customer's hands is saved back onto its display, due right away.
  const display = [...s.display.map(d => ({ sellIn: d.sellIn })), ...Array.from({ length: s.selling }, () => ({ sellIn: 0 }))];
  const gummyDisplay = [...s.gummyDisplay, ...s.sellingGummy.map(colors => ({ sellIn: 0, colors }))].map(d => ({ sellIn: d.sellIn, colors: d.colors, kind: 'gummy' }));
  const lollyDisplay = [...s.lollyDisplay, ...s.sellingLolly.map(e => ({ sellIn: 0, ...e }))].map(d => ({ sellIn: d.sellIn, color: d.color, stand: d.stand, kind: 'lolly' }));
  const flowerDisplay = s.flowerDisplay.map(d => ({ sellIn: d.taken ? 0 : d.sellIn, slot: d.slot }));
  const cottonDisplay = [...s.cottonDisplay, ...s.sellingCotton.map(color => ({ sellIn: 0, color }))].map(d => ({ sellIn: d.sellIn, color: d.color, kind: 'cotton' }));
  const rocketDisplay = [...s.rocketDisplay, ...Array.from({ length: s.sellingRocket }, () => ({ sellIn: 0 }))].map(d => ({ sellIn: d.sellIn, kind: 'rocket' }));
  if (!s.profile) return; // nothing worth keeping until a character is made
  store.set(slotKey(slot), JSON.stringify({ ...s, display, gummyDisplay, lollyDisplay, flowerDisplay, cottonDisplay, rocketDisplay, selling: 0, sellingGummy: [], sellingLolly: [], sellingCotton: [], sellingRocket: 0 }));
}

const validColors = c => Array.isArray(c) && c.length ? c.filter(id => COLOR_IDS.includes(id)) : ['colorRed'];
export function load(i = slot) {
  try {
    const raw = store.get(slotKey(i));
    if (!raw) return newState();
    const base = newState(), data = JSON.parse(raw);
    const inv = Object.fromEntries(Object.keys(base.inv).map(id => [id, Math.max(0, Math.floor(Number(data.inv?.[id]) || 0))]));
    const bags = Array.isArray(data.bags) ? data.bags.map(validColors) : [];
    while (bags.length < inv.gummyBag) bags.push(['colorRed']);
    bags.length = inv.gummyBag;
    const validColor = c => COLOR_IDS.includes(c) ? c : 'colorRed';
    const lollies = Array.isArray(data.lollies) ? data.lollies.map(validColor) : [];
    while (lollies.length < inv.lollipop) lollies.push('colorRed');
    lollies.length = inv.lollipop;
    const pantry = Object.fromEntries(Object.keys(base.pantry).map(id => [id, Math.max(0, Math.floor(Number(data.pantry?.[id]) || 0))]));
    const pantryBags = Array.isArray(data.pantryBags) ? data.pantryBags.map(validColors) : [];
    while (pantryBags.length < pantry.gummyBag) pantryBags.push(['colorRed']);
    pantryBags.length = pantry.gummyBag;
    const lollyDisplay = Array.isArray(data.lollyDisplay) ? data.lollyDisplay.filter(d => d && (d.stand === 0 || d.stand === 1)).map(d => ({ sellIn: Number(d.sellIn) || 0, color: validColor(d.color), stand: d.stand, kind: 'lolly' })) : [];
    const pantryLollies = Array.isArray(data.pantryLollies) ? data.pantryLollies.map(validColor) : [];
    while (pantryLollies.length < pantry.lollipop) pantryLollies.push('colorRed');
    pantryLollies.length = pantry.lollipop;
    const lolly = { ...base.lolly, ...data.lolly }; lolly.color = lolly.state === 'idle' ? null : validColor(lolly.color);
    const colorList = (list, n) => { const out = Array.isArray(list) ? list.map(validColor) : []; while (out.length < n) out.push('colorRed'); out.length = n; return out; };
    const cottons = colorList(data.cottons, inv.cottonCandy), pantryCottons = colorList(data.pantryCottons, pantry.cottonCandy);
    const machineState = (m, b) => ({ ...b, ...(m && typeof m === 'object' ? m : {}), t: Number(m?.t) || 0, state: ['idle', 'running', 'ready'].includes(m?.state) ? m.state : 'idle' });
    const cotton = machineState(data.cotton, base.cotton); cotton.color = cotton.state === 'idle' ? null : validColor(cotton.color);
    const rocket = machineState(data.rocket, base.rocket);
    return {
      ...base, ...data,
      inv, bags, lollies, lolly, pantry, pantryBags, pantryLollies, cottons, pantryCottons, cotton, rocket,
      cottonDisplay: Array.isArray(data.cottonDisplay) ? data.cottonDisplay.slice(0, RULES.cottonSlots).map(d => ({ sellIn: Number(d?.sellIn) || 0, color: validColor(d?.color), kind: 'cotton' })) : [],
      rocketDisplay: Array.isArray(data.rocketDisplay) ? data.rocketDisplay.slice(0, RULES.rocketSlots).map(d => ({ sellIn: Number(d?.sellIn) || 0, kind: 'rocket' })) : [],
      stock: { ...base.stock, ...data.stock }, restock: { ...base.restock, ...data.restock },
      owned: { ...base.owned, ...Object.fromEntries(Object.entries(data.owned && typeof data.owned === 'object' ? data.owned : {}).map(([k, v]) => [k, !!v])) },
      gumball: Array.isArray(data.gumball) ? [0, 1].map(k => Math.max(0, Math.min(GUMBALL.cap, Math.floor(Number(data.gumball[k]) || 0)))) : [0, 0],
      homes: { ...base.homes, ...(data.homes && typeof data.homes === 'object' ? data.homes : {}) },
      machine: { ...base.machine, ...data.machine },
      gummy: { ...base.gummy, ...data.gummy, colors: data.gummy ? validColors(data.gummy.colors) : [] },
      day: Number.isFinite(data.day) && data.day > 0 ? Math.floor(data.day) : 1,
      robots: Array.isArray(data.robots) ? data.robots.filter(c => /^#[0-9a-f]{6}$/i.test(c)).slice(-8) : [],
      robotsBuilt: Math.max(0, Math.floor(Number(data.robotsBuilt) || 0)), booksRead: Math.max(0, Math.floor(Number(data.booksRead) || 0)), birdies: Math.max(0, Math.floor(Number(data.birdies) || 0)),
      mayor: data.mayor === true, mayorSince: Math.max(0, Math.floor(Number(data.mayorSince) || 0)), mayorAskedDay: Math.max(0, Math.floor(Number(data.mayorAskedDay) || 0)),
      helped: Math.max(0, Math.floor(Number(data.helped) || 0)), bizHelped: Math.max(0, Math.floor(Number(data.bizHelped) || 0)),
      ride: RIDES[data.ride] ? data.ride : null, rides: Math.max(0, Math.floor(Number(data.rides) || 0)),
      clock: Number.isFinite(data.clock) && data.clock >= 0 ? data.clock : 0,
      profile: data.profile && typeof data.profile.name === 'string' ? { name: data.profile.name.slice(0, 16), look: data.profile.look && typeof data.profile.look === 'object' ? data.profile.look : {} } : null,
      display: Array.isArray(data.display) ? data.display.slice(0, RULES.displaySlots).map(d => ({ sellIn: Number(d.sellIn) || 0 })) : [],
      gummyDisplay: Array.isArray(data.gummyDisplay) ? data.gummyDisplay.slice(0, RULES.gummySlots).map(d => ({ sellIn: Number(d.sellIn) || 0, colors: validColors(d.colors), kind: 'gummy' })) : [],
      lollyDisplay: [0, 1].flatMap(st => lollyDisplay.filter(d => d.stand === st).slice(0, RULES.lollySlots)),
      selling: 0, sellingGummy: [], sellingLolly: [], sellingCotton: [], sellingRocket: 0,
      patches: data.patches && typeof data.patches === 'object' ? Object.fromEntries(Object.entries(data.patches).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Math.min(RULES.flowerRegrow, Number(v))])) : {},
      flowerDisplay: Array.isArray(data.flowerDisplay)
        ? data.flowerDisplay.filter(d => d && d.slot >= 0 && d.slot < RULES.flowerSlots).filter((d, i, a) => a.findIndex(e => e.slot === d.slot) === i).map(d => ({ sellIn: Number(d.sellIn) || 0, slot: d.slot }))
        : (data.owned?.fl_buckets ? Array.from({ length: RULES.starterBouquets }, (_, slot) => ({ sellIn: saleIn(RULES.flowerSale, base), slot })) : []),
    };
  } catch { return newState(); }
}

export function clearSave(i = slot) { store.del(slotKey(i)); }
