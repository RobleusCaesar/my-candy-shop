import * as THREE from 'three';
import { mat, mesh, cylGeo, sphereGeo } from './kit.js';
import { OPTIONS, DEFAULT_LOOK, GIRL_HAIR, BOY_HAIR, sanitizeLook, buildCharacter } from './character.js';

// Switching between girl and boy swaps anything that only suits the other (keeps colours).
function switchBody(look, body) {
  if (look.body === body) return look;
  const out = { ...look, body };
  if (body === 'boy') {
    if (GIRL_HAIR.includes(out.hair)) out.hair = 'swoop';
    if (['bow', 'flower'].includes(out.accessory)) out.accessory = 'none';
    if (out.eyeStyle === 'lashes') out.eyeStyle = 'round';
    if (out.topStyle === 'dress') out.topStyle = 'tee';
    if (['skirt', 'tutu', 'plaid'].includes(out.bottoms)) out.bottoms = 'jeans';
    out.blush = false;
  } else if (BOY_HAIR.includes(out.hair) && out.hair !== 'curly') { out.hair = 'ponytail'; out.blush = true; }
  return out;
}

/*
 * Title screen, character creator and pause menu.
 *
 * The creator follows the concept art: a "My Candy Shop" plaque, a curved "Create Your
 * Character" ribbon, a wooden board of four steps, the live 3D character on a glowing
 * pedestal (in front of the real candy shop), and a tabbed options panel.
 */

const STEPS = [
  { name: 'Appearance', tabs: ['hair', 'eyes', 'face'] },
  { name: 'Style & Outfit', tabs: ['outfit'] },
  { name: 'Accessories', tabs: ['accessories'] },
  { name: 'Choose a Name', tabs: [] },
];
const TABS = [
  { id: 'hair', label: 'Hair', icon: '<path d="M8 22c-2-9 3-16 12-16s14 7 12 16c-1-5-4-8-7-9-2 3-8 5-14 5-1 1-2 2-3 4z" fill="currentColor"/><path d="M10 22c0 6 4 11 10 11s10-5 10-11" fill="none" stroke="currentColor" stroke-width="2.4"/>' },
  { id: 'eyes', label: 'Eyes', icon: '<path d="M4 20s6-9 16-9 16 9 16 9-6 9-16 9S4 20 4 20z" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="20" cy="20" r="5.5" fill="currentColor"/>' },
  { id: 'face', label: 'Face', icon: '<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="15" cy="17" r="2" fill="currentColor"/><circle cx="25" cy="17" r="2" fill="currentColor"/><path d="M13 23c4 5 10 5 14 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' },
  { id: 'outfit', label: 'Outfit', icon: '<path d="M14 6l-9 5 3 7 4-2v18h16V16l4 2 3-7-9-5c-1 3-3 5-6 5s-5-2-6-5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' },
  { id: 'accessories', label: 'Accessories', icon: '<path d="M20 20c-6-7-14-8-15-3s7 9 15 3zm0 0c6-7 14-8 15-3s-7 9-15 3z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="20" cy="20" r="3.5" fill="currentColor"/>' },
];
const NAMES = ['Coco', 'Taffy', 'Sunny', 'Maple', 'Penny', 'Clover', 'Poppy', 'Jellybean', 'Sprinkles', 'Toffee', 'Honey', 'Pip', 'Gumdrop', 'Biscuit', 'Rosie', 'Ziggy', 'Mallow', 'Lulu', 'Benny', 'Kit'];
const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 16);

const CUPCAKE = `<svg class="cupcake" viewBox="0 0 80 72" aria-hidden="true"><path d="M14 38h52l-7 30H21z" fill="#f5c46a"/><path d="M22 40l3 26M32 40l1 26M42 40v26M52 40l-1 26M60 40l-3 26" stroke="#e0a24a" stroke-width="2.4"/><path d="M10 40c-6-10 4-18 12-15 0-12 14-16 20-8 6-9 22-6 20 8 9-2 16 7 10 15z" fill="#ff9ec0"/><path d="M14 33c6 3 14 2 18-3m6 3c6 3 14 2 20-4" stroke="#ffd1e0" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="12" r="7" fill="#e23b54"/><path d="M41 6c2-4 6-5 9-4" stroke="#5b8a3c" stroke-width="2.4" fill="none"/><g fill="#fff" opacity=".9"><rect x="24" y="26" width="5" height="2" rx="1" transform="rotate(30 26 27)"/><rect x="48" y="24" width="5" height="2" rx="1" transform="rotate(-25 50 25)"/><rect x="36" y="31" width="5" height="2" rx="1" fill="#7fd1ff"/><rect x="58" y="32" width="5" height="2" rx="1" fill="#ffe27a"/></g></svg>`;
const logo = (small = false) => `<div class="logo${small ? ' small' : ''}">${CUPCAKE}<div class="logo-plaque"><span>My Candy Shop</span></div><i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i></div>`;
// A curved banner with folded tails; the text follows the arc with room to spare at both ends.
const RIBBON = `<svg class="ribbon" viewBox="0 0 700 170" aria-label="Create Your Character"><defs>
  <path id="ribbonArc" d="M96 126 Q350 44 604 126"/>
  <linearGradient id="ribbonFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4f7"/><stop offset="1" stop-color="#ffd3e0"/></linearGradient></defs>
  <path d="M10 140 L78 104 L70 160 L46 138 Z" fill="#d4557c"/><path d="M690 140 L622 104 L630 160 L654 138 Z" fill="#d4557c"/>
  <path d="M70 104 L96 96 L94 150 Z" fill="#a83a60"/><path d="M630 104 L604 96 L606 150 Z" fill="#a83a60"/>
  <path d="M70 92 Q350 0 630 92 L630 146 Q350 56 70 146 Z" fill="url(#ribbonFill)" stroke="#e86a92" stroke-width="5" stroke-linejoin="round"/>
  <path d="M84 102 Q350 16 616 102" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".9"/>
  <text font-size="40" font-weight="700" fill="#7a2a4a" letter-spacing="0.5"><textPath href="#ribbonArc" startOffset="50%" text-anchor="middle">Create Your Character</textPath></text></svg>`;
// A round arrow for the turn buttons (the right one is mirrored in CSS).
const ROTATE_L = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14.5 31.5a13 13 0 1 0 1.2-17.4" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><path d="M8.5 9.5 L19 12 L11.5 20.5 Z" fill="currentColor" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
const ROTATE_R = ROTATE_L;

// Small off-screen renderer that draws option thumbnails with the real character model.
function makeThumbnailer() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(140, 140); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#e9c9d2', 2.4));
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(2, 4, 5); scene.add(key);
  const model = new THREE.Group(); scene.add(model);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const frames = {
    head: [[0.55, 2.62, 3.4], [0, 2.32, 0]],
    face: [[0, 2.4, 1.9], [0, 2.32, 0]],
    body: [[1.6, 1.9, 6.2], [0, 1.45, 0]],
    back: [[-2.2, 2.6, -2.6], [0, 2.2, 0]],
    feet: [[1.3, 0.9, 2.6], [0, 0.3, 0.1]],
  };
  return (look, frame = 'head', rotY = 0.25) => {
    buildCharacter(model, look); model.rotation.y = rotY;
    const [p, t] = frames[frame]; cam.position.set(...p); cam.lookAt(...t);
    r.render(scene, cam);
    return r.domElement.toDataURL('image/png');
  };
}

export function createMenus({ root, hero, setLook, world, camera, getSave, getSlots, activeSlot, loadSlot, onStart, onResume }) {
  const el = document.createElement('div'); el.id = 'menus'; root.append(el);
  el.innerHTML = `
    <section class="screen title-screen" hidden>
      ${logo()}
      <p class="tagline">Bake it, display it, sell it — and grow your very own candy empire on Sugarbell Lane.</p>
      <div class="title-buttons">
        <p class="save-hint" hidden></p>
        <div class="save-slots" role="group" aria-label="Saved games"></div>
        <button class="btn-candy" data-act="new">New Game</button>
        <button class="btn-soft" data-act="how">How to Play</button>
      </div>
      <div class="how-card" hidden>
        <h2>How to play</h2>
        <ol>
          <li><b>WASD</b> or arrow keys to walk, drag to look around, scroll to zoom.</li>
          <li>Buy <b>chocolate</b> and <b>sugar</b> at Sugar &amp; Spice — press <b>E</b> at a shelf.</li>
          <li>Make a <b>chocolate bar</b> with the machine at the back of your bakery.</li>
          <li>Put it on the <b>display</b> by your shop door. A customer will come buy it.</li>
          <li>Spend your earnings on more ingredients and keep the shop stocked!</li>
        </ol>
        <button class="btn-soft" data-act="how-close">Got it</button>
      </div>
    </section>
    <section class="screen creator" hidden>
      <header class="creator-head">${logo(true)}${RIBBON}</header>
      <nav class="steps-board" aria-label="Steps"><div class="board-flowers"><i></i><i></i><i></i></div><ol></ol><div class="board-legs"><i></i><i></i></div></nav>
      <div class="stage" aria-label="Drag to turn your character">
        <button class="rotate left" aria-label="Turn left">${ROTATE_L}</button>
        <button class="rotate right" aria-label="Turn right">${ROTATE_R}</button>
      </div>
      <aside class="panel"><div class="tabs" role="tablist"></div><div class="panel-body"></div></aside>
      <div class="creator-actions">
        <button class="btn-back" data-act="back">← Back</button>
        <button class="btn-next"><span class="next-label">Next</span><b>→</b></button>
      </div>
    </section>
    <section class="screen pause" hidden>
      <div class="pause-card">
        <h2>Paused</h2>
        <button class="btn-candy" data-act="resume">Resume</button>
        <button class="btn-soft" data-act="edit">Change My Look</button>
        <button class="btn-soft" data-act="newgame">New Game</button>
        <button class="btn-soft" data-act="title">Title Screen</button>
      </div>
    </section>`;
  const $ = s => el.querySelector(s);
  const screens = { title: $('.title-screen'), creator: $('.creator'), pause: $('.pause') };

  // --- Pedestal on the candy shop forecourt -------------------------------
  const STAGE = { x: 0, z: -37.6 };
  const pedestal = new THREE.Group(); pedestal.position.set(STAGE.x, 0.2, STAGE.z); pedestal.visible = false; world.add(pedestal);
  const gold = mat('#e9bd5f', 0.28, { metalness: 0.6 });
  mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.22, 72), mat('#8a5a3c', 0.5), pedestal, 0, 0.11, 0);              // chocolate base
  mesh(new THREE.TorusGeometry(2.32, 0.05, 10, 96), gold, pedestal, 0, 0.225, 0).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(2.02, 2.08, 0.18, 72), mat('#f7a8c2', 0.45), pedestal, 0, 0.31, 0);             // pink tier
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, st = mesh(new THREE.BoxGeometry(0.09, 0.18, 0.02), mat('#fff6fa', 0.5), pedestal, Math.sin(a) * 2.06, 0.31, Math.cos(a) * 2.06, 1, 1, 1, false); st.rotation.y = a; }
  mesh(new THREE.CylinderGeometry(1.96, 1.98, 0.05, 72), mat('#fffaf4', 0.35), pedestal, 0, 0.42, 0);              // cream top
  const frost = mat('#ffffff', 0.4);
  for (let k = 0; k < 52; k++) {                                                                                // scalloped frosting with a few drips
    const a = k / 52 * Math.PI * 2;
    mesh(sphereGeo, frost, pedestal, Math.sin(a) * 1.99, 0.42, Math.cos(a) * 1.99, 0.12, 0.07, 0.12, false);
    if (k % 3 === 0) mesh(sphereGeo, frost, pedestal, Math.sin(a) * 2.05, 0.35, Math.cos(a) * 2.05, 0.055, 0.09 + (k % 2) * 0.03, 0.055, false);
  }
  const SPRINKLES = ['#ff6f9a', '#ffd166', '#7cc4a4', '#8fb8ff', '#c98bdb', '#ffffff'];
  for (let k = 0; k < 60; k++) {
    const a = k * 2.399, r = 1.55 + (k % 5) * 0.08;
    const sp = mesh(new THREE.CapsuleGeometry(0.018, 0.07, 2, 6), mat(SPRINKLES[k % SPRINKLES.length], 0.4), pedestal, Math.sin(a) * r, 0.452, Math.cos(a) * r, 1, 1, 1, false);
    sp.rotation.set(Math.PI / 2, 0, a * 3);
  }
  const bulbs = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: '#fff2c4' }), pedestal, Math.sin(a) * 2.4, 0.12, Math.cos(a) * 2.4, 0.06, 0.06, 0.06, false); });
  const glow = mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 72), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), pedestal, 0, 0.455, 0); glow.rotation.x = Math.PI / 2;
  const halo = mesh(new THREE.RingGeometry(1.9, 3.1, 64), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), pedestal, 0, 0.05, 0, 1, 1, 1, false); halo.rotation.x = -Math.PI / 2;
  const sparkles = Array.from({ length: 14 }, (_, i) => { const s = mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? '#fff6c8' : '#ffc2d6', transparent: true }), pedestal, 0, 0, 0, 0.06, 0.06, 0.06, false); s.userData.a = i / 14 * Math.PI * 2; s.userData.o = i * 0.37; return s; });
  // Studio lights so the character is easy to see at any time of day. They live in the world
  // (always there, switched off outside the creator) so the scene's light count never changes.
  const pedLight = new THREE.PointLight('#ffd7e4', 0, 9, 1.4); pedLight.position.set(STAGE.x, 3.7, STAGE.z + 2.5); world.add(pedLight);
  const keyLight = new THREE.SpotLight('#fff4ea', 0, 26, 0.42, 0.7, 1); keyLight.position.set(STAGE.x + 2.6, 7.5, STAGE.z + 7.5);
  keyLight.target.position.set(STAGE.x, 1.6, STAGE.z); world.add(keyLight, keyLight.target);
  const fillLight = new THREE.PointLight('#ffe6f0', 0, 14, 1.1); fillLight.position.set(STAGE.x - 4, 3.2, STAGE.z + 4.5); world.add(fillLight);
  const rimLight = new THREE.PointLight('#cfe6ff', 0, 11, 1.2); rimLight.position.set(STAGE.x + 0.8, 4.6, STAGE.z - 3); world.add(rimLight);
  const studio = on => { keyLight.intensity = on ? 34 : 0; fillLight.intensity = on ? 14 : 0; rimLight.intensity = on ? 12 : 0; pedLight.intensity = on ? 6 : 0; };

  // --- State ---------------------------------------------------------------
  let mode = 'none'; // 'title' | 'creator' | 'pause' | 'none'
  let editing = false; // creator opened from the pause menu (keeps progress)
  let look = sanitizeLook(DEFAULT_LOOK), name = '', step = 0, tab = 'hair';
  let newSlot, replacing = false; // which save slot a new game goes into; choosing a slot to replace
  let spin = 0, spinTarget = 0, t = 0;
  let thumbs = null; const thumb = (...a) => (thumbs ||= makeThumbnailer())(...a);

  const show = which => {
    for (const [k, s] of Object.entries(screens)) s.hidden = k !== which;
    mode = which; document.body.classList.toggle('menu-open', which !== 'none');
    pedestal.visible = which === 'creator';
    if (which !== 'creator') camera.clearViewOffset();
  };

  // --- Title -----------------------------------------------------------------
  // Four saved-game circles: each shows the character's face with their name below. Click one to play.
  let slots = [];
  function renderSlots() {
    slots = getSlots();
    const any = slots.some(Boolean), active = activeSlot(), box = $('.save-slots');
    box.hidden = !any;
    box.classList.toggle('replacing', replacing);
    box.innerHTML = slots.map((sv, i) => sv
      ? `<button class="save-slot filled${i === active && !replacing ? ' last' : ''}" data-slot="${i}" aria-label="${replacing ? 'Replace' : 'Play as'} ${escapeHtml(sv.name)}"><span class="save-face"><img alt="" src="${thumb(sanitizeLook(sv.look), 'head', 0.12)}"></span><b class="save-name">${escapeHtml(sv.name)}</b><small>Day ${sv.day} · $${sv.coins}</small></button>`
      : `<button class="save-slot empty" data-slot="${i}" aria-label="New game in spot ${i + 1}"${replacing ? ' disabled' : ''}><span class="save-face">+</span><b class="save-name">New Game</b><small>&nbsp;</small></button>`).join('');
    const hint = $('.save-hint');
    hint.hidden = !replacing; hint.textContent = 'All 4 spots are full. Pick a game to replace:';
    const nb = $('[data-act="new"]');
    nb.textContent = replacing ? 'Cancel' : 'New Game';
    nb.className = any ? 'btn-soft' : 'btn-candy';
  }
  function openTitle() {
    replacing = false;
    renderSlots();
    $('.how-card').hidden = true;
    show('title');
  }
  // New Game fills the first empty spot; once all four are taken, pick one to replace.
  function startNew() {
    const free = slots.findIndex(sv => !sv);
    if (free >= 0) return openCreator({ slot: free });
    replacing = true; renderSlots();
  }
  function pickSlot(i) {
    const sv = slots[i];
    if (replacing) {
      if (!confirm(`Replace ${sv.name}'s game? ${sv.name}'s shop, money and items will be gone for good.`)) return;
      replacing = false; return openCreator({ slot: i });
    }
    if (!sv) return openCreator({ slot: i });
    loadSlot(i); show('none'); onResume(false);
  }

  // --- Creator ---------------------------------------------------------------
  function openCreator({ edit = false, profile = null, slot } = {}) {
    editing = edit; newSlot = slot;
    look = sanitizeLook(profile?.look ?? DEFAULT_LOOK); name = profile?.name ?? '';
    step = 0; tab = 'hair'; spin = spinTarget = 0;
    setLook(look);
    show('creator');
    render();
  }
  const stepsList = $('.steps-board ol');
  function renderSteps() {
    stepsList.innerHTML = STEPS.map((s, i) => `<li><button class="step${i === step ? ' active' : ''}${i < step ? ' done' : ''}" data-step="${i}"><b>${i + 1}</b><span>${s.name}</span></button></li>`).join('');
  }
  function renderTabs() {
    $('.tabs').innerHTML = TABS.map(tb => `<button role="tab" class="tab${tb.id === tab && step < 3 ? ' active' : ''}" data-tab="${tb.id}" aria-selected="${tb.id === tab}"><svg viewBox="0 0 40 40">${tb.icon}</svg><span>${tb.label}</span></button>`).join('');
  }
  const swatches = (key, colors, extraClass = '') => colors.map(c => `<button class="swatch ${extraClass}${look[key] === c ? ' selected' : ''}" data-key="${key}" data-val="${c}" style="--c:${c}" aria-label="${key} ${c}"></button>`).join('');
  const thumbsRow = (key, items, makeLook, frame) => items.map(it => `<button class="thumb${look[key] === it.id ? ' selected' : ''}" data-key="${key}" data-val="${it.id}" title="${it.name}"><img alt="${it.name}" src="${thumb(makeLook(it.id), frame)}"><span>${it.name}</span></button>`).join('');
  const toggle = (key, label) => `<button class="toggle${look[key] ? ' on' : ''}" data-key="${key}" data-toggle="1"><i></i>${label}</button>`;
  const row = (title, inner, carousel = false) => `<section class="opt-row"><h3>${title}</h3>${carousel ? `<div class="carousel"><button class="nudge" data-dir="-1" aria-label="Scroll left">‹</button><div class="track">${inner}</div><button class="nudge" data-dir="1" aria-label="Scroll right">›</button></div>` : `<div class="choices">${inner}</div>`}</section>`;
  const eyeChoices = () => OPTIONS.eyes.map(c => `<button class="eye${look.eyes === c ? ' selected' : ''}" data-key="eyes" data-val="${c}" style="--c:${c}" aria-label="Eye color ${c}"><i></i></button>`).join('');
  const faceChoices = () => OPTIONS.skin.map(c => `<button class="face${look.skin === c ? ' selected' : ''}" data-key="skin" data-val="${c}" style="--c:${c}" aria-label="Skin tone ${c}"><i></i></button>`).join('');
  function renderBody() {
    const body = $('.panel-body');
    if (step === 3) {
      body.innerHTML = `<section class="opt-row name-row"><h3>What's your name?</h3>
        <div class="name-field"><input id="hero-name" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Type a name" value="${name.replace(/"/g, '&quot;')}"><button class="dice" data-act="dice" aria-label="Pick a random name">🎲</button></div>
        <p class="name-preview">${name.trim() ? `Welcome to Sugarbell, <b>${escapeHtml(name.trim())}</b>!<br>Your sweet shop is waiting on Sugarbell Lane.` : 'Pick a name, or roll the dice for a sweet one.'}</p></section>`;
      const input = body.querySelector('input');
      input.addEventListener('input', () => { name = cleanName(input.value); if (input.value !== name) input.value = name; updatePreview(); updateNext(); });
      input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && name.trim()) next(); });
      setTimeout(() => input.focus(), 30);
      return;
    }
    let html = '';
    if (tab === 'hair') {
      html += row('Girl or Boy', thumbsRow('body', OPTIONS.body, id => switchBody(look, id), 'body'));
      html += row('Hairstyle', thumbsRow('hair', OPTIONS.hair, id => ({ ...look, hair: id, accessory: 'none' }), 'head'), true);
      html += row('Hair Color', swatches('hairColor', OPTIONS.hairColor));
      // Quick picks from the other appearance tabs, as in the concept art.
      html += row('Eyes', eyeChoices(), true);
      html += row('Face / Skin Tone', faceChoices(), true);
    } else if (tab === 'eyes') {
      html += row('Eye Color', eyeChoices());
      html += row('Eye Style', thumbsRow('eyeStyle', OPTIONS.eyeStyle, id => ({ ...look, eyeStyle: id, accessory: look.accessory === 'glasses' ? 'none' : look.accessory }), 'face'), true);
    } else if (tab === 'face') {
      html += row('Face / Skin Tone', faceChoices(), true);
      html += row('Smile', thumbsRow('smile', OPTIONS.smile, id => ({ ...look, smile: id }), 'face'));
      html += row('Details', toggle('blush', 'Rosy cheeks') + toggle('freckles', 'Freckles'));
    } else if (tab === 'outfit') {
      html += row('Top', thumbsRow('topStyle', OPTIONS.topStyle.filter(t => look.body === 'girl' || t.id !== 'dress'), id => ({ ...look, topStyle: id, apron: 'none' }), 'body'), true);
      html += row('Top Color', swatches('top', OPTIONS.top));
      html += row('Apron', thumbsRow('apron', OPTIONS.apron, id => ({ ...look, apron: id }), 'body') + swatches('apronColor', OPTIONS.apronColor, 'small'));
      html += row('Bottoms', thumbsRow('bottoms', OPTIONS.bottoms, id => ({ ...look, bottoms: id, apron: 'none' }), 'body'), true);
      html += row('Bottoms Color', swatches('bottomsColor', OPTIONS.bottomsColor));
      html += row('Shoes', thumbsRow('shoeStyle', OPTIONS.shoeStyle, id => ({ ...look, shoeStyle: id }), 'feet') + swatches('shoes', OPTIONS.shoes, 'small'));
    } else if (tab === 'accessories') {
      html += row('Accessory', thumbsRow('accessory', OPTIONS.accessory, id => ({ ...look, accessory: id }), 'head'), true);
      html += row('Accessory Color', swatches('accessoryColor', OPTIONS.accessoryColor));
    }
    body.innerHTML = html;
    body.querySelectorAll('.track').forEach(track => { const sel = track.querySelector('.selected'); if (sel) track.scrollLeft = Math.max(0, sel.offsetLeft - track.clientWidth / 2 + sel.clientWidth / 2); });
  }
  function updatePreview() {
    const p = $('.name-preview'); if (!p) return;
    p.innerHTML = name.trim() ? `Welcome to Sugarbell, <b>${escapeHtml(name.trim())}</b>!<br>Your sweet shop is waiting on Sugarbell Lane.` : 'Pick a name, or roll the dice for a sweet one.';
  }
  function updateNext() {
    const btn = $('.btn-next');
    const label = step < 3 ? `Next: ${STEPS[step + 1].name}` : editing ? 'Save My Look' : 'Open My Candy Shop!';
    btn.querySelector('.next-label').textContent = label;
    btn.disabled = step === 3 && !name.trim();
    $('[data-act="back"]').textContent = step === 0 ? (editing ? '← Cancel' : '← Back') : '← Back';
  }
  function render() { renderSteps(); renderTabs(); renderBody(); updateNext(); }
  function goStep(i, t2) { step = Math.max(0, Math.min(3, i)); tab = t2 ?? STEPS[step].tabs[0] ?? tab; render(); }
  function next() {
    if (step < 3) return goStep(step + 1);
    if (!name.trim()) return;
    const profile = { name: name.trim(), look: { ...look } };
    show('none');
    onStart(profile, !editing, newSlot);
  }
  function back() {
    if (step > 0) return goStep(step - 1);
    if (editing) { show('none'); onResume(true); } else openTitle();
  }

  // --- Events ------------------------------------------------------------------
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    const act = b.dataset.act;
    if (b.dataset.slot !== undefined) pickSlot(+b.dataset.slot);
    else if (act === 'new') { if (replacing) { replacing = false; renderSlots(); } else startNew(); }
    else if (act === 'how') $('.how-card').hidden = false;
    else if (act === 'how-close') $('.how-card').hidden = true;
    else if (act === 'back') back();
    else if (act === 'dice') { name = NAMES[Math.floor(Math.random() * NAMES.length)]; const i = $('#hero-name'); if (i) i.value = name; updatePreview(); updateNext(); }
    else if (act === 'resume') { show('none'); onResume(true); }
    else if (act === 'edit') openCreator({ edit: true, profile: getSave()?.profile });
    else if (act === 'newgame') { openTitle(); startNew(); }
    else if (act === 'title') openTitle();
    else if (b.classList.contains('btn-next')) next();
    else if (b.dataset.step) goStep(+b.dataset.step);
    else if (b.dataset.tab) { const i = STEPS.findIndex(s => s.tabs.includes(b.dataset.tab)); step = i; tab = b.dataset.tab; render(); }
    else if (b.dataset.key) {
      const key = b.dataset.key;
      look = key === 'body' ? switchBody(look, b.dataset.val) : { ...look, [key]: b.dataset.toggle ? !look[key] : b.dataset.val };
      setLook(look);
      const scroll = [...el.querySelectorAll('.track')].map(tr => tr.scrollLeft);
      renderBody();
      el.querySelectorAll('.track').forEach((tr, i) => { tr.scrollLeft = scroll[i] ?? 0; });
    } else if (b.classList.contains('nudge')) { const tr = b.parentElement.querySelector('.track'); tr.scrollBy({ left: +b.dataset.dir * tr.clientWidth * 0.7, behavior: 'smooth' }); }
    else if (b.classList.contains('rotate')) spinTarget += b.classList.contains('left') ? -Math.PI / 4 : Math.PI / 4;
  });
  // Drag on the stage to spin the character.
  const stage = $('.stage');
  let dragX = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; dragX = e.clientX; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => { if (dragX === null) return; spinTarget += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
  stage.addEventListener('pointerup', () => { dragX = null; });

  // --- Per-frame camera and pedestal -----------------------------------------------
  function update(dt) {
    t += dt;
    if (mode === 'title') {
      const a = t * 0.05 + 0.4;
      camera.position.set(Math.sin(a) * 58, 36, -32 + Math.cos(a) * 58);
      camera.lookAt(0, 3, -34);
      return true;
    }
    if (mode === 'creator') {
      hero.root.position.set(STAGE.x, 0.64, STAGE.z);
      spin = THREE.MathUtils.damp(spin, spinTarget, 8, dt);
      hero.model.rotation.y = spin; hero.model.position.y = Math.sin(t * 2) * 0.03;
      for (const l of hero.limbs) l.rotation.x = 0;
      // Frame the character left of centre, between the steps board and the options panel.
      const w = innerWidth, h = innerHeight, wide = w > 900;
      camera.aspect = w / h;
      // Wide: character between the board and the panel. Narrow: character above the stacked panel.
      if (wide) camera.setViewOffset(w, h, w * 0.05, 0, w, h); else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
      camera.position.set(STAGE.x, 2.75, STAGE.z + (wide ? 6.3 : 10.5));
      camera.lookAt(STAGE.x, 1.95, STAGE.z);
      camera.updateProjectionMatrix();
      glow.material.color.setHSL(0.12, 1, 0.78 + Math.sin(t * 3) * 0.08);
      studio(true);
      bulbs.forEach((b, i) => b.material.color.set((Math.floor(t * 8) + i) % 4 === 0 ? '#ffffff' : ['#ff9ec0', '#ffd166', '#9fe0c8', '#b7d0ff'][i % 4]));
      sparkles.forEach(s => { const k = (t * 0.35 + s.userData.o) % 1; const a = s.userData.a + t * 0.4; s.position.set(Math.cos(a) * 1.7, 0.5 + k * 3.2, Math.sin(a) * 1.7); s.material.opacity = Math.sin(k * Math.PI); });
      return true;
    }
    studio(false);
    return mode === 'pause';
  }

  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (mode === 'none') show('pause');
    else if (mode === 'pause') { show('none'); onResume(true); }
  });

  return {
    get active() { return mode !== 'none'; },
    get mode() { return mode; },
    openTitle, openCreator, update,
    pause: () => show('pause'),
  };
}
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
