// ===== 筆墨工具：線、染、樹、屋、人、畜、車、船 =====
const INK = '#2f261c';
const C = {
  silk: '#d3bc8d', silkL: '#e0cda3',
  tile: '#8b8673', tileD: '#6d6a5c', thatch: '#b8975c', wood: '#a27a4b', woodD: '#7a5733',
  red: '#a4452c', redD: '#7e3322', plaster: '#e2d3ac', green: '#7c8f63', teal: '#6b8a82',
  skin: '#e3bd90', white: '#ece1c4', dark: '#43372a',
};
function RNG(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// 平滑路徑（中點二次曲線）
function curve(c, p, close) {
  const n = p.length;
  if (close) {
    c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
    c.closePath(); return;
  }
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  c.lineTo(p[n - 1][0], p[n - 1][1]);
}
function poly(c, p, fill, stroke, w) {
  c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1.6; c.stroke(); }
}
function blob(c, p, fill, stroke, w) {
  c.beginPath(); curve(c, p, true);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1.6; c.stroke(); }
}
function line(c, p, w, col) { c.beginPath(); curve(c, p); c.strokeStyle = col || INK; c.lineWidth = w || 1.6; c.stroke(); }
function seg(c, x1, y1, x2, y2, w, col) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col || INK; c.lineWidth = w || 1.6; c.stroke(); }
function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col || INK; c.fill(); }
function oval(c, x, y, rx, ry, rot, fill, stroke, w) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1.5; c.stroke(); }
}
// 毛筆線：兩端收尖、粗細起伏
function brush(c, p, w, col, r, endW) {
  const n = p.length; if (n < 2) return;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const t = i / (n - 1);
    let k = endW == null ? Math.sin(Math.PI * clamp(t * .86 + .1, 0, 1)) : lerp(1, endW, t);
    k *= w / 2 * (r ? .75 + r() * .5 : 1);
    L.push([p[i][0] - dy * k, p[i][1] + dx * k]); R.push([p[i][0] + dy * k, p[i][1] - dx * k]);
  }
  c.beginPath(); curve(c, L); const q = R.reverse(); c.lineTo(q[0][0], q[0][1]);
  for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
  c.lineTo(q[n - 1][0], q[n - 1][1]); c.closePath(); c.fillStyle = col || INK; c.fill();
}
// 淡染
function wash(c, x, y, rx, ry, rgb, a, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.6, `rgba(${rgb},${a * .55})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
}

// ---------- 樹 ----------
function branch(c, r, x, y, ang, len, w, depth, tips, bend) {
  const pts = [[x, y]]; let a = ang; const n = 5;
  for (let i = 1; i <= n; i++) { a += (r() - .5) * .5 + (bend || 0) * .1; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; pts.push([x, y]); }
  brush(c, pts, w, '#46382a', r, .55);
  if (depth <= 0) { tips.push([x, y, a]); return; }
  const k = depth > 2 ? 3 : 2 + (r() < .5 ? 1 : 0);
  for (let i = 0; i < k; i++) {
    const sp = (i - (k - 1) / 2) * .62 + (r() - .5) * .35;
    let na = a + sp; na = lerp(na, -Math.PI / 2, .12);
    branch(c, r, x, y, na, len * (.66 + r() * .22), w * .56, depth - 1, tips, bend);
  }
  if (depth > 1) { const m = pts[3]; branch(c, r, m[0], m[1], ang + (r() < .5 ? -1 : 1) * (.7 + r() * .5), len * .55, w * .4, depth - 2, tips, bend); }
}
function trunk(c, r, h, w, lean) { // 老幹
  const L = [], R = [], n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = lean * t * t * h * .35 + Math.sin(t * 7 + lean * 3) * w * .16, y = -h * t;
    const k = w * (.5 + .55 * Math.pow(1 - t, 3) - .1 * t + (r() - .5) * .16);
    L.push([x - k, y]); R.push([x + k * .92, y]);
  }
  const shape = [...L, ...R.slice().reverse()];
  c.beginPath(); curve(c, shape, true); c.fillStyle = '#8d7450'; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(52,40,26,.38)'; c.beginPath(); c.moveTo(w * .1, 5); for (let i = 0; i <= n; i++) c.lineTo(lerp(L[i][0], R[i][0], .58), L[i][1]); c.lineTo(R[n][0] + 9, R[n][1]); for (let i = n; i >= 0; i--) c.lineTo(R[i][0] + 9, R[i][1]); c.fill();
  for (let i = 0; i < h / 3.2; i++) { const t = r(), j = Math.min(n - 1, Math.floor(t * n)), x = lerp(L[j][0], R[j][0], r()); const y = -h * t; line(c, [[x, y], [x + (r() - .5) * 7, y - 7], [x + (r() - .5) * 6, y - 12 - r() * 12]], .9 + r(), 'rgba(47,38,28,.65)'); }
  c.restore();
  brush(c, L, 3.2, INK, r, .8); brush(c, R, 4, INK, r, .8);
  for (let i = 0; i < 4; i++) line(c, [[-w * .5 + i * w * .3, 0], [-w * .8 + i * w * .5, 4], [-w * 1.1 + i * w * .75, 9]], 2);
  return [(L[n][0] + R[n][0]) / 2, -h];
}
// 柳：回傳樹冠另畫，讓它擺動
function willowTrunk(c, seed, h, w, lean) { const r = RNG(seed); const p = trunk(c, r, h, w, lean); for (let i = 0; i < 7; i++) oval(c, p[0] + (r() - .5) * w * 1.3, p[1] + (r() - .3) * w * .5, w * .34, w * .28, r(), '#7b6343', INK, 1.6); return p; }
function willowTop(c, seed, h, w, lean, size, tone) {
  const r = RNG(seed + 77), px = lean * h * .35, py = -h;
  const cols = tone === 1 ? ['122,140,84', '104,124,74'] : ['142,150,92', '118,130,80'];
  wash(c, px, py - size * .42, size * .95, size * .75, cols[0], .2);
  const n = Math.round(size * .3);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.5 + (r() - .5) * .2, up = size * (.35 + r() * .6), out = Math.cos(a);
    const x1 = px + (r() - .5) * w * .8, y1 = py + (r() - .5) * w * .3;
    const x2 = x1 + out * up * .8, y2 = y1 + Math.sin(a) * up * .95;
    const dr = size * (.35 + r() * .75) * (.4 + Math.abs(out));
    const x3 = x2 + out * size * .25 + (r() - .5) * 10, y3 = y2 + dr;
    const P = []; for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; const cx = x2 + out * size * .2, cy = y2 - size * .1; P.push([u * u * u * x1 + 3 * u * u * t * x2 + 3 * u * t * t * cx + t * t * t * x3, u * u * u * y1 + 3 * u * u * t * y2 + 3 * u * t * t * cy + t * t * t * y3]); }
    brush(c, P, 2.3, '#4b3c28', null, .25);
    c.strokeStyle = `rgba(${cols[i & 1]},.95)`; c.lineWidth = 1.7; c.beginPath();
    for (let k = 3; k <= 12; k++) for (let m = 0; m < 3; m++) { const q = P[k], s = m % 2 ? 1 : -1, lx = q[0] + (r() - .5) * 5, ly = q[1] + (r() - .5) * 12; c.moveTo(lx, ly); c.lineTo(lx + s * (2 + r() * 3), ly + 6 + r() * 6); }
    c.stroke();
  }
}
function bareTree(c, seed, h, w, lean) { const r = RNG(seed), tips = []; const p = trunk(c, r, h * .42, w, lean); for (let i = 0; i < 3; i++) branch(c, r, p[0] + (i - 1) * w * .4, p[1] + 3, -Math.PI / 2 + (i - 1) * .6 + lean * .2, h * .24, w * .62, 3, tips, 0); return tips; }
function leafTree(c, seed, h, w, lean, rgb) {
  const r = RNG(seed), tips = bareTree(c, seed, h, w, lean); rgb = rgb || '98,112,76';
  for (const t of tips) wash(c, t[0], t[1], h * .13, h * .1, rgb, .5);
  for (const t of tips) for (let i = 0; i < 9; i++) { const x = t[0] + (r() - .5) * h * .17, y = t[1] + (r() - .5) * h * .13; oval(c, x, y, 3.4 + r() * 2.2, 1.9, (r() - .5) * 1.2, `rgba(${r() < .4 ? '62,66,42' : rgb},.85)`); }
}
function farTree(c, seed, h, a) { const r = RNG(seed); c.save(); c.globalAlpha = a; const tips = []; branch(c, r, 0, 0, -Math.PI / 2 + (r() - .5) * .3, h * .4, h * .06, 3, tips, 0); for (const t of tips) wash(c, t[0], t[1], h * .17, h * .12, '92,92,68', .38); c.restore(); }

// ---------- 屋 ----------
// 平行斜投影：u 沿正面、v 往後、z 往上
function projector(x, y, kx, kz, ky) { return (u, v, z) => [x + u + v * kx, y + u * ky - v * kz - z]; }
function roofFace(c, P, top, eave, uA, uB, gap, col, clipPts, r) {
  c.save(); c.beginPath(); c.moveTo(clipPts[0][0], clipPts[0][1]); for (const q of clipPts) c.lineTo(q[0], q[1]); c.closePath();
  const ys = clipPts.map(q => q[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, col[1]); g.addColorStop(.55, col[0]); g.addColorStop(1, col[2] || col[0]); c.fillStyle = g; c.fill(); c.clip();
  return () => c.restore();
}
function house(c, o) {
  const r = RNG(o.seed || 5), w = o.w, d = o.d, h = o.h, rh = o.rh || d * .42, kx = o.kx == null ? .5 : o.kx, kz = o.kz || .4, ky = o.ky || 0;
  const P = projector(0, 0, kx, kz, ky), R = kx >= 0, us = R ? w : 0, sg = R ? 1 : -1, thatch = o.roof === 'thatch', hip = o.roof === 'hip';
  const oe = o.oe || 26, og = o.og || 16, wall = o.wall || C.plaster, z0 = o.z0 || 0;
  // 台基
  if (o.base) { const b = o.base, e = 10; poly(c, [P(-e, -e, -b), P(w + e, -e, -b), P(w + e, -e, 0), P(-e, -e, 0)], '#c3ab7e', INK, 1.5); const s = R ? w + e : -e; poly(c, [P(s, -e, -b), P(s, d, -b), P(s, d, 0), P(s, -e, 0)], '#a48c63', INK, 1.5); poly(c, [P(-e, -e, 0), P(w + e, -e, 0), P(w + e, d, 0), P(-e, d, 0)], '#cdb688', INK, 1.4); for (let u = 24; u < w; u += 38) seg(c, ...P(u, -e, 0), ...P(u, -e, -b), .8, 'rgba(47,38,28,.45)'); }
  // 側牆
  const peak = P(us, d / 2, hip ? h + 4 : h + rh * .9);
  poly(c, [P(us, 0, 0), P(us, d, 0), P(us, d, h), peak, P(us, 0, h)], o.side || '#cbb78b', INK, 1.7);
  c.save(); c.beginPath(); for (const q of [P(us, 0, 0), P(us, d, 0), P(us, d, h), peak, P(us, 0, h)]) c.lineTo(...q); c.clip();
  wash(c, ...P(us, d * .5, h), d * .7, h * .7, '70,54,34', .45); c.restore();
  if (o.sideWin !== false) for (const v of [.33, .66]) seg(c, ...P(us, d * v, 0), ...P(us, d * v, h + rh * .55), 2.6, C.woodD);
  seg(c, ...P(us, 0, h), ...P(us, d, h), 2.6, C.woodD); seg(c, ...P(us, 0, h * .5), ...P(us, d, h * .5), 1.8, C.woodD);
  // 正面
  poly(c, [P(0, 0, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h)], wall, INK, 1.6);
  if (o.front) o.front(c, P, w, h, r);
  c.save(); c.beginPath(); for (const q of [P(0, 0, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h)]) c.lineTo(...q); c.clip();
  { const a = P(0, 0, h), b = P(0, 0, h * .45), g = c.createLinearGradient(0, a[1] + Math.min(0, w * ky), 0, b[1]); g.addColorStop(0, 'rgba(45,33,20,.62)'); g.addColorStop(1, 'rgba(45,33,20,0)'); c.fillStyle = g; c.fillRect(-20, -h - rh - w, w + 60, h * 3 + rh + w * 2); } c.restore();
  // 柱與枋
  const nb = o.bays || Math.max(2, Math.round(w / 66)), pc = o.post || C.woodD;
  for (let i = 0; i <= nb; i++) { const a = P(w * i / nb, 0, 0), b = P(w * i / nb, 0, h); seg(c, a[0], a[1], b[0], b[1], 5.6, INK); seg(c, a[0], a[1], b[0], b[1], 3.2, pc); }
  { const a = P(0, 0, h - 5), b = P(w, 0, h - 5); seg(c, ...a, ...b, 8, INK); seg(c, ...a, ...b, 5, pc); }
  if (o.dougong) for (let i = 0; i <= nb * 2; i++) { const q = P(w * i / nb / 2, 0, h + 2); for (let k = 0; k < 2; k++) { const s = 7 + k * 5, y = q[1] - 4 - k * 7; seg(c, q[0] - s, y, q[0] + s, y, 3.6, INK); seg(c, q[0] - s, y, q[0] + s, y, 1.8, C.red); seg(c, q[0] - s, y, q[0] - s, y - 5, 2.4, INK); seg(c, q[0] + s, y, q[0] + s, y - 5, 2.4, INK); } }
  // 屋頂
  const lift = o.dougong ? 16 : 0, H = h + lift, prof = s => 1 - Math.pow(1 - s, 1.45), up = o.up || (hip ? 20 : 5);
  const zT = H + rh, drop = oe * .34, fr = (u, s) => P(u, d / 2 - s * (d / 2 + oe), zT - (rh + drop) * prof(s));
  const cols = thatch ? ['#b99a62', '#a08250', '#9b7c49'] : (o.roofCol || ['#938d78', '#7a7565', '#6f6a5a']);
  const tl = thatch ? 'rgba(84,62,34,.55)' : 'rgba(43,38,30,.62)', gap = o.gap || (thatch ? 5 : 9.5);
  if (!hip) {
    const A = -og, B = w + og, pts = [], ev = [];
    for (let i = 0; i <= 8; i++) pts.push(fr(A, i / 8));
    for (let i = 0; i <= 16; i++) { const t = i / 16, u = lerp(A, B, t), q = fr(u, 1); q[1] -= up * Math.pow(Math.abs(t * 2 - 1), 3); if (thatch) q[1] += (r() - .5) * 5; ev.push(q); pts.push(q); }
    for (let i = 8; i >= 0; i--) pts.push(fr(B, i / 8));
    // 後坡側緣
    const se = R ? B : A, bk = s => P(se, d / 2 + s * (d / 2 + oe * .6), zT - (rh + drop * .6) * prof(s)), E = [], E2 = [];
    for (let i = 0; i <= 8; i++) { const q = bk(i / 8); E.push(q); E2.push([q[0] - sg * 3, q[1] + (thatch ? 13 : 9)]); }
    poly(c, [...E, ...E2.reverse()], thatch ? '#8d6f41' : C.wood, INK, 1.4);
    const done = roofFace(c, P, 0, 0, A, B, gap, cols, pts, r);
    if (thatch) { for (let i = 0; i < w * d / 55; i++) { const u = lerp(A, B, r()), s = r(); const a = fr(u, s), b = fr(u + (r() - .5) * 4, Math.min(1.05, s + .16)); seg(c, ...a, ...b, .9, r() < .3 ? 'rgba(235,215,165,.4)' : tl); } for (const s of [.36, .7]) { const q = []; for (let i = 0; i <= 14; i++) { const p = fr(lerp(A, B, i / 14), s); q.push([p[0], p[1] + (r() - .5) * 4]); } line(c, q, 1.3, 'rgba(70,50,26,.55)'); } }
    else for (let u = A; u <= B; u += gap) { const q = []; for (let i = 0; i <= 6; i++) { const p = fr(u, i / 6); q.push(p); } q[6][1] -= up * Math.pow(Math.abs((u - A) / (B - A) * 2 - 1), 3); line(c, q, 1.5, tl); line(c, q.map(p => [p[0] + gap * .42, p[1]]), 1.6, 'rgba(230,220,190,.16)'); }
    done(); c.beginPath(); c.moveTo(...pts[0]); for (const q of pts) c.lineTo(...q); c.closePath(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
    if (thatch) line(c, ev.map(q => [q[0], q[1] + 5]), 2.2, 'rgba(70,50,28,.75)'); else for (let i = 0, n = Math.round((B - A) / gap); i <= n; i++) { const t = i / n, j = t * 16, k = Math.min(15, Math.floor(j)), f = j - k; dot(c, lerp(ev[k][0], ev[k + 1][0], f), lerp(ev[k][1], ev[k + 1][1], f) + 2, 2.6, '#4c463a'); }
    // 側緣與脊
    const F = []; for (let i = 0; i <= 8; i++) { const q = fr(se, i / 8); if (i === 8) q[1] -= up; F.push(q); } line(c, F, thatch ? 4 : 5.5, thatch ? '#80643a' : '#57503f'); 
    const a = fr(A, 0), b = fr(B, 0); if (thatch) { seg(c, a[0], a[1], b[0], b[1], 9, '#8a6c3f'); for (let u = 10; u < w; u += 22) { const q = fr(u, 0); seg(c, q[0] - 5, q[1] - 6, q[0] + 5, q[1] + 6, 1.6); seg(c, q[0] + 5, q[1] - 6, q[0] - 5, q[1] + 6, 1.6); } } else { seg(c, a[0], a[1] - 3, b[0], b[1] - 3, 10, INK); seg(c, a[0], a[1] - 3, b[0], b[1] - 3, 7, '#676152'); for (const q of [a, b]) poly(c, [[q[0] - 5, q[1] + 2], [q[0] - 6, q[1] - 13], [q[0], q[1] - 17], [q[0] + 6, q[1] - 12], [q[0] + 5, q[1] + 2]], '#5a5445', INK, 1.3); }
  } else {
    const a = Math.min(w * .2, d * .42), v1 = d * .24, s1 = (d / 2 - v1) / (d / 2 + oe), z1 = zT - (rh + drop) * prof(s1), zE = zT - rh - drop, ov = oe;
    const corner = (u, v) => { const q = P(u, v, zE); q[1] -= up; return q; };
    const FL = corner(-ov, -ov), FR = corner(w + ov, -ov), BK = corner(R ? w + ov : -ov, d + ov); BK[1] += up * .6;
    const gu = R ? w - a : a, gT = P(gu, d / 2, zT), gF = P(gu, v1, z1), gB = P(gu, d - v1, z1), ou = R ? a : w - a;
    const hipc = (p, q) => { const o2 = []; for (let i = 0; i <= 6; i++) { const t = i / 6; o2.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t) + Math.sin(Math.PI * t) * rh * .09]); } return o2; };
    const ev = []; for (let i = 0; i <= 18; i++) { const t = i / 18, q = P(lerp(-ov, w + ov, t), -ov, zE); q[1] -= up * Math.pow(Math.abs(t * 2 - 1), 3.2); ev.push(q); }
    const vis = R ? FR : FL;
    const sh = hipc(gF, vis), bh = hipc(gB, BK), se = []; for (let i = 0; i <= 10; i++) { const t = i / 10, q = P(R ? w + ov : -ov, lerp(-ov, d + ov, t), zE); q[1] -= up * Math.pow(Math.abs(t * 2 - 1), 3.2) * (t > .5 ? .4 : 1); se.push(q); }
    const sp = [...sh, ...se, ...bh.slice().reverse()];
    let done = roofFace(c, P, 0, 0, 0, 0, gap, [cols[2], cols[1], '#615c4d'], sp, r); for (let v = -ov; v < d + ov; v += gap) { const t = clamp((v - v1) / (d - 2 * v1), 0, 1); const p = P(gu, clamp(v, v1, d - v1), z1), q = P(R ? w + ov : -ov, v, zE); if (v < v1 || v > d - v1) { const tt = v < v1 ? (v + ov) / (v1 + ov) : (d + ov - v) / (v1 + ov); const h0 = v < v1 ? vis : BK, h1 = v < v1 ? gF : gB; p[0] = lerp(h0[0], h1[0], tt); p[1] = lerp(h0[1], h1[1], tt); } line(c, [p, [lerp(p[0], q[0], .5), lerp(p[1], q[1], .5) + 4], q], 1.4, tl); } done();
    poly(c, sp, null, INK, 1.6);
    poly(c, [gT, gF, gB], C.wood, INK, 1.5); { const m = [(gT[0] + gF[0] + gB[0]) / 3, (gT[1] + gF[1] + gB[1]) / 3]; seg(c, gT[0], gT[1], m[0], m[1] + 6, 3, C.redD); dot(c, m[0], m[1] + 6, 4, C.redD); } seg(c, ...gT, ...gB, 5, '#57503f');
    const oF = P(ou, v1, z1), oT = P(ou, d / 2, zT), oh = hipc(oF, R ? FL : FR);
    const fp = [oT, gT, gF, ...sh, ...(R ? ev.slice().reverse() : ev), ...oh.slice().reverse()];
    done = roofFace(c, P, 0, 0, 0, 0, gap, cols, fp, r);
    for (let u = -ov; u <= w + ov; u += gap) { const q = []; for (let i = 0; i <= 7; i++) q.push(fr(u, i / 7)); q[7][1] -= up * Math.pow(Math.abs((u + ov) / (w + 2 * ov) * 2 - 1), 3.2); line(c, q, 1.5, tl); line(c, q.map(p => [p[0] + gap * .42, p[1]]), 1.6, 'rgba(230,220,190,.16)'); }
    done(); poly(c, fp, null, INK, 1.6);
    for (let i = 0, n = Math.round((w + 2 * ov) / gap); i <= n; i++) { const j = i / n * 18, k = Math.min(17, Math.floor(j)), f = j - k; dot(c, lerp(ev[k][0], ev[k + 1][0], f), lerp(ev[k][1], ev[k + 1][1], f) + 2, 2.6, '#4c463a'); }
    line(c, [gT, gF, ...sh.slice(1)], 6.5, '#57503f'); line(c, [oT, oF, ...oh.slice(1)], 5, '#57503f');
    seg(c, oT[0], oT[1] - 4, gT[0], gT[1] - 4, 12, INK); seg(c, oT[0], oT[1] - 4, gT[0], gT[1] - 4, 8.5, '#676152');
    for (const [q, s] of [[oT, R ? 1 : -1], [gT, R ? -1 : 1]]) blob(c, [[q[0] - 8, q[1] + 2], [q[0] - 9 * s - 1, q[1] - 14], [q[0] - 3 * s, q[1] - 27], [q[0] + 8 * s, q[1] - 24], [q[0] + 3 * s, q[1] - 13], [q[0] + 8, q[1] + 2]], '#5a5445', INK, 1.4);
  }
  return P;
}
// 正面樣式
const front = {
  plain: (c, P, w, h) => { const m = w * .5; poly(c, [P(m - 18, 0, 0), P(m + 18, 0, 0), P(m + 18, 0, h * .78), P(m - 18, 0, h * .78)], '#5a4530', INK, 1.5); seg(c, ...P(m, 0, 0), ...P(m, 0, h * .78), 1.2); },
  shop: (c, P, w, h, r) => { // 敞開的鋪面
    poly(c, [P(0, 0, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h)], '#8c7049');
    poly(c, [P(w * .06, 0, h * .1), P(w * .94, 0, h * .1), P(w * .94, 0, h), P(w * .06, 0, h)], '#6a5236');
    for (let i = 0; i < 5; i++) { const u = w * (.12 + i * .17); poly(c, [P(u, 0, h * .55), P(u + w * .12, 0, h * .55), P(u + w * .12, 0, h * .6), P(u, 0, h * .6)], '#a98a57', INK, 1); for (let k = 0; k < 3; k++) { const q = P(u + 6 + k * w * .035, 0, h * .6); oval(c, q[0], q[1] - 5, 4, 5, 0, ['#b8a274', '#8b5a3a', '#7d8a70'][(i + k) % 3], INK, .9); } }
    poly(c, [P(w * .1, 0, 0), P(w * .62, 0, 0), P(w * .62, 0, h * .32), P(w * .1, 0, h * .32)], '#a47d4c', INK, 1.5); poly(c, [P(w * .08, 0, h * .32), P(w * .64, 0, h * .32), P(w * .64, 0, h * .37), P(w * .08, 0, h * .37)], '#c09a63', INK, 1.4);
    for (let i = 1; i < 6; i++) seg(c, ...P(w * (.1 + .52 * i / 6), 0, 0), ...P(w * (.1 + .52 * i / 6), 0, h * .32), .9, 'rgba(47,38,28,.5)');
  },
  lattice: (c, P, w, h) => {
    const n = Math.max(2, Math.round(w / 40)); for (let i = 0; i < n; i++) { const a = w * i / n + 5, b = w * (i + 1) / n - 5; poly(c, [P(a, 0, h * .38), P(b, 0, h * .38), P(b, 0, h * .86), P(a, 0, h * .86)], '#d9c698', INK, 1.4); for (let k = 1; k < 6; k++) { seg(c, ...P(lerp(a, b, k / 6), 0, h * .38), ...P(lerp(a, b, k / 6), 0, h * .86), 1, 'rgba(70,48,28,.75)'); seg(c, ...P(a, 0, h * (.38 + .08 * k)), ...P(b, 0, h * (.38 + .08 * k)), 1, 'rgba(70,48,28,.6)'); } poly(c, [P(a, 0, h * .05), P(b, 0, h * .05), P(b, 0, h * .33), P(a, 0, h * .33)], '#a67f50', INK, 1.2); }
  },
  open: (c, P, w, h) => { poly(c, [P(0, 0, 0), P(w, 0, 0), P(w, 0, h), P(0, 0, h)], '#9d8058'); poly(c, [P(0, 0, h * .22), P(w, 0, h * .22), P(w, 0, h), P(0, 0, h)], '#76603f'); poly(c, [P(w * .1, 0, h * .3), P(w * .9, 0, h * .3), P(w * .9, 0, h * .95), P(w * .1, 0, h * .95)], '#624c32'); },
};
function table(c, x, y, w, dish) { poly(c, [[x - w / 2, y - 26], [x + w / 2, y - 26], [x + w / 2 + 9, y - 36], [x - w / 2 + 9, y - 36]], '#b98f59', INK, 1.4); poly(c, [[x - w / 2, y - 26], [x + w / 2, y - 26], [x + w / 2, y - 21], [x - w / 2, y - 21]], '#8d6638', INK, 1.2); for (const q of [-w / 2 + 3, w / 2 - 3]) seg(c, x + q, y - 21, x + q, y, 2.6); seg(c, x + w / 2 + 6, y - 28, x + w / 2 + 6, y - 9, 1.8); if (dish !== 0) for (let i = 0; i < 3; i++) oval(c, x - w * .28 + i * w * .3 + 4, y - 32 - (i & 1), 5.5, 2.6, 0, C.white, INK, 1); }
function bench(c, x, y, w) { seg(c, x - w / 2, y - 15, x + w / 2, y - 15, 5.5, INK); seg(c, x - w / 2 + 1, y - 15, x + w / 2 - 1, y - 15, 3, C.wood); seg(c, x - w / 2 + 5, y - 13, x - w / 2 + 3, y, 2.4); seg(c, x + w / 2 - 5, y - 13, x + w / 2 - 3, y, 2.4); }
function board(c, x, y, w, h, txt, o) { // 直式招牌
  o = o || {}; poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], o.bg || '#e6d6ad', INK, 1.8); poly(c, [[x - w / 2 + 3, y + 3], [x + w / 2 - 3, y + 3], [x + w / 2 - 3, y + h - 3], [x - w / 2 + 3, y + h - 3]], null, 'rgba(47,38,28,.5)', .9);
  if (txt) vtext(c, txt, x, y + 6, Math.min(w * .74, (h - 10) / txt.length), o.fg || INK);
}
let TEXTED = false; let FONT = '"QM Kai","LXGW WenKai TC","Kaiti TC","BiauKai","DFKai-SB","KaiTi",serif';
function vtext(c, s, x, y, size, col) { TEXTED = true; c.fillStyle = col; c.font = `700 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < s.length; i++) c.fillText(s[i], x, y + size * (i + .5)); }

// ---------- 人 ----------
// 原點在腳底，身高約 92。dir = 1 朝右、-1 朝左
const CLOTH = ['#d9c9a0', '#8f9a86', '#b59a6d', '#a98663', '#7f8f94', '#c7b48b', '#9a7a5a', '#b7a98a', '#8a8468', '#c2a27a'];
function limb(c, x1, y1, x2, y2, x3, y3, w, col) { c.lineJoin = 'round'; for (const [ww, cc] of [[w + 2.6, INK], [w, col]]) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineWidth = ww; c.strokeStyle = cc; c.stroke(); } }
function head(c, x, y, o) {
  const hat = o.hat || 'futou';
  oval(c, x, y, 6.2, 7.4, 0, C.skin, INK, 1.3);
  dot(c, x + 3.1, y - .6, .85); seg(c, x + 1.6, y - 3, x + 4.6, y - 2.9, .9); seg(c, x + 3, y + 3.4, x + 5, y + 3.2, .9, '#8a4a34');
  if (o.beard) { c.beginPath(); c.moveTo(x + 1, y + 4.5); c.lineTo(x + 5.5, y + 4); c.lineTo(x + 4.5, y + 12); c.closePath(); c.fillStyle = 'rgba(47,38,28,.85)'; c.fill(); }
  if (hat === 'futou') { blob(c, [[x - 7.5, y - 1], [x - 7.5, y - 8], [x - 5.5, y - 13.5], [x + .5, y - 13], [x + 2, y - 9.5], [x + 7, y - 8], [x + 7, y - 3.6], [x, y - 4.2], [x - 5, y]], '#2b241c'); line(c, [[x - 6.5, y - 3], [x - 11, y], [x - 12.5, y + 5]], 1.8); }
  else if (hat === 'wrap') { blob(c, [[x - 7.5, y], [x - 7, y - 7], [x - 1, y - 10.5], [x + 6, y - 8], [x + 7, y - 3], [x, y - 4]], o.hatCol || '#5b4a36', INK, 1); dot(c, x - 5, y - 9, 2.8, o.hatCol || '#5b4a36'); }
  else if (hat === 'straw') { blob(c, [[x - 17, y - 3], [x - 7, y - 8], [x, y - 17], [x + 7, y - 8], [x + 17, y - 3], [x, y - 1.5]], '#c9a864', INK, 1.4); seg(c, x, y - 14, x - 8, y - 4, .8, 'rgba(70,50,25,.6)'); seg(c, x, y - 14, x + 8, y - 4, .8, 'rgba(70,50,25,.6)'); }
  else if (hat === 'bun') { blob(c, [[x - 8, y + 2], [x - 8, y - 6], [x - 2, y - 10], [x + 5, y - 8], [x + 6, y - 4.5], [x - 1, y - 4], [x - 4, y + 2]], '#2b241c'); oval(c, x - 3, y - 12.5, 5, 4.6, 0, '#2b241c'); seg(c, x - 9, y - 12, x + 3, y - 13, 1.4, '#c9a24a'); }
  else if (hat === 'fan') { poly(c, [[x - 7.5, y - 3], [x - 8.5, y - 19], [x + 6, y - 20], [x + 7, y - 5]], '#4b4138', INK, 1.3); poly(c, [[x - 9, y - 2.5], [x - 9.5, y - 11], [x + 7.5, y - 12.5], [x + 8, y - 4.5]], '#5d5145', INK, 1.1); line(c, [[x - 7, y], [x - 9, y + 7], [x - 8, y + 13]], 1.8, '#4b4138'); }
  else if (hat === 'kid') { oval(c, x - 5, y - 8, 3, 3, 0, '#2b241c'); oval(c, x + 4, y - 8.5, 3, 3, 0, '#2b241c'); }
  else if (hat === 'foreign') { blob(c, [[x - 8, y - 2], [x - 6, y - 12], [x + 1, y - 21], [x + 6, y - 11], [x + 8, y - 3], [x, y - 5]], '#8c4a34', INK, 1.3); }
}
// 有 FIG（頁面提供的快取）時，走路的人改用預先畫好的分格，手機才跑得動
let FIG = null;
function person(c, o) { if (FIG) FIG(c, o); else figure(c, o); }
function figBox(o) { const up = o.pose === 'wave' ? -118 : -112; if (o.pose === 'pole') return [-64, up, 64, 10]; if (o.umb) return [-32, -128, 52, 6]; if (o.pose === 'pull' || o.pose === 'push' || o.pose === 'row' || o.lean) return [-36, up, 48, 6]; return o.pack || o.stick || o.hat === 'straw' ? [-32, up, 32, 6] : [-24, up, 28, 6]; }
const figKey = o => (o.pose || '') + '|' + (o.col || '') + '|' + (o.hat || '') + '|' + (o.long ? 1 : 0) + (o.beard ? 1 : 0) + (o.stick ? 1 : 0) + '|' + (o.skirt || '') + '|' + (o.umb || '') + '|' + (o.pack || '') + '|' + (o.load || '') + '|' + (o.hatCol || '') + '|' + (o.lean || '');
function figure(c, o) {
  const p = o.phase || 0, col = o.col || CLOTH[0], long = o.long, pose = o.pose || 'walk', s = o.s || 1, dir = o.dir || 1;
  c.save(); c.translate(o.x, o.y); c.scale(s * dir, s); c.lineCap = 'round';
  const walking = pose === 'walk' || pose === 'pole' || pose === 'push' || pose === 'pull' || pose === 'bear';
  const sw = walking ? Math.sin(p) : 0, bob = walking ? -Math.abs(Math.cos(p)) * 1.6 : 0;
  const lean = o.lean != null ? o.lean : pose === 'push' ? .22 : pose === 'pull' ? .5 : pose === 'row' ? .12 + Math.sin(p) * .14 : .04;
  const sit = pose === 'sit', hipY = sit ? -30 : -40 + bob, T = 33;
  const pants = o.pants || '#cdbb90', sk = C.skin;
  const hx = 0, sx = hx + Math.sin(lean) * T, sy = hipY - Math.cos(lean) * T; // 肩
  // 後手
  const arm = (ax, ay, bx, by, w) => { limb(c, sx, sy + 5, ax, ay, bx, by, w || 7, col); dot(c, bx, by, 2.6, INK); dot(c, bx, by, 1.7, sk); };
  const back = (dx, dy) => arm(sx - 4 + dx * .5, sy + 16 + dy * .4, sx + dx, sy + 22 + dy);
  // 腿
  if (sit) { if (!long) { limb(c, 0, hipY, 14, hipY + 3, 15, -4, 7, pants); seg(c, 14, -2, 20, -2, 4); } }
  else if (long) { const f = sw * 7; seg(c, -3 - f, -1.5, 3 - f, -1.5, 4.5); seg(c, 1 + f, -1.5, 7 + f, -1.5, 4.5); }
  else {
    const wide = pose === 'pull' ? 1.5 : pose === 'row' || pose === 'brace' ? 0 : 1;
    if (!walking) { limb(c, -3, hipY, -6, -20, -7, -3, 6, pants); limb(c, 3, hipY, 6, -20, 6, -3, 6, pants); seg(c, -8, -1.5, -2, -1.5, 3.8); seg(c, 5, -1.5, 11, -1.5, 3.8); }
    else for (const k of [-1, 1]) { const a = sw * k * wide, lift = Math.max(0, Math.cos(p) * k) * 5; const fx = a * 14 - (pose === 'pull' ? 8 : 0), kx = a * 7 + 3 + lift * .6; limb(c, 0, hipY, kx, -20 - lift * .3, fx, -3 - lift, 6, pants); seg(c, fx - 1, -1.5 - lift, fx + 6, -1.5 - lift, 3.8); }
  }
  if (pose === 'walk' && !long) back(-sw * 11, 0);
  if (pose === 'wave') { const a = Math.sin(p * 2); arm(sx - 12, sy - 6, sx - 13 + a * 5, sy - 22); }
  if (pose === 'pray') { }
  if (pose === 'push') arm(sx + 9, sy + 16, sx + 23, sy + 21);
  // 袍
  const hem = long ? -4 : -21 + bob, hw = long ? 11 : 10, fl = sw * 2.5;
  if (sit) blob(c, [[sx - 7, sy], [sx + 5, sy], [sx + 9, sy + 14], [10, hipY - 4], [19, hipY + 2], [18, long ? -4 : hipY + 12], [8, long ? -3 : hipY + 11], [-8, hipY + 9], [-9, hipY - 8]], col, INK, 1.5);
  else blob(c, [[sx - 6, sy - 1], [sx + 5, sy - 1], [sx + 9, sy + 8], [lerp(hx, sx, .45) + 8, hipY - 8], [hx + hw + fl, hem - 4], [hx + hw * .6 + fl, hem + 1], [hx - hw * .7 + fl, hem + 1], [hx - hw + fl, hem - 5], [lerp(hx, sx, .45) - 8, hipY - 8], [sx - 9.5, sy + 9]], col, INK, 1.5);
  if (o.skirt && !sit) blob(c, [[-6, hipY - 7], [7, hipY - 7], [11 + fl, -6], [6 + fl, -2], [-8 + fl, -2], [-11 + fl, -7]], o.skirt, INK, 1.4);
  if (!o.skirt) { seg(c, lerp(hx, sx, .3) - 8, hipY - 6, lerp(hx, sx, .3) + 8, hipY - 5, 2.2, o.belt || '#5a4430'); line(c, [[2 + fl * .5, hipY], [3 + fl, hipY + 8], [2 + fl, hem - 1]], .9, 'rgba(47,38,28,.55)'); }
  line(c, [[sx - 1, sy + 1], [sx + 4, sy + 9], [sx + 1, sy + 18]], .9, 'rgba(47,38,28,.6)');
  // 頭
  head(c, sx + Math.sin(lean) * 9 + 1, sy - 9.5, o);
  // 前手與道具
  const wv = Math.sin(p * 2);
  if (pose === 'walk') { if (o.umb) { arm(sx + 6, sy + 13, sx + 9, sy + 4); } else if (long) arm(sx + 4, sy + 15, sx + 13, sy + 18 + sw, 8.5); else arm(sx + 2 + sw * 4, sy + 15, sx + sw * 12 + 4, sy + 24 - Math.abs(sw) * 3); }
  else if (pose === 'stand') { if (long) arm(sx + 4, sy + 15, sx + 13, sy + 17 + Math.sin(p) * 1.5, 8.5); else arm(sx + 5, sy + 14, sx + 13 + Math.sin(p) * 2, sy + 14 + Math.cos(p) * 2); }
  else if (pose === 'talk') { arm(sx + 7, sy + 11, sx + 17, sy + 4 + wv * 4); }
  else if (pose === 'wave') { arm(sx + 11, sy - 4, sx + 15 + wv * 6, sy - 20); }
  else if (pose === 'sit') arm(sx + 6, sy + 13, sx + 16, sy + 13 + Math.sin(p) * 3);
  else if (pose === 'push') arm(sx + 8, sy + 17, sx + 24, sy + 23);
  else if (pose === 'pull') { arm(sx + 4, sy + 13, sx - 3, sy + 9); }
  else if (pose === 'bear') { arm(sx + 5, sy + 15, sx + 5, sy + 27); }
  else if (pose === 'row') { arm(sx + 11, sy + 9, sx + 21, sy + 8); arm(sx + 9, sy + 13, sx + 18, sy + 15); }
  else if (pose === 'brace') { arm(sx + 8, sy + 3, sx + 14, sy - 7); arm(sx + 5, sy + 12, sx + 11, sy + 5); }
  else if (pose === 'pole') {
    const by = sy - 1, d = Math.sin(p * 2) * 2.4; c.beginPath(); c.moveTo(sx - 46, by + 5 + d); c.quadraticCurveTo(sx, by - 7, sx + 46, by + 5 + d); c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#b48c50'; c.lineWidth = 2.2; c.stroke();
    for (const k of [-1, 1]) { const X = sx + k * 44, Y = by + 6 + d * 1.6; seg(c, X, Y, X - 9, Y + 24, 1); seg(c, X, Y, X + 9, Y + 24, 1);
      if (o.load === 'box') { poly(c, [[X - 11, Y + 14], [X + 11, Y + 14], [X + 11, Y + 45], [X - 11, Y + 45]], '#a4703f', INK, 1.5); seg(c, X - 11, Y + 24, X + 11, Y + 24, 1); seg(c, X - 11, Y + 34, X + 11, Y + 34, 1); }
      else { if (o.load === 'green') for (let i = 0; i < 5; i++) oval(c, X - 8 + i * 4, Y + 23 - (i % 2) * 3, 4, 5, 0, '#7f9160', INK, .8); blob(c, [[X - 13, Y + 25], [X + 13, Y + 25], [X + 10, Y + 42], [X - 10, Y + 42]], '#bd975a', INK, 1.5); seg(c, X - 11, Y + 31, X + 11, Y + 31, .9); seg(c, X - 10, Y + 36, X + 10, Y + 36, .9); } }
    arm(sx + 9, sy + 11, sx + 14, sy);
  }
  if (o.umb) { const ux = sx + 9, uy = sy - 32; seg(c, ux, sy + 6, ux, uy, 2.2); blob(c, [[ux - 34, uy + 7], [ux - 18, uy - 8], [ux, uy - 14], [ux + 18, uy - 8], [ux + 34, uy + 7], [ux + 12, uy + 3], [ux - 12, uy + 3]], o.umb, INK, 1.5); for (const k of [-16, 0, 16]) seg(c, ux, uy - 12, ux + k, uy + 4, .8, 'rgba(47,38,28,.5)'); }
  if (o.stick) seg(c, sx + 14, sy + 6, sx + 16, 0, 2.6, C.woodD);
  if (o.pack) blob(c, [[sx - 10, sy + 3], [sx - 22, sy + 5], [sx - 23, sy + 24], [sx - 9, sy + 24]], o.pack, INK, 1.4);
  c.restore();
}

// ---------- 牲口 ----------
const BEAST = {
  donkey: { h: 44, len: 40, col: '#8d7c66', belly: '#b7a78a', leg: 5, neck: [22, -20], hd: 17, ear: 13, mane: 1, tail: 20 },
  horse: { h: 52, len: 48, col: '#a5764a', belly: '#b98b5d', leg: 5.5, neck: [25, -30], hd: 21, ear: 6, mane: 2, tail: 30 },
  ox: { h: 48, len: 54, col: '#7a5b40', belly: '#94755a', leg: 7, neck: [24, -3], hd: 19, ear: 5, horn: 1, tail: 28 },
};
function beastLegs(c, B, p, far, moving) {
  const L = B.len, col = far ? '#6b5a45' : B.col;
  for (const [hx, o] of far ? [[-L * .42, 1.2], [L * .4, 4.4]] : [[-L * .48, 4.1], [L * .46, 1.3]]) {
    const a = moving ? Math.sin(p + o) : 0, up = moving ? Math.max(0, Math.cos(p + o)) * 6 : 0, y = -B.h * .82;
    limb(c, hx, y, hx + a * 6 + (hx < 0 ? -3 : 2), -B.h * .28 - up * .4, hx + a * 12, -3 - up, B.leg, col); seg(c, hx + a * 12, -2.5 - up, hx + a * 12 + 2, -1 - up, B.leg + 1.2, '#3a2e22');
  }
}
function beast(c, kind, o) {
  const B = BEAST[kind], p = o.phase || 0, mv = o.moving !== false, L = B.len, top = -B.h - (kind === 'donkey' ? 14 : 18), bob = mv ? Math.sin(p * 2) * 1 : 0;
  c.save(); c.translate(o.x, o.y); c.scale((o.s || 1) * (o.dir || 1), o.s || 1); c.lineCap = 'round';
  beastLegs(c, B, p, true, mv); beastLegs(c, B, p, false, mv); c.translate(0, bob);
  line(c, [[-L * .6, top + 8], [-L * .74, top + 18], [-L * .7 + Math.sin(p) * 3, top + 10 + B.tail]], kind === 'horse' ? 5 : 2.8, '#3f3326');
  const nx = L * .5 + B.neck[0], ny = top + 8 + B.neck[1] + (mv ? Math.sin(p) * 1.5 : Math.sin(p * .5) * 2);
  // 頸
  blob(c, [[L * .3, top + 3], [nx - 9, ny - 6], [nx + 2, ny - 5], [nx + 4, ny + 7], [L * .58, top + 26], [L * .4, top + 24]], B.col, INK, 1.7);
  // 身
  blob(c, [[-L * .62, top + 9], [-L * .4, top - 1], [0, top + 3], [L * .36, top - (kind === 'ox' ? 6 : 0)], [L * .62, top + 12], [L * .58, top + 27], [L * .2, top + 33], [-L * .3, top + 32], [-L * .62, top + 26]], B.col, INK, 1.8);
  oval(c, 0, top + 27, L * .42, 5, 0, B.belly);
  // 頭
  c.save(); c.translate(nx, ny); c.rotate(kind === 'ox' ? .55 : .75);
  if (B.horn) { line(c, [[-2, -5], [0, -17], [9, -21]], 3.4, '#d8c79c'); line(c, [[-2, -5], [0, -17], [9, -21]], 1, INK); }
  blob(c, [[-6, -6], [4, -7], [B.hd, -4], [B.hd + 3, 1], [B.hd, 5], [4, 7], [-6, 6]], B.col, INK, 1.6); oval(c, B.hd - 1, .5, 4, 4.4, 0, B.belly); dot(c, 4, -2.5, 1.3); dot(c, B.hd + .6, -1, .9);
  c.restore();
  if (B.ear) for (const k of [0, 5]) blob(c, [[nx - 6 + k, ny - 4], [nx - 8 + k, ny - 4 - B.ear], [nx - 4 + k, ny - 5 - B.ear * 1.1], [nx - 1 + k, ny - 5]], B.col, INK, 1.2);
  if (B.mane) { for (let i = 0; i < 7; i++) { const t = i / 6; seg(c, lerp(L * .3, nx - 8, t), lerp(top + 3, ny - 5, t), lerp(L * .3, nx - 8, t) - 5, lerp(top + 3, ny - 5, t) - 1 + B.mane * 2, 2, '#3f3326'); } }
  if (kind !== 'ox') { line(c, [[nx + 7, ny + 9], [nx + 2, ny + 6], [L * .3, top + 10]], 1.1, '#6a3b28'); }
  // 馱負
  if (o.load === 'charcoal') { for (const k of [-1, 1]) blob(c, [[k * 11 - 13, top - 3], [k * 11 + 11, top - 5], [k * 11 + 13, top + 22], [k * 11 - 12, top + 24]], '#5b4c3b', INK, 1.5); blob(c, [[-20, top - 2], [-14, top - 16], [14, top - 17], [20, top - 3]], '#4a3e31', INK, 1.5); for (let i = -3; i < 4; i++) seg(c, i * 6, top - 14, i * 6 + 2, top + 20, .9, 'rgba(225,205,160,.35)'); line(c, [[-20, top + 4], [0, top + 7], [22, top + 3]], 1.6, '#c0a36a'); }
  if (o.load === 'sack') { blob(c, [[-22, top + 2], [-17, top - 14], [15, top - 15], [22, top + 1], [16, top + 20], [-16, top + 20]], '#cbb487', INK, 1.5); line(c, [[0, top - 14], [2, top + 3], [0, top + 20]], 1.6, '#8d6b3f'); }
  c.restore();
  if (o.rider) person(c, Object.assign({ pose: 'sit', long: 1 }, o.rider, { x: o.x - (o.dir || 1) * 2, y: o.y + (top + 34 + bob) * (o.s || 1), dir: o.dir || 1, s: (o.s || 1) * .95, phase: p * .3 }));
}
function camel(c, o) {
  const p = o.phase || 0, col = o.col || '#b98f58', mv = o.moving !== false; c.save(); c.translate(o.x, o.y); c.scale((o.s || 1) * (o.dir || 1), o.s || 1); c.lineCap = 'round';
  const leg = (hx, of, cc) => { const a = mv ? Math.sin(p + of) : 0, up = mv ? Math.max(0, Math.cos(p + of)) * 8 : 0; limb(c, hx, -62, hx + a * 9 + (hx < 0 ? -3 : 3), -34 - up * .4, hx + a * 17, -4 - up, 6.5, cc); oval(c, hx + a * 17 + 3, -3 - up, 7, 3.6, 0, cc, INK, 1.2); };
  leg(-24, .4, '#93703f'); leg(26, .4 + Math.PI, '#93703f'); leg(-30, .4 + Math.PI * .5, col); leg(32, .4 + Math.PI * 1.5, col);
  c.translate(0, Math.sin(p * 2) * 1.3); const n = Math.sin(p) * 2;
  line(c, [[-40, -88], [-48, -78], [-46, -62]], 3, '#7e5e35');
  blob(c, [[30, -94], [42, -72], [56, -70], [64, -86], [64 + n, -108], [70 + n, -120], [58 + n, -124], [52 + n, -106], [44, -92]], col, INK, 1.9); // 頸
  blob(c, [[-42, -84], [-34, -98], [-26, -116], [-14, -118], [-6, -100], [4, -99], [12, -117], [23, -118], [32, -100], [44, -90], [44, -70], [28, -57], [-20, -57], [-42, -66]], col, INK, 1.9); // 身與雙峰
  blob(c, [[56 + n, -118], [60 + n, -130], [74 + n, -130], [90 + n, -121], [91 + n, -114], [80 + n, -112], [66 + n, -112]], col, INK, 1.8); dot(c, 70 + n, -123, 1.6); seg(c, 88 + n, -115, 80 + n, -116, 1.2); blob(c, [[59 + n, -127], [57 + n, -136], [64 + n, -133], [65 + n, -127]], col, INK, 1.2);
  for (let i = 0; i < 9; i++) seg(c, 47 + i * 1.6, -80 + i * -1 + 8, 45 + i * 1.6, -66 + (i % 3) * 3, 1.3, 'rgba(90,62,30,.6)');
  if (o.load) { blob(c, [[-28, -100], [28, -100], [31, -72], [-30, -70]], '#8f4a33', INK, 1.7); for (let i = -2; i < 3; i++) seg(c, i * 11, -98, i * 12, -72, 1, '#d6b77a'); blob(c, [[-20, -98], [-14, -124], [15, -125], [21, -99]], '#c8b083', INK, 1.7); line(c, [[-19, -110], [0, -106], [19, -111]], 1.6, '#6d4a2c'); }
  c.restore();
}

// ---------- 車轎 ----------
function wheel(c, x, y, R, a, n) { oval(c, x, y, R, R, 0, null, INK, 6.4); oval(c, x, y, R, R, 0, null, '#94693b', 3.4); for (let i = 0; i < n; i++) { const t = a + i * TAU / n; seg(c, x, y, x + Math.cos(t) * R, y + Math.sin(t) * R, 2.2, '#4e3a26'); } dot(c, x, y, R * .19, INK); dot(c, x, y, R * .12, '#94693b'); }
function oxcart(c, o) { // 篷車；車在牛後
  const d = o.dir, p = o.phase, s = o.s || 1; c.save(); c.translate(o.x, o.y); c.scale(d * s, s); c.lineCap = 'round';
  seg(c, -40, -40, 92, -46, 6.5, INK); seg(c, -40, -40, 92, -46, 3.6, C.wood);
  blob(c, [[-102, -44], [-104, -92], [-88, -118], [-30, -122], [-4, -112], [2, -84], [0, -44]], o.col || '#b89a63', INK, 2); for (let i = 0; i < 8; i++) line(c, [[-96 + i * 13, -46], [-97 + i * 13, -84], [-84 + i * 11, -116]], 1, 'rgba(60,44,24,.55)'); line(c, [[-104, -80], [-50, -78], [2, -82]], 1.4, 'rgba(60,44,24,.7)');
  poly(c, [[-108, -46], [6, -46], [6, -36], [-108, -36]], C.wood, INK, 1.7); wheel(c, -50, -32, 32, p * .5 * 1, 12); c.restore();
  beast(c, 'ox', { x: o.x + d * 62 * s, y: o.y, dir: d, phase: p, s });
  c.save(); c.translate(o.x + d * 62 * s, o.y); c.scale(d * s, s); line(c, [[34, -72], [40, -62], [38, -48]], 4.5, C.woodD); c.restore();
}
function barrow(c, o) { const d = o.dir, p = o.phase, s = o.s || 1; person(c, { x: o.x - d * 62 * s, y: o.y, dir: d, pose: 'push', phase: p, col: o.col, hat: 'wrap', s }); c.save(); c.translate(o.x, o.y); c.scale(d * s, s); c.lineCap = 'round'; blob(c, [[-26, -44], [-30, -70], [28, -72], [30, -44]], '#c7b183', INK, 1.7); blob(c, [[-20, -70], [-16, -86], [18, -88], [22, -70]], '#a98d5c', INK, 1.6); seg(c, -48, -46, 34, -34, 6, INK); seg(c, -48, -46, 34, -34, 3.2, C.wood); wheel(c, 6, -24, 24, p * .55, 9); seg(c, -20, -40, -22, -14, 3); c.restore(); }
function sedan(c, o) {
  const d = o.dir, p = o.phase, s = o.s || 1, b = Math.abs(Math.sin(p)) * 2, sl = Math.tan(o.ang || 0); // 上下橋時轎身保持平正
  for (const k of [-1, 1]) person(c, { x: o.x + k * 74 * s, y: o.y - 5 + k * 74 * sl, dir: d, pose: 'bear', phase: p + k, col: '#a98663', hat: 'futou', s });
  c.save(); c.translate(o.x, o.y - b); c.scale(d * s, s); c.lineCap = 'round';
  poly(c, [[-30, -14], [28, -14], [30, -84], [-30, -84]], '#8d5a3a', INK, 1.9); poly(c, [[-22, -40], [20, -40], [21, -78], [-22, -78]], '#c9ac74', INK, 1.4); for (let i = 1; i < 6; i++) seg(c, -22 + i * 7.2, -78, -22 + i * 7.1, -40, .9, 'rgba(60,40,22,.6)'); seg(c, -30, -30, 28, -30, 1.3);
  blob(c, [[-42, -82], [-24, -98], [0, -110], [22, -98], [42, -82], [0, -86]], '#5f5a4b', INK, 1.8);
  if (o.willow) { const r = RNG(3); for (let i = 0; i < 26; i++) { const x = -34 + r() * 68, y = -88 - (1 - Math.abs(x) / 40) * 16; line(c, [[x, y], [x + (r() - .5) * 18, y - 10], [x + (r() - .5) * 34, y - 6 + r() * 14]], 1.7, i % 3 ? '#76875a' : '#5a5a38'); } }
  { const q = 92 * sl * d; seg(c, -92, -44 - q, 92, -44 + q, 5.4, INK); seg(c, -92, -44 - q, 92, -44 + q, 2.8, '#b48c50'); } c.restore();
  for (const k of [-1, 1]) person(c, { x: o.x + k * 80 * s, y: o.y + 5 + k * 80 * sl, dir: d, pose: 'bear', phase: p + k + 2, col: '#b59a6d', hat: 'wrap', s });
}

// ---------- 船 ----------
// 船頭朝左（-x）。原點在水線中央。
function hull(c, L, o) {
  const H = o.h || 46, W = o.wd || 30, r = RNG(o.seed || 9);
  const top = t => -H - Math.pow(Math.abs(t * 2 - 1), 2.6) * (t < .5 ? 34 : 40), X = t => (t - .5) * L;
  const near = [], far = [], bot = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; near.push([X(t), top(t)]); far.push([X(t) + 14, top(t) - W * Math.sin(Math.PI * clamp(t * .9 + .05, 0, 1))]); bot.push([X(.07 + t * .87), 6 - Math.pow(Math.abs(t * 2 - 1), 5) * 8]); }
  wash(c, 0, 14, L * .56, 26, '52,46,32', .5);
  poly(c, [...far, ...near.slice().reverse()], '#a98a58', INK, 1.7); // 甲板
  for (let i = 1; i < 20; i++) seg(c, near[i][0], near[i][1], far[i][0], far[i][1], .8, 'rgba(47,38,28,.35)');
  const side = [...near, ...bot.slice().reverse()]; const g = c.createLinearGradient(0, -H - 30, 0, 8); g.addColorStop(0, '#a8824e'); g.addColorStop(1, '#6e5233'); poly(c, side, g, INK, 2.2);
  c.save(); c.beginPath(); for (const q of side) c.lineTo(...q); c.clip();
  for (let k = 1; k < 5; k++) { const q = near.map((p, i) => [lerp(p[0], bot[i][0], k / 5), lerp(p[1], bot[i][1], k / 5)]); line(c, q, k === 1 ? 2.6 : 1.1, k === 1 ? 'rgba(47,38,28,.8)' : 'rgba(47,38,28,.5)'); }
  for (let i = 0; i < L / 16; i++) { const t = r(); const k = .1 + r() * .8, a = near[Math.floor(t * 20)], b = bot[Math.floor(t * 20)]; dot(c, lerp(a[0], b[0], k), lerp(a[1], b[1], k), 1.1, 'rgba(35,26,17,.7)'); } c.restore();
  line(c, near, 4.6, INK); line(c, near, 2.4, '#c39c62');
  // 船首尾橫板
  for (const i of [0, 20]) seg(c, near[i][0], near[i][1], far[i][0], far[i][1], 5, C.woodD);
  return top;
}
function matCabin(c, x, w, y, h) { // 蓆篷
  const n = Math.max(2, Math.round(w / 90)), e = 18;
  poly(c, [[x, y], [x + w, y], [x + w, y - h * .5], [x, y - h * .5]], '#ae9058', INK, 1.7);
  for (let i = 0; i < n; i++) { const a = x + w * i / n + 8, b = x + w * (i + 1) / n - 8; poly(c, [[a, y - h * .42], [b, y - h * .42], [b, y - 8], [a, y - 8]], i % 2 ? '#5a4631' : '#cbb27c', INK, 1.3); if (!(i % 2)) for (let k = 1; k < 7; k++) seg(c, lerp(a, b, k / 7), y - h * .42, lerp(a, b, k / 7), y - 8, .9, 'rgba(60,40,20,.6)'); }
  const rf = [[x - 14, y - h * .46], [x + w + 14, y - h * .46], [x + w + 14 + e, y - h * .96], [x - 14 + e, y - h * .96]]; const p = [rf[0], [rf[0][0] + 1, y - h * .8], [rf[0][0] + 10, y - h * .97], [rf[3][0] + 6, y - h * 1.05], [rf[2][0] - 4, y - h * 1.05], [rf[1][0] + 12, y - h * .97], [rf[1][0] + 1, y - h * .8], rf[1]];
  poly(c, p, '#bfa066', INK, 1.9); c.save(); c.beginPath(); for (const q of p) c.lineTo(...q); c.clip();
  for (let k = -h; k < w + 60; k += 8) { seg(c, x + k - 20, y - h * .4, x + k + h * .5, y - h * 1.1, .8, 'rgba(72,52,26,.5)'); seg(c, x + k + h * .5, y - h * .4, x + k - 20, y - h * 1.1, .8, 'rgba(72,52,26,.38)'); } c.restore();
  for (let i = 0; i <= n; i++) { const u = x - 14 + (w + 28) * i / n; line(c, [[u, y - h * .46], [u + 1, y - h * .8], [u + 10, y - h * .97], [u + 22, y - h * 1.05]], 2.8, '#6d5230'); }
}
function deckHouse(c, x, w, y, h, o) { // 客船艙：瓦形平頂、花窗
  poly(c, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], '#b98f57', INK, 1.7); const n = Math.round(w / 44);
  for (let i = 0; i < n; i++) { const a = x + w * i / n + 5, b = x + w * (i + 1) / n - 5; poly(c, [[a, y - h + 7], [b, y - h + 7], [b, y - h * .36], [a, y - h * .36]], i % 3 === 1 ? '#4c3a28' : '#dcc794', INK, 1.3); if (i % 3 !== 1) for (let k = 1; k < 5; k++) { seg(c, lerp(a, b, k / 5), y - h + 7, lerp(a, b, k / 5), y - h * .36, .9, 'rgba(70,46,24,.7)'); seg(c, a, lerp(y - h + 7, y - h * .36, k / 5), b, lerp(y - h + 7, y - h * .36, k / 5), .8, 'rgba(70,46,24,.5)'); } poly(c, [[a, y - h * .28], [b, y - h * .28], [b, y - 3], [a, y - 3]], '#9d713f', INK, 1); }
  poly(c, [[x - 14, y - h], [x + w + 14, y - h], [x + w + 34, y - h - 26], [x + 6, y - h - 26]], '#8d8468', INK, 1.8); for (let u = 0; u < w + 28; u += 10) seg(c, x - 14 + u, y - h, x + 6 + u, y - h - 26, 1, 'rgba(43,38,30,.5)'); seg(c, x - 14, y - h + 1, x + w + 14, y - h + 1, 4.4, C.woodD);
}
function mast(c, x, y, len, a) { // 人字桅：a=0 直立，1 放倒向後（+x）
  const t = -Math.PI / 2 + a * 1.5, X = x + Math.cos(t) * len, Y = y + Math.sin(t) * len; for (const k of [-9, 9]) { seg(c, x + k, y, X, Y, 7.4, INK); seg(c, x + k, y, X, Y, 4.6, '#b28a50'); }
  for (let i = 1; i < 6; i++) { const f = i / 7; seg(c, lerp(x - 9, X, f), lerp(y, Y, f), lerp(x + 9, X, f), lerp(y, Y, f), 2, '#5a4128'); } dot(c, X, Y, 5, '#5a4128'); return [X, Y];
}
