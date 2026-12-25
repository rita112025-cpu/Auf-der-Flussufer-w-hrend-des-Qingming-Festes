// ===== 會動的東西 =====
// ---------- 大路：郊外 → 遠岸 → 虹橋 → 城門 → 街市 ----------
const sortX = p => p.slice().sort((a, b) => a[0] - b[0]);
const fRoad = spline(sortX(roadPts)), fCity = spline(sortX(cityPts)), fNear = spline(sortX(nearPts));
function buildRoute(list) { let d = 0; const o = []; for (let i = 0; i < list.length; i++) { if (i) d += Math.hypot(list[i].x - list[i - 1].x, list[i].y - list[i - 1].y); o.push(Object.assign({ d }, list[i])); } o.len = d; return o; }
function cityW(x) { const g = Math.abs(x - GT.x); return x < GT.x ? lerp(15, 54, smooth((g - 60) / 420)) : lerp(15, 44, smooth((g - 60) / 420)); }
const main = [], near = [];
for (let x = 13460; x > 7301; x -= 10) main.push({ x, y: fRoad(x), w: x > 11200 ? 34 : 24, k: clamp(1 - (x - 7301) / 260, 0, 1) });
for (let i = 0; i <= 70; i++) { const t = lerp(1.2, -.2, i / 70), q = brP(t, .5); main.push({ x: q[0], y: q[1], t }); }
for (let x = 5779; x >= 470; x -= 10) main.push({ x, y: fCity(x), w: cityW(x), k: clamp(1 - (5789 - x) / 260, 0, 1) });
for (let x = 11290; x > 5789; x -= 10) near.push({ x, y: fNear(x), w: 20, k: 0 });
for (let x = 5789; x >= 470; x -= 10) near.push({ x, y: lerp(fNear(5789), fCity(x), smooth((5789 - x) / 700)), w: cityW(x), k: 0 });
const R1 = buildRoute(main), R2 = buildRoute(near);
const CAM = buildRoute([[3240, 1120], [3330, 960], [3420, 850], [3560, 765], [3760, 716], [3920, 702], [4080, 700], [4300, 702], [4560, 726], [4800, 790], [4960, 880], [5030, 1000], [5050, 1130]].reduce((o, p, i, a) => { if (i) { const q = a[i - 1]; for (let k = 1; k <= 12; k++) o.push({ x: lerp(q[0], p[0], k / 12), y: lerp(q[1], p[1], k / 12), w: 0, k: 0 }); } return o; }, []));
function routeAt(R, s, lane) { // 二分找位置
  let a = 0, b = R.length - 1; if (s <= 0) b = 1; else if (s >= R.len) a = b - 1; else while (b - a > 1) { const m = (a + b) >> 1; if (R[m].d < s) a = m; else b = m; }
  const p = R[a], q = R[b], f = clamp((s - p.d) / (q.d - p.d || 1), 0, 1);
  if (p.t != null && q.t != null) { const t = lerp(p.t, q.t, f), sd = .5 - lane * .32, z = brP(t, sd), g = brP(t, sd, 0), e = brP(t - .01, sd), h = brP(t + .01, sd); return { x: z[0], y: z[1], gy: g[1], br: 1, ang: Math.atan2(h[1] - e[1], h[0] - e[0]) }; }
  const w = lerp(p.w || 24, q.w || 24, f), k = lerp(p.k || 0, q.k || 0, f);
  return { x: lerp(p.x, q.x, f) + 48 * lane * k, y: lerp(p.y, q.y, f) + lane * lerp(w, 24, k), ang: 0 };
}

const ACT = []; // 每個：{at(t)->{x,y,...}|null, draw(c,p,t), r(半寬)}
const pick = (r, a) => a[Math.floor(r() * a.length)];
function randomPerson(r) {
  const k = r(), col = pick(r, CLOTH);
  if (k < .16) return { pose: 'pole', hat: pick(r, ['straw', 'wrap']), col, load: pick(r, ['box', 'green', 'basket']) };
  if (k < .30) return { long: 1, hat: 'fan', beard: 1, col: pick(r, ['#d9c9a0', '#7f8f94', '#8f9a86', '#ddcfaa']), stick: r() < .3 };
  if (k < .46) return { long: 1, hat: 'bun', col: pick(r, ['#b5765c', '#7f9690', '#c9a26a', '#a8706a']), skirt: pick(r, ['#d8c79f', '#8d5a48', '#6f7f78', '#b89a6a']) };
  if (k < .52) return { hat: 'futou', umb: pick(r, ['#a4532f', '#7d8f7a', '#c8b584']), col };
  if (k < .62) return { hat: 'wrap', pack: pick(r, ['#8c5b3c', '#7f8a70', '#b89a63']), col };
  if (k < .68) return { long: 1, hat: 'wrap', hatCol: '#d9b98a', col: '#9a8f7c', stick: 1 };
  if (k < .76) return { hat: 'straw', col };
  return { hat: pick(r, ['futou', 'wrap', 'futou']), col, beard: r() < .4, long: r() < .35 };
}
const mover = (R, s0, v, lane, dir, r, draw, len) => ACT.push({ r, draw, at: t => { const L = R.len; let s = (s0 + v * t) % L; if (dir > 0) s = L - s; const p = routeAt(R, s, lane); p.dir = dir; p.ph = (s0 + v * t) * TAU / (len || 56); return p; } });
const tilt = (c, p, f) => { if (!p.br) return f(p.x, p.y); c.save(); c.translate(p.x, p.y); c.rotate(p.ang * .62); f(0, 0); c.restore(); };
function fillLane(R, seed, lane, dir, v, gapMin, gapMax, heavy) {
  const r = RNG(seed); let s = r() * 90;
  const put = (half, draw, len) => { s += half; mover(R, s, v, lane, dir, half + 60, draw, len); s += half + gapMin + r() * (gapMax - gapMin); };
  while (s < R.len - 260) {
    const k = r();
    if (heavy && k < .07) put(150, (c, p) => tilt(c, p, (x, y) => oxcart(c, { x, y, dir: p.dir, phase: p.ph })), 60);
    else if (heavy && k < .13) { const w = r() < .5; put(110, (c, p) => sedan(c, { x: p.x, y: p.y, dir: p.dir, phase: p.ph, willow: w, ang: p.ang })); }
    else if (heavy && k < .21) { const o = randomPerson(r); put(70, (c, p) => tilt(c, p, (x, y) => barrow(c, { x, y, dir: p.dir, phase: p.ph, col: o.col }))); }
    else if (heavy && k < .30) { const kind = r() < .6 ? 'horse' : 'donkey', o = { col: pick(r, ['#7f8f94', '#d9c9a0', '#a4705a']), beard: r() < .6, hat: pick(r, ['futou', 'fan']) }; put(55, (c, p) => tilt(c, p, (x, y) => beast(c, kind, { x, y, dir: p.dir, phase: p.ph, rider: o })), 62); }
    else { const o = randomPerson(r), s1 = .94 + r() * .1; put(20, (c, p) => person(c, Object.assign({ x: p.x, y: p.y, dir: p.dir, phase: p.ph, s: s1 }, o))); if (r() < .3) { s -= gapMin * .7; if (r() < .4) put(14, (c, p) => person(c, { x: p.x, y: p.y, dir: p.dir, phase: p.ph * 1.5, s: .64, hat: 'kid', col: '#c98f6a' })); else { const o2 = randomPerson(r); put(20, (c, p) => person(c, Object.assign({ x: p.x, y: p.y, dir: p.dir, phase: p.ph + 1, s: s1 }, o2, o2.pose ? { pose: 'walk' } : {}))); } } }
  }
}
fillLane(R1, 101, -.85, -1, 33, 60, 250, 1); fillLane(R1, 202, -.3, 1, 40, 80, 330, 0); fillLane(R1, 303, .3, -1, 42, 80, 330, 0); fillLane(R1, 404, .9, 1, 34, 70, 280, 1);
fillLane(R2, 505, -.6, -1, 36, 130, 420, 0); fillLane(R2, 606, .7, 1, 32, 150, 520, 1);
// 卷首馱炭的驢隊
for (let i = 0; i < 5; i++) mover(R1, 330 - i * 118 + 40, 26, .15, -1, 80, (c, p) => tilt(c, p, (x, y) => beast(c, 'donkey', { x, y, dir: p.dir, phase: p.ph + i, load: 'charcoal' })), 52);
mover(R1, 455, 26, .5, -1, 40, (c, p) => person(c, { x: p.x, y: p.y, dir: -1, phase: p.ph, hat: 'kid', col: '#b59a6d', stick: 1, s: .86 }), 50); mover(R1, -250 + R1.len, 26, .3, -1, 40, (c, p) => person(c, { x: p.x, y: p.y, dir: -1, phase: p.ph, hat: 'straw', col: '#8f9a86', stick: 1 }), 54);
// 駱駝隊穿過城門
for (let g = 0; g < 2; g++) for (let i = 0; i < 5; i++) mover(CAM, g * CAM.len / 2 + CAM.len * .62 - i * 150 - (i ? 0 : -20) + CAM.len, 30, 0, -1, 130, i ? (c, p) => camel(c, { x: p.x, y: p.y, dir: 1, phase: p.ph + i * 1.7, load: 1, col: ['#b98f58', '#c29a63', '#ab8350', '#b98f58'][i - 1] }) : (c, p) => person(c, { x: p.x, y: p.y, dir: 1, phase: p.ph * 1.6, hat: 'foreign', col: '#8d5a48', long: 1, beard: 1, stick: 1 }), 92);

// ---------- 停著做事的人 ----------
const still = (x, y, o, k) => { const r = RNG(Math.round(x * 7 + y)), ph = r() * 9, sp = .9 + r() * .8; ACT.push({ r: 60, at: () => ({ x, y }), draw: (c, p, t) => person(c, Object.assign({ x, y, phase: ph + t * sp, col: CLOTH[Math.floor(r.v || (r.v = 1 + ph * 1.1)) % 10], pose: 'stand' }, o)) }); };
const thing = (x, y, r, f) => ACT.push({ r, at: () => ({ x, y }), draw: (c, p, t) => { c.save(); c.translate(x, y); f(c, t); c.restore(); } });
function eaters(x, y, seed) { const r = RNG(seed || x); thing(x, y, 90, (c, t) => { bench(c, -44, 0, 34); bench(c, 46, 0, 34); person(c, { x: -44, y: 0, pose: 'sit', dir: 1, phase: t * 1.3 + x, col: CLOTH[x % 10 | 0], hat: 'futou', beard: x % 3 < 1 }); person(c, { x: 48, y: 0, pose: 'sit', dir: -1, phase: t * 1.1 + 2, col: CLOTH[(x + 3) % 10 | 0], hat: x % 2 < 1 ? 'fan' : 'wrap', long: 1 }); table(c, 0, 4, 50); }); }
// 街邊飯桌
for (const [x, y] of [[8740, 398], [8880, 398], [9590, 398], [11900, 452], [12010, 452], [5280, 670], [5400, 668], [2800, 630], [2930, 630], [3260, 620], [700, 610], [830, 612]]) eaters(x, y);
// 店夥計與客人
{ const r = RNG(77); for (const [x, y] of [[10660, 402], [10020, 408], [9210, 406], [8400, 398], [8050, 388], [5650, 716], [4990, 636], [1180, 620], [2060, 622], [2330, 618], [1470, 616], [3400, 622], [7650, 330]]) { still(x, y, Object.assign(randomPerson(r), { pose: 'talk', dir: 1, umb: 0, pack: 0, load: 0 })); still(x + 44, y + 3, Object.assign(randomPerson(r), { pose: 'stand', dir: -1, umb: 0, load: 0 })); } }
for (const [x, y, d] of [[1500, 652, 1], [2130, 660, -1], [1180, 860, 1], [2420, 864, -1], [4400, 844, 1], [5700, 897, 1], [5300, 700, -1]]) { still(x - 62 * d, y + 6, { pose: 'talk', dir: d, hat: 'straw', col: '#a98663' }); still(x + 76 * d, y + 12, { pose: 'stand', dir: -d, long: 1, hat: 'bun', col: '#7f9690', skirt: '#d8c79f' }); }
// 說書人與聽眾
still(1815, 640, { pose: 'talk', dir: -1, long: 1, beard: 1, hat: 'fan', col: '#7f8f94' }); thing(1780, 636, 60, c => table(c, 0, 0, 40, 0));
for (const [x, y, d, o] of [[1700, 636, 1, { hat: 'wrap' }], [1712, 662, 1, { long: 1, hat: 'futou' }], [1748, 676, 1, { hat: 'straw' }], [1786, 682, 1, { hat: 'kid', s: .66, col: '#c98f6a' }], [1822, 682, -1, { long: 1, hat: 'bun', col: '#b5765c', skirt: '#d8c79f' }], [1862, 674, -1, { hat: 'futou', long: 1 }], [1890, 654, -1, { hat: 'wrap' }]]) still(x, y, Object.assign({ dir: d }, o));
// 井邊
still(1602, 806, { pose: 'push', dir: 1, hat: 'wrap', col: '#a98663', lean: .1 }); still(1722, 812, { pose: 'stand', dir: -1, hat: 'bun', col: '#7f9690', skirt: '#b89a6a', long: 1 });
// 城門外：等生意的牛車、修車人
ACT.push({ r: 200, at: () => ({ x: 4640, y: 868 }), draw: (c, p, t) => { beast(c, 'donkey', { x: 4760, y: 866, dir: 1, phase: t * .8, moving: false }); beast(c, 'ox', { x: 4620, y: 880, dir: -1, phase: t * .6, moving: false }); } });
still(4540, 884, { pose: 'sit', dir: 1, hat: 'straw' });
// 橋上看熱鬧的人：船近時揮手
const crowd = []; { const r = RNG(31); for (let i = 0; i < 17; i++) { const s = i < 13 ? .1 : .9, t0 = i < 13 ? .24 + i * .045 : .32 + (i - 13) * .1; crowd.push({ t: t0 + (r() - .5) * .012, s, o: Object.assign(randomPerson(r), { pose: 'stand', umb: 0, pack: 0, load: 0, stick: 0 }), ph: r() * 9, d: r() < .75 ? 1 : -1 }); } }
for (const q of crowd) ACT.push({ r: 60, at: () => { const z = brP(q.t, q.s), g = brP(q.t, q.s, 0); return { x: z[0], y: z[1], gy: g[1], br: 1 }; }, draw: (c, p, t) => person(c, Object.assign({}, q.o, { x: p.x, y: p.y, dir: q.s < .5 ? (heroNear > .2 ? 1 : q.d) : -1, phase: q.ph + t * (1 + heroNear * 2), pose: heroNear > .25 && q.ph > 3 ? (q.ph > 5.5 ? 'wave' : 'talk') : 'stand' })) });
for (const [t0, col] of [[.9, '#c8b584'], [.06, '#b7694a']]) ACT.push({ r: 100, at: () => { const z = brP(t0, .9), g = brP(t0, .9, 0); return { x: z[0], y: z[1], gy: g[1], br: 1 }; }, draw: (c, p) => { c.save(); c.translate(p.x, p.y); c.scale(.8, .8); KIND['st#c8b584'].f(c); c.restore(); } });

// ---------- 船 ----------
let heroNear = 0;
const RIV = buildRoute((() => { const f = spline([[4950, -190], [5150, -20], [5450, 170], [5800, 350], [6200, 505], [6620, 612], [7100, 676], [7800, 700], [9000, 704], [10000, 716], [10700, 800], [11200, 940], [11700, 1190]]), o = []; for (let x = 11700; x >= 4960; x -= 20) o.push({ x, y: f(x), w: 0, k: 0 }); return o; })());
function rivAt(s, off) { const p = routeAt(RIV, s, 0), a = routeAt(RIV, s - 60, 0), b = routeAt(RIV, s + 60, 0); const k = (b.y - a.y) / (b.x - a.x || -1); return { x: p.x, y: p.y + (off || 0), k }; }
KIND.boatA = { b: [-370, -190, 380, 60], f: c => { hull(c, 640, { h: 50, wd: 38, seed: 3 }); deckHouse(c, -130, 330, -58, 72); } };
KIND.boatB = { b: [-340, -210, 350, 60], f: c => { hull(c, 580, { h: 48, wd: 34, seed: 5 }); matCabin(c, -110, 300, -54, 96); } };
KIND.boatC = { b: [-150, -90, 160, 40], f: c => { hull(c, 230, { h: 20, wd: 20, seed: 6 }); matCabin(c, -6, 74, -20, 52); } };
KIND.boatD = { b: [-340, -170, 350, 60], f: c => { hull(c, 560, { h: 50, wd: 36, seed: 8 }); const r = RNG(4); for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j * 2; i++) { const x = -90 + j * 26 + i * 26 + r() * 5, y = -62 - j * 17; blob(c, [[x - 15, y + 7], [x - 13, y - 9], [x + 13, y - 10], [x + 16, y + 6], [x, y + 11]], ['#cbb487', '#bfa676', '#d3bf92'][(i + j) % 3], INK, 1.4); } matCabin(c, 130, 96, -56, 84); } };
const LOOP = RIV.len / 46;
function boat(c, p, t, kind, o, spr) {
  const bob = Math.sin(t * 1.1 + o.ph) * 2.2; c.save(); c.translate(p.x, p.y + bob); c.transform(1, clamp(p.k * .55, -.1, .34), 0, 1, 0, 0); if (p.sc) c.scale(p.sc, p.sc); if (o.flip) c.scale(-1, 1); c.globalAlpha *= p.a == null ? 1 : p.a;
  const m = o.mast; let tip;
  spr('boat' + kind);
  const P = (x, y, q) => person(c, Object.assign({ x, y, phase: t * 1.6 + x }, q));
  if (kind === 'A' || kind === 'B') {
    const L = kind === 'A' ? 640 : 580, ty = kind === 'A' ? -158 : -152;
    P(-L * .43, -74, { pose: 'brace', dir: -1, hat: 'wrap', col: '#a98663' }); c.save(); const q = Math.sin(t * .9) * 10; seg(c, -L * .43 - 10, -150, -L * .43 - 62 + q, 30, 5, INK); seg(c, -L * .43 - 10, -150, -L * .43 - 62 + q, 30, 2.6, '#b48c50'); c.restore();
    P(-L * .34, -66, { pose: m > .1 && m < .95 ? 'wave' : 'stand', dir: 1, hat: 'futou', col: '#8f9a86' });
    for (const [i, x] of [[0, .02], [1, .2]]) P(L * x, ty + 2, { pose: m > .05 && m < .95 ? (i ? 'pull' : 'wave') : 'stand', dir: i ? 1 : -1, hat: i ? 'straw' : 'wrap', col: i ? '#7f8f94' : '#c2a27a', s: .92 });
    P(L * .4, -72, { pose: 'row', dir: 1, hat: 'straw', col: '#b59a6d', phase: t * 1.4 }); const sw = Math.sin(t * 1.4) * 9; seg(c, L * .4 + 18, -112, L * .58, 22 + sw, 6, INK); seg(c, L * .4 + 18, -112, L * .58, 22 + sw, 3.4, '#9a713f');
    tip = mast(c, -L * .24, -58, 270, m); const st = [[-L * .47, -76], [L * .36, -74]]; for (const s of st) seg(c, tip[0], tip[1], s[0], s[1], 1.3, 'rgba(47,38,28,.8)');
  } else if (kind === 'C') { P(74, -24, { pose: 'row', dir: 1, hat: 'straw', col: '#a98663', phase: t * 2, s: .92 }); const sw = Math.sin(t * 2) * 10; seg(c, 92, -62, 142, 18 + sw, 4.6, INK); seg(c, 92, -62, 142, 18 + sw, 2.4, '#b48c50'); P(-66, -24, { pose: 'sit', dir: -1, hat: 'fan', long: 1, col: '#d9c9a0', s: .92 }); }
  else { P(-200, -66, { pose: 'stand', dir: 1, hat: 'wrap' }); P(-130, -62, { pose: 'talk', dir: -1, hat: 'straw', col: '#8f9a86' }); tip = mast(c, -170, -58, 250, 0); seg(c, tip[0], tip[1], -260, -76, 1.2); seg(c, tip[0], tip[1], 250, -76, 1.2); }
  // 船邊水紋
  c.strokeStyle = 'rgba(238,226,190,.55)'; c.lineWidth = 2; const L2 = kind === 'C' ? 100 : 270; c.beginPath(); for (let i = 0; i < 5; i++) { const x = -L2 + i * L2 / 2.3 + Math.sin(t + i) * 8; c.moveTo(x, 10 + (i % 2) * 6); c.quadraticCurveTo(x + 26, 16 + (i % 2) * 6, x + 60, 9 + (i % 2) * 6); } c.stroke();
  c.restore(); return tip && [p.x + (o.flip ? -tip[0] : tip[0]), p.y + tip[1] + tip[0] * clamp(p.k * .55, -.1, .34)];
}
const BOATS = [];
for (let i = 0; i < 3; i++) BOATS.push({ i, kind: i === 1 ? 'B' : 'A', r: 420, ph: i * 2, tow: i !== 0,
  at(t) { const s = ((t / LOOP + i / 3 + .245) % 1) * RIV.len, p = rivAt(s); p.s = s; p.mast = p.x > 7000 ? smooth((8150 - p.x) / 800) : smooth((p.x - 5500) / 400); p.sc = lerp(.72, 1, smooth((p.x - 5200) / 1100)); p.a = smooth((p.x - 5160) / 420); return p; } });
for (let i = 0; i < 3; i++) BOATS.push({ i, kind: 'C', r: 170, ph: i * 3, flip: 1,
  at(t) { const s = RIV.len - ((t / LOOP * .9 + i / 3 + .1) % 1) * RIV.len, p = rivAt(s); const o = smooth((p.x - 6700) / 900); p.y += lerp(16, i === 1 ? 104 : 88, o); p.sc = lerp(.8, 1, smooth((p.x - 5200) / 1100)); p.a = smooth((p.x - 5160) / 420); return p; } });
for (const [x, y, kind, f] of [[8420, 566, 'D', 0], [9330, 572, 'B', 0], [10240, 588, 'D', 1], [7560, 556, 'B', 1], [9900, 884, 'D', 0], [8020, 868, 'C', 1]]) BOATS.push({ kind, r: 420, ph: x, flip: f, moor: 1, at: () => ({ x, y, k: 0, mast: 0, s: 0 }) });
// 卸貨的腳夫
for (const [x, y] of [[8420, 480], [10180, 512]]) for (let i = 0; i < 4; i++) ACT.push({ r: 40, at: t => { const q = ((t * .045 + i / 4) % 1), up = q < .5, f = up ? q * 2 : 2 - q * 2; return { x: x + lerp(-40, 150, f), y: lerp(y + 14, y - 46, f), dir: up ? 1 : -1, ph: t * 5 + i, up }; }, draw: (c, p) => person(c, { x: p.x, y: p.y, dir: p.dir, phase: p.ph, hat: 'wrap', col: CLOTH[i + 1], pack: p.up ? '#cbb487' : 0, lean: p.up ? .28 : .04 }) });
// 縴夫
for (const b of BOATS) if (b.tow) for (let g = 0; g < 2; g++) for (let i = 0; i < 5; i++) ACT.push({ r: 50, rope: i === 4 && g === 0 ? b : null, at: t => { const u = (t / LOOP + b.i / 3 + .245), age = (u % 1 + g) * LOOP, s = age * 46 - i * 44 + 90; if (s < 0 || s > R2.len) return null; const p = routeAt(R2, s, -1.1); p.pull = p.x > 7300 && !g; p.ph = s * TAU / 50; return p; }, draw: (c, p) => person(c, { x: p.x, y: p.y, dir: -1, phase: p.ph + i * .4, pose: p.pull ? 'pull' : 'walk', hat: i % 2 ? 'wrap' : 'straw', col: CLOTH[(i * 3 + 2) % 10] }) });

// ---------- 旗、煙、鳥、水 ----------
function flag(x, y, txt, col, len) { ACT.push({ r: 90, at: () => ({ x, y }), draw: (c, p, t) => { seg(c, x, y, x, y - 250, 5.5, INK); seg(c, x, y, x, y - 250, 3, '#9a713f'); const n = 9, L = [], R = [], w = 40; for (let i = 0; i <= n; i++) { const f = i / n, o = Math.sin(t * 2.4 - f * 4 + x) * 9 * f; L.push([x + 5 + o, y - 246 + f * len]); R.push([x + 5 + w + o * 1.15, y - 242 + f * len + Math.sin(t * 2.4 + x) * 2]); } poly(c, [...L, ...R.reverse()], col, INK, 1.6); const o = Math.sin(t * 2.4 - 2 + x) * 4; vtext(c, txt, x + 5 + w / 2 + o, y - 246 + len * .5 - txt.length * 14, 28, '#ece1c4'); } }); }
flag(5160, 668, '酒', '#5f7f78', 120); flag(8640, 400, '酒', '#5f7f78', 110); flag(2520, 640, '酒', '#5f7f78', 130); flag(3140, 622, '酒', '#8d4a34', 110); flag(9480, 402, '茶', '#8d4a34', 100);
const SMOKE = [[9720, 270], [11990, 300], [5420, 500], [2150, 420], [8900, 230], [12950, 330]];
function smoke(c, x, y, t, puff) { for (let i = 0; i < 7; i++) { const f = ((t * .09 + i / 7) % 1), s = 26 + f * 96; c.globalAlpha = Math.sin(Math.PI * f) * .5; c.drawImage(puff, x + Math.sin(f * 5 + x) * 16 + f * 60 - s / 2, y - f * 190 - s / 2, s, s); } c.globalAlpha = 1; }
function birds(c, t, a, b) { c.strokeStyle = 'rgba(47,38,28,.75)'; for (const [x0, y0, n, v] of [[12600, 110, 7, 26], [9400, 70, 6, 30], [4000, 60, 7, 24]]) { const X = x0 + 900 - (t * v + x0) % 1900; if (X < a - 200 || X > b + 200) continue; for (let i = 0; i < n; i++) { const x = X + (i % 2 ? 1 : -1) * 0 + i * 30, y = y0 + Math.abs(i - n * .4) * 13 + Math.sin(t + i) * 4, w = Math.sin(t * 5 + i * 1.3) * 5; c.lineWidth = 2.1; c.beginPath(); c.moveTo(x - 11, y - w); c.quadraticCurveTo(x - 4, y - 3, x, y); c.quadraticCurveTo(x + 4, y - 3, x + 11, y - w); c.stroke(); } } }
const hsh = (a, b) => { let h = Math.imul(a + 374761, 668265263) ^ Math.imul(b + 1274126, 1597334677); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function water(c, t, a, b) { // 水往右流（下游），船逆流而上
  if (b < 5250 || a > 12250) return; const sp = 104, sh = t * 15; c.beginPath();
  for (let row = 1; row < 15; row++) { const f0 = row / 15; for (let i = Math.floor((Math.max(a, 5300) - sh) / sp) - 1; i <= (Math.min(b, 12250) - sh) / sp; i++) { const h1 = hsh(i, row), h2 = hsh(i + 999, row * 3); if (h1 < .16) continue; const x = i * sp + sh + h1 * 70 + (row % 2) * 40, T = bankT(x), B = Math.min(1040, x > 11300 ? 1100 : bankB(x)); if (B - T < 70) continue; const y = lerp(T + 16, B - 12, f0 + (h2 - .5) * .05); const k = x < 7400 ? (bankT(x + 20) - bankT(x - 20)) / 40 : (bankT(x + 20) - bankT(x - 20)) / 40 * (1 - f0) + (bankB(x + 20) - bankB(x - 20)) / 40 * f0; const n = 2 + Math.floor(h2 * 3), w = 15 + h1 * 5, am = 4.2 + Math.sin(t * 1.6 + h1 * 9) * 1.8; c.moveTo(x, y); for (let j = 0; j < n; j++) c.quadraticCurveTo(x + (j + .5) * w, y + (j + .5) * w * k - am * 1.7, x + (j + 1) * w, y + (j + 1) * w * k); } }
  c.strokeStyle = 'rgba(62,60,38,.42)'; c.lineWidth = 1.5; c.stroke();
}

// ---------- 一格畫面 ----------
// env: {tile(c,a,b), sprite(c,k,scale)} 由外面提供快取
function frame(c, t, a, b, env) {
  env.tile(c, a, b); c.save(); c.beginPath(); c.rect(X0, 0, X1 - X0, H); c.clip(); water(c, t, a, b);
  const L = [];
  for (const o of ST) { const K = KIND[o.k]; if (o.x + K.b[2] < a || o.x + K.b[0] > b) continue; L.push([o.g, o.key, () => { c.globalAlpha = o.a || 1; c.save(); c.translate(o.x, o.y); if (o.sway) { c.translate(0, o.piv); c.transform(1, 0, Math.sin(t * .9 + o.x) * .035 + Math.sin(t * 2.1 + o.x) * .012, 1, 0, 0); c.translate(0, -o.piv); } env.sprite(c, o.k); c.restore(); c.globalAlpha = 1; }]); }
  const pos = new Map(); heroNear = 0;
  for (const o of BOATS) { const p = o.at(t); pos.set(o, p); if (!o.moor && o.kind !== 'C') { const d = p.x - 6620; heroNear = Math.max(heroNear, d > 0 ? smooth((1250 - d) / 500) : smooth((500 + d) / 300)); } }
  for (const o of BOATS) {
    const p = pos.get(o); if (p.x + o.r < a || p.x - o.r > b || p.a === 0) continue; const xi = BR.N[0] + (p.y - BR.N[1]) / ((BR.F[1] - BR.N[1]) / (BR.F[0] - BR.N[0]));
    const dr = () => { const tip = boat(c, p, t, o.kind, { ph: o.ph, mast: p.mast, flip: o.flip }, k => env.sprite(c, k)); if (tip) p.tip = tip; }, half = (o.kind === 'C' ? 150 : 350) * (p.sc || 1);
    if (o.moor || p.x - half > xi) L.push([4, p.y, dr]); else { L.push([2, p.y, dr]); if (p.x + half > xi) L.push([4, p.y, () => { c.save(); c.beginPath(); c.rect(xi, -400, 3000, 2000); c.clip(); dr(); c.restore(); }]); }
  }
  for (const o of ACT) {
    const p = o.at(t); if (!p || p.x + o.r < a || p.x - o.r > b) continue; const dr = () => o.draw(c, p, t);
    if (p.br) { L.push([3, 1 + p.gy, dr]); continue; }
    if (p.x < 5200) { const xi = gtLine(p.y); if (p.x < xi) { L.push([0, p.y, dr]); if (p.x + o.r > xi && Math.abs(p.y - GT.y) < 60) L.push([2, p.y, () => { c.save(); c.beginPath(); c.rect(xi, -200, 2000, 1600); c.clip(); dr(); c.restore(); }]); } else { if (p.x - o.r < xi && Math.abs(p.y - GT.y) < 60) L.push([0, p.y, dr], [2, p.y, () => { c.save(); c.beginPath(); c.rect(xi, -200, 2000, 1600); c.clip(); dr(); c.restore(); }]); else L.push([2, p.y, dr]); } }
    else L.push([group(p.x, p.y), p.y, dr]);
    if (o.rope && p.pull) { const q = pos.get(o.rope); L.push([4, p.y + 1, () => { if (!q.tip || q.mast > .3) return; c.beginPath(); c.moveTo(q.tip[0], q.tip[1]); c.quadraticCurveTo((q.tip[0] + p.x) / 2, (q.tip[1] + p.y - 60) / 2 + 60, p.x, p.y - 64); c.lineTo(p.x - 170, p.y - 60); c.strokeStyle = 'rgba(60,44,26,.85)'; c.lineWidth = 1.7; c.stroke(); }]); }
  }
  L.sort((p, q) => p[0] - q[0] || p[1] - q[1]); for (const q of L) q[2]();
  for (const [x, y] of SMOKE) if (x > a - 200 && x < b + 100) smoke(c, x, y, t, env.puff);
  birds(c, t, a, b); c.restore();
}
