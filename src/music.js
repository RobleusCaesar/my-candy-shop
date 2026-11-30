import trackUrl from './assets/candy-shop-morning.mp3';

/*
 * Quiet looping background music ("Candy Shop Morning").
 * Browsers only allow sound after the player interacts, so it starts on the first click or
 * key press and fades in gently. The ♪ button (or M) turns it off; the choice is remembered.
 */
const VOLUME = 0.2;          // a soft backing track, well under the sound effects
const PREF = 'my-candy-shop.music';

export function setupMusic(button) {
  const audio = new Audio(trackUrl);
  audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
  let muted = localStorage.getItem(PREF) === 'off';
  let interacted = false, fade = 0;

  // Each fade replaces the previous one, so a quick off/on can't leave the music paused.
  function fadeTo(target, ms, then) {
    clearInterval(fade);
    const from = audio.volume, t0 = performance.now();
    fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = from + (target - from) * k;
      if (k >= 1) { clearInterval(fade); then?.(); }
    }, 30);
  }
  function play(ms) {
    if (muted || !interacted) return;
    if (audio.paused) audio.play().then(() => fadeTo(VOLUME, ms)).catch(() => {});
    else fadeTo(VOLUME, ms);
  }
  function render() {
    button.textContent = muted ? '♪ off' : '♪';
    button.setAttribute('aria-pressed', String(!muted));
    button.title = muted ? 'Music is off — click or press M to turn it on' : 'Music is on — click or press M to turn it off';
    button.classList.toggle('off', muted);
  }
  function toggle() {
    muted = !muted;
    try { localStorage.setItem(PREF, muted ? 'off' : 'on'); } catch { /* storage may be unavailable */ }
    if (muted) fadeTo(0, 500, () => audio.pause());
    else play(1500);
    render();
  }

  const firstTouch = () => { if (interacted) return; interacted = true; play(3000); };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, firstTouch, { passive: true });
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat && !(e.target instanceof HTMLInputElement)) toggle();
  });
  button.addEventListener('click', e => { e.currentTarget.blur(); toggle(); });
  // Pause while the tab is hidden; pick back up quietly when it returns.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearInterval(fade); audio.pause(); }
    else { audio.volume = 0; play(1500); }
  });
  render();
  return { toggle, get muted() { return muted; }, get playing() { return !audio.paused; }, get volume() { return audio.volume; } };
}
