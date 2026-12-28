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
  id: null, pc: null, obj: null, logged: false, win: null, folder: 'inbox', sel: -1, msg: '', compose: null, alert: null, pdf: null,
  open(id, obj) {
    const pc = D.pcs[id];
    if (!pc) { console.warn('Neznámý počítač', id); return; }
    this.user = U.val(pc.user, api) || 'Uživatel';
    Object.assign(this, { id, pc, obj, logged: !!G.state.flags['login_' + id], win: null, folder: 'inbox', sel: -1, msg: '', compose: null, alert: null, pdf: null, menu: false, _clk: null });
    if (pc.onOpen) pc.onOpen(api);
    G.mode = 'desktop';
    G.player.stop();
    G.bubbles.clear();
    $('desktop').classList.remove('hidden');
    this.render();
    Sound.sfx('liftButton');
  },
  close() {
    // pc.onClose(g, { stuck }): stuck = obrazovka aktualizace už visí na 99 %
    if (this.pc && this.pc.onClose && G.mode === 'desktop') this.pc.onClose(api, { stuck: this.scr === 'update' && this.updStuck() });
    $('desktop').classList.add('hidden');
    $('desktop').innerHTML = '';
    if (G.mode === 'desktop') { G.mode = 'play'; saveGame(true); }
  },
  list(key) { return U.val(this.pc[key], api) || []; },
  /** Esc: nejdřív zavře nabídku Start, pak otevřené PDF, pak odejde od počítače. */
  escape() { if (this.menu) { this.menu = false; this.render(); } else if (this.win === 'pdf') this.act('winclose'); else this.close(); },
  /** Hodiny vpravo dole – herní čas běží i u počítače. */
  clockHtml() { return `<b>${api.timeStr}</b><small>${esc(api.dayName || '')}</small>`; },
  /** Aktualizace (pc.screen === 'update'): flag upd_<id> = čas spuštění (Date.now); za UPDATE_MS doběhne na 99 % a zasekne se. */
  UPDATE_MS: 120000,
  updElapsed() { const s = G.state.flags['upd_' + this.id]; return typeof s === 'number' ? Date.now() - s : Infinity; },
  updStuck() { return this.updElapsed() >= this.UPDATE_MS; },
  updPct() { return Math.min(99, Math.floor(this.updElapsed() / this.UPDATE_MS * 99)); },
  updateHtml() {
    const stuck = this.updStuck(), p = this.updPct();
    return `<div class="dk-update${stuck ? ' stuck' : ''}">
      <div class="dk-upd-spin"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="dk-upd-title">${stuck ? 'Aktualizaci se nedaří dokončit' : 'Pracujeme na aktualizacích'}</div>
      <div class="dk-upd-pct"><b id="dk-upd-pct">${p}</b> % hotovo</div>
      <div class="dk-upd-bar"><i id="dk-upd-bar" style="width:${p}%"></i></div>
      <div class="dk-upd-note">${stuck ? 'Vracíme změny zpět. Nevypínejte počítač.' : 'Nevypínejte počítač. Může to chvíli trvat. Aktualizace 1 ze 147.'}</div>
      <button class="dk-link" data-dk="close">Odejít od počítače <span class="kbd-hint">(Esc)</span></button>
      <span class="dk-clock dk-clock-float">${this.clockHtml()}</span>
    </div>`;
  },
  tick() {
    if (this.scr === 'update') {
      const stuck = this.updStuck();
      if (stuck !== this._updStuck) return this.render();
      const p = this.updPct(), pe = $('dk-upd-pct'), be = $('dk-upd-bar');
      if (pe && pe.textContent !== String(p)) { pe.textContent = p; if (be) be.style.width = p + '%'; }
    }
    const t = api.timeStr + (api.dayName || '');
    if (t === this._clk) return;
    this._clk = t;
    document.querySelectorAll('#desktop .dk-clock').forEach((e) => { e.innerHTML = this.clockHtml(); });
  },

  // ---------------- vykreslení ----------------
  render() {
    const el = $('desktop'), pc = this.pc;
    // zvláštní obrazovka místo přihlášení i plochy (Frantův počítač se zaseknutou aktualizací)
    this.scr = pc.screen ? pc.screen(api) : null;
    if (this.scr === 'update') { this._updStuck = this.updStuck(); el.innerHTML = this.updateHtml(); return; }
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
        <span class="dk-task">${this.win ? esc({ outlook: 'Outlook', files: U.val(pc.filesLabel, api) || 'Dokumenty', trash: 'Koš', pdf: this.pdf ? this.pdf.title : '' }[this.win]) : ''}</span>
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
    if (this.win === 'pdf') return this.pdfWin();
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
  /** Čtečka PDF: stránky (HTML z dat) pod sebou na šedém pozadí, lišta s počtem stran a tlačítkem Tisk (když má PDF print). */
  pdfWin() {
    const p = this.pdf || { title: '', pages: [] }, n = p.pages.length;
    return `<div class="dk-win dk-pdf">
      <div class="dk-title"><span>📕 ${esc(p.title)} – ${esc(p.app || 'PDF Čtečka 6.0 (zkušební verze)')}</span><button data-dk="winclose">✕</button></div>
      <div class="dk-toolbar dk-pdf-bar"><span>📄 ${n} ${n >= 5 ? 'stran' : 'strany'}</span><span>🔍 100 %</span><span class="dk-spacer"></span>${p.print ? '<button class="dk-btn small" data-dk="pdfprint">🖨 Tisk</button>' : ''}</div>
      <div class="dk-pdf-view">${p.pages.map((pg, i) => `<div class="pdf-page">${pg}<div class="pdf-foot">— ${i + 1} / ${n} —</div></div>`).join('')}</div>
    </div>`;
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
          // čtečka PDF: { title, pages: [html], onOpen(g), note (okno se zprávou po zavření), print(g) → okno se zprávou }
          if (x.pdf) { this.pdf = U.val(x.pdf, api); this.win = 'pdf'; if (this.pdf.onOpen) this.pdf.onOpen(api); break; }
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
      case 'winclose': {
        const p = this.win === 'pdf' ? this.pdf : null;
        this.win = null; this.pdf = null;
        if (p && p.note) this.alert = U.val(p.note, api);
        break;
      }
      case 'pdfprint': if (this.pdf && this.pdf.print) this.alert = this.pdf.print(api); break;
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
  preload: ['img/plakat_arnold.jpg'].map((src) => Object.assign(new Image(), { src })),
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
    // plakát z Frantova šuplíku (img/plakat_arnold.jpg): kulturista, červenou fixou zakroužkovaný biceps a „(biceps)“ = heslo
    arnold: () => `<img src="img/plakat_arnold.jpg" class="poster-svg" alt="Plakát Adolf Schwarznegr: kulturista, biceps zakroužkovaný červenou fixou s nápisem (biceps)" draggable="false">`,
  },
};


// ---------------------------------------------------------------------
//  MINIHRA: DOJENÍ POROUCHANÉ KRÁVY (hlavní quest 4)
//  Kráva z boku, ze břicha vyjíždějí a zajíždějí 4 elektronická vemena. Klik na vysunuté vemeno přisaje pumpu.
//  Pumpování (klik na pumpu, tlačítko nebo mezerník) zvedá tlak, tlak sám klesá. Ručička musí 5 s držet v zeleném.
//  Malý tlak = přísavka odpadne, přetlak = vemeno zajede. Po 4 vemenech je kráva klidná. Dojí se nafta.
// ---------------------------------------------------------------------
const Milk = {
  W: 960, H: 540, GREEN: [55, 80], LOW: 18, MAX: 100, HOLD: 5,
  TEATS: [400, 446, 492, 538], BELLY: 338,
  open(onDone) {
    this.onDone = onDone;
    Object.assign(this, { att: -1, p: 0, hold: 0, grace: 0, pumpA: 0, msg: '', msgT: 0, won: 0, t: 0, last: 0, flow: 0, fuel: 0 });
    this.u = this.TEATS.map((x, i) => ({ x, ext: 0, out: i % 2 === 0, timer: 0.4 + i * 0.5, done: false, back: 0 }));
    G.mode = 'milk'; G.player.stop(); G.bubbles.clear();
    $('milk').classList.remove('hidden');
    this.cv = $('milk-canvas'); this.c = this.cv.getContext('2d');
    this.cv.onpointerdown = (e) => this.click(e);
    $('milk-pump').onclick = () => this.pump();
    this.help('Klikni na vysunuté vemeno a přisaj na něj pumpu.');
    this.raf = requestAnimationFrame((ts) => this.frame(ts));
  },
  close(won) {
    cancelAnimationFrame(this.raf);
    $('milk').classList.add('hidden');
    if (G.mode === 'milk') G.mode = 'play';
    if (won && this.onDone) this.onDone(api);
    else if (!won) UI.toast('Dojení přerušeno. Kráva řádí dál.');
  },
  help(t) { const e = $('milk-help'); if (e) e.textContent = t; },
  say(t) { this.msg = t; this.msgT = 2.2; },
  pump() {
    if (G.mode !== 'milk' || this.won) return;
    this.pumpA = 1; Sound.sfx('liftButton');
    if (this.att >= 0) this.p += 12;
    else this.say('Pumpa pumpuje naprázdno. Nejdřív ji přisaj na vemeno.');
  },
  click(e) {
    const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) * this.W / r.width, y = (e.clientY - r.top) * this.H / r.height;
    if (x > 60 && x < 200 && y > 300 && y < 500) return this.pump();
    if (this.won || this.att >= 0) return;
    const i = this.u.findIndex((q) => !q.done && Math.abs(x - q.x) < 20 && y > this.BELLY - 6 && y < this.BELLY + 14 + 70 * q.ext);
    if (i < 0) return;
    if (this.u[i].ext < 0.7) { this.say('Vemeno zajelo dřív, než jsi ho chytil.'); return; }
    this.att = i; this.p = 14; this.hold = 0; this.grace = 1.6;
    Sound.sfx('pickup');
    this.help('Pumpuj (klik na pumpu, tlačítko nebo mezerník) a drž ručičku v zeleném 5 sekund.');
  },
  drop(text, back) {
    const q = this.u[this.att];
    if (back) { q.back = 2.5; q.out = false; }
    this.att = -1; this.hold = 0; this.say(text); Sound.sfx('scanFail');
    this.help('Klikni na vysunuté vemeno a přisaj na něj pumpu.');
  },
  frame(ts) {
    if (G.mode !== 'milk') return;
    const dt = Math.min(0.05, this.last ? (ts - this.last) / 1000 : 0.016); this.last = ts; this.t += dt;
    this.step(dt); this.draw();
    this.raf = requestAnimationFrame((n) => this.frame(n));
  },
  step(dt) {
    this.pumpA = Math.max(0, this.pumpA - dt * 5); this.msgT = Math.max(0, this.msgT - dt);
    this.u.forEach((q, i) => {
      if (q.done) { q.ext += (0 - q.ext) * Math.min(1, dt * 6); return; }
      if (i === this.att) { q.ext += (1 - q.ext) * Math.min(1, dt * 8); return; }
      q.back = Math.max(0, q.back - dt); q.timer -= dt;
      if (q.timer <= 0 && !q.back) { q.out = !q.out; q.timer = q.out ? 1.3 + Math.random() * 1.2 : 0.7 + Math.random() * 1.1; }
      q.ext += ((q.out && !q.back ? 1 : 0) - q.ext) * Math.min(1, dt * 6);
    });
    this.flow = 0;
    if (this.won) { this.won += dt; if (this.won > 2.6) this.close(true); return; }
    if (this.att < 0) { this.p = Math.max(0, this.p - dt * 40); return; }
    this.grace -= dt;
    this.p -= (15 + Math.sin(this.t * 2.3) * 6) * dt;
    if (this.p > this.MAX) return this.drop('Přetlak! Vemeno zajelo zpátky do krávy.', true);
    if (this.p < this.LOW && this.grace <= 0) return this.drop('Tlak klesl. Přísavka odpadla.');
    this.p = Math.max(0, this.p);
    const green = this.p >= this.GREEN[0] && this.p <= this.GREEN[1];
    this.hold = green ? this.hold + dt / this.HOLD : Math.max(0, this.hold - dt / (this.HOLD * 2));
    if (green) { this.flow = 1; this.fuel = Math.min(1, this.fuel + dt / (this.HOLD * 4)); }
    if (this.hold >= 1) {
      this.u[this.att].done = true; this.att = -1; this.hold = 0;
      const n = this.u.filter((q) => q.done).length;
      Sound.sfx('scanOk');
      if (n >= 4) { this.won = 0.001; this.say('Kráva se uklidnila. Dojí naftu. Plný kanystr.'); this.help('Hotovo.'); }
      else { this.say(`Vemeno vydojeno ✔ (${n}/4)`); this.help('Klikni na další vysunuté vemeno.'); }
    }
  },
  draw() {
    const c = this.c, { W, H } = this, { box, ell, circ, line, text } = Draw, t = this.t, calm = this.won > 0;
    c.clearRect(0, 0, W, H);
    // sklad: zeď, regál v pozadí, betonová podlaha
    box(c, 0, 0, W, 380, '#5b636b'); box(c, 0, 380, W, H - 380, '#8a8f94');
    for (let i = 0; i < 6; i++) box(c, 20 + i * 160, 60, 8, 320, '#e67e22');
    for (let s = 0; s < 3; s++) box(c, 20, 120 + s * 90, W - 40, 8, '#d35400');
    for (let i = 0; i < 10; i++) box(c, 40 + i * 92, 80 + (i % 3) * 90, 60, 38, '#b08850', 3);
    box(c, 0, 376, W, 6, '#3d4247');
    // kráva z boku
    const sh = calm ? 0 : Math.sin(t * 31) * 2.5, cx = sh;
    ell(c, 460 + cx, 448, 300, 16, 'rgba(0,0,0,.25)');
    for (const lx of [270, 340, 580, 650]) box(c, lx - 13 + cx, 320, 26, 102, '#aab2b9', 4);
    box(c, 230 + cx, 418, 160, 26, '#4a4f55', 13); box(c, 540 + cx, 418, 160, 26, '#4a4f55', 13);
    box(c, 220 + cx, 150, 480, 185, '#fbfbfb', 44); c.strokeStyle = '#2b2b2b'; c.lineWidth = 3; c.beginPath(); c.roundRect(220 + cx, 150, 480, 185, 44); c.stroke();
    c.fillStyle = '#222'; c.beginPath(); c.ellipse(300 + cx, 210, 48, 30, 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(600 + cx, 260, 56, 34, -0.2, 0, Math.PI * 2); c.fill();
    text(c, 'KRÁVA-2', 460 + cx, 190, 22, '#2b2b2b', 'center', 800); text(c, 'Blostl Dynamics', 460 + cx, 214, 12, '#7f8c8d', 'center', 700);
    line(c, 260 + cx, 150, 260 + cx, 100, '#2b2b2b', 3); circ(c, 260 + cx, 96, 7, calm ? '#2ecc71' : (Math.floor(t * 6) % 2 ? '#e74c3c' : '#7b1d14'));
    c.strokeStyle = '#2b2b2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(222 + cx, 200); c.quadraticCurveTo(170 + cx, 230, 186 + cx, 300); c.stroke(); box(c, 178 + cx, 298, 16, 12, '#888', 2);
    box(c, 690 + cx, 110, 130, 110, '#fbfbfb', 26); c.strokeStyle = '#2b2b2b'; c.lineWidth = 3; c.beginPath(); c.roundRect(690 + cx, 110, 130, 110, 26); c.stroke();
    line(c, 712 + cx, 112, 700 + cx, 80, '#2b2b2b', 6); line(c, 796 + cx, 112, 808 + cx, 80, '#2b2b2b', 6);
    circ(c, 776 + cx, 150, 10, calm ? '#2ecc71' : (Math.floor(t * 8) % 2 ? '#ff3b2f' : '#ffb3ad'));
    box(c, 788 + cx, 176, 30, 28, '#f4b6c2', 8); circ(c, 798 + cx, 190, 3, '#7a3e4a'); circ(c, 810 + cx, 190, 3, '#7a3e4a');
    if (!calm) for (let i = 0; i < 3; i++) { const k = (t * 1.5 + i / 3) % 1; text(c, '!', 840 + cx + i * 10, 120 - k * 30, 18, `rgba(231,76,60,${1 - k})`, 'center', 900); }
    // poklop s vemeny
    box(c, 370 + cx, this.BELLY - 12, 200, 14, '#3d4247', 5);
    this.u.forEach((q, i) => {
      const x = q.x + cx, len = 70 * q.ext, top = this.BELLY;
      if (len > 2) {
        box(c, x - 10, top, 20, len, '#c9d1d8', 6);
        for (let k = 12; k < len - 6; k += 12) line(c, x - 10, top + k, x + 10, top + k, '#9aa3ad', 1.5);
        ell(c, x, top + len, 11, 9, '#f4b6c2');
      }
      circ(c, x, top - 5, 4, q.done ? '#2ecc71' : i === this.att ? '#3498db' : '#e74c3c');
    });
    // pumpa vlevo dole a hadice k přisátému vemenu a do kanystru
    const px = 130, py = 470, pa = this.pumpA;
    if (this.att >= 0) {
      const q = this.u[this.att], tx = q.x + cx, ty = this.BELLY + 70 * q.ext;
      box(c, tx - 13, ty - 4, 26, 18, '#2b2b2b', 6);
      c.strokeStyle = '#2b2b2b'; c.lineWidth = 6; c.beginPath(); c.moveTo(px + 22, py - 110); c.bezierCurveTo(px + 120, py - 40, tx - 80, ty + 120, tx, ty + 14); c.stroke();
      c.strokeStyle = this.flow ? '#d9a521' : '#555'; c.lineWidth = 6; c.beginPath(); c.moveTo(tx, ty + 14); c.bezierCurveTo(tx + 60, ty + 140, 760, 500, 830, 410); c.stroke();
      if (this.flow) for (let i = 0; i < 6; i++) { const k = (t * 0.8 + i / 6) % 1; const bx = tx + (830 - tx) * k, by = ty + 14 + (410 - ty - 14) * k + Math.sin(k * Math.PI) * 70; circ(c, bx, by, 4, '#f1c40f'); }
    }
    box(c, px - 26, py - 120, 52, 120, '#c0392b', 8); box(c, px - 26, py - 120, 52, 10, '#922b21', 4);
    const rod = 40 - pa * 30; line(c, px, py - 120, px, py - 120 - rod, '#9aa3ad', 6); box(c, px - 36, py - 128 - rod, 72, 12, '#2b2b2b', 5);
    text(c, 'PUMPA', px, py - 60, 12, '#fff', 'center', 800); text(c, '(klik)', px, py - 44, 10, 'rgba(255,255,255,.75)', 'center', 700);
    // kanystr s naftou
    const fx = 800, fy = 400;
    box(c, fx, fy, 110, 100, '#27ae60', 10); box(c, fx + 6, fy + 6 + 88 * (1 - this.fuel), 98, 88 * this.fuel, '#d9a521', 6);
    box(c, fx + 20, fy - 16, 26, 18, '#1e8449', 4); box(c, fx + 62, fy - 12, 34, 10, '#1e8449', 4);
    text(c, 'NAFTA', fx + 55, fy + 50, 16, '#fff', 'center', 900);
    // tlakoměr
    const gx = 120, gy = 150, R = 80, ang = (v) => Math.PI + (Math.max(0, Math.min(110, v)) / 110) * Math.PI;
    circ(c, gx, gy, R + 12, '#2b2f33'); circ(c, gx, gy, R + 6, '#ecf0f1');
    const zone = (a, b, col) => { c.strokeStyle = col; c.lineWidth = 14; c.beginPath(); c.arc(gx, gy, R - 6, ang(a), ang(b)); c.stroke(); };
    zone(0, this.LOW, '#e74c3c'); zone(this.LOW, this.GREEN[0], '#f1c40f'); zone(this.GREEN[0], this.GREEN[1], '#2ecc71'); zone(this.GREEN[1], 95, '#f1c40f'); zone(95, 110, '#e74c3c');
    const na = ang(this.p); line(c, gx, gy, gx + Math.cos(na) * (R - 10), gy + Math.sin(na) * (R - 10), '#2b2b2b', 4); circ(c, gx, gy, 7, '#2b2b2b');
    text(c, 'TLAK', gx, gy + 30, 14, '#2b2b2b', 'center', 800);
    // dojení: vemena a postup
    const done = this.u.filter((q) => q.done).length;
    box(c, W / 2 - 190, 14, 380, 54, 'rgba(0,0,0,.55)', 10);
    text(c, `Vemena: ${'✔'.repeat(done)}${'○'.repeat(4 - done)}`, W / 2, 32, 16, '#fff', 'center', 800);
    box(c, W / 2 - 150, 46, 300, 12, 'rgba(255,255,255,.2)', 6); box(c, W / 2 - 150, 46, 300 * Math.min(1, this.hold), 12, '#2ecc71', 6);
    if (this.msgT > 0) { const a = Math.min(1, this.msgT * 2); box(c, W / 2 - 230, 84, 460, 34, `rgba(20,24,30,${0.8 * a})`, 10); text(c, this.msg, W / 2, 101, 15, `rgba(255,255,255,${a})`, 'center', 700); }
  },
};

window.addEventListener('DOMContentLoaded', () => {
  $('desktop').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dk]');
    if (b) Desk.act(b.dataset.dk, b.dataset.k);
    else if (Desk.menu && !e.target.closest('.dk-menu')) { Desk.menu = false; Desk.render(); }
  });
});
