// ===== 畫面、捲動、按鈕 =====
{
  const $ = id => document.getElementById(id);
  const stage = $('stage'), cv = $('scroll'), pan = $('pan'), space = $('space'), cap = $('cap'), capT = $('capT'), capB = $('capB');
  const c = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 每段的說明：依畫面中央的位置切換
  const SCENES = [
    { id: 'jiao', name: '郊外', go: 12860, from: 11900, text: '卷首的郊外，一個少年領著馱木炭的驢隊，慢慢走向小橋。' },
    { id: 'he', name: '汴河', go: 9400, from: 7720, text: '船沿著汴河走，岸上有人用繩子把大船往前拉，碼頭邊正在卸貨。' },
    { id: 'qiao', name: '虹橋', go: 6640, from: 5820, text: '橋身低，船要過橋得先放倒桅杆。船一靠近，橋上的人就探頭揮手。' },
    { id: 'men', name: '城門', go: 4300, from: 3420, text: '駱駝隊正穿過城門。原作的城樓上沒有寫出這是哪一座門。' },
    { id: 'jie', name: '街市', go: 2560, from: -1, text: '孫羊正店門口立著燈箱，店鋪和攤子一路排到卷末的趙太丞家。' },
  ];
  // 可以點的註解
  const NOTES = [
    [12525, 560, '帶頭的驢', '原作一開頭，領頭的毛驢把頭往左轉，像是在帶人往下看。'],
    [9500, 470, '拉船的人', '原作的河岸上，有人用繩子拉著大船往前走。'],
    [7000, 560, '放倒桅杆', '原作最緊張的一幕：載客的船快到橋下了，高高的桅杆還沒放倒。'],
    [6420, 330, '虹橋', '原作的橋是用一根根木梁互相交錯，搭成一個大拱。'],
    [4090, 380, '城樓', '原作的城樓沒有寫名字，只隱約看得到一個「門」字。'],
    [4560, 640, '駱駝', '原作裡有胡人和駱駝，應該是從西方來的。'],
    [3330, 480, '收稅的地方', '宋朝進出城門要交稅，原作在城門邊畫了稅務所。這裡只畫成一般店面。'],
    [2790, 440, '孫羊正店', '原作的店門外有寫著「孫羊」「正店」的燈箱，可能表示晚上也做生意。'],
    [1800, 520, '說書人', '原作的街上有說書的、算命的，也有替人理髮的。'],
    [640, 400, '趙太丞家', '原作把這家醫館放在整幅畫的最後。'],
  ];

  let vw = 1, vh = 1, sc = 1, dpr = 1, zoom = 1, quality = 1, t = 40, last = 0, moving = !calm, auto = false, autoX = 0, dirty = true, scene = -1, note = null, noteX = 0;
  const tiles = new Map(), sprites = new Map(); let spritePx = 0, frameNo = 0;
  const TW = 500, BUDGET = Math.min(screen.width, screen.height) < 700 ? 26e6 : 60e6;
  const mk = (w, h) => { const k = document.createElement('canvas'); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h)); return k; };
  const free = k => { k.width = k.height = 1; }, figs = new Map(), NF = 12; let figPx = 0;
  const px = () => sc * dpr;

  function clearCache() { for (const k of [...tiles.values(), ...figs.values()]) free(k.cv); figs.clear(); figPx = 0; for (const k of sprites.values()) free(k.cv); tiles.clear(); sprites.clear(); spritePx = 0; dirty = true; }
  function getTile(i) {
    let q = tiles.get(i); if (!q) {
      const s = px(), k = mk(TW * s + 2, H * s), g = k.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.scale(s, s); g.translate(-i * TW, 0); const a = i * TW, b = a + TW + 2 / s;
      if (b > X0 && a < X1) ground(g, Math.max(a, X0), Math.min(b, X1)); TEXTED = false; endPapers(g, a, b); q = { cv: k, txt: TEXTED }; tiles.set(i, q);
    } q.f = frameNo; return q.cv;
  }
  function getSprite(k) {
    let q = sprites.get(k); if (!q) {
      const s = Math.min(px(), 2.4), b = KIND[k].b, w = b[2] - b[0], h = b[3] - b[1], cc = mk(w * s, h * s), g = cc.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.scale(s, s); g.translate(-b[0], -b[1]); TEXTED = false; KIND[k].f(g);
      q = { cv: cc, n: cc.width * cc.height, txt: TEXTED }; sprites.set(k, q); spritePx += q.n;
    } q.f = frameNo; return q.cv;
  }
  function trim(ia, ib) {
    for (const [i, q] of tiles) if (i < ia - 2 || i > ib + 2) { free(q.cv); tiles.delete(i); }
    if (spritePx > BUDGET) for (const [k, q] of [...sprites].sort((p, r) => p[1].f - r[1].f)) { if (spritePx < BUDGET * .8 || q.f === frameNo) break; free(q.cv); spritePx -= q.n; sprites.delete(k); }
  }
  // 人物分格：同一種打扮存成一條 12 格的圖
  FIG = (g, o) => {
    const key = figKey(o), b = figBox(o), s = Math.min(px(), 2.4), w = Math.ceil((b[2] - b[0]) * s), h = Math.ceil((b[3] - b[1]) * s); let q = figs.get(key);
    if (!q) { if (figPx > BUDGET * .4) for (const [k, v] of [...figs].sort((x, y) => x[1].f - y[1].f)) { if (figPx < BUDGET * .3 || v.f === frameNo) break; free(v.cv); figPx -= v.n; figs.delete(k); } q = { cv: mk(w * NF, h), n: w * h * NF, ok: 0 }; q.g = q.cv.getContext('2d'); q.g.lineJoin = 'round'; figs.set(key, q); figPx += q.n; }
    q.f = frameNo; const i = ((Math.round((o.phase || 0) / TAU * NF) % NF) + NF) % NF;
    if (!(q.ok >> i & 1)) { q.ok |= 1 << i; const p = q.g; p.save(); p.beginPath(); p.rect(i * w, 0, w, h); p.clip(); p.translate(i * w, 0); p.scale(s, s); p.translate(-b[0], -b[1]); figure(p, Object.assign({}, o, { x: 0, y: 0, s: 1, dir: 1, phase: i / NF * TAU })); p.restore(); }
    const k = o.s || 1; g.save(); g.translate(o.x, o.y); g.scale(k * (o.dir || 1), k); g.drawImage(q.cv, i * w, 0, w, h, b[0], b[1], w / s, h / s); g.restore();
  };
  const puff = mk(64, 64); { const g = puff.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(240,228,198,.9)'); q.addColorStop(1, 'rgba(240,228,198,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const silkCv = mk(256, 256); silk(silkCv.getContext('2d'), 256); const silkPat = c.createPattern(silkCv, 'repeat');
  const env = {
    puff,
    tile(g, a, b) { const s = px(); for (let i = Math.floor(a / TW); i <= Math.floor(b / TW); i++) { const k = getTile(i); g.drawImage(k, i * TW, 0, k.width / s, k.height / s); } },
    sprite(g, k) { const b = KIND[k].b; g.drawImage(getSprite(k), b[0], b[1], b[2] - b[0], b[3] - b[1]); },
  };

  const maxX = () => W - vw / sc;
  const camX = () => auto ? autoX : clamp(pan.scrollLeft / sc, 0, Math.max(0, maxX()));
  function setCam(x) { pan.scrollLeft = x * sc; dirty = true; }

  let first = true;
  function layout() {
    const mid = first ? W : camX() + vw / sc / 2, r = stage.getBoundingClientRect();
    const fy = first ? 0 : (pan.scrollTop + vh / 2) / (vh * oldZoom);
    vw = Math.max(1, r.width); vh = Math.max(1, r.height); sc = vh / H * zoom; dpr = Math.min(devicePixelRatio || 1, 2) * quality; oldZoom = zoom;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); clearCache();
    space.style.width = W * sc + 'px'; space.style.height = vh * zoom + 'px'; pan.style.overflowY = zoom > 1 ? 'auto' : 'hidden';
    for (const m of marks) { m.b.style.left = m.n[0] * sc + 'px'; m.b.style.top = m.n[1] * sc + 'px'; }
    const x = clamp(mid - vw / sc / 2, 0, maxX()); autoX = x; setCam(x); if (!first) pan.scrollTop = zoom > 1 ? fy * vh * zoom - vh / 2 : 0; first = false;
  }
  let oldZoom = 1;

  function draw(ts) {
    requestAnimationFrame(draw); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; frameNo++;
    if (moving) t += dt;
    if (auto) { autoX -= dt * 58; if (autoX <= 0) { autoX = 0; setAuto(false); } pan.scrollLeft = autoX * sc; }
    if (!(moving || auto || dirty)) { prefetch(); return; }
    dirty = false; const a = camX(), b = a + vw / sc, s = px(), t0 = performance.now(), had = tiles.size + sprites.size;
    c.setTransform(s, 0, 0, s, -a * s, -pan.scrollTop * dpr); c.lineCap = c.lineJoin = 'round'; frame(c, t, a, b, env);
    c.setTransform(dpr, 0, 0, dpr, -((a * sc) % 256) * dpr, 0); c.fillStyle = silkPat; c.fillRect(0, 0, vw + 256, vh); c.setTransform(1, 0, 0, 1, 0, 0);
    trim(Math.floor(a / TW), Math.floor(b / TW)); prefetch(); words(a, b); mini(a, b);
    if (tiles.size + sprites.size === had) slow(dt, performance.now() - t0);
  }
  // 先畫好接下來會看到的部分，每格最多一件
  function prefetch() {
    const a = camX(), b = a + vw / sc, i0 = Math.floor(a / TW) - 1; if (i0 >= 0 && !tiles.has(i0)) { getTile(i0); return; }
    const i1 = Math.floor(b / TW) + 1; if (i1 * TW < W && !tiles.has(i1)) { getTile(i1); return; }
    if (spritePx < BUDGET * .8) for (const o of ST) if (!sprites.has(o.k) && o.x + KIND[o.k].b[2] > a - 700 && o.x + KIND[o.k].b[0] < b + 300) { getSprite(o.k); return; }
  }
  // 跑不動時自動降一點解析度
  let bad = 0, seen = 0; function slow(dt) { if (dt <= 0) return; seen++; if (dt > .034) bad++; if (seen >= 90) { if (bad > 50 && quality > .55) { quality *= .75; layout(); } bad = seen = 0; } }

  function say(h, p) { if (capT.textContent !== h) { capT.textContent = h; capB.textContent = p; } }
  function words(a, b) {
    const m = (a + b) / 2; if (note && Math.abs(m - noteX) > (b - a) * .55) closeNote(); 
    let i = SCENES.findIndex(s => m > s.from); if (i < 0) i = SCENES.length - 1;
    if (!note) { if (a > maxX() - 60) say('從右邊開始看', '長卷要由右往左看。拖動畫面，或按「自動展卷」慢慢走。畫面上的紅點可以點。'); else say(SCENES[i].name, SCENES[i].text); }
    if (i !== scene) { scene = i; chap.forEach((k, j) => k.setAttribute('aria-current', j === i ? 'true' : 'false')); }
  }
  function mini(a, b) { $('thumb').style.left = a / W * 100 + '%'; $('thumb').style.width = (b - a) / W * 100 + '%'; }
  function closeNote() { note = null; for (const m of marks) m.b.setAttribute('aria-pressed', 'false'); }

  // 註解紅點放在可捲動層裡，跟著畫走
  const marks = NOTES.map(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mark'; b.setAttribute('aria-label', '註解：' + n[2]); b.setAttribute('aria-pressed', 'false'); space.append(b); b.onclick = () => { if (note === n) { closeNote(); dirty = true; return; } closeNote(); setAuto(false); note = n; const a = camX(); noteX = a + vw / sc / 2; b.setAttribute('aria-pressed', 'true'); say(n[2], n[3]); }; return { n, b }; });
  const chap = SCENES.map(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.onclick = () => { setAuto(false); closeNote(); glide(clamp(s.go - vw / sc / 2, 0, maxX())); }; $('chap').append(b); return b; });
  let gl = 0; function glide(x) { const x0 = camX(), t0 = performance.now(), id = ++gl; if (calm) { setCam(x); return; } const D = clamp(Math.abs(x - x0) / 5, 500, 1500); const step = () => { if (id !== gl) return; const f = smooth((performance.now() - t0) / D); setCam(lerp(x0, x, f)); if (f < 1) requestAnimationFrame(step); }; step(); }

  function setAuto(v) { if (v === auto) return; if (v) { gl++; autoX = camX(); if (autoX < 5) autoX = maxX(); setMove(true); } auto = v; $('auto').setAttribute('aria-pressed', v); $('autoT').textContent = v ? '停在這裡' : '自動展卷'; if (!v) pan.scrollLeft = autoX * sc; dirty = true; }
  function setMove(v) { moving = v; $('move').setAttribute('aria-pressed', !v); $('move').textContent = v ? '定格' : '讓畫動起來'; dirty = true; if (!v) setAuto(false); }
  $('auto').onclick = () => setAuto(!auto); $('move').onclick = () => setMove(!moving);
  $('zoom').onclick = () => { zoom = zoom > 1 ? 1 : 1.7; $('zoom').textContent = zoom > 1 ? '縮回' : '放大'; setAuto(false); layout(); };
  $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); $('info').onclick = e => { if (e.target === $('info')) $('info').close(); };

  pan.addEventListener('scroll', () => { dirty = true; }, { passive: true });
  const stop = () => { gl++; setAuto(false); };
  pan.addEventListener('touchstart', e => { if (!e.target.closest('button')) stop(); }, { passive: true });
  pan.addEventListener('wheel', e => { if (e.ctrlKey) return; stop(); if (zoom === 1 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); pan.scrollLeft -= e.deltaY * (e.deltaMode ? 30 : 1); } }, { passive: false });
  // 滑鼠拖曳，放開後順勢滑一段
  let dr = null; pan.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('button')) return; stop(); dr = { x: e.clientX, y: e.clientY, l: pan.scrollLeft, tp: pan.scrollTop, v: 0, px: e.clientX, pt: e.timeStamp }; pan.setPointerCapture(e.pointerId); pan.classList.add('grab'); });
  pan.addEventListener('pointermove', e => { if (!dr) return; pan.scrollLeft = dr.l - (e.clientX - dr.x); pan.scrollTop = dr.tp - (e.clientY - dr.y); const d = e.timeStamp - dr.pt; if (d > 0) { dr.v = lerp(dr.v, (e.clientX - dr.px) / d, .4); dr.px = e.clientX; dr.pt = e.timeStamp; } });
  const up = e => { if (!dr) return; let v = e.timeStamp - dr.pt > 60 ? 0 : dr.v; dr = null; pan.classList.remove('grab'); const id = ++gl; let lt = performance.now(); const go = () => { if (id !== gl || Math.abs(v) < .03) return; const n = performance.now(); pan.scrollLeft -= v * (n - lt); v *= Math.pow(.996, n - lt); lt = n; requestAnimationFrame(go); }; if (!calm) go(); };
  pan.addEventListener('pointerup', up); pan.addEventListener('pointercancel', up);
  addEventListener('keydown', e => { if ($('info').open || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); stop(); glide(clamp(camX() + (k === 'ArrowLeft' ? -1 : 1) * vw / sc * .4, 0, maxX())); } if (k === 'Home') { e.preventDefault(); stop(); glide(maxX()); } if (k === 'End') { e.preventDefault(); stop(); glide(0); } });
  // 下方小長條：點哪裡就到哪裡
  const bar = $('bar'), jump = e => { const r = bar.getBoundingClientRect(); stop(); closeNote(); setCam(clamp((e.clientX - r.left) / r.width * W - vw / sc / 2, 0, maxX())); };
  let bd = false; bar.addEventListener('pointerdown', e => { bd = true; bar.setPointerCapture(e.pointerId); jump(e); }); bar.addEventListener('pointermove', e => { if (bd) jump(e); }); for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { bd = false; });

  if (calm) setMove(false);
  const ro = new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (first || Math.abs(r.width - vw) > .5 || Math.abs(r.height - vh) > .5) layout(); }); ro.observe(stage);
  if (document.fonts && document.fonts.load) document.fonts.load('700 40px "QM Kai"', '清明上河圖').then(() => { for (const [k, q] of tiles) if (q.txt) { free(q.cv); tiles.delete(k); } for (const [k, q] of sprites) if (q.txt) { free(q.cv); spritePx -= q.n; sprites.delete(k); } dirty = true; }).catch(() => {});
  requestAnimationFrame(ts => { last = ts; draw(ts); });
  if (!calm) setTimeout(() => { if (camX() > maxX() - 60 && !note && !dr) setAuto(true); }, 2600);
}
