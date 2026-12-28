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
// Konec dne (D.dayEnd) i začátek (D.startHour) můžou být čísla nebo funkce (g) => hodina.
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
/** NPC jedoucí výtahem je v „místnosti“ LIFT_RIDE (nikde není vidět). */
const LIFT_RIDE = '~lift', LIFT_TIME = 2.2, HIDDEN_SPEED = 5;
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
  if (o.P && o.P.pos) return Rooms[o.room].grid.nearest(o.vx ?? o.x, (o.vy ?? o.y) + 28); // pohyblivý objekt: kde je teď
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
    this.baseSpeed = typeof def.speed === 'number' ? def.speed : 150;
    this.path = []; this.walk = 0; this.moving = false; this.onArrive = null;
    this.talkT = 0; this.paused = false; this.seed = Math.random() * 10; this.schedIdx = -1;
    this.isNpc = id !== 'player';
  }
  get speed() {
    // NPC v místnosti, kterou hráč nevidí, jde rychleji (na plynulosti tam nezáleží, jen aby stihlo rozvrh)
    // def.speed může být funkce (g, actor) – např. board při pařbě běhá a plazí se
    if (this.isNpc) return (typeof this.def.speed === 'function' ? this.def.speed(api, this) : this.baseSpeed) * (G.room && this.room === G.room.id ? 1 : HIDDEN_SPEED);
    const run = this.running && D.run ? D.run.mult : 1;
    return this.baseSpeed * Settings.walkSpeed * (D.playerSpeed && G.state ? D.playerSpeed(api) : 1) * run;
  }
  walkTo(x, y, cb) {
    this.sit = null; this.eat = false; this.running = false; // kdo jde, nesedí (a běh zapíná až dvojklik)
    if (!Rooms[this.room]) { this.path = []; this.onArrive = null; return; } // jede výtahem / je doma
    this.path = Rooms[this.room].grid.findPath(this.x, this.y, x, y);
    this.onArrive = cb || null;
    if (!this.path.length) { this.onArrive = null; if (cb) cb(); }
  }
  stop() { this.path = []; this.onArrive = null; this.moving = false; this.running = false; }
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
      this.moving = false; this.running = false;
      const cb = this.onArrive; this.onArrive = null;
      if (cb) cb();
    }
  }
  scale() { const r = Rooms[this.room]; return ACTOR_SCALE_BACK + (ACTOR_SCALE_FRONT - ACTOR_SCALE_BACK) * U.clamp((this.y - r.floorTop) / (VIEW_H - r.floorTop), 0, 1); }
  hitRect() { const s = this.scale(), hh = this.sit ? 100 : 130; return { x: this.x - 24 * s, y: this.y - (hh - 2) * s, w: 48 * s, h: hh * s }; }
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
  shake: 0, fadeSpeed: 0, // otřesy obrazu (rage mód), rychlost zatmění (pomalé při infarktu)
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
  // změna se šíří dál podle mapy vlivů (D.relations): opinion leader táhne svou skupinu, soupeři reagují opačně
  // local = jen tahle postava (nešíří se dál, např. když se hráč přidá k partě)
  relAdd: (id, n, silent, local) => Relations.change(id, n, silent, !!local),
  /** Skupina, do které NPC patří (např. 'matadori'), nebo null. */
  group: (id) => Relations.groupOf(id),
  /** Je hráč v rage módu? */
  get rage() { return Rage.on; },
  met: (id) => !!G.state.met[id],
  /** Otevře dialog (např. z onTick): id dialogu, volitelně NPC a počáteční uzel. */
  dialog: (id, npcId, node) => { if (G.mode === 'play' && !Rage.on) Dialog.start(id, npcId ? G.npcs[npcId] : null, node); },
  /** Doručí hráči e-mail do Outlooku. */
  mail: (m) => { G.state.mails.unshift({ time: `${api.dayName} ${api.timeStr}`, ...m }); UI.toast('📧 Nový e-mail v Outlooku'); },
  /** Okamžitě přemístí NPC (např. když si ho šéf zavolá do kanceláře během dialogu). */
  /** Postaví NPC rovnou na místo podle aktuálního rozvrhu (např. IT se vrátí z teambuildingu). */
  npcReset: (id) => { const a = G.npcs[id]; if (a && a.room !== G.room.id) placeNpcBySchedule(a); },
  seatPlayer: (x, y, face, eat) => { const p = G.player; p.walkTo(x, y, () => { p.x = x; p.y = y; p.sit = 'side'; p.eat = !!eat; if (face) p.facing = face; }); },
  npcPlace: (id, room, x, y, face) => { const a = G.npcs[id]; if (a) { a.stop(); a.trip = null; a.room = room; a.x = x; a.y = y; a.sit = null; a.eat = false; if (face) a.facing = face; } },
  /** Pošle NPC zpátky tam, kde má podle rozvrhu být. */
  npcResume: (id) => { const a = G.npcs[id]; if (!a) return; const i = schedIndex(a.def, api.hour); a.schedIdx = i; if (i >= 0) npcGo(a, sched(a.def)[i]); },
  /** Pošle NPC dojít na místo ve stejné místnosti (např. nervózní přecházení). */
  npcWalk: (id, x, y) => { const a = G.npcs[id]; if (a && Rooms[a.room] && !a.trip) a.walkTo(x, y); },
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
  /** Hláška, která nezmizí sama: drží se, dokud ji obsah neodebere přes untoast(klíč). */
  toastSticky: (key, t) => UI.toastSticky(key, t),
  untoast: (key) => UI.untoast(key),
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
  // staty – rozsah 0 až max (D.stats[].max, výchozí 100; stres má stupnici 0–10)
  stat: (k) => G.state.stats[k] || 0,
  statMax: (k) => statMax(k),
  mod: (k, n) => {
    const before = G.state.stats[k] || 0, max = statMax(k);
    G.state.stats[k] = U.clamp(before + n, 0, max);
    // znatelná změna (ne plynulý úbytek energie) vyskočí u ukazatele jako +1 / −8
    const d = G.state.stats[k] - before;
    if (Math.abs(n) >= max / 50 && Math.abs(d) >= max / 100) UI.statPop(k, d);
    UI.refreshStats();
  },
  setStat: (k, v) => { G.state.stats[k] = U.clamp(v, 0, statMax(k)); UI.refreshStats(); },
  /** Přesune hráče do jiné místnosti (např. výtahem). */
  goto: (room) => { if (Dialog.def) Dialog.end(); changeRoom(room); },
  /** Nucený přesun (např. nevolnost): zavře počítač i rozhovor, zastaví chůzi. */
  forceRoom: (room) => {
    if (G.mode === 'desktop') Desk.close();
    if (Dialog.def) Dialog.end();
    G.pending = null; G.marker = null; G.player.stop();
    if (G.room.id !== room) changeRoom(room);
  },
  /** Peníze hráče (flag money). */
  get money() { return (G.state && G.state.flags.money) || 0; },
  addMoney: (n) => {
    const before = api.money;
    G.state.flags.money = Math.max(0, Math.round(before + n));
    UI.moneyPop(G.state.flags.money - before);
    UI.updateClock();
  },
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
/** Maximum statu (stres 10, energie 100). */
function statMax(k) { const s = (D.stats || []).find((q) => q.id === k); return (s && s.max) || 100; }

function tickStats(minutes) {
  if (!D.onTick || G.ticking || !G.state) return;
  G.ticking = true;
  try { D.onTick(api, minutes); } finally { G.ticking = false; }
  UI.refreshStats();
}

function say(who, text, style) {
  const a = who === 'player' ? G.player : G.npcs[who];
  if (!a) return;
  G.bubbles.set(a.id, { actor: a, text, style, t: 2.4 + text.length * 0.045 });
  a.talkT = Math.min(3, 0.8 + text.length * 0.03);
}

// ---------------------------------------------------------------------
//  Vztahy mezi NPC na pozadí (hráč je nevidí, jen cítí následky)
//  D.relations = {
//    groups: { id: { name, leader, members: [...], rival: 'idSkupiny' } },
//    links:  [[kdo, koho, váha], ...],     // např. ředitel → asistentka 0.5
//    leaderWeight: 1, rivalWeight: -0.5,
//  }
//  Změna vztahu s opinion leaderem se přenese na jeho skupinu (× leaderWeight)
//  a opačně na soupeřící skupinu (× rivalWeight). Zlomky se střádají v state.relAcc.
// ---------------------------------------------------------------------
const Relations = {
  map: null,
  build() {
    const R = D.relations || {}, m = {};
    const add = (a, b, w) => { if (a && b && a !== b) (m[a] = m[a] || {})[b] = (m[a][b] || 0) + w; };
    for (const gr of Object.values(R.groups || {})) {
      for (const mem of gr.members || []) add(gr.leader, mem, R.leaderWeight ?? 1);
      const rival = gr.rival && R.groups[gr.rival];
      if (rival) for (const mem of [rival.leader, ...(rival.members || [])]) add(gr.leader, mem, R.rivalWeight ?? -0.5);
    }
    for (const [a, b, w] of R.links || []) add(a, b, w);
    this.map = m;
  },
  groupOf(id) {
    for (const [gid, gr] of Object.entries((D.relations || {}).groups || {})) if (gr.leader === id || (gr.members || []).includes(id)) return gid;
    return null;
  },
  /** echo = změna, která se k NPC jen donesla (nešíří se dál a nepočítá se jako seznámení). */
  change(id, n, silent, echo) {
    if (!this.map) this.build();
    const before = api.rel(id), after = U.clamp(before + n, 1, 5);
    G.state.rel[id] = after;
    if (!echo) G.state.met[id] = true;
    if (after === before) return after;
    if (!silent && !echo && G.npcs[id]) UI.toast(`Vztah · ${G.npcs[id].name}: ${REL_NAMES[after]} ${after > before ? '▲' : '▼'}`);
    if (D.onRelChange) D.onRelChange(api, id, before, after, !!echo);
    if (echo) return after;
    const acc = G.state.relAcc || (G.state.relAcc = {}), up = [], down = [];
    for (const [t, w] of Object.entries(this.map[id] || {})) {
      acc[t] = (acc[t] || 0) + (after - before) * w;
      const whole = acc[t] > 0 ? Math.floor(acc[t] + 1e-9) : Math.ceil(acc[t] - 1e-9);
      if (!whole) continue;
      acc[t] -= whole;
      const b2 = api.rel(t), a2 = this.change(t, whole, true, true);
      if (a2 !== b2 && api.met(t) && G.npcs[t]) (a2 > b2 ? up : down).push(G.npcs[t].name);
    }
    if (!silent && (up.length || down.length)) UI.toast(`Doneslo se to dál · ${[up.length ? up.join(', ') + ' ▲' : '', down.length ? down.join(', ') + ' ▼' : ''].filter(Boolean).join(' · ')}`);
    return after;
  },
};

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
  a.schedIdx = idx; a.trip = null; a.schedKey = idx >= 0 ? schedKey(sched(a.def)[idx]) : '';
  if (idx >= 0) { const e = sched(a.def)[idx]; a.room = e.room; a.x = e.x; a.y = e.y; seatAt(a, e); } else if (a.def.schedule) { a.room = HOME; a.x = 0; a.y = 0; } else { a.room = a.def.room; a.x = a.def.x; a.y = a.def.y; }
  a.stop();
}

function setupWorld(state) {
  UI.clearSticky();
  G.state = state;
  if (D.migrate) D.migrate(state); // starší uložené hry (zrušené místnosti, předměty, karma…)
  if (!Rooms[state.room]) { state.room = D.start.room; state.player = { x: D.start.x, y: D.start.y, facing: 1 }; }
  { const np = Rooms[state.room].grid.nearest(state.player.x, state.player.y); state.player.x = np.x; state.player.y = np.y; }
  state.perks = (state.perks || []).filter((p) => D.perks && D.perks[p]);
  G.player = new Actor('player', { ...D.player, name: state.name, room: state.room, x: state.player.x, y: state.player.y, facing: state.player.facing });
  G.npcs = {};
  for (const [id, def] of Object.entries(D.npcs)) {
    const a = new Actor(id, def);
    const saved = state.npcs[id];
    if (saved && (Rooms[saved.room] || saved.room === HOME)) {
      a.room = saved.room; a.x = saved.x; a.y = saved.y; a.schedIdx = schedIndex(def, api.hour);
      // stojí přesně na místě z rozvrhu → zase si sedne
      const e = a.schedIdx >= 0 ? sched(def)[a.schedIdx] : null;
      a.schedKey = schedKey(e);
      if (e && e.room === a.room && Math.abs((e.x || 0) - a.x) < 2 && Math.abs((e.y || 0) - a.y) < 2) seatAt(a, e);
    } else placeNpcBySchedule(a);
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
    // pokud NPC právě jde (nebo jede výtahem), uložíme rovnou cíl
    const e = a.trip ? a.trip.e : a.path.length && a.schedIdx >= 0 ? sched(a.def)[a.schedIdx] : null;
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
/**
 * TESTOVÁNÍ: skok do připraveného bodu hry (D.jumps[id]), jako by ho hráč normálně dohrál – bez ohledu na rozehranou hru.
 * Klávesa F4 = skok před hlavní quest 4. force = bez potvrzovacího okna.
 */
function jumpTo(id, force) {
  const j = D.jumps && D.jumps[id];
  if (!j) return;
  if ((G.state || loadSave()) && !force && !window.confirm(`Skočit do bodu „${j.name}“? Rozehraná hra se přepíše.`)) return;
  if (Dialog.def) Dialog.end(true);
  if (G.mode === 'desktop') Desk.close();
  if (G.mode === 'lift') Lift.close();
  if (G.mode === 'detail') Detail.close();
  if (G.mode === 'rel') Rel.close();
  if (G.mode === 'milk') Milk.close();
  const saved = loadSave();
  const s = newState(G.state ? G.state.name : saved ? saved.name : D.player.name);
  j.apply(s);
  setupWorld(s);
  G.mode = 'play';
  UI.showScreen(null);
  if (D.onNewDay) D.onNewDay(api);
  saveGame(true);
  UI.toast(`⏩ Skok: ${j.name}`);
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
/** Klíč položky rozvrhu – rozvrh se může během dne změnit (questy), pak nestačí porovnat pořadí. */
const schedKey = (e) => (e ? `${e.at}|${e.room}|${e.x}|${e.y}` : '');
function updateSchedules() {
  const h = api.hour;
  for (const a of Object.values(G.npcs)) {
    if (!a.def.schedule) continue;
    const s = sched(a.def);
    let idx = -1; s.forEach((e, i) => { if (h >= e.at) idx = i; });
    if (idx < 0) continue;
    const key = schedKey(s[idx]);
    if (idx !== a.schedIdx || key !== a.schedKey) { a.schedIdx = idx; a.schedKey = key; npcGo(a, s[idx]); }
  }
}

/** Po příchodu na místo z rozvrhu: sedne si (e.sit = 'back' | 'side'), případně jí (e.eat) a otočí se (e.face). */
function seatAt(a, e) {
  a.sit = e.sit || null; a.eat = !!e.eat; if (e.face) a.facing = e.face;
  if (a.sit && e.x != null) { a.x = e.x; a.y = e.y; } // židle je přesně tam, kam patří (navigační mřížka by ji posunula)
  // e.say: co postava utrousí, když na místo dojde (jen když to hráč vidí)
  if (e.say && G.room && a.room === G.room.id && G.mode === 'play') say(a.id, U.val(e.say, api));
}

/**
 * Pošle NPC na místo z rozvrhu. Postava jde skutečnou trasou: ke dveřím, do další místnosti,
 * k výtahu, chvíli jede a vystoupí v cílovém patře. Domů odchází (a ráno přichází) hlavním vchodem.
 * Kde hráč není, jde rychleji (HIDDEN_SPEED), takže rozvrh stihne, ale nikde nezmizí mimo dveře.
 */
function npcGo(a, e) {
  if (a.room === LIFT_RIDE && a.trip) { a.trip.e = e; return; } // jede výtahem – po vystoupení zamíří k novému cíli
  a.trip = { e };
  if (a.room === HOME) {
    if (e.room === HOME) { a.trip = null; return; }
    a.trip.wait = 0.2 + Math.random() * 3; // ráno nepřijdou všichni najednou
    return;
  }
  tripStep(a);
}
/** Hlavní vchod (kudy se chodí z budovy a do budovy). */
function exitDoorObj() { return Rooms[D.start.room].objects.find((o) => o.id === D.exitDoor); }
/** Okamžitě postaví NPC na místo (nouzově, když trasa neexistuje). */
function placeAt(a, e) { a.stop(); a.trip = null; a.room = e.room; a.x = e.x || 0; a.y = e.y || 0; seatAt(a, e); }
/** Další krok cesty: v cílové místnosti dojít na místo, jinak ke dveřím do další místnosti. */
function tripStep(a) {
  const t = a.trip;
  if (!t || !Rooms[a.room]) return;
  const e = t.e, goal = e.room === HOME ? D.start.room : e.room;
  if (a.room === goal) {
    if (e.room === HOME) {
      const door = exitDoorObj(), sp = door ? standPoint(door) : { x: a.x, y: a.y };
      a.walkTo(sp.x, sp.y, () => { if (a.trip !== t) return; a.trip = null; a.room = HOME; a.x = 0; a.y = 0; a.sit = null; a.eat = false; });
    } else a.walkTo(e.x, e.y, () => { if (a.trip !== t) return; a.trip = null; seatAt(a, e); });
    return;
  }
  const path = route(a.room, goal);
  if (!path) return placeAt(a, e);
  const next = path[1], door = findDoor(a.room, next), sp = standPoint(door);
  a.walkTo(sp.x, sp.y, () => {
    if (a.trip !== t) return;
    if (door.links) { t.liftFrom = a.room; t.liftTo = next; t.liftT = LIFT_TIME; a.room = LIFT_RIDE; a.sit = null; return; } // nastoupí do výtahu
    enterVia(a, next, a.room);
  });
}
/** NPC vejde do místnosti dveřmi (nebo vystoupí z výtahu), které vedou zpátky, odkud přišlo. */
function enterVia(a, room, from) {
  a.room = room;
  const back = findDoor(room, from), r = Rooms[room];
  const p = back ? standPoint(back) : r.grid.nearest(r.width / 2, 520);
  a.x = p.x; a.y = p.y; a.path = [];
  tripStep(a);
}
/** Čekání (příchod do práce, jízda výtahem). */
function tripTick(a, dt) {
  const t = a.trip;
  if (!t || a.paused) return;
  // cesta, která už nikam nevede (postavu mezitím někdo přesunul), se zahodí
  if (Rooms[a.room] && !a.path.length && !a.onArrive && !(t.wait > 0)) { a.trip = null; return; }
  if (t.wait > 0) {
    t.wait -= dt;
    if (t.wait <= 0) { const door = exitDoorObj(), p = standPoint(door); a.room = D.start.room; a.x = p.x; a.y = p.y; a.path = []; tripStep(a); }
    return;
  }
  if (a.room === LIFT_RIDE && (t.liftT -= dt) <= 0) enterVia(a, t.liftTo, t.liftFrom);
}
/** Uklízečka s mopem: když stojí na svém místě, vytírá kolem sebe (kousek sem, kousek tam). */
function mopTick(a, dt) {
  if (!a.def.mop || a.trip || a.paused || a.path.length || a.sit || !Rooms[a.room] || a.room === 'uklid') return;
  a.mopT = (a.mopT ?? 2 + Math.random() * 3) - dt;
  if (a.mopT > 0) return;
  a.mopT = 3 + Math.random() * 4;
  const e = a.schedIdx >= 0 ? sched(a.def)[a.schedIdx] : null;
  if (!e || e.room !== a.room) return;
  const r = Rooms[a.room], p = r.grid.nearest(U.clamp(e.x + (Math.random() * 2 - 1) * 170, 80, r.width - 80), U.clamp(e.y + (Math.random() * 2 - 1) * 40, FLOOR_TOP + 120, 680));
  a.walkTo(p.x, p.y);
}

// ---------------------------------------------------------------------
//  Interakce
// ---------------------------------------------------------------------
function npcsInRoom() { return Object.values(G.npcs).filter((a) => a.room === G.room.id); }
/** Dá se na objekt kliknout? (V rage módu i na věci bez popisu – židle, kytky, okna…) */
function isHot(o) { return !isHidden(o) && (o.interactive || (Rage.on && Rage.can(o))); }
/** Objekt s `hidden: (g) => …` je (zatím) mimo hru – nekreslí se a nedá se použít. */
function isHidden(o) { return !!(o.hidden && U.val(o.hidden, api)); }

/** pad = tolerance v pixelech světa (pro dotyk prstem). */
function hitTest(wx, wy, pad = 0) {
  const grow = (r) => ({ x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 });
  const npcs = npcsInRoom().sort((a, b) => b.y - a.y);
  for (const n of npcs) if (U.inRect(grow(n.hitRect()), wx, wy)) return { kind: 'npc', ref: n };
  const objs = G.room.objects.filter(isHot).sort((a, b) => (b.wall ? -1e4 : 0) + b.y - ((a.wall ? -1e4 : 0) + a.y));
  for (const o of objs) {
    const extra = o.sign ? 44 : 0;
    const ox = o.vx ?? o.x, oy = o.vy ?? o.y; // pohyblivé objekty se klikají tam, kde zrovna jsou
    if (U.inRect(grow({ x: ox - o.w / 2, y: oy - o.h - extra, w: o.w, h: o.h + extra }), wx, wy)) return { kind: 'obj', ref: o };
  }
  return null;
}

function approachNpc(n) {
  const grid = Rooms[n.room].grid, p = G.player;
  const tf = typeof n.def.talkFrom === 'function' ? n.def.talkFrom(n) : n.def.talkFrom; // volitelné: odkud se s NPC mluví (posun vůči NPC)
  if (tf) return grid.nearest(n.x + tf.dx, n.y + tf.dy);
  const c = [[-80, 6], [80, 6], [0, 80], [-76, 60], [76, 60], [-108, 0], [108, 0]]
    .map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy }))
    .filter((q) => grid.isWalkable(q.x, q.y));
  if (!c.length) return grid.nearest(n.x, n.y + 62);
  c.sort((a, b) => U.dist(a.x, a.y, p.x, p.y) - U.dist(b.x, b.y, p.x, p.y));
  return c[0];
}

function hotspotLabel(h) {
  if (Rage.on) {
    if (h.kind === 'npc') return { verb: 'SEŘVAT', name: h.ref.name };
    const o = h.ref;
    if (o.to || o.panel) return { verb: o.verb || 'Jít', name: U.val(o.name, api) };
    return { verb: Rage.isBroken(o) ? 'Rozbité' : Rage.verb(o), name: Rage.objName(o) };
  }
  if (G.selItem) {
    const it = D.items[G.selItem] || { name: G.selItem };
    return { verb: `Použít: ${U.val(it.name, api)} na`, name: h.kind === 'npc' ? h.ref.name : U.val(h.ref.name, api) };
  }
  if (h.kind === 'npc') return { verb: 'Mluvit', name: h.ref.name };
  const o = h.ref;
  return { verb: o.verb || (o.to ? 'Jít' : 'Prozkoumat'), name: U.val(o.name, api) };
}

function interact(h, tries = 0) {
  G.marker = null;
  const p = G.player;
  if (tries === 0) G.useItem = Rage.on ? null : G.selItem; // předmět, který se použije po příchodu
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
    if (!n.sit) n.facing = -p.facing; // kdo sedí, zůstane otočený ke stolu

    if (Rage.on) return Rage.scene(n);
    if (G.useItem) return Inv.useOn(h);
    // Smraďoch apod.: postava s hráčem teď nechce mluvit (jen když ji osloví hráč)
    { const block = D.talkBlock && D.talkBlock(api, n.id); if (block) return say(n.id, block); }
    // s nepřátelskou postavou se mluví jen o tom, co je nutné pro quest – jinak odmítne
    if (!Dialog.willTalk(n)) return Dialog.refuse(n);
    Dialog.start(n.def.dialog, n, null, true);
  } else {
    const o = h.ref;
    if (Math.abs(o.x - p.x) > 12) p.facing = o.x > p.x ? 1 : -1;
    if (Rage.on && Rage.can(o)) return Rage.smash(o);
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
    if (Rage.on) return api.say('Inventář?! TEĎ NE!', 'player');
    const it = D.items[id] || {};
    if (it.onClick) { this.select(null); return it.onClick(api); }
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

// ---------------------------------------------------------------------
//  RAGE MÓD – stres na 10/10: obrazovka zrudne, hráč je svalnatý ďábel.
//  Má D.rage.seconds (15) reálných sekund na to, aby seřval libovolné NPC.
//  Do té doby může ničit věci (D.rage.types podle typu objektu, nebo o.rage).
//  Seřvání = scénka v bublinách, infarkt, zatmění, další den na recepci se
//  stresem 0. Rozbité věci jsou zase celé, seřvaná postava má vztah 1.
//  Kdo nikoho nestihne seřvat, vybuchne (Nuke) a hra končí.
// ---------------------------------------------------------------------
const Rage = {
  seq: null, i: -1, wait: 0, target: null,
  get on() { return !!(G.state && G.state.rage); },
  R() { return D.rage || {}; },
  pick(a) { return Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; },
  type(o) { return (this.R().types || {})[o.type]; },
  can(o) { return !o.to && !o.panel && !o.noRage && !!(o.rage || this.type(o) || o.interactive); }, // noRage: třeba psi
  isBroken(o) { return !!(G.state.rage && G.state.rage.broken[o.id]); },
  verb(o) { const t = this.type(o); return (t && t.verb) || 'Rozmlátit'; },
  objName(o) { return U.val(o.name, api) || (this.type(o) || {}).name || 'Věc'; },
  start() {
    if (Dialog.def) Dialog.end(true);
    G.state.rage = { left: this.R().seconds || 15, broken: {} }; // reálné sekundy
    Inv.select(null);
    G.player.stop(); G.pending = null; G.mode = 'play';
    G.shake = 0.9;
    Sound.sfx('rage');
    say('player', this.pick(this.R().roar || ['AAAARGH!']), 'rage');
    UI.rage(true);
    if (D.onRageStart) D.onRageStart(api);
  },
  smash(o) {
    if (this.isBroken(o)) return say('player', this.pick(this.R().again || ['Už je to rozbitý.']), 'rage');
    G.state.rage.broken[o.id] = 1;
    const t = this.type(o) || {};
    say('player', U.val(o.rage, api) || this.pick(t.lines || this.R().fallback || ['*kopne do toho*']), 'rage');
    Sound.sfx('smash');
    G.shake = 0.45;
  },
  /** Scénka seřvání: hráčovy věty v bublinách, chycení za srdce, reakce postavy, zatmění. */
  scene(n) {
    G.mode = 'rage';
    G.player.stop(); n.stop(); n.paused = true;
    G.bubbles.clear();
    const R = this.R(), d = (R.npcs || {})[n.id] || (R.generic ? R.generic(n) : { lines: ['Ty…!'] });
    this.seq = [...d.lines.map((l) => ['player', l, 'rage']), ['player', this.pick(R.heart || ['*chytí se za srdce*']), 'rage', 'heart']];
    if (d.reply) this.seq.push([n.id, d.reply]);
    this.i = -1; this.wait = 0.2; this.target = n.id;
  },
  /** Čas vypršel a nikoho jsi neseřval: hráč vybuchne (atomový hřib nad budovou, konec hry). */
  timeout() {
    G.mode = 'rage'; G.player.stop(); G.pending = null;
    G.bubbles.clear();
    this.seq = [['player', this.pick(this.R().timeout || ['…VYBOUCHNU!!!']), 'rage']];
    this.i = -1; this.wait = 0.1; this.target = null; this.boom = true;
  },
  tick(dt) {
    if (!this.seq || G.fadeDir) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.i += 1;
    if (this.i < this.seq.length) {
      const [who, text, style, sfx] = this.seq[this.i];
      say(who, text, style);
      const b = G.bubbles.get(who === 'player' ? 'player' : who);
      this.wait = 1.5 + text.length * 0.05;
      if (b) b.t = this.wait + 0.6;
      if (style === 'rage') G.shake = 0.3;
      if (sfx) Sound.sfx(sfx);
    } else if (this.boom) {
      this.boom = false; this.seq = null;
      G.fadeSpeed = 2.5; G.fadeDir = 1;
      G.fadeCb = () => Nuke.start();
    } else {
      G.fadeSpeed = 0.6; G.fadeDir = 1;
      G.fadeCb = () => this.collapse(this.target);
    }
  },
  skip() { if (G.mode === 'rage' && !G.fadeDir) this.wait = 0; },
  collapse(id) {
    const st = G.state.rage || { broken: {} }, broken = Object.keys(st.broken).length;
    G.state.rage = null; this.seq = null;
    UI.rage(false);
    if (id && G.npcs[id]) { G.npcs[id].paused = false; Relations.change(id, 1 - api.rel(id), true); }
    G.state.flags.infarcts = (G.state.flags.infarcts || 0) + 1;
    api.setStat('stress', 0);
    G.player.stop(); G.bubbles.clear();
    G.mode = 'dayend';
    UI.showDayEnd(D.rageEnd ? D.rageEnd(api, id, broken) : { title: 'Infarkt', text: '', stats: [] });
  },
  /** Zbývající čas na seřvání (reálné sekundy) – odpočítává se jen při hraní. */
  countdown(dt) {
    const st = G.state.rage;
    st.left = (st.left ?? this.R().seconds ?? 15) - dt;
    if (st.left <= 0) { st.left = 0; this.timeout(); }
  },
  /** Rozbitá věc: převrácená (malé věci), nakřivo a popraskaná (velké a na zdi), trosky kolem. */
  drawBroken(c, o, t) {
    let h = 0; for (const ch of o.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = (k) => { const x = Math.sin(h * 0.001 + k * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const big = o.w > 200 || o.wall || (this.type(o) || {}).crack;
    c.save();
    if (o.wall) {
      const cy0 = o.y - o.h / 2;
      c.translate(o.x, cy0); c.rotate((rnd(1) < 0.5 ? -1 : 1) * (0.18 + rnd(2) * 0.25)); c.translate(-o.x, -cy0);
    } else if (!big) {
      const ox = o.vx ?? o.x, oy = o.vy ?? o.y; // pohyblivé rekvizity se kreslí tam, kde zrovna jsou
      const dir = rnd(1) < 0.5 ? -1 : 1, px = ox + dir * o.w / 2, ang = dir * Math.min(1.35, 0.35 + 70 / Math.max(40, o.w));
      c.translate(px, oy); c.rotate(ang); c.translate(-px, -oy);
    }
    o.P.draw(c, o, t, api);
    c.restore();
    // praskliny
    if (big) {
      c.save(); c.strokeStyle = 'rgba(25,20,20,0.75)'; c.lineWidth = 2;
      const top = o.y - o.h, cx = o.x + (rnd(2) - 0.5) * o.w * 0.5, cy = top + o.h * (0.3 + rnd(3) * 0.4);
      for (let i = 0; i < 6; i++) {
        const a = rnd(10 + i) * Math.PI * 2, len = 18 + rnd(20 + i) * Math.min(o.w, o.h) * 0.45;
        c.beginPath(); c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a) * len * 0.5 + (rnd(30 + i) - 0.5) * 8, cy + Math.sin(a) * len * 0.5);
        c.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); c.stroke();
      }
      c.restore();
    }
    // trosky na zemi
    const fy = o.wall ? G.room.floorTop + 36 : o.y;
    for (let i = 0; i < 9; i++) {
      const x = o.x + (rnd(40 + i) - 0.5) * (o.w + 50), y = fy + (rnd(60 + i) - 0.3) * 22, kind = rnd(80 + i);
      c.fillStyle = kind < 0.35 ? '#f4f1ea' : kind < 0.7 ? 'rgba(170,200,215,0.9)' : '#5b4636';
      c.save(); c.translate(x, y); c.rotate(rnd(90 + i) * 3);
      if (kind < 0.35) c.fillRect(-7, -4, 14, 8); else { c.beginPath(); c.moveTo(-5, 3); c.lineTo(0, -5); c.lineTo(6, 2); c.closePath(); c.fill(); }
      c.restore();
    }
  },
};

function useObject(o) {
  if (o.to) {
    const lock = U.val(o.locked, api);
    if (lock) return api.say(lock);
    if (o.stop && o.stop(api)) return; // někdo hráče u dveří zastaví (dialog)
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
    if (!isHot(o)) continue;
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
  def: null, id: null, ent: null, nodeId: null, npcId: null, cold: false,
  /** byPlayer = hráč na postavu klikl (ne telefon, ne předvolání). */
  start(id, ent, node, byPlayer) {
    const def = D.dialogs[id];
    if (!def) { console.warn('Chybí dialog', id); return; }
    if (Rage.on) return;
    this.def = def; this.id = id; this.ent = ent;
    this.npcId = ent instanceof Actor ? ent.id : (def.who && D.npcs[def.who] ? def.who : null);
    // nepřátelská postava (vztah 1) mluví jen o tom, co je nutné (volby s do/next nebo key: true)
    this.cold = !!byPlayer && !!this.npcId && api.rel(this.npcId) <= 1;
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
      this.lines(node.who || this.def.who || 'npc', U.val(this.toneText(node), api));
    }
    this.showChoices(node);
  },
  showChoices(node) {
    const list = (U.val(node.choices, api) || [])
      .map((c, i) => ({ c, k: `${this.id}:${this.nodeId}:${i}` }))
      .filter(({ c, k }) => (!c.if || c.if(api)) && !(c.once && G.state.seen[k]) && this.relOk(c));
    const buttons = list.map(({ c, k }) => ({ text: U.val(c.text, api), fn: () => this.choose(c, k) }));
    if (node.next) buttons.push({ text: 'Pokračovat…', fn: () => this.goto(U.val(node.next, api)) });
    else buttons.push({ text: this.exitText(node), fn: () => this.end(), exit: true });
    UI.dialogChoices(buttons);
  },
  /** Vztah s postavou, se kterou se mluví (3 = neutrálně, když s nikým). */
  relNow() { return this.npcId ? api.rel(this.npcId) : 3; },
  /** Uzel může mít hostile (vztah ≤ 2) a friendly (vztah ≥ 4). Funkce vracející nic = použije se text. */
  toneText(node) {
    const r = this.relNow();
    const pick = (t) => { const v = U.val(t, api); return v || null; };
    if (r <= 2 && node.hostile) return pick(node.hostile) || node.text;
    if (r >= 4 && node.friendly) return pick(node.friendly) || node.text;
    return node.text;
  },
  /** Volba může mít minRel / maxRel. Nepřátelská postava ukáže jen klíčové volby. */
  relOk(c) {
    const r = this.relNow();
    if (c.minRel && r < c.minRel) return false;
    if (c.maxRel && r > c.maxRel) return false;
    if (this.cold && !this.isKey(c)) return false;
    return true;
  },
  /** Klíčová volba (posouvá hru): key: true, nebo má do / next. Čistý pokec (jen reply) klíčový není. */
  isKey(c) { return c.key != null ? !!c.key : !!(c.next || c.do); },
  /** Promluví postava s hráčem? Při vztahu 1 jen tehdy, když má klíčovou volbu (quest). */
  willTalk(n) {
    if (api.rel(n.id) > 1) return true;
    const id = n.def.dialog, def = D.dialogs[id];
    if (!def) return true;
    const nodeId = U.val(def.start, api) || 'start', node = def.nodes[nodeId];
    if (!node || node.next) return true;
    const saved = this.npcId; this.npcId = n.id;
    const ok = (U.val(node.choices, api) || []).some((c, i) => (!c.if || c.if(api)) && !(c.once && G.state.seen[`${id}:${nodeId}:${i}`]) && this.isKey(c) && (!c.minRel || api.rel(n.id) >= c.minRel));
    this.npcId = saved;
    return ok;
  },
  refuse(n) {
    const lines = U.val(n.def.refuse, api) || D.refuseLines || ['S tebou nemluvím.'];
    say(n.id, Array.isArray(lines) ? lines[Math.floor(Math.random() * lines.length)] : lines);
    if (D.onRefuse) D.onRefuse(api, n.id);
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
    // speak: true = i v rozhovoru s vypravěčem (telefon) to hráč řekne nahlas, ne jako akci
    if (this.def.who === 'narrator' && !c.speak) this.line('player', `▸ ${said}`, 'action');
    else this.line('player', said);
    if (c.do) c.do(api);
    if (G.mode !== 'dialog') return;
    if (c.reply) this.lines(c.replyWho || this.def.who || 'npc', U.val(c.reply, api));
    if (c.end) { UI.dialogChoices([{ text: this.exitText(this.def.nodes[this.nodeId]), fn: () => this.end(), exit: true }]); return; }
    if (c.next) this.goto(U.val(c.next, api)); else this.goto(this.nodeId, true);
  },
  end(noMode) {
    const def = this.def;
    if (def && def.sound && def.sound.close) Sound.sfx(def.sound.close);
    if (this.ent instanceof Actor) this.ent.paused = false;
    this.def = null; this.ent = null;
    UI.dialogClose();
    if (!noMode) G.mode = 'play';
    // onEnd(g): co se stane po skončení rozhovoru (např. stres po marném rozhovoru s Frantou)
    if (def && def.onEnd) def.onEnd(api);
    if (!noMode) saveGame(true);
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
        if (G.mode === 'nuke') setupWorld(newState()); // po konci hry: v menu běží nová, čistá kancelář
        else if (G.mode !== 'dayend') saveGame(true);
        G.mode = 'menu'; this.refreshMenu(); this.showScreen('scr-menu'); break;
      case 'nextday': nextDay(); break;
      case 'fullscreen': Mobile.toggleFullscreen(); break;
    }
  },
  showScreen(id) {
    ['scr-menu', 'scr-name', 'scr-pause', 'scr-settings', 'scr-help', 'scr-dayend', 'scr-gameover'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    this.current = id;
    $('hud').classList.toggle('hidden', G.mode === 'menu' || G.mode === 'nuke');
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
      d.innerHTML = `${it.svg || it.icon}<div class="tip"><b>${U.val(it.name, api)}</b>${U.val(it.desc, api) || ''}${hintTxt ? '<br>' + hintTxt : ''}</div>`;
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
        box.insertAdjacentHTML('beforeend', `<div class="stat s-${s.id}${s.segments ? ' seg' : ''}" title="${s.name}"><span>${s.icon}</span><div class="bar"${s.segments ? ` style="--seg:${s.max || 100}"` : ''}><i id="stat-${s.id}" style="background:${s.color}"></i></div></div>`);
      }
    }
    for (const s of D.stats || []) {
      const el = $('stat-' + s.id);
      if (!el) continue;
      const v = api.stat(s.id), max = s.max || 100;
      el.style.width = (v / max) * 100 + '%';
      if (s.segments) el.closest('.stat').title = `${s.name}: ${Math.round(v)}/${max}`;
      // varování: stres vysoko (warnAt), energie nízko (warnBelow)
      el.closest('.stat').classList.toggle('warn', (s.warnAt != null && v >= s.warnAt) || (s.warnBelow != null && v <= s.warnBelow));
    }
  },
  /** Krátké „+95 Kč“ / „−20 Kč“ u peněz. */
  moneyPop(n) {
    const host = $('clock-money');
    if (!host || !n) return;
    const el = document.createElement('em');
    el.className = `stat-pop money ${n > 0 ? 'up' : 'down'}`;
    el.textContent = `${n > 0 ? '+' : '−'}${Math.abs(n)} Kč`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  },
  /** Krátké „+10“ / „−8“ u ukazatele statu. */
  statPop(k, n) {
    const bar = $('stat-' + k);
    if (!bar) return;
    const host = bar.closest('.stat'), el = document.createElement('em');
    el.className = `stat-pop s-${k} ${n > 0 ? 'up' : 'down'}`;
    el.textContent = (n > 0 ? '+' : '−') + Math.max(1, Math.round(Math.abs(n)));
    host.appendChild(el);
    setTimeout(() => el.remove(), 1700);
    host.classList.remove('flash'); void host.offsetWidth; host.classList.add('flash');
  },
  /** Rage banner: nejdřív velký nápis, pak odpočet nahoře. */
  rage(on) {
    const el = $('rage');
    $('ui').classList.toggle('rage-on', on);
    el.classList.toggle('hidden', !on);
    clearTimeout(this.rageT);
    if (on) { el.classList.add('big'); this.rageT = setTimeout(() => el.classList.remove('big'), 2600); this.updateClock(); }
    this.refresh(); // úkoly: v rage módu jen „seřvi někoho“
  },
  updateClock() {
    if (!G.state) return;
    const ot = D.overtimeFrom != null && api.hour >= D.overtimeFrom;
    $('clock').classList.toggle('overtime', ot);
    $('clock-day').textContent = ot ? `⏰ PŘESČAS · den ${api.day}` : `${api.dayName} · den ${api.day}`;
    $('clock-time').textContent = api.timeStr;
    // peníze a dočasné stavy (Smraďoch…) – překreslit jen při změně
    const mo = $('clock-money');
    if (mo && D.money) { const t = `${D.money.icon} ${api.money} ${D.money.unit}`; if (mo.dataset.t !== t) { mo.dataset.t = t; mo.firstChild ? (mo.firstChild.nodeValue = t) : mo.appendChild(document.createTextNode(t)); } }
    const st = $('clock-status');
    if (st && D.statuses) {
      const list = D.statuses(api) || [], key = list.map((s) => s.icon + s.title).join('|');
      if (st.dataset.key !== key) {
        st.dataset.key = key; st.innerHTML = '';
        for (const s of list) { const e = document.createElement('span'); e.className = 'status'; e.textContent = s.icon; e.title = s.title; st.appendChild(e); }
      }
    }
    if (Rage.on) {
      const left = Math.max(0, Math.ceil(G.state.rage.left ?? 0));
      $('rage-time').textContent = `${left} s na to, abys někoho seřval`;
    }
  },
  toast(text) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 3800);
  },
  sticky: {},
  toastSticky(key, text) {
    const old = this.sticky[key];
    if (old && old.isConnected) { if (old.textContent !== text) old.textContent = text; return; }
    const el = document.createElement('div');
    el.className = 'toast sticky'; el.textContent = text;
    $('toasts').appendChild(el);
    this.sticky[key] = el;
  },
  untoast(key) {
    const el = this.sticky[key];
    if (!el) return;
    delete this.sticky[key];
    el.classList.add('out'); setTimeout(() => el.remove(), 450);
  },
  /** Při načtení hry, nové hře a novém dni zmizí všechny přilepené hlášky. */
  clearSticky() { for (const k of Object.keys(this.sticky)) { this.sticky[k].remove(); delete this.sticky[k]; } },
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
    this.portraitEnt = ent; this.dialogEnt = ent;
    this.lineQueue = []; this.typing = null; this.gap = 0; this.pendingButtons = null; this.choiceFns = [];
    this.setSpeaker(ent);
  },
  /** Jméno + role nad portrétem. */
  setSpeaker(ent) {
    this.portraitEnt = ent;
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
    // ve scénách s víc postavami se portrét přepne na toho, kdo právě mluví (hráč a vypravěč ho nemění)
    if (l.cls === 'npc' && l.actor && l.actor.isNpc && l.actor !== this.portraitEnt) this.setSpeaker(l.actor);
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
  dialogClose() { $('dialog').classList.add('hidden'); $('ui').classList.remove('in-dialog'); this.portraitEnt = null; this.dialogEnt = null; this.lineQueue = []; this.typing = null; this.pendingButtons = null; },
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
    if (G.mode === 'rage') { Rage.skip(); return; }
    if (G.mode !== 'play' || e.button !== 0) return;
    const p = toWorld(e);
    const touch = e.pointerType === 'touch';
    if (!touch) Object.assign(G.mouse, p, { in: true });
    else G.mouse.in = false;
    // dvojklik (dvojí ťuknutí) = rozběhnout se tam, kam už postava jde; druhou interakci nespouští
    const now = performance.now(), dbl = now - (G.tapT || 0) < 380 && Math.hypot(p.x - G.tapX, p.y - G.tapY) < 40;
    G.tapT = dbl ? 0 : now; G.tapX = p.x; G.tapY = p.y;
    if (dbl) {
      if (G.player.path.length && canRun()) G.player.running = true;
      else if (G.player.path.length && D.run) api.say(D.run.tiredText || 'Na běhání nemám sílu.');
      return;
    }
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
    // TESTOVÁNÍ: F4 skočí před hlavní quest 4 (i z hlavního menu)
    if (e.key === 'F4' && !(e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))) { e.preventDefault(); jumpTo('q4'); return; }
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    G.keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (G.mode === 'lift') { if (k === 'escape') Lift.close(); return; }
    if (G.mode === 'rel') { if (k === 'escape') Rel.close(); return; }
    if (G.mode === 'desktop') { if (k === 'escape') Desk.escape(); return; }
    if (G.mode === 'dialog') {
      if (UI.busy() && (k === ' ' || k === 'enter' || /^[1-9]$/.test(k))) { UI.skip(); return; }
      const n = parseInt(k, 10);
      if (n >= 1 && UI.choiceFns && UI.choiceFns[n - 1]) UI.choiceFns[n - 1]();
      if (k === 'escape') Dialog.end();
      return;
    }
    if (G.mode === 'detail') { if (k === 'escape') Detail.close(); return; }
    if (G.mode === 'milk') { if (k === 'escape') Milk.close(); else if (k === ' ' || k === 'enter') Milk.pump(); return; }
    if (G.mode === 'rage') { if (k === ' ' || k === 'enter' || k === 'e') Rage.skip(); return; }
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
    // TESTOVÁNÍ: R okamžitě spustí rage mód (stres na maximum, 10/10)
    if (G.mode === 'play' && k === 'r' && !Rage.on && !G.fadeDir) { api.setStat('stress', statMax('stress')); Rage.start(); }
  });
  window.addEventListener('keyup', (e) => { G.keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { G.keys = {}; });
}

/** Smí hráč běžet? (dost energie, viz D.run) */
function canRun() { return !!D.run && G.state && api.stat('energy') >= D.run.minEnergy; }
/** Běh stojí energii navíc; když energie klesne pod hranici, hráč přejde do chůze. */
function runTick(dt) {
  const p = G.player;
  if (p.running && p.moving && D.run) {
    G.runAcc = (G.runAcc || 0) + D.run.cost * dt;
    if (!canRun()) p.running = false;
  }
  // energie se odečítá po kouscích (a zbytek hned po doběhnutí)
  if (G.runAcc >= 0.5 || (G.runAcc > 0 && !p.running)) { api.mod('energy', -G.runAcc); G.runAcc = 0; }
}

function keyboardMove(dt) {
  const K = G.keys, p = G.player;
  const dx = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
  const dy = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
  p.kbMoving = false;
  if (!dx && !dy) return;
  p.stop(); p.sit = null; p.eat = false; G.pending = null; G.marker = null;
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
//  KONEC HRY: budova Corpora zvenku vybuchne atomovým hřibem
//  (když hráč v rage módu nikoho nestihne seřvat). Uložená hra se smaže.
// ---------------------------------------------------------------------
const Nuke = {
  t: 0, boomed: false, shown: false,
  BOOM: 1.7, // kdy to bouchne (s)
  start() {
    G.state.rage = null; Rage.seq = null;
    UI.rage(false);
    G.bubbles.clear(); G.player.stop(); G.pending = null;
    G.mode = 'nuke'; this.t = 0; this.boomed = false; this.shown = false;
    G.fade = 1; G.fadeDir = -1; G.fadeSpeed = 1.2;
    $('hud').classList.add('hidden');
    $('toasts').innerHTML = ''; UI.sticky = {};
    Sound.setRoom(null); // ticho venku, jen vítr… a pak rána
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  },
  tick(dt) {
    this.t += dt;
    if (!this.boomed && this.t >= this.BOOM) { this.boomed = true; Sound.sfx('nuke'); }
    if (!this.shown && this.t >= 6.2) { this.shown = true; UI.showScreen('scr-gameover'); }
  },
  rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
  draw(c) {
    const W = VIEW_W, H = VIEW_H, GY = 600, BX = 640, BW = 270, BH = 380, t = this.t;
    const k = Math.max(0, t - this.BOOM);            // čas od výbuchu
    const e = 1 - Math.pow(1 - Math.min(1, k / 2.8), 3); // růst hřibu (ease-out)
    const heat = Math.max(0, 1 - k / 4.5);              // ohnivá koule chladne v kouř
    c.save();
    const sh = k > 0 ? Math.max(0, 26 - k * 8) : Math.max(0, (t - 0.9) / 0.8) * 3;
    if (sh > 0) c.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);

    // obloha
    const sky = c.createLinearGradient(0, 0, 0, GY);
    sky.addColorStop(0, '#3d6fa6'); sky.addColorStop(0.7, '#9cc0dc'); sky.addColorStop(1, '#f3c79a');
    c.fillStyle = sky; c.fillRect(-40, -40, W + 80, GY + 40);
    if (k > 0) {
      c.fillStyle = `rgba(255,110,20,${Math.min(0.75, k * 0.6) * (0.55 + heat * 0.45)})`; c.fillRect(-40, -40, W + 80, GY + 40);
      c.fillStyle = `rgba(30,8,8,${Math.min(0.55, k * 0.12)})`; c.fillRect(-40, -40, W + 80, GY + 40);
    } else {
      c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(1080, 150, 34, 0, Math.PI * 2); c.fill();
    }

    // panoráma města (po výbuchu se okolní domy naklání od středu)
    const skyline = (seed, x0, x1, col, base) => {
      let x = x0, i = seed;
      while (x < x1) {
        const w = 50 + this.rnd(i) * 70, h = base + this.rnd(i + 50) * 150, cx = x + w / 2;
        const lean = k > 0 ? Math.sign(cx - BX) * Math.min(0.22, k * 0.25) * (1 - Math.min(1, Math.abs(cx - BX) / 900)) : 0;
        c.save(); c.translate(cx, GY); c.rotate(lean);
        c.fillStyle = col; c.fillRect(-w / 2, -h, w - 4, h);
        c.fillStyle = k > 0 ? `rgba(255,150,60,${0.35 * heat})` : 'rgba(255,240,200,0.35)';
        for (let wy = -h + 12; wy < -14; wy += 18) for (let wx = -w / 2 + 8; wx < w / 2 - 12; wx += 14) if (this.rnd(i * 7 + wx * 3 + wy) > 0.55) c.fillRect(wx, wy, 6, 8);
        c.restore();
        x += w; i += 1;
      }
    };
    skyline(3, -40, BX - BW / 2 - 40, '#6b7d93', 120);
    skyline(9, BX + BW / 2 + 40, W + 40, '#6b7d93', 120);
    skyline(21, -60, BX - BW / 2 - 140, '#4d5b6e', 70);
    skyline(33, BX + BW / 2 + 140, W + 60, '#4d5b6e', 70);

    // zem a silnice
    c.fillStyle = '#56663f'; c.fillRect(-40, GY, W + 80, H - GY + 40);
    c.fillStyle = '#3b3e45'; c.fillRect(-40, GY + 52, W + 80, 58);
    c.fillStyle = '#d9d2b8'; for (let x = -40; x < W + 40; x += 70) c.fillRect(x, GY + 79, 36, 4);

    // budova Corpora (zmizí v záblesku)
    if (k < 0.12) {
      const L = BX - BW / 2, top = GY - BH;
      const glass = c.createLinearGradient(L, 0, L + BW, 0);
      glass.addColorStop(0, '#8fb0c9'); glass.addColorStop(0.5, '#c2d7e6'); glass.addColorStop(1, '#7e9db6');
      c.fillStyle = '#4f5d6c'; c.fillRect(L - 8, top - 8, BW + 16, BH + 8);
      c.fillStyle = glass; c.fillRect(L, top, BW, BH);
      const angry = Math.max(0, (t - 0.5) / 1.1); // okna rudnou
      for (let r = 0; r < 11; r++) for (let col = 0; col < 7; col++) {
        const wx = L + 12 + col * 36, wy = top + 14 + r * 30;
        const red = this.rnd(r * 13 + col + Math.floor(t * 9)) < angry;
        c.fillStyle = red ? `rgba(230,30,10,${0.6 + 0.4 * Math.random()})` : (this.rnd(r * 7 + col) > 0.6 ? '#f6e7b4' : '#dbe8f2');
        c.fillRect(wx, wy, 26, 20);
      }
      c.fillStyle = '#4f5d6c'; c.fillRect(BX - 40, GY - 50, 80, 50);
      c.fillStyle = '#a8c3d6'; c.fillRect(BX - 34, GY - 44, 32, 44); c.fillRect(BX + 2, GY - 44, 32, 44);
      // reklama na střeše
      c.fillStyle = '#4f5d6c'; c.fillRect(BX - 70, top - 30, 6, 22); c.fillRect(BX + 64, top - 30, 6, 22);
      c.fillStyle = '#ffffff'; c.fillRect(BX - 118, top - 74, 236, 48);
      c.strokeStyle = '#e67e22'; c.lineWidth = 6; c.beginPath(); c.arc(BX - 88, top - 50, 13, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#2d3436'; c.font = '900 26px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('CORPORA a.s.', BX - 66, top - 49);
      // z budovy se ozve řev
      if (t > 0.35) {
        const a = Math.min(1, (t - 0.35) * 3), jx = (Math.random() - 0.5) * 6, jy = (Math.random() - 0.5) * 4;
        c.globalAlpha = a; c.fillStyle = '#c0392b'; c.font = '900 30px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center';
        c.fillText('AAAAAAAAARGH!!!', BX + 270 + jx, top + 40 + jy); c.globalAlpha = 1;
      }
    }

    if (k > 0) {
      const capY = GY - 80 - 280 * e, R = 60 + 150 * e;
      // přízemní vlna prachu
      const rx = 120 + 1000 * Math.min(1, k / 2.4), ry = 26 + 34 * e;
      c.fillStyle = `rgba(110,80,62,${0.9 - heat * 0.2})`;
      c.beginPath(); c.ellipse(BX, GY + 8, rx, ry, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 26; i++) {      // valící se prach po horním okraji vlny
        const a = Math.PI + (i / 25) * Math.PI, px = BX + Math.cos(a) * rx * 0.92, py = GY + 6 + Math.sin(a) * ry;
        c.fillStyle = `rgba(${118 + (i % 5) * 6},${86 + (i % 4) * 5},68,0.92)`;
        c.beginPath(); c.arc(px, py, (18 + 26 * e) * (0.7 + this.rnd(i) * 0.6), 0, Math.PI * 2); c.fill();
      }
      // sloup hřibu
      const sw = 70 + 40 * e, bw = 120 + 60 * e;
      const stem = c.createLinearGradient(0, capY, 0, GY);
      stem.addColorStop(0, `rgb(${200 + 55 * heat | 0},${90 + 90 * heat | 0},${30 + 40 * heat | 0})`);
      stem.addColorStop(1, `rgb(${120 + 60 * heat | 0},${70 + 30 * heat | 0},50)`);
      c.fillStyle = stem;
      c.beginPath(); c.moveTo(BX - sw / 2, capY + R * 0.2);
      c.bezierCurveTo(BX - sw * 0.4, (capY + GY) / 2, BX - bw * 0.6, GY - 30, BX - bw, GY + 4);
      c.lineTo(BX + bw, GY + 4);
      c.bezierCurveTo(BX + bw * 0.6, GY - 30, BX + sw * 0.4, (capY + GY) / 2, BX + sw / 2, capY + R * 0.2);
      c.closePath(); c.fill();
      // prstenec kondenzace kolem sloupu
      if (k > 0.4 && k < 3.4) {
        const rr = 90 + (k - 0.4) * 120, a = Math.max(0, 0.7 - (k - 0.4) * 0.23);
        c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 10;
        c.beginPath(); c.ellipse(BX, capY + 80 + R * 0.4, rr, rr * 0.22, 0, 0, Math.PI * 2); c.stroke();
      }
      // klobouk hřibu: valící se prstenec obláčků kolem žhavého jádra
      const puff = (x, y, r, inner) => {
        const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        g.addColorStop(0, inner); g.addColorStop(1, `rgba(${70 + 90 * heat | 0},${40 + 30 * heat | 0},30,0.95)`);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      };
      const core = `rgb(255,${150 + 100 * heat | 0},${40 + 120 * heat | 0})`;
      const warm = `rgb(${180 + 75 * heat | 0},${80 + 90 * heat | 0},${30 + 30 * heat | 0})`;
      for (let i = 0; i < 14; i++) {        // spodní, tmavší okraj
        const a = (i / 14) * Math.PI * 2 + k * 0.5;
        puff(BX + Math.cos(a) * R * 0.85, capY + R * 0.18 + Math.sin(a) * R * 0.22, R * 0.36, warm);
      }
      for (let i = 0; i < 10; i++) {        // horní kopule
        const a = Math.PI + (i / 9) * Math.PI;
        puff(BX + Math.cos(a) * R * 0.62, capY - 10 + Math.sin(a) * R * 0.5, R * 0.42, warm);
      }
      puff(BX, capY - R * 0.05, R * 0.62, core);
      // první záblesk ohnivé koule
      if (k < 0.9) {
        const fr = 60 + k * 420, a = 1 - k / 0.9;
        const fb = c.createRadialGradient(BX, GY - 40, 0, BX, GY - 40, fr);
        fb.addColorStop(0, `rgba(255,255,240,${a})`); fb.addColorStop(0.5, `rgba(255,200,80,${a * 0.8})`); fb.addColorStop(1, 'rgba(255,120,20,0)');
        c.fillStyle = fb; c.beginPath(); c.arc(BX, GY - 40, fr, 0, Math.PI * 2); c.fill();
      }
      // tlaková vlna po zemi
      if (k < 1.6) {
        const wr = k * 900;
        c.strokeStyle = `rgba(255,250,235,${0.8 * (1 - k / 1.6)})`; c.lineWidth = 7;
        c.beginPath(); c.ellipse(BX, GY + 10, wr, wr * 0.13, 0, 0, Math.PI * 2); c.stroke();
      }
      // trosky
      for (let i = 0; i < 28; i++) {
        const vx = (this.rnd(i) - 0.5) * 900, vy = 380 + this.rnd(i + 9) * 520;
        const x = BX + vx * k, y = GY - 120 - vy * k + 420 * k * k;
        if (y > GY + 30) continue;
        c.save(); c.translate(x, y); c.rotate(k * (4 + this.rnd(i + 3) * 8));
        c.fillStyle = i % 3 ? '#2b2b30' : '#5b6b7c'; c.fillRect(-6, -4, 10 + this.rnd(i + 5) * 14, 8);
        c.restore();
      }
      // žár přes celou scénu
      const glow = c.createRadialGradient(BX, capY, 40, BX, capY, 760);
      glow.addColorStop(0, `rgba(255,170,60,${0.45 * heat})`); glow.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = glow; c.fillRect(-40, -40, W + 80, H + 80);
    }
    c.restore();

    // KONEC HRY
    const ta = Math.max(0, Math.min(1, (t - 4.4) / 0.8));
    if (ta > 0) {
      c.fillStyle = `rgba(0,0,0,${0.45 * ta})`; c.fillRect(0, 0, W, H);
      const z = 1 + (1 - ta) * 0.5;
      c.save(); c.translate(W / 2, 290); c.scale(z, z);
      c.globalAlpha = ta; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff2a00'; c.shadowBlur = 34;
      c.fillStyle = '#ffffff'; c.font = '900 118px "Segoe UI", system-ui, sans-serif';
      c.fillText(U.val((D.rage || {}).gameOverTitle, api) || 'KONEC HRY', 0, 0);
      c.shadowBlur = 16; c.fillStyle = '#ffd6b0'; c.font = '800 46px "Segoe UI", system-ui, sans-serif';
      c.fillText(U.val((D.rage || {}).gameOverText, api) || 'Vybuchl jsi.', 0, 92);
      c.restore();
    }
    // záblesk
    if (k > 0 && k < 1.1) { c.fillStyle = `rgba(255,255,255,${1 - k / 1.1})`; c.fillRect(0, 0, W, H); }
  },
};

// ---------------------------------------------------------------------
//  Update
// ---------------------------------------------------------------------
function update(dt) {
  G.time += dt;
  if (!G.state) return;

  // herní čas plyne ve hře i při práci na počítači (ve všech počítačích)
  if (G.mode === 'play' || G.mode === 'desktop') {
    const dm = dt * (SPEED_LEN / (Settings.dayMinutes * 60));
    G.state.minutes += dm;
    tickStats(dm);
    if (G.state.minutes >= dayLen()) { G.state.minutes = dayLen(); if (G.mode === 'desktop') Desk.close(); if (Rage.on) Rage.timeout(); else endDay(); }
    // stres na maximu → rage mód; kdo do 15 s nikoho neseřve, vybuchne
    if (G.mode === 'play' && !G.fadeDir) {
      if (!Rage.on && api.stat('stress') >= statMax('stress')) Rage.start();
      else if (Rage.on) Rage.countdown(dt);
    }
    UI.updateClock();
    updateSchedules();
    if (G.mode === 'play') keyboardMove(dt);
    if (G.mode === 'desktop') Desk.tick();
    runTick(dt);
  }

  if (G.mode === 'play' || G.mode === 'menu' || G.mode === 'transition' || G.mode === 'desktop') {
    G.player.update(dt);
    for (const a of Object.values(G.npcs)) { tripTick(a, dt); mopTick(a, dt); a.update(dt); }
  } else if (G.mode === 'dialog') {
    for (const a of [G.player, ...Object.values(G.npcs)]) a.talkT = Math.max(0, a.talkT - dt);
  } else if (G.mode === 'nuke') {
    Nuke.tick(dt);
  } else if (G.mode === 'rage') {
    Rage.tick(dt);
    for (const a of [G.player, ...Object.values(G.npcs)]) a.talkT = Math.max(0, a.talkT - dt);
  }
  G.shake = Math.max(0, G.shake - dt * 1.4);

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
    G.fade += G.fadeDir * dt * (G.fadeSpeed || 4);
    if (G.fade >= 1) { G.fade = 1; G.fadeDir = -1; if (G.fadeCb) { const cb = G.fadeCb; G.fadeCb = null; cb(); } }
    else if (G.fade <= 0) { G.fade = 0; G.fadeDir = 0; G.fadeSpeed = 0; if (G.mode === 'transition') G.mode = 'play'; }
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
  if (wall.sky) {
    // střecha: obloha přes celou zeď, panorama města a nízká atika
    const [s1, s2] = Draw.sky(api.hour), sg = c.createLinearGradient(0, 0, 0, top);
    sg.addColorStop(0, s1); sg.addColorStop(1, s2); c.fillStyle = sg; c.fillRect(0, 0, W, top);
    for (let x = -40, i = 0; x < W; i++) {
      const bw = 60 + (i * 37) % 70, bh = 50 + (i * 53) % 120;
      Draw.box(c, x, top - 30 - bh, bw, bh, i % 2 ? 'rgba(70,85,110,.5)' : 'rgba(95,110,135,.45)');
      for (let wy = top - 22 - bh; wy < top - 40; wy += 18) for (let wx = x + 8; wx < x + bw - 10; wx += 16) Draw.box(c, wx, wy, 6, 8, 'rgba(255,240,200,.18)');
      x += bw + 8;
    }
    Draw.box(c, 0, top - 30, W, 30, wall.color);
    Draw.box(c, 0, top - 34, W, 6, wall.trim || '#8a8f94');
  } else if (wall.bricks) {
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
  if (wall.sky) { /* střecha: obloha je přes celou zeď */ } else if (room.outdoor) {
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
  if (glow) { c.save(); c.shadowColor = Rage.on ? 'rgba(255,60,30,0.95)' : 'rgba(255,214,90,0.95)'; c.shadowBlur = 16; }
  if (Rage.on && Rage.isBroken(o)) Rage.drawBroken(c, o, t);
  else o.P.draw(c, o, t, api);
  if (glow) c.restore();
}

function drawActor(c, a, t, glow) {
  if (glow) { c.save(); c.shadowColor = Rage.on ? 'rgba(255,60,30,0.95)' : 'rgba(255,214,90,0.95)'; c.shadowBlur = 14; }
  // rage mód: místo hráče svalnatý ďábel, ze kterého jde pára
  // překouřený hráč se motá (náklon kolem nohou a kývání do stran)
  const sway = a.id === 'player' && !Rage.on && D.playerSway && G.state ? D.playerSway(api) : 0;
  if (sway) { c.save(); c.translate(a.x + Math.sin(t * 1.7) * 7 * sway, a.y); c.rotate(Math.sin(t * 2.3) * 0.1 * sway); c.translate(-a.x, -a.y); }
  if (a.id === 'player' && Rage.on) Draw.devil(c, a.x, a.y, { scale: a.scale(), facing: a.facing, walk: a.walk, moving: a.moving, talking: a.talkT > 0 || G.mode === 'rage', time: t });
  else Draw.person(c, (a.def && a.def.lookNow && a.def.lookNow(api)) || a.look, a.x, a.y, {
    scale: a.scale(), facing: a.facing, walk: a.walk, moving: a.moving, talking: a.talkT > 0, time: t, seed: a.seed,
    holding: a.id === 'player' && api.has('coffee'),
    // sit 'lie' = leží na zemi (rozvrh); def.pose(g, actor, t) může vrátit 'crawl' (plazí se) nebo 'lie'
    sit: a.sit === 'lie' ? null : a.sit, seat: a.sit === 'back' ? 34 : 38, eat: a.eat,
    lie: a.sit === 'lie' || (!!a.def && !!a.def.pose && a.def.pose(api, a, t) === 'lie'),
    crawl: !!a.def && !!a.def.pose && a.def.pose(api, a, t) === 'crawl',
    hectic: !!a.def && !!a.def.hectic && a.sit === 'back' && !a.paused,
    // uklízečka vytírá, když stojí na místě (při rozhovoru přestane)
    mopping: !!a.def && !!a.def.mop && !a.moving && !a.sit && !a.paused && a.talkT <= 0 && a.room !== 'uklid',
  });
  if (sway) c.restore();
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

function drawBubble(c, a, text, alpha, style) {
  const s = a.scale(), k = G.textScale; // k > 1 na malém displeji, aby text zůstal čitelný
  const rage = style === 'rage';
  c.save();
  c.globalAlpha = alpha;
  c.font = `${rage ? 800 : 600} ${Math.round(15 * k)}px "Segoe UI", system-ui, sans-serif`;
  const lh = 20 * k, pad = 12 * k;
  const lines = wrapText(c, text, Math.min(270 * k, VIEW_W * 0.62));
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2, h = lines.length * lh + pad * 1.3;
  const ax = a.x, ay = a.y - 140 * s;
  let bx = U.clamp(ax - w / 2, G.cam.x + 8, G.cam.x + VIEW_W - w - 8), by = Math.max(G.cam.y + 8, ay - h - 12);
  if (rage) { bx += (Math.random() - 0.5) * 3; by += (Math.random() - 0.5) * 2; }
  c.fillStyle = rage ? 'rgba(255,236,232,0.98)' : 'rgba(255,255,255,0.97)'; c.strokeStyle = rage ? '#c0392b' : 'rgba(0,0,0,0.25)'; c.lineWidth = rage ? 3 : 1.5;
  Draw.rr(c, bx, by, w, h, 10 * k); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(ax - 8 * k, by + h - 1); c.lineTo(ax + 8 * k, by + h - 1); c.lineTo(ax, by + h + 11 * k); c.closePath(); c.fill();
  c.fillStyle = rage ? '#8e0000' : '#1d1d1d'; c.textAlign = 'left'; c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, bx + pad, by + pad * 0.75 + i * lh));
  c.restore();
}

function drawNameTag(c, a) {
  const lie = a.sit === 'lie'; // ležící postava: jmenovka nad hlavou na zemi
  const s = a.scale(), k = G.textScale, fs = Math.round(12 * k), y = lie ? a.y - 56 * s - 4 * (k - 1) : a.y - 136 * s - 4 * (k - 1), x = lie ? a.x - a.facing * 70 * s : a.x;
  c.font = `600 ${fs}px "Segoe UI", system-ui, sans-serif`;
  const w = c.measureText(a.name).width + 14 * k;
  Draw.box(c, x - w / 2, y - 10 * k, w, 20 * k, 'rgba(15,18,24,0.7)', 10 * k);
  Draw.text(c, a.name, x, y, fs, '#fff');
}

function render() {
  const c = G.ctx, room = G.room, t = G.time;
  c.setTransform(G.pxScale, 0, 0, G.pxScale, 0, 0);
  c.clearRect(0, 0, VIEW_W, VIEW_H);
  if (G.mode === 'nuke') {
    Nuke.draw(c);
    if (G.fade > 0) { c.fillStyle = `rgba(0,0,0,${G.fade})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
    return;
  }
  if (!room) return;
  c.save();
  c.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake * 18, (Math.random() - 0.5) * G.shake * 10);
  if (G.cam.y > 0.5) { c.fillStyle = '#0e1116'; c.fillRect(G.cam.x, VIEW_H, VIEW_W, G.cam.y + 2); }
  drawRoom(c, room);
  const hv = G.hover;
  // pohyblivé objekty (psi, robotické krávy): poloha na tento snímek → o.pose, o.vx, o.vy
  for (const o of room.objects) if (o.P.pos && !isHidden(o)) { const p = o.P.pos(o, t, api); o.pose = p; o.vx = p.x; o.vy = p.y; }
  for (const o of room.objects) if (o.wall && !isHidden(o)) drawObj(c, o, t, hv && hv.ref === o);
  for (const o of room.objects) if (!o.wall && o.P.under && !isHidden(o)) drawObj(c, o, t, hv && hv.ref === o); // věci na podlaze

  const list = [];
  for (const o of room.objects) if (!o.wall && !o.P.under && !isHidden(o)) list.push({ y: o.vy ?? o.y, o });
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

  // room.overlay(c, t, g): kreslí se přes postavy (např. sněžení v boardu)
  if (room.overlay) room.overlay(c, t, api);

  if (G.mode !== 'menu') {
    for (const a of npcsInRoom()) {
      const near = U.dist(a.x, a.y, G.player.x, G.player.y) < 230;
      if (Settings.showNames && near && G.mode === 'play' && !(hv && hv.ref === a) && !G.bubbles.has(a.id)) drawNameTag(c, a);
    }
    for (const b of G.bubbles.values()) if (b.actor.room === room.id) drawBubble(c, b.actor, b.text, Math.min(1, b.t * 3), b.style);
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
  // rage mód: celá obrazovka zrudne a pulzuje
  if (Rage.on) {
    const p = 0.5 + Math.sin(t * 5) * 0.5;
    c.fillStyle = `rgba(200,0,0,${0.2 + p * 0.07})`; c.fillRect(0, 0, VIEW_W, VIEW_H);
    const rg = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
    rg.addColorStop(0, 'rgba(120,0,0,0)'); rg.addColorStop(1, `rgba(110,0,0,${0.5 + p * 0.15})`);
    c.fillStyle = rg; c.fillRect(0, 0, VIEW_W, VIEW_H);
  }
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
      <button data-dev="energy">⚡ 100</button><button data-dev="stress">😌 Vztek 0</button>
      <button data-dev="jump_q4">⏩ Před questem 4 (F4)</button>
    </div>
    <div class="dev-row"><select id="dev-room">${Object.values(Rooms).map((r) => `<option value="${r.id}"${r.id === G.room.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select><button data-dev="tp">Teleport</button></div>
    <div class="dev-row"><select id="dev-perk">${Object.entries(D.perks).map(([id, p]) => `<option value="${id}">${esc(p.icon + ' ' + p.name)}</option>`).join('')}</select><button data-dev="perk">Dát perk</button></div>
    <div class="dev-row"><select id="dev-item">${Object.entries(D.items).map(([id, it]) => `<option value="${id}">${esc(it.icon + ' ' + U.val(it.name, api))}</option>`).join('')}</select><button data-dev="item">Dát předmět</button></div>`;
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
    case 'jump_q4': jumpTo('q4'); return;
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
