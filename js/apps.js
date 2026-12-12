'use strict';
// =====================================================================
//  APPS – okna nad hrou:
//   Rel  = evidence vztahů s NPC (otáčkoměry na 5stupňové škále)
//   Desk = monitor počítače přes celou obrazovku (přihlášení, plocha,
//          Outlook, Složka, Koš). Obsah počítačů je v data.js -> pcs.
// =====================================================================

// ---------------------------------------------------------------------
//  VZTAHY S NPC
// ---------------------------------------------------------------------
const Rel = {
  COLORS: ['', '#c0392b', '#e08e45', '#8d99a6', '#8bc34a', '#2e9e4f'],
  /** Otáčkoměr: půlkruh z pěti dílků a ručička na aktuálním stupni. */
  gauge(level) {
    const cx = 60, cy = 58, r = 46, pt = (deg, rad) => [cx + Math.cos(deg * Math.PI / 180) * rad, cy - Math.sin(deg * Math.PI / 180) * rad];
    let arcs = '';
    for (let i = 1; i <= 5; i++) {
      const a0 = 180 - (i - 1) * 36 - 1.5, a1 = 180 - i * 36 + 1.5;
      const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
      arcs += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${this.COLORS[i]}" stroke-width="${i === level ? 11 : 7}" fill="none" opacity="${i === level ? 1 : 0.45}"/>`;
    }
    let ticks = '';
    for (let i = 0; i <= 5; i++) { const [x0, y0] = pt(180 - i * 36, r - 9), [x1, y1] = pt(180 - i * 36, r - 14); ticks += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#56616d" stroke-width="1.5"/>`; }
    const [nx, ny] = pt(180 - (level - 0.5) * 36, r - 12);
    return `<svg viewBox="0 0 120 68" width="120" height="68">${arcs}${ticks}
      <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#1d2126" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="5" fill="#1d2126"/>
      <text x="${cx}" y="67" text-anchor="middle" font-size="9" fill="#56616d">${level} / 5</text></svg>`;
  },
  open() {
    G.mode = 'rel';
    G.player.stop();
    const ids = Object.keys(D.npcs).filter((id) => api.met(id));
    const rows = ids.map((id) => {
      const n = D.npcs[id], lv = api.rel(id);
      return `<div class="rel-row"><div class="rel-who"><b>${esc(n.name)}</b><small>${esc(n.role || '')}</small></div>
        <div class="rel-gauge">${this.gauge(lv)}</div>
        <div class="rel-level" style="color:${this.COLORS[lv]}">${REL_NAMES[lv]}</div></div>`;
    }).join('');
    $('rel-list').innerHTML = rows || '<div class="rel-empty">Zatím žádné záznamy. Subjekt dosud s nikým nepromluvil. (To je taky záznam.)</div>';
    const avg = ids.length ? (ids.reduce((sum, id) => sum + api.rel(id), 0) / ids.length).toFixed(1) : '–';
    $('rel-sum').textContent = `Evidovaných osob: ${ids.length} · průměrná oblíbenost: ${avg}`;
    $('rel').classList.remove('hidden');
  },
  close() { $('rel').classList.add('hidden'); if (G.mode === 'rel') G.mode = 'play'; },
};

// ---------------------------------------------------------------------
//  POČÍTAČ – monitor přes celou obrazovku
// ---------------------------------------------------------------------
const Desk = {
  id: null, pc: null, obj: null, logged: false, win: null, folder: 'inbox', sel: -1, msg: '', compose: null, alert: null,
  open(id, obj) {
    const pc = D.pcs[id];
    if (!pc) { console.warn('Neznámý počítač', id); return; }
    this.user = U.val(pc.user, api) || 'Uživatel';
    Object.assign(this, { id, pc, obj, logged: !!G.state.flags['login_' + id], win: null, folder: 'inbox', sel: -1, msg: '', compose: null, alert: null, menu: false, _clk: null });
    if (pc.onOpen) pc.onOpen(api);
    G.mode = 'desktop';
    G.player.stop();
    G.bubbles.clear();
    $('desktop').classList.remove('hidden');
    this.render();
    Sound.sfx('liftButton');
  },
  close() {
    $('desktop').classList.add('hidden');
    $('desktop').innerHTML = '';
    if (G.mode === 'desktop') { G.mode = 'play'; saveGame(true); }
  },
  list(key) { return U.val(this.pc[key], api) || []; },
  /** Esc: nejdřív zavře nabídku Start, pak odejde od počítače. */
  escape() { if (this.menu) { this.menu = false; this.render(); } else this.close(); },
  /** Hodiny vpravo dole – herní čas běží i u počítače. */
  clockHtml() { return `<b>${api.timeStr}</b><small>${esc(api.dayName || '')}</small>`; },
  tick() {
    const t = api.timeStr + (api.dayName || '');
    if (t === this._clk) return;
    this._clk = t;
    document.querySelectorAll('#desktop .dk-clock').forEach((e) => { e.innerHTML = this.clockHtml(); });
  },

  // ---------------- vykreslení ----------------
  render() {
    const el = $('desktop'), pc = this.pc;
    if (!this.logged) {
      const initials = (this.user || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      el.innerHTML = `<div class="dk-login">
        <div class="dk-avatar">${esc(initials)}</div>
        <div class="dk-user">${esc(this.user || 'Uživatel')}</div>
        ${pc.badge
          ? `<button class="dk-btn" data-dk="badge">🪪 Přiložit zaměstnaneckou kartu</button>`
          : `<input id="dk-pass" class="dk-input" type="password" placeholder="Heslo" autocomplete="off" spellcheck="false">
             <button class="dk-btn" data-dk="login">Přihlásit se</button>`}
        <div class="dk-msg">${esc(this.msg)}</div>
        ${pc.hint ? `<div class="dk-hint">Nápověda k heslu: ${esc(U.val(pc.hint, api))}</div>` : ''}
        <button class="dk-link" data-dk="close">Odejít od počítače <span class="kbd-hint">(Esc)</span></button>
        <div class="dk-brand"><i class="dk-logo"></i>CORPORA OS 7 „Synergie“ · build 1998.11</div>
        <span class="dk-clock dk-clock-float">${this.clockHtml()}</span>
      </div>`;
      const inp = $('dk-pass');
      if (inp) { setTimeout(() => inp.focus(), 30); inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') this.act('login'); if (e.key === 'Escape') this.close(); }; }
      return;
    }
    const icons = [
      { key: 'outlook', icon: '📧', label: 'Outlook' },
      { key: 'files', icon: '📁', label: U.val(pc.filesLabel, api) || 'Dokumenty' },
      { key: 'trash', icon: '🗑️', label: 'Koš' },
      ...(this.list('icons').filter((i) => !i.if || i.if(api)).map((i, n) => ({ key: 'x' + n, icon: i.icon, label: U.val(i.label, api), extra: i }))),
    ];
    this.icons = icons;
    el.innerHTML = `<div class="dk-desktop">
        <div class="dk-wall"><i class="dk-logo big"></i>CORPORA OS<small>${esc(U.val(pc.motto, api) || 'více za méně')}</small></div>
        <div class="dk-icons">${icons.map((i) => `<button class="dk-icon" data-dk="icon" data-k="${i.key}"><span>${i.icon}</span>${esc(i.label)}</button>`).join('')}</div>
        ${pc.virus ? this.virus() : ''}
        ${this.win ? this.window() : ''}
        ${this.compose ? this.composeBox() : ''}
        ${this.alert ? `<div class="dk-modal"><div class="dk-win dk-compose dk-alert">
          <div class="dk-title"><span>${esc(this.alert.title || 'Informace')}</span></div>
          <p>${esc(this.alert.text).replace(/\n/g, '<br>')}</p>
          <button class="dk-btn" data-dk="alertok">OK</button>
        </div></div>` : ''}
      </div>
      ${this.menu ? this.startMenu(icons) : ''}
      <div class="dk-taskbar">
        <button class="dk-start${this.menu ? ' on' : ''}" data-dk="start"><i class="dk-logo"></i>Start</button>
        <span class="dk-task">${this.win ? esc({ outlook: 'Outlook', files: U.val(pc.filesLabel, api) || 'Dokumenty', trash: 'Koš' }[this.win]) : ''}</span>
        <span class="dk-spacer"></span>
        <span class="dk-who">${esc(this.user || '')}</span>
        <button class="dk-tb" data-dk="close" title="Odejít od počítače (Esc)">⏏</button>
        <span class="dk-clock">${this.clockHtml()}</span>
      </div>`;
  },
  /** Nabídka Start: aplikace z plochy, nastavení (nepůjde) a odhlášení / odchod od počítače. */
  startMenu(icons) {
    const pc = this.pc;
    const initials = (this.user || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<div class="dk-menu">
      <div class="dk-menu-head"><div class="dk-avatar sm">${esc(initials)}</div><div><b>${esc(this.user || '')}</b><small>Corpora OS 7 · pracovní stanice</small></div></div>
      <div class="dk-menu-label">Aplikace</div>
      <div class="dk-menu-apps">${icons.map((i) => `<button class="dk-menu-item" data-dk="icon" data-k="${i.key}"><span>${i.icon}</span>${esc(i.label)}</button>`).join('')}</div>
      <div class="dk-menu-sep"></div>
      <button class="dk-menu-item muted" data-dk="settings"><span>⚙️</span>Nastavení<small>vyžaduje schválení IT</small></button>
      <button class="dk-menu-item muted" data-dk="help"><span>❓</span>Nápověda a podpora<small>linka 4711</small></button>
      <div class="dk-menu-foot">
        ${pc.stay ? '' : '<button class="dk-menu-act" data-dk="logout">🔒 Odhlásit</button>'}
        <button class="dk-menu-act power" data-dk="close">⏻ Vypnout a odejít <span class="kbd-hint">(Esc)</span></button>
      </div>
    </div>`;
  },
  /** Zavirovaná plocha: vyskakovací chyby a slečny, co se procházejí po liště. */
  virus() {
    const errs = [
      ['Chyba 0x0000BEER', 'Systém zjistil, že je pátek. Pokračovat?'],
      ['VYHRÁL JSTE!!!', 'Jste 1 000 000. návštěvník. Klikněte pro iPhone.'],
      ['Corpora OS', 'Soubor HORKE_FOTKY_2019.exe se nepodařilo smazat. Byl zkopírován 47×.'],
      ['Antivirus (zkušební verze)', 'Licence vypršela v roce 2011. Ochrana je nyní „na důvěru“.'],
    ];
    return `<div class="dk-virus">${errs.map(([t, m], i) => `<div class="dk-err" style="left:${18 + i * 14}%;top:${8 + (i % 2) * 22 + i * 6}%"><div class="dk-title"><span>⚠ ${esc(t)}</span><button tabindex="-1">✕</button></div><p>${esc(m)}</p></div>`).join('')}
      <div class="dk-walk"><span>💃</span><span>👙</span><span>💃</span></div></div>`;
  },
  window() {
    if (this.win === 'outlook') {
      const mails = this.list(this.folder === 'inbox' ? 'inbox' : 'sent');
      const m = mails[this.sel];
      return `<div class="dk-win dk-outlook">
        <div class="dk-title"><span>📧 Outlook – ${esc(this.user || '')}</span><button data-dk="winclose">✕</button></div>
        <div class="dk-toolbar"><button class="dk-btn small" data-dk="compose">✉ Napsat e-mail</button></div>
        <div class="dk-ol">
          <div class="dk-folders">
            <button class="${this.folder === 'inbox' ? 'on' : ''}" data-dk="folder" data-k="inbox">Doručená pošta (${this.list('inbox').length})</button>
            <button class="${this.folder === 'sent' ? 'on' : ''}" data-dk="folder" data-k="sent">Odeslaná pošta (${this.list('sent').length})</button>
          </div>
          <div class="dk-mails">${mails.map((x, i) => `<button class="dk-mail ${i === this.sel ? 'on' : ''}" data-dk="mail" data-k="${i}"><b>${esc(this.folder === 'inbox' ? x.from : 'Komu: ' + x.to)}</b><span>${esc(x.subj)}</span><small>${esc(x.time || '')}</small></button>`).join('') || '<div class="dk-empty">Složka je prázdná.</div>'}</div>
          <div class="dk-read">${m ? `<h4>${esc(m.subj)}</h4><div class="dk-meta">Od: ${esc(m.from || this.user)}<br>Komu: ${esc(m.to || this.user)}${m.time ? '<br>' + esc(m.time) : ''}</div><p>${esc(m.body).replace(/\n/g, '<br>')}</p>${m.att ? this.attHtml(m.att) : ''}` : '<div class="dk-empty">Vyberte zprávu.</div>'}</div>
        </div></div>`;
    }
    const items = this.list(this.win), f = items[this.sel];
    const title = this.win === 'files' ? '📁 ' + (U.val(this.pc.filesLabel, api) || 'Dokumenty') : '🗑️ Koš';
    return `<div class="dk-win dk-files">
      <div class="dk-title"><span>${esc(title)}</span><button data-dk="winclose">✕</button></div>
      <div class="dk-ol two">
        <div class="dk-mails">${items.map((x, i) => `<button class="dk-mail ${i === this.sel ? 'on' : ''}" data-dk="mail" data-k="${i}"><b>${x.icon || '📄'} ${esc(x.name)}</b><small>${esc(x.info || '')}</small></button>`).join('') || `<div class="dk-empty">${this.win === 'trash' ? 'Koš je prázdný. Podezřele prázdný.' : 'Složka je prázdná.'}</div>`}</div>
        <div class="dk-read">${f ? `<h4>${esc(f.name)}</h4><p>${esc(U.val(f.body, api) || '').replace(/\n/g, '<br>')}</p>` : '<div class="dk-empty">Vyberte soubor.</div>'}</div>
      </div></div>`;
  },
  /** Příloha e-mailu (D.attachments[id]): tlačítko, případně zámek „v karanténě“. */
  attHtml(id) {
    const at = D.attachments && D.attachments[id];
    if (!at) return '';
    const blocked = at.blocked ? at.blocked(api, this.id) : false;
    return `<div class="dk-att${blocked ? ' blocked' : ''}"><button class="dk-btn small" data-dk="att" data-k="${esc(id)}">📎 ${esc(at.name)}</button>${blocked ? `<span class="dk-att-lock">🔒 ${esc(at.blockedText || 'Zablokováno')}</span>` : ''}</div>`;
  },
  composeBox() {
    return `<div class="dk-modal"><div class="dk-win dk-compose">
      <div class="dk-title"><span>✉ Nová zpráva</span></div>
      <p>${esc(this.compose.note || 'Co chceš napsat?')}</p>
      ${this.compose.options.map((o, i) => `<button class="dk-btn wide" data-dk="send" data-k="${i}">${esc(U.val(o.text, api))}</button>`).join('')}
    </div></div>`;
  },

  // ---------------- akce ----------------
  act(a, k) {
    const pc = this.pc;
    if (a !== 'start') this.menu = false; // cokoli jiného nabídku Start zavře
    switch (a) {
      case 'close': return this.close();
      case 'badge':
        if (!api.has('badge')) { this.msg = 'Čtečka nenašla žádnou kartu. Bez karty nejste zaměstnanec. Bez zaměstnance není počítač.'; Sound.sfx('scanFail'); break; }
        this.logged = true; G.state.flags['login_' + this.id] = true; Sound.sfx('scanOk'); break;
      case 'login': {
        const v = ($('dk-pass') || {}).value || '';
        // canLogin(g): heslo platí, jen když ho hráč ve hře opravdu zjistil (jinak běžná chybová hláška)
        if (v === pc.password && (!pc.canLogin || pc.canLogin(api))) { this.logged = true; G.state.flags['login_' + this.id] = true; this.msg = ''; Sound.sfx('scanOk'); if (pc.onLogin) pc.onLogin(api); }
        else { this.tries = (this.tries || 0) + 1; this.msg = v ? `Nesprávné heslo. Pokus č. ${this.tries} byl nahlášen IT oddělení. IT oddělení hlášení nečte.` : 'Zadejte heslo. Prázdné heslo má jen ředitel.'; Sound.sfx('scanFail'); }
        break;
      }
      case 'logout': this.logged = false; G.state.flags['login_' + this.id] = false; this.win = null; this.msg = 'Byli jste odhlášeni.'; break;
      case 'start': this.menu = !this.menu; break;
      case 'settings': UI.toast('Nastavení: přístup odepřen. Žádost o změnu tapety vyřizuje IT do 30 pracovních dnů.'); break;
      case 'help': UI.toast('Nápověda: „Zkusili jste počítač restartovat?“ Pro další pomoc volejte linku 4711.'); break;
      case 'icon': {
        const ic = this.icons.find((i) => i.key === k);
        if (!ic) return;
        if (ic.extra) {
          const x = ic.extra;
          if (x.dialog) { const obj = this.obj; this.close(); Dialog.start(x.dialog[0], obj, x.dialog[1]); return; }
          // okno se zprávou: { title, text, then(g), close } – close zavře monitor dřív, než se zavolá then
          if (x.alert) { this.alert = U.val(x.alert, api); break; }
          if (x.do) x.do(api);
          break;
        }
        this.win = ic.key; this.sel = -1; this.folder = 'inbox';
        break;
      }
      case 'alertok': {
        const a = this.alert;
        this.alert = null;
        if (a && a.close) this.close();
        if (a && a.then) a.then(api);
        break;
      }
      case 'winclose': this.win = null; break;
      case 'folder': this.folder = k; this.sel = -1; break;
      // onRead(g) může vrátit { title, text } – zobrazí se jako okno se zprávou
      case 'mail': this.sel = +k; { const it = this.list(this.win === 'outlook' ? (this.folder === 'inbox' ? 'inbox' : 'sent') : this.win)[this.sel]; const r = it && it.onRead ? it.onRead(api) : null; if (r && r.text) this.alert = r; } break;
      case 'att': {
        const at = D.attachments && D.attachments[k];
        if (!at) break;
        if (at.blocked && at.blocked(api, this.id)) { this.alert = { title: 'Bezpečnostní systém Corpora', text: U.val(at.blockedMsg, api, this.id) || 'Příloha je zablokovaná.' }; Sound.sfx('scanFail'); break; }
        this.alert = at.open ? at.open(api) : { title: at.name, text: '' };
        break;
      }
      case 'compose': {
        const extra = this.list('compose').filter((o) => !o.if || o.if(api));
        this.compose = { options: [...extra, { text: 'Nechci nyní psát žádný e-mail' }] };
        break;
      }
      case 'send': {
        const o = this.compose.options[+k];
        this.compose = null;
        if (o && o.do) o.do(api);
        if (o && o.reply) UI.toast(U.val(o.reply, api));
        break;
      }
    }
    if (G.mode === 'desktop') this.render();
  },
};

// ---------------------------------------------------------------------
//  DETAIL PŘEDMĚTU – přes celou obrazovku, zavírá se křížkem (nebo Esc)
//  Předmět v data.js má detail: 'idPohledu'; pohledy jsou v Detail.views.
// ---------------------------------------------------------------------
const Detail = {
  open(id) {
    const it = D.items[id];
    const view = it && this.views[it.detail];
    if (!view) return;
    G.mode = 'detail';
    G.player.stop();
    $('detail-body').innerHTML = view(api);
    $('detail-title').textContent = it.name;
    $('detail').classList.remove('hidden');
  },
  close() { $('detail').classList.add('hidden'); if (G.mode === 'detail') G.mode = 'play'; },
  views: {
    // plakát Arnolda: kulturistická póza, červenou fixou zakroužkovaný biceps
    arnold: () => `<svg viewBox="0 0 600 820" class="poster-svg" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2b4a"/><stop offset="1" stop-color="#0c1220"/></linearGradient>
      <radialGradient id="spot" cx="0.5" cy="0.35" r="0.6"><stop offset="0" stop-color="#f6c66b" stop-opacity=".45"/><stop offset="1" stop-color="#f6c66b" stop-opacity="0"/></radialGradient></defs>
      <rect width="600" height="820" fill="url(#pbg)"/><rect width="600" height="820" fill="url(#spot)"/>
      <text x="300" y="78" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="64" fill="#f2c14e" letter-spacing="6">NO PAIN</text>
      <text x="300" y="138" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="64" fill="#f2c14e" letter-spacing="6">NO GAIN</text>
      <g fill="#c98a5e" stroke="#7a4a2c" stroke-width="3">
        <ellipse cx="300" cy="560" rx="70" ry="110"/>
        <path d="M205 330 Q300 280 395 330 L420 470 Q300 520 180 470 Z"/>
        <path d="M205 335 Q150 330 120 300 Q95 260 110 215 Q125 185 150 205 Q160 250 185 270 Q205 285 215 300 Z"/>
        <ellipse cx="128" cy="240" rx="38" ry="30"/>
        <path d="M395 335 Q450 330 480 300 Q505 260 490 215 Q475 185 450 205 Q440 250 415 270 Q395 285 385 300 Z"/>
        <ellipse cx="472" cy="240" rx="38" ry="30"/>
        <circle cx="112" cy="190" r="22"/><circle cx="488" cy="190" r="22"/>
        <rect x="272" y="262" width="56" height="44" rx="12"/>
        <ellipse cx="300" cy="225" rx="48" ry="56"/>
      </g>
      <path d="M252 205 Q300 160 348 205 Q340 180 300 172 Q260 180 252 205 Z" fill="#3b2414"/>
      <g stroke="#7a4a2c" stroke-width="3" fill="none"><path d="M280 220 h14 M306 220 h14"/><path d="M284 252 Q300 262 316 252"/><path d="M300 360 v90 M250 395 h100 M255 430 h90"/></g>
      <path d="M232 470 L300 500 L368 470 L380 640 L300 650 L220 640 Z" fill="#1d1d1d"/>
      <path d="M240 640 L232 800 L285 800 L300 660 L315 800 L368 800 L360 640 Z" fill="#c98a5e" stroke="#7a4a2c" stroke-width="3"/>
      <ellipse cx="472" cy="240" rx="72" ry="62" fill="none" stroke="#e11d1d" stroke-width="7" stroke-dasharray="380 30" transform="rotate(-12 472 240)"/>
      <path d="M520 300 q30 40 10 80" stroke="#e11d1d" stroke-width="6" fill="none"/>
      <text x="480" y="410" text-anchor="middle" font-family="Comic Sans MS, Segoe Print, cursive" font-size="34" fill="#e11d1d" transform="rotate(-8 480 410)">BICEPS!!!</text>
      <text x="300" y="790" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="40" fill="#fff" letter-spacing="10">ARNOLD</text>
    </svg>`,
  },
};

window.addEventListener('DOMContentLoaded', () => {
  $('desktop').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dk]');
    if (b) Desk.act(b.dataset.dk, b.dataset.k);
    else if (Desk.menu && !e.target.closest('.dk-menu')) { Desk.menu = false; Desk.render(); }
  });
});
