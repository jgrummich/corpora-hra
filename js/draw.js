'use strict';
// =====================================================================
//  DRAW – veškerá grafika se kreslí kódem (žádné obrázky / assety)
// =====================================================================

const Draw = (() => {
  // ---------- pomocné funkce ----------
  function parse(hex) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map((x) => x + x).join('');
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  }
  /** Ztmaví (amt < 0) nebo zesvětlí (amt > 0) barvu. */
  function shade(hex, amt) {
    if (!hex || hex[0] !== '#') return hex;
    let [r, g, b] = parse(hex);
    if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; } else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function mix(h1, h2, t) {
    const a = parse(h1), b = parse(h2);
    return `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
  }
  function box(c, x, y, w, h, fill, r = 0) {
    c.fillStyle = fill;
    if (r) { rr(c, x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h);
  }
  function ell(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
  function circ(c, x, y, r, fill) { ell(c, x, y, r, r, fill); }
  function line(c, x1, y1, x2, y2, color, w = 2) {
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function text(c, str, x, y, size = 14, color = '#222', align = 'center', weight = 600) {
    c.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }
  function shadow(c, x, y, w) { ell(c, x, y, w / 2, Math.max(4, w / 14), 'rgba(0,0,0,0.16)'); }

  // ---------- obloha za oknem podle herního času ----------
  function sky(hour) {
    const keys = [[8, '#bcd9f2', '#f3e2c4'], [11, '#7fb8ec', '#cfe6fa'], [14, '#73aee6', '#c9e2f8'], [16, '#e9a86b', '#f6d29a'], [17, '#c46b5a', '#f0a070']];
    let a = keys[0], b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) if (hour >= keys[i][0] && hour <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    const t = b[0] === a[0] ? 0 : U.clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
    return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
  }

  // ---------- obrazovky monitorů ----------
  function screen(c, x, y, w, h, mode, t) {
    const pal = { dos: '#07120a', bsod: '#1f5fbf', work: '#e3ecf6', code: '#1e1f24', design: '#fdfdfd', report: '#ffffff', off: '#15171a', solitaire: '#1f7a3a', boss: '#0f3d2e' };
    box(c, x, y, w, h, pal[mode] || pal.work);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (mode === 'bsod') {
      text(c, ':(', x + 12, y + 13, 15, '#fff', 'left', 700);
      for (let i = 0; i < 3; i++) box(c, x + 8, y + 24 + i * 5, w * (0.7 - i * 0.15), 2, 'rgba(255,255,255,.7)');
    } else if (mode === 'code') {
      const cols = ['#c678dd', '#61afef', '#98c379', '#e5c07b', '#abb2bf'];
      for (let i = 0; i < 6; i++) {
        const off = ((i * 7 + Math.floor(t * 2)) % 5) * 4;
        box(c, x + 5 + off, y + 4 + i * 6, 10 + ((i * 13) % 30), 2.5, cols[(i + Math.floor(t)) % cols.length]);
      }
    } else if (mode === 'design') {
      circ(c, x + w * 0.35, y + h * 0.5, h * 0.28, '#ff6f61');
      box(c, x + w * 0.55, y + h * 0.25, w * 0.3, h * 0.5, '#4fc3f7');
      box(c, x, y, w, 5, '#333');
    } else if (mode === 'report') {
      box(c, x, y, w, 6, '#2b579a');
      const hs = [0.35, 0.55, 0.45, 0.8];
      hs.forEach((v, i) => box(c, x + 8 + i * (w - 16) / 4, y + h - 4 - (h - 14) * v, (w - 16) / 4 - 4, (h - 14) * v, ['#4f81bd', '#c0504d', '#9bbb59', '#f79646'][i]));
    } else if (mode === 'solitaire') {
      for (let i = 0; i < 5; i++) box(c, x + 4 + i * (w - 8) / 5, y + 6 + (i % 2) * 6, (w - 8) / 5 - 3, h * 0.45, '#fff', 2);
    } else if (mode === 'boss') {
      // akciový graf jde nahoru
      c.strokeStyle = '#3ddc84'; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= 8; i++) { const px = x + 4 + i * (w - 8) / 8, py = y + h - 6 - (i / 8) * (h - 14) + Math.sin(i * 2.1 + t) * 3; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke();
    } else if (mode === 'dos') {
      text(c, 'C:\\>', x + 4, y + 8, 8, '#33ff66', 'left', 700);
      for (let i = 0; i < 3; i++) box(c, x + 4, y + 15 + i * 7, w * (0.4 + ((i * 3) % 4) * 0.12), 2.5, '#2bd457');
      if (Math.floor(t * 2) % 2) box(c, x + 4, y + h - 8, 5, 3, '#33ff66');
    } else if (mode !== 'off') {
      box(c, x, y, w, 6, '#2b579a');
      for (let i = 0; i < 4; i++) box(c, x + 6, y + 11 + i * 6, w * (0.75 - (i % 2) * 0.25), 2.5, '#9fb1c6');
    }
    c.restore();
    // odlesk
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 0.4, y); c.lineTo(x, y + h * 0.7); c.closePath(); c.fill();
  }

  function monitor(c, mx, sy, mode, t, scale = 1) {
    const w = 70 * scale, h = 44 * scale;
    box(c, mx - 4, sy - 16, 8, 16, '#30333a');
    ell(c, mx, sy, 15, 3.5, '#30333a');
    box(c, mx - w / 2 - 4, sy - 16 - h - 6, w + 8, h + 8, '#25282e', 4);
    screen(c, mx - w / 2, sy - 16 - h - 2, w, h, mode, t);
  }

  function mug(c, x, y, color = '#e9e9e9') {
    box(c, x - 5, y - 12, 10, 12, color, 2);
    c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.arc(x + 6, y - 6, 3.5, -Math.PI / 2, Math.PI / 2); c.stroke();
  }

  // =====================================================================
  //  PROPS – katalog nábytku a předmětů. Souřadnice objektu (x, y)
  //  jsou vždy STŘED SPODNÍ HRANY (kde objekt "stojí" na podlaze).
  //  w/h = velikost kresby, d = hloubka stopy, která blokuje chůzi.
  //  wall: true = visí na zdi (neblokuje, kreslí se za vším).
  // =====================================================================
  const WOOD = '#b98d5f';
  /** Kdy naposledy do regálu (id) narazila robotická kráva – regál se pak chvíli třese. */
  const BUMPS = {};
  /** Barel na vodu (19 l, stojí hrdlem nahoru); fill = 0–1 kolik vody v něm je. */
  function waterJug(c, x, y, fill) {
    c.fillStyle = 'rgba(170,210,240,.4)'; rr(c, x - 17, y - 52, 34, 52, 9); c.fill();
    if (fill > 0) { c.save(); rr(c, x - 17, y - 52, 34, 52, 9); c.clip(); box(c, x - 17, y - 52 * fill, 34, 52 * fill, 'rgba(60,140,220,.7)'); c.restore(); }
    c.strokeStyle = 'rgba(80,130,170,.6)'; c.lineWidth = 1.5; rr(c, x - 17, y - 52, 34, 52, 9); c.stroke();
    box(c, x - 17, y - 34, 34, 2, 'rgba(255,255,255,.35)');
    box(c, x - 6, y - 62, 12, 11, 'rgba(170,210,240,.6)', 2); box(c, x - 7, y - 66, 14, 5, '#2e86de', 2);
  }
  /** Porouchaná kráva (mode 'rogue'): běhá sem a tam mezi x1 a x2, na koncích dupe a vrhá se po vyděšených kravách. */
  function rogueCow(o, t) {
    const run = o.run || 3.2, stop = o.stop || 1.8, P = 2 * (run + stop), T = t + (o.phase || 0), u = ((T % P) + P) % P;
    const ease = (k) => k * k * (3 - 2 * k);
    let x, dir, state = 'walk', k = 0;
    if (u < stop) { x = o.x1; dir = -1; state = 'rage'; k = u / stop; }
    else if (u < stop + run) { x = o.x1 + (o.x2 - o.x1) * ease((u - stop) / run); dir = 1; }
    else if (u < 2 * stop + run) { x = o.x2; dir = 1; state = 'rage'; k = (u - stop - run) / stop; }
    else { x = o.x2 + (o.x1 - o.x2) * ease((u - 2 * stop - run) / run); dir = -1; }
    if (state === 'rage') x += dir * Math.sin(k * Math.PI) * 44; // výpad proti vyděšené krávě
    return { x, y: o.y, dir, state, tip: 0, carry: false, fast: state === 'walk',
      jolt: state === 'rage' ? Math.sin(t * 38) * 0.05 : 0, led: Math.floor(t * 8) % 2 ? '#ff2d2d' : '#5a1a14' };
  }
  /** Vyděšená kráva (mode 'scared'): krčí se u x1 a couvá, když se porouchaná kráva (o.rogue) přiblíží. */
  function scaredCow(o, t) {
    const r = rogueCow(o.rogue, t), away = Math.sign(o.x1 - r.x) || 1;
    const threat = Math.max(0, 1 - Math.abs(r.x - o.x1) / (o.fear || 340));
    const x = o.x1 + away * 80 * threat;
    return { x, y: o.y, dir: r.x > x ? 1 : -1, state: threat > 0.3 ? 'flee' : 'cower', tip: 0, carry: false,
      jolt: Math.sin(t * 31 + o.x1) * (0.015 + 0.05 * threat), led: threat > 0.3 ? '#f39c12' : '#3ddc84' };
  }
  const PROPS = {
    desk: {
      w: 170, h: 112, d: 40,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, fh = 44, th = 30, L = x - w / 2, top = y - fh - th;
        const wood = o.color || WOOD;
        box(c, L + 8, y - fh, 7, fh, '#4a4f57'); box(c, x + w / 2 - 15, y - fh, 7, fh, '#4a4f57');
        box(c, L + 16, y - fh, w - 32, fh - 14, shade(wood, -0.3));
        box(c, L, top, w, th, wood, 3);
        box(c, L, y - fh - 4, w, 7, shade(wood, -0.18), 2);
        const sy = top + 17;
        const n = o.monitors ?? 1, mode = U.val(o.screen, g) || 'work';
        if (o.crt) {
          // starý CRT monitor s velkou "zadnicí"
          const mx = x + (o.monOffset || 0);
          box(c, mx - 34, sy - 8, 68, 8, '#cfc6a8', 2);
          box(c, mx - 30, sy - 58, 60, 50, '#ddd3b3', 5);
          box(c, mx - 40, sy - 66, 80, 60, '#e8dfc0', 6);
          screen(c, mx - 32, sy - 60, 64, 46, mode, t);
          box(c, mx + 26, sy - 14, 6, 4, '#3ddc84', 1);
        } else for (let i = 0; i < n; i++) monitor(c, x + (i - (n - 1) / 2) * 76 + (o.monOffset || 0), sy, Array.isArray(mode) ? mode[i] : mode, t + i);
        if (n) box(c, x - 22 + (o.monOffset || 0), sy + 3, 44, 7, '#dcdcdc', 2);
        // nalepený lísteček na rohu monitoru
        if (U.val(o.postit, g)) {
          c.save(); c.translate(x + 26, sy - 46); c.rotate(0.14);
          box(c, -11, -10, 22, 20, '#ffe14d', 1);
          line(c, -7, -4, 7, -4, '#5d4a00', 1); line(c, -7, 0, 6, 0, '#5d4a00', 1); line(c, -7, 4, 3, 4, '#5d4a00', 1);
          c.restore();
        }
        if (U.val(o.mug, g)) mug(c, L + w - 22, sy + 8, typeof o.mug === 'string' ? o.mug : '#f2f2f2');
        if (o.papers) { box(c, L + 12, sy - 2, 26, 9, '#fafafa', 1); box(c, L + 15, sy - 5, 26, 9, '#eeeeee', 1); }
        if (o.lamp) { line(c, L + 30, sy, L + 38, sy - 34, '#444', 3); line(c, L + 38, sy - 34, L + 52, sy - 30, '#444', 3); ell(c, L + 54, sy - 28, 9, 5, '#f2c14e'); }
        if (o.toy) { circ(c, L + w - 40, sy - 4, 7, '#ff6f61'); circ(c, L + w - 40, sy - 13, 5, '#ffd166'); }
      },
    },
    bigdesk: {
      w: 290, h: 118, d: 62,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, fh = 48, th = 40, L = x - w / 2, top = y - fh - th;
        box(c, L + 6, y - fh, w - 12, fh, '#5b3a24', 3);
        for (let i = 0; i < 3; i++) box(c, L + 20 + i * ((w - 40) / 3), y - fh + 8, (w - 40) / 3 - 10, fh - 16, '#6b4630', 3);
        box(c, L, top, w, th, '#7a4f33', 4);
        box(c, L, y - fh - 5, w, 8, '#5f3c27', 2);
        monitor(c, x - 50, top + 22, U.val(o.screen, g) || 'boss', t, 1.1);
        // jmenovka
        box(c, x + 40, top + 16, 70, 14, '#d4af37', 2);
        text(c, o.plate || 'ŘEDITEL', x + 75, top + 23, 9, '#3a2a10', 'center', 800);
        mug(c, x + 128, top + 30, '#d4af37');
      },
    },
    chair: {
      w: 48, h: 76, d: 16,
      draw(c, o) {
        const { x, y } = o, col = o.color || '#2f3540';
        line(c, x, y - 6, x, y - 30, '#555', 4);
        line(c, x - 16, y - 2, x + 16, y - 2, '#555', 3);
        circ(c, x - 16, y - 2, 3, '#222'); circ(c, x + 16, y - 2, 3, '#222');
        box(c, x - 22, y - 38, 44, 10, shade(col, -0.2), 4);
        box(c, x - 19, y - 76, 38, 40, col, 8);
      },
    },
    stool: {
      w: 40, h: 60, d: 14,
      draw(c, o) {
        const { x, y } = o, col = o.color || '#e07a5f';
        line(c, x - 12, y, x - 9, y - 40, '#666', 3); line(c, x + 12, y, x + 9, y - 40, '#666', 3);
        box(c, x - 16, y - 46, 32, 8, col, 3);
        box(c, x - 14, y - 66, 28, 22, shade(col, -0.1), 6);
      },
    },
    plant: {
      w: 60, h: 125, d: 22,
      draw(c, o, t, g) {
        const { x, y } = o, big = o.big ? 1.3 : 1;
        const wilted = U.val(o.wilted, g);
        shadow(c, x, y, 46);
        c.fillStyle = '#c0663d'; c.beginPath(); c.moveTo(x - 20, y - 40); c.lineTo(x + 20, y - 40); c.lineTo(x + 15, y); c.lineTo(x - 15, y); c.closePath(); c.fill();
        box(c, x - 22, y - 44, 44, 8, '#a5532f', 2);
        const leaf = wilted ? '#8a8f3c' : '#3f8f4a', leaf2 = wilted ? '#9b9a4a' : '#55a85f';
        const sway = Math.sin(t * 1.3 + x) * 2;
        const L = [[-18, -70, 14, 30, -0.5], [16, -72, 13, 30, 0.5], [0, -95, 13, 36, 0], [-10, -105, 11, 28, -0.3], [12, -100, 11, 26, 0.35]];
        L.forEach(([lx, ly, rx, ry, rot], i) => {
          c.save(); c.translate(x + lx * big + sway * (i % 2 ? 1 : -1), y + (ly + (wilted ? 18 : 0)) * big);
          c.rotate(rot + (wilted ? (lx < 0 ? -0.6 : 0.6) : 0));
          ell(c, 0, 0, rx * big, ry * big, i % 2 ? leaf : leaf2); c.restore();
        });
      },
    },
    flipchart: {
      w: 100, h: 178, d: 18,
      draw(c, o, t, g) {
        const { x, y } = o;
        line(c, x - 30, y, x - 20, y - 150, '#777', 4); line(c, x + 30, y, x + 20, y - 150, '#777', 4); line(c, x, y - 4, x, y - 150, '#666', 3);
        box(c, x - 44, y - 175, 88, 112, '#fbfbf8', 2);
        box(c, x - 46, y - 178, 92, 8, '#555', 2);
        const lines = U.val(o.lines, g) || [];
        lines.forEach((ln, i) => text(c, ln, x - 38, y - 158 + i * 15, 10, ['#1f5fbf', '#c0392b', '#27ae60', '#8e44ad'][i % 4], 'left', 700));
        if (o.chart) { c.strokeStyle = '#c0392b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 30, y - 74); c.lineTo(x - 10, y - 84); c.lineTo(x + 6, y - 80); c.lineTo(x + 30, y - 104); c.stroke(); }
      },
    },
    printer: {
      w: 96, h: 100, d: 40,
      draw(c, o, t, g) {
        const { x, y } = o;
        box(c, x - 40, y - 46, 80, 46, '#8d939b', 3);
        box(c, x - 36, y - 40, 72, 14, '#7a8088', 2); box(c, x - 36, y - 22, 72, 14, '#7a8088', 2);
        box(c, x - 46, y - 92, 92, 46, '#e8e9eb', 6);
        box(c, x - 46, y - 100, 92, 14, '#d4d6d9', 4);
        box(c, x - 30, y - 70, 60, 8, '#2b2b2b', 2);
        const jam = U.val(o.jam, g);
        const blink = jam && Math.floor(t * 3) % 2 === 0;
        circ(c, x + 34, y - 80, 4, jam ? (blink ? '#ff3b30' : '#661712') : '#3ddc84');
        if (jam) { box(c, x - 18, y - 74, 30, 12, '#fff', 1); c.save(); c.translate(x - 2, y - 72); c.rotate(-0.3); box(c, -10, -10, 22, 12, '#f8f8f8', 1); c.restore(); }
        if (U.val(o.paperOut, g)) box(c, x - 22, y - 66, 44, 8, '#ffffff', 1);
      },
    },
    cooler: {
      w: 48, h: 134, d: 24,
      draw(c, o, t, g) {
        const { x, y } = o;
        shadow(c, x, y, 44);
        box(c, x - 20, y - 86, 40, 86, '#e9ecef', 4);
        box(c, x - 12, y - 66, 24, 10, '#c7ccd2', 2);
        circ(c, x - 5, y - 61, 2.5, '#2e86de'); circ(c, x + 5, y - 61, 2.5, '#e74c3c');
        const empty = U.val(o.empty, g); // došel barel
        c.fillStyle = empty ? 'rgba(215,232,245,0.45)' : 'rgba(120,190,255,0.75)'; rr(c, x - 16, y - 132, 32, 46, 10); c.fill();
        box(c, x - 16, y - 112, 32, 3, 'rgba(255,255,255,.5)');
      },
    },
    bookshelf: {
      w: 132, h: 192, d: 26,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, col = o.color || '#8b5e3c';
        box(c, L, y - 190, w, 190, col, 3);
        const books = ['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#16a085', '#d35400', '#34495e'];
        for (let s = 0; s < 4; s++) {
          const sy = y - 180 + s * 45;
          box(c, L + 6, sy, w - 12, 38, shade(col, -0.35));
          let bx = L + 9;
          for (let i = 0; bx < L + w - 18; i++) {
            const bw = 7 + ((i * 7 + s * 3) % 6), bh = 26 + ((i * 5 + s) % 10);
            if ((i + s) % 7 === 3) { bx += 10; continue; }
            box(c, bx, sy + 38 - bh, bw, bh, books[(i + s * 3) % books.length], 1);
            bx += bw + 1;
          }
          box(c, L + 4, sy + 38, w - 8, 5, shade(col, 0.1));
        }
      },
    },
    sofa: {
      w: 220, h: 90, d: 50,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, col = o.color || '#4a6fa5';
        shadow(c, x, y, w);
        box(c, L + 10, y - 86, w - 20, 50, shade(col, -0.1), 14);
        box(c, L + 18, y - 48, w - 36, 34, col, 8);
        box(c, L, y - 62, 30, 58, shade(col, -0.2), 10); box(c, x + w / 2 - 30, y - 62, 30, 58, shade(col, -0.2), 10);
        box(c, L + 10, y - 8, 8, 8, '#333'); box(c, x + w / 2 - 18, y - 8, 8, 8, '#333');
        box(c, x - 40, y - 70, 34, 24, '#f2c14e', 8);
      },
    },
    counter: {
      w: 420, h: 98, d: 50,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        // horní skříňky na zdi
        if (o.upper !== false) {
          box(c, L + 10, y - 245, w - 20, 70, '#e8e2d6', 3);
          for (let i = 0; i < Math.floor((w - 20) / 70); i++) { box(c, L + 14 + i * 70, y - 241, 64, 62, '#f3eee5', 3); box(c, L + 40 + i * 70, y - 200, 12, 4, '#888', 2); }
        }
        box(c, L, y - 70, w, 70, '#e8e2d6', 3);
        const n = Math.floor(w / 70);
        for (let i = 0; i < n; i++) { box(c, L + 5 + i * (w / n), y - 62, w / n - 10, 54, '#f3eee5', 3); box(c, L + w / n / 2 - 8 + i * (w / n), y - 54, 16, 4, '#888', 2); }
        box(c, L - 4, y - 84, w + 8, 16, '#5d6670', 3);
        if (o.sink) {
          box(c, x - 40, y - 82, 70, 8, '#aab3bc', 3);
          line(c, x - 5, y - 82, x - 5, y - 104, '#9aa3ad', 4); line(c, x - 5, y - 104, x + 10, y - 104, '#9aa3ad', 4);
          // hrnky ve dřezu
          mug(c, x - 25, y - 82, '#d9534f'); mug(c, x + 15, y - 82, '#5bc0de');
        }
        if (o.microwave) {
          const mx = L + w - 80;
          box(c, mx - 40, y - 132, 80, 48, '#2f3338', 4); box(c, mx - 34, y - 126, 50, 36, '#111', 3); box(c, mx + 22, y - 124, 12, 30, '#555', 2);
          const tt = Math.floor(t) % 60; text(c, `0:${U.pad2(59 - tt)}`, mx + 28, y - 110, 7, '#3ddc84');
        }
        if (o.kettle) { box(c, L + 50, y - 112, 26, 28, '#c0392b', 8); box(c, L + 46, y - 116, 34, 6, '#922', 3); }
      },
    },
    coffee: {
      w: 80, h: 156, d: 38,
      draw(c, o, t, g) {
        const { x, y } = o;
        shadow(c, x, y, 70);
        box(c, x - 36, y - 156, 72, 156, '#2d2f33', 6);
        box(c, x - 30, y - 146, 60, 40, '#151618', 4);
        text(c, 'KAFE', x, y - 136, 11, '#f2c14e', 'center', 800);
        const state = U.val(o.display, g) || 'Vyberte nápoj';
        text(c, state, x, y - 118, 7, '#3ddc84');
        for (let i = 0; i < 3; i++) circ(c, x - 18 + i * 18, y - 94, 5, ['#8b5a2b', '#c69c6d', '#f5e6c8'][i]);
        box(c, x - 22, y - 78, 44, 44, '#101112', 4);
        box(c, x - 18, y - 40, 36, 4, '#777', 1);
        if (U.val(o.brewing, g)) { mug(c, x, y - 40, '#fff'); box(c, x - 1, y - 72, 2, 20, '#6f4e37'); }
        box(c, x - 36, y - 20, 72, 6, '#1d1e21');
      },
    },
    fridge: {
      w: 88, h: 178, d: 46,
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 80);
        if (o.beer) { // prosklená lednice narvaná pivem (údržba)
          box(c, x - 42, y - 178, 84, 178, '#d9dde1', 8);
          box(c, x - 36, y - 170, 72, 146, '#1d3442', 4);
          box(c, x - 36, y - 170, 72, 146, 'rgba(160,220,255,.12)', 4);
          for (let s = 0; s < 4; s++) {
            const sy = y - 168 + s * 36;
            for (let i = 0; i < 6; i++) {
              const bx = x - 31 + i * 11, col = (i + s) % 4 === 1 ? '#2e5e2a' : '#6b4a1a';
              box(c, bx, sy + 8, 8, 22, col, 2); box(c, bx + 2, sy + 2, 4, 7, col, 1); box(c, bx, sy + 16, 8, 6, '#f5e6c8', 1);
            }
            box(c, x - 35, sy + 30, 70, 3, '#9fb3c0');
          }
          line(c, x - 26, y - 164, x - 12, y - 30, 'rgba(255,255,255,.16)', 7);
          box(c, x + 30, y - 128, 4, 46, '#aab0b7', 2);
          box(c, x - 36, y - 20, 72, 13, '#c0392b', 2); text(c, o.label || 'PIVO', x, y - 13, 8, '#fff', 'center', 800);
          return;
        }
        box(c, x - 42, y - 178, 84, 178, '#e9edf0', 8);
        box(c, x - 42, y - 120, 84, 3, '#c7ccd2');
        box(c, x + 28, y - 165, 5, 34, '#aab0b7', 2); box(c, x + 28, y - 108, 5, 48, '#aab0b7', 2);
        // lístečky na lednici
        box(c, x - 30, y - 165, 24, 22, '#fff59d', 1); box(c, x - 26, y - 100, 30, 24, '#ffccbc', 1);
        text(c, 'MOJE!', x - 11, y - 88, 7, '#c0392b', 'center', 800);
        circ(c, x - 18, y - 166, 3, '#e74c3c');
      },
    },
    dishwasher: {
      w: 76, h: 98, d: 50,
      draw(c, o, t, g) {
        const { x, y } = o;
        box(c, x - 38, y - 70, 76, 70, '#c9ced4', 3);
        box(c, x - 34, y - 64, 68, 10, '#aab0b7', 2);
        box(c, x - 20, y - 50, 40, 4, '#777', 2);
        box(c, x - 40, y - 84, 80, 16, '#5d6670', 3);
        circ(c, x + 24, y - 59, 2.5, U.val(o.open, g) ? '#3ddc84' : '#f39c12');
      },
    },
    table: {
      w: 180, h: 78, d: 54,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w * 0.9);
        box(c, L + 14, y - 46, 8, 46, '#555'); box(c, x + w / 2 - 22, y - 46, 8, 46, '#555');
        box(c, L, y - 76, w, 34, o.color || '#f0f0f0', 4);
        box(c, L, y - 46, w, 6, '#cfcfcf', 2);
        if (o.fruit) { ell(c, x, y - 62, 24, 8, '#d9d9d9'); circ(c, x - 8, y - 66, 6, '#e74c3c'); circ(c, x + 4, y - 67, 6, '#f1c40f'); circ(c, x + 12, y - 64, 5, '#27ae60'); }
        if (o.laptop) { box(c, x + 30, y - 70, 40, 4, '#888'); c.fillStyle = '#666'; c.beginPath(); c.moveTo(x + 32, y - 70); c.lineTo(x + 36, y - 96); c.lineTo(x + 74, y - 96); c.lineTo(x + 70, y - 70); c.fill(); }
        // o.diners: talíř před každým, kdo u stolu sedí z profilu (oběd v kantýně)
        if (o.diners && typeof G !== 'undefined' && G.room) {
          for (const a of [...Object.values(G.npcs), G.player]) {
            if (a.room !== G.room.id || a.sit !== 'side' || Math.abs(a.y - o.y) > 8 || Math.abs(a.x - o.x) > w) continue;
            const px = a.x + a.facing * 56;
            ell(c, px, y - 76, 17, 5, '#f4f4f4'); ell(c, px, y - 78, 9, 3, a.eat ? '#a0522d' : '#d0d0d0');
          }
        }
      },
    },
    // židle z profilu (ke stolu v kantýně); flip = opěradlo vpravo
    sidechair: {
      w: 44, h: 84, d: 10,
      draw(c, o) {
        const { x, y } = o, f = o.flip ? -1 : 1, col = o.color || '#b5651d';
        line(c, x - 14 * f, y - 38, x - 14 * f, y, '#555', 3); line(c, x + 14 * f, y - 38, x + 14 * f, y, '#555', 3);
        box(c, x - 18, y - 44, 36, 7, col, 3);
        box(c, f > 0 ? x - 20 : x + 14, y - 84, 6, 46, shade(col, -0.15), 3);
      },
    },
    // výdejní pult kantýny: nerez, gastronádoby, sklo proti kýchání, lišta na tácy
    counter: {
      w: 400, h: 140, d: 18,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, L = x - w / 2, closed = U.val(o.closed, g);
        box(c, L, y - 76, w, 76, '#aeb6bd', 3);
        for (let i = 1; i < 4; i++) line(c, L + i * (w / 4), y - 72, L + i * (w / 4), y - 4, '#99a1a8', 2);
        box(c, L - 8, y - 84, w + 16, 10, '#dfe4e8', 2);
        const food = ['#8b4513', '#f3e3b5', '#fafafa', '#6ab04c', '#c0392b'], fw = (w - 44) / 5;
        for (let i = 0; i < 5; i++) { const fx = L + 22 + i * fw; box(c, fx, y - 92, fw - 8, 10, '#c9ced3', 2); if (!closed) box(c, fx + 3, y - 94, fw - 14, 5, food[i], 2); }
        box(c, L + 10, y - 140, w - 20, 46, 'rgba(200,230,245,0.25)', 3);
        line(c, L + 10, y - 140, x + w / 2 - 10, y - 140, '#dfe4e8', 3);
        line(c, L + 14, y - 140, L + 14, y - 92, '#c9ced3', 2); line(c, x + w / 2 - 14, y - 140, x + w / 2 - 14, y - 92, '#c9ced3', 2);
        for (const ry of [y - 52, y - 40]) line(c, L - 14, ry, x + w / 2 + 14, ry, '#d0d5da', 3);
        if (o.menu) { box(c, L + 24, y - 70, 150, 16, '#2c3e50', 3); text(c, closed ? 'ZAVŘENO' : U.val(o.menu, g), L + 99, y - 62, 9, closed ? '#ff6b4a' : '#f2c14e', 'center', 700); }
      },
    },
    // stolní fotbálek – benefit z inzerátu
    foosball: {
      w: 210, h: 110, d: 50,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w * 0.9);
        for (const lx of [L + 14, x + w / 2 - 22]) box(c, lx, y - 44, 8, 44, '#2b2b2b');
        box(c, L, y - 84, w, 42, '#6b4226', 4);
        box(c, L + 8, y - 90, w - 16, 10, '#2e8b57', 2);
        box(c, L + 8, y - 90, w - 16, 2, '#f4f4f4');
        box(c, L - 4, y - 74, 10, 18, '#222', 2); box(c, x + w / 2 - 6, y - 74, 10, 18, '#222', 2);
        for (let i = 0; i < 6; i++) {
          const rx = L + 26 + i * ((w - 52) / 5), col = i % 2 ? '#c0392b' : '#1f5fbf';
          box(c, rx - 3, y - 104, 6, 15, col, 2); circ(c, rx, y - 108, 4, col);
          line(c, rx, y - 58, rx, y - 46, '#bfc4c9', 3);
          box(c, rx - 4, y - 48, 8, 12, '#111', 3);
        }
        text(c, 'BENEFIT', x, y - 68, 10, '#e8d9a8', 'center', 800);
      },
    },
    reception: {
      w: 290, h: 114, d: 56,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        box(c, L, y - 92, w, 92, '#f5f5f5', 6);
        box(c, L, y - 104, w, 16, '#2c3e50', 4);
        box(c, L + 20, y - 76, w - 40, 54, '#e8ebee', 4);
        // logo firmy
        circ(c, x - 50, y - 50, 14, '#e67e22'); circ(c, x - 50, y - 50, 7, '#f5f5f5');
        text(c, o.logo || 'CORPORA a.s.', x + 15, y - 50, 16, '#2c3e50', 'center', 800);
        box(c, L + 30, y - 128, 50, 24, '#25282e', 3); screen(c, L + 33, y - 125, 44, 18, 'work', t);
        ell(c, x + w / 2 - 40, y - 108, 12, 4, '#ddd'); circ(c, x + w / 2 - 40, y - 118, 8, '#f39c12'); // zvoneček
      },
    },
    bench: {
      w: 150, h: 58, d: 26,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L + 8, y - 30, 6, 30, '#444'); box(c, x + w / 2 - 14, y - 30, 6, 30, '#444');
        box(c, L, y - 38, w, 12, '#8b5e3c', 3); box(c, L, y - 58, w, 10, '#8b5e3c', 3);
      },
    },
    bin: {
      w: 32, h: 40, d: 14,
      draw(c, o) {
        const { x, y } = o;
        c.fillStyle = '#5d6670'; c.beginPath(); c.moveTo(x - 14, y - 38); c.lineTo(x + 14, y - 38); c.lineTo(x + 11, y); c.lineTo(x - 11, y); c.closePath(); c.fill();
        box(c, x - 6, y - 44, 10, 8, '#fafafa', 1);
      },
    },
    server: {
      w: 70, h: 170, d: 34,
      draw(c, o, t) {
        const { x, y } = o;
        shadow(c, x, y, 64);
        box(c, x - 33, y - 170, 66, 170, '#1f2328', 4);
        for (let i = 0; i < 8; i++) {
          box(c, x - 27, y - 162 + i * 19, 54, 15, '#2c3138', 2);
          circ(c, x + 20, y - 155 + i * 19, 2, Math.floor(t * 4 + i * 1.7) % 3 ? '#3ddc84' : '#0d3d22');
          circ(c, x + 13, y - 155 + i * 19, 2, Math.floor(t * 5 + i) % 4 === 0 ? '#f39c12' : '#3a2a10');
        }
      },
    },
    // ---------------- NA ZDI ----------------
    // úsek drátěného plotu s brankou (průchod mezi venkovními lokacemi)
    fencegate: {
      wall: true, w: 240, h: 215,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, R = x + w / 2, top = y - h;
        // průhled za plot: úzký šedivý prostor mezi budovami
        box(c, L, top, w, h, '#5d6166');
        box(c, L, y - 60, w, 60, '#6f7377');
        for (let i = 0; i < 4; i++) box(c, L + 10 + i * 60, top + 20 + (i % 2) * 20, 34, 120, 'rgba(40,44,50,.35)');
        // pletivo (kosočtverce)
        c.save(); c.beginPath(); c.rect(L, top, w, h); c.clip();
        c.strokeStyle = 'rgba(200,205,210,.75)'; c.lineWidth = 1;
        for (let k = -h; k < w + h; k += 14) {
          c.beginPath(); c.moveTo(L + k, top); c.lineTo(L + k + h, y); c.stroke();
          c.beginPath(); c.moveTo(L + k, y); c.lineTo(L + k + h, top); c.stroke();
        }
        c.restore();
        // sloupky, horní trubka, branka uprostřed
        box(c, L - 5, top - 6, 10, h + 6, '#8e979f', 3); box(c, R - 5, top - 6, 10, h + 6, '#8e979f', 3);
        box(c, L, top - 2, w, 6, '#9aa3ad', 3);
        const gw = 104, gL = x - gw / 2;
        box(c, gL - 6, top - 6, 8, h + 6, '#7f8790', 2); box(c, gL + gw - 2, top - 6, 8, h + 6, '#7f8790', 2);
        c.strokeStyle = '#7f8790'; c.lineWidth = 5;
        c.strokeRect(gL + 4, top + 8, gw - 8, h - 14);
        c.beginPath(); c.moveTo(gL + 6, y - 8); c.lineTo(gL + gw - 6, top + 10); c.stroke();
        box(c, gL + gw - 18, y - h * 0.5, 10, 6, '#c9a227', 2);           // západka
        // ručně psaná cedulka z kartonu
        if (o.label) {
          c.save(); c.translate(x, top + 40); c.rotate(-0.05);
          box(c, -46, -12, 92, 24, '#c9a66b', 2);
          text(c, o.label, 0, 0, 11, '#3b2a12', 'center', 800);
          c.restore();
        }
        box(c, x - 46, y + 4, 92, 10, 'rgba(60,50,40,0.25)', 4);
      },
    },
    door: {
      wall: true, w: 108, h: 205,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 8, y - h - 8, w + 16, h + 8, '#6b6f76', 3);
        const locked = U.val(o.locked, g), open = U.val(o.open, g);
        if (open) {
          // dokořán: tmavý průchod a křídlo otočené ke zdi (v perspektivě úzké)
          box(c, L, y - h, w, h, '#15181d', 2);
          box(c, L + 6, y - 26, w - 12, 26, 'rgba(70,70,80,.5)');
          c.fillStyle = o.color || '#8a6a4b';
          c.beginPath(); c.moveTo(L, y - h); c.lineTo(L - 30, y - h + 16); c.lineTo(L - 30, y + 10); c.lineTo(L, y); c.closePath(); c.fill();
          c.fillStyle = 'rgba(0,0,0,.25)';
          c.beginPath(); c.moveTo(L, y - h); c.lineTo(L - 30, y - h + 16); c.lineTo(L - 30, y + 10); c.lineTo(L, y); c.closePath(); c.fill();
          circ(c, L - 22, y - h * 0.5 + 8, 4, '#d4af37');
        } else {
          box(c, L, y - h, w, h, o.color || '#8a6a4b', 2);
          box(c, L + 12, y - h + 14, w - 24, h * 0.38, shade(o.color || '#8a6a4b', 0.08), 3);
          box(c, L + 12, y - h * 0.52, w - 24, h * 0.42, shade(o.color || '#8a6a4b', 0.08), 3);
          circ(c, x + w / 2 - 16, y - h * 0.5, 5, '#d4af37');
        }
        if (U.val(o.smoke, g)) {
          // dým se valí z horní části průchodu a stoupá po zdi
          for (let i = 0; i < 12; i++) {
            const k = (t * 0.3 + i / 12) % 1;
            ell(c, x + Math.sin(k * 6 + i) * 26 + (k - 0.5) * 30, y - h * 0.75 - k * 200, 18 + k * 42, 12 + k * 26, `rgba(${110 - k * 40 | 0},${110 - k * 40 | 0},${118 - k * 40 | 0},${0.8 * (1 - k)})`);
          }
          for (let i = 0; i < 4; i++) {
            const k = (t * 0.5 + i / 4) % 1;
            ell(c, x + (i - 1.5) * 22, y - h * 0.4 - k * 60, 16 + k * 10, 10, `rgba(160,160,168,${0.5 * (1 - k)})`);
          }
        }
        if (o.sign) {
          box(c, x - 64, y - h - 40, 128, 26, locked ? '#7f8c8d' : '#2c3e50', 4);
          text(c, o.sign, x, y - h - 27, 12, '#fff', 'center', 700);
        }
        if (o.glass) box(c, L + 18, y - h + 22, w - 36, 50, 'rgba(180,215,240,.8)', 3);
        const note = !open && U.val(o.note, g);
        if (note) { // papírek přilepený izolepou
          const lines = String(note).split('|');
          c.save(); c.translate(x - 4, y - h * 0.66); c.rotate(-0.07);
          box(c, -30, -6, 60, 12 + lines.length * 10, '#fbf8ee', 1);
          box(c, -8, -9, 16, 6, 'rgba(230,230,200,.8)');
          lines.forEach((ln, i) => text(c, ln, 0, 6 + i * 10, 7.5, '#2c3e50', 'center', 700));
          c.restore();
        }
        // rohožka
        box(c, x - 46, y + 4, 92, 14, 'rgba(60,50,40,0.35)', 4);
      },
    },
    // honosné dveře boardu v indickém palácovém stylu: mramorový portál, zlatý lomený oblouk s cípy, kamenná mřížka (džálí),
    // přes kterou bliká světlo z večírku, dvoukřídlé dveře s lotosy a mosaznými cvočky, kopule s hrotem a dvě lucerny
    palacedoor: {
      wall: true, w: 150, h: 226,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, R = x + w / 2;
        const gold = '#d4af37', goldD = '#9c7a1c', marble = '#f2e8d2', marbleD = '#d6c59f', teal = '#16706a', ruby = '#a01c34';
        const FL = L - 24, FR = R + 24, FT = y - h - 20;   // mramorový portál
        const S = y - h * 0.56, A = y - h + 8;               // náběh oblouku a jeho vrchol
        const arch = (l, r, b) => {
          const k = r - l;
          c.beginPath(); c.moveTo(l, b); c.lineTo(l, S);
          c.bezierCurveTo(l, S - (S - A) * 0.62, x - k * 0.16, A + (S - A) * 0.2, x, A);
          c.bezierCurveTo(x + k * 0.16, A + (S - A) * 0.2, r, S - (S - A) * 0.62, r, S);
          c.lineTo(r, b); c.closePath();
        };
        const bez = (p0, p1, p2, p3, u) => { const v = 1 - u; return v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3; };
        const archPt = (u) => { // bod na hraně průchodu, u = 0 levý náběh … 1 pravý náběh
          const k = R - L, q = u < 0.5 ? u * 2 : (u - 0.5) * 2;
          return u < 0.5 ? [bez(L, L, x - k * 0.16, x, q), bez(S, S - (S - A) * 0.62, A + (S - A) * 0.2, A, q)]
            : [bez(x, x + k * 0.16, R, R, q), bez(A, A + (S - A) * 0.2, S - (S - A) * 0.62, S, q)];
        };
        // portál: mramor, zlatý rám a tyrkysový pás s rubínovými tečkami
        box(c, FL + 5, FT + 5, FR - FL, y - FT - 5, 'rgba(0,0,0,.14)', 2);
        const mg = c.createLinearGradient(FL, 0, FR, 0);
        mg.addColorStop(0, marbleD); mg.addColorStop(0.5, marble); mg.addColorStop(1, marbleD);
        box(c, FL, FT, FR - FL, y - FT, mg, 2);
        c.strokeStyle = gold; c.lineWidth = 3; c.strokeRect(FL + 3, FT + 3, FR - FL - 6, y - FT - 3);
        c.strokeStyle = teal; c.lineWidth = 5; c.strokeRect(FL + 10, FT + 10, FR - FL - 20, y - FT - 10);
        for (let yy = FT + 17; yy < y - 6; yy += 12) { circ(c, FL + 10, yy, 1.6, ruby); circ(c, FR - 10, yy, 1.6, ruby); }
        for (let xx = FL + 17; xx < FR - 12; xx += 12) circ(c, xx, FT + 10, 1.6, ruby);
        // růžice v cviklech nad obloukem
        for (const sx of [FL + 31, FR - 31]) {
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; circ(c, sx + Math.cos(a) * 7, FT + 42 + Math.sin(a) * 7, 3, i % 2 ? teal : ruby); }
          circ(c, sx, FT + 42, 3.5, gold);
        }
        // zlatá obruba oblouku
        arch(L - 7, R + 7, y); c.fillStyle = gold; c.fill();
        arch(L - 3, R + 3, y); c.fillStyle = goldD; c.fill();
        c.save(); arch(L, R, y); c.clip();
        // džálí: mramorová mřížka, za ní pulzuje barevné světlo večírku do rytmu hudby
        const beat = Math.pow(1 - ((t / 0.58) % 1), 2);
        box(c, L, A - 2, w, S - A + 8, `hsl(${(t * 40) % 360 | 0},80%,${30 + beat * 26 | 0}%)`);
        c.strokeStyle = marble; c.lineWidth = 3.5;
        for (let k = -70; k < w + 70; k += 11) {
          c.beginPath(); c.moveTo(L + k, A - 6); c.lineTo(L + k + (S - A) + 14, S + 8); c.stroke();
          c.beginPath(); c.moveTo(L + k, A - 6); c.lineTo(L + k - (S - A) - 14, S + 8); c.stroke();
        }
        box(c, L, S - 2, w, 6, gold);
        // dvě křídla dveří: panely se zlatým rámem a lotosem, mosazné cvočky
        const dc = o.color || '#5a1a22';
        for (const [dl, dr] of [[L, x], [x, R]]) {
          const dg = c.createLinearGradient(dl, 0, dr, 0);
          dg.addColorStop(0, shade(dc, -0.12)); dg.addColorStop(0.5, shade(dc, 0.08)); dg.addColorStop(1, shade(dc, -0.12));
          box(c, dl, S + 4, dr - dl, y - S - 4, dg);
          const pw = dr - dl - 18, ph = (y - S - 26) / 3, cx = (dl + dr) / 2;
          for (let i = 0; i < 3; i++) {
            const py = S + 12 + i * (ph + 4), cy = py + ph / 2;
            c.strokeStyle = gold; c.lineWidth = 1.5; c.strokeRect(dl + 9, py, pw, ph);
            for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; circ(c, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 2.4, gold); }
            circ(c, cx, cy, 2.6, ruby);
          }
          for (let yy = S + 10; yy < y - 4; yy += 11) { circ(c, dl + 4, yy, 1.5, gold); circ(c, dr - 4, yy, 1.5, gold); }
        }
        line(c, x, S + 4, x, y, goldD, 2);
        for (const hx of [x - 9, x + 9]) {
          circ(c, hx, y - h * 0.34, 3.5, gold);
          c.strokeStyle = gold; c.lineWidth = 2; c.beginPath(); c.arc(hx, y - h * 0.34 + 8, 6, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
        // cípy (laločnatý oblouk)
        for (let i = 1; i < 12; i++) { const [px, py] = archPt(i / 12); circ(c, px, py, 4.5, goldD); circ(c, px, py, 2, gold); }
        // římsa, mosazná cedulka, kopule s hrotem a malé kopulky v rozích
        box(c, FL - 4, FT - 3, FR - FL + 8, 6, goldD, 2);
        box(c, x - 56, FT + 12, 112, 16, gold, 3);
        c.strokeStyle = goldD; c.lineWidth = 1; c.strokeRect(x - 53, FT + 14, 106, 12);
        text(c, o.sign || 'BOARD', x, FT + 20.5, 9, '#3b2a12', 'center', 800);
        const dome = (cx, by, rw, rh) => {
          c.fillStyle = gold; c.beginPath(); c.moveTo(cx - rw, by);
          c.bezierCurveTo(cx - rw * 1.3, by - rh * 0.45, cx - rw * 0.45, by - rh * 0.6, cx, by - rh);
          c.bezierCurveTo(cx + rw * 0.45, by - rh * 0.6, cx + rw * 1.3, by - rh * 0.45, cx + rw, by); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(cx - rw * 0.35, by - rh * 0.4, rw * 0.18, rh * 0.22, 0, 0, Math.PI * 2); c.fill();
          line(c, cx, by - rh, cx, by - rh - rh * 0.3, goldD, 2); circ(c, cx, by - rh - rh * 0.2, 2, gold);
        };
        dome(x, FT - 3, 26, 36);
        dome(FL + 6, FT - 3, 9, 15); dome(FR - 6, FT - 3, 9, 15);
        // lucerny na zlatých konzolách
        for (const [lx, ax] of [[FL - 18, FL], [FR + 18, FR]]) {
          const top = FT + 40, ly = S - 12;
          line(c, ax, top, lx, top, gold, 2.5); circ(c, lx, top, 2.5, gold);
          line(c, lx, top, lx, ly - 26, goldD, 1.5);
          const fl = 0.75 + Math.sin(t * 7 + lx) * 0.12 + Math.sin(t * 13 + lx * 0.3) * 0.08;
          const gl = c.createRadialGradient(lx, ly - 12, 2, lx, ly - 12, 40);
          gl.addColorStop(0, `rgba(255,190,90,${0.45 * fl})`); gl.addColorStop(1, 'rgba(255,190,90,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(lx, ly - 12, 40, 0, Math.PI * 2); c.fill();
          c.fillStyle = gold; c.beginPath(); c.moveTo(lx, ly - 30); c.lineTo(lx + 9, ly - 22); c.lineTo(lx - 9, ly - 22); c.closePath(); c.fill();
          box(c, lx - 8, ly - 22, 16, 20, `rgba(255,${200 + fl * 40 | 0},120,.9)`, 2);
          line(c, lx - 8, ly - 22, lx - 8, ly - 2, goldD, 1.5); line(c, lx + 8, ly - 22, lx + 8, ly - 2, goldD, 1.5); line(c, lx, ly - 22, lx, ly - 2, goldD, 1);
          c.fillStyle = gold; c.beginPath(); c.moveTo(lx - 9, ly - 2); c.lineTo(lx + 9, ly - 2); c.lineTo(lx, ly + 8); c.closePath(); c.fill();
        }
        // červený koberec se zlatým lemem místo rohožky
        box(c, x - 62, y + 3, 124, 17, '#8e1b2b', 4);
        c.strokeStyle = gold; c.lineWidth = 1.5; c.strokeRect(x - 57, y + 6, 114, 11);
      },
    },
    // skleněné otočné (karuselové) dveře hlavního vchodu – křídla se pomalu otáčejí kolem osy
    revolving: {
      wall: true, w: 200, h: 215,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, R = w / 2 - 12, top = y - h + 26;
        // ostění a stříška (kovový věnec nahoře)
        box(c, L - 10, y - h - 8, w + 20, h + 8, '#6b6f76', 4);
        box(c, L - 4, y - h - 2, w + 8, h + 2, '#2a3540', 3);
        // výhled ven přes sklo (ulice v šeru)
        const gr = c.createLinearGradient(0, top, 0, y);
        gr.addColorStop(0, '#8fb3c9'); gr.addColorStop(1, '#c9d6de');
        box(c, L + 6, top, w - 12, y - top, gr);
        // podlahový a stropní kruh bubnu
        ell(c, x, y - 2, R + 6, 10, '#8a929b'); ell(c, x, y - 4, R + 2, 7, '#b9c1c8');
        ell(c, x, top + 2, R + 6, 9, '#4f5a64');
        // křídla: 4 skleněné tabule, pohled zepředu → průmět cos(úhel)
        const a0 = t * 0.45, wings = [];
        for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; wings.push({ dx: Math.cos(a) * R, front: Math.sin(a) }); }
        wings.sort((p, q) => p.front - q.front); // zadní křídla nejdřív
        for (const wg of wings) {
          const x2 = x + wg.dx, alpha = 0.18 + (wg.front + 1) * 0.16;
          c.fillStyle = `rgba(200,230,245,${alpha})`;
          c.fillRect(Math.min(x, x2), top + 6, Math.abs(wg.dx), y - top - 12);
          line(c, x2, top + 6, x2, y - 6, wg.front > 0 ? '#d7dde2' : '#7d8790', 3);
          // madlo na předních křídlech
          if (wg.front > 0.2 && Math.abs(wg.dx) > 14) line(c, x + wg.dx * 0.6, y - h * 0.5, x + wg.dx * 0.6, y - h * 0.5 + 34, '#c9ccd1', 3);
        }
        // středová osa
        box(c, x - 4, top, 8, y - top - 4, '#9aa3ad', 2);
        // boční skleněné stěny bubnu (zaoblené hrany)
        box(c, L + 2, top, 10, y - top, 'rgba(160,190,210,0.55)', 4); box(c, x + w / 2 - 12, top, 10, y - top, 'rgba(160,190,210,0.55)', 4);
        // odlesk
        c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.moveTo(L + 30, top); c.lineTo(L + 62, top); c.lineTo(L + 30, y); c.lineTo(L + 0, y); c.closePath(); c.fill();
        // nápis na věnci
        box(c, L + 10, y - h + 4, w - 20, 16, '#1f262d', 3);
        text(c, o.label || 'CORPORA a.s.', x, y - h + 12, 10, '#e8d9a8', 'center', 800);
        if (o.sign) {
          box(c, x - 70, y - h - 40, 140, 26, '#2c3e50', 4);
          text(c, o.sign, x, y - h - 27, 12, '#fff', 'center', 700);
        }
        // rohožka
        box(c, x - 70, y + 4, 140, 14, 'rgba(60,50,40,0.35)', 4);
      },
    },
    // výdejní okénko kantýny (na zdi): za ním kuchyně, když je zavřeno, je stažená roleta
    hatch: {
      wall: true, w: 420, h: 170,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, top = y - h, closed = U.val(o.closed, g);
        box(c, L - 10, top - 10, w + 20, h + 10, '#8a8f96', 4);
        box(c, L, top, w, h, '#4b4f55');
        box(c, L, top, w, h * 0.45, '#cfd6db');
        for (let i = 1; i < 10; i++) line(c, L + i * (w / 10), top, L + i * (w / 10), top + h * 0.45, '#b9c1c7', 1);
        box(c, L + 20, top + 30, 120, 7, '#9aa3ad', 2);
        for (let i = 0; i < 4; i++) box(c, L + 28 + i * 28, top + 13, 18, 17, ['#c0392b', '#e8e8e8', '#f39c12', '#e8e8e8'][i], 2);
        box(c, L + w - 150, top + 74, 120, h - 74, '#6c737a', 4);
        for (let i = 0; i < 2; i++) box(c, L + w - 138 + i * 56, top + 50, 40, 26, '#9aa3ad', 3);
        if (!closed) for (let i = 0; i < 3; i++) {
          const k = (t * 0.4 + i / 3) % 1;
          c.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`; c.beginPath(); c.arc(L + w - 118 + i * 28, top + 44 - k * 40, 8 + k * 10, 0, Math.PI * 2); c.fill();
        }
        if (closed) {
          for (let by = top; by < y; by += 10) { box(c, L, by, w, 9, '#a9b0b6'); box(c, L, by + 8, w, 2, '#868d93'); }
          text(c, 'ZAVŘENO', x, top + h / 2, 18, '#c0392b', 'center', 900);
        }
        box(c, x - 90, top - 46, 180, 28, '#b35a1f', 4);
        text(c, o.label || 'KANTÝNA', x, top - 32, 15, '#fff', 'center', 900);
      },
    },
    elevator: {
      wall: true, w: 154, h: 218,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 10, y - h - 10, w + 20, h + 10, '#7f8790', 4);
        box(c, L, y - h, w / 2 - 1, h, '#b8c0c8'); box(c, x + 1, y - h, w / 2 - 1, h, '#b8c0c8');
        box(c, L, y - h, w, 4, '#9aa3ad');
        box(c, x - 40, y - h - 40, 80, 22, '#111', 3);
        text(c, U.val(o.floorText, g) || '▲ 3 ▼', x, y - h - 29, 12, '#ff6b4a', 'center', 700);
        box(c, x + w / 2 + 16, y - 120, 18, 36, '#9aa3ad', 3); circ(c, x + w / 2 + 25, y - 110, 4, '#eee'); circ(c, x + w / 2 + 25, y - 94, 4, '#eee');
      },
    },
    window: {
      wall: true, w: 190, h: 135,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        const [s1, s2] = sky(g.hour);
        box(c, L - 8, y - h - 8, w + 16, h + 16, '#f4f4f2', 3);
        const gr = c.createLinearGradient(0, y - h, 0, y);
        gr.addColorStop(0, s1); gr.addColorStop(1, s2);
        box(c, L, y - h, w, h, gr);
        // město v pozadí
        c.save(); c.beginPath(); c.rect(L, y - h, w, h); c.clip();
        const seed = Math.floor(x);
        for (let i = 0; i < 7; i++) {
          const bw = 22 + ((seed + i * 37) % 18), bh = 30 + ((seed * 3 + i * 53) % 70), bx = L + i * (w / 6) - 10;
          box(c, bx, y - bh, bw, bh, 'rgba(70,85,110,0.55)');
          for (let wy = y - bh + 6; wy < y - 6; wy += 10) for (let wx = bx + 4; wx < bx + bw - 4; wx += 7) if ((wx * 7 + wy * 3 + seed) % 5 < 2) box(c, wx, wy, 3, 4, g.hour > 15.5 ? 'rgba(255,220,130,.8)' : 'rgba(255,255,255,.35)');
        }
        const cx = L + ((t * 6 + seed) % (w + 80)) - 40;
        ell(c, cx, y - h + 25, 24, 8, 'rgba(255,255,255,.8)'); ell(c, cx + 16, y - h + 20, 16, 8, 'rgba(255,255,255,.8)');
        c.restore();
        box(c, x - 3, y - h, 6, h, '#f4f4f2'); box(c, L, y - h / 2 - 3, w, 6, '#f4f4f2');
        box(c, L - 14, y + 4, w + 28, 8, '#e1e1df', 2);
        if (o.blinds) for (let i = 0; i < 6; i++) box(c, L, y - h + i * 9, w, 6, 'rgba(240,240,235,.92)');
      },
    },
    clock: {
      wall: true, w: 56, h: 56,
      draw(c, o, t, g) {
        const { x, y } = o, cy = y - 28;
        circ(c, x, cy, 27, '#333'); circ(c, x, cy, 24, '#fafafa');
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(c, x + Math.cos(a) * 19, cy + Math.sin(a) * 19, x + Math.cos(a) * 22, cy + Math.sin(a) * 22, '#333', 1.5); }
        const hr = g.hour, mn = (hr % 1) * 60;
        const ha = ((hr % 12) / 12) * Math.PI * 2 - Math.PI / 2, ma = (mn / 60) * Math.PI * 2 - Math.PI / 2;
        line(c, x, cy, x + Math.cos(ha) * 12, cy + Math.sin(ha) * 12, '#222', 3);
        line(c, x, cy, x + Math.cos(ma) * 18, cy + Math.sin(ma) * 18, '#222', 2);
        circ(c, x, cy, 2.5, '#c0392b');
      },
    },
    poster: {
      wall: true, w: 120, h: 86,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, col = o.color || '#2c3e50';
        box(c, L - 4, y - h - 4, w + 8, h + 8, '#222', 2);
        box(c, L, y - h, w, h, col);
        const lines = U.val(o.lines, g) || [];
        lines.forEach((ln, i) => text(c, ln, x, y - h + 18 + i * 17, i === 0 ? 15 : 10, i === 0 ? (o.accent || '#f2c14e') : '#fff', 'center', i === 0 ? 800 : 600));
        if (o.icon === 'mountain') { c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(L + 10, y - 8); c.lineTo(x - 10, y - h * 0.55); c.lineTo(x + 5, y - h * 0.35); c.lineTo(x + 25, y - h * 0.6); c.lineTo(L + w - 10, y - 8); c.fill(); }
      },
    },
    // firemní hodnoty – nadpis a slova pod sebou, všechna stejně důležitá (nebo ne)
    values: {
      wall: true, w: 170, h: 132,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, words = o.words || [];
        box(c, L - 5, y - h - 5, w + 10, h + 10, '#b8902a', 3);
        box(c, L, y - h, w, h, o.color || '#1c2833');
        text(c, o.title || 'NAŠE HODNOTY', x, y - h + 15, 10, '#d4af37', 'center', 800);
        box(c, L + 20, y - h + 25, w - 40, 1.5, '#d4af37');
        words.forEach((wd, i) => text(c, wd, x, y - h + 42 + i * 22, 14, '#ffffff', 'center', 800));
      },
    },
    whiteboard: {
      wall: true, w: 230, h: 125,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 5, y - h - 5, w + 10, h + 10, '#aab0b7', 3);
        box(c, L, y - h, w, h, '#fdfdfd');
        const lines = U.val(o.lines, g) || [];
        lines.forEach((ln, i) => text(c, ln, L + 12, y - h + 16 + i * 17, 12, ['#1f5fbf', '#c0392b', '#27ae60', '#333'][i % 4], 'left', 700));
        // o.pie = [{ v, c, l }] – koláčový graf vpravo (o.pieTitle nad ním, o.pieNote pod ním)
        if (o.pie) {
          const px = L + w - 58, py = y - h / 2 + 2, pr = 34, tot = o.pie.reduce((a, p) => a + p.v, 0);
          let a = -Math.PI / 2;
          for (const p of o.pie) {
            const da = (p.v / tot) * Math.PI * 2;
            c.fillStyle = p.c; c.beginPath(); c.moveTo(px, py); c.arc(px, py, pr, a, a + da); c.closePath(); c.fill();
            if (p.l) { const m = a + da / 2; text(c, p.l, px + Math.cos(m) * pr * 0.55, py + Math.sin(m) * pr * 0.55, 8, '#fff', 'center', 700); }
            a += da;
          }
          c.strokeStyle = '#333'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.stroke();
          if (o.pieTitle) text(c, o.pieTitle, px, y - h + 12, 10, '#333', 'center', 800);
          if (o.pieNote) text(c, o.pieNote, px, y - 12, 10, '#c0392b', 'center', 800);
        }
        box(c, L + 20, y + 2, 60, 6, '#9aa3ad', 2); box(c, L + 30, y - 2, 14, 4, '#c0392b', 1); box(c, L + 50, y - 2, 14, 4, '#1f5fbf', 1);
      },
    },
    frame: {
      wall: true, w: 90, h: 70,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 6, y - h - 6, w + 12, h + 12, '#d4af37', 2);
        box(c, L, y - h, w, h, '#2c3e50');
        circ(c, x, y - h * 0.62, 12, '#e8b98f'); box(c, x - 16, y - h * 0.45, 32, 30, '#1d1d22', 6);
        box(c, x - 2, y - h * 0.45, 4, 14, '#d4af37');
      },
    },
    calendar: {
      wall: true, w: 60, h: 76,
      draw(c, o, t, g) {
        const { x, y } = o;
        box(c, x - 30, y - 76, 60, 76, '#fff', 2); box(c, x - 30, y - 76, 60, 18, '#c0392b', 2);
        text(c, g.dayName.slice(0, 3).toUpperCase(), x, y - 67, 9, '#fff', 'center', 800);
        text(c, String(g.day), x, y - 34, 26, '#222', 'center', 800);
      },
    },
    noticeboard: {
      wall: true, w: 170, h: 110,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 6, y - h - 6, w + 12, h + 12, '#8b5e3c', 3);
        box(c, L, y - h, w, h, '#c49a6c');
        const notes = [['#fff59d', -60, -92, -0.08], ['#ffffff', -10, -96, 0.05], ['#b3e5fc', 40, -90, -0.04], ['#ffccbc', -48, -46, 0.06], ['#ffffff', 10, -50, -0.03], ['#c8e6c9', 52, -44, 0.08]];
        notes.forEach(([col, dx, dy, rot], i) => {
          c.save(); c.translate(x + dx, y + dy); c.rotate(rot);
          box(c, -20, -18, 40, 36, col, 1);
          for (let k = 0; k < 3; k++) box(c, -14, -10 + k * 8, 28 - ((i + k) % 3) * 6, 2, 'rgba(0,0,0,.35)');
          circ(c, 0, -15, 3, ['#e74c3c', '#2980b9', '#27ae60'][i % 3]);
          c.restore();
        });
      },
    },
    certificate: {
      wall: true, w: 66, h: 52,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 4, y - h - 4, w + 8, h + 8, '#2b2b2b', 2);
        box(c, L, y - h, w, h, '#fbf6e6');
        text(c, o.label || 'CERTIFIKÁT', x, y - h + 10, 7, '#7a5b14', 'center', 800);
        for (let i = 0; i < 3; i++) box(c, L + 10, y - h + 20 + i * 7, w - 20, 2, '#c9bfa3');
        circ(c, x + w / 2 - 12, y - 10, 6, '#c0392b');
      },
    },
    sign: {
      wall: true, w: 170, h: 36,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L, y - h, w, h, o.color || '#c0392b', 4);
        box(c, L + 3, y - h + 3, w - 6, h - 6, 'rgba(255,255,255,.12)', 3);
        text(c, o.text || '', x, y - h / 2, 15, '#fff', 'center', 800);
      },
    },
    cabinet: {
      w: 124, h: 172, d: 32,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L, y - 172, w, 172, '#b9b5a8', 3);
        const cols = ['#1f5fbf', '#c0392b', '#2e7d32', '#6d4c41', '#f39c12', '#455a64'];
        for (let s = 0; s < 3; s++) {
          const sy = y - 164 + s * 54;
          box(c, L + 6, sy, w - 12, 48, '#8f8b80');
          for (let i = 0; i < 6; i++) {
            const bx = L + 9 + i * 18;
            box(c, bx, sy + 3, 16, 45, cols[(i + s * 2) % cols.length], 1);
            box(c, bx + 3, sy + 10, 10, 14, '#f5f5f5', 1);
            circ(c, bx + 8, sy + 36, 3, '#eee');
          }
        }
      },
    },
    ashtray: {
      w: 34, h: 92, d: 14,
      draw(c, o, t) {
        const { x, y } = o;
        shadow(c, x, y, 34);
        ell(c, x, y - 3, 14, 4, '#555');
        line(c, x, y - 4, x, y - 74, '#777', 6);
        box(c, x - 15, y - 90, 30, 18, '#9aa3ad', 4);
        ell(c, x, y - 90, 15, 4, '#666');
        box(c, x - 4, y - 96, 3, 7, '#f5f5f5'); box(c, x + 3, y - 95, 3, 6, '#f5f5f5');
        // kouř
        for (let i = 0; i < 4; i++) {
          const k = (t * 0.35 + i / 4) % 1;
          ell(c, x + Math.sin(k * 6 + i) * 8, y - 100 - k * 70, 4 + k * 10, 3 + k * 7, `rgba(210,210,210,${0.35 * (1 - k)})`);
        }
      },
    },
    dumpster: {
      w: 160, h: 112, d: 58,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L + 6, y - 94, w - 12, 86, o.color || '#2e7d32', 4);
        box(c, L, y - 110, w, 18, shade(o.color || '#2e7d32', -0.25), 4);
        const ribs = Math.max(2, Math.round((w - 32) / 32));
        for (let i = 0; i < ribs; i++) box(c, L + 22 + i * ((w - 50) / (ribs - 1)), y - 84, 6, 66, 'rgba(0,0,0,.12)');
        circ(c, L + 22, y - 4, 7, '#222'); circ(c, x + w / 2 - 22, y - 4, 7, '#222');
        box(c, x - 30, y - 70, 60, 22, '#f5f5f5', 3);
        text(c, o.label || 'PAPÍR', x, y - 59, 12, o.labelColor || '#1f5fbf', 'center', 800);
      },
    },
    vending: {
      w: 96, h: 178, d: 40,
      draw(c, o, t) {
        const { x, y } = o;
        shadow(c, x, y, 88);
        box(c, x - 46, y - 178, 92, 178, '#b71c1c', 6);
        box(c, x - 38, y - 166, 58, 118, '#1a1a1a', 3);
        const snacks = ['#f1c40f', '#e67e22', '#8e44ad', '#2ecc71', '#3498db', '#e74c3c'];
        for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) box(c, x - 34 + i * 13, y - 160 + r * 22, 10, 14, snacks[(r * 4 + i) % snacks.length], 2);
        box(c, x - 38, y - 166, 58, 118, 'rgba(200,230,255,.12)', 3);
        box(c, x + 24, y - 160, 16, 40, '#333', 2);
        for (let i = 0; i < 3; i++) box(c, x + 27, y - 156 + i * 12, 10, 8, '#999', 1);
        box(c, x - 34, y - 38, 52, 18, '#111', 3);
        text(c, o.label || 'SNACK', x + 32, y - 108, 8, '#fff', 'center', 800);
      },
    },
    // ---------------- SKLEP / IT / ZÁZEMÍ ----------------
    locker: {
      w: 110, h: 180, d: 34,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, col = o.color || '#8fa3b5';
        shadow(c, x, y, w);
        for (let i = 0; i < 2; i++) {
          const dx = L + i * (w / 2);
          box(c, dx + 1, y - 180, w / 2 - 2, 180, col, 2);
          for (let k = 0; k < 4; k++) box(c, dx + 12, y - 166 + k * 6, w / 2 - 24, 2, shade(col, -0.25));
          box(c, dx + w / 2 - 14, y - 100, 4, 18, shade(col, -0.35), 1);
          box(c, dx + 10, y - 140, 26, 12, '#f5f5f5', 1);
        }
        text(c, o.label || '', L + w / 4 + 10, y - 134, 7, '#333', 'center', 800);
      },
    },
    scanner: {
      wall: true, w: 54, h: 86,
      draw(c, o, t, g) {
        const { x, y } = o, ok = U.val(o.open, g);
        box(c, x - 27, y - 86, 54, 86, '#2b2f36', 6);
        box(c, x - 20, y - 78, 40, 34, '#0b1a12', 3);
        const k = (t * 1.2) % 1;
        if (!ok) box(c, x - 20, y - 78 + k * 32, 40, 2, 'rgba(80,255,140,.8)');
        ell(c, x, y - 61, 8, 10, 'rgba(80,255,140,.35)');
        text(c, ok ? 'OK' : 'SCAN', x, y - 30, 9, ok ? '#3ddc84' : '#e74c3c', 'center', 800);
        circ(c, x, y - 14, 4, ok ? '#3ddc84' : (Math.floor(t * 2) % 2 ? '#e74c3c' : '#5a1d17'));
      },
    },
    camera: {
      wall: true, w: 40, h: 30,
      draw(c, o, t) {
        const { x, y } = o, f = o.flip ? -1 : 1;
        box(c, x - 3, y - 30, 6, 12, '#555');
        c.save(); c.translate(x, y - 16); c.scale(f, 1); c.rotate(0.25);
        box(c, -6, -8, 30, 16, '#e8e8e8', 4); box(c, 22, -5, 6, 10, '#222', 2);
        c.restore();
        circ(c, x - 2 * f, y - 16, 2.5, Math.floor(t * 1.5) % 2 ? '#e74c3c' : '#4a1410');
        if (o.pir) { box(c, x + 30, y - 24, 22, 14, '#f2f2f2', 7); circ(c, x + 41, y - 17, 4, '#ccc'); }
      },
    },
    vent: {
      wall: true, w: 120, h: 70,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        if (o.duct) box(c, x - 24, 26, 48, y - h - 26, '#9aa3ad');
        box(c, L - 5, y - h - 5, w + 10, h + 10, '#7f8790', 3);
        box(c, L, y - h, w, h, '#2b2f36');
        for (let i = 0; i < 6; i++) box(c, L + 6, y - h + 6 + i * 10, w - 12, 5, '#9aa3ad', 1);
        if (o.fan) { c.save(); c.translate(x, y - h / 2); c.rotate(t * 4); for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); box(c, 0, -3, 22, 6, 'rgba(40,40,40,.6)', 3); } c.restore(); }
      },
    },
    // hranaté vzduchotechnické potrubí: ze stropu dolů, kolenem do strany a přírubou do zdi (vede ven)
    ductelbow: {
      wall: true, w: 150, h: 170,
      draw(c, o) {
        const { x, y } = o, top = 26, dw = 46, vx = x - 40, ey = y - 92;
        const base = '#a7b0b8', dark = '#7d868f', light = '#c9d0d7';
        box(c, vx - dw / 2, top, dw, ey - top, base);
        box(c, vx - dw / 2, top, 6, ey - top, light); box(c, vx + dw / 2 - 6, top, 6, ey - top, dark);
        for (let yy = top + 34; yy < ey - 8; yy += 44) box(c, vx - dw / 2 - 3, yy, dw + 6, 5, dark, 1);
        // koleno
        c.fillStyle = base; c.beginPath();
        c.moveTo(vx - dw / 2, ey); c.lineTo(vx + dw / 2, ey); c.lineTo(vx + dw / 2 + 10, ey);
        c.lineTo(vx + dw / 2 + 10, ey + dw); c.lineTo(vx + dw / 2, ey + dw);
        c.quadraticCurveTo(vx - dw / 2, ey + dw, vx - dw / 2, ey); c.closePath(); c.fill();
        line(c, vx - dw / 2 + 4, ey + 4, vx + dw / 2 + 2, ey + dw - 2, dark, 2);
        box(c, vx - dw / 2 - 3, ey - 4, dw + 6, 5, dark, 1);
        // vodorovná část do zdi
        const hx2 = x + 52;
        box(c, vx + dw / 2 + 10, ey, hx2 - (vx + dw / 2 + 10), dw, base);
        box(c, vx + dw / 2 + 10, ey, hx2 - (vx + dw / 2 + 10), 6, light);
        box(c, vx + dw / 2 + 10, ey + dw - 6, hx2 - (vx + dw / 2 + 10), 6, dark);
        // příruba na zdi s nýty
        box(c, hx2, ey - 8, 12, dw + 16, dark, 2);
        for (let k = 0; k < 4; k++) circ(c, hx2 + 6, ey - 3 + k * ((dw + 6) / 3), 1.8, light);
        // nálepka
        box(c, vx - 16, ey - 54, 32, 14, '#f2c14e', 2); text(c, 'VZT → VEN', vx, ey - 47, 6, '#3b2f00', 'center', 800);
      },
    },
    // skupina mexických kaktusů, mezi nimi vykukuje kamera
    cacti: {
      w: 190, h: 200, d: 34,
      draw(c, o, t) {
        const { x, y } = o, G1 = '#3f8f4a', G2 = '#2f7a3b', G3 = '#5aa860';
        shadow(c, x, y, 180);
        const spines = (cx, cy, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; line(c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cx + Math.cos(a) * (rx + 3), cy + Math.sin(a) * (ry + 3), '#f3eccd', 1); } };
        // kamera na tyčce (za kaktusy)
        line(c, x + 12, y - 40, x + 12, y - 128, '#555', 3);
        c.save(); c.translate(x + 12, y - 132); c.rotate(0.2);
        box(c, -8, -8, 30, 15, '#e8e8e8', 4); box(c, 20, -5, 6, 9, '#222', 2); c.restore();
        circ(c, x + 9, y - 132, 2.5, Math.floor(t * 1.5) % 2 ? '#e74c3c' : '#4a1410');
        // saguaro s rameny
        const sx = x - 50;
        box(c, sx - 10, y - 178, 20, 140, G1, 10);
        box(c, sx - 34, y - 112, 26, 12, G1, 6); box(c, sx - 34, y - 146, 12, 44, G1, 6);
        box(c, sx + 8, y - 98, 22, 12, G1, 6); box(c, sx + 18, y - 136, 12, 50, G1, 6);
        for (let k = -1; k <= 1; k++) line(c, sx + k * 5, y - 172, sx + k * 5, y - 44, G2, 1.4);
        for (let i = 0; i < 12; i++) line(c, sx + 10, y - 170 + i * 11, sx + 14, y - 172 + i * 11, '#f3eccd', 1);
        // opuncie s plody
        const pads = [[x + 48, y - 64, 20, 26], [x + 30, y - 104, 16, 22], [x + 66, y - 108, 15, 20], [x + 50, y - 140, 13, 17]];
        pads.forEach(([px, py, rx, ry], i) => { ell(c, px, py, rx, ry, i % 2 ? G3 : G1); for (let k = 0; k < 6; k++) circ(c, px - rx * 0.5 + (k % 3) * rx * 0.5, py - ry * 0.4 + Math.floor(k / 3) * ry * 0.7, 1.3, '#f6e7a1'); });
        ell(c, x + 40, y - 158, 5, 7, '#d6336c'); ell(c, x + 62, y - 126, 4, 6, '#d6336c');
        // kulatý „echinokaktus“ s červeným květem
        ell(c, x - 6, y - 58, 22, 20, G2); for (let k = -2; k <= 2; k++) line(c, x - 6 + k * 8, y - 76, x - 6 + k * 9, y - 40, G1, 2);
        spines(x - 6, y - 58, 22, 20, 14);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ell(c, x - 6 + Math.cos(a) * 5, y - 80 + Math.sin(a) * 3, 4, 3, '#e74c3c'); }
        circ(c, x - 6, y - 80, 3, '#f1c40f');
        // terakotový truhlík s mexickým vzorem
        c.fillStyle = '#c0663d'; c.beginPath(); c.moveTo(x - 92, y - 44); c.lineTo(x + 92, y - 44); c.lineTo(x + 82, y); c.lineTo(x - 82, y); c.closePath(); c.fill();
        box(c, x - 95, y - 48, 190, 9, '#a5532f', 2);
        c.strokeStyle = '#2bb3a3'; c.lineWidth = 2.5; c.beginPath();
        for (let i = 0; i <= 18; i++) { const px = x - 84 + i * 9.3, py = y - 26 + (i % 2 ? -6 : 6); i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
        for (let i = 0; i < 9; i++) circ(c, x - 80 + i * 20, y - 10, 2.2, '#f2c14e');
      },
    },
    // vyškrábaný nápis na zdi (ajťácký vtípek)
    scratch: {
      wall: true, w: 230, h: 46,
      draw(c, o) {
        const { x, y } = o;
        c.save();
        c.font = 'italic 600 17px "Segoe Print", "Comic Sans MS", cursive';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillText(o.text || '', x + 1, y - 22);
        c.fillStyle = 'rgba(232,235,238,.82)'; c.fillText(o.text || '', x, y - 23);
        c.restore();
        // světelný meč pod nápisem
        line(c, x - 40, y - 4, x + 26, y - 6, 'rgba(120,220,255,.55)', 3); line(c, x - 40, y - 4, x - 54, y - 3, 'rgba(232,235,238,.8)', 3.5);
        line(c, x - 70, y - 30, x - 62, y - 14, 'rgba(232,235,238,.4)', 1); line(c, x + 92, y - 28, x + 100, y - 18, 'rgba(232,235,238,.4)', 1);
      },
    },
    // krabice se starými komponentami: grafické karty, kabely, klávesnice
    hwboxes: {
      w: 190, h: 110, d: 34,
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 190);
        // levá krabice: grafické karty
        const b1 = x - 92;
        for (let i = 0; i < 4; i++) {
          const gx = b1 + 10 + i * 18;
          c.save(); c.translate(gx, y - 56); c.rotate(-0.15 + i * 0.1);
          box(c, 0, -34, 14, 40, '#1f6f3a', 2); box(c, 2, -30, 10, 10, '#222', 5); circ(c, 7, -25, 3, '#555'); box(c, 0, -8, 14, 4, '#d4af37');
          c.restore();
        }
        box(c, b1, y - 56, 88, 56, '#b08850', 3); box(c, b1 - 3, y - 60, 30, 8, '#c49a6c', 2); box(c, b1 + 61, y - 60, 30, 8, '#c49a6c', 2);
        box(c, b1 + 14, y - 42, 60, 14, '#f5f5f5', 2); text(c, 'GPU 2014–2017', b1 + 44, y - 35, 7, '#333', 'center', 800);
        // pravá krabice: kabely, klávesnice, myš
        const b2 = x + 4;
        c.strokeStyle = '#222'; c.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(b2 + 10 + i * 18, y - 50); c.bezierCurveTo(b2 + 30 + i * 6, y - 96, b2 - 6 + i * 22, y - 92, b2 + 22 + i * 16, y - 56); c.stroke(); }
        c.strokeStyle = '#e6e6e6'; c.beginPath(); c.moveTo(b2 + 20, y - 54); c.bezierCurveTo(b2 + 60, y - 100, b2 + 80, y - 70, b2 + 70, y - 54); c.stroke();
        c.save(); c.translate(b2 + 52, y - 62); c.rotate(-0.5); box(c, -26, -6, 52, 12, '#cfc8b4', 2); for (let i = 0; i < 9; i++) box(c, -22 + i * 5, -3, 3.5, 3, '#8a8576'); c.restore();
        box(c, b2, y - 54, 88, 54, '#b08850', 3); box(c, b2 - 3, y - 58, 92, 8, '#c49a6c', 2);
        box(c, b2 + 12, y - 40, 64, 14, '#f5f5f5', 2); text(c, 'NEVYHAZOVAT – K.', b2 + 44, y - 33, 6.5, '#c0392b', 'center', 800);
        // myš na zemi
        ell(c, x + 102, y - 4, 7, 5, '#d6d0be'); line(c, x + 96, y - 4, x + 88, y + 2, '#222', 1.5);
      },
    },
    // prosklená vitrína IT: firemní artefakty a suvenýry z akcí (o.trophy = nová trofej na čestném místě)
    vitrine: {
      wall: true, w: 240, h: 214,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, R = x + w / 2, top = y - h;
        // rám a podstavec
        box(c, L - 6, top - 6, w + 12, h + 6, '#2b2f36', 4);
        box(c, L, top, w, h - 26, '#1a2028');
        box(c, L - 6, y - 26, w + 12, 26, '#3a3f47', 3);
        box(c, x - 34, y - 19, 68, 12, '#d4af37', 2); text(c, 'SÍŇ SLÁVY IT', x, y - 13, 7, '#4a3a10', 'center', 800);
        // LED pásek
        box(c, L + 4, top + 3, w - 8, 3, 'rgba(180,230,255,.9)');
        const g2 = c.createLinearGradient(0, top, 0, top + 60); g2.addColorStop(0, 'rgba(180,230,255,.22)'); g2.addColorStop(1, 'rgba(180,230,255,0)');
        c.fillStyle = g2; c.fillRect(L, top + 6, w, 60);
        // police
        const s1 = top + 64, s2 = top + 122, s3 = y - 30;
        for (const sy of [s1, s2]) { box(c, L + 2, sy, w - 4, 4, 'rgba(200,235,255,.55)'); }
        // --- horní police: kšiltovka s logem, sluchátka, trofej z fotbálku ---
        c.fillStyle = '#1f5fbf'; c.beginPath(); c.arc(L + 38, s1 - 6, 17, Math.PI, 0); c.closePath(); c.fill();
        box(c, L + 38, s1 - 8, 28, 5, '#174a96', 2); circ(c, L + 36, s1 - 14, 5, '#fff'); text(c, 'C', L + 36, s1 - 14, 7, '#1f5fbf', 'center', 800);
        c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.arc(x - 6, s1 - 16, 15, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        box(c, x - 24, s1 - 20, 9, 18, '#c0392b', 4); box(c, x + 3, s1 - 20, 9, 18, '#c0392b', 4);
        const tx = R - 44;
        box(c, tx - 12, s1 - 8, 24, 8, '#6b4a1a', 2); box(c, tx - 3, s1 - 20, 6, 12, '#d4af37');
        c.fillStyle = '#e1b84a'; c.beginPath(); c.moveTo(tx - 14, s1 - 44); c.lineTo(tx + 14, s1 - 44); c.lineTo(tx + 8, s1 - 22); c.lineTo(tx - 8, s1 - 22); c.closePath(); c.fill();
        c.strokeStyle = '#e1b84a'; c.lineWidth = 2.5; c.beginPath(); c.arc(tx - 15, s1 - 37, 5, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(tx + 15, s1 - 37, 5, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
        line(c, tx - 12, s1 - 52, tx + 12, s1 - 52, '#bbb', 1.5); box(c, tx - 3, s1 - 58, 6, 10, '#c0392b', 2); circ(c, tx, s1 - 60, 3, '#f0c8a0');
        // --- prostřední police: vstupenka na večírek, reklamní flashka, diplom z teambuildingu ---
        c.save(); c.translate(L + 40, s2 - 16); c.rotate(-0.12);
        box(c, -24, -10, 48, 20, '#f6f0dc', 2); box(c, -24, -10, 8, 20, '#c0392b', 1);
        for (let i = 0; i < 4; i++) circ(c, -15, -7 + i * 5, 0.9, '#fff');
        text(c, 'XMAS', 4, -4, 7, '#1e7b3a', 'center', 800); text(c, '2019', 4, 5, 6, '#c0392b', 'center', 800);
        c.restore();
        box(c, x - 18, s2 - 12, 24, 10, '#e67e22', 3); box(c, x + 6, s2 - 10, 7, 6, '#bdc3c7', 1); circ(c, x - 22, s2 - 7, 4, 'rgba(0,0,0,0)');
        c.strokeStyle = '#bdc3c7'; c.lineWidth = 1.5; c.beginPath(); c.arc(x - 22, s2 - 7, 4, 0, Math.PI * 2); c.stroke();
        text(c, 'CORPORA', x - 6, s2 - 7, 4.5, '#fff', 'center', 800);
        box(c, R - 70, s2 - 46, 50, 40, '#6b4a1a', 2); box(c, R - 66, s2 - 42, 42, 32, '#fffaf0');
        text(c, 'DIPLOM', R - 45, s2 - 35, 6, '#8a6a1a', 'center', 800); text(c, 'za účast', R - 45, s2 - 27, 5, '#333', 'center', 600); text(c, 'teambuilding', R - 45, s2 - 21, 5, '#333', 'center', 600);
        circ(c, R - 33, s2 - 14, 4, '#c0392b'); line(c, R - 35, s2 - 11, R - 37, s2 - 5, '#c0392b', 2); line(c, R - 31, s2 - 11, R - 29, s2 - 5, '#c0392b', 2);
        // --- spodní police: politá klávesnice, myš z roku 1998, poslední funkční toner, čestné místo ---
        box(c, L + 10, s3 - 12, 56, 11, '#2b2b2b', 2); for (let i = 0; i < 10; i++) box(c, L + 13 + i * 5, s3 - 10, 3.5, 3, '#666');
        ell(c, L + 30, s3 - 6, 9, 3, 'rgba(111,78,55,.9)');
        ell(c, L + 84, s3 - 5, 8, 5, '#d6d0be'); line(c, L + 84, s3 - 10, L + 84, s3 - 5, '#a8a290', 1);
        c.strokeStyle = '#555'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(L + 92, s3 - 6); c.quadraticCurveTo(L + 100, s3 - 14, L + 106, s3 - 4); c.stroke();
        box(c, x - 2, s3 - 18, 34, 17, '#111', 3); box(c, x + 2, s3 - 14, 26, 7, '#f2c14e', 1); text(c, 'TONER', x + 15, s3 - 10.5, 4.5, '#111', 'center', 800);
        const ex = R - 46;
        if (U.val(o.trophy, g)) {
          // podprsenka jako nová trofej
          c.fillStyle = '#e84393'; c.beginPath(); c.arc(ex - 9, s3 - 10, 9, Math.PI, 0); c.fill(); c.beginPath(); c.arc(ex + 9, s3 - 10, 9, Math.PI, 0); c.fill();
          line(c, ex - 18, s3 - 10, ex + 18, s3 - 10, '#b52a72', 2); line(c, ex - 16, s3 - 12, ex - 22, s3 - 26, '#b52a72', 1.4); line(c, ex + 16, s3 - 12, ex + 22, s3 - 26, '#b52a72', 1.4);
          box(c, ex - 18, s3 - 6, 36, 6, '#fff', 1); text(c, 'V. 2026 (údajně)', ex, s3 - 3, 4, '#333', 'center', 700);
        } else {
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([3, 3]); c.lineWidth = 1; c.strokeRect(ex - 22, s3 - 26, 44, 24); c.setLineDash([]);
          box(c, ex - 20, s3 - 9, 40, 7, '#fff', 1); text(c, 'REZERVOVÁNO', ex, s3 - 5.5, 4.5, '#c0392b', 'center', 800);
        }
        // sklo: odlesky a svislé spoje dvířek
        c.fillStyle = 'rgba(200,235,255,.08)'; c.fillRect(L, top, w, h - 26);
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 9;
        c.beginPath(); c.moveTo(L + 30, top + 10); c.lineTo(L + 70, top + 70); c.stroke();
        c.beginPath(); c.moveTo(x + 40, top + 100); c.lineTo(x + 70, top + 150); c.stroke();
        line(c, x, top, x, y - 26, 'rgba(255,255,255,.35)', 1.5);
        circ(c, x - 6, top + 100, 2, '#bfc5cc'); circ(c, x + 6, top + 100, 2, '#bfc5cc');
      },
    },
    robovac: {
      w: 56, h: 26, d: 0,
      draw(c, o, t) {
        const range = o.range || 160;
        const k = Math.sin(t * 0.45), x = o.x + k * range, y = o.y;
        o.vx = x; // aktuální poloha (kvůli klikání stačí střed trasy)
        ell(c, x, y, 30, 8, 'rgba(0,0,0,.2)');
        ell(c, x, y - 8, 28, 10, '#2b2b2b'); ell(c, x, y - 12, 26, 9, '#3d3d3d');
        circ(c, x + (Math.cos(t * 0.45) > 0 ? 18 : -18), y - 12, 2.5, Math.floor(t * 3) % 2 ? '#3ddc84' : '#0d3d22');
        // "mina" z kartonu a izolepy
        box(c, x - 13, y - 30, 26, 14, '#b08850', 3);
        box(c, x - 13, y - 25, 26, 4, '#d9d2b4');
        line(c, x, y - 30, x + 6, y - 40, '#c0392b', 2);
        circ(c, x + 6, y - 41, 2.5, '#e74c3c');
        text(c, 'MINA', x, y - 22, 6, '#222', 'center', 800);
      },
    },
    // ---------- WC ----------
    // umyvadlo na zdi se zrcadlem (y = spodní hrana zdi)
    washbasin: {
      wall: true, w: 120, h: 215,
      draw(c, o, t) {
        const { x, y } = o, mT = y - 215, mW = 92, mH = 82;
        box(c, x - mW / 2 - 5, mT - 5, mW + 10, mH + 10, '#9aa5ad', 4);
        const mg = c.createLinearGradient(x - mW / 2, mT, x + mW / 2, mT + mH);
        mg.addColorStop(0, '#e3edf2'); mg.addColorStop(0.5, '#b7c9d4'); mg.addColorStop(1, '#e8f0f4');
        box(c, x - mW / 2, mT, mW, mH, mg, 3);
        line(c, x - 32, mT + 12, x - 14, mT + 32, 'rgba(255,255,255,.75)', 3);
        line(c, x - 20, mT + 10, x - 4, mT + 28, 'rgba(255,255,255,.5)', 2);
        if (o.note) { c.save(); c.translate(x + 30, mT + 14); c.rotate(0.12); box(c, -10, -8, 20, 16, '#ffe14d', 1); c.restore(); }
        // sifon
        box(c, x - 5, y - 64, 10, 52, '#b8c0c6', 3);
        ell(c, x, y - 14, 9, 5, '#b8c0c6');
        // keramika
        c.fillStyle = '#fbfbfb'; c.beginPath();
        c.moveTo(x - 48, y - 96); c.lineTo(x + 48, y - 96);
        c.quadraticCurveTo(x + 44, y - 62, x, y - 60); c.quadraticCurveTo(x - 44, y - 62, x - 48, y - 96);
        c.fill(); c.strokeStyle = '#cfd6db'; c.lineWidth = 2; c.stroke();
        box(c, x - 52, y - 102, 104, 9, '#f2f4f5', 4);
        ell(c, x, y - 93, 34, 4, '#d5dee4');
        // baterie a kapka
        box(c, x - 4, y - 124, 8, 24, '#aab3bc', 2); box(c, x - 4, y - 124, 20, 6, '#aab3bc', 2);
        circ(c, x - 12, y - 116, 4, '#5dade2');
        if (o.drip) { const k = (t * 0.9 + x * 0.013) % 1; circ(c, x + 13, y - 116 + k * 20, 1.8, `rgba(120,180,230,${1 - k * 0.6})`); }
        // mýdlo (soap: 'empty' = prázdný dávkovač)
        const soap = o.soapColor || '#f8c3d4';
        if (o.soap === 'empty') { c.strokeStyle = '#b0bcc4'; c.lineWidth = 1.5; c.strokeRect(x + 28, y - 120, 14, 18); box(c, x + 31, y - 126, 8, 6, '#999', 1); }
        else { box(c, x + 28, y - 120, 14, 18, soap, 3); box(c, x + 31, y - 126, 8, 6, '#999', 1); }
      },
    },
    // pisoár na zdi; fly = muška na terčíku, divider = přepážka vpravo, outOfOrder = cedulka
    urinal: {
      wall: true, w: 66, h: 175,
      draw(c, o) {
        const { x, y } = o;
        box(c, x - 3, y - 172, 6, 62, '#b8c0c6', 2); circ(c, x, y - 112, 6, '#aab3bc');
        c.fillStyle = '#fbfbfb'; c.beginPath();
        c.moveTo(x - 24, y - 108); c.lineTo(x + 24, y - 108);
        c.quadraticCurveTo(x + 32, y - 60, x + 17, y - 28); c.lineTo(x - 17, y - 28);
        c.quadraticCurveTo(x - 32, y - 60, x - 24, y - 108);
        c.fill(); c.strokeStyle = '#cfd6db'; c.lineWidth = 2; c.stroke();
        ell(c, x, y - 60, 13, 22, '#e3e9ed');
        if (o.fly) { ell(c, x, y - 54, 2.6, 1.8, '#222'); line(c, x - 2, y - 55, x - 6, y - 58, '#555', 1); line(c, x + 2, y - 55, x + 6, y - 58, '#555', 1); }
        if (o.outOfOrder) {
          box(c, x - 26, y - 98, 52, 20, '#f2c14e', 2); text(c, 'MIMO PROVOZ', x, y - 88, 7, '#222', 'center', 800);
          line(c, x - 20, y - 76, x + 20, y - 40, 'rgba(192,57,43,.6)', 3); line(c, x + 20, y - 76, x - 20, y - 40, 'rgba(192,57,43,.6)', 3);
        }
        if (o.divider) { box(c, x + 44, y - 150, 7, 128, '#90a4ae', 2); box(c, x + 44, y - 150, 7, 4, '#78909c', 1); }
      },
    },
    // zásobník na papírové utěrky (y = spodní hrana přístroje)
    towels: {
      wall: true, w: 70, h: 80,
      draw(c, o, t) {
        const { x, y } = o;
        box(c, x - 33, y - 78, 66, 78, '#eceff1', 7);
        box(c, x - 33, y - 78, 66, 10, '#cfd8dc', 5);
        box(c, x - 22, y - 60, 44, 22, 'rgba(0,0,0,.07)', 4);
        box(c, x - 18, y - 52, 36, 8, '#ffffff', 2);
        text(c, o.label || 'TAHEJ', x, y - 25, 8, '#78909c', 'center', 800);
        box(c, x - 26, y - 9, 52, 6, '#b0bec5', 3);
        const sway = Math.sin(t * 1.6 + x) * 1.2;
        c.fillStyle = '#fafafa'; c.beginPath();
        c.moveTo(x - 16, y - 5); c.lineTo(x + 16, y - 5); c.lineTo(x + 14 + sway, y + 20); c.lineTo(x - 15 + sway, y + 22); c.closePath(); c.fill();
        c.strokeStyle = '#d5dbdf'; c.lineWidth = 1; c.stroke();
      },
    },

    // ---------- MARKETING ----------
    // neonový nápis na zdi
    neon: {
      wall: true, w: 280, h: 56,
      draw(c, o, t) {
        const { x, y } = o, col = o.color || '#ff4fd8', size = o.size || 26;
        const off = o.flicker && Math.floor(t * 9) % 41 === 0;
        box(c, x - o.w / 2, y - o.h, o.w, o.h, 'rgba(30,20,40,.07)', 8);
        line(c, x - o.w / 2 + 20, y - o.h - 18, x - o.w / 2 + 30, y - o.h, '#888', 1);
        line(c, x + o.w / 2 - 20, y - o.h - 18, x + o.w / 2 - 30, y - o.h, '#888', 1);
        c.save();
        if (!off) { c.shadowColor = col; c.shadowBlur = 20; }
        text(c, o.text || 'NEON', x, y - o.h / 2, size, off ? shade(col, -0.55) : col, 'center', 800);
        c.restore();
      },
    },
    // ring light se stativem a mobilem uprostřed
    ringlight: {
      w: 80, h: 210, d: 16,
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 70);
        line(c, x, y - 120, x - 30, y, '#2b2b2b', 3); line(c, x, y - 120, x + 30, y, '#2b2b2b', 3); line(c, x, y - 120, x + 4, y - 4, '#2b2b2b', 3);
        line(c, x, y - 120, x, y - 156, '#2b2b2b', 4);
        c.save(); c.shadowColor = 'rgba(255,250,230,.95)'; c.shadowBlur = 22;
        c.strokeStyle = '#fffbea'; c.lineWidth = 7; c.beginPath(); c.arc(x, y - 182, 26, 0, Math.PI * 2); c.stroke();
        c.restore();
        box(c, x - 7, y - 194, 14, 24, '#1d1d1f', 3); box(c, x - 5, y - 191, 10, 17, '#6c5ce7', 2);
        circ(c, x + 20, y - 202, 2.5, '#e74c3c'); // REC
      },
    },
    // sedací vak
    beanbag: {
      w: 100, h: 66, d: 26,
      draw(c, o) {
        const { x, y } = o, col = o.color || '#e17055';
        shadow(c, x, y, 100);
        c.fillStyle = col; c.beginPath();
        c.moveTo(x - 48, y - 4); c.quadraticCurveTo(x - 58, y - 46, x - 20, y - 60);
        c.quadraticCurveTo(x + 8, y - 68, x + 30, y - 52); c.quadraticCurveTo(x + 58, y - 34, x + 48, y - 4); c.closePath(); c.fill();
        ell(c, x - 2, y - 38, 26, 9, shade(col, -0.18));
        c.strokeStyle = shade(col, -0.28); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 22, y - 58); c.quadraticCurveTo(x - 10, y - 30, x - 28, y - 6); c.stroke();
      },
    },
    // psí pelíšek (bowl = miska vedle)
    dogbed: {
      under: true, w: 100, h: 34, d: 0,
      draw(c, o) {
        const { x, y } = o, col = o.color || '#8e6c8a';
        ell(c, x, y - 10, 48, 15, shade(col, -0.25)); ell(c, x, y - 12, 44, 12, col); ell(c, x, y - 11, 32, 7, shade(col, 0.25));
        if (o.bowl) { ell(c, x + 66, y - 4, 15, 6, '#c0392b'); ell(c, x + 66, y - 6, 11, 3.5, '#85c1e9'); }
        // okousaná kost
        box(c, x - 12, y - 16, 24, 5, '#f5efe0', 2); circ(c, x - 12, y - 16, 3.5, '#f5efe0'); circ(c, x - 12, y - 12, 3.5, '#f5efe0'); circ(c, x + 12, y - 16, 3.5, '#f5efe0'); circ(c, x + 12, y - 12, 3.5, '#f5efe0');
      },
    },
    // psí hovínko na podlaze (flies = počet much, stink: false = bez výparů)
    poop: {
      under: true, w: 40, h: 34, d: 0,
      draw(c, o, t) {
        const { x, y } = o;
        ell(c, x, y - 2, 15, 4, 'rgba(0,0,0,.18)');
        ell(c, x, y - 6, 13, 6, '#6b4423'); ell(c, x, y - 11, 10, 5, '#7a4e2a'); ell(c, x + 1, y - 15, 6.5, 4, '#86582f');
        c.fillStyle = '#86582f'; c.beginPath(); c.moveTo(x - 2, y - 18); c.quadraticCurveTo(x + 4, y - 25, x + 5, y - 17); c.fill();
        for (let i = 0; i < (o.flies ?? 2); i++) { const a = t * (3 + i) + i * 2.1; circ(c, x + Math.cos(a) * 14, y - 28 + Math.sin(a * 1.3) * 6, 1.6, '#222'); }
        if (o.stink !== false) for (let i = 0; i < 2; i++) {
          const k = (t * 0.45 + i / 2) % 1, bx = x - 6 + i * 12;
          c.strokeStyle = `rgba(130,150,60,${0.55 * (1 - k)})`; c.lineWidth = 1.5; c.beginPath();
          c.moveTo(bx, y - 20 - k * 30); c.quadraticCurveTo(bx + 5, y - 26 - k * 30, bx, y - 32 - k * 30); c.quadraticCurveTo(bx - 5, y - 38 - k * 30, bx, y - 44 - k * 30); c.stroke();
        }
      },
    },
    // pes: buď pobíhá po trase (route), nebo sedí (still + sit). Poloha se počítá v pos() a kreslí se z o.pose.
    dog: {
      w: 84, h: 64, d: 0,
      pos(o, t) {
        if (o.still) return { x: o.x, y: o.y, dir: o.face || 1, run: 0 };
        const r = o.route, a = t * (o.speed || 0.4) + (o.phase || 0);
        return {
          x: (r.x1 + r.x2) / 2 + ((r.x2 - r.x1) / 2) * Math.sin(a),
          y: (r.y1 + r.y2) / 2 + ((r.y2 - r.y1) / 2) * Math.sin(a * 1.7 + (o.phase || 0)),
          dir: Math.cos(a) >= 0 ? 1 : -1, run: Math.abs(Math.cos(a)),
        };
      },
      draw(c, o, t) {
        const p = o.pose || { x: o.x, y: o.y, dir: 1, run: 0 }, k = o.size || 1;
        const coat = o.coat || '#d98e3a', belly = o.belly || '#fff3e0', dark = shade(coat, -0.28), legH = o.legs || 14;
        shadow(c, p.x, p.y, 58 * k);
        c.save(); c.translate(p.x, p.y); c.scale(p.dir * k, k);
        const wag = Math.sin(t * (p.run > 0.2 ? 14 : 7)) * 0.5;
        let hx, hy;
        if (o.sit) {
          ell(c, -14, -9, 15, 10, coat); ell(c, -4, -2, 9, 3, dark);
          c.save(); c.translate(-26, -6); c.rotate(0.15 + wag * 0.4); box(c, -16, -3, 18, 6, coat, 3); c.restore();
          c.save(); c.translate(-2, -26); c.rotate(-0.7); ell(c, 0, 0, 24, 12, coat); ell(c, 3, 6, 16, 5, belly); c.restore();
          line(c, 10, -26, 10, -2, dark, 5); line(c, 17, -26, 17, -2, coat, 5);
          hx = 18; hy = -52 + Math.sin(t * 0.9) * 1.2;
        } else {
          const by = -legH - 12, ph = t * 15, amp = 7 * p.run;
          for (const [lx, off, back] of [[-19, 0, 1], [12, Math.PI, 1], [-11, Math.PI, 0], [20, 0, 0]]) {
            const sw = Math.sin(ph + off) * amp;
            line(c, lx, by + 6, lx + sw, -2, back ? shade(dark, -0.15) : dark, 5);
          }
          c.save(); c.translate(-26, by - 4); c.rotate(-0.9 + wag); box(c, -2, -16, 5, 16, coat, 3); c.restore();
          ell(c, 0, by, 27, 12, coat); ell(c, 2, by + 5, 19, 5, belly);
          hx = 27; hy = by - 13 + Math.sin(ph * 2) * 1.5 * p.run;
        }
        ell(c, hx, hy, 13, 11, coat);
        if (o.ears === 'up') {
          c.fillStyle = coat; c.beginPath(); c.moveTo(hx - 10, hy - 5); c.lineTo(hx - 6, hy - 22); c.lineTo(hx, hy - 8); c.fill();
          c.fillStyle = dark; c.beginPath(); c.moveTo(hx - 1, hy - 8); c.lineTo(hx + 3, hy - 23); c.lineTo(hx + 8, hy - 7); c.fill();
        }
        ell(c, hx + 11, hy + 4, 8, 6, o.muzzle || belly);
        circ(c, hx + 18, hy + 2, 3, '#1b1b1b');
        circ(c, hx + 3, hy - 3, 2.5, '#1b1b1b'); circ(c, hx + 4, hy - 4, 0.9, '#fff');
        if (o.ears !== 'up') ell(c, hx - 6, hy + 3, 5, 10, dark);
        if (p.run > 0.2 || o.still) box(c, hx + 11, hy + 8, 5, 7, '#e8697a', 3);
        line(c, hx - 9, hy + 5, hx - 5, hy + 11, o.collar || '#c0392b', 3);
        c.restore();
      },
    },

    // ---------- SKLAD ----------
    // skladový regál s krabicemi (label = nápis na krabicích, sign = cedulka nahoře); třese se po nárazu krávy
    rack: {
      w: 260, h: 300, d: 40,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2, bt = BUMPS[o.id];
        const sh = bt != null && t - bt >= 0 && t - bt < 0.8 ? Math.sin((t - bt) * 42) * 4 * (1 - (t - bt) / 0.8) : 0;
        shadow(c, x, y, w);
        c.save(); c.translate(sh, 0);
        const lh = 64, levels = 4;
        for (const ux of [L + 2, L + w - 10]) box(c, ux, y - 272, 8, 272, '#2f6db5', 2);
        for (let i = 0; i <= levels; i++) box(c, L, y - 10 - i * lh, w, 7, '#e67e22', 2);
        for (let i = 0; i < levels; i++) {
          const by = y - 10 - i * lh;
          let bx = L + 14;
          for (let n = 0; n < 8; n++) {
            const s = ((o.seed || 1) * 131 + i * 37 + n * 53) % 97, bw = 34 + (s % 22), bh = 22 + ((s * 7) % 30);
            if (bx + bw > L + w - 14) break;
            if (s % 7 !== 0) {
              box(c, bx, by - bh, bw, bh, ['#c49a6c', '#b08850', '#d2b48c'][s % 3], 2);
              line(c, bx + bw / 2, by - bh, bx + bw / 2, by, 'rgba(0,0,0,.15)', 2);
              if (o.label && s % 3 === 0 && bw > 40) { box(c, bx + 4, by - bh + 4, bw - 8, 9, '#f5f5f5', 1); text(c, o.label, bx + bw / 2, by - bh + 8.5, 6, '#333', 'center', 800); }
            }
            bx += bw + 6;
          }
        }
        if (o.sign) { box(c, x - 26, y - 298, 52, 22, '#2c3e50', 3); text(c, o.sign, x, y - 287, 11, '#fff', 'center', 800); }
        c.restore();
      },
    },
    // robotická „kráva“: nosí balíky mezi x1 a x2, přešlapuje, občas narazí do regálu (rack) nebo upadne (falls)
    robocow: {
      w: 130, h: 116, d: 0,
      pos(o, t) {
        if (o.mode === 'rogue') return rogueCow(o, t);
        if (o.mode === 'scared') return scaredCow(o, t);
        const P = o.period || 24, T = t + (o.phase || 0), n = Math.floor(T / P), u = T - n * P;
        const x1 = o.x1, x2 = o.x2, v = (x2 - x1) / 8;
        const bump = o.rack && n % 3 === 0, fall = o.falls && n % 3 === 1;
        let x = x1, dir = 1, state = 'walk', tip = 0, carry = false, jolt = 0;
        if (u < 8) {
          carry = true; x = x1 + v * u;
          if (bump && u > 7.2) x = x1 + v * 7.2 + (u - 7.2) * v * 1.25; // rozjede se a vrazí do regálu
        } else if (u < 11) {
          x = x2; state = 'idle';
          if (bump && u - 8 < 1.5) {
            const k = u - 8;
            state = 'bump'; x = x2 + 0.2 * v * Math.max(0, 1 - k / 0.25);
            jolt = Math.sin(k * 30) * 0.12 * (1 - k / 1.5);
            BUMPS[o.rack] = t - k;
          }
        } else if (u < 19 || fall) {
          dir = -1;
          if (!fall || u < 13) x = x2 - v * (u - 11);
          else if (u < 18.4) {
            const k = u - 13;
            x = x2 - 2 * v;
            state = k < 0.6 ? 'tipping' : k < 4.6 ? 'fallen' : 'rising';
            tip = k < 0.6 ? k / 0.6 : k < 4.6 ? 1 : 1 - (k - 4.6) / 0.8;
          } else { x = x2 - 2 * v - (u - 18.4) * (6 * v / 5.6); carry = u > 23.6; }
        } else { x = x1; state = 'idle'; carry = u > 21; }
        return { x, y: o.y, dir, state, tip, carry, jolt };
      },
      draw(c, o, t) {
        const p = o.pose || { x: o.x, y: o.y, dir: 1, state: 'idle', tip: 0 };
        const { x, y, dir } = p, side = o.fallSide || 1;
        shadow(c, x, y, 112);
        c.save(); c.translate(x, y);
        if (p.tip) { c.translate(0, 22 * p.tip - 54); c.rotate(p.tip * Math.PI * side); c.translate(0, 54); }
        if (p.jolt) c.rotate(p.jolt);
        c.scale(dir, 1);
        const moving = p.state === 'walk' || p.state === 'flee', flail = p.state === 'fallen';
        const hipY = -54 + (moving ? Math.sin(t * 14) * 1.5 : 0);
        for (const [hx, off, back] of [[-30, 0, 1], [24, Math.PI, 1], [-38, Math.PI, 0], [30, 0, 0]]) {
          const ph = t * (moving ? (p.fast ? 13 : 7) : p.state === 'rage' ? 11 : 5) + off;
          let fx = hx, lift = 0;
          if (moving) { fx = hx + Math.sin(ph) * 12; lift = Math.max(0, Math.cos(ph)) * 7; }
          else if (!flail) lift = Math.max(0, Math.sin(ph * 1.3)) * (p.state === 'rage' ? 11 : 5); // přešlapování (porouchaná dupe)
          if (flail) { fx = hx + Math.sin(t * 13 + off * 1.7) * 16; lift = 10 + Math.cos(t * 11 + off) * 8; }
          const fy = -lift, kx = (hx + fx) / 2 + (hx > 0 ? 8 : -8), ky = (hipY + fy) / 2 - 2;
          const col = back ? '#454a51' : '#5d6168';
          line(c, hx, hipY, kx, ky, col, 6); line(c, kx, ky, fx, fy - 3, col, 5);
          circ(c, kx, ky, 3.5, '#33363b'); ell(c, fx, fy - 2, 6, 3, '#222');
        }
        box(c, -48, hipY - 32, 96, 36, '#f4f4f4', 12);
        ell(c, -24, hipY - 21, 11, 7, '#2b2b2b'); ell(c, 14, hipY - 10, 13, 6, '#2b2b2b'); ell(c, 33, hipY - 25, 6, 4, '#2b2b2b'); ell(c, -40, hipY - 7, 5, 4, '#2b2b2b');
        box(c, -48, hipY - 4, 96, 6, '#f2c14e', 2);
        box(c, 42, hipY - 40, 26, 22, '#3d4045', 6);
        line(c, 47, hipY - 40, 42, hipY - 50, '#3d4045', 3); line(c, 60, hipY - 40, 64, hipY - 50, '#3d4045', 3);
        const led = p.led || (flail || p.state === 'tipping' ? (Math.floor(t * 6) % 2 ? '#e74c3c' : '#5a1a14') : p.state === 'bump' ? '#f39c12' : '#3ddc84');
        circ(c, 60, hipY - 30, 3.5, led);
        if (p.carry) { box(c, -28, hipY - 58, 52, 26, '#b08850', 3); box(c, -28, hipY - 49, 52, 5, '#d9d2b4'); }
        c.save(); c.scale(dir, 1); text(c, o.label || 'KRÁVA', 0, hipY - 1, 6, '#5d4a00', 'center', 800); c.restore();
        c.restore();
        if (p.state === 'bump') for (let i = 0; i < 4; i++) {
          const a = t * 6 + i * Math.PI / 2;
          text(c, '✦', x + dir * 56 + Math.cos(a) * 18, y - 104 + Math.sin(a) * 6, 12, '#f2c14e', 'center', 800);
        }
        if (p.state === 'rage') for (let i = 0; i < 3; i++) text(c, '!', x + dir * (40 + i * 11), y - 112 - Math.abs(Math.sin(t * 9 + i)) * 8, 16, '#e74c3c', 'center', 900);
        if (o.mode === 'rogue' && Math.floor(t * 1.7) % 3 === 0) { // jiskry z poškozené hlavy
          const k = (t * 1.7) % 1;
          text(c, '✦', x + dir * 66 + Math.sin(t * 40) * 6, y - 92 - k * 14, 10, '#f2c14e', 'center', 800);
        }
      },
    },
    // rolovací vrata (rampa); open = jak moc jsou vytažená, inside: 'warehouse' | 'outside' = co je vidět skrz
    rollgate: {
      wall: true, w: 190, h: 215,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 12, y - h - 14, w + 24, h + 14, '#3d4247', 3);
        c.save(); c.beginPath(); c.rect(L - 12, y - h - 14, w + 24, 12); c.clip();
        for (let i = 0; i * 16 < w + 40; i++) {
          const bx = L - 20 + i * 16; c.fillStyle = i % 2 ? '#f2c14e' : '#222';
          c.beginPath(); c.moveTo(bx, y - h - 14); c.lineTo(bx + 10, y - h - 14); c.lineTo(bx + 2, y - h - 2); c.lineTo(bx - 8, y - h - 2); c.fill();
        }
        c.restore();
        const oh = h * (U.val(o.open, g) ?? 0.42);
        box(c, L, y - h, w, h, '#1a1d21');
        if (oh < 12) { /* zavřeno: dovnitř není vidět */ } else if (o.inside === 'warehouse') {
          box(c, L + 14, y - oh + 8, 8, oh - 8, 'rgba(47,109,181,.55)'); box(c, L + 14, y - oh * 0.55, 70, 5, 'rgba(230,126,34,.55)');
          box(c, L + 26, y - oh * 0.55 - 26, 30, 26, 'rgba(176,136,80,.6)'); box(c, L + 110, y - 34, 40, 34, 'rgba(176,136,80,.5)');
        } else if (o.inside === 'outside') box(c, L, y - oh, w, oh, 'rgba(150,175,195,.45)');
        for (let ly = y - h; ly < y - oh; ly += 12) { box(c, L, ly, w, 11, '#9aa3ab'); box(c, L, ly + 9, w, 2, '#7d868e'); }
        box(c, L, y - oh - 6, w, 7, '#5d656c', 2);
        if (oh < 1) { c.strokeStyle = '#8a8f94'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 30, 6, Math.PI, 0); c.stroke(); box(c, x - 9, y - 30, 18, 14, '#c9a227', 2); }
        if (o.sign) { box(c, x - 74, y - h - 50, 148, 26, '#2c3e50', 4); text(c, o.sign, x, y - h - 37, 12, '#fff', 'center', 700); }
        box(c, x - 60, y + 4, 120, 14, 'rgba(60,50,40,0.35)', 4);
      },
    },
    // žlutá bezpečnostní čára na podlaze
    safetyline: {
      under: true, w: 600, h: 8, d: 0,
      draw(c, o) { const L = o.x - o.w / 2; for (let bx = L; bx < L + o.w; bx += 44) box(c, bx, o.y - 4, 28, 6, 'rgba(242,193,78,.8)', 1); },
    },
    // nabíjecí stanice pro robotické krávy
    charger: {
      w: 100, h: 60, d: 20,
      draw(c, o, t) {
        const { x, y } = o;
        shadow(c, x, y, 96);
        box(c, x - 46, y - 12, 92, 12, '#4a4f57', 3);
        box(c, x + 24, y - 60, 22, 50, '#5d656c', 3);
        circ(c, x + 35, y - 49, 4, Math.floor(t * 2) % 2 ? '#3ddc84' : '#0d3d22');
        c.fillStyle = '#f2c14e'; c.beginPath();
        c.moveTo(x - 4, y - 11); c.lineTo(x + 6, y - 11); c.lineTo(x + 1, y - 6); c.lineTo(x + 7, y - 6); c.lineTo(x - 6, y + 0); c.lineTo(x - 1, y - 6); c.lineTo(x - 7, y - 6); c.closePath(); c.fill();
      },
    },
    // kovový regál v dílně (stojny s dírkami, plechové police); věci na policích podle seed, label = popisek prázdné krabice nahoře
    shelving: {
      w: 150, h: 236, d: 30,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, H = 226, lv = 4, gap = (H - 14) / lv;
        shadow(c, x, y, w);
        for (const ux of [L, L + w - 7]) {
          box(c, ux, y - H, 7, H, '#8c939b', 1);
          for (let k = 10; k < H - 6; k += 13) box(c, ux + 2, y - H + k, 3, 6, '#5f666d');
        }
        for (let i = 0; i <= lv; i++) { const sy = y - 8 - i * gap; box(c, L + 2, sy, w - 4, 6, '#a3aab1', 1); box(c, L + 2, sy + 5, w - 4, 2, '#6d747b'); }
        c.save(); c.beginPath(); c.rect(L + 7, y - H, w - 14, H); c.clip();
        for (let i = 0; i < lv; i++) {
          const sy = y - 8 - i * gap; // horní hrana police, věci na ní stojí
          let bx = L + 12;
          for (let n = 0; n < 6 && bx < L + w - 20; n++) {
            const hv = Math.sin((o.seed || 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453, s = Math.floor((hv - Math.floor(hv)) * 89), kind = s % 7;
            if (i === lv - 1 && n === 0 && o.label) { // prázdná krabice s popiskem
              box(c, bx, sy - 30, 58, 30, '#c49a6c', 2); box(c, bx + 4, sy - 34, 50, 6, '#b08850', 1);
              box(c, bx + 5, sy - 22, 48, 11, '#f5f5f5', 1); text(c, o.label, bx + 29, sy - 16.5, 7, '#c0392b', 'center', 800);
              bx += 66; continue;
            }
            if (kind === 0) { // plechovka barvy
              box(c, bx, sy - 24, 20, 24, ['#c0392b', '#2980b9', '#f1c40f', '#ecf0f1'][s % 4], 2); ell(c, bx + 10, sy - 24, 10, 3, '#bdc3c7');
              box(c, bx, sy - 16, 20, 7, 'rgba(255,255,255,.55)'); bx += 26;
            } else if (kind === 1) { // klubko kabelu
              ell(c, bx + 15, sy - 14, 15, 14, ['#e67e22', '#2c3e50', '#27ae60'][s % 3]); ell(c, bx + 15, sy - 14, 6, 6, '#3d4247'); bx += 34;
            } else if (kind === 2) { // kufr s nářadím
              box(c, bx, sy - 20, 40, 20, '#c0392b', 3); box(c, bx + 13, sy - 26, 14, 4, '#222', 2); box(c, bx, sy - 12, 40, 3, '#7b241c'); bx += 46;
            } else if (kind === 3) { // role izolepy
              for (const d of [9, 25]) { ell(c, bx + d, sy - 9, 9, 9, '#bfc4c9'); ell(c, bx + d, sy - 9, 4, 4, '#5f666d'); }
              bx += 38;
            } else if (kind === 4) { // sklenice se šroubky
              box(c, bx, sy - 18, 16, 18, 'rgba(200,225,235,.7)', 3); box(c, bx + 2, sy - 9, 12, 8, '#7f8c8d', 2); box(c, bx - 1, sy - 21, 18, 4, '#c0392b', 1); bx += 22;
            } else if (kind === 5) bx += 18; // mezera
            else { // krabice
              const bw = 30 + (s % 14), bh = 18 + (s % 12);
              box(c, bx, sy - bh, bw, bh, ['#c49a6c', '#b08850', '#d2b48c'][s % 3], 2); line(c, bx + bw / 2, sy - bh, bx + bw / 2, sy, 'rgba(0,0,0,.15)', 2); bx += bw + 6;
            }
          }
        }
        c.restore();
      },
    },
    // velká nádrž na šedou vodu (střecha): válec na nohách, žebřík, cedule, kohout dole, holubí trus na víku
    watertank: {
      w: 240, h: 320, d: 60,
      draw(c, o, t) {
        const { x, y } = o, R = 100, top = y - 300;
        shadow(c, x, y, 230);
        for (const lx of [-80, -30, 30, 80]) box(c, x + lx - 5, y - 70, 10, 70, '#5d656c', 1);
        box(c, x - 100, y - 76, 200, 10, '#4a4f57', 2);
        box(c, x - R, top + 20, 2 * R, 210, '#9aa3ab', 6);
        ell(c, x, top + 20, R, 18, '#b4bcc3'); ell(c, x, top + 20, R - 10, 13, '#8a9299');
        for (let k = 0; k < 4; k++) box(c, x - R, top + 60 + k * 45, 2 * R, 4, 'rgba(0,0,0,.12)');
        box(c, x - 70, top + 104, 140, 34, '#f2c14e', 3);
        text(c, 'ŠEDÁ VODA', x, top + 116, 12, '#2c3e50', 'center', 900); text(c, 'NEPITNÁ', x, top + 130, 9, '#c0392b', 'center', 800);
        line(c, x + R - 18, top + 10, x + R - 18, y - 70, '#6d747b', 3); line(c, x + R - 2, top + 10, x + R - 2, y - 70, '#6d747b', 3);
        for (let ly = top + 22; ly < y - 70; ly += 18) line(c, x + R - 18, ly, x + R - 2, ly, '#6d747b', 2);
        box(c, x - 64, y - 98, 28, 10, '#7f8c8d', 2); box(c, x - 42, y - 94, 6, 14, '#7f8c8d', 1); circ(c, x - 56, y - 102, 5, '#c0392b');
        const k = (t * 1.3) % 1; circ(c, x - 39, y - 78 + k * 30, 2, `rgba(140,150,120,${1 - k})`);
        for (let i = 0; i < 7; i++) ell(c, x - 80 + i * 26, top + 20 + ((i * 7) % 5), 6, 3, '#f4f1ea');
        for (let i = 0; i < 5; i++) ell(c, x - 70 + i * 34, top + 60 + ((i * 11) % 120), 3, 6, 'rgba(244,241,234,.8)');
      },
    },
    // heliport: kruh s H na střeše
    helipad: {
      under: true, w: 560, h: 160, d: 0,
      draw(c, o) {
        const { x, y } = o;
        ell(c, x, y, 270, 70, '#4d5257'); ell(c, x, y, 250, 62, '#575c61');
        c.strokeStyle = '#f2c14e'; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y, 230, 56, 0, 0, Math.PI * 2); c.stroke();
        box(c, x - 80, y - 24, 22, 48, '#f0f0f0'); box(c, x + 58, y - 24, 22, 48, '#f0f0f0'); box(c, x - 58, y - 7, 116, 14, '#f0f0f0');
      },
    },
    // firemní vrtulník
    helicopter: {
      w: 460, h: 190, d: 70,
      draw(c, o, t) {
        const { x, y } = o, col = o.color || '#1f3a5f';
        shadow(c, x, y, 380);
        box(c, x - 120, y - 8, 220, 7, '#2b2f33', 3); box(c, x - 90, y - 28, 6, 22, '#2b2f33'); box(c, x + 50, y - 28, 6, 22, '#2b2f33');
        c.fillStyle = col; c.beginPath(); c.moveTo(x + 70, y - 82); c.lineTo(x + 250, y - 104); c.lineTo(x + 250, y - 90); c.lineTo(x + 70, y - 56); c.closePath(); c.fill();
        box(c, x + 236, y - 132, 18, 44, shade(col, -0.15), 4);
        const a = t * 0.5; line(c, x + 245 + Math.cos(a) * 22, y - 110 + Math.sin(a) * 22, x + 245 - Math.cos(a) * 22, y - 110 - Math.sin(a) * 22, '#333', 3);
        c.save(); c.beginPath(); c.ellipse(x - 10, y - 76, 105, 52, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.clip();
        c.fillStyle = 'rgba(170,215,240,.9)'; c.beginPath(); c.ellipse(x - 100, y - 86, 58, 40, 0, 0, Math.PI * 2); c.fill();
        box(c, x - 10, y - 104, 56, 30, 'rgba(170,215,240,.8)', 6);
        box(c, x - 115, y - 46, 230, 6, shade(col, 0.25));
        c.restore();
        text(c, 'CORPORA', x + 25, y - 58, 12, '#f2c14e', 'center', 900);
        box(c, x - 16, y - 138, 32, 12, '#2b2f33', 3);
        const sw = Math.sin(t * 0.8) * 2;
        line(c, x - 220, y - 138 + sw, x + 200, y - 142 - sw, '#2b2f33', 5);
      },
    },
    // holub: zobe ze země, občas pokývá hlavou
    pigeon: {
      w: 40, h: 34, d: 0,
      draw(c, o, t) {
        const { x, y } = o, f = o.flip ? -1 : 1, pk = Math.pow(Math.max(0, Math.sin(t * 2.2 + (o.seed || 0) * 1.7)), 8);
        c.save(); c.translate(x, y); c.scale(f, 1);
        ell(c, 0, 0, 12, 3, 'rgba(0,0,0,.18)');
        line(c, -2, -6, -3, 0, '#d35400', 1.6); line(c, 3, -6, 3, 0, '#d35400', 1.6);
        ell(c, -10, -13, 7, 4, '#6d7883');
        ell(c, 0, -12, 13, 8, '#8e9aa6');
        ell(c, 1, -14, 8, 4, '#7c8894');
        const hx = 10 + pk * 5, hy = -21 + pk * 15;
        line(c, 7, -16, hx, hy, '#6f8a8a', 6);
        circ(c, hx, hy, 5, '#7c8894'); circ(c, hx + 2, hy - 1, 1.2, '#111'); box(c, hx + 4, hy, 4, 2, '#e0b090');
        c.restore();
      },
    },
    // holubí trus na zemi
    birdpoop: {
      under: true, w: 70, h: 20, d: 0,
      draw(c, o) {
        const { x, y } = o, n = o.n || 3, sd = o.seed || 1;
        for (let i = 0; i < n; i++) {
          const dx = ((i * 37 + sd * 13) % 60) - 30, dy = ((i * 23 + sd * 7) % 16) - 8;
          ell(c, x + dx, y + dy, 6, 2.5, '#f4f1ea'); ell(c, x + dx + 1, y + dy, 2, 1, '#8a8f94');
        }
      },
    },
    // prosklené dveře; behind: 'heli' (heliport s vrtulníkem) | 'office' (ředitelna)
    glassdoor: {
      wall: true, w: 120, h: 210,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 8, y - h - 8, w + 16, h + 8, o.frame || '#5b3a24', 3);
        if (o.behind === 'heli') {
          const [s1, s2] = sky(g ? g.hour : 12), gr = c.createLinearGradient(0, y - h, 0, y);
          gr.addColorStop(0, s1); gr.addColorStop(1, s2); c.fillStyle = gr; c.fillRect(L, y - h, w, h);
          box(c, L, y - 60, w, 60, '#5a5f64');
          c.save(); c.beginPath(); c.rect(L, y - h, w, h); c.clip();
          c.fillStyle = '#1f3a5f'; c.beginPath(); c.ellipse(x - 4, y - 70, 40, 20, 0, 0, Math.PI * 2); c.fill();
          box(c, x + 26, y - 78, 60, 6, '#1f3a5f'); line(c, x - 70, y - 98, x + 60, y - 100, '#2b2f33', 3); box(c, x - 34, y - 52, 70, 3, '#2b2f33');
          c.restore();
        } else {
          box(c, L, y - h, w, h, '#4a3426');
          box(c, L, y - 70, w, 70, '#7b2d2d'); box(c, L + 10, y - h + 30, 50, 100, '#5b3a24', 2);
        }
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(L + 14, y - h + 40); c.lineTo(L + 54, y - h + 6); c.moveTo(L + 20, y - h + 80); c.lineTo(L + 90, y - h + 20); c.stroke();
        box(c, x - 2, y - h, 4, h, o.frame || '#5b3a24');
        box(c, x + 8, y - h * 0.52, 5, 26, '#d4af37', 2); box(c, x - 13, y - h * 0.52, 5, 26, '#d4af37', 2);
        if (o.sign) { box(c, x - 64, y - h - 40, 128, 26, '#2c3e50', 4); text(c, o.sign, x, y - h - 27, 12, '#fff', 'center', 700); }
      },
    },
    // plošina pro umývače oken na lanech; top = pohled ze střechy (jeřábek na atice a horní hrana plošiny)
    gondola: {
      w: 300, h: 200, d: 40,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2, sway = Math.sin(t * 0.7) * 2;
        if (o.top) {
          box(c, L + w - 6, y - 250, 14, 250, '#7f8c8d', 2);
          box(c, L - 10, y - 250, w + 24, 12, '#7f8c8d', 2);
          line(c, L + 20, y - 238, L + 20 + sway, y - 44, '#333', 2); line(c, L + w - 30, y - 238, L + w - 30 + sway, y - 44, '#333', 2);
          box(c, L + sway, y - 50, w, 8, '#f39c12', 2);
          for (let i = 0; i <= 6; i++) box(c, L + sway + i * (w / 6) - 2, y - 50, 4, 50, '#e67e22');
          if (o.sign) { box(c, x - 74, y - 290, 148, 26, '#2c3e50', 4); text(c, o.sign, x, y - 277, 12, '#fff', 'center', 700); }
          return;
        }
        line(c, L + 20, y - 480, L + 20 + sway, y - 120, '#333', 2); line(c, L + w - 20, y - 480, L + w - 20 + sway, y - 120, '#333', 2); // lana až ke střeše
        c.save(); c.translate(sway, 0);
        shadow(c, x, y, w);
        box(c, L, y - 30, w, 30, '#5d656c', 3);
        box(c, L, y - 120, w, 8, '#f39c12', 2);
        for (let i = 0; i <= 6; i++) box(c, L + i * (w / 6) - 2, y - 120, 4, 92, '#e67e22');
        box(c, L, y - 72, w, 4, '#e67e22');
        box(c, x + 70, y - 58, 26, 28, '#2980b9', 4); box(c, x + 74, y - 64, 18, 4, '#1f6391');
        line(c, x - 90, y - 34, x - 62, y - 110, '#7f8c8d', 3); box(c, x - 76, y - 116, 30, 6, '#2c3e50', 2);
        box(c, x - 62, y - 104, 124, 18, '#ffffff', 2); text(c, 'PRÁCE VE VÝŠKÁCH', x, y - 95, 8, '#c0392b', 'center', 900);
        c.restore();
      },
    },
    // kohoutek na užitkovou vodu se sběrným barelem (sklad vody): teče jen po kapkách
    tap: {
      w: 100, h: 270, d: 30,
      draw(c, o, t) {
        const { x, y } = o;
        box(c, x - 6, y - 270, 12, 172, '#7f8c8d', 2);
        box(c, x - 6, y - 104, 46, 12, '#7f8c8d', 3); box(c, x + 30, y - 100, 10, 14, '#7f8c8d', 2);
        circ(c, x, y - 128, 11, '#c0392b'); line(c, x - 11, y - 128, x + 11, y - 128, '#7b241c', 3); line(c, x, y - 139, x, y - 117, '#7b241c', 3);
        waterJug(c, x + 35, y, 0.08);
        const k = (t * 1.1) % 1; circ(c, x + 35, y - 84 + k * 22, 2.2, `rgba(90,160,230,${1 - k * 0.6})`);
      },
    },
    // stoh barelů na paletě (sklad vody); full = plné
    barrels: {
      w: 150, h: 130, d: 40,
      draw(c, o) {
        const { x, y } = o, n = o.n || 6;
        shadow(c, x, y, 140);
        box(c, x - 70, y - 10, 140, 10, '#8a6a4b', 2);
        for (let i = 0; i < n; i++) { const r = Math.floor(i / 3), k = i % 3; waterJug(c, x - 44 + k * 44 + (r % 2) * 22, y - 10 - r * 66, o.full ? 0.9 : 0); }
      },
    },
    // nástěnná polička s hrnky dnem vzhůru (u vodníka); jeden se občas zachvěje
    mugshelf: {
      wall: true, w: 210, h: 60,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2, cols = ['#ecf0f1', '#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#27ae60'];
        box(c, L, y - 8, w, 8, '#8a6a4b', 2); box(c, L + 12, y, 6, 14, '#6d5238'); box(c, L + w - 18, y, 6, 14, '#6d5238');
        for (let i = 0; i < 6; i++) {
          const jig = i === 2 && t % 9 < 0.5 ? Math.sin(t * 60) * 1.5 : 0, mx = L + 22 + i * 33 + jig;
          box(c, mx - 11, y - 34, 22, 26, cols[i], 4); box(c, mx - 13, y - 12, 26, 4, shade(cols[i], -0.15), 2);
          c.strokeStyle = shade(cols[i], -0.2); c.lineWidth = 3; c.beginPath(); c.arc(mx + 12, y - 22, 6, -Math.PI / 2, Math.PI / 2); c.stroke();
        }
      },
    },
    // pódium s taneční tyčí (board); světýlka na hraně blikají
    stagepole: {
      w: 300, h: 340, d: 60,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L, y - 36, w, 36, '#2a1f2b', 4); box(c, L, y - 42, w, 8, '#4a3550', 3);
        for (let i = 0; i < 9; i++) circ(c, L + 16 + i * (w - 32) / 8, y - 16, 3.5, Math.floor(t * 3 + i) % 2 ? '#ff4fd8' : '#7a1f6b');
        box(c, x - 3, y - 340, 6, 300, '#c9ced4'); box(c, x - 1, y - 340, 2, 300, '#ffffff');
        ell(c, x, y - 40, 18, 5, '#9aa3ab');
      },
    },
    // rampa se třemi barevnými reflektory, kužely světla se pomalu kývají (nástěnné; beam = jak daleko svítí)
    stagelights: {
      wall: true, w: 340, h: 60,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2, beam = o.beam || 380;
        box(c, L, y - 8, w, 8, '#333', 2);
        ['255,79,216', '79,195,255', '255,214,90'].forEach((col, i) => {
          const sx = L + 50 + i * (w - 100) / 2, sw = Math.sin(t * 0.9 + i * 2) * 40;
          c.fillStyle = `rgba(${col},0.13)`;
          c.beginPath(); c.moveTo(sx - 8, y + 6); c.lineTo(sx + 8, y + 6); c.lineTo(sx + sw + 70, y + beam); c.lineTo(sx + sw - 70, y + beam); c.closePath(); c.fill();
          box(c, sx - 12, y - 4, 24, 18, '#222', 4); circ(c, sx, y + 12, 6, `rgb(${col})`);
        });
      },
    },
    // barový pult s lahvemi a skleničkami (barman stojí za ním)
    barcounter: {
      w: 340, h: 150, d: 50,
      draw(c, o, t, g) { // empty = po pařbě: lahve a skleničky leží převrácené
        const { x, y } = o, w = o.w, L = x - w / 2, empty = U.val(o.empty, g);
        shadow(c, x, y, w);
        box(c, L, y - 96, w, 96, '#3b2418', 4);
        for (let i = 0; i < 5; i++) box(c, L + 14 + i * (w - 28) / 5, y - 84, (w - 28) / 5 - 10, 70, '#4a2e1f', 3);
        box(c, L - 8, y - 108, w + 16, 14, '#1d1d1d', 3); box(c, L - 8, y - 110, w + 16, 3, '#d4af37');
        if (empty) {
          ['#2e7d32', '#8e44ad', '#c0392b', '#f1c40f'].forEach((col, i) => { const bx = L + 40 + i * 76; box(c, bx - 14, y - 119, 30, 9, col, 4); box(c, bx + 16, y - 117, 9, 4, col); });
          for (let i = 0; i < 3; i++) { const gx = L + 78 + i * 76; ell(c, gx, y - 114, 9, 4, 'rgba(220,235,245,.6)'); }
        } else ['#2e7d32', '#8e44ad', '#c0392b', '#f1c40f'].forEach((col, i) => { const bx = L + 40 + i * 76; box(c, bx - 5, y - 140, 10, 30, col, 3); box(c, bx - 2, y - 150, 4, 10, col); });
        for (let i = 0; i < 3 && !empty; i++) {
          const gx = L + 78 + i * 76; c.fillStyle = 'rgba(220,235,245,.65)';
          c.beginPath(); c.moveTo(gx - 7, y - 128); c.lineTo(gx + 7, y - 128); c.lineTo(gx + 3, y - 110); c.lineTo(gx - 3, y - 110); c.closePath(); c.fill();
        }
      },
    },
    // nástěnná police s lahvemi a zrcadlem za barem
    bottleshelf: {
      wall: true, w: 300, h: 150,
      draw(c, o, t, g) { // empty = po pařbě: skoro prázdno, pár převrácených lahví
        const { x, y } = o, w = o.w, L = x - w / 2, cols = ['#2e7d32', '#8e44ad', '#c0392b', '#f1c40f', '#16a085', '#d35400', '#ecf0f1'], empty = U.val(o.empty, g);
        box(c, L, y - 150, w, 150, '#2b1a12', 4); box(c, L + 8, y - 142, w - 16, 134, 'rgba(180,200,215,.22)', 3);
        for (let s = 0; s < 3; s++) {
          const sy = y - 104 + s * 44;
          box(c, L + 6, sy, w - 12, 5, '#d4af37');
          for (let i = 0; i < 11; i++) {
            const bx = L + 18 + i * 25, bh = 22 + ((i * 7 + s * 3) % 14), col = cols[(i + s * 2) % cols.length];
            if (empty) { if ((i + s * 4) % 5 === 0) { box(c, bx - 4, sy - 9, 24, 9, col, 4); box(c, bx + 20, sy - 7, 7, 4, col); } continue; }
            box(c, bx, sy - bh, 12, bh, col, 3); box(c, bx + 4, sy - bh - 8, 4, 8, col);
          }
        }
      },
    },
    // kulečník
    pooltable: {
      w: 320, h: 90, d: 70,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        for (const lx of [L + 16, L + w - 30]) box(c, lx, y - 46, 14, 46, '#3b2418', 2);
        box(c, L, y - 76, w, 32, '#5b3a24', 6); box(c, L + 12, y - 72, w - 24, 22, '#1e7b45', 4);
        for (const px of [L + 14, x, L + w - 14]) circ(c, px, y - 69, 5, '#111');
        ['#f1c40f', '#c0392b', '#2980b9', '#ffffff', '#111111', '#e67e22'].forEach((b, i) => circ(c, L + 60 + i * 36 + (i % 2) * 8, y - 61 - (i % 3) * 3, 4, b));
        line(c, L + 40, y - 84, L + w - 70, y - 64, '#c8a165', 3);
      },
    },
    // sněžné dělo (prázdné): hák na budoucí vedlejší úkol
    snowcannon: {
      w: 150, h: 130, d: 40,
      draw(c, o, t, g) {
        const { x, y } = o, on = U.val(o.on, g); // on = chrlí „cukr“ (hlavní quest 4)
        shadow(c, x, y, 120);
        line(c, x - 30, y, x - 8, y - 62, '#555', 5); line(c, x + 30, y, x + 8, y - 62, '#555', 5); line(c, x, y, x, y - 62, '#555', 5);
        c.save(); c.translate(x, y - 72); c.rotate(-0.5);
        box(c, -24, -26, 96, 52, '#e9ecef', 20); ell(c, 72, 0, 10, 26, '#b0b7bd'); ell(c, 72, 0, 6, 20, '#555');
        c.restore();
        box(c, x - 40, y - 44, 34, 22, '#2c3e50', 3); text(c, 'CUKR', x - 23, y - 33, 7, '#fff', 'center', 800);
        if (on) {
          circ(c, x - 23, y - 50, 3, Math.floor(t * 4) % 2 ? '#2ecc71' : '#0e5a2c');
          const mx = x + 63, my = y - 106;
          for (let i = 0; i < 60; i++) {
            const h = Math.imul(i + 3, 2654435761) >>> 0, k = (t * (0.7 + (h % 7) * 0.06) + (h % 1000) / 1000) % 1, sp = ((h >>> 10) % 100 - 50) * 0.0025, dd = k * (480 + (h >>> 17) % 160);
            circ(c, mx + Math.cos(-0.5 + sp) * dd, my + Math.sin(-0.5 + sp) * dd + k * k * 300, 2 + k * 6, `rgba(255,255,255,${0.9 * (1 - k)})`);
          }
        }
      },
    },
    // nepořádek po pařbě boardu (ráno po sněžení): „cukr“, svršky, erotické pomůcky, prázdné lahve. under = pod postavami, nic neblokuje.
    partymess: {
      under: true, w: 600, h: 120,
      draw(c, o) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        let sd = o.seed || 7;
        const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        const toy = ['#e84393', '#9b59b6', '#ff7eb3', '#2b2b2b', '#e74c3c'], cloth = ['#ffffff', '#dfe6e9', '#2c3e50', '#c0392b', '#f8c3d4', '#1d1d1d'];
        const pick = (a) => a[Math.floor(rnd() * a.length)];
        const draw = {
          powder: () => { ell(c, 0, 0, 24, 7, 'rgba(250,250,250,.95)'); ell(c, -5, -2, 13, 3.5, '#ffffff'); circ(c, 18, 3, 2, '#fff'); circ(c, -22, 2, 1.6, '#fff'); },
          lines: () => { for (let k = 0; k < 3; k++) line(c, -18, -5 + k * 5, 14, -5 + k * 5, '#fdfdfd', 2.4); box(c, 18, -3, 16, 5, '#6b8e5a', 2); },
          shirt: () => { const col = pick(cloth); box(c, -18, -9, 36, 18, col, 4); line(c, -18, -6, -30, 4, col, 7); line(c, 18, -6, 28, 6, col, 7); c.fillStyle = shade(col, -0.2); c.beginPath(); c.moveTo(-5, -9); c.lineTo(5, -9); c.lineTo(0, -2); c.closePath(); c.fill(); },
          trousers: () => { const col = pick(['#2c3e50', '#1d1d1d', '#34495e']); box(c, -20, -6, 16, 12, col, 3); line(c, -4, -3, 24, -8, col, 8); line(c, -4, 3, 22, 9, col, 8); },
          tie: () => { const col = pick(['#c0392b', '#2980b9', '#8e44ad', '#d4af37']); line(c, -18, 0, 16, -2, col, 4); c.fillStyle = col; c.beginPath(); c.moveTo(16, -5); c.lineTo(24, -2); c.lineTo(16, 2); c.closePath(); c.fill(); },
          bra: () => { const col = pick(['#c0392b', '#111111', '#e84393', '#ffffff']); ell(c, -8, 0, 8, 6, col); ell(c, 8, 0, 8, 6, col); line(c, -16, 0, -28, 3, col, 2); line(c, 16, 0, 28, 3, col, 2); },
          boxers: () => { const col = pick(['#2980b9', '#e74c3c', '#f1c40f', '#ffffff']); box(c, -14, -7, 28, 14, col, 3); line(c, 0, -7, 0, 7, shade(col, -0.3), 1.5); for (let k = -1; k <= 1; k++) circ(c, k * 8, -1, 1.6, shade(col, 0.35)); },
          heel: () => { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-4, -8, 12, -3); c.lineTo(14, 2); c.closePath(); c.fill(); line(c, -12, 2, -13, 10, '#c0392b', 2.5); },
          dildo: () => { const col = pick(toy); box(c, -16, -4, 30, 8, col, 4); circ(c, 14, 0, 5, col); ell(c, -17, 0, 4, 7, shade(col, -0.25)); },
          plug: () => { const col = pick(toy); ell(c, 3, 0, 10, 6.5, col); box(c, -9, -2, 6, 4, col); ell(c, -11, 0, 3, 8, shade(col, -0.3)); circ(c, 6, -2, 1.8, 'rgba(255,255,255,.5)'); },
          pump: () => { box(c, -16, -6, 26, 12, 'rgba(205,228,240,.75)', 5); line(c, -10, -6, -10, 6, 'rgba(255,255,255,.6)', 1.5); line(c, 10, 0, 22, -3, '#2b2b2b', 2); ell(c, 27, -3, 7, 5, '#2b2b2b'); },
          strapon: () => { c.strokeStyle = '#1d1d1d'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, 0, Math.PI * 2); c.stroke(); line(c, -18, 0, -26, 6, '#1d1d1d', 3); circ(c, 0, -1, 4, '#888'); box(c, 2, -4, 22, 7, pick(toy), 4); },
          bottle: () => { const col = pick(['#2e7d32', '#6b3a1e', '#1e8449', '#f1c40f']); box(c, -15, -5, 24, 10, col, 4); box(c, 9, -3, 9, 5, col); box(c, 17, -3, 3, 5, '#d4af37'); },
          glass: () => { c.fillStyle = 'rgba(210,235,250,.7)'; for (let k = 0; k < 4; k++) { const gx = (k - 1.5) * 9; c.beginPath(); c.moveTo(gx, -3); c.lineTo(gx + 6, 0); c.lineTo(gx + 1, 4); c.closePath(); c.fill(); } },
          cash: () => { box(c, -11, -3, 22, 6, '#6b8e5a', 2); circ(c, 0, 0, 2, '#4d6b3f'); },
        };
        const order = ['powder', 'dildo', 'shirt', 'bottle', 'plug', 'bra', 'lines', 'pump', 'trousers', 'strapon', 'tie', 'boxers', 'powder', 'heel', 'cash', 'glass', 'bottle', 'powder', 'dildo', 'shirt'];
        const n = o.n || 18, start = (o.seed || 0) % order.length;
        for (let i = 0; i < n; i++) {
          const px = L + 20 + rnd() * (w - 40), py = y - rnd() * h, rot = (rnd() - 0.5) * 1.2;
          c.save(); c.translate(px, py); c.rotate(rot); c.scale(1, 0.8); draw[order[(start + i) % order.length]](); c.restore();
        }
      },
    },
    // skleněný stolek s bílými čarami a srolovanou bankovkou
    coketable: {
      w: 220, h: 60, d: 20,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        for (const lx of [L + 12, L + w - 20]) box(c, lx, y - 30, 8, 30, '#bfc4c9', 2);
        box(c, L, y - 38, w, 10, 'rgba(190,225,240,.55)', 3); box(c, L, y - 40, w, 3, 'rgba(255,255,255,.7)');
        for (let i = 0; i < 4; i++) line(c, L + 26 + i * 38, y - 35, L + 52 + i * 38, y - 35, '#fdfdfd', 2.5);
        ell(c, L + w - 46, y - 35, 10, 3, '#fdfdfd');
        box(c, L + w - 30, y - 37, 18, 4, '#6b8e5a', 2);
      },
    },
    // věci na stole Vlasty (kreslí se na desku stolu, y = přední hrana stolu; monitor má stůl posunutý doleva)
    kinkyset: {
      w: 120, h: 110, d: 0,
      draw(c, o) {
        const x = o.x, y = o.y - 74, f = o.flip ? -1 : 1; // flip: věci jsou vlevo od středu stolu
        c.save(); if (f < 0) { c.translate(2 * x, 0); c.scale(-1, 1); }
        c.fillStyle = '#ecf0f1'; c.beginPath(); c.moveTo(x + 6, y); c.lineTo(x + 38, y); c.lineTo(x + 33, y - 32); c.lineTo(x + 11, y - 32); c.closePath(); c.fill();
        box(c, x + 13, y - 29, 18, 15, '#f8a5c2', 1); circ(c, x + 22, y - 23, 3.2, '#7a4a2c'); box(c, x + 19, y - 20, 6, 6, '#e84393', 1);
        line(c, x + 42, y - 2, x + 56, y - 8, '#c0392b', 3.5);
        c.strokeStyle = '#2b2b2b'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 56, y - 8); c.quadraticCurveTo(x + 68, y - 26, x + 60, y - 32); c.stroke();
        ell(c, x + 66, y - 10, 5, 10, '#e84393'); ell(c, x + 66, y - 1, 7, 2.5, '#c2185b');
        ell(c, x + 76, y - 7, 5, 6, '#9b59b6'); box(c, x + 73, y - 2, 6, 3, '#7d3c98', 1);
        c.restore();
        text(c, '12', x + 22 * f, y - 7, 6, '#c0392b', 'center', 800);
      },
    },
    // terminál skladu: stojan s monitorem a klávesnicí
    terminal: {
      w: 90, h: 180, d: 30,
      draw(c, o, t, g) {
        const { x, y } = o;
        shadow(c, x, y, 80);
        box(c, x - 30, y - 10, 60, 10, '#4a4f57', 3);
        box(c, x - 7, y - 96, 14, 88, '#5d656c', 2);
        box(c, x - 36, y - 104, 72, 12, '#2b2f33', 3);
        box(c, x - 42, y - 176, 84, 72, '#3d4247', 6);
        screen(c, x - 35, y - 169, 70, 56, U.val(o.screen, g) || 'dos', t);
        box(c, x - 40, y - 196, 80, 16, '#d35400', 3); text(c, 'TERMINÁL', x, y - 188, 8, '#fff', 'center', 800);
      },
    },
    ventout: {
      w: 150, h: 120, d: 40,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, x - 30, 40, 60, y - 150, '#8e979f'); // šachta po zdi
        box(c, x - 36, y - 160, 72, 14, '#7a838b', 2);
        box(c, L, y - 118, w, 118, '#6b737b', 6);
        box(c, L + 10, y - 106, w - 20, 92, '#1d2126', 4);
        for (let i = 0; i < 7; i++) box(c, L + 14, y - 100 + i * 12, w - 28, 6, '#8e979f', 1);
        // lepicí páska přes rám
        c.save(); c.translate(L + 22, y - 112); c.rotate(-0.5); box(c, -4, -4, 52, 12, 'rgba(210,200,160,.9)'); c.restore();
        c.save(); c.translate(x + w / 2 - 20, y - 20); c.rotate(-0.6); box(c, -30, -4, 48, 12, 'rgba(210,200,160,.9)'); c.restore();
        if (U.val(o.card, g)) { box(c, L + 26, y - 96, w - 52, 70, '#b08850', 3); line(c, L + 30, y - 60, x + w / 2 - 30, y - 60, 'rgba(0,0,0,.25)', 2); }
        if (U.val(o.smoke, g)) {
          box(c, L + 26, y - 40, w - 52, 22, '#2b2016', 3); // ohořelý karton
          for (let i = 0; i < 9; i++) {
            const k = (t * 0.35 + i / 9) % 1;
            ell(c, x + Math.sin(k * 5 + i) * 22, y - 50 - k * 220, 14 + k * 34, 10 + k * 22, `rgba(55,55,60,${0.7 * (1 - k)})`);
          }
        }
        // kondenzát
        ell(c, x + 40, y + 10, 46, 8, 'rgba(120,150,180,.35)');
      },
    },
    crate: {
      w: 90, h: 60, d: 30,
      draw(c, o) {
        const x = o.x, w = o.w, L = x - w / 2, n = o.stack || 1;
        shadow(c, x, o.y, w);
        for (let k = 0; k < n - 1; k++) { // spodní basy (horní ukazuje lahve)
          const yy = o.y - k * 56;
          box(c, L, yy - 56, w, 56, k % 2 ? '#a07a46' : '#b08850', 3);
          line(c, L + 6, yy - 30, L + w - 6, yy - 30, 'rgba(0,0,0,.2)', 2);
          if (o.label) { box(c, x - 34, yy - 46, 68, 16, '#f5f5f5', 2); text(c, o.label, x, yy - 38, 8, '#333', 'center', 800); }
        }
        const y = o.y - (n - 1) * 56;
        box(c, L, y - 56, w, 56, '#b08850', 3);
        box(c, L - 4, y - 62, w + 8, 10, '#c49a6c', 2);
        line(c, L + 6, y - 30, L + w - 6, y - 30, 'rgba(0,0,0,.2)', 2);
        if (o.label) { box(c, x - 34, y - 46, 68, 16, '#f5f5f5', 2); text(c, o.label, x, y - 38, 8, '#333', 'center', 800); }
        if (o.stuff) { box(c, L + 10, y - 70, 18, 10, '#e74c3c', 3); box(c, x + 6, y - 72, 24, 12, '#ff9ff3', 5); circ(c, L + w - 16, y - 66, 7, '#3498db'); }
        if (o.bottles) for (let i = 0; i < 5; i++) {
          const bx = L + 10 + i * ((w - 20) / 4);
          box(c, bx - 4, y - 84, 8, 24, i % 3 === 1 ? '#3e2a12' : '#6b4a1a', 3);
          box(c, bx - 2, y - 92, 4, 9, i % 3 === 1 ? '#3e2a12' : '#6b4a1a', 1);
          box(c, bx - 4, y - 76, 8, 6, '#f5e6c8', 1);
        }
      },
    },
    portrait: {
      wall: true, w: 66, h: 86,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 5, y - h - 5, w + 10, h + 10, '#b8902a', 2);
        box(c, L, y - h, w, h - 16, '#dfe6ee');
        if (U.val(o.empty, g)) {
          text(c, '?', x, y - h / 2 - 8, 24, '#9aa3ad', 'center', 800);
        } else if (o.thing === 'coffee') {
          box(c, x - 16, y - h + 12, 32, 42, '#2c3e50', 4); box(c, x - 10, y - h + 18, 20, 10, '#3ddc84', 2);
          box(c, x - 6, y - h + 38, 12, 12, '#fff', 2); box(c, x - 3, y - h + 34, 2, 4, '#6b4a1a');
        } else if (o.thing === 'plant') {
          box(c, x - 10, y - h + 44, 20, 14, '#b5651d', 2);
          ell(c, x, y - h + 30, 16, 16, '#2e7d32'); ell(c, x - 10, y - h + 22, 9, 8, '#43a047'); ell(c, x + 10, y - h + 24, 9, 8, '#388e3c');
        } else {
          box(c, x - 18, y - h + 44, 36, 26, o.shirt || '#2c3e50', 8);
          if (o.tie) box(c, x - 2, y - h + 46, 4, 14, o.tie);
          circ(c, x, y - h + 30, 13, o.skin || '#e8b98f');
          ell(c, x, y - h + 20, 13, 6, o.hair || '#333');
          if (o.glasses) { line(c, x - 9, y - h + 30, x + 9, y - h + 30, '#222', 2); circ(c, x - 5, y - h + 30, 3.5, 'rgba(255,255,255,.4)'); circ(c, x + 5, y - h + 30, 3.5, 'rgba(255,255,255,.4)'); }
        }
        box(c, L, y - 16, w, 16, '#f6eed6');
        text(c, o.label || '', x, y - 8, 7, '#5a4410', 'center', 800);
      },
    },
    pingpong: {
      w: 260, h: 70, d: 50,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L + 14, y - 40, 8, 40, '#333'); box(c, x + w / 2 - 22, y - 40, 8, 40, '#333');
        box(c, L, y - 58, w, 20, '#1e5aa8', 3);
        box(c, L, y - 58, w, 3, '#fff'); box(c, x - 1, y - 58, 2, 20, '#fff');
        box(c, x - 3, y - 72, 6, 16, '#ddd'); box(c, x - 2, y - 72, 4, 16, 'rgba(0,0,0,.25)');
        // pálka a míček
        circ(c, L + 40, y - 62, 9, '#c0392b'); box(c, L + 36, y - 56, 8, 10, '#8a5a2b', 2);
        circ(c, x + 60, y - 64, 3, '#fff');
      },
    },
    pizzabox: {
      w: 70, h: 40, d: 18,
      draw(c, o) {
        const { x } = o, y = o.y - (o.elev || 0), n = o.n || 3;
        shadow(c, x, y, 70);
        for (let i = 0; i < n; i++) {
          const dx = ((i * 7) % 3 - 1) * 4;
          box(c, x - 34 + dx, y - 8 - i * 8, 68, 8, i % 2 ? '#d4b483' : '#c9a66b', 2);
          box(c, x - 10 + dx, y - 6 - i * 8, 20, 3, '#c0392b');
        }
      },
    },
    // neviditelná klikací zóna (např. počítač na stole, který má i šuplík)
    hotspot: { w: 64, h: 150, d: 0, draw() {} },
    // prosklená stěna: je přes ni vidět, kdo je v jiné místnosti (o.shows) a co tam dělá
    glasswall: {
      wall: true, w: 620, h: 210,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, top = y - h;
        box(c, L - 8, top - 8, w + 16, h + 8, '#56616d', 3);
        box(c, L, top, w, h, '#cfd8e2');                       // zadní stěna meetingovky
        box(c, L, y - 46, w, 46, '#9aa7b5');                   // podlaha
        const party = U.val(o.party, g), people = g.npcsIn(o.shows), booth = o.interior === 'booth';
        // výzdoba na zadní stěně (za lidmi)
        if (booth) {
          box(c, L + w * 0.62, top + 24, 96, 60, '#ffffff', 2); text(c, 'FEEDBACK', L + w * 0.62 + 48, top + 38, 9, '#c0392b', 'center', 800);
          box(c, L + 40, top + 22, 50, 40, '#fbf6e6', 2); circ(c, L + 80, top + 54, 5, '#c0392b');
        } else {
          box(c, L + w * 0.62, top + 26, 70, 96, '#ffffff', 2);  // flipchart
          line(c, L + w * 0.62 + 10, top + 100, L + w * 0.62 + 60, top + 50, '#c0392b', 2);
          box(c, L + 30, top + 18, 120, 64, '#1d2733', 3);       // obrazovka videokonference
          text(c, 'Nelze se připojit', L + 90, top + 50, 9, '#ff8a7a', 'center', 600);
        }
        // nábytek se kreslí přes lidi, takže sedí za stolem (stůl je zakryje od pasu dolů)
        const furniture = () => {
          if (booth) {
            box(c, L + w * 0.28, y - 66, w * 0.4, 12, '#7a5236', 3); box(c, L + w * 0.3, y - 54, 8, 38, '#5b3a24'); box(c, L + w * 0.64, y - 54, 8, 38, '#5b3a24');
            box(c, L + w * 0.3 + 4, y - 54, w * 0.34, 34, '#6b4a30', 2);                              // čelo stolu
            box(c, L + w * 0.36, y - 102, 52, 36, '#25282e', 3); box(c, L + w * 0.36 + 3, y - 99, 46, 28, '#2e7d32', 2); // monitor
          } else {
            box(c, L + w * 0.2, y - 70, w * 0.5, 14, '#7a5236', 3); box(c, L + w * 0.24, y - 56, 8, 40, '#5b3a24'); box(c, L + w * 0.64, y - 56, 8, 40, '#5b3a24');
          }
        };
        c.save(); c.beginPath(); c.rect(L, top, w, h); c.clip();
        // lidé za sklem stojí u zadní stěny místnosti → stejná velikost jako postava u zadní stěny
        const ps = o.personScale || 1.15;
        const drawOne = (a, i) => {
          const px = L + 50 + ((a.x || 0) / (o.roomW || 1280)) * (w - 100);
          let py = y - 8, walk = 0, moving = false;
          if (party) {                                           // „strategická komunikace“
            const onTable = i % 3 === 0;
            py = (onTable ? y - 72 : y - 8) - Math.abs(Math.sin(t * 5 + i * 1.3)) * 14;
            walk = t * 9 + i; moving = true;
          }
          person(c, a.look, px, py, { scale: ps, facing: party ? (Math.sin(t * 2 + i) > 0 ? 1 : -1) : (i % 2 ? -1 : 1), walk, moving, talking: !party && Math.floor(t / 3 + i) % 4 === 0, time: t, seed: i });
          if (party && i % 2 === 0) { box(c, px + 12 * ps, py - 62 * ps, 4 * ps, 12 * ps, '#2e7d32', 1); box(c, px + 13 * ps, py - 66 * ps, 2 * ps, 5 * ps, '#2e7d32'); } // lahev
        };
        // nejdřív lidé za stolem, pak stůl, nakonec ti, co tančí na stole
        people.forEach((a, i) => { if (!(party && i % 3 === 0)) drawOne(a, i); });
        furniture();
        if (party) people.forEach((a, i) => { if (i % 3 === 0) drawOne(a, i); });
        if (party) for (let i = 0; i < 14; i++) {                // konfety
          const k = (t * 0.5 + i * 0.37) % 1;
          box(c, L + ((i * 97) % w), top + k * h, 5, 3, ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'][i % 4]);
        }
        c.restore();
        // zatažené žaluzie – dovnitř není vidět
        if (U.val(o.blinds, g)) for (let by = top; by < y; by += 11) { box(c, L, by, w, 9, '#e9e6dc'); box(c, L, by + 8, w, 2, '#b9b5a8'); }
        // sklo: odlesky a příčky
        box(c, L, top, w, h, 'rgba(170,215,240,0.22)');
        c.fillStyle = 'rgba(255,255,255,0.16)';
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(L + 60 + i * 200, top); c.lineTo(L + 110 + i * 200, top); c.lineTo(L + 30 + i * 200, y); c.lineTo(L - 20 + i * 200, y); c.closePath(); c.fill(); }
        for (let i = 1; i < 4; i++) box(c, L + (w / 4) * i - 2, top, 4, h, '#56616d');
        // matný pruh s nápisem ve výšce stolu (nezakrývá obličeje)
        box(c, L, y - h * 0.3, w, 16, 'rgba(255,255,255,0.4)');
        if (o.label) text(c, o.label, x, y - h * 0.3 + 8, 10, '#33404d', 'center', 800);
      },
    },
    projector: {
      wall: true, w: 230, h: 140,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2, lines = U.val(o.lines, g) || [];
        box(c, L - 4, y - h - 10, w + 8, 8, '#8e979f', 2);
        box(c, L, y - h, w, h, '#f7f9fb');
        box(c, L, y - h, w, 22, '#1f3a5f');
        text(c, lines[0] || 'AGENDA', x, y - h + 11, 11, '#fff', 'center', 800);
        lines.slice(1).forEach((ln, i) => text(c, '• ' + ln, L + 12, y - h + 40 + i * 20, 10, '#33404d', 'left', 600));
        c.fillStyle = 'rgba(255,255,220,0.07)'; c.beginPath(); c.moveTo(x - 10, 30); c.lineTo(x + 10, 30); c.lineTo(L + w, y - h); c.lineTo(L, y - h); c.closePath(); c.fill();
        box(c, x - 22, 24, 44, 14, '#30333a', 3); circ(c, x, 40, 5, '#9bd3ff');
      },
    },
    videoconf: {
      wall: true, w: 170, h: 110,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, h = o.h, L = x - w / 2;
        box(c, L - 5, y - h - 5, w + 10, h + 10, '#1b1e24', 4);
        box(c, L, y - h, w, h, '#0f1a26');
        // zamrzlý rozpixelovaný obličej
        for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) box(c, x - 36 + i * 12, y - h + 14 + j * 12, 12, 12, ['#3a2a1f', '#e8b98f', '#c98f6b', '#2d2d2d', '#f0c8a0'][(i * 3 + j * 5) % 5]);
        if (o.failed) {
          circ(c, x + 52, y - h + 26, 11, '#c0392b');
          line(c, x + 47, y - h + 21, x + 57, y - h + 31, '#fff', 2.5); line(c, x + 57, y - h + 21, x + 47, y - h + 31, '#fff', 2.5);
        } else {
          c.save(); c.translate(x + 52, y - h + 26); c.rotate(t * 4);
          for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); box(c, 6, -1.5, 6, 3, `rgba(127,211,255,${0.15 + i * 0.1})`, 1); }
          c.restore();
        }
        box(c, L, y - 22, w, 22, 'rgba(0,0,0,.6)');
        text(c, o.label || 'IT – připojování…', x, y - 11, 9, o.failed ? '#ff8a7a' : '#7fd3ff', 'center', 700);
      },
    },
    // těžební rig – grafické karty v regálu, za firemní elektřinu
    miner: {
      w: 130, h: 170, d: 34,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L, y - 170, w, 170, '#2b2f36', 3);
        for (let r = 0; r < 4; r++) {
          const sy = y - 162 + r * 40;
          box(c, L + 6, sy, w - 12, 34, '#15181d', 2);
          for (let i = 0; i < 5; i++) {
            box(c, L + 10 + i * 23, sy + 4, 19, 26, '#30363f', 2);
            circ(c, L + 19.5 + i * 23, sy + 17, 7, '#1d2126');
            c.save(); c.translate(L + 19.5 + i * 23, sy + 17); c.rotate(t * 14 + i);
            box(c, -6, -1, 12, 2, '#59616c'); box(c, -1, -6, 2, 12, '#59616c'); c.restore();
            circ(c, L + 26 + i * 23, sy + 6, 1.5, Math.floor(t * 6 + i + r) % 3 ? '#f39c12' : '#3ddc84');
          }
        }
        box(c, x - 26, y - 186, 52, 18, '#f2c14e', 3); text(c, '₿ +0,0001', x, y - 177, 9, '#222', 'center', 800);
      },
    },
    // skříň, ze které prosvítá fialové světlo a roste „bazalka“
    growbox: {
      w: 110, h: 190, d: 34,
      draw(c, o, t, g) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
        box(c, L, y - 190, w, 190, '#4a3b2a', 3);
        const lit = o.lit === undefined || U.val(o.lit, g);
        const glow = lit ? 0.55 + Math.sin(t * 2) * 0.1 : 0.04;
        box(c, L + 46, y - 180, 18, 170, `rgba(190,90,255,${glow})`);     // pootevřené dveře
        box(c, L + 4, y - 184, 44, 178, '#5b4833', 2); box(c, L + 62, y - 184, 44, 178, '#5b4833', 2);
        for (let i = 0; i < 4; i++) { ell(c, x + Math.sin(i * 2) * 4, y - 150 + i * 36, 7, 4, '#2e9e4f'); line(c, x, y - 146 + i * 36, x, y - 132 + i * 36, '#2e7d32', 2); }
        c.fillStyle = `rgba(190,90,255,${glow * 0.18})`; c.beginPath(); c.ellipse(x, y - 90, 70, 110, 0, 0, Math.PI * 2); c.fill();
        box(c, L + 8, y - 120, 36, 16, '#f5f5f5', 2); text(c, 'BAZALKA', L + 26, y - 112, 6, '#333', 'center', 800);
      },
    },
    // bedna s nářadím (o.screwdriver: je v ní ještě šroubovák?)
    toolbox: {
      w: 96, h: 64, d: 26,
      draw(c, o, t, g) {
        const { x, y } = o;
        shadow(c, x, y, 96);
        box(c, x - 46, y - 40, 92, 40, '#c0392b', 4);
        box(c, x - 46, y - 46, 92, 10, '#a93226', 3);
        box(c, x - 16, y - 58, 32, 6, '#555', 3); box(c, x - 16, y - 58, 4, 14, '#555'); box(c, x + 12, y - 58, 4, 14, '#555');
        box(c, x - 30, y - 30, 60, 4, 'rgba(0,0,0,.2)');
        // nářadí čouhá ven
        line(c, x - 30, y - 46, x - 40, y - 70, '#8e979f', 4); box(c, x - 46, y - 76, 14, 8, '#56616d', 2); // klíč
        line(c, x - 6, y - 46, x - 2, y - 74, '#6b4a30', 5); box(c, x - 8, y - 82, 14, 10, '#8e979f', 2);   // kladivo
        if (U.val(o.screwdriver, g)) { line(c, x + 22, y - 46, x + 30, y - 66, '#c9ccd1', 3); box(c, x + 26, y - 82, 9, 18, '#f1c40f', 3); }
      },
    },
    // jiskry létající z rozebraného počítače
    sparks: {
      w: 10, h: 10, d: 0,
      draw(c, o, t, g) {
        if (!U.val(o.on, g)) return;
        const { x, y } = o;
        for (let i = 0; i < 9; i++) {
          const k = (t * 1.7 + i * 0.37) % 1, a = i * 2.4;
          if (k > 0.6) continue;
          const r = 8 + k * 60, px = x + Math.cos(a) * r, py = y - 20 + Math.sin(a) * r * 0.6 + k * k * 40;
          circ(c, px, py, 2.4 * (1 - k), k < 0.3 ? '#fff6a0' : '#f39c12');
        }
        if (Math.floor(t * 3) % 4 === 0) ell(c, x, y - 16, 26, 16, 'rgba(255,240,150,.35)');
      },
    },
    // jehličková tiskárna (o.paper: vyjela faktura?)
    dotprinter: {
      w: 110, h: 70, d: 30,
      draw(c, o, t, g) {
        const x = o.x, y = o.y - (o.elev || 0); // elev: stojí na stole
        box(c, x - 52, y - 40, 104, 40, '#d6d0be', 6);
        box(c, x - 44, y - 50, 88, 12, '#bdb6a2', 3);
        for (let i = 0; i < 6; i++) box(c, x - 40 + i * 14, y - 18, 8, 4, '#8a8576');
        circ(c, x + 40, y - 14, 3, Math.floor(t * 2) % 2 ? '#3ddc84' : '#0d3d22');
        // perforovaný papír ze skládanky
        box(c, x - 36, y - 76, 72, 28, '#fbf8ee', 1);
        for (let i = 0; i < 5; i++) { circ(c, x - 32, y - 72 + i * 6, 1.2, '#c9c3b0'); circ(c, x + 32, y - 72 + i * 6, 1.2, '#c9c3b0'); }
        if (U.val(o.paper, g)) {
          box(c, x - 30, y - 112, 60, 40, '#ffffff', 1);
          text(c, 'FAKTURA', x, y - 104, 8, '#c0392b', 'center', 800);
          for (let i = 0; i < 3; i++) box(c, x - 22, y - 96 + i * 7, 44 - i * 8, 2, '#999');
        }
      },
    },
    // dětské kuličkové počítadlo na stole (kreslí se na desku stolu, y = přední hrana stolu)
    abacus: {
      w: 50, h: 110, d: 0,
      draw(c, o) {
        const x = o.x, y = o.y - 74;
        box(c, x - 22, y - 30, 4, 30, '#8a5a2b'); box(c, x + 18, y - 30, 4, 30, '#8a5a2b');
        box(c, x - 24, y - 2, 48, 4, '#8a5a2b');
        const cols = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db'];
        for (let r = 0; r < 4; r++) {
          line(c, x - 18, y - 24 + r * 6, x + 18, y - 24 + r * 6, '#555', 1);
          for (let i = 0; i < 4; i++) circ(c, x - 14 + i * 5 + (r % 2) * 10, y - 24 + r * 6, 2.6, cols[r]);
        }
      },
    },
    // hromada faktur
    paperstack: {
      w: 70, h: 120, d: 0,
      draw(c, o) {
        const x = o.x, y = o.y - 74;
        for (let i = 0; i < 14; i++) box(c, x - 26 + ((i * 7) % 5) - 2, y - 4 - i * 3, 52, 3, i % 3 ? '#fbf8ee' : '#f2e6c4');
        box(c, x - 12, y - 52, 24, 8, '#c0392b', 2); text(c, '5 482', x, y - 48, 6, '#fff', 'center', 800);
      },
    },
    // hromada staré techniky
    junk: {
      w: 150, h: 100, d: 40,
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 150);
        box(c, x - 70, y - 50, 62, 50, '#cfc8b4', 4); box(c, x - 62, y - 44, 46, 34, '#2b3a2b', 3);   // CRT
        box(c, x - 4, y - 36, 70, 36, '#d6d0be', 3); box(c, x + 2, y - 30, 30, 6, '#8a8576');         // skříň PC
        box(c, x - 40, y - 86, 56, 38, '#bdb6a2', 4); box(c, x - 34, y - 80, 44, 26, '#1d2733', 2);  // druhý CRT
        box(c, x + 16, y - 52, 46, 14, '#3b3b3b', 2);                                                 // klávesnice
        for (let i = 0; i < 9; i++) box(c, x + 19 + i * 4.6, y - 49, 3, 3, '#777');
        line(c, x - 70, y - 4, x - 96, y + 4, '#222', 2); line(c, x + 66, y - 10, x + 88, y + 2, '#222', 2);
        c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 10, y - 52); c.bezierCurveTo(x + 10, y - 70, x + 30, y - 40, x + 50, y - 60); c.stroke();
      },
    },
    // boty a kabelky: tři páry lodiček na jehlovém podpatku, kabelka a psaníčko na řetízku
    shoes: {
      w: 170, h: 50, d: 0,
      draw(c, o) {
        const { x, y } = o, L = x - 85;
        const pump = (sx, sy, col) => {
          c.fillStyle = col; c.beginPath();
          c.moveTo(sx + 1, sy - 15); c.lineTo(sx + 5, sy - 14);
          c.quadraticCurveTo(sx + 13, sy - 7, sx + 22, sy - 8);      // výstřih lodičky
          c.quadraticCurveTo(sx + 30, sy - 7, sx + 30, sy - 1);      // špička
          c.lineTo(sx + 15, sy);                                     // podrážka
          c.quadraticCurveTo(sx + 8, sy - 2, sx + 5, sy - 8);        // klenba k patě
          c.lineTo(sx, sy - 8); c.closePath(); c.fill();
          line(c, sx + 2.5, sy - 8, sx + 3, sy, shade(col, -0.4), 2.4); // jehlový podpatek
          line(c, sx + 9, sy - 11, sx + 19, sy - 8, 'rgba(255,255,255,.4)', 1.3); // lesk laku
        };
        const pair = (sx, col) => { pump(sx + 6, y - 3, shade(col, -0.25)); pump(sx, y, col); };
        ell(c, x - 20, y + 1, 70, 5, 'rgba(0,0,0,.14)');
        pair(L + 2, '#c0172f'); pair(L + 40, '#151515'); pair(L + 78, '#e7b9a6');
        // kabelka
        const bx = L + 126;
        c.strokeStyle = '#5a1530'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx + 14, y - 26, 10, Math.PI, 0); c.stroke();
        c.fillStyle = '#8e1f45'; c.beginPath(); c.moveTo(bx, y - 26); c.lineTo(bx + 28, y - 26); c.lineTo(bx + 31, y); c.lineTo(bx - 3, y); c.closePath(); c.fill();
        box(c, bx + 10, y - 22, 8, 5, '#d4af37', 1);
        // psaníčko na řetízku
        const px = L + 156;
        c.strokeStyle = '#d4af37'; c.lineWidth = 1.2; c.beginPath(); c.arc(px + 8, y - 12, 9, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
        box(c, px, y - 12, 18, 12, '#e8d9b5', 3); c.fillStyle = '#d6c49b'; c.beginPath(); c.moveTo(px, y - 12); c.lineTo(px + 9, y - 5); c.lineTo(px + 18, y - 12); c.closePath(); c.fill();
      },
    },
    // dřevěná šatní skříň do kanceláře (dvoukřídlá, s kazetami a mosaznými úchytkami)
    wardrobe: {
      w: 116, h: 200, d: 34,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, col = o.color || '#8a5a35';
        shadow(c, x, y, w);
        box(c, L - 5, y - 202, w + 10, 10, shade(col, -0.22), 3);
        box(c, L, y - 194, w, 186, col, 3);
        for (let i = 0; i < 2; i++) {
          const dx = L + 4 + i * (w / 2 - 2);
          box(c, dx, y - 188, w / 2 - 6, 172, shade(col, 0.07), 2);
          box(c, dx + 8, y - 178, w / 2 - 22, 72, shade(col, -0.07), 3);
          box(c, dx + 8, y - 96, w / 2 - 22, 72, shade(col, -0.07), 3);
          for (let k = 0; k < 3; k++) { line(c, dx + 13 + k * 9, y - 172, dx + 15 + k * 9, y - 112, 'rgba(60,30,10,.13)', 1); line(c, dx + 12 + k * 9, y - 90, dx + 14 + k * 9, y - 30, 'rgba(60,30,10,.13)', 1); }
        }
        circ(c, x - 7, y - 104, 3.5, '#d4af37'); circ(c, x + 7, y - 104, 3.5, '#d4af37');
        box(c, L + 6, y - 8, 10, 8, shade(col, -0.35)); box(c, L + w - 16, y - 8, 10, 8, shade(col, -0.35));
        if (o.label) { box(c, x - 13, y - 190, 26, 11, '#d4af37', 2); text(c, o.label, x, y - 184.5, 7, '#5a3a14', 'center', 800); }
      },
    },
    // kávovar-automat do předsíně vedení
    coffeeauto: {
      w: 86, h: 172, d: 38,
      draw(c, o, t) {
        const { x, y } = o;
        shadow(c, x, y, 80);
        box(c, x - 42, y - 172, 84, 172, '#3a3f45', 8);
        box(c, x - 36, y - 164, 72, 56, '#5a3a24', 5);
        text(c, o.label || 'CAFÉ', x, y - 154, 9, '#f2c14e', 'center', 800);
        box(c, x - 14, y - 136, 28, 15, '#fff', 4); ell(c, x, y - 136, 14, 4, '#6f4e37');
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x + 15, y - 129, 4, -Math.PI / 2, Math.PI / 2); c.stroke();
        for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; line(c, x - 6 + i * 6, y - 142 - k * 10, x - 4 + i * 6, y - 147 - k * 10, `rgba(255,255,255,${0.6 * (1 - k)})`, 1.6); }
        box(c, x - 34, y - 102, 42, 13, '#0f1a12', 2); text(c, 'ESPRESSO ▸', x - 13, y - 95.5, 6, '#3ddc84', 'center', 700);
        for (let i = 0; i < 4; i++) box(c, x + 13, y - 104 + i * 10, 20, 7, ['#c69c6d', '#8b5a2b', '#f5e6c8', '#e74c3c'][i], 2);
        box(c, x - 22, y - 64, 44, 42, '#151618', 4);
        box(c, x - 18, y - 26, 36, 3, '#888');
        mug(c, x, y - 26, '#f5f5f5');
        box(c, x - 42, y - 14, 84, 6, '#2a2e33');
      },
    },
    cobweb: {
      wall: true, w: 90, h: 80,
      draw(c, o, t) {
        const { x, y } = o, top = y - 80;
        c.strokeStyle = 'rgba(235,235,235,.55)'; c.lineWidth = 1;
        for (let i = 0; i < 6; i++) { const a = (i / 5) * (Math.PI / 2); c.beginPath(); c.moveTo(x - 40, top); c.lineTo(x - 40 + Math.cos(a) * 82, top + Math.sin(a) * 82); c.stroke(); }
        for (let r = 18; r < 82; r += 16) { c.beginPath(); c.arc(x - 40, top, r, 0, Math.PI / 2); c.stroke(); }
        const sy = top + 46 + Math.sin(t * 0.8) * 5;
        line(c, x - 6, top + 34, x - 6, sy, 'rgba(235,235,235,.5)', 1); circ(c, x - 6, sy + 3, 3.5, '#1b1b1b');
      },
    },
    // pevná linka položená na stole (y = přední hrana stolu, kreslí se na desku)
    phone: {
      w: 50, h: 120, d: 0,
      draw(c, o, t, g) {
        const x = o.x, y = o.y - 76;
        ell(c, x, y + 1, 20, 4, 'rgba(0,0,0,.18)');
        box(c, x - 18, y - 12, 36, 13, o.color || '#d8cbb0', 4);
        box(c, x - 10, y - 9, 20, 6, '#3b3b3b', 2);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(c, x - 8 + i * 6, y - 8 + j * 3, 4, 2, '#cfcfcf');
        // sluchátko
        box(c, x - 20, y - 20, 40, 8, shade(o.color || '#d8cbb0', -0.08), 4);
        box(c, x - 22, y - 22, 10, 10, shade(o.color || '#d8cbb0', -0.15), 4); box(c, x + 12, y - 22, 10, 10, shade(o.color || '#d8cbb0', -0.15), 4);
        // kroucená šňůra
        c.strokeStyle = '#8a7f6a'; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i <= 12; i++) { const px = x + 18 + i * 2, py = y - 4 + Math.sin(i * 1.6) * 2.5 + i * 0.6; i ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.stroke();
        if (U.val(o.blink, g) && Math.floor(t * 2) % 2) circ(c, x + 13, y - 6, 2.5, '#e74c3c');
      },
    },
    // umělý trávník s jamkou – ředitelův "strategický meeting"
    // ponk s nářadím: pracovní deska se svěrákem, nad ní děrovaná deska s nářadím (obrys šroubováku je prázdný)
    workbench: {
      w: 260, h: 236, d: 40,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, pt = y - 236;
        box(c, L + 12, pt, w - 24, 124, '#c8a878', 3);
        for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) circ(c, L + 24 + i * 19, pt + 12 + j * 19, 1.6, '#8a6d45');
        // kladivo
        line(c, L + 36, pt + 22, L + 36, pt + 92, '#6b4a30', 6); box(c, L + 22, pt + 14, 28, 12, '#5d6670', 2);
        // dva klíče
        for (const [kx, len] of [[L + 70, 64], [L + 88, 52]]) { line(c, kx, pt + 22, kx, pt + 22 + len, '#9aa3ad', 5); circ(c, kx, pt + 20, 7, '#9aa3ad'); circ(c, kx, pt + 20, 3, '#c8a878'); }
        // pilka
        c.fillStyle = '#c9ccd1'; c.beginPath(); c.moveTo(L + 108, pt + 30); c.lineTo(L + 162, pt + 30); c.lineTo(L + 162, pt + 46); c.lineTo(L + 116, pt + 40); c.closePath(); c.fill();
        box(c, L + 98, pt + 24, 16, 26, '#c0392b', 4);
        // kleště
        line(c, L + 178, pt + 22, L + 192, pt + 84, '#c0392b', 4); line(c, L + 198, pt + 22, L + 184, pt + 84, '#c0392b', 4);
        // obrys šroubováku – na svém místě chybí
        c.strokeStyle = '#3b2a1f'; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.strokeRect(L + 214, pt + 18, 10, 30); c.strokeRect(L + 217, pt + 48, 4, 38); c.setLineDash([]);
        // páska izolepy na háčku
        circ(c, L + 140, pt + 84, 13, '#7f8c8d'); circ(c, L + 140, pt + 84, 6, '#c8a878');
        // pracovní deska
        shadow(c, x, y, w);
        box(c, L + 8, y - 70, 10, 70, '#5a4632'); box(c, L + w - 18, y - 70, 10, 70, '#5a4632');
        box(c, L + 14, y - 30, w - 28, 6, '#5a4632');
        box(c, L + 30, y - 24, 60, 18, '#7f8c8d', 2); box(c, L + 96, y - 22, 44, 16, '#c0392b', 2); // bedýnky pod ponkem
        box(c, L, y - 84, w, 16, '#8b6b45', 3); box(c, L, y - 70, w, 4, '#6b5236');
        // svěrák
        box(c, L + 16, y - 104, 36, 20, '#4f6d7a', 3); box(c, L + 20, y - 112, 28, 8, '#3c5662', 2); line(c, L + 14, y - 96, L + 2, y - 96, '#888', 3);
        // rozebraný zdroj, krabička šroubků, pájka, plechovka
        box(c, x - 34, y - 98, 46, 14, '#9aa3ad', 2); box(c, x - 30, y - 96, 18, 9, '#2ecc71', 1);
        box(c, x + 22, y - 93, 24, 9, '#c0392b', 2);
        line(c, x + 56, y - 86, x + 84, y - 100, '#555', 3); box(c, x + 82, y - 104, 10, 6, '#e67e22', 2);
        box(c, L + w - 34, y - 102, 12, 18, '#d4af37', 3);
      },
    },
    // harampádí: paleta, pneumatiky, kužel, převrácená kancelářská židle, krabice, plechovky barvy a starý větrák
    scrap: {
      w: 270, h: 170, d: 44,
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 270);
        c.save(); c.translate(x, y);
        // opřená paleta a prkno vzadu
        c.save(); c.rotate(-0.12);
        for (let i = 0; i < 5; i++) box(c, -130 + i * 26, -150, 20, 120, i % 2 ? '#a3825a' : '#b08f63', 2);
        box(c, -136, -138, 134, 12, '#8b6b45', 2); box(c, -136, -66, 134, 12, '#8b6b45', 2);
        c.restore();
        box(c, 92, -168, 16, 150, '#7f8c8d', 3); box(c, 88, -172, 24, 8, '#95a5a6', 2); // stará trubka / stojan
        // krabice „VÁNOCE 2009“ a na ní starý monitor
        box(c, 6, -96, 74, 58, '#c49a6c', 3); line(c, 6, -82, 80, -82, '#a67c52', 2); text(c, 'VÁNOCE 2009', 43, -62, 8, '#5a3b22', 'center', 800);
        box(c, 16, -142, 56, 46, '#d8d2c0', 4); box(c, 22, -137, 44, 32, '#3a3f47', 2); box(c, 34, -96, 20, 6, '#bdb6a0', 2);
        line(c, 24, -134, 62, -108, 'rgba(255,255,255,.35)', 2); // prasklá obrazovka
        // dvě pneumatiky na sobě
        for (const yy of [0, -22]) { ell(c, -88, yy - 12, 44, 15, '#1e1e1e'); ell(c, -88, yy - 15, 21, 6, '#4a4a4a'); }
        // starý větrák na pneumatikách
        line(c, -88, -52, -88, -40, '#555', 4); circ(c, -88, -72, 20, '#9aa3ad'); circ(c, -88, -72, 15, '#c9ccd1');
        for (let i = 0; i < 3; i++) { const an = i * 2.09 + 0.4; line(c, -88, -72, -88 + Math.cos(an) * 13, -72 + Math.sin(an) * 13, '#7f8c8d', 5); }
        // dopravní kužel
        c.fillStyle = '#e67e22'; c.beginPath(); c.moveTo(-40, -4); c.lineTo(-26, -82); c.lineTo(-12, -4); c.closePath(); c.fill();
        box(c, -46, -8, 40, 8, '#d35400', 1); box(c, -36, -54, 20, 8, '#fff'); box(c, -31, -72, 10, 6, '#fff');
        // kancelářská židle převrácená na bok: kolečka trčí doprava
        c.save(); c.translate(40, -22); c.rotate(-1.45);
        box(c, -6, -30, 52, 12, '#34495e', 4); box(c, -8, -62, 10, 34, '#34495e', 3);
        line(c, 20, -18, 20, 4, '#555', 4);
        for (const dx of [-16, 0, 16]) { line(c, 20, 4, 20 + dx, 14, '#555', 3); circ(c, 20 + dx, 16, 4.5, '#222'); }
        c.restore();
        // plechovky barvy, jedna převrácená s loužičkou
        box(c, 84, -30, 24, 30, '#bdc3c7', 2); box(c, 84, -32, 24, 5, '#7f8c8d'); box(c, 86, -22, 20, 9, '#2980b9');
        ell(c, 128, -2, 18, 5, '#c0392b'); c.save(); c.translate(120, -10); c.rotate(1.57); box(c, -10, -9, 20, 18, '#bdc3c7', 2); box(c, -8, -4, 16, 6, '#c0392b'); c.restore();
        // smotaný kabel
        c.strokeStyle = '#111'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-6, -6, 16 - i * 3, 5 - i, 0, 0, Math.PI * 2); c.stroke(); }
        c.restore();
      },
    },
    // regál se šanony (účtárna); o.label = cedulka nahoře
    binders: {
      w: 150, h: 252, d: 30,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2, H = 246, seed = Math.round(x / 7);
        const cols = ['#1f5fbf', '#c0392b', '#2e7d32', '#6d4c41', '#f39c12', '#455a64', '#8e44ad'];
        shadow(c, x, y, w);
        box(c, L, y - H, w, H, '#8a8f96', 2);
        for (let s = 0; s < 5; s++) {
          const sy = y - H + 8 + s * 47;
          box(c, L + 5, sy, w - 10, 41, '#5f646b');
          let bx = L + 8;
          for (let i = 0; bx < L + w - 22; i++) {
            const k = (seed + i * 7 + s * 13) % 11;
            if (k === 3) { // naležato naskládané šanony
              for (let j = 0; j < 3; j++) box(c, bx, sy + 41 - 9 - j * 9, 30, 8, cols[(k + j + s) % cols.length], 1);
              box(c, bx + 4, sy + 41 - 30, 22, 3, '#fbf8ee'); bx += 33; continue;
            }
            const bw = 14 + (k % 3) * 2, bh = 33 + (k % 4);
            box(c, bx, sy + 41 - bh, bw, bh, cols[(i + s * 2 + seed) % cols.length], 1);
            box(c, bx + 3, sy + 41 - bh + 5, bw - 6, 11, '#f5f5f5', 1);
            circ(c, bx + bw / 2, sy + 41 - 7, 2.4, '#eee');
            if (k === 7) box(c, bx + 2, sy + 41 - bh - 5, bw - 4, 7, '#fbf8ee'); // čouhající faktura
            bx += bw + 1;
          }
          box(c, L + 3, sy + 41, w - 6, 5, '#a3a8af');
        }
        if (o.label) { box(c, x - 40, y - H - 16, 80, 14, '#f5f5f5', 2); text(c, o.label, x, y - H - 9, 7, '#333', 'center', 800); }
      },
    },
    // dřevěné knihovnické schůdky
    stepladder: {
      w: 70, h: 132, d: 22,
      draw(c, o) {
        const { x, y } = o, col = '#a0794f';
        shadow(c, x, y, 66);
        line(c, x - 24, y, x - 6, y - 124, shade(col, -0.25), 6);
        line(c, x + 26, y, x + 8, y - 124, shade(col, -0.25), 6);
        line(c, x - 32, y, x - 10, y - 128, col, 7);
        line(c, x + 32, y, x + 12, y - 128, col, 7);
        for (const [h, hw] of [[32, 28], [64, 23], [96, 18]]) box(c, x - hw, y - h - 5, hw * 2, 8, shade(col, 0.1), 2);
        box(c, x - 16, y - 134, 32, 9, shade(col, 0.15), 2);
      },
    },
    // děrnoštítkový počítač: skříň s páskovými jednotkami, blikající panel a čtečka štítků
    punchcard: {
      w: 236, h: 204, d: 40,
      draw(c, o, t) {
        const { x, y } = o, L = x - 118;
        shadow(c, x, y, 236);
        box(c, L, y - 204, 122, 204, '#d8d2c0', 4);
        box(c, L + 6, y - 196, 110, 74, '#2b2f36', 3);
        const r = t * 1.4;
        [L + 34, L + 88].forEach((cx, n) => {
          circ(c, cx, y - 159, 25, '#9aa3ad'); circ(c, cx, y - 159, 21, '#6b5a3a'); circ(c, cx, y - 159, 8, '#2b2f36');
          for (let k = 0; k < 3; k++) { const a = r * (n ? -1 : 1) + k * 2.09; line(c, cx, y - 159, cx + Math.cos(a) * 19, y - 159 + Math.sin(a) * 19, '#c9ccd1', 3); }
        });
        box(c, L + 6, y - 116, 110, 42, '#3a3f47', 3);
        for (let i = 0; i < 18; i++) {
          const on = Math.floor(t * 4 + i * 1.7) % 3 === 0;
          circ(c, L + 15 + (i % 9) * 12, y - 105 + Math.floor(i / 9) * 15, 3, on ? (i % 4 ? '#f39c12' : '#e74c3c') : '#5a4a2a');
        }
        box(c, L + 10, y - 66, 102, 56, '#c9c2ae', 3);
        box(c, L + 20, y - 58, 82, 14, '#2c3e50', 2); text(c, 'MZDY · 1974', L + 61, y - 51, 7, '#f2c14e', 'center', 800);
        for (let i = 0; i < 4; i++) box(c, L + 20 + i * 22, y - 34, 16, 16, '#8f8a78', 2);
        // čtečka štítků
        box(c, L + 128, y - 92, 106, 92, '#cfc8b4', 4);
        box(c, L + 136, y - 108, 52, 18, '#9a937e', 2);
        for (let i = 0; i < 7; i++) box(c, L + 138, y - 110 - i * 2.4, 48, 2, i % 2 ? '#f2e6c4' : '#e3d39e');
        const k = (t * 0.45) % 1;
        box(c, L + 196, y - 102 + k * 18, 32, 15, '#f2e6c4', 1);
        for (let j = 0; j < 6; j++) box(c, L + 199 + j * 4.6, y - 99 + k * 18 + (j % 3) * 3, 2, 3, '#555');
        for (let i = 0; i < 9; i++) box(c, L + 150, y - 30 - i * 3, 64, 3, i % 2 ? '#f2e6c4' : '#e8d9a8');
        for (let j = 0; j < 10; j++) box(c, L + 154 + j * 6, y - 57 + (j % 4) * 2, 2, 3, '#444');
        text(c, 'NEPŘEHAZOVAT POŘADÍ!', L + 181, y - 70, 6, '#c0392b', 'center', 800);
      },
    },
    // papíry a účtenky rozházené po zemi (kreslí se pod postavami)
    papers: {
      w: 170, h: 30, d: 0, under: true,
      draw(c, o) {
        const { x, y } = o, n = o.n || 7, seed = Math.round(x * 3 + y * 7);
        for (let i = 0; i < n; i++) {
          const k = ((seed * (i + 3) * 9301 + 49297) % 233280) / 233280, k2 = ((seed * (i + 7) * 7177 + 1013) % 1000) / 1000;
          c.save(); c.translate(x + (k - 0.5) * (o.w || 170), y + (k2 - 0.5) * 26); c.scale(1, 0.5); c.rotate((k2 - 0.5) * 2.4);
          if (i % 3 === 1) { // účtenka
            box(c, -6, -16, 12, 32, '#fdfdf7', 1); for (let j = 0; j < 6; j++) line(c, -4, -12 + j * 5, 3, -12 + j * 5, '#b8b8b8', 1);
          } else {
            box(c, -15, -19, 30, 38, i % 2 ? '#fbf8ee' : '#f1ede0', 1);
            for (let j = 0; j < 5; j++) line(c, -11, -12 + j * 6, 10, -12 + j * 6, '#c9c4b5', 1.2);
            if (i % 4 === 0) circ(c, 8, 10, 5, 'rgba(192,57,43,.55)'); // razítko
          }
          c.restore();
        }
      },
    },
    // bankovní trezor ve zdi: kulaté dveře s kolem, šrouby a panty
    vault: {
      wall: true, w: 240, h: 232,
      draw(c, o) {
        const { x, y } = o, cy = y - 114, R = 100;
        box(c, x - 120, y - 232, 240, 232, '#6b7078', 6);
        box(c, x - 113, y - 225, 226, 225, '#4a4f57', 4);
        circ(c, x, cy, R + 7, '#2b2f36');
        const g2 = c.createRadialGradient(x - 30, cy - 34, 8, x, cy, R);
        g2.addColorStop(0, '#dde2e7'); g2.addColorStop(1, '#878f97');
        c.fillStyle = g2; c.beginPath(); c.arc(x, cy, R, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#6b737b'; c.lineWidth = 3; c.beginPath(); c.arc(x, cy, R - 15, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; circ(c, x + Math.cos(a) * (R - 7), cy + Math.sin(a) * (R - 7), 3, '#5e666e'); }
        c.strokeStyle = '#3a3f47'; c.lineWidth = 6; c.beginPath(); c.arc(x, cy, 34, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; line(c, x, cy, x + Math.cos(a) * 48, cy + Math.sin(a) * 48, '#3a3f47', 6); circ(c, x + Math.cos(a) * 50, cy + Math.sin(a) * 50, 6, '#2b2f36'); }
        circ(c, x, cy, 12, '#2b2f36'); circ(c, x, cy, 5, '#9aa3ad');
        box(c, x + R - 6, cy - 66, 22, 28, '#3a3f47', 3); box(c, x + R - 6, cy + 38, 22, 28, '#3a3f47', 3);
        box(c, x - 42, cy - 80, 84, 16, '#d4af37', 2); text(c, 'TREZOR', x, cy - 72, 9, '#4a3a10', 'center', 800);
      },
    },
    // oční skener u trezoru
    eyescanner: {
      wall: true, w: 50, h: 96,
      draw(c, o, t) {
        const { x, y } = o;
        box(c, x - 25, y - 96, 50, 96, '#2b2f36', 6);
        box(c, x - 19, y - 88, 38, 30, '#0b0f1a', 4);
        ell(c, x, y - 73, 14, 8, '#dfe6ee'); circ(c, x, y - 73, 6, '#2980b9'); circ(c, x, y - 73, 3, '#111');
        const k = (Math.sin(t * 2.4) + 1) / 2;
        box(c, x - 17, y - 86 + k * 26, 34, 2, 'rgba(255,60,60,.85)');
        text(c, 'IRIS ID', x, y - 46, 7, '#e74c3c', 'center', 800);
        circ(c, x, y - 26, 4, Math.floor(t * 2) % 2 ? '#e74c3c' : '#5a1d17');
        box(c, x - 12, y - 14, 24, 4, '#444', 2);
      },
    },
    // lísteček přilepený na dveřích (lines = řádky textu)
    note: {
      wall: true, w: 64, h: 48,
      draw(c, o) {
        const { x, y } = o;
        c.save(); c.translate(x, y - 24); c.rotate(-0.06);
        box(c, -30, -22, 60, 44, '#fffbe6', 1);
        box(c, -12, -27, 24, 9, 'rgba(220,220,200,.8)', 1);
        (o.lines || []).forEach((l, i) => text(c, l, 0, -6 + i * 12, 8, '#2c3e50', 'center', 700));
        c.restore();
      },
    },
    // balíček na pultu (elev = výška pultu)
    parcel: {
      w: 60, h: 40, d: 18,
      draw(c, o) {
        const x = o.x, y = o.y - (o.elev || 0);
        shadow(c, x, y, 60);
        box(c, x - 28, y - 30, 56, 30, '#c49a6c', 2);
        box(c, x - 28, y - 32, 56, 6, '#b5895a', 2);
        box(c, x - 3, y - 32, 6, 32, '#d9c49a');
        box(c, x - 26, y - 22, 20, 10, '#c0392b', 1);
        text(c, 'URG', x - 16, y - 17, 6, '#fff', 'center', 800);
      },
    },
    golfmat: {
      w: 540, h: 24, d: 0,
      draw(c, o, t) {
        const { x, y } = o, w = o.w, L = x - w / 2, R = x + w / 2;
        c.fillStyle = '#3f8f3a'; c.beginPath();
        c.moveTo(L + 14, y - 14); c.lineTo(R - 6, y - 14); c.lineTo(R + 6, y + 12); c.lineTo(L, y + 12); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke();
        ell(c, R - 40, y, 9, 4, '#1b1b1b');
        line(c, R - 40, y, R - 40, y - 70, '#ddd', 2);
        c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(R - 40, y - 70); c.lineTo(R - 14, y - 62); c.lineTo(R - 40, y - 54); c.closePath(); c.fill();
        // míček: kutálí se k jamce, většinou ji mine
        const k = (t * 0.22) % 1, e = 1 - Math.pow(1 - k, 2.2);
        const bx = L + 40 + e * (w - 66), miss = Math.floor(t * 0.22) % 3 !== 2;
        circ(c, bx, y - 2 + (miss ? e * -6 : 0), 4, '#ffffff');
      },
    },
    pipes: {
      wall: true, w: 300, h: 160,
      draw(c, o) {
        const { x, y } = o, w = o.w, L = x - w / 2;
        box(c, L, y - 150, w, 12, '#7f8790', 6);
        box(c, L, y - 110, w, 8, '#a0522d', 4);
        box(c, L + 40, y - 150, 10, 150, '#7f8790', 4);
        box(c, L + w - 70, y - 110, 8, 110, '#a0522d', 4);
        for (let i = 0; i < 4; i++) box(c, L + 30 + i * 70, y - 154, 14, 20, '#5d6670', 2);
        circ(c, L + w - 66, y - 10, 6, 'rgba(120,150,180,.5)');
      },
    },
  };

  // =====================================================================
  //  POSTAVY – kreslené z jednoduchých tvarů podle "look" objektu
  // =====================================================================
  /**
   * look: { skin, hair, hairStyle, shirt, jacket, pants, skirt, legs, shoes,
   *         tie, glasses, headphones, cap, beard, mustache, overalls, lanyard, belly,
   *         skirtShort (sukně nad kolena), garters (barva podvazků s krajkovým lemem punčoch),
   *         neckline (výstřih halenky), lips (rtěnka), cig (cigareta v ruce), mop (mop v ruce), drip (kape z něj voda),
   *         tank (tílko: holé svalnaté ruce), headband (barva čelenky),
   *         undies (jen spodní prádlo této barvy, holé tělo), bra (podprsenka k undies) }
   * o.lie = leží na zádech na zemi (spí, hlava za zády), o.crawl = plazí se po břiše hlavou dopředu
   */
  function person(c, look, x, y, o = {}) {
    const s = o.scale || 1, f = o.facing || 1, t = o.time || 0;
    const L = look;
    c.save();
    c.translate(x, y);
    const flat = o.lie || o.crawl, hs = o.crawl ? f : -f; // hs = strana, kde má ležící postava hlavu
    if (flat) {
      ell(c, hs * 50 * s, 2, 64 * s, 9 * s, 'rgba(0,0,0,0.22)');
      c.translate(0, -14 * s); c.rotate(hs * Math.PI / 2);
    } else ell(c, 0, 0, 22 * s, 6 * s, 'rgba(0,0,0,0.22)');
    c.scale(s * f, s);
    const sw = o.moving ? Math.sin(o.walk || 0) : 0;
    const bob = o.moving ? Math.abs(Math.cos(o.walk || 0)) * 2.2 : Math.sin(t * 2 + (o.seed || 0)) * 0.6;
    c.translate(0, -bob);
    const skin = L.skin || '#e8b98f';
    const pants = L.pants || '#2a2f3a', nude = !!L.undies; // nude = jen spodní prádlo
    const top = nude ? skin : L.overalls || L.jacket || L.shirt || '#ffffff';
    const sleeve = L.tank || nude ? skin : L.overalls ? (L.shirt || '#ccc') : top; // tank = tílko (holé ruce)
    const armW = L.tank ? 11 : 8;
    const shoe = L.shoes || '#1d1d1d';
    const legCol = nude ? skin : L.skirt ? (L.legs || skin) : pants;
    const bw = L.belly ? 19 : 15;

    // nohy (s podvazky: krajkový lem punčoch a pásek, který mizí pod lemem sukně)
    const hem = L.skirtShort ? -30 : -22;
    const leg = (lx, sgn, col) => {
      const fx = lx + sgn * sw * 8, lift = sgn * sw > 0 ? Math.abs(sw) * 3 : 0;
      line(c, lx, -42, fx, -3 - lift, col, 9);
      if (L.garters && L.skirt) {
        const at = (yy) => lx + (fx - lx) * ((yy + 42) / (39 - lift));
        line(c, at(-26) - 4.5, -26, at(-26) + 4.5, -26, shade(L.garters, 0.25), 3.2);
        for (let k = -1; k <= 1; k++) circ(c, at(-26) + k * 3, -24.6, 0.9, shade(L.garters, 0.45));
        line(c, at(-26) + 2, -27, at(hem) + 2, hem - 2, L.garters, 1.3);
      }
      ell(c, fx + 4, -2 - lift, 7, 3.6, shoe);
    };
    // sedící postava: o.sit = 'back' (u počítače, zády k divákovi) | 'side' (z profilu u stolu)
    // o.seat = výška sedáku nad podlahou v px → trup se posune dolů, nohy se pokrčí
    if (o.sit) {
      const dy = 42 - (o.seat || 36) / s;
      c.translate(0, dy);
      if (o.sit === 'back') { personBack(c, L, o, t, bw, skin, top, sleeve); c.restore(); return; }
      const footY = -dy;
      const sleg = (lx, col) => { line(c, lx, -42, lx + 17, -42, col, 9); line(c, lx + 17, -42, lx + 19, footY - 4, col, 8); ell(c, lx + 23, footY - 2, 7, 3.6, shoe); };
      sleg(-4, shade(legCol, -0.25)); sleg(2, legCol);
      if (L.skirt) box(c, -bw, -47, bw + 16, 10, L.skirt, 4);
    } else {
      leg(-4, -1, shade(legCol, -0.25));
      leg(4, 1, legCol);
    }
    if (L.skirt && !o.sit) {
      const fl = L.skirtShort ? 1 : 5;
      c.fillStyle = L.skirt; c.beginPath(); c.moveTo(-bw, -44); c.lineTo(bw, -44); c.lineTo(bw + fl, hem); c.lineTo(-bw - fl, hem); c.closePath(); c.fill();
      if (L.skirtShort) line(c, -bw - fl + 1, hem + 0.5, bw + fl - 1, hem + 0.5, shade(L.skirt, -0.3), 1.2);
    }
    // vlasy za hlavou (dlouhé)
    const hairC = L.hair || '#2b1d14';
    if (L.hairStyle === 'long') box(c, -16, -114, 22, 46, hairC, 8);
    if (L.hairStyle === 'ponytail') { c.save(); c.translate(-14, -104); c.rotate(0.3 + Math.sin(t * 3) * 0.05); ell(c, 0, 10, 6, 16, hairC); c.restore(); }
    // zadní ruka
    const armSw = -sw * 7;
    line(c, -2, -80, -2 - armSw, -48, shade(sleeve, -0.25), armW);
    circ(c, -2 - armSw, -46, 4.5, shade(skin, -0.15));
    // trup
    box(c, -bw, -86, bw * 2, 48, top, 8);
    if (L.overalls) {
      box(c, -bw + 3, -86, 8, 16, L.shirt || '#ccc', 3); box(c, bw - 11, -86, 8, 16, L.shirt || '#ccc', 3);
      box(c, -6, -70, 14, 12, shade(L.overalls, 0.12), 2);
    }
    if (L.neckline && !L.jacket) { c.fillStyle = shade(skin, -0.04); c.beginPath(); c.moveTo(2, -86); c.lineTo(bw - 2, -86); c.lineTo(bw - 7, -73); c.closePath(); c.fill(); }
    if (L.belt) box(c, -bw, -47, bw * 2, 4, L.belt, 1);
    if (nude) {
      box(c, -bw, -50, bw * 2, 12, L.undies, 4);
      if (L.bra) { box(c, -bw + 1, -80, bw * 2 - 2, 8, L.bra, 3); line(c, -bw + 4, -86, -bw + 6, -80, L.bra, 2); line(c, bw - 5, -86, bw - 7, -80, L.bra, 2); }
    }
    if (L.jacket) {
      // přední strana – košile + kravata
      c.fillStyle = L.shirt || '#fff'; c.beginPath(); c.moveTo(4, -86); c.lineTo(bw - 1, -86); c.lineTo(bw - 3, -62); c.closePath(); c.fill();
    }
    if (L.tie) { c.fillStyle = L.tie; c.beginPath(); c.moveTo(bw - 6, -84); c.lineTo(bw - 2, -84); c.lineTo(bw - 1, -64); c.lineTo(bw - 5, -60); c.lineTo(bw - 7, -64); c.closePath(); c.fill(); }
    if (L.lanyard) { line(c, -4, -86, 6, -64, L.lanyard, 2); box(c, 3, -66, 9, 12, '#fff', 1); }
    if (!L.skirt && !nude) box(c, -bw, -42, bw * 2, 5, shade(pants, -0.3), 2);
    // krk + hlava
    box(c, -3, -92, 8, 8, shade(skin, -0.1));
    circ(c, 2, -104, 15, skin);
    circ(c, -4, -103, 3.5, shade(skin, -0.12)); // ucho
    // vousy
    if (L.beard) { c.fillStyle = L.beard; c.beginPath(); c.arc(4, -102, 15, 0.1 * Math.PI, 0.85 * Math.PI); c.closePath(); c.fill(); }
    if (L.mustache) box(c, 8, -98, 10, 3.5, L.mustache, 2);
    // vlasy
    const hairTop = () => { c.fillStyle = hairC; c.beginPath(); c.arc(1, -106, 16, Math.PI * 0.92, Math.PI * 2.03); c.closePath(); c.fill(); box(c, -14, -108, 9, 12, hairC, 3); };
    switch (L.hairStyle) {
      case 'bald': box(c, -13, -106, 7, 9, hairC, 3); break;
      case 'receding': c.fillStyle = hairC; c.beginPath(); c.arc(1, -106, 16, Math.PI * 1.0, Math.PI * 1.55); c.lineTo(1, -106); c.closePath(); c.fill(); box(c, -14, -108, 9, 12, hairC, 3); break;
      case 'curly': for (let i = 0; i < 7; i++) { const a = Math.PI * (0.95 + i * 0.17); circ(c, 1 + Math.cos(a) * 14, -106 + Math.sin(a) * 14, 7, hairC); } break;
      case 'spiky': hairTop(); c.fillStyle = hairC; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-10 + i * 7, -116); c.lineTo(-6 + i * 7, -128); c.lineTo(-2 + i * 7, -116); c.fill(); } break;
      case 'bun': hairTop(); circ(c, -8, -122, 8, hairC); break;
      case 'quiff': hairTop(); c.fillStyle = hairC; c.beginPath(); c.ellipse(7, -120, 12, 6.5, -0.3, 0, Math.PI * 2); c.fill(); line(c, -6, -118, 10, -124, shade(hairC, 0.25), 1.5); break;
      default: hairTop();
    }
    // obličej
    const blink = o.lie || Math.floor(t * 10 + (o.seed || 0) * 13) % 37 === 0; // kdo leží, spí
    if (blink) line(c, 7, -105, 12, -105, '#222', 1.5); else circ(c, 9.5, -105, 2, '#222');
    line(c, 6, -111, 13, -112, shade(hairC, 0.1), 2);
    circ(c, 16.5, -101, 2.5, shade(skin, -0.1));
    if (o.talking && Math.floor(t * 8) % 2 === 0) ell(c, 11, -96, 3, 2.2, L.lips || '#7a2e2e');
    else line(c, 8, -96, 13, -96.5, L.lips || '#7a3e3e', L.lips ? 2.4 : 1.6);
    if (L.glasses) {
      c.strokeStyle = L.glasses === true ? '#222' : L.glasses; c.lineWidth = 1.6;
      c.beginPath(); c.arc(10, -105, 4.5, 0, Math.PI * 2); c.stroke();
      line(c, 5.5, -105, -2, -104, c.strokeStyle, 1.4);
    }
    if (L.headphones) {
      c.strokeStyle = L.headphones; c.lineWidth = 3.5; c.beginPath(); c.arc(0, -106, 19, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      box(c, -9, -110, 9, 15, L.headphones, 4);
    }
    if (L.headband) { box(c, -13, -114, 30, 5, L.headband, 2); line(c, -12, -111, -20, -100, L.headband, 2.5); line(c, -12, -111, -17, -98, L.headband, 2.5); }
    if (L.cap) {
      c.fillStyle = L.cap; c.beginPath(); c.arc(1, -108, 16, Math.PI, Math.PI * 2); c.closePath(); c.fill();
      box(c, 6, -111, 20, 5, shade(L.cap, -0.2), 2);
    }
    // přední ruka (při mluvení gestikuluje)
    let hx = 2 + armSw, hy = -48;
    if (o.talking) { hx = 14 + Math.sin(t * 6) * 3; hy = -64 + Math.cos(t * 5) * 3; }
    if (o.holding) { hx = 14; hy = -60; }
    // u stolu z profilu: ruka na stole, při jídle občas vidlička k puse
    if (o.sit === 'side' && !o.talking) { const k = o.eat ? Math.max(0, Math.sin(t * 2.2 + (o.seed || 0))) : 0; hx = 22 - 9 * k; hy = -58 - 36 * k; }
    // golfová hůl (look.club) – ředitel pateuje na koberci
    const swing = L.club && !o.moving && !o.talking ? Math.sin(t * 1.8) * 9 : 0;
    if (L.club && !o.holding) { hx = 12 + swing * 0.35; hy = -46; }
    // cigareta (look.cig): co chvíli ji dá k puse a pak vyfoukne kouř
    const puff = L.cig && !o.moving && !o.talking && !o.sit ? Math.pow(Math.max(0, Math.sin(t * 0.7 + (o.seed || 0))), 6) : 0;
    if (L.cig && !o.holding && !o.talking) { hx = 8 + 4 * puff; hy = -56 - 42 * puff; }
    // mop (look.mop): uklízečka ho drží; když stojí, vytírá (o.mopping)
    const sweep = L.mop && o.mopping ? Math.sin(t * 3 + (o.seed || 0)) : 0;
    if (L.mop && !o.sit) {
      if (!o.talking) { hx = 15 + sweep * 4; hy = -60; }
      const mx = 32 + sweep * 16, my = -4, ex2 = hx + (hx - mx) * 0.45, ey2 = hy + (hy - (my - 8)) * 0.45;
      if (o.mopping) ell(c, mx, -1, 28, 5, 'rgba(140,190,230,.35)');
      line(c, ex2, ey2, mx, my - 8, '#c8a165', 3);
      box(c, mx - 9, my - 11, 18, 5, '#3d7ab8', 2);
      for (let i = -3; i <= 3; i++) line(c, mx + i * 2.6, my - 7, mx + i * 3.4 + sweep * 3, my + 1, '#ece7da', 2.4);
    }
    line(c, 2, -80, hx, hy, sleeve, armW);
    circ(c, hx, hy + 2, 4.5, skin);
    if (o.eat && o.sit === 'side' && !o.talking) line(c, hx, hy + 2, hx + 9, hy - 5, '#bfc4c9', 2);
    if (L.club && !o.holding) { const bx = 24 + swing, by = -3; line(c, hx, hy + 2, bx, by, '#c9ccd1', 2.5); box(c, bx - 3, by - 3, 14, 5, '#4a4f57', 1); }
    if (o.holding) mug(c, hx + 4, hy + 2, '#fff');
    if (L.cig && !o.holding) {
      const cx0 = hx + 3, cy0 = hy;
      line(c, cx0, cy0, cx0 + 9, cy0 - 3, '#f4f1ea', 2.4);
      circ(c, cx0 + 9.6, cy0 - 3.2, 1.7, Math.floor(t * 6) % 2 ? '#ff7a2a' : '#ff4a1a');
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.45 + i / 4) % 1;
        c.fillStyle = `rgba(225,225,225,${0.45 * (1 - k)})`;
        c.beginPath(); c.arc(cx0 + 10 + Math.sin(k * 6 + i) * 4, cy0 - 7 - k * 42, 2 + k * 5, 0, Math.PI * 2); c.fill();
      }
      // vydechnutý obláček kouře chvíli po potáhnutí
      const ex = L.cig && !o.moving && !o.talking ? Math.pow(Math.max(0, Math.sin(t * 0.7 + (o.seed || 0) - 1.1)), 3) : 0;
      if (ex > 0.05) for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(235,235,235,${0.5 * ex})`; c.beginPath(); c.arc(22 + (1 - ex) * 26 + i * 7, -98 - (1 - ex) * 12 - i * 3, 4 + i * 2 + (1 - ex) * 6, 0, Math.PI * 2); c.fill(); }
    }
    // vodník (look.drip): z šosu mu pořád kape a pod ním je loužička
    if (L.drip) {
      ell(c, -8, 1, 12, 3, 'rgba(90,160,230,.35)');
      for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; circ(c, -14 + i * 4, -44 + k * 42, 1.8, `rgba(90,160,230,${0.85 * (1 - k)})`); }
    }
    c.restore();
    // spáč: nad hlavou stoupají „z“
    if (o.lie) for (let i = 0; i < 3; i++) {
      const k = (t * 0.35 + i / 3 + (o.seed || 0)) % 1;
      text(c, 'z', x + hs * 118 * s + k * 16, y - 30 - k * 46, 9 + k * 9, `rgba(255,255,255,${0.8 * (1 - k)})`, 'center', 800);
    }
  }

  /** Sedící postava zezadu (u monitoru, zády k divákovi): trup a hlava, nohy schová židle a stůl. */
  function personBack(c, L, o, t, bw0, skin, top, sleeve) {
    const bw = bw0 + 3, hairC = L.hair || '#2b1d14', ty = o.hectic ? Math.sin(t * 26 + (o.seed || 0)) * 3.2 : Math.sin(t * 9 + (o.seed || 0)) * 1.2;
    const nod = o.talking ? Math.sin(t * 7) * 1.5 : o.hectic ? Math.sin(t * 13 + (o.seed || 0)) * 1.4 : 0;
    if (o.hectic && !o.talking) { // papíry létají vzduchem, jak je účetní přehazuje
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.55 + i * 0.5 + (o.seed || 0) * 0.13) % 1;
        if (k > 0.55) continue;
        const px = Math.sin(i * 2.7 + (o.seed || 0)) * 26 + (i ? 1 : -1) * k * 34, py = -128 - Math.sin(k / 0.55 * Math.PI) * 46;
        c.save(); c.translate(px, py); c.rotate(k * 7 * (i ? 1 : -1));
        box(c, -9, -11, 18, 22, '#fbf8ee', 1); for (let j = 0; j < 3; j++) line(c, -6, -6 + j * 5, 6, -6 + j * 5, '#c9c4b5', 1);
        c.restore();
      }
    }
    // paže vedou dopředu ke klávesnici (předloktí schová trup), při psaní se lehce hýbou
    line(c, -bw + 3, -82, -bw - 2, -58 + ty, shade(sleeve, -0.2), 8);
    line(c, bw - 3, -82, bw + 2, -58 - ty, shade(sleeve, -0.2), 8);
    box(c, -bw, -86, bw * 2, 48, top, 8);
    if (L.overalls) { box(c, -bw, -86, bw * 2, 16, L.shirt || '#ccc', 8); line(c, -bw + 6, -86, bw - 6, -64, L.overalls, 5); line(c, bw - 6, -86, -bw + 6, -64, L.overalls, 5); }
    else if (L.jacket) line(c, 0, -84, 0, -40, shade(top, -0.2), 1.5);
    box(c, -4, -92, 8, 8, shade(skin, -0.1));
    c.save(); c.translate(o.hectic && !o.talking ? Math.sin(t * 3.3 + (o.seed || 0)) * 2.5 : 0, nod);
    circ(c, -15, -103, 3.5, shade(skin, -0.12)); circ(c, 15, -103, 3.5, shade(skin, -0.12));
    circ(c, 0, -104, 15, skin);
    const full = () => { c.fillStyle = hairC; c.beginPath(); c.arc(0, -105, 16, Math.PI * 0.8, Math.PI * 2.2); c.closePath(); c.fill(); };
    switch (L.hairStyle) {
      case 'bald': c.fillStyle = hairC; c.beginPath(); c.arc(0, -104, 15.5, Math.PI * 0.08, Math.PI * 0.92); c.closePath(); c.fill(); break; // věnec vlasů vzadu dole
      case 'receding': full(); ell(c, 0, -115, 10, 6, skin); break;
      case 'curly': circ(c, 0, -106, 11, hairC); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.8 + i * 0.175); circ(c, Math.cos(a) * 13, -105 + Math.sin(a) * 13, 7, hairC); } break;
      case 'spiky': full(); c.fillStyle = hairC; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-14 + i * 6, -116); c.lineTo(-11 + i * 6, -127); c.lineTo(-8 + i * 6, -116); c.fill(); } break;
      case 'bun': full(); circ(c, 0, -122, 8, hairC); break;
      case 'long': full(); box(c, -16, -108, 32, 40, hairC, 8); break;
      case 'ponytail': full(); c.save(); c.translate(0, -100); c.rotate(Math.sin(t * 3) * 0.06); ell(c, 0, 12, 5.5, 15, hairC); c.restore(); break;
      case 'quiff': full(); ell(c, 0, -120, 11, 5, hairC); break;
      default: full();
    }
    if (L.headphones) { c.strokeStyle = L.headphones; c.lineWidth = 3.5; c.beginPath(); c.arc(0, -106, 18, Math.PI, Math.PI * 2); c.stroke(); box(c, -21, -111, 7, 15, L.headphones, 3); box(c, 14, -111, 7, 15, L.headphones, 3); }
    if (L.headband) { box(c, -16, -114, 32, 5, L.headband, 2); line(c, 0, -111, -4, -98, L.headband, 2.5); line(c, 0, -111, 4, -98, L.headband, 2.5); }
    if (L.cap) { c.fillStyle = L.cap; c.beginPath(); c.arc(0, -108, 16, Math.PI, Math.PI * 2); c.closePath(); c.fill(); box(c, -5, -105, 10, 4, shade(L.cap, -0.25), 2); }
    if (L.glasses) { const gc = L.glasses === true ? '#222' : L.glasses; line(c, -16, -106, -13, -103, gc, 1.4); line(c, 16, -106, 13, -103, gc, 1.4); }
    c.restore();
  }

  /** Rage mód: hráč jako svalnatý rudý ďábel s rohy, ocasem a párou z hlavy a nosu. */
  function devil(c, x, y, o = {}) {
    const s = (o.scale || 1) * 1.08, f = o.facing || 1, t = o.time || 0;
    const R = '#c0281c', RD = '#8e1a12', RL = '#e0473a', BL = '#2a0000';
    c.save();
    c.translate(x, y);
    ell(c, 0, 0, 27 * s, 7 * s, 'rgba(0,0,0,0.3)');
    c.scale(s * f, s);
    const sw = o.moving ? Math.sin(o.walk || 0) : 0;
    const bob = o.moving ? Math.abs(Math.cos(o.walk || 0)) * 2.6 : Math.abs(Math.sin(t * 5)) * 1.6; // těžce oddechuje
    c.translate(0, -bob);
    // ocas se šipkou
    const tw = Math.sin(t * 3) * 8;
    c.strokeStyle = RD; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-12, -46); c.bezierCurveTo(-36, -42, -42 + tw, -10, -28 + tw, -16); c.stroke();
    c.fillStyle = RD; c.beginPath(); c.moveTo(-30 + tw, -25); c.lineTo(-18 + tw, -17); c.lineTo(-31 + tw, -9); c.closePath(); c.fill();
    // nohy s kopyty
    const leg = (lx, sg, col) => {
      const fx = lx + sg * sw * 9, lift = sg * sw > 0 ? Math.abs(sw) * 3 : 0;
      line(c, lx, -48, fx, -5 - lift, col, 13);
      ell(c, fx + 3, -3 - lift, 8, 4.5, '#1a1a1a');
    };
    leg(-7, -1, RD); leg(7, 1, R);
    box(c, -21, -54, 42, 13, '#1d1d1d', 4); // trenýrky
    // zadní paže
    const armSw = -sw * 7;
    line(c, -20, -94, -27 - armSw, -64, RD, 14);
    circ(c, -27 - armSw, -60, 8, RD);
    // trup: široká ramena, úzký pas, prsní svaly, pekáč buchet
    c.fillStyle = R; c.beginPath();
    c.moveTo(-30, -100); c.lineTo(30, -100); c.quadraticCurveTo(32, -80, 18, -53); c.lineTo(-18, -53); c.quadraticCurveTo(-32, -80, -30, -100);
    c.closePath(); c.fill();
    c.strokeStyle = RD; c.lineWidth = 2;
    c.beginPath(); c.arc(-9, -89, 10, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
    c.beginPath(); c.arc(10, -89, 10, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
    for (let i = 0; i < 3; i++) { box(c, -9, -74 + i * 7, 7, 5, RL, 2); box(c, 2, -74 + i * 7, 7, 5, RL, 2); }
    // krk a hlava
    box(c, -7, -110, 16, 12, RD, 3);
    circ(c, 2, -120, 15, R);
    // rohy
    c.fillStyle = '#f3e6c4';
    c.beginPath(); c.moveTo(-9, -131); c.quadraticCurveTo(-18, -146, -8, -155); c.quadraticCurveTo(-10, -142, -2, -133); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(7, -133); c.quadraticCurveTo(12, -149, 23, -152); c.quadraticCurveTo(17, -141, 14, -130); c.closePath(); c.fill();
    // vztekle obočí, svítící oči, tlama s tesáky, kozí bradka
    line(c, 2, -130, 16, -123, BL, 3.5);
    circ(c, 10, -120, 3.4, '#ffe14d'); circ(c, 10.6, -120, 1.3, BL);
    c.fillStyle = BL; c.beginPath(); c.moveTo(3, -110); c.lineTo(17, -111); c.lineTo(14, -104); c.lineTo(5, -104); c.closePath(); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(6, -110); c.lineTo(8, -106); c.lineTo(10, -110); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(11, -110.5); c.lineTo(13, -106.5); c.lineTo(15, -110.5); c.closePath(); c.fill();
    c.fillStyle = BL; c.beginPath(); c.moveTo(6, -104); c.lineTo(13, -104); c.lineTo(9, -94); c.closePath(); c.fill();
    // přední paže: při řvaní hrozí pěstí nad hlavou
    let hx = 20 + armSw * 0.5, hy = -62;
    if (o.talking) { hx = 28 + Math.sin(t * 9) * 4; hy = -116 + Math.cos(t * 7) * 4; }
    line(c, 20, -94, hx, hy, R, 14);
    circ(c, (20 + hx) / 2 + 2, (-94 + hy) / 2 - 2, 8.5, RL); // biceps
    circ(c, hx, hy, 8.5, R);
    // pára z hlavy a z nosu
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.9 + i * 0.25) % 1;
      c.fillStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
      c.beginPath(); c.arc(-12 - k * 14 + Math.sin(k * 8 + i) * 3, -128 - k * 34, 4 + k * 9, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(20 + k * 22, -114 - k * 8 + Math.sin(k * 6 + i) * 2, 2.5 + k * 6, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /** Sněžení přes celou místnost (board při pařbě): vločky „cukru“ padají a vlní se. */
  function snow(c, t, w, h, n = 340) {
    for (let i = 0; i < n; i++) {
      const sp = 40 + (i * 53) % 60, k = ((t * sp) / h + (i * 0.6180339) % 1) % 1;
      const px = ((i * 977.3) % w) + Math.sin(t * 1.3 + i) * 18, py = k * h;
      circ(c, px, py, 1.4 + (i % 4) * 0.8, `rgba(255,255,255,${0.55 + (i % 3) * 0.15})`);
    }
  }
  return { PROPS, person, devil, shade, mix, box, ell, circ, line, text, rr, sky, mug, snow };
})();
