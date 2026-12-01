/*
 * Where townsfolk can walk, and what they like to visit.
 *
 * A small graph of sidewalk waypoints (world x/z) joined by straight, obstacle-free legs:
 * both sidewalks of Sugarbell Lane and Maple Street, the crosswalks, the candy shop square,
 * the chapel and town hall, Sugar & Spice, the park and gazebo, and each house's front door.
 * Walkers follow shortest paths through it, so they never cut through buildings or fences.
 */

const N = {
  // Sugarbell Lane, west and east sidewalks (north → south)
  LW_N: [-10.6, -30.5], LW_20: [-10.6, -20], LW_15: [-10.6, -15], LW_9: [-10.6, -9], LW_C: [-10.6, 2.2], LW_S: [-10.75, 21.8],
  LW_35: [-10.6, 35], LW_47: [-10.6, 47], LW_54: [-10.6, 54], LW_62: [-10.6, 62],
  LE_N: [10.6, -30.5], LE_20: [10.6, -20], LE_15: [10.6, -15], LE_9: [10.6, -9], LE_C: [10.6, 2.2], LE_S: [10.75, 21.8],
  LE_33: [10.6, 33], LE_45: [10.6, 45], LE_58: [10.4, 58],
  // Maple Street, north and south sidewalks
  MN_W20: [-20, 2.2], MN_W36: [-36, 2.2], MN_W50: [-50, 2.2], MN_E20: [20, 2.2], MN_E40: [40, 2.2], MN_E52: [52, 2.2],
  MS_W20: [-20, 21.8], MS_W36: [-36, 21.8], MS_W50: [-50, 21.8], MS_E20: [20, 21.8], MS_E32: [32, 21.8], MS_E45: [45, 21.8],
  // Candy shop square, chapel and town hall
  F_W: [-9, -35], F_E: [9, -35], F_C: [0, -38.5], F_DOOR: [0, -44.3], SHOP_IN: [-1, -48.6],
  F_WW: [-14, -34.3], F_WW2: [-18.5, -35.6], CH_PATH: [-24, -41], CH: [-28, -42],
  F_EE: [14, -34.3], F_EE2: [18.5, -35.6], TH_PATH: [24, -41.2], TH: [27.6, -44],
  // Inside the candy shop
  SI_W: [-12.5, -48.35], SI_BARRELS: [-16.4, -51], SI_C: [2, -52], SI_LOLLI: [3.3, -59.2],
  // Sugar & Spice
  SS_DOOR: [14.6, -15], SS_IN: [19, -15], SS_LOOK: [27, -10.5],
  // Park
  P_GATE: [14.6, 45], P_IN: [16.2, 44], P_BENCH: [15.9, 38.2], P_W: [24, 45], P_FOUNT: [27.2, 45],
  P_MGATE: [32, 26], P_S: [32, 38.3], P_GZ1: [37, 40.5], P_GZ_IN: [39.8, 45], GAZEBO: [43.2, 45],
  // Window shopping on the west side
  WS_FLOWERS: [-13.4, -15], WS_BOOKS: [-13.4, 54],
  // City Hall, at the east end of Maple Street
  CITY_PLAZA: [55.5, 12], CITY_STEPS: [59.6, 12], CITY_IN: [67.5, 12],
  // The south end of the lane: Bolt & Gear Robotics, the library and the Birdie Bar
  LW_74: [-10.6, 74], LW_92: [-10.6, 92.5], LW_102: [-10.6, 102], LW_112: [-10.6, 113.5],
  LE_74: [10.6, 74], LE_96: [10.6, 96], LE_112: [10.6, 113.5],
  RW_LOOK: [-12.6, 92.5], RW_DOOR: [-12.4, 102], RW_IN: [-17.5, 99.5],
  LIB_DOOR: [12.2, 96], LIB_IN: [17.5, 93.5],
  SP_W: [-10, 119], SP_E: [10, 119], SP_C: [0, 122], PUTT: [-12, 118.6], PATIO: [13, 119.6],
  BB_DOOR: [0, 128.4], BB_IN: [0, 134],
};
const E = [
  'LW_N LW_20 LW_15 LW_9 LW_C LW_S LW_35 LW_47 LW_54 LW_62', 'LE_N LE_20 LE_15 LE_9 LE_C LE_S LE_33 LE_45 LE_58',
  'LW_C LE_C', 'LW_S LE_S',
  'LW_C MN_W20 MN_W36 MN_W50', 'LE_C MN_E20 MN_E40 MN_E52', 'LW_S MS_W20 MS_W36 MS_W50', 'LE_S MS_E20 MS_E32 MS_E45',
  'LW_N F_W F_C', 'LE_N F_E F_C', 'F_C F_DOOR SHOP_IN', 'F_W F_WW F_WW2 CH_PATH CH', 'F_E F_EE F_EE2 TH_PATH TH',
  'SHOP_IN SI_W SI_BARRELS', 'SHOP_IN SI_C SI_LOLLI',
  'LE_15 SS_DOOR SS_IN SS_LOOK',
  'LE_45 P_GATE P_IN P_BENCH', 'P_GATE P_W P_FOUNT', 'P_W P_S', 'MS_E32 P_MGATE P_S P_GZ1 P_GZ_IN GAZEBO',
  'LW_15 WS_FLOWERS', 'LW_54 WS_BOOKS',
  'MN_E52 CITY_PLAZA', 'MS_E45 CITY_PLAZA', 'CITY_PLAZA CITY_STEPS CITY_IN',
  'LW_62 LW_74 LW_92 LW_102 LW_112 SP_W SP_C', 'LE_58 LE_74 LE_96 LE_112 SP_E SP_C',
  'LW_92 RW_LOOK', 'LW_102 RW_DOOR RW_IN', 'LE_96 LIB_DOOR LIB_IN', 'SP_W PUTT', 'SP_E PATIO', 'SP_C BB_DOOR BB_IN',
];

// Places to visit: which way to face while there, and how long to linger (seconds).
const WEST = -Math.PI / 2, EAST = Math.PI / 2, NORTH = Math.PI, SOUTH = 0;
export const POIS = {
  F_C: { face: NORTH, wait: [3, 6] },          // admire the candy shop
  CH: { face: WEST, wait: [4, 7] }, TH: { face: EAST, wait: [4, 7] }, // TH: the Mayor's Garden now
  CITY_STEPS: { face: EAST, wait: [3, 6] }, CITY_IN: { face: EAST, wait: [5, 9] },
  SS_LOOK: { face: EAST, wait: [4, 8] },
  P_FOUNT: { face: EAST, wait: [5, 9] }, P_BENCH: { face: EAST, wait: [6, 10] }, P_S: { face: SOUTH, wait: [3, 6] }, GAZEBO: { face: SOUTH, wait: [6, 10] },
  WS_FLOWERS: { face: WEST, wait: [3, 6] }, WS_BOOKS: { face: WEST, wait: [4, 7] },
  SI_BARRELS: { face: WEST, wait: [4, 7] }, SI_LOLLI: { face: EAST, wait: [4, 7] },
  RW_LOOK: { face: WEST, wait: [4, 7] }, RW_IN: { face: WEST, wait: [6, 10] }, LIB_IN: { face: EAST, wait: [6, 11] },
  PUTT: { face: SOUTH, wait: [4, 8] }, PATIO: { face: SOUTH, wait: [5, 9] }, BB_IN: { face: SOUTH, wait: [6, 11] },
};
const OUTDOOR = ['F_C', 'CH', 'TH', 'SS_LOOK', 'P_FOUNT', 'P_BENCH', 'P_S', 'GAZEBO', 'CITY_STEPS', 'CITY_IN',
  'RW_LOOK', 'RW_IN', 'LIB_IN', 'PUTT', 'PATIO', 'BB_IN']; // the boarded-up shops get no visitors

export function buildTown(homes) {
  const pos = Object.fromEntries(Object.entries(N).map(([k, [x, z]]) => [k, { x, z }]));
  const adj = Object.fromEntries(Object.keys(pos).map(k => [k, []]));
  const link = (a, b) => { adj[a].push(b); adj[b].push(a); };
  for (const chain of E) { const ids = chain.split(' '); for (let i = 1; i < ids.length; i++) link(ids[i - 1], ids[i]); }
  // Each house: door → gate → the sidewalk node at the same x.
  homes.forEach((h, i) => {
    const door = `H${i}_DOOR`, gate = `H${i}_GATE`, walk = `H${i}_WALK`;
    pos[door] = h.door; pos[gate] = h.gate; pos[walk] = { x: h.gate.x, z: h.south ? 21.8 : 2.2 };
    adj[door] = []; adj[gate] = []; adj[walk] = [];
    link(door, gate); link(gate, walk);
    // Splice the walk node into its sidewalk between the nearest neighbours.
    const row = Object.keys(N).filter(k => Math.abs(N[k][1] - pos[walk].z) < 0.3 && (h.south ? k.startsWith('MS_') || k === 'LW_S' || k === 'LE_S' : k.startsWith('MN_') || k === 'LW_C' || k === 'LE_C'));
    const near = row.sort((a, b) => Math.abs(pos[a].x - pos[walk].x) - Math.abs(pos[b].x - pos[walk].x))[0];
    link(walk, near);
    h.node = door;
  });

  // Dijkstra over the little graph; returns the list of points after `from`.
  function route(from, to) {
    const dist = { [from]: 0 }, prev = {}, open = new Set([from]);
    while (open.size) {
      let u = null; for (const k of open) if (u === null || dist[k] < dist[u]) u = k;
      open.delete(u);
      if (u === to) break;
      for (const v of adj[u]) {
        const d = dist[u] + Math.hypot(pos[u].x - pos[v].x, pos[u].z - pos[v].z);
        if (dist[v] === undefined || d < dist[v]) { dist[v] = d; prev[v] = u; open.add(v); }
      }
    }
    if (dist[to] === undefined) return [];
    const out = []; for (let k = to; k !== from; k = prev[k]) out.unshift({ ...pos[k], id: k });
    return out;
  }

  // A day out: 2–4 stops, and roughly half of townsfolk pop into the candy shop.
  function planOuting(random = Math.random, shopChance = 0.55) {
    const stops = [], n = 2 + Math.floor(random() * 3);
    const pool = [...OUTDOOR];
    for (let i = 0; i < n; i++) stops.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    if (random() < shopChance) stops.splice(Math.floor(random() * (stops.length + 1)), 0, 'SHOP');
    return stops;
  }
  return { pos, route, planOuting };
}
