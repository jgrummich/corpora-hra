'use strict';
// =====================================================================
//  ENGINE – obecné nástroje: matematika, pathfinding (A* na mřížce)
// =====================================================================

const VIEW_W = 1280;
const VIEW_H = 720;

const U = {
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
  inRect: (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
  /** Pokud je v funkce, zavolá ji s argumenty, jinak vrátí v. */
  val: (v, ...args) => (typeof v === 'function' ? v(...args) : v),
  pad2: (n) => String(n).padStart(2, '0'),
};

/** Binární halda pro A* */
class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v;
    let i = k.length; k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v;
    const top = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) {
        let l = 2 * i + 1, r = l + 1, m = i;
        let mk = lk;
        if (l < n && k[l] < mk) { m = l; mk = k[l]; }
        if (r < n && k[r] < mk) { m = r; }
        if (m === i) break;
        k[i] = k[m]; v[i] = v[m]; i = m;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}

/**
 * Navigační mřížka místnosti. Průchozí je podlaha mínus "stopy" nábytku.
 */
class NavGrid {
  constructor(width, floor, blockers, cell = 12) {
    this.cell = cell;
    this.cols = Math.ceil(width / cell);
    this.rows = Math.ceil(VIEW_H / cell);
    this.walk = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cx = (c + 0.5) * cell, cy = (r + 0.5) * cell;
        let ok = cx >= floor.x1 && cx <= floor.x2 && cy >= floor.y1 && cy <= floor.y2;
        if (ok) for (const b of blockers) if (U.inRect(b, cx, cy)) { ok = false; break; }
        this.walk[r * this.cols + c] = ok ? 1 : 0;
      }
    }
  }
  cellOf(x, y) {
    return [U.clamp(Math.floor(x / this.cell), 0, this.cols - 1), U.clamp(Math.floor(y / this.cell), 0, this.rows - 1)];
  }
  ok(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows && this.walk[r * this.cols + c] === 1; }
  isWalkable(x, y) { const [c, r] = this.cellOf(x, y); return this.ok(c, r); }
  center(c, r) { return { x: (c + 0.5) * this.cell, y: (r + 0.5) * this.cell }; }

  /** Nejbližší průchozí bod k (x, y). */
  nearest(x, y) {
    if (this.isWalkable(x, y)) return { x, y };
    const [c0, r0] = this.cellOf(x, y);
    for (let rad = 1; rad < 80; rad++) {
      let best = null, bd = Infinity;
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
          if (this.ok(c0 + dc, r0 + dr)) {
            const p = this.center(c0 + dc, r0 + dr);
            const d = U.dist(x, y, p.x, p.y);
            if (d < bd) { bd = d; best = p; }
          }
        }
      }
      if (best) return best;
    }
    return { x, y };
  }

  lineOfSight(ax, ay, bx, by) {
    const d = U.dist(ax, ay, bx, by);
    const steps = Math.ceil(d / (this.cell / 3));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!this.isWalkable(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    }
    return true;
  }

  /** A* – vrací pole bodů (bez startu). */
  findPath(sx, sy, tx, ty) {
    const s = this.nearest(sx, sy);
    const g = this.nearest(tx, ty);
    if (this.lineOfSight(s.x, s.y, g.x, g.y)) {
      const out = [];
      if (U.dist(sx, sy, s.x, s.y) > 1) out.push(s);
      out.push(g);
      return out;
    }
    const cols = this.cols, n = cols * this.rows;
    const [sc, sr] = this.cellOf(s.x, s.y);
    const [gc, gr] = this.cellOf(g.x, g.y);
    const start = sr * cols + sc, goal = gr * cols + gc;
    const gs = new Float32Array(n).fill(Infinity);
    const parent = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const heap = new MinHeap();
    const h = (c, r) => { const dx = Math.abs(c - gc), dy = Math.abs(r - gr); return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy); };
    gs[start] = 0; heap.push(h(sc, sr), start);
    const N = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    let found = false;
    while (heap.size) {
      const cur = heap.pop();
      if (closed[cur]) continue;
      if (cur === goal) { found = true; break; }
      closed[cur] = 1;
      const c = cur % cols, r = (cur / cols) | 0;
      for (const [dc, dr, cost] of N) {
        const nc = c + dc, nr = r + dr;
        if (!this.ok(nc, nr)) continue;
        if (dc && dr && (!this.ok(c + dc, r) || !this.ok(c, r + dr))) continue; // bez řezání rohů
        const ni = nr * cols + nc;
        if (closed[ni]) continue;
        const ng = gs[cur] + cost;
        if (ng < gs[ni]) { gs[ni] = ng; parent[ni] = cur; heap.push(ng + h(nc, nr), ni); }
      }
    }
    if (!found) return [];
    const cells = [];
    for (let i = goal; i !== -1; i = parent[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => this.center(i % cols, (i / cols) | 0));
    pts[0] = s; pts[pts.length - 1] = g;
    // vyhlazení cesty ("string pulling")
    const out = [];
    let anchor = { x: sx, y: sy }, i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !this.lineOfSight(anchor.x, anchor.y, pts[j].x, pts[j].y)) j--;
      out.push(pts[j]); anchor = pts[j]; i = j;
    }
    if (!out.length) out.push(g);
    return out;
  }
}
