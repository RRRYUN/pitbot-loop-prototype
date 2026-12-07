/* 12-05 팀 피드백(Figma 노란 상자) 중 Figma 연결만으로는 안 되는 화면 동작 — app.js가 부름
   - 03-01 추천 캐러셀: 손을 떼면 한 장씩(확대된 아이폰에서 CSS 스냅이 조금씩 밀리던 것)
   - 03-02 루틴 상세: 칩 → 그 구역으로 스크롤, 스크롤하면 칩이 따라 바뀜, 칩 줄은 머리 아래 붙음
   - 검색·필터 결과 '내 신체 데이터 기준' 펼침
   - UI-01-10 체중 기록 눈금 끌기(0.1kg)
   - 자세 영상 재생·일시정지 단추
   - 06-07 대체 운동 순서 조정(손잡이로 끌어 바꾸고 저장)
   - 별점 및 후기-7 키·몸무게 범위 막대
   느낌은 app.js와 같게: 잔잔하게, 튕김 없음 */
(function () {
  'use strict';
  const WX = window.WEBX || {}, EX = WX.EXTRA || {}, ACC = WX.ACC || {};
  let A = null;
  const st = { order: null };
  const q = (root, id) => root.querySelector(`[data-id="${CSS.escape(id)}"]`);
  const txt = el => el && (el.querySelector('span') || el);
  // 손가락 위치를 getBoundingClientRect와 같은 단위로(크롬은 확대 반영, 사파리는 확대 전 값)
  const fx = e => e.clientX * A.zr() / A.Z(), fy = e => e.clientY * A.zr() / A.Z();
  const ease = u => 1 - Math.pow(1 - u, 3);
  function tween(from, to, ms, step, done) {
    const t0 = performance.now();
    let raf = 0;
    const tick = now => { const u = Math.min(1, (now - t0) / ms); step(from + (to - from) * ease(u)); if (u < 1) raf = requestAnimationFrame(tick); else if (done) done(); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }

  // ---------- 03-01 추천 캐러셀: 한 장씩 ----------
  function pager(c) {
    c.style.scrollSnapType = 'none'; c.style.overflowX = 'hidden'; c.style.touchAction = 'pan-y';
    [...c.children].forEach(x => { x.style.scrollSnapAlign = 'none'; });
    const cards = () => [...c.children].filter(x => !x.hidden && x.getClientRects().length);
    const step = () => { const k = cards(); return k.length > 1 ? k[1].offsetLeft - k[0].offsetLeft : c.clientWidth; };
    let d = null, stop = null;
    c.addEventListener('pointerdown', e => { if (stop) stop(); d = { x: e.clientX, y: e.clientY, sl: c.scrollLeft, t: performance.now(), h: null }; }, { passive: true });
    c.addEventListener('pointermove', e => {
      if (!d) return;
      const dx = (e.clientX - d.x) / A.Z(), dy = (e.clientY - d.y) / A.Z();
      if (d.h === null && Math.hypot(dx, dy) > 6) { d.h = Math.abs(dx) > Math.abs(dy); if (d.h) try { c.setPointerCapture(e.pointerId); } catch (_) {} }
      if (d.h) c.scrollLeft = d.sl - dx;
    }, { passive: true });
    const up = e => {
      if (!d) return;
      const g = d; d = null;
      if (!g.h) return;
      const dx = (e.clientX - g.x) / A.Z(), v = dx / Math.max(1, performance.now() - g.t);
      const s = step(), n = cards().length, i0 = Math.round(g.sl / s);
      let i = i0 + (dx < -40 || v < -.35 ? 1 : dx > 40 || v > .35 ? -1 : 0);
      i = Math.max(0, Math.min(n - 1, i));
      const to = Math.min(i * s, c.scrollWidth - c.clientWidth);
      stop = tween(c.scrollLeft, to, 380, x => { c.scrollLeft = x; });
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }

  // ---------- 03-02 칩 ↔ 구역 ----------
  function spy(el, cfg) {
    const sc = el.querySelector(':scope > .scroller'), inner = sc && sc.querySelector('.scr-in');
    const row = q(el, cfg.row), chips = cfg.chips.map(i => q(el, i)), secs = cfg.secs.map(i => q(el, i));
    if (!sc || !row || chips.some(x => !x) || secs.some(x => !x)) return;
    const k = () => A.zr();
    const yOf = n => (n.getBoundingClientRect().top - inner.getBoundingClientRect().top) / k();
    const band = document.createElement('div');
    band.className = 'spy-band'; band.style.background = el.style.background || '#F7F7FB';
    row.insertBefore(band, row.firstChild);
    row.style.zIndex = 6;
    let rowY = null, lock = -1, lockT = null;
    // 12-07 머리(뒤로·하트): 칩 줄이 머리 아래 붙을 즈음부터 밝은 바탕 + 아이콘 검정(내용이 아이콘 뒤로 비치지 않게)
    const H = cfg.hdr, fixed = el.querySelector(':scope > .fixed');
    let hdr = null, solid = null;
    if (H && fixed) {
      hdr = document.createElement('div');
      hdr.className = 'spy-hdr'; hdr.style.height = H.h + 'px'; hdr.style.background = band.style.background;
      const bgEl = q(fixed, H.bg);
      if (bgEl && bgEl.parentElement === fixed) bgEl.after(hdr); else fixed.insertBefore(hdr, fixed.firstChild);
      H.icons.forEach(i => { const x = q(fixed, i); if (x) x.classList.add('spy-ico'); });
    }
    const s = { sc, row, chips, secs, yOf, cfg };
    s.update = () => {
      if (rowY === null) { row.style.translate = ''; rowY = yOf(row); }
      const top = sc.scrollTop, pin = Math.max(0, top + cfg.top - rowY);
      row.style.translate = pin ? `0 ${pin}px` : '';
      row.classList.toggle('spy-pin', pin > 0);
      if (hdr) {
        const on = top + cfg.top + 12 >= rowY;
        if (on !== solid) {
          solid = on; el.classList.toggle('spy-solid', on);
          el._bar = on ? '#F7F7FB' : null;               // 상태 바 색도 머리와 같게(app.js가 이 값을 먼저 씀)
          if (A.cur && A.cur() === el && A.bar) A.bar(on ? '#F7F7FB' : null, el);
        }
      }
      const edge = top + cfg.top + row.offsetHeight + 24;
      let act = 0;
      secs.forEach((x, i) => { if (yOf(x) <= edge) act = i; });
      if (top + sc.clientHeight >= sc.scrollHeight - 2) act = secs.length - 1;
      if (lock >= 0) act = lock;
      chips.forEach((c, i) => c.classList.toggle('spy-on', i === act));
    };
    s.go = i => {
      const to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, yOf(secs[i]) - (cfg.top + row.offsetHeight + 16)));
      lock = i; s.update();
      clearTimeout(lockT);
      const stop = tween(sc.scrollTop, to, 460, x => { sc.scrollTop = x; }, () => { lockT = setTimeout(() => { lock = -1; s.update(); }, 80); });
      sc.addEventListener('pointerdown', () => { stop(); lock = -1; }, { once: true, passive: true });
    };
    sc.addEventListener('scroll', s.update, { passive: true });
    el._spy = s;
    requestAnimationFrame(s.update);
  }

  // ---------- '내 신체 데이터 기준' 펼침 ----------
  function acc(el) {
    const cfg = ACC[el.dataset.id]; if (!cfg) return;
    let body = el.querySelector(':scope > .wacc');
    const open = el.dataset.open !== '1';
    const h0 = el.getBoundingClientRect().height / A.zr();
    if (!body) {
      body = document.createElement('div'); body.className = 'wacc';
      body.innerHTML = '<div class="wacc-in">' + cfg.rows.map(r => `<div class="wacc-row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('') +
        (cfg.note ? `<p class="wacc-note">${cfg.note}</p>` : '') + '</div>';
      el.appendChild(body);
    }
    el.dataset.open = open ? '1' : '';
    const chev = el.querySelector('[data-n^="Icon/Normal/Chevron"]');
    if (chev) [...chev.children].forEach(c => { c.style.rotate = open ? '180deg' : ''; });   // 아이콘 안쪽을 돌려야 제자리에서 돎
    if (el.dataset.h0 === undefined) el.dataset.h0 = el.style.height || '';
    body.hidden = !open;
    el.style.height = open ? 'auto' : el.dataset.h0;
    const h1 = el.getBoundingClientRect().height / A.zr();
    if (!A.NOANIM) {
      el.style.overflow = 'hidden';
      el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 300, easing: A.EASE_SOFT }).onfinish = () => { el.style.overflow = ''; };
      if (open) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 60, easing: 'ease-out', fill: 'backwards' });
    }
    const scr = el.closest('.screen'); setTimeout(() => A.fit(scr), 320);
  }

  // ---------- UI-01-10 체중 눈금 ----------
  function ruler(el, cfg) {
    const r = q(el, cfg.ruler), ind = q(el, cfg.ind), val = q(el, cfg.val);
    if (!r || !ind) return;
    const kids = [...r.children].filter(n => n !== ind && /^(Tick|Label) /.test(n.dataset.n || ''));
    const T = re => kids.find(n => re.test(n.dataset.n));
    const tMaj = T(/^Tick \d+\.0$/), tHalf = T(/^Tick \d+\.5$/), tMin = T(/^Tick \d+\.[1-46-9]$/), tLab = T(/^Label /);
    if (!tMaj || !tMin || !tLab) return;
    const v0 = parseFloat(tMaj.dataset.n.slice(5)), x0 = parseFloat(tMaj.style.left);
    const X = x0 + (61 - .1 - v0) * 100;              // Figma에서 60.9 눈금 자리 = 가운데 표시선 아래
    const labDx = parseFloat(tLab.style.left) - x0;
    kids.forEach(n => n.remove());
    const strip = document.createElement('div'); strip.className = 'ruler-strip';
    const mk = (tpl, x) => { const n = tpl.cloneNode(true); n.removeAttribute('data-id'); n.style.left = x + 'px'; return n; };
    for (let i = Math.round(cfg.min * 10); i <= Math.round(cfg.max * 10); i++) {
      const x = (i / 10 - cfg.min) * 100;
      strip.appendChild(mk(i % 10 === 0 ? tMaj : i % 5 === 0 && tHalf ? tHalf : tMin, x));
      if (i % 10 === 0) { const l = mk(tLab, x + labDx); txt(l).textContent = String(i / 10); strip.appendChild(l); }
    }
    r.insertBefore(strip, ind);
    r.style.overflow = 'hidden'; r.style.touchAction = 'pan-y';
    const clamp = v => Math.max(cfg.min, Math.min(cfg.max, v));
    let cur = +A.vars['web:wt'] || 60.9;
    A.vars['web:wt_tmp'] = cur;
    const place = v => { strip.style.translate = `${X - (v - cfg.min) * 100}px 0`; const s = (Math.round(v * 10) / 10).toFixed(1); if (txt(val).textContent !== s) txt(val).textContent = s; };
    place(cur);
    let d = null, stop = null;
    r.addEventListener('pointerdown', e => { if (stop) stop(); d = { x: e.clientX, y: e.clientY, v: cur, h: null }; try { r.setPointerCapture(e.pointerId); } catch (err) {} });
    r.addEventListener('pointermove', e => {
      if (!d) return;
      const dx = (e.clientX - d.x) / A.Z(), dy = (e.clientY - d.y) / A.Z();
      if (d.h === null && Math.hypot(dx, dy) > 4) d.h = Math.abs(dx) >= Math.abs(dy);
      if (!d.h) return;
      cur = clamp(d.v - dx / 100); place(cur);
    });
    const up = () => {
      if (!d) return; d = null;
      const to = clamp(Math.round(cur * 10) / 10);
      stop = tween(cur, to, 180, v => { cur = v; place(v); }, () => { cur = to; A.vars['web:wt_tmp'] = to; A.apply(el, false); });
    };
    r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
  }

  // ---------- 자세 영상 재생·일시정지 ----------
  const PLAY = '<svg class="vp-play" width="24" height="24" viewBox="0 0 24 24" style="position:absolute;left:0;top:0"><path d="M8.5 6.2v11.6c0 .8.9 1.3 1.6.9l9-5.8c.6-.4.6-1.3 0-1.7l-9-5.8c-.7-.4-1.6.1-1.6.8z" fill="none" stroke="rgba(17,17,17,1)" stroke-width="2" stroke-linejoin="round"/></svg>';
  function vplay(el) {
    const ic = el.querySelector('[data-n="akar-icons:pause"]'); if (!ic) return;
    const paused = el.dataset.paused !== '1';
    el.dataset.paused = paused ? '1' : '';
    let p = ic.querySelector('.vp-play');
    if (!p) { ic.insertAdjacentHTML('beforeend', PLAY); p = ic.querySelector('.vp-play'); }
    const bars = ic.querySelector(':scope > [data-n="Vector"]');
    const a = paused ? p : bars, b = paused ? bars : p;
    if (a) { a.style.display = ''; if (!A.NOANIM) a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }); }
    if (b) b.style.display = 'none';
  }

  // ---------- 06-07 순서 조정 ----------
  function reorderInit(el, cfg) {
    const list = q(el, cfg.list); if (!list) return;
    const rows = cfg.rows.map(i => q(el, i)).filter(Boolean);
    if (st.order) { st.order.forEach(id => { const r = rows.find(x => x.dataset.id === id); if (r) list.appendChild(r); }); renumber(el, cfg); }
    let d = null;
    list.addEventListener('pointerdown', e => {
      if (!A.vars['web:ro/on']) return;
      const row = rows.find(r => r.contains(e.target)); if (!row) return;
      d = { row, y: e.clientY, dy: 0 };
      try { row.setPointerCapture(e.pointerId); } catch (err) {}
      row.style.zIndex = 5; row.classList.add('ro-drag');
    });
    list.addEventListener('pointermove', e => {
      if (!d) return;
      const row = d.row;
      d.dy = (e.clientY - d.y) / A.Z();
      const order = [...list.children].filter(r => rows.includes(r)), i = order.indexOf(row);
      const swap = (other, down) => {
        const t0 = other.offsetTop, r0 = row.offsetTop;
        list.insertBefore(down ? other : row, down ? row : other);
        const moved = row.offsetTop - r0;
        d.y += moved * A.Z(); d.dy -= moved;
        if (!A.NOANIM) other.animate([{ translate: `0 ${t0 - other.offsetTop}px` }, { translate: '0 0' }], { duration: 220, easing: A.EASE_SOFT });
      };
      const next = order[i + 1], prev = order[i - 1];
      if (next && d.dy > (next.offsetTop - row.offsetTop) / 2) swap(next, true);
      else if (prev && d.dy < (prev.offsetTop - row.offsetTop) / 2) swap(prev, false);
      row.style.translate = `0 ${d.dy}px`;
    });
    const up = () => {
      if (!d) return;
      const { row, dy } = d; d = null;
      row.style.translate = ''; row.classList.remove('ro-drag');
      if (!A.NOANIM) row.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 200, easing: A.EASE_SOFT }).onfinish = () => { row.style.zIndex = ''; };
      else row.style.zIndex = '';
    };
    list.addEventListener('pointerup', up); list.addEventListener('pointercancel', up);
  }
  function renumber(el, cfg) {
    const list = q(el, cfg.list); if (!list) return;
    const rows = [...list.children].filter(r => cfg.rows.includes(r.dataset.id));
    rows.forEach((r, i) => {
      const t = cfg.nums.map(id => r.querySelector(`[data-id="${CSS.escape(id)}"]`)).find(Boolean);
      if (t) txt(t).textContent = String(i + 1);
    });
    return rows.map(r => r.dataset.id);
  }

  // ---------- 별점 및 후기-7 범위 막대 ----------
  function ranges(el, all) {
    Object.entries(all).forEach(([key, s]) => {
      const g = q(el, s.grp), bar = q(el, s.bar), h1 = q(el, s.h1), h2 = q(el, s.h2);
      if (!g || !bar || !h1 || !h2) return;
      const vlo = 'web:rv/' + key + 'lo', vhi = 'web:rv/' + key + 'hi';
      const pos = v => s.c1 + (v - s.lo) * s.ppu;
      g.classList.add('rng'); g.style.touchAction = 'none';
      const draw = () => {
        const a = pos(+A.vars[vlo]), b = pos(+A.vars[vhi]);
        h1.style.left = (a - s.hw) + 'px'; h2.style.left = (b - s.hw) + 'px';
        bar.style.left = a + 'px'; bar.style.width = Math.max(0, b - a) + 'px';
      };
      g._draw = draw; draw();
      let d = null;
      g.addEventListener('pointerdown', e => {
        const r = g.getBoundingClientRect(), x = (fx(e) - r.left) / A.zr();
        const a = pos(+A.vars[vlo]), b = pos(+A.vars[vhi]);
        const which = Math.abs(x - a) <= Math.abs(x - b) ? (x > b ? vhi : vlo) : vhi;
        d = { which, x0: e.clientX, v0: +A.vars[which] };
        try { g.setPointerCapture(e.pointerId); } catch (err) {}
        e.stopPropagation();
      });
      g.addEventListener('pointermove', e => {
        if (!d) return;
        let v = Math.round(d.v0 + (e.clientX - d.x0) / A.Z() / s.ppu);
        if (d.which === vlo) v = Math.max(s.min, Math.min(+A.vars[vhi] - 1, v));
        else v = Math.min(s.max, Math.max(+A.vars[vlo] + 1, v));
        if (v === +A.vars[d.which]) return;
        A.vars[d.which] = v; draw(); A.apply(el, false);
      });
      const up = () => { d = null; };
      g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    });
  }

  window.EXTRAS = {
    init(api) { A = api; },
    reset() { st.order = null; },
    build(el, id) {
      el.querySelectorAll('[data-carousel][data-page]').forEach(pager);
      if (EX.spy && EX.spy[id]) spy(el, EX.spy[id]);
      if (EX.ruler && EX.ruler[id]) ruler(el, EX.ruler[id]);
      if (EX.reorder && EX.reorder[id]) reorderInit(el, EX.reorder[id]);
      if (EX.rv7range && el.querySelector('[data-range]')) ranges(el, EX.rv7range);
    },
    sync(root) {
      if (!root || !root.querySelectorAll) return;
      root.querySelectorAll('[data-range]').forEach(g => { if (g._draw) g._draw(); });
      const on = !!A.vars['web:ro/on'];
      Object.values(EX.reorder || {}).forEach(cfg => { const l = q(root, cfg.list); if (l) { l.classList.toggle('ro-on', on); l.style.touchAction = on ? 'none' : ''; } });
    },
    fn(name, el) {
      const scr = el && el.closest ? el.closest('.screen') : null;
      if (name === 'acc') return acc(el.closest('[data-id]'));
      if (name === 'vplay') return vplay(el);
      if (name === 'spy' && scr && scr._spy) { const i = scr._spy.chips.indexOf(el); if (i >= 0) scr._spy.go(i); return; }
      if (name === 'reorder_save' && scr) {
        const cfg = EX.reorder && EX.reorder[scr.dataset.sid]; if (!cfg) return;
        st.order = renumber(scr, cfg);
      }
    },
  };
})();
