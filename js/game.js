'use strict';
// =====================================================================
//  GAME – herní smyčka, postavy, místnosti, dialogy, UI, ukládání
// =====================================================================

const D = GAME_DATA;
const FLOOR_TOP = 300;
const DAYS = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'];
const SAVE_KEY = 'corpora_save_v1';
const SET_KEY = 'corpora_settings_v1';
const DAY_LEN = (D.dayEnd - D.dayStart) * 60; // herní minuty

// ---------------------------------------------------------------------
//  Nastavení (ukládá se do localStorage)
// ---------------------------------------------------------------------
const Settings = {
  dayMinutes: 9, walkSpeed: 1, showNames: true, debug: false,
  load() { try { Object.assign(this, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { /* ignore */ } },
  save() {
    try { localStorage.setItem(SET_KEY, JSON.stringify({ dayMinutes: this.dayMinutes, walkSpeed: this.walkSpeed, showNames: this.showNames, debug: this.debug })); } catch (e) { /* ignore */ }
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
      o.interactive = !!(o.name && (o.look || o.onUse || o.dialog || o.to));
    });
    const blockers = r.objects
      .filter((o) => !o.wall && o.block !== false && o.d)
      .map((o) => ({ x: o.x - o.w / 2 - 12, y: o.y - o.d - 5, w: o.w + 24, h: o.d + 10 }));
    r.grid = new NavGrid(r.width, r.floorRect, blockers);
    Rooms[id] = r;
  }
}

function findDoor(roomId, toId) { return Rooms[roomId].objects.find((o) => o.to === toId); }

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
  get speed() { return this.baseSpeed * (this.isNpc ? 1 : Settings.walkSpeed); }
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
    this.walk += (dt * this.speed) / 14;
    if (!this.path.length) {
      this.moving = false;
      const cb = this.onArrive; this.onArrive = null;
      if (cb) cb();
    }
  }
  scale() { const r = Rooms[this.room]; return 0.84 + 0.26 * U.clamp((this.y - r.floorTop) / (VIEW_H - r.floorTop), 0, 1); }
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
  roomLabelT: 0,
};

// ---------------------------------------------------------------------
//  API pro obsah hry (objekt `g` v data.js)
// ---------------------------------------------------------------------
const api = {
  f: (k) => G.state.flags[k],
  set: (k, v = true) => { G.state.flags[k] = v; UI.refresh(); },
  add: (k, n = 1) => { G.state.flags[k] = (G.state.flags[k] || 0) + n; UI.refresh(); },
  has: (id) => G.state.inv.includes(id),
  give: (id) => { if (!api.has(id)) G.state.inv.push(id); UI.refresh(); },
  take: (id) => { G.state.inv = G.state.inv.filter((x) => x !== id); UI.refresh(); },
  say: (text, who = 'player') => say(who, text),
  toast: (t) => UI.toast(t),
  advance: (m) => { G.state.minutes = Math.min(DAY_LEN, G.state.minutes + m); UI.updateClock(); },
  npcRoom: (id) => G.npcs[id] && G.npcs[id].room,
  endDay: () => endDay(),
  get hour() { return D.dayStart + (G.state ? G.state.minutes : 0) / 60; },
  get day() { return G.state ? G.state.day : 1; },
  get dayName() { return DAYS[(api.day - 1) % 7]; },
  get timeStr() { const m = Math.floor(G.state.minutes); return `${U.pad2(D.dayStart + Math.floor(m / 60))}:${U.pad2(m % 60)}`; },
  get room() { return G.room && G.room.id; },
};

function say(who, text) {
  const a = who === 'player' ? G.player : G.npcs[who];
  if (!a) return;
  G.bubbles.set(a.id, { actor: a, text, t: 2.4 + text.length * 0.045 });
  a.talkT = Math.min(3, 0.8 + text.length * 0.03);
}

// ---------------------------------------------------------------------
//  Nová hra / načtení / uložení
// ---------------------------------------------------------------------
function newState() {
  return { v: 1, day: 1, minutes: 0, room: D.start.room, player: { x: D.start.x, y: D.start.y, facing: 1 }, flags: {}, inv: [], seen: {}, npcs: {} };
}

function schedIndex(def, hour) {
  let idx = -1;
  (def.schedule || []).forEach((e, i) => { if (hour >= e.at) idx = i; });
  return idx;
}

function placeNpcBySchedule(a) {
  const idx = schedIndex(a.def, api.hour);
  a.schedIdx = idx;
  if (idx >= 0) { const e = a.def.schedule[idx]; a.room = e.room; a.x = e.x; a.y = e.y; } else { a.room = a.def.room; a.x = a.def.x; a.y = a.def.y; }
  a.stop();
}

function setupWorld(state) {
  G.state = state;
  G.player = new Actor('player', { ...D.player, room: state.room, x: state.player.x, y: state.player.y, facing: state.player.facing });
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
    const e = a.path.length && a.schedIdx >= 0 ? a.def.schedule[a.schedIdx] : null;
    s.npcs[a.id] = e ? { room: e.room, x: e.x, y: e.y } : { room: a.room, x: Math.round(a.x), y: Math.round(a.y) };
  }
  return s;
}
function saveGame(silent) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); if (!silent) UI.toast('Hra uložena 💾'); } catch (e) { if (!silent) UI.toast('Uložení se nepovedlo.'); }
}
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }

function startNewGame() {
  setupWorld(newState());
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
  s.day += 1; s.minutes = 0; s.room = D.start.room; s.player = { x: D.start.x, y: D.start.y, facing: 1 }; s.npcs = {};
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
    if (idx !== a.schedIdx && idx >= 0) { a.schedIdx = idx; npcGo(a, a.def.schedule[idx]); }
  }
}

function npcGo(a, e) {
  if (a.room === e.room) { a.walkTo(e.x, e.y); return; }
  const cur = G.room.id;
  const place = () => { a.room = e.room; a.x = e.x; a.y = e.y; a.stop(); };
  if (a.room !== cur && e.room !== cur) return place();
  const from = a.room;
  if (a.room === cur) {
    // odchází z místnosti, kde je hráč – dojde ke dveřím
    const door = findDoor(from, e.room);
    if (!door) return place();
    const sp = standPoint(door);
    a.walkTo(sp.x, sp.y, () => {
      a.room = e.room;
      const back = findDoor(e.room, from);
      const p = back ? standPoint(back) : e;
      a.x = p.x; a.y = p.y;
      a.walkTo(e.x, e.y);
    });
  } else {
    // přichází do místnosti, kde je hráč – objeví se ve dveřích
    const back = findDoor(e.room, from);
    a.room = e.room;
    if (!back) return place();
    const p = standPoint(back);
    a.x = p.x; a.y = p.y;
    a.walkTo(e.x, e.y);
  }
}

// ---------------------------------------------------------------------
//  Interakce
// ---------------------------------------------------------------------
function npcsInRoom() { return Object.values(G.npcs).filter((a) => a.room === G.room.id); }

function hitTest(wx, wy) {
  const npcs = npcsInRoom().sort((a, b) => b.y - a.y);
  for (const n of npcs) if (U.inRect(n.hitRect(), wx, wy)) return { kind: 'npc', ref: n };
  const objs = G.room.objects.filter((o) => o.interactive).sort((a, b) => (b.wall ? -1e4 : 0) + b.y - ((a.wall ? -1e4 : 0) + a.y));
  for (const o of objs) {
    const extra = o.sign ? 44 : 0;
    if (U.inRect({ x: o.x - o.w / 2, y: o.y - o.h - extra, w: o.w, h: o.h + extra }, wx, wy)) return { kind: 'obj', ref: o };
  }
  return null;
}

function approachNpc(n) {
  const grid = Rooms[n.room].grid, p = G.player;
  const tf = n.def.talkFrom; // volitelné: odkud se s NPC mluví (posun vůči NPC)
  if (tf) return grid.nearest(n.x + tf.dx, n.y + tf.dy);
  const c = [[-58, 6], [58, 6], [0, 62], [-56, 50], [56, 50], [-80, 0], [80, 0]]
    .map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy }))
    .filter((q) => grid.isWalkable(q.x, q.y));
  if (!c.length) return grid.nearest(n.x, n.y + 62);
  c.sort((a, b) => U.dist(a.x, a.y, p.x, p.y) - U.dist(b.x, b.y, p.x, p.y));
  return c[0];
}

function hotspotLabel(h) {
  if (h.kind === 'npc') return { verb: 'Mluvit', name: h.ref.name };
  const o = h.ref;
  return { verb: o.verb || (o.to ? 'Jít' : 'Prozkoumat'), name: U.val(o.name, api) };
}

function interact(h, tries = 0) {
  G.marker = null;
  const p = G.player;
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
    if (U.dist(p.x, p.y, n.x, n.y) > 150) { if (tries < 3) interact(h, tries + 1); return; }
    p.facing = n.x > p.x ? 1 : -1;
    n.facing = -p.facing;
    Dialog.start(n.def.dialog, n);
  } else {
    const o = h.ref;
    if (Math.abs(o.x - p.x) > 12) p.facing = o.x > p.x ? 1 : -1;
    useObject(o);
  }
}

function useObject(o) {
  if (o.to) {
    const lock = U.val(o.locked, api);
    if (lock) return api.say(lock);
    return changeRoom(o.to);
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
//  Dialogový systém
// ---------------------------------------------------------------------
const Dialog = {
  def: null, id: null, ent: null, nodeId: null,
  start(id, ent) {
    const def = D.dialogs[id];
    if (!def) { console.warn('Chybí dialog', id); return; }
    this.def = def; this.id = id; this.ent = ent;
    G.mode = 'dialog';
    G.player.stop();
    G.bubbles.clear();
    if (ent instanceof Actor) ent.paused = true;
    UI.dialogOpen(ent);
    this.goto(U.val(def.start, api) || 'start');
  },
  speaker(who) {
    if (who === 'player') return { name: D.player.name, actor: G.player };
    if (who === 'narrator') return { name: null, actor: null };
    if (who === 'npc') return { name: this.ent && this.ent.name, actor: this.ent instanceof Actor ? this.ent : null };
    return { name: G.npcs[who] ? G.npcs[who].name : who, actor: G.npcs[who] || null };
  },
  line(who, text, cls) {
    const s = this.speaker(who);
    if (s.actor) s.actor.talkT = Math.min(3.5, 0.8 + text.length * 0.035);
    UI.dialogLine(s.name, text, cls || (who === 'narrator' ? 'narrator' : who === 'player' ? 'player' : 'npc'));
  },
  goto(id, silent = false) {
    const node = this.def && this.def.nodes[id];
    if (!node) { this.end(); return; }
    this.nodeId = id;
    if (!silent) {
      if (node.do) node.do(api);
      if (G.mode !== 'dialog') return;
      const t = U.val(node.text, api);
      if (t) this.line(node.who || this.def.who || 'npc', t);
    }
    this.showChoices(node);
  },
  showChoices(node) {
    const list = (U.val(node.choices, api) || [])
      .map((c, i) => ({ c, k: `${this.id}:${this.nodeId}:${i}` }))
      .filter(({ c, k }) => (!c.if || c.if(api)) && !(c.once && G.state.seen[k]));
    const buttons = list.map(({ c, k }) => ({ text: U.val(c.text, api), fn: () => this.choose(c, k) }));
    if (node.next) buttons.push({ text: 'Pokračovat…', fn: () => this.goto(node.next) });
    else buttons.push({ text: this.def.who === 'narrator' ? 'Odejít' : 'Ukončit rozhovor', fn: () => this.end(), exit: true });
    UI.dialogChoices(buttons);
  },
  choose(c, k) {
    if (c.once) G.state.seen[k] = true;
    const said = U.val(c.say != null ? c.say : c.text, api);
    if (this.def.who === 'narrator') this.line('player', `▸ ${said}`, 'action');
    else this.line('player', said);
    if (c.do) c.do(api);
    if (G.mode !== 'dialog') return;
    if (c.reply) this.line(c.replyWho || this.def.who || 'npc', U.val(c.reply, api));
    if (c.end) { UI.dialogChoices([{ text: 'Ukončit rozhovor', fn: () => this.end(), exit: true }]); return; }
    if (c.next) this.goto(c.next); else this.goto(this.nodeId, true);
  },
  end(noMode) {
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
  init() {
    $('game-title').textContent = D.title;
    $('game-subtitle').textContent = D.subtitle;
    document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => this.action(b.dataset.act)));
    $('btn-menu').addEventListener('click', () => pause());
    const sd = $('set-day'), ss = $('set-speed'), sn = $('set-names'), sg = $('set-debug');
    sd.value = String(Settings.dayMinutes); ss.value = String(Settings.walkSpeed); sn.checked = Settings.showNames; sg.checked = Settings.debug;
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
        startNewGame(); break;
      case 'continue': continueGame(); break;
      case 'settings': case 'help': this.prevScreen = this.current; this.showScreen(a === 'settings' ? 'scr-settings' : 'scr-help'); break;
      case 'back': this.showScreen(this.prevScreen || 'scr-menu'); break;
      case 'resume': resume(); break;
      case 'save': saveGame(); break;
      case 'mainmenu':
        if (G.mode !== 'dayend') saveGame(true);
        G.mode = 'menu'; this.refreshMenu(); this.showScreen('scr-menu'); break;
      case 'nextday': nextDay(); break;
    }
  },
  showScreen(id) {
    ['scr-menu', 'scr-pause', 'scr-settings', 'scr-help', 'scr-dayend'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    this.current = id;
    $('hud').classList.toggle('hidden', G.mode === 'menu');
  },
  refresh() {
    if (!G.state) return;
    const inv = $('inventory');
    inv.innerHTML = '';
    for (const id of G.state.inv) {
      const it = D.items[id] || { name: id, icon: '❔', desc: '' };
      const d = document.createElement('div');
      d.className = 'inv-item';
      d.innerHTML = `${it.icon}<div class="tip"><b>${it.name}</b>${it.desc || ''}</div>`;
      inv.appendChild(d);
    }
    const ob = $('objectives');
    ob.innerHTML = '';
    for (const t of D.objectives(api)) {
      const d = document.createElement('div');
      if (t.startsWith('Bonus')) d.className = 'bonus';
      d.textContent = t;
      ob.appendChild(d);
    }
    $('room-name').textContent = G.room ? G.room.name : '';
    $('clock-karma').textContent = `Karma: ${G.state.flags.karma || 0}`;
    this.updateClock();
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
    const l = hotspotLabel(h), html = `<kbd>E</kbd>${l.verb}: ${l.name}`;
    if (el.innerHTML !== html) el.innerHTML = html;
  },
  dialogOpen(ent) {
    $('dlg-log').innerHTML = '';
    $('dialog').classList.remove('hidden');
    $('hint').innerHTML = '';
    this.portraitEnt = ent;
    $('dlg-name').textContent = ent ? U.val(ent.name, api) : '';
  },
  dialogLine(name, text, cls) {
    const p = document.createElement('p');
    p.className = cls;
    if (name && cls !== 'action') { const w = document.createElement('span'); w.className = 'who'; w.textContent = name + ':'; p.appendChild(w); }
    p.appendChild(document.createTextNode(text));
    const log = $('dlg-log');
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  },
  dialogChoices(buttons) {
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
  dialogClose() { $('dialog').classList.add('hidden'); this.portraitEnt = null; },
  showDayEnd(s) {
    $('dayend-title').textContent = s.title;
    $('dayend-text').textContent = s.text;
    $('dayend-stats').innerHTML = (s.stats || []).map((x) => `<li>${x}</li>`).join('');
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
  cv.addEventListener('pointermove', (e) => { const p = toWorld(e); Object.assign(G.mouse, p, { in: true }); });
  cv.addEventListener('pointerleave', () => { G.mouse.in = false; });
  cv.addEventListener('pointerdown', (e) => {
    if (G.mode !== 'play' || e.button !== 0) return;
    const p = toWorld(e);
    Object.assign(G.mouse, p, { in: true });
    const h = hitTest(p.wx, p.wy);
    if (h) { interact(h); return; }
    G.pending = null;
    const grid = G.room.grid, t = grid.nearest(p.wx, p.wy);
    G.player.walkTo(t.x, t.y);
    G.marker = { x: t.x, y: t.y, t: 0.6 };
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    G.keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (G.mode === 'dialog') {
      const n = parseInt(k, 10);
      if (n >= 1 && UI.choiceFns && UI.choiceFns[n - 1]) UI.choiceFns[n - 1]();
      if (k === 'escape') Dialog.end();
      return;
    }
    if (k === 'escape') {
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
    G.state.minutes += dt * (DAY_LEN / (Settings.dayMinutes * 60));
    if (G.state.minutes >= DAY_LEN) { G.state.minutes = DAY_LEN; endDay(); }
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
    ty = U.clamp(lowest - 455, 0, 250);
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
  if (wall.tiles) {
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
  // strop + světla
  Draw.box(c, 0, 0, W, 26, Draw.shade(wall.color, -0.12));
  for (let x = 160; x < W; x += 320) {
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
  const s = a.scale();
  c.save();
  c.globalAlpha = alpha;
  c.font = '600 15px "Segoe UI", system-ui, sans-serif';
  const lines = wrapText(c, text, 270);
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 24, h = lines.length * 20 + 16;
  const ax = a.x, ay = a.y - 140 * s;
  let bx = U.clamp(ax - w / 2, G.cam.x + 8, G.cam.x + VIEW_W - w - 8), by = Math.max(8, ay - h - 12);
  c.fillStyle = 'rgba(255,255,255,0.97)'; c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5;
  Draw.rr(c, bx, by, w, h, 10); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(ax - 8, by + h - 1); c.lineTo(ax + 8, by + h - 1); c.lineTo(ax, by + h + 11); c.closePath(); c.fill();
  c.fillStyle = '#1d1d1d'; c.textAlign = 'left'; c.textBaseline = 'top';
  lines.forEach((l, i) => c.fillText(l, bx + 12, by + 9 + i * 20));
  c.restore();
}

function drawNameTag(c, a) {
  const s = a.scale(), y = a.y - 136 * s;
  c.font = '600 12px "Segoe UI", system-ui, sans-serif';
  const w = c.measureText(a.name).width + 14;
  Draw.box(c, a.x - w / 2, y - 10, w, 20, 'rgba(15,18,24,0.7)', 10);
  Draw.text(c, a.name, a.x, y, 12, '#fff');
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

  // světlo podle denní doby
  const h = api.hour;
  if (h > 15) { c.fillStyle = `rgba(255,120,40,${Math.min(0.14, (h - 15) * 0.07)})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  const vg = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  c.fillStyle = vg; c.fillRect(0, 0, VIEW_W, VIEW_H);

  // tooltip u kurzoru
  if (hv && G.mode === 'play') {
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
//  Start
// ---------------------------------------------------------------------
function resize() {
  const k = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  $('stage').style.transform = `translate(-50%, -50%) scale(${k})`;
  const dpr = window.devicePixelRatio || 1;
  G.canvas.width = Math.round(VIEW_W * k * dpr);
  G.canvas.height = Math.round(VIEW_H * k * dpr);
  G.pxScale = G.canvas.width / VIEW_W;
}

function boot() {
  Settings.load();
  buildRooms();
  G.canvas = $('game');
  G.ctx = G.canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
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
    update(dt);
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', boot);
