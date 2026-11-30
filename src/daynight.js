/*
 * Day and night in Sugarbell.
 *
 * Each day lasts 10 real minutes (6 AM → 8 PM). At 8 PM the shops close and night falls.
 * Sleep in any house's bed to skip to the next morning; if you stay up, morning comes on its
 * own after 4 more minutes. `clock` is seconds since 6 AM of the current day.
 */

export const DAY = {
  daySeconds: 600,     // 6 AM → 8 PM
  nightSeconds: 240,   // 8 PM → 6 AM if you don't sleep
  dawnSeconds: 45,     // light fades up after waking
  duskSeconds: 50,     // light fades down before closing
  warnAt: 540,         // "the sun is setting" reminder (about 6:36 PM)
};

export const isOpen = clock => clock < DAY.daySeconds;
export const isNight = clock => clock >= DAY.daySeconds;

// 0 = full daylight, 1 = full night.
export function darkness(clock) {
  if (clock >= DAY.daySeconds) return 1;
  if (clock < DAY.dawnSeconds) return 1 - clock / DAY.dawnSeconds;
  const duskStart = DAY.daySeconds - DAY.duskSeconds;
  if (clock > duskStart) return (clock - duskStart) / DAY.duskSeconds;
  return 0;
}

// Hours since midnight, e.g. 13.5 = 1:30 PM.
export function hourOf(clock) {
  if (clock < DAY.daySeconds) return 6 + clock / DAY.daySeconds * 14;
  return (20 + (clock - DAY.daySeconds) / DAY.nightSeconds * 10) % 24;
}

export function clockLabel(clock) {
  const h = hourOf(clock), hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
  const ampm = hh >= 12 ? 'PM' : 'AM', h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

// Advance the clock; returns events the game reacts to.
export function advance(s, dt) {
  const before = s.clock, events = [];
  s.clock += dt;
  if (before < DAY.warnAt && s.clock >= DAY.warnAt) events.push('sunset');
  if (before < DAY.daySeconds && s.clock >= DAY.daySeconds) events.push('closing');
  if (s.clock >= DAY.daySeconds + DAY.nightSeconds) { s.clock = 0; s.day += 1; events.push('morning'); }
  return events;
}

export function sleepUntilMorning(s) { s.clock = 0; s.day += 1; }
