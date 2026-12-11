'use strict';
// =====================================================================
//  GAME – herní smyčka, postavy, místnosti, dialogy, UI, ukládání
// =====================================================================

const D = GAME_DATA;
const FLOOR_TOP = 300;
const REL_NAMES = ['', 'nepřátelsky', 'chladně', 'neutrálně', 'přátelsky', 'důvěrně'];
const DAYS = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
const SAVE_KEY = 'corpora_save_v3';
const SET_KEY = 'corpora_settings_v1';
// Herní minuty se počítají od D.dayStart (nejdřívější možný příchod).
// Konec dne (D.dayEnd) i začátek (D.startHour) můžou být funkce – závisí na percích.
const SPEED_LEN = 9 * 60; // „délka dne“ v nastavení = 9 herních hodin
const HOME = 'home';      // NPC mimo budovu (ještě nepřišlo / už odešlo)
function dayLen() { return G.state ? (U.val(D.dayEnd, api) - D.dayStart) * 60 : 1e9; }

// ---------------------------------------------------------------------
//  Nastavení (ukládá se do localStorage)
// ---------------------------------------------------------------------
const Settings = {
  dayMinutes: 9, walkSpeed: 1, showNames: true, debug: false, typing: true, sound: true, volume: 0.7,
  load() { try { Object.assign(this, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { /* ignore */ } },
  save() {
    try { localStorage.setItem(SET_KEY, JSON.stringify({ dayMinutes: this.dayMinutes, walkSpeed: this.walkSpeed, showNames: this.showNames, debug: this.debug, typing: this.typing, sound: this.sound, volume: this.volume })); } catch (e) { /* ignore */ }
  },
};

// ---------------------------------------------------------------------
//  Mobil: dotyk, orientace, celá obrazovka
// ---------------------------------------------------------------------
/** Nejmenší měřítko vrstvy ovládání – aby písmo na telefonu zůstalo čitelné. */
const UI_MIN_SCALE = 0.85;
/** Velikost postav: u zadní stěny a u spodního okraje obrazu (perspektiva). */
const ACTOR_SCALE_BACK = 1.3, ACTOR_SCALE_FRONT = 1.6;
const Mobile = {
  touch: window.matchMedia('(hover: none) and (pointer: coarse)').matches,
  ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  portrait: false,
  /** Telefon na výšku: hra stojí a ukáže se výzva k otočení. */
  check() {
    this.portrait = this.touch && window.innerHeight > window.innerWidth;
    $('rotate').classList.toggle('hidden', !this.portrait);
  },
  canFullscreen() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); },
  toggleFullscreen() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    Promise.resolve(req.call(el, { navigationUI: 'hide' }))
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
      .catch(() => { /* zamknutí orientace nemusí být povolené */ });
  },
};

// ---------------------------------------------------------------------
//  Místnosti – předzpracování dat + navigační mřížky
// ---------------------------------------------------------------------
const Rooms = {};
function buildRooms() {
  for (const [id, r] of Object.entries(D.rooms)) {
    r.id = id;
    r.floorTop = r.floorTop || FLOOR_TOP;
    r.floorRect = { x1: 36, y1: r.floorTop + 26, x2: r.width - 36, y2: VIEW_H - 16 };
    r.objects.forEach((o, i) => {
      const P = Draw.PROPS[o.type];
      if (!P) { console.warn('Neznámý typ objektu', o.type); o.P = { w: 40, h: 40, draw() {} }; } else o.P = P;
      o.w = o.w || o.P.w; o.h = o.h || o.P.h; o.d = o.d ?? o.P.d ?? 0;
      o.wall = !!o.P.wall;
      o.id = o.id || `${id}_${i}`;
      o.room = id;
      o.interactive = !!(o.name && (o.look || o.onUse || o.dialog || o.to || o.panel || o.pc));
    });
    const blockers = r.objects
      .filter((o) => !o.wall && o.block !== false && o.d)
      .map((o) => ({ x: o.x - o.w / 2 - 12, y: o.y - o.d - 5, w: o.w + 24, h: o.d + 10 }));
    r.grid = new NavGrid(r.width, r.floorRect, blockers);
    Rooms[id] = r;
  }
}

/** Objekt v místnosti roomId, který vede do toId (dveře s `to` nebo výtah s `links`). */
function findDoor(roomId, toId) { return Rooms[roomId].objects.find((o) => o.to === toId || (o.links && o.links.includes(toId))); }

/** Nejkratší posloupnost místností z `from` do `to` (BFS přes dveře a výtahy). */
function route(from, to) {
  const prev = { [from]: null }, queue = [from];
  while (queue.length) {
    const r = queue.shift();
    if (r === to) break;
    for (const o of Rooms[r].objects) for (const n of [o.to, ...(o.links || [])]) if (n && Rooms[n] && !(n in prev)) { prev[n] = r; queue.push(n); }
  }
  if (!(to in prev)) return null;
  const path = [];
  for (let r = to; r !== null; r = prev[r]) path.unshift(r);
  return path;
}

/** Kam se má postava postavit, aby mohla použít objekt. */
function standPoint(o) {
  if (o._stand) return o._stand;
  const r = Rooms[o.room];
  const p = o.stand || (o.wall ? { x: o.x, y: r.floorTop + 46 } : { x: o.x, y: o.y + 28 });
  o._stand = r.grid.nearest(p.x, p.y);
  return o._stand;
}

// ---------------------------------------------------------------------
//  Postava (hráč i NPC)
// ---------------------------------------------------------------------
class Actor {
  constructor(id, def) {
    this.id = id; this.def = def; this.name = def.name; this.look = def.look;
    this.room = def.room; this.x = def.x || 0; this.y = def.y || 0; this.facing = def.facing || 1;
    this.baseSpeed = def.speed || 150;
    this.path = []; this.walk = 0; this.moving = false; this.onArrive = null;
    this.talkT = 0; this.paused = false; this.seed = Math.random() * 10; this.schedIdx = -1;
    this.isNpc = id !== 'player';
  }
  get speed() { return this.baseSpeed * (this.isNpc ? 1 : Settings.walkSpeed * (D.playerSpeed && G.state ? D.playerSpeed(api) : 1)); }
  walkTo(x, y, cb) {
    this.path = Rooms[this.room].grid.findPath(this.x, this.y, x, y);
    this.onArrive = cb || null;
    if (!this.path.length) { this.onArrive = null; if (cb) cb(); }
  }
  stop() { this.path = []; this.onArrive = null; this.moving = false; }
  update(dt) {
    this.talkT = Math.max(0, this.talkT - dt);
    if (this.paused || !this.path.length) { if (!this.kbMoving) this.moving = false; return; }
    let step = this.speed * dt;
    while (step > 0 && this.path.length) {
      const p = this.path[0], dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.5) this.facing = dx > 0 ? 1 : -1;
      if (d <= step) { this.x = p.x; this.y = p.y; step -= d; this.path.shift(); } else { this.x += (dx / d) * step; this.y += (dy / d) * step; step = 0; }
    }
    this.moving = true;
    this.walk += (dt * this.speed) / (14 * this.scale());
    if (!this.path.length) {
      this.moving = false;
      const cb = this.onArrive; this.onArrive = null;
      if (cb) cb();
    }
  }
  scale() { const r = Rooms[this.room]; return ACTOR_SCALE_BACK + (ACTOR_SCALE_FRONT - ACTOR_SCALE_BACK) * U.clamp((this.y - r.floorTop) / (VIEW_H - r.floorTop), 0, 1); }
  hitRect() { const s = this.scale(); return { x: this.x - 24 * s, y: this.y - 128 * s, w: 48 * s, h: 130 * s }; }
}

// ---------------------------------------------------------------------
//  Globální stav
// ---------------------------------------------------------------------
const G = {
  canvas: null, ctx: null, pxScale: 1, mode: 'menu', time: 0,
  state: null, room: null, player: null, npcs: {},
  cam: { x: 0, y: 0 }, mouse: { x: 0, y: 0, in: false }, hover: null, keys: {},
  bubbles: new Map(), marker: null, fade: 0, fadeDir: 0, fadeCb: null, pending: null, near: null,
  roomLabelT: 0, textScale: 1,
  selItem: null, useItem: null, invOffset: 0, // inventář: vybraný předmět, předmět k použití, posun slotů
};

// ---------------------------------------------------------------------
//  API pro obsah hry (objekt `g` v data.js)
// ---------------------------------------------------------------------
const api = {
  f: (k) => G.state.flags[k],
  set: (k, v = true) => { G.state.flags[k] = v; UI.refresh(); },
  add: (k, n = 1) => { G.state.flags[k] = (G.state.flags[k] || 0) + n; UI.refresh(); },
  has: (id) => G.state.inv.includes(id),
  give: (id) => { if (!api.has(id)) { G.state.inv.push(id); Sound.sfx('item'); } UI.refresh(); },
  // vztahy s NPC: 1 nepřátelsky … 3 neutrálně … 5 důvěrně
  rel: (id) => (G.state.rel[id] ?? 3),
  relAdd: (id, n, silent) => {
    const before = api.rel(id), after = U.clamp(before + n, 1, 5);
    G.state.rel[id] = after;
    G.state.met[id] = true;
    if (after !== before && !silent && G.npcs[id]) UI.toast(`Vztah · ${G.npcs[id].name}: ${REL_NAMES[after]} ${after > before ? '▲' : '▼'}`);
    return after;
  },
  met: (id) => !!G.state.met[id],
  /** Otevře dialog (např. z onTick): id dialogu, volitelně NPC a počáteční uzel. */
  dialog: (id, npcId, node) => { if (G.mode === 'play') Dialog.start(id, npcId ? G.npcs[npcId] : null, node); },
  /** Doručí hráči e-mail do Outlooku. */
  mail: (m) => { G.state.mails.unshift({ time: `${api.dayName} ${api.timeStr}`, ...m }); UI.toast('📧 Nový e-mail v Outlooku'); },
  /** Okamžitě přemístí NPC (např. když si ho šéf zavolá do kanceláře během dialogu). */
  npcPlace: (id, room, x, y) => { const a = G.npcs[id]; if (a) { a.stop(); a.room = room; a.x = x; a.y = y; } },
  /** Pošle NPC zpátky tam, kde má podle rozvrhu být. */
  npcResume: (id) => { const a = G.npcs[id]; if (!a) return; const i = schedIndex(a.def, api.hour); a.schedIdx = i; if (i >= 0) npcGo(a, sched(a.def)[i]); },
  /** Pošle NPC dojít na místo ve stejné místnosti (např. nervózní přecházení). */
  npcWalk: (id, x, y) => { const a = G.npcs[id]; if (a && a.room !== 'home') a.walkTo(x, y); },
  /** Stojí NPC (nikam nejde)? */
  npcIdle: (id) => { const a = G.npcs[id]; return !a || !a.path.length; },
  /** NPC v dané místnosti (pro kreslení průhledu přes sklo apod.). */
  npcsIn: (room) => Object.values(G.npcs).filter((a) => a.room === room),
  /** Právě vybraný předmět v inventáři (nebo null). */
  get selItem() { return G.selItem; },
  /** Zruší výběr předmětu v inventáři. */
  deselect: () => Inv.select(null),
  /** Zvukový efekt (viz audio.js). */
  sfx: (name) => Sound.sfx(name),
  take: (id) => { G.state.inv = G.state.inv.filter((x) => x !== id); UI.refresh(); },
  say: (text, who = 'player') => say(who, text),
  toast: (t) => UI.toast(t),
  advance: (m) => { G.state.minutes = Math.min(dayLen(), G.state.minutes + m); tickStats(m); UI.updateClock(); },
  npcRoom: (id) => G.npcs[id] && G.npcs[id].room,
  endDay: () => endDay(),
  // perky
  perk: (id) => G.state.perks.includes(id),
  addPerk: (id) => {
    const p = D.perks[id];
    if (!p || api.perk(id)) return;
    if (p.group) G.state.perks = G.state.perks.filter((x) => !D.perks[x] || D.perks[x].group !== p.group);
    G.state.perks.push(id);
    UI.toast(`Nový perk: ${p.icon} ${p.name}`);
    UI.refresh();
  },
  // staty (energie, stres, …) – rozsah 0–100
  stat: (k) => G.state.stats[k] || 0,
  mod: (k, n) => { G.state.stats[k] = U.clamp((G.state.stats[k] || 0) + n, 0, 100); UI.refreshStats(); },
  setStat: (k, v) => { G.state.stats[k] = U.clamp(v, 0, 100); UI.refreshStats(); },
  /** Přesune hráče do jiné místnosti (např. výtahem). */
  goto: (room) => { if (Dialog.def) Dialog.end(); changeRoom(room); },
  get name() { return G.state ? G.state.name : D.player.name; },
  get company() { return D.company; },
  get hour() { return D.dayStart + (G.state ? G.state.minutes : 0) / 60; },
  get mode() { return G.mode; },
  get mails() { return G.state ? G.state.mails : []; },
  get day() { return G.state ? G.state.day : 1; },
  get dayName() { return DAYS[(api.day - 1) % 7]; },
  /** Den v týdnu: 1 = pondělí … 7 = neděle. */
  get dow() { return ((api.day - 1) % 7) + 1; },
  get timeStr() { const m = Math.floor(G.state.minutes); return `${U.pad2(D.dayStart + Math.floor(m / 60))}:${U.pad2(m % 60)}`; },
  get room() { return G.room && G.room.id; },
};

/** Plynutí času ovlivňuje staty (pravidla jsou v data.js -> onTick). */
function tickStats(minutes) {
  if (!D.onTick || G.ticking || !G.state) return;
  G.ticking = true;
  try { D.onTick(api, minutes); } finally { G.ticking = false; }
  UI.refreshStats();
}

function say(who, text) {
  const a = who === 'player' ? G.player : G.npcs[who];
  if (!a) return;
  G.bubbles.set(a.id, { actor: a, text, t: 2.4 + text.length * 0.045 });
  a.talkT = Math.min(3, 0.8 + text.length * 0.03);
}

// ---------------------------------------------------------------------
//  Nová hra / načtení / uložení
// ---------------------------------------------------------------------
function newState(name) {
  return {
    v: 3, name: name || D.player.name, day: 1, minutes: ((D.firstDayStart ?? D.dayStart) - D.dayStart) * 60, room: D.start.room, player: { x: D.start.x, y: D.start.y, facing: 1 },
    flags: {}, inv: [], seen: {}, npcs: {}, perks: [], stats: { ...(D.startStats || {}) },
    rel: {}, met: {}, mails: [],
  };
}

/** Rozvrh NPC – pole, nebo funkce (g) => pole (může záviset na flazích). */
function sched(def) { return U.val(def.schedule, api) || []; }
function schedIndex(def, hour) {
  let idx = -1;
  sched(def).forEach((e, i) => { if (hour >= e.at) idx = i; });
  return idx;
}

function placeNpcBySchedule(a) {
  const idx = schedIndex(a.def, api.hour);
  a.schedIdx = idx;
  if (idx >= 0) { const e = sched(a.def)[idx]; a.room = e.room; a.x = e.x; a.y = e.y; } else if (a.def.schedule) { a.room = HOME; a.x = 0; a.y = 0; } else { a.room = a.def.room; a.x = a.def.x; a.y = a.def.y; }
  a.stop();
}

function setupWorld(state) {
  G.state = state;
  G.player = new Actor('player', { ...D.player, name: state.name, room: state.room, x: state.player.x, y: state.player.y, facing: state.player.facing });
  G.npcs = {};
  for (const [id, def] of Object.entries(D.npcs)) {
    const a = new Actor(id, def);
    const saved = state.npcs[id];
    if (saved) { a.room = saved.room; a.x = saved.x; a.y = saved.y; a.schedIdx = schedIndex(def, api.hour); } else placeNpcBySchedule(a);
    G.npcs[id] = a;
  }
  G.bubbles.clear(); G.pending = null; G.marker = null;
  enterRoom(state.room);
}

function enterRoom(id) {
  G.room = Rooms[id];
  Sound.setRoom(id);
  G.player.room = id;
  G.cam.x = U.clamp(G.player.x - VIEW_W / 2, 0, G.room.width - VIEW_W);
  G.roomLabelT = 2.5;
  UI.refresh();
}

function snapshot() {
  const s = G.state;
  s.room = G.room.id;
  s.player = { x: Math.round(G.player.x), y: Math.round(G.player.y), facing: G.player.facing };
  s.npcs = {};
  for (const a of Object.values(G.npcs)) {
    // pokud NPC právě jde, uložíme rovnou cíl
    const e = a.path.length && a.schedIdx >= 0 ? sched(a.def)[a.schedIdx] : null;
    s.npcs[a.id] = e ? { room: e.room, x: e.x, y: e.y } : { room: a.room, x: Math.round(a.x), y: Math.round(a.y) };
  }
  return s;
}
function saveGame(silent) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); if (!silent) UI.toast('Hra uložena 💾'); } catch (e) { if (!silent) UI.toast('Uložení se nepovedlo.'); }
}
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 3 ? s : null; } catch (e) { return null; } }

function startNewGame(name) {
  setupWorld(newState(name));
  G.mode = 'play';
  UI.showScreen(null);
  D.onStart && D.onStart(api);
  saveGame(true);
}
function continueGame() {
  const s = loadSave();
  if (!s) return;
  setupWorld(s);
  G.mode = 'play';
  UI.showScreen(null);
  UI.toast(`Hra načtena – ${api.dayName}, ${api.timeStr}`);
}

function endDay() {
  if (Dialog.def) Dialog.end(true);
  G.player.stop();
  G.mode = 'dayend';
  UI.showDayEnd(D.onDayEnd(api));
}
function nextDay() {
  const s = G.state;
  s.day += 1;
  while (D.skipWeekends && (s.day - 1) % 7 >= 5) s.day += 1; // sobota a neděle se nehrají
  s.room = D.start.room;
  s.minutes = ((D.startHour ? U.val(D.startHour, api) : D.dayStart) - D.dayStart) * 60; s.player = { x: D.start.x, y: D.start.y, facing: 1 }; s.npcs = {};
  setupWorld(s);
  G.mode = 'play';
  UI.showScreen(null);
  D.onNewDay && D.onNewDay(api);
  saveGame(true);
}

// ---------------------------------------------------------------------
//  Pohyb NPC podle rozvrhu (i mezi místnostmi)
// ---------------------------------------------------------------------
function updateSchedules() {
  const h = api.hour;
  for (const a of Object.values(G.npcs)) {
    if (!a.def.schedule) continue;
    const idx = schedIndex(a.def, h);
    if (idx !== a.schedIdx && idx >= 0) { a.schedIdx = idx; npcGo(a, sched(a.def)[idx]); }
  }
}

function npcGo(a, e) {
  if (a.room === e.room) { if (e.room !== HOME) a.walkTo(e.x, e.y); return; }
  const place = () => { a.room = e.room; a.x = e.x || 0; a.y = e.y || 0; a.stop(); };
  // do budovy se chodí a z budovy odchází hlavním vchodem na recepci
  const lobby = D.start.room;
  const lobbyDoor = (room) => (room === lobby
    ? Rooms[lobby].objects.find((o) => o.id === D.exitDoor)
    : (() => { const pth = route(room, lobby); return pth && findDoor(room, pth[1]); })());
  if (e.room === HOME) {            // odchod domů
    if (a.room !== G.room.id) return place();
    const door = lobbyDoor(a.room);
    if (!door) return place();
    const sp = standPoint(door);
    a.walkTo(sp.x, sp.y, place);
    return;
  }
  if (a.room === HOME) {            // příchod do práce
    a.room = e.room;
    const door = G.room.id === e.room ? lobbyDoor(e.room) : null;
    if (!door) return place();
    const sp = standPoint(door);
    a.x = sp.x; a.y = sp.y;
    a.walkTo(e.x, e.y);
    return;
  }
  const path = route(a.room, e.room);
  if (!path) return place();
  // dorazí do cílové místnosti: pokud tam je hráč, vejde dveřmi, jinak se rovnou objeví na místě
  const enter = () => {
    a.room = e.room;
    const back = findDoor(e.room, path[path.length - 2]);
    if (G.room.id !== e.room || !back) return place();
    const p = standPoint(back);
    a.x = p.x; a.y = p.y;
    a.walkTo(e.x, e.y);
  };
  if (a.room === G.room.id) {
    // odchází z místnosti, kde je hráč – dojde ke dveřím / výtahu
    const sp = standPoint(findDoor(a.room, path[1]));
    a.walkTo(sp.x, sp.y, enter);
  } else enter();
}

// ---------------------------------------------------------------------
//  Interakce
// ---------------------------------------------------------------------
function npcsInRoom() { return Object.values(G.npcs).filter((a) => a.room === G.room.id); }

/** pad = tolerance v pixelech světa (pro dotyk prstem). */
function hitTest(wx, wy, pad = 0) {
  const grow = (r) => ({ x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 });
  const npcs = npcsInRoom().sort((a, b) => b.y - a.y);
  for (const n of npcs) if (U.inRect(grow(n.hitRect()), wx, wy)) return { kind: 'npc', ref: n };
  const objs = G.room.objects.filter((o) => o.interactive).sort((a, b) => (b.wall ? -1e4 : 0) + b.y - ((a.wall ? -1e4 : 0) + a.y));
  for (const o of objs) {
    const extra = o.sign ? 44 : 0;
    if (U.inRect(grow({ x: o.x - o.w / 2, y: o.y - o.h - extra, w: o.w, h: o.h + extra }), wx, wy)) return { kind: 'obj', ref: o };
  }
  return null;
}

function approachNpc(n) {
  const grid = Rooms[n.room].grid, p = G.player;
  const tf = n.def.talkFrom; // volitelné: odkud se s NPC mluví (posun vůči NPC)
  if (tf) return grid.nearest(n.x + tf.dx, n.y + tf.dy);
  const c = [[-80, 6], [80, 6], [0, 80], [-76, 60], [76, 60], [-108, 0], [108, 0]]
    .map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy }))
    .filter((q) => grid.isWalkable(q.x, q.y));
  if (!c.length) return grid.nearest(n.x, n.y + 62);
  c.sort((a, b) => U.dist(a.x, a.y, p.x, p.y) - U.dist(b.x, b.y, p.x, p.y));
  return c[0];
}

function hotspotLabel(h) {
  if (G.selItem) {
    const it = D.items[G.selItem] || { name: G.selItem };
    return { verb: `Použít: ${it.name} na`, name: h.kind === 'npc' ? h.ref.name : U.val(h.ref.name, api) };
  }
  if (h.kind === 'npc') return { verb: 'Mluvit', name: h.ref.name };
  const o = h.ref;
  return { verb: o.verb || (o.to ? 'Jít' : 'Prozkoumat'), name: U.val(o.name, api) };
}

function interact(h, tries = 0) {
  G.marker = null;
  const p = G.player;
  if (tries === 0) G.useItem = G.selItem; // předmět, který se použije po příchodu
  if (h.kind === 'npc') {
    const n = h.ref, ap = approachNpc(n);
    G.pending = { h, at: { x: n.x, y: n.y }, t: 0, tries };
    p.walkTo(ap.x, ap.y, () => arrive(h, tries));
  } else {
    G.pending = null;
    const sp = standPoint(h.ref);
    p.walkTo(sp.x, sp.y, () => arrive(h, tries));
  }
}

function arrive(h, tries) {
  G.pending = null;
  const p = G.player;
  if (G.mode !== 'play') return;
  if (h.kind === 'npc') {
    const n = h.ref;
    if (n.room !== p.room) return;
    if (U.dist(p.x, p.y, n.x, n.y) > 190) { if (tries < 3) interact(h, tries + 1); return; }
    p.facing = n.x > p.x ? 1 : -1;
    n.facing = -p.facing;
    if (G.useItem) return Inv.useOn(h);
    Dialog.start(n.def.dialog, n);
  } else {
    const o = h.ref;
    if (Math.abs(o.x - p.x) > 12) p.facing = o.x > p.x ? 1 : -1;
    if (G.useItem) return Inv.useOn(h);
    useObject(o);
  }
}

// ---------------------------------------------------------------------
//  Inventář: výběr předmětu, použití na věc/postavu, posouvání, detail
//  Obsah: objekt/NPC má onItem(g, idPředmětu):
//    true   – povedlo se, předmět zmizí z inventáře
//    'keep' – povedlo se, předmět zůstává
//    false / nic – nejde to (hráč to okomentuje)
//  Předmět s detail: '…' se po kliknutí místo výběru zobrazí přes celou obrazovku.
// ---------------------------------------------------------------------
const Inv = {
  FAIL: ['To k ničemu nepovede.', 'Tohle sem nepatří.', 'Ne. Prostě ne.', 'Zkusil jsem to. Nic se nestalo. Jako na poradě.'],
  select(id) {
    G.selItem = id && G.state.inv.includes(id) ? id : null;
    G.useItem = null;
    UI.refresh();
  },
  click(id) {
    const it = D.items[id] || {};
    if (it.detail) { this.select(null); return Detail.open(id); }
    this.select(G.selItem === id ? null : id);
  },
  scroll(d) { G.invOffset += d; UI.refresh(); },
  useOn(h) {
    const item = G.useItem;
    G.useItem = null;
    const handler = h.kind === 'npc' ? h.ref.def.onItem : h.ref.onItem;
    const res = handler ? handler(api, item) : false;
    this.select(null);
    if (res === true) api.take(item);
    else if (!res) api.say(this.FAIL[Math.floor(Math.random() * this.FAIL.length)]);
  },
};

function useObject(o) {
  if (o.to) {
    const lock = U.val(o.locked, api);
    if (lock) return api.say(lock);
    Sound.sfx(o.type === 'fencegate' ? 'gate' : 'door');
    return changeRoom(o.to);
  }
  if (o.panel) return Lift.open(o);
  if (o.pc && (!o.pcIf || o.pcIf(api))) {
    const pc = D.pcs[o.pc], owner = pc && pc.owner && G.npcs[pc.owner];
    // majitel je v místnosti → na jeho počítač se nesahá
    if (owner && owner.room === G.room.id) return say(owner.id, U.val(pc.guard, api) || 'Na můj počítač mi nesahej.');
    return Desk.open(o.pc, o);
  }
  if (o.dialog) return Dialog.start(o.dialog, o);
  if (o.onUse) return o.onUse(api);
  if (o.look) api.say(U.val(o.look, api));
}

function changeRoom(to) {
  const from = G.room.id;
  G.mode = 'transition';
  G.player.stop();
  G.fadeDir = 1;
  G.fadeCb = () => {
    const door = findDoor(to, from);
    const p = door ? standPoint(door) : { x: D.start.x, y: D.start.y };
    G.player.x = p.x; G.player.y = p.y;
    G.bubbles.clear();
    enterRoom(to);
    if (D.onEnterRoom) D.onEnterRoom(api, to, from);
    saveGame(true);
  };
}

function nearestHotspot() {
  const p = G.player;
  let best = null, bd = 115;
  for (const n of npcsInRoom()) { const d = U.dist(p.x, p.y, n.x, n.y); if (d < bd) { bd = d; best = { kind: 'npc', ref: n }; } }
  for (const o of G.room.objects) {
    if (!o.interactive) continue;
    const sp = standPoint(o), d = U.dist(p.x, p.y, sp.x, sp.y);
    if (d < bd) { bd = d; best = { kind: 'obj', ref: o }; }
  }
  return best;
}

// ---------------------------------------------------------------------
//  Ovládací panel výtahu (patra z D.floors)
// ---------------------------------------------------------------------
const Lift = {
  open(o) {
    G.mode = 'lift';
    G.player.stop();
    G.bubbles.clear();
    const here = G.room.id;
    const list = $('lift-floors');
    list.innerHTML = '';
    for (const f of D.floors) {
      const b = document.createElement('button');
      // D.floorAccess(g, room) vrací true, nebo text s důvodem, proč tam karta nepustí
      const lock = f.room !== here && D.floorAccess ? D.floorAccess(api, f.room) : true;
      b.className = 'lift-floor' + (f.room === here ? ' here' : '') + (lock !== true ? ' locked' : '');
      b.innerHTML = `<span class="lift-btn">${lock !== true ? '🔒' : f.label}</span><span class="lift-txt"><b>${f.name}</b><small>${f.room === here ? 'Jste zde' : lock !== true ? 'Nepřístupné' : f.desc}</small></span>`;
      b.onclick = () => {
        Sound.sfx('liftButton');
        if (lock !== true) { Sound.sfx('scanFail'); this.note(lock); return; }
        if (f.room === here) { this.note(U.val(D.liftSameFloor, api) || 'Tady už jsi.'); return; }
        this.close(true);
        Sound.sfx('ding');
        changeRoom(f.room);
      };
      list.appendChild(b);
    }
    this.note(U.val(D.liftMusic, api) || '');
    $('lift').classList.remove('hidden');
    Sound.lift(true);
  },
  note(t) { $('lift-note').textContent = t; },
  allButtons() {
    for (let i = 0; i < 5; i++) setTimeout(() => Sound.sfx('liftButton'), i * 90);
    this.note(U.val(D.liftAllButtons, api) || '…');
  },
  close(keepMode) {
    $('lift').classList.add('hidden');
    Sound.lift(false);
    if (!keepMode) G.mode = 'play';
  },
};

// ---------------------------------------------------------------------
//  Dialogový systém
// ---------------------------------------------------------------------
const Dialog = {
  def: null, id: null, ent: null, nodeId: null,
  start(id, ent, node) {
    const def = D.dialogs[id];
    if (!def) { console.warn('Chybí dialog', id); return; }
    this.def = def; this.id = id; this.ent = ent;
    G.mode = 'dialog';
    G.player.stop();
    G.bubbles.clear();
    if (ent instanceof Actor) ent.paused = true;
    if (def.sound && def.sound.open) Sound.sfx(def.sound.open);
    UI.dialogOpen(ent);
    if (ent instanceof Actor) G.state.met[ent.id] = true;
    this.goto(node || U.val(def.start, api) || 'start');
  },
  speaker(who) {
    if (who === 'player') return { name: G.state.name, actor: G.player };
    if (who === 'narrator') return { name: null, actor: null };
    if (who === 'npc') return { name: this.ent && this.ent.name, actor: this.ent instanceof Actor ? this.ent : null };
    return { name: G.npcs[who] ? G.npcs[who].name : who, actor: G.npcs[who] || null };
  },
  line(who, text, cls) {
    const s = this.speaker(who);
    UI.dialogLine(s.name, text, cls || (who === 'narrator' ? 'narrator' : who === 'player' ? 'player' : 'npc'), s.actor);
  },
  /** Text může být řetězec, funkce nebo pole (víc řádků po sobě). */
  lines(who, t) { if (t) (Array.isArray(t) ? t : [t]).forEach((l) => { const s = U.val(l, api); if (s) this.line(who, s); }); },
  goto(id, silent = false) {
    const node = this.def && this.def.nodes[id];
    if (!node) { this.end(); return; }
    this.nodeId = id;
    if (!silent && node.sfx) Sound.sfx(node.sfx);
    if (!silent) {
      if (node.do) node.do(api);
      if (G.mode !== 'dialog') return;
      this.lines(node.who || this.def.who || 'npc', U.val(node.text, api));
    }
    this.showChoices(node);
  },
  showChoices(node) {
    const list = (U.val(node.choices, api) || [])
      .map((c, i) => ({ c, k: `${this.id}:${this.nodeId}:${i}` }))
      .filter(({ c, k }) => (!c.if || c.if(api)) && !(c.once && G.state.seen[k]));
    const buttons = list.map(({ c, k }) => ({ text: U.val(c.text, api), fn: () => this.choose(c, k) }));
    if (node.next) buttons.push({ text: 'Pokračovat…', fn: () => this.goto(U.val(node.next, api)) });
    else buttons.push({ text: this.exitText(node), fn: () => this.end(), exit: true });
    UI.dialogChoices(buttons);
  },
  /** Text tlačítka pro ukončení: node.exitText / def.exitText, jinak výchozí. */
  exitText(node) { return U.val((node && node.exitText) || this.def.exitText, api) || (this.def.who === 'narrator' ? 'Odejít' : 'Ukončit rozhovor'); },
  choose(c, k) {
    if (c.once) G.state.seen[k] = true;
    const said = U.val(c.say != null ? c.say : c.text, api);
    // telefon: tóny kláves podle „Stisknout X“, vytáčení u „Zavolat …“
    if (this.def.sound && this.def.sound.keys) {
      const m = /^Stisknout (\S+)/.exec(said || '');
      if (m) Sound.key(m[1] === '✱' ? '*' : m[1]); else if (/^Zavolat/.test(said || '')) Sound.sfx('dial');
    }
    if (c.sfx) Sound.sfx(c.sfx);
    if (this.def.who === 'narrator') this.line('player', `▸ ${said}`, 'action');
    else this.line('player', said);
    if (c.do) c.do(api);
    if (G.mode !== 'dialog') return;
    if (c.reply) this.lines(c.replyWho || this.def.who || 'npc', U.val(c.reply, api));
    if (c.end) { UI.dialogChoices([{ text: this.exitText(this.def.nodes[this.nodeId]), fn: () => this.end(), exit: true }]); return; }
    if (c.next) this.goto(c.next); else this.goto(this.nodeId, true);
  },
  end(noMode) {
    if (this.def && this.def.sound && this.def.sound.close) Sound.sfx(this.def.sound.close);
    if (this.ent instanceof Actor) this.ent.paused = false;
    this.def = null; this.ent = null;
    UI.dialogClose();
    if (!noMode) { G.mode = 'play'; saveGame(true); }
  },
};

// ---------------------------------------------------------------------
//  UI (HTML vrstvy)
// ---------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const UI = {
  prevScreen: null, current: 'scr-menu', portraitEnt: null,
  lineQueue: [], typing: null, gap: 0, pendingButtons: null, consoleOpen: false, consoleT: 0,
  init() {
    $('game-title').textContent = D.title;
    $('game-subtitle').textContent = D.subtitle;
    document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => this.action(b.dataset.act)));
    $('btn-menu').addEventListener('click', () => pause());
    $('btn-rel').addEventListener('click', () => { if (G.mode === 'play') Rel.open(); });
    // dotyk: žluté tlačítko akce = klávesa E
    $('hint').addEventListener('click', () => { if (G.mode === 'play' && G.near) interact(G.near); });
    // úkoly: na malé obrazovce sbalené, klepnutím se rozbalí
    $('objectives').addEventListener('click', () => $('objectives').classList.toggle('open'));
    const sd = $('set-day'), ss = $('set-speed'), sn = $('set-names'), sg = $('set-debug'), st = $('set-typing');
    const so = $('set-sound'), sv = $('set-volume');
    so.checked = Settings.sound; sv.value = String(Math.round(Settings.volume * 100));
    so.onchange = () => { Settings.sound = so.checked; Sound.setEnabled(so.checked); Settings.save(); };
    sv.oninput = () => { Settings.volume = +sv.value / 100; Sound.setVolume(Settings.volume); Settings.save(); };
    sd.value = String(Settings.dayMinutes); ss.value = String(Settings.walkSpeed); sn.checked = Settings.showNames; sg.checked = Settings.debug; st.checked = Settings.typing;
    st.onchange = () => { Settings.typing = st.checked; Settings.save(); };
    // zadání jména
    const ni = $('name-input'), nb = $('btn-start');
    ni.addEventListener('input', () => { nb.disabled = ni.value.trim().length < 2; });
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !nb.disabled) this.action('start'); });
    $('dlg-log').addEventListener('click', () => this.skip());
    // vývojářská konzole
    $('devconsole').addEventListener('click', (e) => { const b = e.target.closest('[data-dev]'); if (b) devAction(b.dataset.dev); });
    sd.onchange = () => { Settings.dayMinutes = +sd.value; Settings.save(); };
    ss.onchange = () => { Settings.walkSpeed = +ss.value; Settings.save(); };
    sn.onchange = () => { Settings.showNames = sn.checked; Settings.save(); };
    sg.onchange = () => { Settings.debug = sg.checked; Settings.save(); };
    this.refreshMenu();
  },
  refreshMenu() { $('btn-continue').disabled = !loadSave(); },
  action(a) {
    switch (a) {
      case 'new':
        if (loadSave() && !confirm('Nová hra přepíše uloženou pozici. Pokračovat?')) return;
        this.prevScreen = 'scr-menu';
        this.showScreen('scr-name');
        $('name-input').value = D.player.name; $('btn-start').disabled = false;
        setTimeout(() => { $('name-input').focus(); $('name-input').select(); }, 50);
        break;
      case 'start': {
        const name = $('name-input').value.trim().replace(/\s+/g, ' ').slice(0, 24);
        if (name.length >= 2) startNewGame(name);
        break;
      }
      case 'continue': continueGame(); break;
      case 'settings': case 'help': this.prevScreen = this.current; this.showScreen(a === 'settings' ? 'scr-settings' : 'scr-help'); break;
      case 'back': this.showScreen(this.prevScreen || 'scr-menu'); break;
      case 'resume': resume(); break;
      case 'save': saveGame(); break;
      case 'mainmenu':
        if (G.mode !== 'dayend') saveGame(true);
        G.mode = 'menu'; this.refreshMenu(); this.showScreen('scr-menu'); break;
      case 'nextday': nextDay(); break;
      case 'fullscreen': Mobile.toggleFullscreen(); break;
    }
  },
  showScreen(id) {
    ['scr-menu', 'scr-name', 'scr-pause', 'scr-settings', 'scr-help', 'scr-dayend'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    this.current = id;
    $('hud').classList.toggle('hidden', G.mode === 'menu');
  },
  refresh() {
    if (!G.state) return;
    const inv = $('inventory');
    inv.innerHTML = '';
    if (G.selItem && !G.state.inv.includes(G.selItem)) G.selItem = null;
    $('ui').classList.toggle('using-item', !!G.selItem); // nápověda „Použít: …“ se zvedne nad inventář
    // viditelných slotů je omezeně, zbytek se posouvá šipkami
    const slots = $('ui').classList.contains('narrow') ? 4 : $('ui').classList.contains('compact') ? 5 : 8;
    const all = G.state.inv, n = all.length;
    G.invOffset = U.clamp(G.invOffset, 0, Math.max(0, n - slots));
    const arrow = (dir, on) => {
      const b = document.createElement('button');
      b.className = 'inv-arrow'; b.textContent = dir < 0 ? '◀' : '▶'; b.disabled = !on;
      b.addEventListener('click', () => Inv.scroll(dir));
      inv.appendChild(b);
    };
    if (n > slots) arrow(-1, G.invOffset > 0);
    for (const id of all.slice(G.invOffset, G.invOffset + slots)) {
      const it = D.items[id] || { name: id, icon: '❔', desc: '' };
      const d = document.createElement('div');
      d.className = 'inv-item' + (G.selItem === id ? ' sel' : '') + (it.detail ? ' has-detail' : '');
      const hintTxt = it.detail ? '<i>Klikni pro zobrazení</i>' : G.selItem === id ? '<i>Vybráno – klikni na věc nebo postavu</i>' : '';
      d.innerHTML = `${it.icon}<div class="tip"><b>${it.name}</b>${it.desc || ''}${hintTxt ? '<br>' + hintTxt : ''}</div>`;
      d.addEventListener('click', () => Inv.click(id));
      inv.appendChild(d);
    }
    if (n > slots) arrow(1, G.invOffset + slots < n);
    const ob = $('objectives');
    ob.innerHTML = '';
    const objs = D.objectives(api);
    ob.dataset.more = String(Math.max(0, objs.length - 1));
    for (const t of objs) {
      const d = document.createElement('div');
      if (t.startsWith('Bonus') || t.startsWith('Tip')) d.className = 'bonus';
      d.textContent = t;
      ob.appendChild(d);
    }
    $('room-name').textContent = G.room ? G.room.name : '';
    $('clock-karma').textContent = `Karma: ${G.state.flags.karma || 0}`;
    const pk = $('clock-perks');
    pk.innerHTML = '';
    for (const id of G.state.perks) {
      const p = D.perks[id]; if (!p) continue;
      const s = document.createElement('span');
      s.className = 'perk'; s.textContent = p.icon; s.title = `${p.name} – ${p.desc}`;
      pk.appendChild(s);
    }
    this.refreshStats();
    this.updateClock();
  },
  refreshStats() {
    if (!G.state) return;
    const box = $('clock-stats');
    if (!box.childElementCount) {
      for (const s of D.stats || []) {
        box.insertAdjacentHTML('beforeend', `<div class="stat" title="${s.name}"><span>${s.icon}</span><div class="bar"><i id="stat-${s.id}" style="background:${s.color}"></i></div></div>`);
      }
    }
    for (const s of D.stats || []) { const el = $('stat-' + s.id); if (el) el.style.width = api.stat(s.id) + '%'; }
  },
  updateClock() {
    if (!G.state) return;
    $('clock-day').textContent = `${api.dayName} · den ${api.day}`;
    $('clock-time').textContent = api.timeStr;
  },
  toast(text) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 3800);
  },
  hint(h) {
    const el = $('hint');
    if (!h) { if (el.innerHTML) el.innerHTML = ''; return; }
    const l = hotspotLabel(h), html = Mobile.touch ? `<span class="act">👆</span>${l.verb}: ${l.name}` : `<kbd>E</kbd>${l.verb}: ${l.name}`;
    if (el.innerHTML !== html) el.innerHTML = html;
  },
  dialogOpen(ent) {
    $('dlg-log').innerHTML = '';
    $('dlg-choices').innerHTML = '';
    $('dialog').classList.remove('hidden');
    $('ui').classList.add('in-dialog');
    $('hint').innerHTML = '';
    this.portraitEnt = ent;
    this.lineQueue = []; this.typing = null; this.gap = 0; this.pendingButtons = null; this.choiceFns = [];
    const nm = $('dlg-name');
    nm.textContent = ent ? U.val(ent.name, api) : '';
    const role = ent && ent.def && ent.def.role;
    if (role) { const s = document.createElement('small'); s.textContent = role; nm.appendChild(s); }
  },
  /** Řádky se řadí do fronty a NPC/vypravěč se postupně "vypisují". */
  dialogLine(name, text, cls, actor) { this.lineQueue.push({ name, text, cls, actor }); },
  startLine(l, instant) {
    const p = document.createElement('p');
    p.className = l.cls;
    if (l.name && l.cls !== 'action') { const w = document.createElement('span'); w.className = 'who'; w.textContent = l.name + ':'; p.appendChild(w); }
    const tn = document.createTextNode('');
    p.appendChild(tn);
    $('dlg-log').appendChild(p);
    if (l.actor) l.actor.talkT = Math.min(3.5, 0.8 + l.text.length * 0.03);
    if (instant || !Settings.typing || l.cls === 'player' || l.cls === 'action') {
      tn.nodeValue = l.text;
      this.gap = instant ? 0 : l.cls === 'player' ? 0.35 : 0.1;
    } else this.typing = { tn, text: l.text, n: 0 };
    this.scrollLog();
  },
  scrollLog() { const log = $('dlg-log'); log.scrollTop = log.scrollHeight; },
  busy() { return !!(this.typing || this.lineQueue.length || this.pendingButtons); },
  /** Přeskočí vypisování (klik do textu, mezerník, Enter). */
  skip() {
    if (this.typing) { this.typing.tn.nodeValue = this.typing.text; this.typing = null; }
    while (this.lineQueue.length) this.startLine(this.lineQueue.shift(), true);
    this.gap = 0;
    if (this.pendingButtons) { this.renderChoices(this.pendingButtons); this.pendingButtons = null; }
    this.scrollLog();
  },
  tick(dt) {
    if (this.consoleOpen && (this.consoleT -= dt) <= 0) { this.consoleT = 0.4; renderConsole(); }
    if (G.mode !== 'dialog') return;
    if (this.typing) {
      const ty = this.typing;
      ty.n = Math.min(ty.text.length, ty.n + dt * 65);
      ty.tn.nodeValue = ty.text.slice(0, Math.floor(ty.n));
      this.scrollLog();
      if (ty.n >= ty.text.length) { this.typing = null; this.gap = 0.3; }
      return;
    }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (this.lineQueue.length) { this.startLine(this.lineQueue.shift()); return; }
    if (this.pendingButtons) { this.renderChoices(this.pendingButtons); this.pendingButtons = null; }
  },
  dialogChoices(buttons) {
    this.pendingButtons = buttons;
    this.choiceFns = [];
    $('dlg-choices').innerHTML = '<div class="wait">…</div>';
  },
  renderChoices(buttons) {
    const box = $('dlg-choices');
    box.innerHTML = '';
    this.choiceFns = [];
    buttons.forEach((b, i) => {
      const el = document.createElement('button');
      el.className = 'choice' + (b.exit ? ' exit' : '');
      el.innerHTML = `<span class="n">${i + 1}.</span> `;
      el.appendChild(document.createTextNode(b.text));
      el.onclick = () => b.fn();
      box.appendChild(el);
      this.choiceFns.push(b.fn);
    });
  },
  dialogClose() { $('dialog').classList.add('hidden'); $('ui').classList.remove('in-dialog'); this.portraitEnt = null; this.lineQueue = []; this.typing = null; this.pendingButtons = null; },
  toggleConsole() { this.consoleOpen = !this.consoleOpen; $('devconsole').classList.toggle('hidden', !this.consoleOpen); if (this.consoleOpen) renderConsole(); },
  showDayEnd(s) {
    $('dayend-title').textContent = s.title;
    $('dayend-text').textContent = s.text;
    $('dayend-stats').innerHTML = (s.stats || []).map((x) => `<li>${x}</li>`).join('');
    // final: konec hry (např. vyhazov) – další den už nebude
    document.querySelector('#scr-dayend [data-act="nextday"]').classList.toggle('hidden', !!s.final);
    if (s.final) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
    this.showScreen('scr-dayend');
  },
};

function pause() { if (G.mode === 'play') { G.mode = 'paused'; G.player.stop(); UI.showScreen('scr-pause'); } }
function resume() { G.mode = 'play'; UI.showScreen(null); }

// ---------------------------------------------------------------------
//  Vstup
// ---------------------------------------------------------------------
function toWorld(e) {
  const r = G.canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * VIEW_W, y = ((e.clientY - r.top) / r.height) * VIEW_H;
  return { x, y, wx: x + G.cam.x, wy: y + G.cam.y };
}

function initInput() {
  const cv = G.canvas;
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const p = toWorld(e); Object.assign(G.mouse, p, { in: true }); });
  cv.addEventListener('pointerleave', () => { G.mouse.in = false; });
  cv.addEventListener('pointerdown', (e) => {
    if (G.mode !== 'play' || e.button !== 0) return;
    const p = toWorld(e);
    const touch = e.pointerType === 'touch';
    if (!touch) Object.assign(G.mouse, p, { in: true });
    else G.mouse.in = false;
    const h = hitTest(p.wx, p.wy, touch ? 14 * G.textScale : 0);
    if (h) { interact(h); return; }
    if (G.selItem) Inv.select(null); // klik na podlahu zruší vybraný předmět
    G.pending = null;
    const grid = G.room.grid, t = grid.nearest(p.wx, p.wy);
    G.player.walkTo(t.x, t.y);
    G.marker = { x: t.x, y: t.y, t: 0.6 };
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F2' || e.key === '`') { e.preventDefault(); if (G.mode !== 'menu') UI.toggleConsole(); return; }
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    G.keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (G.mode === 'lift') { if (k === 'escape') Lift.close(); return; }
    if (G.mode === 'rel') { if (k === 'escape') Rel.close(); return; }
    if (G.mode === 'desktop') { if (k === 'escape') Desk.close(); return; }
    if (G.mode === 'dialog') {
      if (UI.busy() && (k === ' ' || k === 'enter' || /^[1-9]$/.test(k))) { UI.skip(); return; }
      const n = parseInt(k, 10);
      if (n >= 1 && UI.choiceFns && UI.choiceFns[n - 1]) UI.choiceFns[n - 1]();
      if (k === 'escape') Dialog.end();
      return;
    }
    if (G.mode === 'detail') { if (k === 'escape') Detail.close(); return; }
    if (k === 'escape') {
      if (G.mode === 'play' && G.selItem) { Inv.select(null); return; }
      if (G.mode === 'play') pause();
      else if (G.mode === 'paused') resume();
      else if (UI.current === 'scr-settings' || UI.current === 'scr-help') UI.action('back');
      return;
    }
    if (G.mode === 'play' && (k === 'e' || k === ' ' || k === 'enter')) {
      const h = nearestHotspot();
      if (h) interact(h);
    }
  });
  window.addEventListener('keyup', (e) => { G.keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { G.keys = {}; });
}

function keyboardMove(dt) {
  const K = G.keys, p = G.player;
  const dx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
  const dy = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
  p.kbMoving = false;
  if (!dx && !dy) return;
  p.stop(); G.pending = null; G.marker = null;
  const len = Math.hypot(dx, dy), sp = p.speed * dt;
  const nx = p.x + (dx / len) * sp, ny = p.y + (dy / len) * sp * 0.8;
  const grid = G.room.grid;
  if (grid.isWalkable(nx, p.y)) p.x = nx;
  if (grid.isWalkable(p.x, ny)) p.y = ny;
  if (dx) p.facing = dx > 0 ? 1 : -1;
  p.moving = true; p.kbMoving = true;
  p.walk += (dt * p.speed) / 14;
}

// ---------------------------------------------------------------------
//  Update
// ---------------------------------------------------------------------
function update(dt) {
  G.time += dt;
  if (!G.state) return;

  if (G.mode === 'play') {
    const dm = dt * (SPEED_LEN / (Settings.dayMinutes * 60));
    G.state.minutes += dm;
    tickStats(dm);
    if (G.state.minutes >= dayLen()) { G.state.minutes = dayLen(); endDay(); }
    UI.updateClock();
    updateSchedules();
    keyboardMove(dt);
  }

  if (G.mode === 'play' || G.mode === 'menu' || G.mode === 'transition') {
    G.player.update(dt);
    for (const a of Object.values(G.npcs)) a.update(dt);
  } else if (G.mode === 'dialog') {
    for (const a of [G.player, ...Object.values(G.npcs)]) a.talkT = Math.max(0, a.talkT - dt);
  }

  // NPC, ke kterému jdeme, se pohnul -> přepočítat cestu
  if (G.pending && G.mode === 'play') {
    const pd = G.pending; pd.t += dt;
    if (pd.t > 0.35) {
      pd.t = 0;
      const n = pd.h.ref;
      if (n.room !== G.player.room) { G.player.stop(); G.pending = null; }
      else if (U.dist(n.x, n.y, pd.at.x, pd.at.y) > 30) interact(pd.h, pd.tries);
    }
  }

  // kamera
  if (G.mode === 'menu') {
    G.cam.x = ((Math.sin(G.time * 0.06) + 1) / 2) * (G.room.width - VIEW_W);
  } else {
    const tx = U.clamp(G.player.x - VIEW_W / 2, 0, G.room.width - VIEW_W);
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
  }
  // při dialogu posuneme scénu nahoru, aby mluvčí nebyli schovaní pod panelem
  let ty = 0;
  if (G.mode === 'dialog') {
    const e = UI.portraitEnt;
    const lowest = Math.max(G.player.y, e && e instanceof Actor ? e.y : (e ? e.y : 0));
    // horní hrana dialogu převedená do souřadnic světa (na mobilu je panel vyšší)
    const cr = G.canvas.getBoundingClientRect(), dr = $('dialog').getBoundingClientRect();
    const dlgTop = dr.height ? ((dr.top - cr.top) / cr.height) * VIEW_H : 470;
    ty = U.clamp(lowest - (dlgTop - 15), 0, 460);
  }
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 6);

  // přechod mezi místnostmi
  if (G.fadeDir) {
    G.fade += G.fadeDir * dt * 4;
    if (G.fade >= 1) { G.fade = 1; G.fadeDir = -1; if (G.fadeCb) { G.fadeCb(); G.fadeCb = null; } }
    else if (G.fade <= 0) { G.fade = 0; G.fadeDir = 0; if (G.mode === 'transition') G.mode = 'play'; }
  }

  for (const [id, b] of G.bubbles) { b.t -= dt; if (b.t <= 0) G.bubbles.delete(id); }
  if (G.marker) { G.marker.t -= dt; if (G.marker.t <= 0) G.marker = null; }
  UI.tick(dt);
  G.roomLabelT = Math.max(0, G.roomLabelT - dt);
  $('room-name').style.opacity = G.roomLabelT > 0 ? Math.min(1, G.roomLabelT) : 0;

  // hover + nápověda
  G.hover = G.mode === 'play' && G.mouse.in ? hitTest(G.mouse.wx = G.mouse.x + G.cam.x, G.mouse.wy = G.mouse.y + G.cam.y) : null;
  G.canvas.style.cursor = G.hover ? 'pointer' : 'default';
  G.near = G.mode === 'play' ? nearestHotspot() : null;
  UI.hint(G.near);
}

// ---------------------------------------------------------------------
//  Render
// ---------------------------------------------------------------------
function floorX(x0, y, vp, top) { return vp.x + (x0 - vp.x) * ((y - vp.y) / (top - vp.y)); }

function drawRoom(c, room) {
  const W = room.width, top = room.floorTop, wall = room.wall, fl = room.floor;
  // zeď
  Draw.box(c, 0, 0, W, top, wall.color);
  if (wall.bricks) {
    // cihlová fasáda (venkovní lokace)
    c.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0, row = 0; y < top; y += 20, row++) {
      c.fillRect(0, y, W, 2);
      for (let x = (row % 2) * 24; x < W; x += 48) c.fillRect(x, y, 2, 20);
    }
    for (let i = 0; i < W; i += 97) Draw.box(c, i, ((i * 7) % 5) * 20 + 40, 46, 18, 'rgba(255,255,255,0.05)');
  } else if (wall.tiles) {
    c.strokeStyle = 'rgba(0,0,0,0.06)'; c.lineWidth = 1;
    for (let y = 110; y < top; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let x = 0; x < W; x += 26) { c.beginPath(); c.moveTo(x, 110); c.lineTo(x, top); c.stroke(); }
  } else {
    for (let x = 0; x < W; x += 160) Draw.box(c, x, 30, 2, top - 40, 'rgba(0,0,0,0.035)');
  }
  if (wall.wainscot) {
    Draw.box(c, 0, top - 95, W, 95, wall.wainscot);
    for (let x = 20; x < W; x += 120) Draw.box(c, x, top - 85, 100, 70, Draw.shade(wall.wainscot, 0.08), 3);
    Draw.box(c, 0, top - 100, W, 6, Draw.shade(wall.wainscot, -0.2));
  }
  // strop + světla (venku obloha)
  if (room.outdoor) {
    const [s1, s2] = Draw.sky(api.hour);
    const sg = c.createLinearGradient(0, 0, 0, 60);
    sg.addColorStop(0, s1); sg.addColorStop(1, s2);
    c.fillStyle = sg; c.fillRect(0, 0, W, 50);
    Draw.box(c, 0, 50, W, 8, '#6d6d6d');
  } else Draw.box(c, 0, 0, W, 26, Draw.shade(wall.color, -0.12));
  for (let x = 160; !room.outdoor && x < W; x += 320) {
    Draw.box(c, x - 60, 22, 120, 8, '#fafafa', 3);
    const gr = c.createRadialGradient(x, 30, 5, x, 30, 160);
    gr.addColorStop(0, 'rgba(255,255,240,0.22)'); gr.addColorStop(1, 'rgba(255,255,240,0)');
    c.fillStyle = gr; c.fillRect(x - 160, 26, 320, 160);
  }
  // podlaha s jednoduchou perspektivou
  Draw.box(c, 0, top, W, VIEW_H - top, fl.color);
  const vp = { x: W / 2, y: -700 };
  const rows = [top];
  while (rows[rows.length - 1] < VIEW_H) { const y = rows[rows.length - 1]; rows.push(y + 26 + (y - top) * 0.14); }
  const tw = fl.type === 'wood' ? 150 : fl.type === 'tiles' ? 64 : 80;
  for (let j = 0; j < rows.length - 1; j++) {
    const y1 = rows[j], y2 = rows[j + 1];
    const off = fl.type === 'wood' ? (j % 2) * tw / 2 : 0;
    let i = 0;
    for (let x0 = -W * 0.4 - off; x0 < W * 1.4; x0 += tw, i++) {
      const alt = fl.type === 'wood' ? ((i * 7 + j * 3) % 5) === 0 : (i + j) % 2 === 0;
      if (!alt && fl.type !== 'tiles') continue;
      const a = floorX(x0, y1, vp, top), b = floorX(x0 + tw, y1, vp, top), cc = floorX(x0 + tw, y2, vp, top), d = floorX(x0, y2, vp, top);
      if (b < 0 && cc < 0) continue;
      if (a > W && d > W) continue;
      c.beginPath(); c.moveTo(a, y1); c.lineTo(b, y1); c.lineTo(cc, y2); c.lineTo(d, y2); c.closePath();
      if (fl.type === 'tiles') { c.fillStyle = alt ? fl.color2 : fl.color; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.2; c.stroke(); }
      else if (fl.type === 'wood') { c.fillStyle = fl.color2; c.fill(); }
      else { c.fillStyle = fl.color2; c.fill(); }
    }
    if (fl.type === 'wood') { c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y2); c.lineTo(W, y2); c.stroke(); }
  }
  // stín u zdi + lišta
  const g = c.createLinearGradient(0, top, 0, top + 60);
  g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, top, W, 60);
  Draw.box(c, 0, top - 12, W, 12, wall.trim);
  Draw.box(c, 0, top - 2, W, 2, 'rgba(0,0,0,0.2)');
}

function drawObj(c, o, t, glow) {
  if (glow) { c.save(); c.shadowColor = 'rgba(255,214,90,0.95)'; c.shadowBlur = 16; }
  o.P.draw(c, o, t, api);
  if (glow) c.restore();
}

function drawActor(c, a, t, glow) {
  if (glow) { c.save(); c.shadowColor = 'rgba(255,214,90,0.95)'; c.shadowBlur = 14; }
  Draw.person(c, a.look, a.x, a.y, {
    scale: a.scale(), facing: a.facing, walk: a.walk, moving: a.moving, talking: a.talkT > 0, time: t, seed: a.seed,
    holding: a.id === 'player' && api.has('coffee'),
  });
  if (glow) c.restore();
}

function wrapText(c, text, maxW) {
  const words = text.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawBubble(c, a, text, alpha) {
  const s = a.scale(), k = G.textScale; // k > 1 na malém displeji, aby text zůstal čitelný
  c.save();
  c.globalAlpha = alpha;
  c.font = `600 ${Math.round(15 * k)}px "Segoe UI", system-ui, sans-serif`;
  const lh = 20 * k, pad = 12 * k;
  const lines = wrapText(c, text, Math.min(270 * k, VIEW_W * 0.62));
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2, h = lines.length * lh + pad * 1.3;
  const ax = a.x, ay = a.y - 140 * s;
  let bx = U.clamp(ax - w / 2, G.cam.x + 8, G.cam.x + VIEW_W - w - 8), by = Math.max(G.cam.y + 8, ay - h - 12);
  c.fillStyle = 'rgba(255,255,255,0.97)'; c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5;
  Draw.rr(c, bx, by, w, h, 10 * k); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(ax - 8 * k, by + h - 1); c.lineTo(ax + 8 * k, by + h - 1); c.lineTo(ax, by + h + 11 * k); c.closePath(); c.fill();
  c.fillStyle = '#1d1d1d'; c.textAlign = 'left'; c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, bx + pad, by + pad * 0.75 + i * lh));
  c.restore();
}

function drawNameTag(c, a) {
  const s = a.scale(), k = G.textScale, fs = Math.round(12 * k), y = a.y - 136 * s - 4 * (k - 1);
  c.font = `600 ${fs}px "Segoe UI", system-ui, sans-serif`;
  const w = c.measureText(a.name).width + 14 * k;
  Draw.box(c, a.x - w / 2, y - 10 * k, w, 20 * k, 'rgba(15,18,24,0.7)', 10 * k);
  Draw.text(c, a.name, a.x, y, fs, '#fff');
}

function render() {
  const c = G.ctx, room = G.room, t = G.time;
  c.setTransform(G.pxScale, 0, 0, G.pxScale, 0, 0);
  c.clearRect(0, 0, VIEW_W, VIEW_H);
  if (!room) return;
  c.save();
  c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  if (G.cam.y > 0.5) { c.fillStyle = '#0e1116'; c.fillRect(G.cam.x, VIEW_H, VIEW_W, G.cam.y + 2); }
  drawRoom(c, room);
  const hv = G.hover;
  for (const o of room.objects) if (o.wall) drawObj(c, o, t, hv && hv.ref === o);

  const list = [];
  for (const o of room.objects) if (!o.wall) list.push({ y: o.y, o });
  const actors = [G.player, ...npcsInRoom()];
  for (const a of actors) list.push({ y: a.y, a });
  list.sort((p, q) => p.y - q.y);
  for (const it of list) {
    if (it.o) drawObj(c, it.o, t, hv && hv.ref === it.o);
    else drawActor(c, it.a, t, hv && hv.ref === it.a);
  }

  if (G.marker) {
    const m = G.marker, k = 1 - m.t / 0.6;
    c.strokeStyle = `rgba(242,193,78,${1 - k})`; c.lineWidth = 3;
    c.beginPath(); c.ellipse(m.x, m.y, 8 + k * 16, (8 + k * 16) * 0.4, 0, 0, Math.PI * 2); c.stroke();
  }

  if (Settings.debug) {
    const gr = room.grid;
    c.fillStyle = 'rgba(255,0,0,0.22)';
    for (let r = 0; r < gr.rows; r++) for (let col = 0; col < gr.cols; col++) if (!gr.walk[r * gr.cols + col]) c.fillRect(col * gr.cell, r * gr.cell, gr.cell - 1, gr.cell - 1);
    c.strokeStyle = '#0f0'; c.lineWidth = 2; c.beginPath(); c.moveTo(G.player.x, G.player.y);
    for (const p of G.player.path) c.lineTo(p.x, p.y);
    c.stroke();
  }

  if (G.mode !== 'menu') {
    for (const a of npcsInRoom()) {
      const near = U.dist(a.x, a.y, G.player.x, G.player.y) < 230;
      if (Settings.showNames && near && G.mode === 'play' && !(hv && hv.ref === a) && !G.bubbles.has(a.id)) drawNameTag(c, a);
    }
    for (const b of G.bubbles.values()) if (b.actor.room === room.id) drawBubble(c, b.actor, b.text, Math.min(1, b.t * 3));
  }
  c.restore();

  // šero (sklep)
  if (room.dim) { c.fillStyle = `rgba(8,10,25,${room.dim})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  // blikající zářivky (např. personální oddělení)
  if (room.flicker) {
    const k = Math.floor(t * 14) % 113;
    if (k < 2 || k === 5) { c.fillStyle = 'rgba(10,10,20,0.18)'; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  }
  // světlo podle denní doby
  const h = api.hour;
  if (h > 15 && h <= 18) { c.fillStyle = `rgba(255,120,40,${Math.min(0.14, (h - 15) * 0.07)})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (h > 18) {   // po šesté se stmívá, kanceláře pustnou
    c.fillStyle = `rgba(255,120,40,${Math.max(0, 0.14 - (h - 18) * 0.14)})`; c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.fillStyle = `rgba(8,12,40,${Math.min(room.outdoor ? 0.55 : 0.3, (h - 18) * 0.28)})`; c.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (h < 8) { c.fillStyle = `rgba(255,170,90,${(8 - h) * 0.08})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  const vg = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  c.fillStyle = vg; c.fillRect(0, 0, VIEW_W, VIEW_H);

  // tooltip u kurzoru
  if (hv && G.mode === 'play' && !Mobile.touch) {
    const l = hotspotLabel(hv), mx = G.mouse.x, my = G.mouse.y;
    c.font = '700 15px "Segoe UI", system-ui, sans-serif';
    const w = Math.max(c.measureText(l.name).width, 60) + 22;
    const x = U.clamp(mx + 16, 4, VIEW_W - w - 4), y = U.clamp(my + 14, 4, VIEW_H - 50);
    Draw.box(c, x, y, w, 42, 'rgba(15,18,24,0.88)', 8);
    Draw.text(c, l.verb, x + 11, y + 12, 11, '#f2c14e', 'left', 700);
    Draw.text(c, l.name, x + 11, y + 28, 15, '#fff', 'left', 700);
  }

  if (G.fade > 0) { c.fillStyle = `rgba(0,0,0,${G.fade})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }

  // portrét v dialogu
  if (G.mode === 'dialog' && UI.portraitEnt) drawPortrait(UI.portraitEnt, t);
}

function drawPortrait(ent, t) {
  const cv = $('portrait'), c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  if (ent instanceof Actor) {
    c.setTransform(2, 0, 0, 2, 0, 0);
    Draw.person(c, ent.look, 75, 232, { scale: 1.6, facing: 1, talking: ent.talkT > 0, time: t, seed: ent.seed });
  } else {
    const sc = Math.min(130 / ent.w, 150 / ent.h, 1.6);
    c.setTransform(2 * sc, 0, 0, 2 * sc, 2 * (75 - ent.x * sc), 2 * (168 - ent.y * sc));
    ent.P.draw(c, ent, t, api);
  }
}

// ---------------------------------------------------------------------
//  Vývojářská konzole (F2) – stav hráče, perky, staty, flagy, zkratky
// ---------------------------------------------------------------------
function esc(s) { return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

function renderConsole() {
  if (!G.state) return;
  const s = G.state, box = $('devconsole-body');
  const perks = s.perks.length ? s.perks.map((p) => `<li>${esc((D.perks[p] || {}).icon || '')} ${esc((D.perks[p] || { name: p }).name)}</li>`).join('') : '<li class="muted">Zatím žádné perky</li>';
  const stats = (D.stats || []).map((st) => `<li>${st.icon} ${esc(st.name)}: <b>${Math.round(api.stat(st.id))}</b></li>`).join('');
  const flags = Object.entries(s.flags).map(([k, v]) => `<li>${esc(k)} = ${esc(JSON.stringify(v))}</li>`).join('') || '<li class="muted">–</li>';
  const inv = s.inv.length ? s.inv.map((i) => `<li>${esc((D.items[i] || {}).icon || '')} ${esc(i)}</li>`).join('') : '<li class="muted">–</li>';
  const sel = document.activeElement && document.activeElement.closest && document.activeElement.closest('#devconsole');
  if (sel) return; // nepřekreslovat, když uživatel zrovna vybírá v selectu
  box.innerHTML = `
    <h4>Hráč</h4><ul><li>Jméno: <b>${esc(s.name)}</b></li><li>Den ${s.day}, ${api.timeStr} · ${esc(G.room.name)}</li></ul>
    <h4>Perky</h4><ul>${perks}</ul>
    <h4>Staty</h4><ul>${stats}</ul>
    <h4>Inventář</h4><ul>${inv}</ul>
    <h4>Flagy</h4><ul class="flags">${flags}</ul>
    <h4>Hesla k počítačům</h4><ul class="flags">${Object.entries(D.pcs || {}).filter(([, pc]) => pc.password).map(([id, pc]) => `<li>${esc(id)}: <b>${esc(pc.password)}</b></li>`).join('')}</ul>
    <h4>Zkratky</h4>
    <div class="dev-btns">
      <button data-dev="time30">+30 min</button><button data-dev="time60">+1 h</button>
      <button data-dev="energy">⚡ 100</button><button data-dev="stress">😌 Stres 0</button>
    </div>
    <div class="dev-row"><select id="dev-room">${Object.values(Rooms).map((r) => `<option value="${r.id}"${r.id === G.room.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select><button data-dev="tp">Teleport</button></div>
    <div class="dev-row"><select id="dev-perk">${Object.entries(D.perks).map(([id, p]) => `<option value="${id}">${esc(p.icon + ' ' + p.name)}</option>`).join('')}</select><button data-dev="perk">Dát perk</button></div>
    <div class="dev-row"><select id="dev-item">${Object.entries(D.items).map(([id, it]) => `<option value="${id}">${esc(it.icon + ' ' + it.name)}</option>`).join('')}</select><button data-dev="item">Dát předmět</button></div>`;
}

function devAction(a) {
  if (!G.state) return;
  switch (a) {
    case 'time30': api.advance(30); break;
    case 'time60': api.advance(60); break;
    case 'energy': api.setStat('energy', 100); break;
    case 'stress': api.setStat('stress', 0); break;
    case 'tp': if (G.mode === 'play') changeRoom($('dev-room').value); break;
    case 'perk': api.addPerk($('dev-perk').value); break;
    case 'item': api.give($('dev-item').value); break;
  }
  document.activeElement && document.activeElement.blur && document.activeElement.blur();
  renderConsole();
}

// ---------------------------------------------------------------------
//  Start
// ---------------------------------------------------------------------
function resize() {
  // plátno: celé zmenšené tak, aby se vešlo (16:9, případně s černými pruhy)
  const k = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  $('stage').style.transform = `translate(-50%, -50%) scale(${k})`;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  G.canvas.width = Math.round(VIEW_W * k * dpr);
  G.canvas.height = Math.round(VIEW_H * k * dpr);
  G.pxScale = G.canvas.width / VIEW_W;
  // texty na plátně (bubliny, jmenovky): na malém displeji větší, aby měly aspoň ~13 px
  G.textScale = U.clamp(0.85 / k, 1, 2.1);
  // vrstva ovládání: přes celou obrazovku mimo výřezy, měřítko nikdy pod UI_MIN_SCALE
  const fr = $('ui-frame').getBoundingClientRect();
  const ku = Math.max(Math.min(fr.width / VIEW_W, fr.height / VIEW_H), UI_MIN_SCALE);
  const lw = fr.width / ku, lh = fr.height / ku, ui = $('ui');
  ui.style.width = lw + 'px'; ui.style.height = lh + 'px';
  ui.style.transform = `scale(${ku})`;
  ui.classList.toggle('compact', lh < 640 || lw < 900);
  ui.classList.toggle('narrow', lw < 760); // nejmenší telefony: méně údajů v hodinách
  Mobile.check();
}

function boot() {
  Settings.load();
  Sound.setEnabled(Settings.sound);
  Sound.setVolume(Settings.volume);
  // prohlížeč povolí zvuk až po první interakci uživatele
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => Sound.unlock(), true));
  buildRooms();
  G.canvas = $('game');
  G.ctx = G.canvas.getContext('2d');
  document.body.classList.toggle('touch', Mobile.touch);
  document.body.classList.toggle('ios', Mobile.ios && !window.navigator.standalone);
  document.body.classList.toggle('fs-ok', Mobile.canFullscreen());
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  // iOS Safari: zabránit zoomu gestem
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  initInput();
  UI.init();
  // na pozadí menu běží živá kancelář
  setupWorld(newState());
  G.mode = 'menu';
  UI.showScreen('scr-menu');
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!Mobile.portrait) update(dt); // na výšku hra stojí
    if (G.room) Sound.update(dt, { room: G.room, camX: G.cam.x, px: G.player ? G.player.x : 0, time: G.time, mode: G.mode });
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', boot);
