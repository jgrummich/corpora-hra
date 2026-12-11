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
          box(c, x - 34, sy - 8, 68, 8, '#cfc6a8', 2);
          box(c, x - 30, sy - 58, 60, 50, '#ddd3b3', 5);
          box(c, x - 40, sy - 66, 80, 60, '#e8dfc0', 6);
          screen(c, x - 32, sy - 60, 64, 46, mode, t);
          box(c, x + 26, sy - 14, 6, 4, '#3ddc84', 1);
        } else for (let i = 0; i < n; i++) monitor(c, x + (i - (n - 1) / 2) * 76 + (o.monOffset || 0), sy, Array.isArray(mode) ? mode[i] : mode, t + i);
        if (n) box(c, x - 22 + (o.monOffset || 0), sy + 3, 44, 7, '#dcdcdc', 2);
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
      draw(c, o) {
        const { x, y } = o;
        shadow(c, x, y, 44);
        box(c, x - 20, y - 86, 40, 86, '#e9ecef', 4);
        box(c, x - 12, y - 66, 24, 10, '#c7ccd2', 2);
        circ(c, x - 5, y - 61, 2.5, '#2e86de'); circ(c, x + 5, y - 61, 2.5, '#e74c3c');
        c.fillStyle = 'rgba(120,190,255,0.75)'; rr(c, x - 16, y - 132, 32, 46, 10); c.fill();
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
        const locked = U.val(o.locked, g);
        box(c, L, y - h, w, h, o.color || '#8a6a4b', 2);
        box(c, L + 12, y - h + 14, w - 24, h * 0.38, shade(o.color || '#8a6a4b', 0.08), 3);
        box(c, L + 12, y - h * 0.52, w - 24, h * 0.42, shade(o.color || '#8a6a4b', 0.08), 3);
        circ(c, x + w / 2 - 16, y - h * 0.5, 5, '#d4af37');
        if (o.sign) {
          box(c, x - 64, y - h - 40, 128, 26, locked ? '#7f8c8d' : '#2c3e50', 4);
          text(c, o.sign, x, y - h - 27, 12, '#fff', 'center', 700);
        }
        if (o.glass) box(c, L + 18, y - h + 22, w - 36, 50, 'rgba(180,215,240,.8)', 3);
        // rohožka
        box(c, x - 46, y + 4, 92, 14, 'rgba(60,50,40,0.35)', 4);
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
        for (let i = 0; i < 4; i++) box(c, L + 22 + i * 32, y - 84, 6, 66, 'rgba(0,0,0,.12)');
        circ(c, L + 22, y - 4, 7, '#222'); circ(c, x + w / 2 - 22, y - 4, 7, '#222');
        box(c, x - 30, y - 70, 60, 22, '#f5f5f5', 3);
        text(c, o.label || 'PAPÍR', x, y - 59, 12, '#1f5fbf', 'center', 800);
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
        const { x, y } = o, w = o.w, L = x - w / 2;
        shadow(c, x, y, w);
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
        const { x, y } = o, n = o.n || 3;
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
          text(c, 'Připojování…', L + 90, top + 50, 9, '#7fd3ff', 'center', 600);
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
        c.save(); c.translate(x + 52, y - h + 26); c.rotate(t * 4);
        for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); box(c, 6, -1.5, 6, 3, `rgba(127,211,255,${0.15 + i * 0.1})`, 1); }
        c.restore();
        box(c, L, y - 22, w, 22, 'rgba(0,0,0,.6)');
        text(c, o.label || 'IT – připojování…', x, y - 11, 9, '#7fd3ff', 'center', 700);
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
        const { x, y } = o;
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
    shoes: {
      w: 80, h: 34, d: 0,
      draw(c, o) {
        const { x, y } = o;
        const cols = ['#c0392b', '#111', '#b03a6b', '#d4af37'];
        for (let i = 0; i < 4; i++) { const sx = x - 34 + i * 18; box(c, sx, y - 8, 14, 6, cols[i], 3); line(c, sx + 12, y - 6, sx + 13, y, cols[i], 2); }
        box(c, x + 40, y - 26, 26, 22, '#7a1f3d', 4); c.strokeStyle = '#7a1f3d'; c.lineWidth = 2.5; c.beginPath(); c.arc(x + 53, y - 26, 9, Math.PI, 0); c.stroke();
        box(c, x + 70, y - 20, 20, 16, '#d4af37', 3); c.strokeStyle = '#b8902a'; c.beginPath(); c.arc(x + 80, y - 20, 7, Math.PI, 0); c.stroke();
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
   *         tie, glasses, headphones, cap, beard, mustache, overalls, lanyard, belly }
   */
  function person(c, look, x, y, o = {}) {
    const s = o.scale || 1, f = o.facing || 1, t = o.time || 0;
    const L = look;
    c.save();
    c.translate(x, y);
    ell(c, 0, 0, 22 * s, 6 * s, 'rgba(0,0,0,0.22)');
    c.scale(s * f, s);
    const sw = o.moving ? Math.sin(o.walk || 0) : 0;
    const bob = o.moving ? Math.abs(Math.cos(o.walk || 0)) * 2.2 : Math.sin(t * 2 + (o.seed || 0)) * 0.6;
    c.translate(0, -bob);
    const skin = L.skin || '#e8b98f';
    const pants = L.pants || '#2a2f3a';
    const top = L.overalls || L.jacket || L.shirt || '#ffffff';
    const sleeve = L.overalls ? (L.shirt || '#ccc') : top;
    const shoe = L.shoes || '#1d1d1d';
    const legCol = L.skirt ? (L.legs || skin) : pants;
    const bw = L.belly ? 19 : 15;

    // nohy
    const leg = (lx, sgn, col) => {
      const fx = lx + sgn * sw * 8, lift = sgn * sw > 0 ? Math.abs(sw) * 3 : 0;
      line(c, lx, -42, fx, -3 - lift, col, 9);
      ell(c, fx + 4, -2 - lift, 7, 3.6, shoe);
    };
    leg(-4, -1, shade(legCol, -0.25));
    leg(4, 1, legCol);
    if (L.skirt) {
      c.fillStyle = L.skirt; c.beginPath(); c.moveTo(-bw, -44); c.lineTo(bw, -44); c.lineTo(bw + 5, -22); c.lineTo(-bw - 5, -22); c.closePath(); c.fill();
    }
    // vlasy za hlavou (dlouhé)
    const hairC = L.hair || '#2b1d14';
    if (L.hairStyle === 'long') box(c, -16, -114, 22, 46, hairC, 8);
    if (L.hairStyle === 'ponytail') { c.save(); c.translate(-14, -104); c.rotate(0.3 + Math.sin(t * 3) * 0.05); ell(c, 0, 10, 6, 16, hairC); c.restore(); }
    // zadní ruka
    const armSw = -sw * 7;
    line(c, -2, -80, -2 - armSw, -48, shade(sleeve, -0.25), 8);
    circ(c, -2 - armSw, -46, 4.5, shade(skin, -0.15));
    // trup
    box(c, -bw, -86, bw * 2, 48, top, 8);
    if (L.overalls) {
      box(c, -bw + 3, -86, 8, 16, L.shirt || '#ccc', 3); box(c, bw - 11, -86, 8, 16, L.shirt || '#ccc', 3);
      box(c, -6, -70, 14, 12, shade(L.overalls, 0.12), 2);
    }
    if (L.jacket) {
      // přední strana – košile + kravata
      c.fillStyle = L.shirt || '#fff'; c.beginPath(); c.moveTo(4, -86); c.lineTo(bw - 1, -86); c.lineTo(bw - 3, -62); c.closePath(); c.fill();
    }
    if (L.tie) { c.fillStyle = L.tie; c.beginPath(); c.moveTo(bw - 6, -84); c.lineTo(bw - 2, -84); c.lineTo(bw - 1, -64); c.lineTo(bw - 5, -60); c.lineTo(bw - 7, -64); c.closePath(); c.fill(); }
    if (L.lanyard) { line(c, -4, -86, 6, -64, L.lanyard, 2); box(c, 3, -66, 9, 12, '#fff', 1); }
    if (!L.skirt) box(c, -bw, -42, bw * 2, 5, shade(pants, -0.3), 2);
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
      default: hairTop();
    }
    // obličej
    const blink = Math.floor(t * 10 + (o.seed || 0) * 13) % 37 === 0;
    if (blink) line(c, 7, -105, 12, -105, '#222', 1.5); else circ(c, 9.5, -105, 2, '#222');
    line(c, 6, -111, 13, -112, shade(hairC, 0.1), 2);
    circ(c, 16.5, -101, 2.5, shade(skin, -0.1));
    if (o.talking && Math.floor(t * 8) % 2 === 0) ell(c, 11, -96, 3, 2.2, '#7a2e2e');
    else line(c, 8, -96, 13, -96.5, '#7a3e3e', 1.6);
    if (L.glasses) {
      c.strokeStyle = L.glasses === true ? '#222' : L.glasses; c.lineWidth = 1.6;
      c.beginPath(); c.arc(10, -105, 4.5, 0, Math.PI * 2); c.stroke();
      line(c, 5.5, -105, -2, -104, c.strokeStyle, 1.4);
    }
    if (L.headphones) {
      c.strokeStyle = L.headphones; c.lineWidth = 3.5; c.beginPath(); c.arc(0, -106, 19, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      box(c, -9, -110, 9, 15, L.headphones, 4);
    }
    if (L.cap) {
      c.fillStyle = L.cap; c.beginPath(); c.arc(1, -108, 16, Math.PI, Math.PI * 2); c.closePath(); c.fill();
      box(c, 6, -111, 20, 5, shade(L.cap, -0.2), 2);
    }
    // přední ruka (při mluvení gestikuluje)
    let hx = 2 + armSw, hy = -48;
    if (o.talking) { hx = 14 + Math.sin(t * 6) * 3; hy = -64 + Math.cos(t * 5) * 3; }
    if (o.holding) { hx = 14; hy = -60; }
    // golfová hůl (look.club) – ředitel pateuje na koberci
    const swing = L.club && !o.moving && !o.talking ? Math.sin(t * 1.8) * 9 : 0;
    if (L.club && !o.holding) { hx = 12 + swing * 0.35; hy = -46; }
    line(c, 2, -80, hx, hy, sleeve, 8);
    circ(c, hx, hy + 2, 4.5, skin);
    if (L.club && !o.holding) { const bx = 24 + swing, by = -3; line(c, hx, hy + 2, bx, by, '#c9ccd1', 2.5); box(c, bx - 3, by - 3, 14, 5, '#4a4f57', 1); }
    if (o.holding) mug(c, hx + 4, hy + 2, '#fff');
    c.restore();
  }

  return { PROPS, person, shade, mix, box, ell, circ, line, text, rr, sky, mug };
})();
