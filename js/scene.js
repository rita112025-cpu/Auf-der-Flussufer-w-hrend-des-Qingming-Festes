// ===== 長卷佈局 =====
// 世界座標：高 1000；x 由左到右。長卷從最右邊開始看，往左走。
const H = 1000, X0 = 520, X1 = 13400, W = 13900;

function spline(pts) { // 依 x 單調的平滑曲線
  const n = pts.length, m = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (pts[i + 1][0] < x) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const bankB = spline([[4450, -90], [4800, 110], [5150, 320], [5550, 545], [6000, 715], [6500, 800], [7150, 838], [8200, 850], [9300, 862], [10300, 900], [11000, 990], [11300, 1080]]);
const bankT = spline([[5250, -90], [5650, 90], [6050, 235], [6500, 355], [7150, 446], [7900, 482], [9000, 492], [10000, 502], [10700, 560], [11300, 690], [11900, 890], [12250, 1080]]);

// ---------- 虹橋 ----------
const BR = { N: [6080, 770], F: [7160, 440], rise: 292, w: [-150, -76] };
const brZ = t => BR.rise * (.5 + .5 * Math.cos(TAU * (clamp(t, -.2, 1.2) - .5) / 1.4));
const brP = (t, s, z) => [lerp(BR.N[0], BR.F[0], t) + BR.w[0] * s, lerp(BR.N[1], BR.F[1], t) + BR.w[1] * s - (z == null ? brZ(t) : z)];
const brI = t => { const q = (t - .5) / .445; return (BR.rise - 44) * Math.pow(Math.max(0, 1 - q * q), .56); };
const brLine = x => BR.N[1] + (BR.F[1] - BR.N[1]) * (x - BR.N[0]) / (BR.F[0] - BR.N[0]);

// ---------- 城牆 ----------
const GT = { x: 4080, y: 700, ky: -.56, th: 100, h: 142, bh: 196 };
const gtLine = y => GT.x + (GT.y - y) / -GT.ky; // 城牆外緣在某個 y 的 x

// 前後關係：城內 < 城牆 < 橋後 < 橋 < 橋前；同組比 y
function group(x, y) { if (x < gtLine(y)) return 0; return y < brLine(x) ? 2 : 4; }

// ---------- 靜物 ----------
const ST = []; // {x,y,k(快取鍵),b:[l,t,r,b],f(c),a(透明),sway}
const KIND = {};
function add(x, y, k, b, f, o) { if (!KIND[k]) KIND[k] = { b, f }; ST.push(Object.assign({ x, y, k, g: group(x, y), key: y }, o)); }
function addHouse(x, y, o, ex) { const kx = o.kx == null ? .5 : o.kx, d = o.d, rh = o.rh || d * .42, ov = 60; const l = Math.min(0, kx * d) - ov, r = o.w + Math.max(0, kx * d) + ov, t = -(o.h + rh + d * .42 + 70 + (o.tall || 0) + Math.max(0, -(o.ky || 0) * o.w)); add(x, y, 'h' + ST.length, [l, t, r, (o.base || 0) + 30], c => { house(c, o); if (o.after) o.after(c); }, ex); }
const TREES = {
  w: [[3, 170, 36, .5, 175], [21, 150, 32, -.55, 160], [34, 200, 42, .25, 200], [47, 130, 28, -.2, 140]],
  b: [[8, 300, 30, .3], [15, 340, 34, -.35], [27, 260, 26, .1], [39, 380, 38, .2]],
  l: [[12, 320, 30, -.2], [18, 360, 36, .25], [25, 280, 26, 0]],
  f: [[5, 120], [6, 150], [7, 100], [9, 135]],
};
function tree(kind, i, x, y, o) {
  const T = TREES[kind][i];
  if (kind === 'w') { const [sd, h, w, ln, sz] = T; add(x, y, 'wt' + i, [-90, -h - 40, 110, 20], c => willowTrunk(c, sd, h, w, ln), o); add(x, y + .5, 'wc' + i, [-sz * 1.5 + ln * h * .35, -h - sz * 1.25, sz * 1.5 + ln * h * .35, sz * .75], c => willowTop(c, sd, h, w, ln, sz, i & 1), Object.assign({ sway: 1, piv: -h }, o)); }
  if (kind === 'b') add(x, y, 'bt' + i, [-T[1] * .75, -T[1] * 1.35, T[1] * .75, 20], c => bareTree(c, ...T), o);
  if (kind === 'l') add(x, y, 'lt' + i, [-T[1] * 1.2, -T[1] * 1.5, T[1] * 1.2, 30], c => leafTree(c, ...T), o);
  if (kind === 'f') add(x, y, 'ft' + i, [-T[1] * .9, -T[1] * 1.3, T[1] * .9, 10], c => farTree(c, T[0], T[1], .75), o);
}
function stall(x, y, col, o) { add(x, y, 'st' + col + (o || ''), [-80, -170, 90, 14], c => { // 傘攤
  seg(c, 0, 0, 0, -138, 5, INK); seg(c, 0, 0, 0, -138, 2.6, '#b48c50'); poly(c, [[-46, -34], [40, -34], [52, -46], [-34, -46]], '#c09a63', INK, 1.5); poly(c, [[-46, -34], [40, -34], [40, -26], [-46, -26]], '#8d6638', INK, 1.3); seg(c, -42, -26, -42, 0, 3); seg(c, 36, -26, 36, 0, 3); seg(c, 48, -40, 48, -12, 2.2);
  for (let i = 0; i < 6; i++) { const X = -30 + i * 13; if (o === 'jar') { oval(c, X, -48, 5.4, 7, 0, i & 1 ? '#7d8a70' : '#8b5a3a', INK, 1.1); } else { oval(c, X, -44, 6, 4, 0, ['#c98b4a', '#b7a26a', '#8f9a63'][i % 3], INK, 1); oval(c, X + 5, -48, 5, 4, 0, ['#d6b577', '#a4633d'][i % 2], INK, 1); } }
  blob(c, [[-74, -124], [-44, -146], [0, -160], [44, -146], [74, -124], [30, -131], [0, -127], [-30, -131]], col, INK, 1.9); for (const k of [-38, 0, 38]) line(c, [[0, -157], [k * .6, -146], [k, -129]], 1, 'rgba(47,38,28,.5)');
}); }
const SH = (o) => Object.assign({ w: 230, d: 140, h: 116, front: front.shop, oe: 28 }, o);

// 郊外
const farMist = { a: .62 };
for (const [x, i, y] of [[13250, 1, 330], [13080, 0, 300], [12880, 3, 345], [12500, 2, 290], [12380, 1, 310], [12050, 0, 300], [11800, 3, 285], [11620, 1, 300], [11300, 2, 260], [11050, 0, 280]]) tree('f', i, x, y, farMist);
addHouse(12880, 470, { w: 210, d: 140, h: 96, roof: 'thatch', front: front.plain, seed: 3 });
addHouse(12640, 505, { w: 150, d: 110, h: 86, roof: 'thatch', kx: -.5, front: front.plain, seed: 4 });
addHouse(11830, 440, { w: 240, d: 140, h: 100, roof: 'thatch', front: front.open, seed: 6 });
addHouse(11480, 380, { w: 170, d: 120, h: 92, roof: 'thatch', kx: -.5, front: front.plain, seed: 8 });
tree('b', 1, 13180, 560); tree('b', 0, 12790, 590); tree('b', 3, 12220, 545); tree('l', 2, 12120, 520); tree('w', 1, 11720, 505); tree('b', 2, 11350, 420);
tree('w', 3, 13290, 940); tree('b', 2, 13030, 990); tree('w', 1, 12720, 960); tree('w', 3, 12330, 850); tree('w', 3, 12080, 760); tree('w', 3, 11600, 700); tree('l', 0, 11230, 410);
// 汴河遠岸
for (const [x, i, y] of [[10750, 1, 250], [10480, 0, 235], [10180, 3, 260], [9860, 2, 240], [9560, 1, 240], [9150, 0, 235], [8800, 3, 245], [8480, 1, 240], [8100, 2, 250], [7800, 0, 235], [7450, 3, 215], [7150, 1, 190]]) tree('f', i, x, y, farMist);
addHouse(10560, 385, SH({ seed: 11, w: 210 })); addHouse(10260, 392, SH({ seed: 12, front: front.lattice, w: 190, kx: -.5 })); addHouse(9900, 390, SH({ seed: 13, w: 260 }));
addHouse(9500, 385, SH({ seed: 14, w: 240, roof: 'thatch', front: front.open })); addHouse(9130, 390, SH({ seed: 15, w: 220, kx: -.5 })); addHouse(8660, 385, SH({ seed: 16, w: 300, front: front.open, roof: 'hip', d: 150 }));
addHouse(8330, 380, SH({ seed: 17, w: 200 })); addHouse(7960, 370, SH({ seed: 18, w: 240, kx: -.5 })); addHouse(7560, 312, SH({ seed: 19, w: 230, front: front.lattice }));
tree('w', 1, 10470, 480); tree('w', 3, 9800, 482); tree('w', 0, 9420, 476); tree('b', 2, 9040, 474); tree('w', 1, 8560, 474); tree('w', 2, 7860, 468); tree('w', 3, 7560, 452);
// 汴河近岸
tree('w', 2, 10560, 1010); tree('b', 3, 10080, 1030); tree('w', 0, 9470, 1000); tree('w', 1, 8740, 990); tree('l', 1, 8230, 1040); tree('w', 2, 7540, 985); tree('w', 3, 7010, 960);
addHouse(9760, 1120, SH({ seed: 21, w: 230 })); addHouse(8930, 1125, SH({ seed: 22, w: 250, kx: -.5, roof: 'thatch' })); addHouse(7780, 1120, SH({ seed: 23, w: 270 })); addHouse(7130, 1110, SH({ seed: 24, w: 230, kx: -.5 })); addHouse(6560, 1115, SH({ seed: 25, w: 280, roof: 'hip', d: 150 }));
// 橋西遠處
for (const [x, i, y] of [[6900, 0, 190], [6640, 3, 150], [6350, 1, 120], [6050, 2, 70], [4350, 1, 150], [4600, 0, 60]]) tree('f', i, x, y, { a: .5 });
addHouse(6660, 268, SH({ seed: 26, w: 200, kx: -.5 }), { a: .85 }); tree('w', 1, 6540, 330); tree('w', 3, 6960, 402);
// 橋頭到城門
addHouse(5560, 700, SH({ seed: 31, w: 250, kx: -.5 })); addHouse(5190, 655, SH({ seed: 32, w: 280, front: front.open, roof: 'hip', d: 150, dougong: 1, post: C.red })); addHouse(4870, 620, SH({ seed: 33, w: 230 }));
addHouse(4980, 420, SH({ seed: 34, w: 200, kx: -.5, front: front.lattice }), { a: .85 });
tree('w', 2, 5480, 735); tree('w', 1, 5120, 690); tree('w', 0, 4800, 655); tree('b', 1, 4740, 470); tree('l', 0, 4690, 372, { a: .9 }); tree('w', 3, 4600, 330, { a: .85 });
addHouse(5900, 1120, SH({ seed: 35, w: 300 })); addHouse(5440, 1110, SH({ seed: 36, w: 270, kx: -.5 })); addHouse(4640, 1120, SH({ seed: 37, w: 300 })); tree('w', 2, 5330, 985); tree('w', 1, 4560, 960);
// 城內
const far = { a: .8 }, farther = { a: .6 };
for (let i = 0; i < 9; i++) addHouse(640 + i * 345 + (i % 2) * 40, 268 + (i % 3) * 14, SH({ seed: 40 + i, w: 210 + (i % 3) * 30, kx: i % 2 ? .5 : -.5, front: front.lattice }), farther);
for (let i = 0; i < 9; i++) if (i !== 6) addHouse(560 + i * 350, 425 + (i * 7 % 3) * 12, SH({ seed: 50 + i, w: 230 + (i * 5 % 3) * 26, kx: i % 3 ? -.5 : .5, front: i % 2 ? front.lattice : front.shop, roof: i === 3 ? 'hip' : undefined }), far);
for (const [x, i, y] of [[900, 0, 330], [1560, 1, 320], [2240, 2, 330], [2900, 0, 320], [3500, 1, 330]]) tree('l', i, x, y, far);
const signs = { after: null };
addHouse(620, 600, SH({ seed: 61, w: 330, d: 150, h: 124, front: front.open, base: 12, after: c => { board(c, -26, -168, 46, 176, '趙太丞家', { bg: '#e9dbb4' }); board(c, 352, -150, 38, 120, '醫藥', { bg: '#5a4530', fg: '#e9d9ae' }); } }));
addHouse(1090, 604, SH({ seed: 62, w: 240, kx: -.5, after: c => board(c, 262, -120, 34, 86, '茶', {}) }));
addHouse(1400, 600, SH({ seed: 63, w: 210, front: front.lattice }));
addHouse(1930, 606, SH({ seed: 64, w: 260, after: c => board(c, -24, -124, 36, 92, '香', { bg: '#5a4530', fg: '#e9d9ae' }) }));
addHouse(2250, 602, SH({ seed: 65, w: 190, kx: -.5, front: front.shop }));
// 孫羊正店：兩層酒樓
addHouse(2560, 612, { w: 440, d: 170, h: 132, rh: 52, roof: 'hip', dougong: 1, post: C.red, front: front.open, base: 14, seed: 66, oe: 34, tall: 200, after: c => { c.save(); c.translate(62, -196); house(c, { w: 330, d: 120, h: 92, roof: 'hip', dougong: 1, post: C.red, front: front.lattice, seed: 67, oe: 36, rh: 74 }); c.restore(); } });
add(2700, 642, 'gate', [-120, -330, 260, 20], c => { // 彩樓歡門
  const po = [-70, 0, 130, 200]; for (const x of po) { const h = x === -70 || x === 200 ? 178 : 288; seg(c, x, 0, x, -h, 7, INK); seg(c, x, 0, x, -h, 4, '#a5553a'); }
  const hb = (x1, x2, y) => { seg(c, x1, y, x2, y, 6, INK); seg(c, x1, y, x2, y, 3.2, '#a5553a'); };
  hb(-82, 212, -120); hb(-82, 212, -158); hb(-12, 142, -210); hb(-12, 142, -256); 
  for (let x = -70; x < 200; x += 22) { seg(c, x, -120, x + 22, -158, 1.8, '#6e4630'); seg(c, x + 22, -120, x, -158, 1.8, '#6e4630'); } for (let x = 0; x < 128; x += 21.6) { seg(c, x, -210, x + 21.6, -256, 1.8, '#6e4630'); seg(c, x + 21.6, -210, x, -256, 1.8, '#6e4630'); }
  poly(c, [[-14, -256], [144, -256], [65, -322]], null, INK, 6); poly(c, [[-14, -256], [144, -256], [65, -322]], null, '#a5553a', 3.2); seg(c, 65, -322, 65, -256, 3, '#a5553a');
  const r = RNG(8); for (const [a, b, y] of [[-76, 206, -120], [-8, 138, -210], [-76, -4, -158], [134, 206, -158]]) { const n = Math.round((b - a) / 36); for (let i = 0; i < n; i++) { const x = lerp(a, b, i / n), w = (b - a) / n; line(c, [[x, y], [x + w * .5, y + 22], [x + w, y]], 5, INK); line(c, [[x, y], [x + w * .5, y + 22], [x + w, y]], 3, ['#c4794a', '#7f9a86', '#d5bd7c'][i % 3]); oval(c, x, y + 1, 5.5, 5.5, 0, '#b04a30', INK, 1.1); } }
});
add(2590, 650, 'lamps', [-30, -120, 470, 16], c => { for (const [x, t] of [[0, '孫羊'], [430, '正店']]) { board(c, x, -104, 42, 92, t, { bg: '#efe0b6' }); poly(c, [[x - 26, -104], [x + 26, -104], [x + 18, -114], [x - 18, -114]], '#7e3322', INK, 1.4); poly(c, [[x - 24, -12], [x + 24, -12], [x + 28, 0], [x - 28, 0]], '#7e3322', INK, 1.4); } });
addHouse(3170, 604, SH({ seed: 68, w: 300, front: front.open, kx: -.5, base: 10, post: C.redD }));
tree('w', 2, 1010, 640); tree('l', 0, 1720, 560); tree('w', 1, 2470, 640); tree('w', 3, 3530, 640);
for (const [x, w, k, i] of [[600, 280, .5, 0], [1000, 250, -.5, 1], [1370, 300, .5, 2], [1900, 260, -.5, 3], [2270, 310, .5, 4], [2710, 270, -.5, 5], [3090, 260, .5, 6]]) addHouse(x, 1122 + (i % 2) * 10, SH({ seed: 80 + i, w, kx: k, roof: i === 4 ? 'hip' : undefined }));
tree('w', 0, 1300, 1000); tree('w', 1, 1790, 990); tree('l', 2, 2620, 1010); tree('b', 0, 560, 960);
stall(1500, 660, '#c8b584', 'jar'); stall(2130, 668, '#8fa08a'); stall(1180, 868, '#b7694a'); stall(2420, 872, '#c8b584'); stall(4330, 880, '#8fa08a', 'jar'); stall(5700, 905, '#c8b584'); stall(5300, 706, '#b7694a', 'jar');
add(1660, 800, 'well', [-70, -120, 70, 24], c => { oval(c, 0, -6, 46, 20, 0, '#a99a76', INK, 2); poly(c, [[-46, -6], [46, -6], [44, -28], [-44, -28]], '#b7a884'); oval(c, 0, -28, 44, 18, 0, '#c6b78f', INK, 2); oval(c, 0, -28, 30, 11, 0, '#3f3a2d', INK, 1.6); seg(c, -46, -6, -44, -28, 2); seg(c, 46, -6, 44, -28, 2); });

// 城牆與城樓（單一大靜物，固定 1 組）
function wallBox(c, P, u0, u1, th, h, col) { poly(c, [P(u0, 0, h), P(u1, 0, h), P(u1, th, h), P(u0, th, h)], '#b8a274', INK, 1.8); poly(c, [P(u0, 0, 0), P(u1, 0, 0), P(u1, 0, h), P(u0, 0, h)], col, INK, 2); poly(c, [P(u0, 0, 0), P(u0, th, 0), P(u0, th, h), P(u0, 0, h)], '#cbb68a', INK, 2); }
ST.push({ x: GT.x, y: GT.y, k: 'wall', g: 1, key: 0 });
KIND.wall = { b: [-1120, -640, 760, 440], f: c => {
  const P = projector(0, 0, -1, 0, GT.ky), r = RNG(4), h = GT.h;
  const tex = (u0, u1, hh) => { c.save(); c.beginPath(); for (const q of [P(u0, 0, 0), P(u1, 0, 0), P(u1, 0, hh), P(u0, 0, hh)]) c.lineTo(...q); c.clip(); for (let i = 0; i < (u1 - u0) * .55; i++) { const u = lerp(u0, u1, r()), z = r() * hh; const a = P(u, 0, z); line(c, [a, [a[0] + 2, a[1] + 8], [a[0] - 2 + r() * 5, a[1] + 14 + r() * 16]], .8 + r(), `rgba(60,45,28,${.12 + r() * .25})`); } for (let z = 18; z < hh; z += 20) seg(c, ...P(u0, 0, z), ...P(u1, 0, z), .9, 'rgba(60,45,28,.22)'); c.restore(); };
  wallBox(c, P, 175, 690, GT.th, h, '#c2a877'); tex(175, 690, h);
  // 城門墩：門洞留空
  const u0 = -175, u1 = 175, H2 = GT.bh, dw = 78, dh = 158, tw = 52;
  poly(c, [P(u0, 0, H2), P(u1, 0, H2), P(u1, GT.th, H2), P(u0, GT.th, H2)], '#b8a274', INK, 1.8);
  // 門洞內側（左緣可見的門道壁）
  c.beginPath(); for (const q of [P(u0, 0, 0), P(u1, 0, 0), P(u1, 0, H2), P(u0, 0, H2)]) c.lineTo(...q); c.closePath(); const D = [P(-dw, 0, 0), P(-dw, 0, dh * .62), P(-tw, 0, dh), P(tw, 0, dh), P(dw, 0, dh * .62), P(dw, 0, 0)]; c.moveTo(...D[0]); for (const q of D.slice(1)) c.lineTo(...q); c.closePath(); c.fillStyle = '#bda271'; c.fill('evenodd'); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  c.save(); c.beginPath(); for (const q of [P(u0, 0, 0), P(u1, 0, 0), P(u1, 0, H2), P(u0, 0, H2)]) c.lineTo(...q); c.closePath(); c.moveTo(...D[0]); for (const q of D.slice(1)) c.lineTo(...q); c.closePath(); c.clip('evenodd');
  for (let z = 0; z < H2; z += 13) { seg(c, ...P(u0, 0, z), ...P(u1, 0, z), .9, 'rgba(60,45,28,.42)'); for (let u = u0 + (z / 13 % 2) * 15; u < u1; u += 30) seg(c, ...P(u, 0, z), ...P(u, 0, z + 13), .8, 'rgba(60,45,28,.35)'); } c.restore();
  // 門洞陰影與木框
  c.save(); c.beginPath(); for (const q of D) c.lineTo(...q); c.closePath(); c.clip(); const g = c.createLinearGradient(0, -190, 0, 40); g.addColorStop(0, 'rgba(38,28,18,.9)'); g.addColorStop(.55, 'rgba(38,28,18,.5)'); g.addColorStop(1, 'rgba(38,28,18,.16)'); c.fillStyle = g; c.fillRect(-140, -260, 280, 360); poly(c, [P(dw, 0, 0), P(dw, 0, dh * .62), P(tw, 0, dh), P(tw, GT.th, dh), P(dw, GT.th, dh * .62), P(dw, GT.th, 0)], 'rgba(110,84,52,.95)', INK, 1.5); for (let k = 1; k < 5; k++) seg(c, ...P(dw, GT.th * k / 5, 0), ...P(dw, GT.th * k / 5, dh * .62), 3, '#4d3a26'); c.restore();
  c.beginPath(); c.moveTo(...D[0]); for (const q of D.slice(1)) c.lineTo(...q); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#96573a'; c.lineWidth = 5.5; c.stroke();
  poly(c, [P(u0, 0, 0), P(u0, GT.th, 0), P(u0, GT.th, H2), P(u0, 0, H2)], '#cbb68a', INK, 2);
  // 平坐欄杆與城樓
  c.save(); const o = P(-128, 16, H2 + 16); for (let i = 0; i <= 12; i++) { const u = lerp(u0 + 8, u1 - 8, i / 12); seg(c, ...P(u, 2, H2), ...P(u, 2, H2 + 30), 4, C.redD); } for (const z of [14, 30]) seg(c, ...P(u0 + 8, 2, H2 + z), ...P(u1 - 8, 2, H2 + z), 4, C.red);
  c.translate(...o); house(c, { w: 256, d: 84, h: 88, kx: -1, kz: .0, ky: GT.ky, roof: 'hip', dougong: 1, post: C.red, front: front.lattice, rh: 96, oe: 36, up: 24, seed: 71, bays: 5, side: '#c7ab78' }); c.restore();
  // 近端城牆壓在前面
  wallBox(c, P, -1000, -175, GT.th, h, '#c2a877'); tex(-1000, -175, h);
  const bush = (u, s) => { const q = P(u, GT.th * .5, h); for (let i = 0; i < 26 * s; i++) { const x = q[0] + (r() - .5) * 70 * s, y = q[1] - r() * 34 * s; oval(c, x, y, 5, 2.4, (r() - .5) * 2, r() < .4 ? '#5e6844' : '#88935f'); } line(c, [q, [q[0] + 4, q[1] - 16 * s], [q[0] + 12, q[1] - 32 * s]], 2.4); };
  for (const [u, s] of [[260, 1.2], [360, .9], [470, 1.3], [610, 1], [-240, 1.1], [-350, .9], [-470, 1.3], [-600, 1]]) bush(u, s);
} };

// 虹橋靜物
ST.push({ x: BR.N[0], y: BR.N[1], k: 'bridge', g: 3, key: 0 }); ST.push({ x: BR.N[0], y: BR.N[1], k: 'rail', g: 3, key: 9999 });
const bp = (t, s, z) => { const q = brP(t, s, z); return [q[0] - BR.N[0], q[1] - BR.N[1]]; };
const arc = (a, b, s, zf, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n); o.push(bp(t, s, zf(t))); } return o; };
function rail(c, s) { const top = arc(-.17, 1.17, s, t => brZ(t) + 34, 40), mid = arc(-.17, 1.17, s, t => brZ(t) + 17, 40); for (let i = 0; i <= 30; i++) { const t = lerp(-.17, 1.17, i / 30), a = bp(t, s, brZ(t)), b = bp(t, s, brZ(t) + 38); seg(c, ...a, ...b, 5.4, INK); seg(c, ...a, ...b, 3, '#9e5237'); } for (const q of [mid, top]) { line(c, q, 5.6, INK); line(c, q, 3.2, '#b3654a'); } }
KIND.bridge = { b: [-460, -760, 1360, 180], f: c => {
  const r = RNG(6), a0 = .055, a1 = .945;
  // 橋下遠側：拱腹
  c.save(); const op = [...arc(a0, a1, 0, brI, 40)], far = arc(a0, a1, 1, brI, 40); c.beginPath(); for (const q of [...op, bp(a1, 0, -6), bp(a0, 0, -6)]) c.lineTo(...q); c.closePath(); c.clip();
  c.beginPath(); c.rect(-500, -700, 2000, 1000); { const u = [bp(a0, 0, -30), bp(a0, 1, -30), ...far, bp(a1, 1, -6), bp(a1, 0, -30)]; c.moveTo(...u[0]); for (const q of u) c.lineTo(...q); } c.closePath(); c.fillStyle = '#5b4329'; c.fill('evenodd');
  for (let i = 0; i <= 26; i++) { const t = lerp(a0, a1, i / 26); seg(c, ...bp(t, 0, brI(t)), ...bp(t, 1, brI(t)), 2, 'rgba(25,18,10,.6)'); } line(c, far, 6, INK); line(c, far, 3, '#7a5733'); c.restore();
  // 橋台
  const ab = (ta, tb, sd) => { const n = 8, tp = arc(ta, tb, 0, brZ, n), bt = [bp(tb, 0, -8), bp(ta, 0, -8)]; poly(c, [...tp, ...bt], '#bba57a', INK, 2); c.save(); c.beginPath(); for (const q of [...tp, ...bt]) c.lineTo(...q); c.clip(); for (let z = -8; z < 260; z += 16) { seg(c, ...bp(ta, 0, z), ...bp(tb, 0, z), 1.2, 'rgba(47,38,28,.5)'); for (let k = 0; k < 9; k++) { const t = lerp(ta, tb, (k + (z / 16 & 1) * .5) / 8); seg(c, ...bp(t, 0, z), ...bp(t, 0, z + 16), 1, 'rgba(47,38,28,.4)'); } } c.restore(); };
  ab(-.2, a0 + .02, 0); ab(a1 - .02, 1.2, 1);
  // 拱身：編木
  const face = [...arc(a0, a1, 0, brI, 44), ...arc(a0, a1, 0, brZ, 44).reverse()]; poly(c, face, '#94693f', INK, 2);
  c.save(); c.beginPath(); for (const q of face) c.lineTo(...q); c.clip(); const zz = (t, k) => lerp(brI(t), brZ(t), k);
  for (let i = 0; i < 40; i++) { const t = lerp(a0, a1, i / 39); seg(c, ...bp(t, 0, brI(t)), ...bp(t, 0, brZ(t)), 1.4, 'rgba(40,28,16,.45)'); } wash(c, ...bp(.5, 0, brI(.5)), 560, 60, '40,28,16', .3); c.restore();
  const beam = (ts, off, w, col) => { for (let i = 0; i < ts.length - 1; i++) { const a = bp(ts[i], 0, brI(ts[i]) + off), b = bp(ts[i + 1], 0, brI(ts[i + 1]) + off); seg(c, ...a, ...b, w + 4, INK); seg(c, ...a, ...b, w, col); seg(c, a[0], a[1] - w * .25, b[0], b[1] - w * .25, 1.2, 'rgba(235,205,150,.5)'); } };
  beam([.06, .11, .22, .36, .5, .64, .78, .89, .94], 17, 11, '#a9794a'); beam([.055, .085, .16, .29, .43, .57, .71, .84, .915, .945], 5, 11, '#bd8c57');
  for (const t of [.11, .16, .22, .29, .36, .43, .5, .57, .64, .71, .78, .84, .89]) { const q = bp(t, 0, brI(t) + 11); oval(c, q[0], q[1], 9, 9, 0, '#8d5f39', INK, 2.2); oval(c, q[0], q[1], 3.6, 3.6, 0, '#5a3d24'); }
  // 橋面
  const e0 = arc(-.2, 1.2, 0, brZ, 48), e1 = arc(-.2, 1.2, 1, brZ, 48); poly(c, [...e0, ...e1.slice().reverse()], '#cdb283', INK, 2);
  for (let i = 1; i < 90; i++) { const t = lerp(-.2, 1.2, i / 90); seg(c, ...bp(t, 0, brZ(t)), ...bp(t, 1, brZ(t)), 1, `rgba(60,44,26,${.16 + r() * .2})`); }
  line(c, e0, 9, INK); line(c, e0, 5.6, '#a9794a'); rail(c, 1);
  for (const [t, s] of [[-.16, 1], [1.16, 1]]) pole(c, ...bp(t, s, brZ(t)));
} };
function pole(c, x, y) { seg(c, x, y, x, y - 230, 7, INK); seg(c, x, y, x, y - 230, 4, '#b3654a'); poly(c, [[x - 15, y - 226], [x + 15, y - 226], [x + 11, y - 217], [x - 11, y - 217]], '#8a4a34', INK, 1.4); blob(c, [[x - 15, y - 232], [x - 6, y - 241], [x + 6, y - 239], [x + 13, y - 252], [x + 21, y - 251], [x + 15, y - 243], [x + 10, y - 230], [x - 4, y - 227]], '#e8dcb8', INK, 1.5); }
KIND.rail = { b: [-460, -760, 1360, 180], f: c => { rail(c, 0); pole(c, ...bp(-.16, 0, brZ(-.16))); pole(c, ...bp(1.16, 0, brZ(1.16))); } };

// ---------- 底圖：絹、河、岸、路、田 ----------
const roadPts = [[13460, 640], [13000, 610], [12600, 650], [12300, 635], [11900, 555], [11400, 470], [10900, 438], [10300, 448], [9500, 444], [8700, 436], [8000, 422], [7650, 380], [7301, 337]];
const cityPts = [[5789, 799], [5500, 800], [5000, 742], [4500, 706], [4080, 700], [3600, 710], [3000, 726], [2200, 730], [1400, 728], [470, 726]];
const nearPts = [[11290, 1090], [10900, 1030], [10300, 958], [9300, 918], [8200, 906], [7150, 900], [6500, 884], [6100, 874], [5789, 830]];
function roadBand(c, pts, w, x0, x1) { const f = spline(pts.slice().sort((a, b) => a[0] - b[0])), a = Math.max(x0 - 60, Math.min(...pts.map(p => p[0]))), b = Math.min(x1 + 60, Math.max(...pts.map(p => p[0]))); if (a >= b) return; const U = [], D = []; for (let x = a; x <= b + 20; x += 24) { const q = Math.min(x, b), n = Math.sin(q * .021) * 5 + Math.sin(q * .057) * 3, ww = typeof w === 'function' ? w(q) : w; U.push([q, f(q) - ww + n]); D.push([q, f(q) + ww * 1.05 - n]); } c.beginPath(); curve(c, U); for (const q of D.slice().reverse()) c.lineTo(...q); c.closePath(); c.fillStyle = 'rgba(232,216,176,.55)'; c.fill(); line(c, U, 1.2, 'rgba(70,52,32,.35)'); line(c, D, 1.2, 'rgba(70,52,32,.35)'); }
function ground(c, x0, x1) { // 畫 x0..x1 的底圖
  c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip();
  c.fillStyle = '#d2ba8a'; c.fillRect(x0, 0, x1 - x0, H);
  const cell = 220; for (let i = Math.floor(x0 / cell) - 2; i <= x1 / cell + 2; i++) { const r = RNG(i * 7919 + 13); for (let k = 0; k < 5; k++) wash(c, (i + r()) * cell, r() * H, 140 + r() * 230, 90 + r() * 170, r() < .55 ? '120,88,48' : '240,224,184', .05 + r() * .1, r() * 3); }
  // 遠山淡影
  if (x1 > 10600) for (const [mx, my, mw, mh] of [[13100, 230, 420, 120], [12500, 215, 520, 150], [11800, 205, 460, 110], [11100, 190, 500, 90]]) wash(c, mx, my, mw, mh, '96,98,80', .26);
  // 街
  if (x0 < 5900) roadBand(c, cityPts, x => x < 3900 ? 112 : x < 4500 ? 74 : 86, x0, x1);
  if (x1 > 7200) roadBand(c, roadPts, x => x > 11200 ? 46 : 38, x0, x1); if (x1 > 5700) roadBand(c, nearPts, 36, x0, x1);
  // 田
  if (x1 > 11900) { for (const F of [[12560, 700, 780, 150, -.06], [12950, 180, 480, 80, .05], [12420, 880, 560, 130, -.05]]) { const [fx, fy, fw, fh, k] = F; c.save(); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + fw, fy + fw * k); c.lineTo(fx + fw - 90, fy + fh + fw * k); c.lineTo(fx - 90, fy + fh); c.closePath(); c.fillStyle = 'rgba(134,142,92,.17)'; c.fill(); c.clip(); const r = RNG(fx); for (let v = 0; v < fh; v += 11) { const q = []; for (let u = -90; u <= fw; u += 50) q.push([fx + u, fy + v + u * k + (r() - .5) * 3]); line(c, q, 1.1, 'rgba(76,66,38,.42)'); } for (let i = 0; i < fw * fh / 330; i++) { const u = r() * fw - 60, v = r() * fh; seg(c, fx + u, fy + v + u * k, fx + u + 2, fy + v + u * k - 6, 1.2, 'rgba(96,112,62,.65)'); } c.restore(); } }
  // 小溪
  if (x1 > 12300 && x0 < 12800) { const e = [[12668, 440], [12630, 480], [12560, 550], [12520, 650], [12470, 780], [12380, 900], [12260, 1010]]; const L = e.map(p => [p[0] - 24, p[1]]), R2 = e.map(p => [p[0] + 26, p[1] + 4]); c.beginPath(); curve(c, L); for (const q of R2.slice().reverse()) c.lineTo(...q); c.closePath(); c.fillStyle = '#ada37a'; c.fill(); brush(c, L, 5, INK, RNG(2), .7); brush(c, R2, 5, INK, RNG(3), .7); poly(c, [[12462, 612], [12596, 604], [12590, 694], [12450, 700]], '#b99159', INK, 2); for (let i = 1; i < 9; i++) seg(c, 12462 + i * 15, 611 - i * .9, 12450 + i * 15.5, 700 - i * .7, 1.4, 'rgba(47,38,28,.6)'); }
  // 河
  if (x1 > 4400 && x0 < 12300) {
    const T = [], B = []; for (let x = 5250; x <= 12260; x += 30) T.push([x, bankT(x) + Math.sin(x * .03) * 4 + Math.sin(x * .011) * 5]); for (let x = 4450; x <= 11300; x += 30) B.push([x, bankB(x) + Math.sin(x * .027) * 4 + Math.sin(x * .013 + 2) * 5]);
    c.beginPath(); curve(c, T); c.lineTo(11300, 1080); for (const q of B.slice().reverse()) c.lineTo(...q); c.closePath(); const g = c.createLinearGradient(0, 380, 0, 900); g.addColorStop(0, '#b0a97f'); g.addColorStop(.5, '#bdb186'); g.addColorStop(1, '#a39f79'); c.fillStyle = g; c.fill();
    c.save(); c.clip(); line(c, T, 46, 'rgba(70,72,50,.17)'); line(c, B, 40, 'rgba(70,72,50,.12)'); wash(c, 6540, 600, 420, 130, '46,44,30', .5, -.28); wash(c, 5300, 60, 700, 330, '214,192,146', .95); c.restore();
    const sub = (A, dy, s) => { const q = A.filter(p => p[0] > x0 - 200 && p[0] < x1 + 200); if (q.length < 3) return; const r = RNG(Math.round(x0) + s); line(c, q, 4.4, INK); line(c, q.map(p => [p[0], p[1] + dy * 7 + (Math.sin(p[0] * .07)) * 2]), 1.6, 'rgba(47,38,28,.55)'); for (const p of q) { const rr = RNG(p[0] * 3 + s); for (let k = 0; k < 7; k++) { const X = p[0] + rr() * 30, Y = p[1] + dy * (rr() * 26); line(c, [[X, Y], [X + 4, Y + 5], [X + 2 + rr() * 9, Y + 9 + rr() * 5]], 1.2, `rgba(47,38,28,${.2 + rr() * .3})`); } if (rr() < .5) for (let k = 0; k < 6; k++) { const X = p[0] + rr() * 26, Y = p[1] - dy * (6 + rr() * 8); line(c, [[X, Y], [X + (rr() - .5) * 8, Y - 8], [X + (rr() - .5) * 16, Y - 13 - rr() * 8]], 1.3, '#66703f'); } } };
    sub(T, 1, 1); sub(B, -1, 2);
  }
  // 草與苔點
  for (let i = Math.floor(x0 / 90) - 1; i <= x1 / 90 + 1; i++) { const r = RNG(i * 331 + 7); for (let k = 0; k < 5; k++) { const x = (i + r()) * 90, y = 230 + r() * 760; if (x > 4400 && y > bankT(x) - 14 && y < bankB(x) + 14) continue; if (x > 12200 && x < 12740) continue; if (x < 5800 && y > 600 && y < 850) continue; if (x < 3950 && r() < .7) continue; for (let m = 0; m < 5; m++) line(c, [[x + m * 3, y], [x + m * 3 + (r() - .5) * 6, y - 6], [x + m * 3 + (r() - .5) * 13, y - 10 - r() * 6]], 1.1, 'rgba(92,100,58,.7)'); if (r() < .5) for (let m = 0; m < 4; m++) oval(c, x + 20 + r() * 26, y + r() * 9, 2.6, 1.3, 0, 'rgba(47,38,28,.35)'); } }
  // 上緣留霧、下緣壓暗
  { const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, 'rgba(218,198,154,.9)'); g.addColorStop(1, 'rgba(218,198,154,0)'); c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, 300); }
  c.restore();
}
function silk(c, n) { // 絹紋，疊在最上層
  const r = RNG(5); c.clearRect(0, 0, n, n); for (let y = 0; y < n; y += 3) { c.fillStyle = `rgba(70,48,22,${.03 + r() * .06})`; c.fillRect(0, y, n, 1); } for (let x = 0; x < n; x += 3) { c.fillStyle = `rgba(250,236,200,${.02 + r() * .06})`; c.fillRect(x, 0, 1, n); }
  for (let i = 0; i < n * 1.4; i++) { c.fillStyle = r() < .5 ? 'rgba(60,40,18,.13)' : 'rgba(255,244,214,.13)'; c.fillRect(r() * n, r() * n, 1 + r() * 7, 1); }
}

// 引首（右端題名）與拖尾（左端說明）
function endPapers(c, a, b) {
  if (b > X1) { const x = X1, w = W - X1; c.fillStyle = '#28474a'; c.fillRect(x, 0, w, H); damask(c, x, w, 'rgba(150,186,176,.13)'); c.fillStyle = '#b08d4c'; c.fillRect(x, 0, 7, H); c.fillStyle = '#d9c391'; c.fillRect(x + 7, 0, 15, H);
    const X = x + 132, Y = 96, w2 = 250, h2 = 808; c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X + 7, Y + 9, w2, h2); c.fillStyle = '#e5d3a5'; c.fillRect(X, Y, w2, h2); c.strokeStyle = '#8a6b38'; c.lineWidth = 2.5; c.strokeRect(X + 9, Y + 9, w2 - 18, h2 - 18);
    vtext(c, '清明上河圖', X + 148, Y + 50, 118, '#2b2118'); vtext(c, '依張擇端原作場景重繪', X + 48, Y + 58, 29, '#5c4730'); seal(c, X + 26, Y + h2 - 92, 46, '動卷'); }
  if (a < X0) { c.fillStyle = '#28474a'; c.fillRect(0, 0, X0, H); damask(c, 0, X0, 'rgba(150,186,176,.13)'); c.fillStyle = '#e2d0a2'; c.fillRect(70, 0, X0 - 70, H); c.fillStyle = '#d9c391'; c.fillRect(X0 - 22, 0, 15, H); c.fillStyle = '#b08d4c'; c.fillRect(X0 - 7, 0, 7, H);
    const T = ['清明上河圖　北宋　張擇端', '絹本設色　縱二四‧八公分', '橫五二八‧七公分', '北京故宮博物院藏', '', '此卷依原作場景', '以程式重新繪製', '並非原作影像']; T.forEach((s, i) => vtext(c, s, X0 - 78 - i * 46, 120, 30, i < 4 ? '#2b2118' : '#6b4a2e')); seal(c, X0 - 78 - 7 * 46 - 25, 400, 50, '動卷'); }
}
function damask(c, x, w, col) { c.save(); c.beginPath(); c.rect(x, 0, w, H); c.clip(); c.strokeStyle = col; c.lineWidth = 2; for (let j = 0; j < 19; j++) for (let i = -1; i < w / 56 + 1; i++) { const X = x + i * 56 + (j % 2) * 28, Y = j * 56; c.beginPath(); c.arc(X, Y, 20, 0, TAU); c.moveTo(X + 11, Y); c.arc(X, Y, 11, 0, TAU); c.moveTo(X - 20, Y); c.lineTo(X - 34, Y + 14); c.moveTo(X + 20, Y); c.lineTo(X + 34, Y + 14); c.stroke(); } c.restore(); }
function seal(c, x, y, s, t) { c.fillStyle = '#a8321f'; c.fillRect(x, y, s, s); c.strokeStyle = '#ead9ae'; c.lineWidth = 1.6; c.strokeRect(x + 3.5, y + 3.5, s - 7, s - 7); vtext(c, t[0], x + s * .5, y + s * .11, s * .39, '#ead9ae'); vtext(c, t[1], x + s * .5, y + s * .5, s * .39, '#ead9ae'); }
