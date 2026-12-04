/* LOOP 지도(PIT존) — Figma 'R-지도 2' 화면의 지도 그림 자리에 실제로 움직이는 지도를 얹음
   - 지도 그림: OpenStreetMap 데이터로 직접 그린 조각(assets/map/{z}/{x}_{y}.webp — 소스/map/render_tiles.py)
   - 글자(역·도로·동·공원 이름): 조각 위에 따로 얹어서 확대해도 글자 크기 그대로, 겹치면 덜 중요한 것을 숨김
   - 핀·내 위치·시트·카드·배지·상세 카드·'현 지도에서 검색'은 Figma 화면(R-지도 2·3)의 모양을 그대로 복제해 씀
   - 지도: 한 손가락 끌기(손을 떼면 관성), 두 손가락 벌리기·오므리기, 두 번 탭 확대, 트랙패드·마우스 휠
   - 시트: 끌어서 크게·중간·작게, 크게 펼친 뒤에는 목록이 스크롤, 목록 맨 위에서 아래로 끌면 시트가 내려감
   - 핀·카드를 누르면 상세(Figma R-지도 3 모양), 지도 빈 곳을 누르거나 시트를 끌어내리면 목록으로
   - 움직임은 잔잔하게(튕김 없음, 아이폰 기본 감속 곡선) */
(function () {
  'use strict';
  const MD = window.MAPDATA;
  if (!MD) return;
  const SID = '11055:41889', DSID = '11055:41990';
  const N = {
    img: '11055:41890', sheet: '11055:41891', wrap: '11055:41892', list: '11055:41902', card: '11055:41903',
    cName: '11055:41908', cBadge: '11055:41910', cMeta: '11055:41911', cPit: '11055:41916',
    chips: { all: '11055:41898', '여유': '11055:41899', '보통': '11055:41900', '혼잡': '11055:41901' },
    badge: { '혼잡': '11055:41910', '보통': '11055:41924', '여유': '11055:41938' },
    handle: '11055:41961', search: '11055:41963', locate: '11055:41964', user: '11055:41965',
    pins: ['11055:41971', '11055:41976', '11055:41981'],
    dSheet: '11055:41992', dHandle: '11055:42008', dPhoto: '11055:41994', dName: '11055:41998', dBadge: '11055:41999',
    dAddr: '11055:42001', dDist: '11055:42004', dPit: '11055:42007', dBtn: '11055:42009', halo: '11055:42029', selPin: '11055:42033',
    pill: '11055:42038',
  };
  const W = 402, TS = MD.ts, LEVELS = [14, 15, 16, 17], ZMIN = 14.6, ZMAX = 17.8;
  const USER_C = [160.5, 413.5];                              // Figma 내 위치 점의 가운데(화면 px)
  const BADGE_TXT = { '혼잡': '혼잡한 편', '보통': '보통', '여유': '여유 있는 편' };
  const LINE = { '2': ['#00A84D', '2'], '3': ['#EF7C1C', '3'], '7': ['#747F00', '7'], '9': ['#BDB092', '9'], '신': ['#D4003B', '신'], '수': ['#F5A200', '수'] };

  // ---------- 좌표: 위경도 → 확대 0단계 px(웹 메르카토르) ----------
  const wx = lon => (lon + 180) / 360 * 256;
  const wy = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 256; };
  const [BS, BW, BN, BE] = MD.bbox;
  const BX0 = wx(BW), BX1 = wx(BE), BY0 = wy(BN), BY1 = wy(BS);
  const OX = BX0, OY = BY0;                                   // 글자·핀 자리의 기준점(큰 숫자 피하려고)
  const ME = MD.me, MEX = wx(ME[1]), MEY = wy(ME[0]);
  function meters(a, b) {                                     // 두 위경도 사이 거리(m)
    const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const GY = MD.gym.map((g, i) => Object.assign({ i, x: wx(g.p[1]), y: wy(g.p[0]), m: meters(ME, g.p) }, g));
  const kmText = m => (m / 1000).toFixed(1) + 'km';                          // 목록: Figma처럼 0.3km
  const mText = m => m < 1000 ? Math.round(m / 10) * 10 + 'm' : (m / 1000).toFixed(1) + 'km';   // 상세: Figma처럼 120m

  // ---------- 곡선 ----------
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t, dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
      return sy(Math.min(1, Math.max(0, t)));
    };
  }
  const E_IOS = bezier(.32, .72, 0, 1), E_SOFT = bezier(.25, .1, .25, 1);

  // ---------- 화면을 다시 열어도 보던 그대로 ----------
  const st = { cx: 0, cy: 0, z: 15.9, init: false, filter: 'all', area: null, q: null, sel: null, sheetY: 482, scroll: 0 };

  const measure = (() => { const c = document.createElement('canvas').getContext('2d'); return (t, font) => { c.font = font; return c.measureText(t).width; }; })();
  const FONT = "'Pretendard',-apple-system,sans-serif";

  function mount(el, api) {
    const H = api.VHD();
    const app = document.getElementById('app');
    const root = el.querySelector(':scope > .scroller > .scr-in');
    if (!root) return;
    const q = id => el.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const tpl = document.createElement('div'); tpl.innerHTML = (api.S[DSID] || {}).html || '';
    const dq = id => tpl.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const strip = n => { [n, ...n.querySelectorAll('[data-id]')].forEach(x => { x.removeAttribute('data-id'); x.classList && x.classList.remove('hit'); }); return n; };
    const num = (n, k) => parseFloat(n.style[k]) || 0;
    const alive = () => el.isConnected;
    const toDesign = e => [e.clientX / api.Z() - (parseFloat(app.style.left) || 0), e.clientY / api.Z() - (parseFloat(app.style.top) || 0)];

    // Figma 지도 그림·핀·내 위치는 숨기고 그 모양을 복제해 씀
    const pinTpl = q(N.pins[0]), userTpl = q(N.user), selTpl = dq(N.selPin), haloTpl = dq(N.halo);
    [N.img, N.user, ...N.pins].forEach(id => { const n = q(id); if (n) n.style.display = 'none'; });
    const PIN_A = [num(pinTpl, 'left') + num(pinTpl, 'width') / 2, num(pinTpl, 'top') + num(pinTpl, 'height')];   // 핀 끝(땅에 닿는 점)

    // ---------- 지도 틀 ----------
    const map = document.createElement('div'); map.className = 'lm-map'; map.style.height = H + 'px';
    const tiles = document.createElement('div'); tiles.className = 'lm-tiles';
    const ovl = document.createElement('div'); ovl.className = 'lm-ovl';
    map.append(tiles, ovl);
    root.insertBefore(map, root.firstChild);

    // ---------- 조각 ----------
    const layers = {};
    LEVELS.forEach(L => {
      const r = MD.tiles[L]; const d = document.createElement('div'); d.className = 'lm-layer'; d.style.display = 'none';
      tiles.appendChild(d); layers[L] = { L, r, el: d, imgs: new Map(), key: '' };
    });
    let curL = 0, prevL = 0;
    function needTiles(ly, s) {                    // 보이는 조각만 붙이고, 멀리 벗어난 조각은 떼어 메모리 아낌
      const k2 = 2 ** ly.L, cxL = st.cx * k2, cyL = st.cy * k2, hw = W / 2 / s + 64, hh = H / 2 / s + 64;
      const i0 = Math.max(ly.r[0], Math.floor((cxL - hw) / TS)), i1 = Math.min(ly.r[1], Math.floor((cxL + hw) / TS));
      const j0 = Math.max(ly.r[2], Math.floor((cyL - hh) / TS)), j1 = Math.min(ly.r[3], Math.floor((cyL + hh) / TS));
      const key = i0 + ',' + i1 + ',' + j0 + ',' + j1;
      if (key === ly.key) return ly.done;
      ly.key = key;
      for (const [kk, im] of ly.imgs) { const [i, j] = kk.split('_').map(Number); if (i < i0 - 1 || i > i1 + 1 || j < j0 - 1 || j > j1 + 1) { im.remove(); ly.imgs.delete(kk); } }
      let done = true;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const kk = i + '_' + j;
        let im = ly.imgs.get(kk);
        if (!im) {
          im = new Image(); im.decoding = 'async'; im.draggable = false; im.alt = '';
          im.style.left = (i - ly.r[0]) * TS + 'px'; im.style.top = (j - ly.r[2]) * TS + 'px';
          im.onload = () => { im.classList.add('in'); im.done = true; if (alive()) { ly.key = ''; dirty = true; kick(); } };
          im.src = 'assets/map/' + ly.L + '/' + kk + '.webp';
          ly.el.appendChild(im); ly.imgs.set(kk, im);
        }
        if (!im.done) done = false;
      }
      ly.done = done;
      return done;
    }
    function drawTiles() {
      const L = Math.max(14, Math.min(17, Math.ceil(st.z - 0.05)));
      if (L !== curL) { prevL = curL; curL = L; }
      for (const ly of Object.values(layers)) {
        const show = ly.L === 14 || ly.L === curL || (ly.L === prevL && !layers[curL].done);
        if (!show) { if (ly.el.style.display !== 'none') { ly.el.style.display = 'none'; } continue; }
        const s = 2 ** (st.z - ly.L), k2 = 2 ** ly.L;
        ly.el.style.display = '';
        ly.el.style.transform = `translate(${(ly.r[0] * TS - st.cx * k2) * s + W / 2}px,${(ly.r[2] * TS - st.cy * k2) * s + H / 2}px) scale(${s})`;
        ly.done = needTiles(ly, s);
      }
      if (prevL && layers[curL].done && prevL !== 14) { layers[prevL].el.style.display = 'none'; prevL = 0; }
    }

    // ---------- 글자 ----------
    const labels = [];
    function addLabel(cls, html, lat, lon, opt) {
      const e = document.createElement('div'); e.className = 'lm-l ' + cls; e.innerHTML = html;
      ovl.appendChild(e);
      labels.push(Object.assign({ el: e, x: wx(lon), y: wy(lat), a: 0, on: false, live: false, z0: 0, z1: 99, pr: 0, w: 40, h: 14 }, opt));
    }
    const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    MD.st.forEach(s => {
      const b = [...s.l].map(k => `<i style="background:${LINE[k][0]}${k === '수' ? ';color:#2B2B2B' : ''}">${LINE[k][1]}</i>`).join('');
      addLabel('lm-st', b + '<span>' + esc(s.n) + '</span>', s.p[0], s.p[1], { pr: 100, z0: 14, w: s.l.length * 17 + measure(s.n, `700 12px ${FONT}`) + 4, h: 17 });
    });
    MD.dong.forEach(d => addLabel('lm-dong', esc(d.n), d.p[0], d.p[1], { pr: 92, z0: 14, z1: 16.3, w: measure(d.n, `600 13px ${FONT}`) + d.n.length * .6, h: 16 }));
    MD.poi.forEach(p => addLabel(p.k === 'park' ? 'lm-park' : 'lm-bld', esc(p.n), p.p[0], p.p[1],
      { pr: (p.k === 'park' ? 70 : 55) + Math.min(14, p.a / 8000), z0: p.z, w: measure(p.n, `600 11px ${FONT}`), h: 14 }));
    MD.water.forEach(w => addLabel('lm-water', esc(w.n), w.p[0], w.p[1], { pr: 72, z0: 14.6, a: w.p[2], w: measure(w.n, `600 11px ${FONT}`), h: 14 }));
    MD.road.forEach(r => {
      const big = r.c <= 2, pr = [86, 84, 76, 48, 28][r.c];
      r.p.forEach(p => addLabel(big ? 'lm-road lm-road1' : 'lm-road', esc(r.n), p[0], p[1],
        { pr, z0: r.z, a: p[2], w: measure(r.n, `${big ? 600 : 500} ${big ? 11.5 : 11}px ${FONT}`), h: 14 }));
    });

    // ---------- 핀·내 위치 ----------
    const pins = GY.map(g => {
      const w = document.createElement('div'); w.className = 'lm-pin'; w.dataset.gym = g.i;
      w.appendChild(strip(pinTpl.cloneNode(true))).style.display = '';
      ovl.appendChild(w);
      return { g, el: w, sel: false, shown: true };
    });
    const me = document.createElement('div'); me.className = 'lm-me';
    me.appendChild(strip(userTpl.cloneNode(true))).style.display = '';
    ovl.appendChild(me);
    function paintPin(p) {
      const sel = st.sel === p.g.i;
      if (sel === p.sel) return;
      p.sel = sel;
      p.el.innerHTML = '';
      if (sel) { p.el.appendChild(strip(haloTpl.cloneNode(true))); p.el.appendChild(strip(selTpl.cloneNode(true))); }
      else p.el.appendChild(strip(pinTpl.cloneNode(true))).style.display = '';
      p.el.style.zIndex = sel ? 3 : '';
      p.el.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }

    // ---------- 그리기 ----------
    let zl = NaN, zc = NaN, ccx = NaN, ccy = NaN, dirty = true;
    function place(lb, k) {
      const px = (lb.x - OX) * k, py = (lb.y - OY) * k;
      lb.el.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)${lb.a ? ` rotate(${lb.a}deg)` : ''}`;
    }
    function relayout() {
      const k = 2 ** zl;
      for (const lb of labels) if (lb.live) place(lb, k);
      for (const p of pins) p.el.style.transform = `translate(${(p.g.x - OX) * k - PIN_A[0]}px,${(p.g.y - OY) * k - PIN_A[1]}px)`;
      me.style.transform = `translate(${(MEX - OX) * k - USER_C[0]}px,${(MEY - OY) * k - USER_C[1]}px)`;
    }
    const toScreen = (x, y) => [(x - st.cx) * 2 ** st.z + W / 2, (y - st.cy) * 2 ** st.z + H / 2];
    function collide() {                           // 중요한 글자부터 놓고, 이미 놓인 것과 겹치면 숨김(핀·내 위치도 피함)
      zc = st.z; ccx = st.cx; ccy = st.cy;
      const k = 2 ** st.z, boxes = [];
      const hit = b => boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      for (const p of pins) if (p.shown) { const [x, y] = toScreen(p.g.x, p.g.y); boxes.push([x - 23, y - 51, x + 23, y]); }
      { const [x, y] = toScreen(MEX, MEY); boxes.push([x - 14, y - 14, x + 14, y + 14]); }
      const cand = [];
      for (const lb of labels) {
        if (st.z < lb.z0 || st.z >= lb.z1) { lb.want = false; continue; }
        const [x, y] = toScreen(lb.x, lb.y);
        if (x < -W || x > 2 * W || y < -H * .7 || y > H * 1.7) { lb.want = false; continue; }
        lb.sx = x; lb.sy = y; cand.push(lb);
      }
      cand.sort((a, b) => b.pr - a.pr);
      for (const lb of cand) {
        const r = lb.a * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
        const bw = (lb.w * c + lb.h * s) / 2 + 3, bh = (lb.w * s + lb.h * c) / 2 + 2;
        const b = [lb.sx - bw, lb.sy - bh, lb.sx + bw, lb.sy + bh];
        lb.want = !hit(b);
        if (lb.want) boxes.push(b);
      }
      const kk = 2 ** zl;
      for (const lb of labels) {
        if (lb.want === lb.on) continue;
        lb.on = lb.want;
        if (lb.on) { lb.live = true; place(lb, kk); lb.el.classList.add('on'); clearTimeout(lb.t); }
        else { lb.el.classList.remove('on'); clearTimeout(lb.t); lb.t = setTimeout(() => { if (!lb.on) lb.live = false; }, 260); }
      }
    }
    function render() {
      if (!dirty) return;
      dirty = false;
      drawTiles();
      if (st.z !== zl) { zl = st.z; relayout(); }
      const k = 2 ** zl;
      ovl.style.transform = `translate(${W / 2 - (st.cx - OX) * k}px,${H / 2 - (st.cy - OY) * k}px)`;
      const moved = Math.hypot(st.cx - ccx, st.cy - ccy) * 2 ** st.z;
      if (!(Math.abs(st.z - zc) < .1) || moved > 120) collide();
      pillCheck();
    }

    // ---------- 움직임(한 줄짜리 애니메이션 묶음) ----------
    const anims = new Set(); let raf = 0;
    function loop(now) {
      raf = 0;
      if (!alive()) { anims.clear(); return; }
      for (const a of [...anims]) if (a(now) === false) anims.delete(a);
      render();
      if (anims.size) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function play(a) { a.stop = () => anims.delete(a); anims.add(a); kick(); return a; }
    function tween(ms, ease, fn, done) {
      let t0 = 0;
      const a = now => { if (!t0) t0 = now; const u = Math.min(1, (now - t0) / ms); fn(ease(u)); if (u >= 1) { if (done) done(); return false; } };
      return play(a);
    }
    let mapAnim = null;
    const stopMap = () => { if (mapAnim) { anims.delete(mapAnim); mapAnim = null; } };

    // 지도 범위: 가운데가 데이터 밖으로 나가지 않게, 확대 범위 고정
    function clamp() {
      const k = 2 ** st.z, hw = W / 2 / k, top = 110 / k, bot = (H - st.sheetY) / k;
      const y0 = BY0 + H / 2 / k - top, y1 = BY1 - H / 2 / k + bot;
      st.cx = hw * 2 >= BX1 - BX0 ? (BX0 + BX1) / 2 : Math.max(BX0 + hw, Math.min(BX1 - hw, st.cx));
      st.cy = y0 >= y1 ? (y0 + y1) / 2 : Math.max(y0, Math.min(y1, st.cy));
    }
    function zoomAt(z, px, py) {                    // 화면 (px,py) 아래 땅이 그대로 있게 확대
      const k0 = 2 ** st.z, wxp = st.cx + (px - W / 2) / k0, wyp = st.cy + (py - H / 2) / k0;
      st.z = Math.max(ZMIN, Math.min(ZMAX, z));
      const k = 2 ** st.z;
      st.cx = wxp - (px - W / 2) / k; st.cy = wyp - (py - H / 2) / k;
      clamp(); dirty = true;
    }
    function flyTo(x, y, z, sx, sy, ms) {           // 땅 (x,y)가 화면 (sx,sy)에 오도록
      stopMap();
      const k = 2 ** z, tcx = x - (sx - W / 2) / k, tcy = y - (sy - H / 2) / k;
      const a = { cx: st.cx, cy: st.cy, z: st.z };
      const b = (() => { const s0 = Object.assign({}, st); st.cx = tcx; st.cy = tcy; st.z = z; clamp(); const r = { cx: st.cx, cy: st.cy, z: st.z }; Object.assign(st, { cx: s0.cx, cy: s0.cy, z: s0.z }); return r; })();
      mapAnim = tween(ms || 480, E_IOS, u => {
        st.z = a.z + (b.z - a.z) * u;
        // 확대가 바뀌는 동안 화면 위 거리가 고르게 줄어들도록 화면 px 기준으로 섞음
        const kk = 2 ** st.z;
        st.cx = a.cx + (b.cx - a.cx) * u; st.cy = a.cy + (b.cy - a.cy) * u;
        dirty = true; void kk;
      }, () => { mapAnim = null; });
    }

    // ---------- 지도 손가락 ----------
    const ptr = new Map();
    let g = null, lastTap = null, tapT = null;
    map.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      try { map.setPointerCapture(e.pointerId); } catch (er) {}
      const p = toDesign(e);
      ptr.set(e.pointerId, p);
      stopMap();
      if (ptr.size === 1) g = { kind: 'pan', p0: p, c0: [st.cx, st.cy], moved: false, t0: performance.now(), v: [], target: e.target };
      else if (ptr.size === 2) {
        const [a, b] = [...ptr.values()];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = 2 ** st.z;
        g = { kind: 'pinch', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: st.z, w: [st.cx + (m[0] - W / 2) / k, st.cy + (m[1] - H / 2) / k], moved: true, v: [] };
      }
    });
    map.addEventListener('pointermove', e => {
      if (!ptr.has(e.pointerId) || !g) return;
      const p = toDesign(e); ptr.set(e.pointerId, p);
      if (g.kind === 'pan') {
        const dx = p[0] - g.p0[0], dy = p[1] - g.p0[1];
        if (!g.moved && Math.hypot(dx, dy) < 6) return;
        g.moved = true;
        const k = 2 ** st.z;
        st.cx = g.c0[0] - dx / k; st.cy = g.c0[1] - dy / k; clamp(); dirty = true; kick();
        const now = performance.now(); g.v.push([now, p[0], p[1]]); while (g.v.length > 2 && now - g.v[0][0] > 90) g.v.shift();
      } else if (g.kind === 'pinch' && ptr.size >= 2) {
        const [a, b] = [...ptr.values()];
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        st.z = Math.max(ZMIN - .15, Math.min(ZMAX + .15, g.z0 + Math.log2(d / g.d0)));
        const k = 2 ** st.z;
        st.cx = g.w[0] - (m[0] - W / 2) / k; st.cy = g.w[1] - (m[1] - H / 2) / k;
        dirty = true; kick();
      }
    });
    function endPtr(e) {
      if (!ptr.has(e.pointerId)) return;
      ptr.delete(e.pointerId);
      if (!g) return;
      if (g.kind === 'pinch') {
        if (ptr.size === 1) { const p = [...ptr.values()][0]; g = { kind: 'pan', p0: p, c0: [st.cx, st.cy], moved: true, v: [], t0: performance.now() }; }
        else if (!ptr.size) { g = null; settleZoom(); }
        return;
      }
      if (ptr.size) return;
      const gg = g; g = null;
      if (!gg.moved) { tap(gg, e); return; }
      if (st.z < ZMIN || st.z > ZMAX) { settleZoom(); return; }
      // 손을 뗀 속도로 조금 더 미끄러짐(아이폰 지도처럼 서서히 멈춤)
      const v = gg.v; let vx = 0, vy = 0;
      if (v.length >= 2) { const a = v[0], b = v[v.length - 1], dt = Math.max(16, b[0] - a[0]); if (performance.now() - b[0] < 80) { vx = (b[1] - a[1]) / dt; vy = (b[2] - a[2]) / dt; } }
      if (Math.hypot(vx, vy) < .05) { dirty = true; kick(); return; }
      let last = 0;
      mapAnim = play(now => {
        if (!last) { last = now; return; }
        const dt = Math.min(32, now - last); last = now;
        const k = 2 ** st.z, f = Math.exp(-dt / 325);
        st.cx -= vx * dt / k; st.cy -= vy * dt / k; vx *= f; vy *= f; clamp(); dirty = true;
        if (Math.hypot(vx, vy) < .02) { mapAnim = null; return false; }
      });
    }
    function settleZoom() {                          // 벌리다 범위를 넘으면 천천히 범위 안으로
      if (st.z >= ZMIN && st.z <= ZMAX) { clamp(); dirty = true; kick(); return; }
      const z0 = st.z, z1 = Math.max(ZMIN, Math.min(ZMAX, st.z));
      const c = [W / 2, H / 2];
      mapAnim = tween(260, E_SOFT, u => zoomAt(z0 + (z1 - z0) * u, c[0], c[1]), () => { mapAnim = null; });
    }
    map.addEventListener('pointerup', endPtr);
    map.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); if (!ptr.size) { g = null; clamp(); dirty = true; kick(); } });
    function tap(gg, e) {
      const pinEl = gg.target && gg.target.closest && gg.target.closest('.lm-pin');
      // 12-05 팀 피드백: 고른 핀을 다시 누르면 선택이 풀리고 목록으로(빈 곳 탭·손잡이 아래로 밀기와 같음)
      if (pinEl) { clearTimeout(tapT); lastTap = null; if (st.sel === +pinEl.dataset.gym) deselect(); else select(+pinEl.dataset.gym, false); return; }
      const now = performance.now(), p = gg.p0;
      if (lastTap && now - lastTap.t < 320 && Math.hypot(p[0] - lastTap.p[0], p[1] - lastTap.p[1]) < 30) {   // 두 번 탭: 그 자리를 한 단계 확대
        clearTimeout(tapT); lastTap = null;
        const z0 = st.z, z1 = Math.min(ZMAX, st.z + 1);
        mapAnim = tween(320, E_SOFT, u => zoomAt(z0 + (z1 - z0) * u, p[0], p[1]), () => { mapAnim = null; });
        return;
      }
      lastTap = { t: now, p };
      clearTimeout(tapT);
      tapT = setTimeout(() => { lastTap = null; if (st.sel != null && alive()) deselect(); }, 320);
    }
    map.addEventListener('wheel', e => {
      e.preventDefault();
      stopMap();
      const p = toDesign(e);
      const dz = e.ctrlKey ? -e.deltaY * .012 : -e.deltaY * (e.deltaMode ? .12 : .0028);
      zoomAt(st.z + dz, p[0], p[1]); kick();
      clearTimeout(map._wt); map._wt = setTimeout(() => { dirty = true; zc = NaN; kick(); }, 140);
    }, { passive: false });

    // ---------- 시트 ----------
    const sheet = q(N.sheet), wrap = q(N.wrap), list = q(N.list), handle = q(N.handle);
    const inner = wrap.parentElement;
    const SNAP = { full: 124, mid: 482, low: Math.round(H - 190), detail: 534 };
    sheet.style.top = '0px'; sheet.style.height = (H - SNAP.full + 60) + 'px'; sheet.classList.add('lm-sheet');
    inner.style.overflow = 'hidden';
    wrap.style.height = 'auto'; wrap.style.willChange = 'transform';
    const locate = q(N.locate), search = q(N.search);
    const attr = document.createElement('div'); attr.className = 'lm-attr'; attr.textContent = '© OpenStreetMap';
    root.insertBefore(attr, sheet);
    // 상세(Figma R-지도 3 시트 안 내용 그대로)
    const dsheet = dq(N.dSheet);
    const detail = document.createElement('div'); detail.className = 'lm-detail';
    if (dsheet) [...dsheet.children].forEach(c => { if (c.dataset.id !== N.dHandle) detail.appendChild(c.cloneNode(true)); });
    inner.appendChild(detail);
    const dd = id => detail.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const D = { photo: dd(N.dPhoto), name: dd(N.dName), badge: dd(N.dBadge), addr: dd(N.dAddr), dist: dd(N.dDist), pit: dd(N.dPit), btn: dd(N.dBtn) };
    const badgeTxt = D.badge && D.badge.querySelector('div');
    // '현 지도에서 검색'
    const pill = dq(N.pill) ? strip(dq(N.pill).cloneNode(true)) : null;
    if (pill) { pill.classList.add('lm-pill'); root.insertBefore(pill, sheet); }

    function setSheet(y) {
      st.sheetY = y;
      sheet.style.transform = `translateY(${y}px)`;
      if (locate) { locate.style.top = (y - 51) + 'px'; locate.style.opacity = y < 330 ? 0 : 1; locate.style.pointerEvents = y < 330 ? 'none' : ''; }
      attr.style.top = (y - 17) + 'px'; attr.style.opacity = y < 330 ? 0 : 1;
    }
    function setScroll(s) { st.scroll = s; wrap.style.transform = `translateY(${-s}px)`; }
    const maxScroll = () => Math.max(0, 28 + wrap.offsetHeight - (H - st.sheetY));
    let sheetAnim = null, listAnim = null;
    function sheetTo(y, ms) {
      if (sheetAnim) sheetAnim.stop();
      const y0 = st.sheetY;
      if (Math.abs(y - y0) < .5) { setSheet(y); return; }
      sheetAnim = tween(ms || 420, E_IOS, u => setSheet(y0 + (y - y0) * u), () => { sheetAnim = null; });
    }

    // ---------- 목록 ----------
    const cardTpl = q(N.card), badgeTpl = {};
    for (const lv in N.badge) { const b = q(N.badge[lv]); if (b) badgeTpl[lv] = b.cloneNode(true); }
    const chips = {}, chipOrig = {};
    for (const k in N.chips) { const c = q(N.chips[k]); if (!c) continue; chips[k] = c; chipOrig[k] = [c.getAttribute('style'), c.querySelector('[data-n="텍스트"]')]; }
    const chipText = {}; for (const k in chips) chipText[k] = chipOrig[k][1] && chipOrig[k][1].getAttribute('style');
    function paintChips() {
      for (const k in chips) {
        const c = chips[k], on = st.filter === k, t = chipOrig[k][1];
        let s = chipOrig[k][0];
        if (k === 'all' && !on) s += ';background:linear-gradient(rgba(255,255,255,1),rgba(255,255,255,1));outline:1px solid rgba(215,219,226,1);outline-offset:-1px';
        if (k !== 'all' && on) s += ';background:linear-gradient(rgba(17,17,17,1),rgba(17,17,17,1));outline:none';
        c.setAttribute('style', s);
        if (t) t.setAttribute('style', chipText[k] + ';color:' + (on ? '#FFFFFF' : '#111111'));
      }
    }
    const empty = document.createElement('div'); empty.className = 'lm-empty';
    function card(gm) {
      const c = cardTpl.cloneNode(true);
      const f = id => c.querySelector(`[data-id="${CSS.escape(id)}"]`);
      f(N.cName).textContent = gm.n;
      const b = f(N.cBadge); if (b && badgeTpl[gm.lv]) b.replaceWith(badgeTpl[gm.lv].cloneNode(true));
      f(N.cMeta).textContent = kmText(gm.m) + ' · 영업중';
      f(N.cPit).textContent = gm.pit + '대';
      strip(c); c.classList.add('lm-card'); c.dataset.gym = gm.i;
      return c;
    }
    const visible = gm => (st.filter === 'all' || gm.lv === st.filter) && (!st.area || (gm.x >= st.area[0] && gm.x <= st.area[2] && gm.y >= st.area[1] && gm.y <= st.area[3]));
    function fillList() {
      const arr = GY.filter(visible).sort((a, b) => a.m - b.m);
      list.innerHTML = '';
      arr.forEach(gm => list.appendChild(card(gm)));
      if (!arr.length) { empty.textContent = st.area ? '이 지역에는 조건에 맞는 PIT존이 없어요' : '조건에 맞는 PIT존이 없어요'; list.appendChild(empty); }
      for (const p of pins) {
        const sh = st.filter === 'all' || p.g.lv === st.filter || st.sel === p.g.i;
        if (sh !== p.shown) { p.shown = sh; p.el.classList.toggle('off', !sh); }
      }
      zc = NaN; dirty = true; kick();
      setScroll(Math.min(st.scroll, maxScroll()));
    }

    // ---------- 상세 ----------
    let mode = 'list';
    function fillDetail(gm) {
      if (D.photo) D.photo.style.backgroundImage = `url('${gm.img}')`;
      if (D.name) D.name.textContent = gm.n;
      if (D.badge && badgeTpl[gm.lv]) {
        D.badge.style.background = badgeTpl[gm.lv].style.background;
        const bt = badgeTpl[gm.lv].querySelector('[data-n="텍스트"]');
        if (badgeTxt) { badgeTxt.textContent = BADGE_TXT[gm.lv]; if (bt) badgeTxt.style.color = bt.style.color; }
      }
      if (D.addr) D.addr.textContent = gm.ad;
      if (D.dist) D.dist.textContent = mText(gm.m);
      if (D.pit) D.pit.textContent = gm.pit + '대 보유';
    }
    function swap(toDetail) {
      const a = toDetail ? wrap : detail, b = toDetail ? detail : wrap;
      a.getAnimations().forEach(x => x.cancel()); b.getAnimations().forEach(x => x.cancel());
      b.style.visibility = 'visible';
      b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
      a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }).onfinish = () => { a.style.visibility = 'hidden'; };
    }
    function select(i, fromList) {
      const gm = GY[i]; if (!gm) return;
      const was = st.sel; st.sel = i;
      pins.forEach(paintPin);
      fillDetail(gm);
      if (mode !== 'detail') { mode = 'detail'; swap(true); }
      else if (was !== i) detail.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      sheetTo(SNAP.detail);
      flyTo(gm.x, gm.y, Math.max(st.z, 16), W / 2, (110 + SNAP.detail) / 2, 520);
      void fromList;
    }
    function deselect() {
      if (st.sel == null) return;
      st.sel = null;
      pins.forEach(paintPin);
      if (mode === 'detail') { mode = 'list'; swap(false); }
      fillList();
      sheetTo(SNAP.mid);
    }

    // ---------- '현 지도에서 검색' ----------
    const viewKey = () => [st.cx, st.cy, st.z];
    if (!st.q) st.q = viewKey();
    let pillOn = null;
    function pillCheck() {
      if (!pill) return;
      const k = 2 ** st.z, d = Math.hypot(st.cx - st.q[0], st.cy - st.q[1]) * k;
      const want = d > 90 || Math.abs(st.z - st.q[2]) > .45;
      if (want === pillOn) return;
      pillOn = want;
      pill.getAnimations().forEach(a => a.cancel());
      if (want) { pill.style.display = ''; pill.animate([{ opacity: 0, translate: '0 -4px' }, { opacity: 1, translate: '0 0' }], { duration: 220, easing: 'ease-out' }); }
      else pill.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }).onfinish = () => { if (!pillOn) pill.style.display = 'none'; };
    }
    if (pill) {
      pill.style.display = 'none';
      pill.addEventListener('click', () => {
        const k = 2 ** st.z;
        st.area = [st.cx - W / 2 / k, st.cy - (H / 2 - 110) / k, st.cx + W / 2 / k, st.cy + (st.sheetY - H / 2) / k];
        st.q = viewKey(); pillOn = null; pillCheck();
        if (mode === 'detail') { st.sel = null; pins.forEach(paintPin); mode = 'list'; swap(false); }
        setScroll(0); fillList();
        if (st.sheetY > SNAP.mid + 1 || st.sheetY === SNAP.detail) sheetTo(SNAP.mid);
      });
    }
    if (locate) locate.addEventListener('click', () => { flyTo(MEX, MEY, Math.max(st.z, 16.3), USER_C[0] + 40, Math.min(USER_C[1], (110 + st.sheetY) / 2 + 40), 560); });
    if (search) search.addEventListener('click', () => api.toast('전시에서는 검색 대신 지도를 움직여 둘러볼 수 있어요'));

    // ---------- 시트 손가락: 시트 이동 ↔ 목록 스크롤을 한 동작으로 이어서 ----------
    let sg = null;
    const rubber = (over, dim) => (1 - 1 / (over * .55 / dim + 1)) * dim;
    sheet.addEventListener('pointerdown', e => {
      if (sg || e.button > 0) return;
      try { sheet.setPointerCapture(e.pointerId); } catch (er) {}
      if (sheetAnim) { sheetAnim.stop(); sheetAnim = null; }
      if (listAnim) { listAnim.stop(); listAnim = null; }
      const p = toDesign(e);
      // raw: 저항을 넣기 전 값(손가락이 실제로 간 만큼). 화면에는 끝을 넘은 만큼 고무줄처럼 덜 따라오게
      sg = { id: e.pointerId, y0: p[1], last: p[1], moved: false, v: [], target: e.target, sheetMoved: false, scrolled: false,
        rawY: st.sheetY, rawS: st.scroll, top: p[1] - st.sheetY };
      const c = e.target.closest && e.target.closest('.lm-card');
      if (c) { sg.card = c; c._a = c.animate([{ scale: '1' }, { scale: '.985' }], { duration: 140, easing: 'cubic-bezier(.25,.1,.25,1)', fill: 'forwards' }); }
    });
    const release = c => { if (c && c._a) { const a = c._a; c._a = null; a.playbackRate = -.55; a.play(); a.onfinish = () => a.cancel(); } };
    sheet.addEventListener('pointermove', e => {
      if (!sg || e.pointerId !== sg.id) return;
      const y = toDesign(e)[1];
      if (!sg.moved && Math.abs(y - sg.y0) < 6) return;
      if (!sg.moved) { sg.moved = true; release(sg.card); sg.last = y; }
      let dy = y - sg.last; sg.last = y;
      const now = performance.now(); sg.v.push([now, y]); while (sg.v.length > 2 && now - sg.v[0][0] > 90) sg.v.shift();
      if (mode === 'detail') {                         // 상세: 아래로 끌면 내려가고, 위로는 살짝만
        sg.rawY += dy; sg.sheetMoved = true;
        setSheet(sg.rawY < SNAP.detail ? SNAP.detail - rubber(SNAP.detail - sg.rawY, 60) : sg.rawY);
        return;
      }
      if (dy < 0) {                                    // 위로: 시트가 끝까지 올라간 다음 목록이 스크롤
        if (sg.rawY > SNAP.full) { const take = Math.max(dy, SNAP.full - sg.rawY); sg.rawY += take; dy -= take; sg.sheetMoved = true; }
        if (dy < 0) { sg.rawS -= dy; sg.scrolled = true; }
      } else if (dy > 0) {                             // 아래로: 목록이 맨 위로 돌아온 다음 시트가 내려감
        if (sg.rawS > 0) { const take = Math.min(dy, sg.rawS); sg.rawS -= take; dy -= take; sg.scrolled = true; }
        if (dy > 0) { sg.rawY += dy; sg.sheetMoved = true; }
      }
      setSheet(sg.rawY <= SNAP.low ? sg.rawY : SNAP.low + rubber(sg.rawY - SNAP.low, 70));
      const m = maxScroll();
      setScroll(sg.rawS <= m ? sg.rawS : m + rubber(sg.rawS - m, 80));
    });
    function sheetUp(e) {
      if (!sg || e.pointerId !== sg.id) return;
      const s = sg; sg = null;
      release(s.card);
      if (!s.moved) { sheetTap(s.target, s.top); return; }
      let v = 0;                                        // 아래로 + (디자인 px/ms)
      if (s.v.length >= 2) { const a = s.v[0], b = s.v[s.v.length - 1]; if (performance.now() - b[0] < 80) v = (b[1] - a[1]) / Math.max(16, b[0] - a[0]); }
      if (mode === 'detail') {
        if (st.sheetY > SNAP.detail + 60 || v > .45) deselect(); else sheetTo(SNAP.detail, 320);   // 12-05 조금만 내려도 목록으로
        return;
      }
      const m = maxScroll();
      const order = [SNAP.full, SNAP.mid, SNAP.low];
      const atSnap = order.some(y => Math.abs(y - st.sheetY) < .5);
      if (!atSnap) {
        let target;
        if (Math.abs(v) > .45) {                       // 빠르게 밀면 그 방향 다음 단계
          target = v < 0 ? [...order].reverse().find(y => y < st.sheetY - 1) : order.find(y => y > st.sheetY + 1);
          if (target == null) target = v < 0 ? SNAP.full : SNAP.low;
        } else {
          const proj = st.sheetY + v * 160;
          target = order.reduce((a, b) => Math.abs(b - proj) < Math.abs(a - proj) ? b : a);
        }
        sheetTo(target, 380);
      }
      if (st.scroll > m + .5) { const s0 = st.scroll; listAnim = tween(320, E_SOFT, u => setScroll(s0 + (m - s0) * u), () => { listAnim = null; }); return; }
      if (atSnap && s.scrolled && Math.abs(v) > .05) {   // 목록 관성 스크롤
        let vv = -v, last = 0;
        listAnim = play(now => {
          if (!last) { last = now; return; }
          const dt = Math.min(32, now - last); last = now;
          let ns = st.scroll + vv * dt; vv *= Math.exp(-dt / 325);
          const mm = maxScroll();
          if (ns < 0 || ns > mm) { setScroll(Math.max(0, Math.min(mm, ns))); listAnim = null; return false; }
          setScroll(ns);
          if (Math.abs(vv) < .02) { listAnim = null; return false; }
        });
      }
    }
    sheet.addEventListener('pointerup', sheetUp);
    sheet.addEventListener('pointercancel', e => { if (sg && e.pointerId === sg.id) { release(sg.card); sg = null; sheetTo(nearestSnap()); } });
    const nearestSnap = () => mode === 'detail' ? SNAP.detail : [SNAP.full, SNAP.mid, SNAP.low].reduce((a, b) => Math.abs(b - st.sheetY) < Math.abs(a - st.sheetY) ? b : a);
    sheet.addEventListener('wheel', e => {             // 컴퓨터: 시트 위 스크롤 = 목록 스크롤(맨 위에서 더 올리면 시트가 커짐)
      e.preventDefault();
      if (mode === 'detail') return;
      const dy = e.deltaY;
      if (dy > 0 && st.sheetY > SNAP.full + 1) { sheetTo(st.sheetY > SNAP.mid + 1 ? SNAP.mid : SNAP.full, 380); return; }
      if (dy < 0 && st.scroll <= 0) { if (!sheetAnim && dy < -8) sheetTo(st.sheetY < SNAP.mid - 1 ? SNAP.mid : SNAP.low, 380); return; }
      setScroll(Math.max(0, Math.min(maxScroll(), st.scroll + dy)));
    }, { passive: false });
    function sheetTap(t, top) {
      if (!t || !t.closest) return;
      if (D.btn && D.btn.contains(t)) { api.toast('전시에서는 지도 앱을 열 수 없어요'); return; }
      const c = t.closest('.lm-card');
      if (c) { select(+c.dataset.gym, true); return; }
      for (const k in chips) if (chips[k].contains(t)) {
        if (st.filter === k) return;
        st.filter = k; paintChips(); setScroll(0); fillList();
        list.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        return;
      }
      if (top < 26 && mode !== 'detail')              // 손잡이 줄을 누르면 한 단계씩(중간 ↔ 크게, 작게 → 중간)
        sheetTo(st.sheetY < SNAP.mid - 1 || st.sheetY > SNAP.mid + 1 ? SNAP.mid : SNAP.full, 400);
    }

    // ---------- 처음 상태 ----------
    if (!st.init) {                                    // Figma처럼 내 위치가 왼쪽 아래, 가까운 헬스장이 위에 보이게
      st.init = true;
      const k = 2 ** st.z;
      st.cx = MEX - (USER_C[0] - W / 2) / k; st.cy = MEY - (USER_C[1] - H / 2) / k;
      st.q = viewKey();
    }
    clamp();
    paintChips();
    if (st.sel != null) { mode = 'detail'; wrap.style.visibility = 'hidden'; detail.style.visibility = 'visible'; fillDetail(GY[st.sel]); pins.forEach(paintPin); }
    else { detail.style.visibility = 'hidden'; }
    fillList();
    setScroll(Math.min(st.scroll, maxScroll()));
    setSheet(mode === 'detail' ? SNAP.detail : [SNAP.full, SNAP.mid, SNAP.low].reduce((a, b) => Math.abs(b - st.sheetY) < Math.abs(a - st.sheetY) ? b : a));
    dirty = true; render();
    // 개발·점검용
    window.__map = { st, zoomAt: (z, x, y) => { zoomAt(z, x == null ? W / 2 : x, y == null ? H / 2 : y); kick(); }, flyTo, select, deselect, sheetTo, setScroll, SNAP, labels, pins, GY, render: () => { dirty = true; kick(); } };
  }

  // 처음으로 돌아갈 때(오래 안 만짐) 지도도 처음 모습으로: 내 위치 중심·확대 15.9·필터 전체·시트 중간
  const ST0 = Object.assign({}, st);
  function reset() { Object.assign(st, ST0); }
  window.LIVEMAP = { sid: SID, mount, reset };
})();
