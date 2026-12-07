/* PITBOT 전시용 웹 프로토타입 재생기
   - 화면: window.SCREENS (convert.py가 Figma에서 만든 HTML)
   - 연결: window.IX (Figma 연결 그대로), 변수: window.VARS
   - 느낌(12-02 3차): 부드럽고 잔잔하게. 튕김·커졌다 줄어드는 동작 없음.
     누르면 버튼·칩은 아주 살짝 작아졌다가 천천히 돌아오고, 입력칸은 반응 없음. 선택 모양은 서서히 바뀜(크로스페이드).
   - 스플래시: 온라인전시 히어로 영상(앱소개_v3) splash를 그대로(물결 영상 + Figma 로고 벡터, 원본 시간표·곡선) */
(function () {
  'use strict';
  const S = window.SCREENS, IX = window.IX || {}, ORDER = window.ORDER || [];
  const app = document.getElementById('app');
  const qs = new URLSearchParams(location.search);
  const DEV = !!qs.get('dev');
  const NOANIM = !!qs.get('noanim');
  // 전시: 20초 동안 아무도 안 만지고 화면도 스스로 넘어가지 않으면 처음(스플래시 → 01-01)으로. 20초 = Figma 후기 등록 끝 화면의 '20초 뒤 스플래시' 값
  // (12-03 잠시 꺼 뒀다가 12-04 사용자 요청으로 다시 켬 → 12-06 사용자 요청으로 다시 끔. 켜려면 true) 개발용 ?idle=<초>로 시간만 바꿔 시험
  const IDLE_MS = (+qs.get('idle') || 20) * 1000;
  const IDLE_ON = false;
  const EASE_IOS = 'cubic-bezier(.32,.72,0,1)';      // 화면 넘김(아이폰 기본 감속)
  const EASE_SOFT = 'cubic-bezier(.25,.1,.25,1)';    // 잔잔한 등장·펼침
  const EASE_INOUT = 'cubic-bezier(.45,0,.25,1)';
  const FIRST = ORDER.find(id => /^01-01/.test(S[id].name)) || ORDER[0];

  // ---------- 화면 크기 ----------
  // 폭: 디자인 402 → 기기 폭. 높이: 브라우저가 실제로 그려 주는 영역(position:fixed인 body의 크기) 끝까지.
  // 기기 높이(screen.height)는 쓰지 않음 — iOS 26.1 이후 일부 버전은 홈 화면 앱 맨 위에 시스템 띠를 그리고 웹 화면을 그만큼 내려서,
  // 기기 높이로 잡으면 아래 버튼이 화면 밖으로 밀려 가려짐(WebKit 버그 301994).
  // 상태 바 자리: 웹 화면이 상태 바 뒤까지 그려지면(안전 영역 위 > 0) 디자인 그대로 두고,
  // 상태 바 아래에서 시작하면(사파리 탭·시스템 띠) 디자인 속 상태 바 칸(54)을 위로 잘라 내 머리가 빈칸 없이 바로 붙게 함.
  // 바탕색(html·body·theme-color)은 바꾸지 않음 — 사파리 26은 위·아래 막대 색을 body 바탕에서 가져가서, 바꾸면 막대 색이 화면마다 바뀜.
  const SB = 54;
  let Z = 1, CROP = 0, VHD = 874;   // VHD: 화면 높이(디자인 px, 잘라 낸 상태 바 칸 포함)
  const FW = +qs.get('w') || 0, FH = +qs.get('h') || 0;   // 개발용: 기기 크기 강제
  const SAT = qs.get('sat');                                // 개발용: 위 안전 영역(상태 바 뒤까지 그려지는지) 강제
  // 넓은 화면(노트북·태블릿, Claude 페이지를 컴퓨터로 볼 때): 402×874 폰 크기로 가운데에 놓음. 폰에서는 그대로 꽉 채움
  let FR = false;
  const isFramed = () => !FW && (window.innerWidth > 560 || window.innerWidth > window.innerHeight * .72);
  const SAB = qs.get('sab');                                // 개발용: 아래 안전 영역 강제
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  function area() {
    if (FW) return { W: FW, H: FH || 874, top: SAT != null ? +SAT : 59, bot: SAB != null ? +SAB : 34 };
    const r = document.body.getBoundingClientRect(), cs = getComputedStyle(probe);
    return { W: r.width || window.innerWidth, H: r.height || window.innerHeight,
      top: SAT != null ? +SAT : parseFloat(cs.height) || 0, bot: SAB != null ? +SAB : parseFloat(cs.paddingBottom) || 0 };
  }
  let fitKey = '';
  function fit() {
    FR = isFramed();
    document.documentElement.classList.toggle('framed', FR);
    if (FR) {
      const W = window.innerWidth, H = window.innerHeight;
      const k = 'F' + W + 'x' + H; if (k === fitKey) return; fitKey = k;
      Z = Math.max(.3, Math.min(1, (H - 40) / 874, (W - 32) / 402));
      CROP = 0;
      app.style.zoom = Z;
      app.style.left = ((W - 402 * Z) / 2 / Z) + 'px';
      app.style.top = ((H - 874 * Z) / 2 / Z) + 'px';
      VHD = 874;
      document.documentElement.style.setProperty('--vh', '874px');
      document.documentElement.style.setProperty('--crop', '0px');
      return;
    }
    const a = area();
    const k = a.W + 'x' + a.H + '/' + a.top + '/' + a.bot; if (k === fitKey) return; fitKey = k;
    Z = a.W / 402;
    CROP = a.top > 0 ? 0 : SB;
    // 아래: 디자인에는 홈 바 칸(34)이 들어 있음. 그보다 큰 것이 아래를 덮으면(예: 사파리 떠 있는 탭 막대) 그만큼 화면을 줄여 버튼이 안 가려지게
    const lift = a.bot / Z > 34 + 8 ? a.bot / Z - 34 : 0;
    a.H -= lift * Z;
    app.style.zoom = Z;
    app.style.left = '0px';
    app.style.top = (-CROP) + 'px';
    VHD = a.H / Z + CROP;
    document.documentElement.style.setProperty('--vh', VHD + 'px');
    document.documentElement.style.setProperty('--crop', CROP + 'px');
  }
  // ---------- iOS 홈 화면 앱: 상태 바 불투명 ----------
  // index.html에 black-translucent를 쓰지 않음 → 웹 화면은 상태 바 아래에서 시작(안전 영역 위 = 0 → 디자인 상태 바 칸 54를 잘라 냄, fit()).
  // 상태 바는 페이지 색을 따라가므로 화면이 바뀔 때마다 그 화면 맨 위 색(data/topc.js)으로 맞춰 '위에 다른 색 박스'가 안 보이게(setBar).
  // (12-04 오전의 '문서를 기기 높이만큼 길게' 우회는 위에 띠가 남고 버튼이 밀리는 원인이 될 수 있어 뺌)
  const root = document.documentElement;
  const STANDALONE = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || !!qs.get('sa');
  if (STANDALONE) root.classList.add('sa');
  const TALL = 'off', tallLog = [];      // 진단 창 표시용(우회를 뺐으므로 늘 off)
  const refit = () => { fit(); };
  refit();
  if (STANDALONE) {
    // 문서가 1px이라도 남아 스크롤되면 늘 맨 위로
    window.addEventListener('scroll', () => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); }, { passive: true });
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let barC = '', barT = null;
  function setBar(c, delay) {
    if (!STANDALONE || FR || FW || !c) return;
    clearTimeout(barT);
    const go = () => {
      if (c === barC) return;
      barC = c;
      if (themeMeta) themeMeta.content = c;
      root.style.backgroundColor = c; document.body.style.backgroundColor = c;
    };
    if (delay > 0) barT = setTimeout(go, delay); else go();
  }
  const TOPC = window.TOPC || {};
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  function overC(base, css) {          // 시트 뒤 어둡게 막(rgba)을 아래 화면 맨 위 색에 덮은 색
    const m = /rgba?\(([^)]+)\)/.exec(css || ''); if (!m) return base;
    const v = m[1].split(',').map(parseFloat), al = v.length > 3 ? v[3] : 1, b = hex(base);
    return '#' + [0, 1, 2].map(i => Math.round(v[i] * al + b[i] * (1 - al)).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  // 크기는 기기를 돌리거나 창 크기가 바뀔 때만 다시 잼(키보드·확대가 없는 화면이라 visualViewport는 안 봄)
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', () => setTimeout(refit, 300));
  if (window.ResizeObserver) new ResizeObserver(refit).observe(document.body);
  // getBoundingClientRect 값 ÷ zr() = 디자인 px. 크롬은 확대가 반영된 값(zr=Z), 사파리(WebKit)는 확대 전 값(zr=1)을 줌.
  // 손가락 위치(clientX·Y)는 두 브라우저 모두 실제 화면 px라서 디자인 px로 바꿀 때는 Z로 나눔.
  const zr = () => (app.getBoundingClientRect().width / 402) || Z || 1;
  const bootEl = document.getElementById('boot');
  const unboot = () => { if (bootEl && bootEl.isConnected) bootEl.remove(); };

  // ---------- 변수 ----------
  const vars = {};
  function resetVars() { for (const [id, v] of Object.entries(window.VARS || {})) vars[id] = v.default; if (window.EXTRAS) window.EXTRAS.reset(); }
  resetVars();
  function evalData(d) {
    if (d == null) return undefined;
    if (d.type === 'VARIABLE_ALIAS') { const id = d.value && d.value.id; return vars[id]; }
    if (d.type === 'EXPRESSION') {
      const e = d.value, a = (e.expressionArguments || []).map(evalData);
      switch (e.expressionFunction) {
        case 'EQUALS': return String(a[0]) === String(a[1]);
        case 'NOT_EQUAL': return String(a[0]) !== String(a[1]);
        case 'AND': return a.every(Boolean);
        case 'OR': return a.some(Boolean);
        case 'NOT': return !a[0];
        case 'NEGATE': return -a[0];
        case 'ADDITION': return (typeof a[0] === 'string' || typeof a[1] === 'string') ? String(a[0]) + String(a[1]) : a[0] + a[1];
        case 'SUBTRACTION': return a[0] - a[1];
        case 'MULTIPLICATION': return a[0] * a[1];
        case 'DIVISION': return a[0] / a[1];
        case 'GREATER_THAN': return a[0] > a[1];
        case 'GREATER_THAN_OR_EQUAL': return a[0] >= a[1];
        case 'LESS_THAN': return a[0] < a[1];
        case 'LESS_THAN_OR_EQUAL': return a[0] <= a[1];
      }
      return undefined;
    }
    return d.value;
  }

  // ---------- 상태가 바뀔 때: 크기 변화 없이 잔잔하게 ----------
  function setVis(el, show, animate) {
    if (el.hidden === !show) return;
    if (!animate) { el.hidden = !show; return; }
    if (el.style.position === 'absolute') {   // 위에 덮는 모양: 페이드만
      if (show) { el.hidden = false; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
      else { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out' }); a.onfinish = () => { el.hidden = true; }; }
      return;
    }
    // 흐름 안 요소(아코디언·펼침 목록): 높이로 천천히 열고 닫기
    const h0 = el.getBoundingClientRect().height;
    if (show) {
      el.hidden = false;
      const h = el.getBoundingClientRect().height / zr();
      el.style.overflow = 'hidden';
      el.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 320, easing: EASE_SOFT }).onfinish = () => { el.style.overflow = ''; };
    } else {
      const h = h0 / zr();
      el.style.overflow = 'hidden';
      el.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: EASE_SOFT }).onfinish = () => { el.hidden = true; el.style.overflow = ''; };
    }
  }
  // 요소가 부모(offsetParent) 안에서 놓인 자리(디자인 px)
  function localBox(el) {
    const op = el.offsetParent; if (!op || !app.contains(op)) return null;
    const k = zr(), r = el.getBoundingClientRect(), pr = op.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: (r.left - pr.left) / k + op.scrollLeft - op.clientLeft, y: (r.top - pr.top) / k + op.scrollTop - op.clientTop, w: r.width / k, h: r.height / k };
  }
  // 펼침·나타남으로 내용이 길어지면 스크롤 영역도 그만큼 늘림(버튼 밑에 내용이 숨지 않게)
  function fitScroll(scr) {
    const inner = scr && scr.querySelector(':scope > .scroller > .scr-in');
    if (!inner || !inner.dataset.cb || !scr.isConnected) return;
    if (!inner.dataset.h0) inner.dataset.h0 = parseFloat(inner.style.height);
    const h0 = +inner.dataset.h0, k = zr(), top = inner.getBoundingClientRect().top;
    let max = 0;   // 높이가 고정된 묶음 밖으로 넘친 내용까지 재려고 안쪽 요소 전부를 봄(숨겨진 것은 크기 0)
    for (const c of inner.querySelectorAll('div')) { const r = c.getBoundingClientRect(); if (r.height && r.width) max = Math.max(max, (r.bottom - top) / k); }
    inner.style.height = Math.max(h0, h0 + max - (+inner.dataset.cb)) + 'px';
    const sc = scr.querySelector(':scope > .scroller');
    if (inner.offsetHeight > VHD + 4 && !sc.dataset.lock) sc.classList.remove('noscroll');
  }
  function applyBindings(root, animate) {
    if (!root) return;
    setTimeout(() => fitScroll(root.classList && root.classList.contains('screen') ? root : root.closest && root.closest('.screen')), animate ? 380 : 0);
    const live = animate && !NOANIM;
    // 선택됨 ↔ 기본: 새 모양을 바로 깔고, 이전 모양 사본을 그 위에서 서서히 지움(크로스페이드)
    const ghosts = [];
    if (live) root.querySelectorAll('[data-var]').forEach(el => {
      const show = String(vars[el.dataset.var]) === el.dataset.val;
      if (show || el.hidden) return;
      el.getAnimations().forEach(a => a.cancel());
      const b = localBox(el);
      if (b) ghosts.push({ el, b });
    });
    // 겹쳐 놓은 선택 모양끼리 바뀔 때(예: 초급→고급): 새 모양이 위면 먼저 나타난 뒤 옛 모양을 치우고, 아래면 새 모양을 먼저 깔고 옛 모양을 지움
    // (둘이 동시에 흐려지면 그 밑 원래 모양(초급 선택)이 잠깐 비쳐 보임)
    const absShow = [], absHide = [];
    root.querySelectorAll('[data-vis]').forEach(el => {
      const show = !!vars[el.dataset.vis];
      if (el.hidden === !show) return;
      if (live && el.style.position === 'absolute') (show ? absShow : absHide).push(el);
      else setVis(el, show, live);
    });
    const paired = new Set();
    absHide.forEach(h => {
      const sh = absShow.find(x => x.parentNode === h.parentNode && !paired.has(x));
      if (!sh) { setVis(h, false, true); return; }
      paired.add(sh);
      sh.hidden = false;
      if (h.compareDocumentPosition(sh) & Node.DOCUMENT_POSITION_FOLLOWING) {
        sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }).onfinish = () => { if (!vars[h.dataset.vis]) h.hidden = true; };
      } else setVis(h, false, true);
    });
    absShow.forEach(sh => { if (!paired.has(sh)) setVis(sh, true, true); });
    // 조건이 맞아야 눌리는 버튼(예: 배송지 다 넣어야 '다음'): 꺼지면 회색, 켜지면 색이 서서히
    const EN = (window.WEBX && window.WEBX.ENABLE) || {};
    root.querySelectorAll('[data-id]').forEach(el => {
      const c = EN[el.dataset.id]; if (!c) return;
      const off = !evalData(c);
      if (el.classList.contains('is-off') === off) return;
      if (live) { const g = el.cloneNode(true); g.classList.remove('hit'); g.removeAttribute('data-id'); Object.assign(g.style, { pointerEvents: 'none', zIndex: 2 }); el.parentNode.insertBefore(g, el.nextSibling); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove(); }
      el.classList.toggle('is-off', off);
    });
    // 고른 모양(칩·목록): 변수에 따라 클래스만 바뀌고, 바뀔 때 이전 모양이 서서히 사라짐
    const SEL = (window.WEBX && window.WEBX.SELECT) || {};
    root.querySelectorAll('[data-id]').forEach(el => {
      const c = SEL[el.dataset.id]; if (!c) return;
      const on = !!evalData(c[0]);
      if (el.classList.contains(c[1]) === on) return;
      if (live && el.getClientRects().length) { const g = el.cloneNode(true); g.classList.remove('hit'); g.removeAttribute('data-id'); Object.assign(g.style, { pointerEvents: 'none', zIndex: 2, position: g.style.position === 'relative' ? 'absolute' : g.style.position }); const b = localBox(el); if (b) { Object.assign(g.style, { left: b.x + 'px', top: b.y + 'px', margin: 0 }); el.parentNode.insertBefore(g, el.nextSibling); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove(); } }
      el.classList.toggle(c[1], on);
    });
    // 상태에 따라 바뀌는 글자(예: '중급 → 고급', '결과 21개 보기')
    const TX = (window.WEBX && window.WEBX.TEXT) || {}, CNT = (window.WEBX && window.WEBX.COUNT) || {}, NUMX = (window.WEBX && window.WEBX.NUM) || {};
    root.querySelectorAll('[data-id]').forEach(el => {
      const id = el.dataset.id;
      let t = null;
      if (TX[id]) { const hit = TX[id].find(r => !r[0] || evalData(r[0])); if (hit) t = hit[1]; }
      const SUM = (window.WEBX && window.WEBX.SUM) || {};
      if (SUM[id]) { const n = SUM[id].vars.filter(v => !!vars[v] && vars[v] !== 'Default').length; t = n ? SUM[id].fmt.replace('{n}', n) : (SUM[id].zero || SUM[id].fmt.replace('{n}', 0)); }
      if (CNT[id]) {
        const c = CNT[id]; let f = 1;
        for (const cat of c.cats) { let sh = 0, any = false; for (const [v, val, w] of cat) if (String(vars[v]) === String(val)) { any = true; sh += w; } if (any) f *= Math.min(1, sh); }
        for (const [a, b, mn, mx] of c.ranges || []) f *= Math.max(0, (+vars[b] || 0) - (+vars[a] || 0)) / ((mx - mn) || 1);   // 12-05 키·몸무게 범위 비율
        t = c.fmt.replace('{n}', Math.max(1, Math.round(c.total * f)).toLocaleString('en-US'));
      }
      if (NUMX[id]) t = numText(NUMX[id]);
      if (t == null || el.textContent === t) return;
      const span = el.querySelector('span') || el;
      if (live) span.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      span.textContent = t;
    });
    root.querySelectorAll('[data-var]').forEach(el => { el.hidden = String(vars[el.dataset.var]) !== el.dataset.val; });
    ghosts.forEach(({ el, b }) => {
      const c = el.cloneNode(true);
      c.hidden = false; c.classList.remove('hit');
      [c, ...c.querySelectorAll('[data-id],[data-var],[data-vis]')].forEach(n => { n.removeAttribute('data-id'); n.removeAttribute('data-var'); n.removeAttribute('data-vis'); });
      Object.assign(c.style, { position: 'absolute', left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', margin: '0', flex: 'none', pointerEvents: 'none', transform: 'none', zIndex: 1 });
      el.parentNode.insertBefore(c, el.nextSibling);
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove();
    });
    if (window.EXTRAS) window.EXTRAS.sync(root, live);
  }
  // 12-05 숫자 변수로 만드는 글자(체중 60.9 → 기록한 값, 루틴 길이 12주 → +/−)
  function numText(c) {
    const f = v => { const x = (+v || 0) + (c.add || 0); return Math.round(x * Math.pow(10, c.dig || 0)) / Math.pow(10, c.dig || 0); };
    const a = f(vars[c.var]);
    if (c.zero && a <= 0) return c.zero;
    const s = x => x.toFixed(c.dig || 0);
    return c.fmt.replace('{v}', s(a)).replace('{a}', s(a)).replace('{b}', c.var2 ? s(f(vars[c.var2])) : '');
  }

  // ---------- 카드 캐러셀: 넘긴 위치에 맞춰 아래 점이 바뀜 ----------
  function initCarousels(el) {
    el.querySelectorAll('[data-carousel]').forEach(c => {
      const ind = el.querySelector(`[data-id="${CSS.escape(c.dataset.carousel)}"]`);
      if (!ind) return;
      const dots = [...ind.children].filter(d => !d.hidden && getComputedStyle(d).display !== 'none');
      if (dots.length < 2) return;
      const on = { w: dots[0].style.width, bg: dots[0].style.background, inner: dots[0].innerHTML }, off = { w: dots[1].style.width, bg: dots[1].style.background, inner: dots[1].innerHTML };
      let cur = 0;
      c.addEventListener('scroll', () => {
        const cards = [...c.children]; if (!cards.length) return;
        const step = cards.length > 1 ? (cards[1].offsetLeft - cards[0].offsetLeft) : c.clientWidth;
        const i = Math.max(0, Math.min(dots.length - 1, Math.round(c.scrollLeft / step)));
        if (i === cur) return; cur = i;
        dots.forEach((d, k) => { const s = k === i ? on : off; d.style.transition = 'width .28s cubic-bezier(.25,.1,.25,1)'; d.style.width = s.w; d.innerHTML = s.inner; });
      }, { passive: true });
    });
  }

  // ---------- 화면 만들기 ----------
  // 지도 화면(R-지도 2)은 map.js가 실제 지도·시트를 얹음
  const MAPAPI = { Z: () => Z, VHD: () => VHD, toast: t => toast(t), S };
  // 12-05 팀 피드백 동작(extras.js)이 쓰는 도구
  if (window.EXTRAS) window.EXTRAS.init({ vars, zr, Z: () => Z, VHD: () => VHD, apply: (el, a) => applyBindings(el, a), fit: s => fitScroll(s), toast: t => toast(t), cur: () => cur, localBox, bar: (c, el) => setBar(c || (el && TOPC[el.dataset.sid]) || '#F7F7FB', 0), EASE_SOFT, EASE_IOS, NOANIM });
  function build(id) {
    const s = S[id];
    const el = document.createElement('div');
    el.className = 'screen';
    el.dataset.sid = id;
    el.style.background = s.bg;
    el.innerHTML = '<div class="scroller">' + s.html + '</div><div class="fixed">' + s.fixed + '</div>';
    if (s.h <= 880 || el.querySelector('.sheet-wrap')) el.querySelector('.scroller').classList.add('noscroll');
    if (((window.WEBX && window.WEBX.NOSCROLL) || []).includes(id)) { const sc = el.querySelector('.scroller'); sc.classList.add('noscroll'); sc.dataset.lock = '1'; }   // 12-05 등록 완료 화면은 스크롤 없음
    initCarousels(el);
    if (window.EXTRAS) { try { window.EXTRAS.build(el, id); } catch (err) { console.warn('extras', err); } }
    el.querySelectorAll('[data-id]').forEach(n => {
      const ix = IX[n.dataset.id];
      if (!(ix && ix.some(i => i.trigger && (i.trigger.type === 'ON_CLICK' || i.trigger.type === 'ON_PRESS')))) return;
      n.classList.add('hit');
      // 뒤로·닫기 같은 작은 아이콘(20~28px)은 손가락으로 누르기 어려움 → 보이지 않는 누름 영역을 44px 정도로 넓힘
      if (/Chevron Left|Arrow Left|Close|X ?Mark|Xmark|Icon\/Normal\/X\b|뒤로|닫기/i.test(n.dataset.n || '') && (parseFloat(n.style.width) || 99) <= 32) n.classList.add('hit-sm');
    });
    if (window.LIVEMAP && window.LIVEMAP.sid === id) { try { window.LIVEMAP.mount(el, MAPAPI); } catch (err) { console.warn('지도', err); } }
    return el;
  }

  // ---------- 화면 넘김 ----------
  let cur = null, curId = null, busy = false;
  const hist = [];
  const VEC = { LEFT: [-1, 0], RIGHT: [1, 0], TOP: [0, -1], BOTTOM: [0, 1] };
  const REV = { LEFT: 'RIGHT', RIGHT: 'LEFT', TOP: 'BOTTOM', BOTTOM: 'TOP' };
  function reverseTr(tr) {
    if (!tr) return null;
    const t = Object.assign({}, tr);
    if (t.direction) t.direction = REV[t.direction];
    if (t.type === 'MOVE_IN') t.type = 'MOVE_OUT'; else if (t.type === 'MOVE_OUT') t.type = 'MOVE_IN';
    else if (t.type === 'SLIDE_IN') t.type = 'SLIDE_OUT'; else if (t.type === 'SLIDE_OUT') t.type = 'SLIDE_IN';
    t._back = true;
    return t;
  }
  const anim = (el, kf, dur, e, extra) => el.animate(kf, Object.assign({ duration: dur, easing: e, fill: 'both' }, extra || {})).finished;
  const parts = (scr) => [...scr.querySelectorAll(':scope > .scroller > .scr-in > *, :scope > .fixed > *')];
  const has = (scr, k) => !!scr.querySelector(`[data-keep="${k}"]`);

  // 이름 경로: 같은 부모 안에 같은 이름이 여럿이면 순서(#n)까지 붙여 짝을 맞춤(예: 'Button' 두 개 → 왼쪽끼리·오른쪽끼리)
  function nameKey(n) {
    const ids = new Set(); let sib = n.previousElementSibling;   // 상태별 사본(data-var)은 같은 data-id라 한 번만 셈
    while (sib) { if (sib.dataset && sib.dataset.n === n.dataset.n && sib.dataset.id !== n.dataset.id) ids.add(sib.dataset.id); sib = sib.previousElementSibling; }
    return n.dataset.n + (ids.size ? '#' + ids.size : '');
  }
  function namePath(el, root) {
    const p = []; let n = el;
    while (n && n !== root) { if (n.dataset && n.dataset.n !== undefined) p.push(nameKey(n)); n = n.parentElement; }
    return p.reverse().join('/');
  }
  async function smart(oldEl, newEl, dur, e) {
    const oldMap = new Map();
    oldEl.querySelectorAll('[data-n]').forEach(n => { if (n.getClientRects().length === 0) return; const k = namePath(n, oldEl); if (!oldMap.has(k)) oldMap.set(k, n); });
    const jobs = [], done = new Set(), k = zr();
    newEl.querySelectorAll('[data-n]').forEach(n => {
      if (n.getClientRects().length === 0) return;
      const key = namePath(n, newEl); const o = oldMap.get(key);
      if (!o || done.has(key)) return;
      done.add(key);
      let p = n.parentElement, skip = false;
      while (p && p !== newEl) { if (p._moving) { skip = true; break; } p = p.parentElement; }
      if (skip) return;
      const a = o.getBoundingClientRect(), b = n.getBoundingClientRect();
      const oo = parseFloat(getComputedStyle(o).opacity), no = parseFloat(getComputedStyle(n).opacity);
      const dx = (a.left - b.left) / k, dy = (a.top - b.top) / k;
      const sx = b.width ? a.width / b.width : 1, sy = b.height ? a.height / b.height : 1;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01 && Math.abs(oo - no) < .01) return;
      n._moving = true;
      // 크기가 바뀌는 묶음(펼쳐지는 카드 등)은 늘리지 않고(글자가 찌그러짐) 원래 크기만큼만 보이다가 펼쳐지게(clip)
      const grow = (sx < .995 || sy < .995) && n.children.length;
      if (grow) {
        const rad = getComputedStyle(n).borderTopLeftRadius || '0px';
        const iw = Math.max(0, (b.width - a.width) / k), ih = Math.max(0, (b.height - a.height) / k);
        jobs.push(n.animate([{ translate: `${dx}px ${dy}px`, clipPath: `inset(0 ${iw}px ${ih}px 0 round ${rad})`, opacity: oo }, { translate: '0 0', clipPath: `inset(0 0 0 0 round ${rad})`, opacity: no }], { duration: dur, easing: e }).finished.then(() => { n._moving = false; }));
      } else {
        const sc = n.children.length ? '1 1' : `${sx} ${sy}`;   // 줄어드는 묶음은 크기 그대로 자리만
        jobs.push(n.animate([{ translate: `${dx}px ${dy}px`, scale: sc, transformOrigin: '0 0', opacity: oo }, { translate: '0 0', scale: '1 1', transformOrigin: '0 0', opacity: no }], { duration: dur, easing: e }).finished.then(() => { n._moving = false; }));
      }
    });
    jobs.push(anim(newEl, [{ opacity: 0 }, { opacity: 1 }], Math.min(dur, 220), 'linear'));
    oldEl.querySelectorAll(':scope > .scroller, :scope > .fixed').forEach(l => jobs.push(anim(l, [{ opacity: 1 }, { opacity: 0 }], Math.min(dur, 200), 'linear')));   // 옛 화면 내용도 함께 사라짐(바탕은 그대로 → 밝게 비치지 않음)
    await Promise.all(jobs);
  }

  // 진행 바: 새로 채워지는 칸만 왼쪽부터 천천히 차오름
  function progressAnim(oldEl, newEl, back) {
    const op = oldEl.querySelector('[data-prog]'), np = newEl.querySelector('[data-prog]');
    if (!op || !np) return;
    const segs = p => { const track = p.querySelector(':scope > div'); return track ? [...track.children] : []; };
    const os = segs(op), ns = segs(np);
    ns.forEach((seg, i) => {
      const o = os[i]; if (!o) return;
      const ob = getComputedStyle(o).backgroundImage, nb = getComputedStyle(seg).backgroundImage;
      if (ob === nb) return;
      const keep = seg.style.background;
      if (back) {   // 이전 단계로: 칠해져 있던 칸이 오른쪽에서 왼쪽으로 줄어듦(새로 칠하는 것처럼 보이지 않게)
        seg.style.background = `${ob} left center/100% 100% no-repeat, ${nb}`;
        const a = seg.animate([{ backgroundSize: '100% 100%, 100% 100%' }, { backgroundSize: '0% 100%, 100% 100%' }], { duration: 420, easing: EASE_INOUT, delay: 40, fill: 'backwards' });
        a.onfinish = () => { seg.style.background = keep; };
        return;
      }
      seg.style.background = `${nb} left center/0% 100% no-repeat, ${ob}`;
      const a = seg.animate([{ backgroundSize: '0% 100%, 100% 100%' }, { backgroundSize: '100% 100%, 100% 100%' }], { duration: 520, easing: EASE_INOUT, delay: 80, fill: 'backwards' });
      a.onfinish = () => { seg.style.background = keep; };
    });
    const nums = np.querySelector(':scope > div:last-child');
    if (nums) nums.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
  }

  // 머리(진행 바)·하단 버튼은 제자리, 가운데 내용만 잔잔하게 바뀜
  async function keepTransition(oldEl, newEl, back) {
    const keepHdr = has(oldEl, 'hdr') && has(newEl, 'hdr');
    const keepCta = has(oldEl, 'cta') && has(newEl, 'cta');
    const isKeep = el => (keepHdr && (el.dataset.keep === 'hdr' || el.dataset.n === '상단 고정 배경')) || (keepCta && el.dataset.keep === 'cta') || (keepCta && /버튼 뒤 배경|Group 1597881195/.test(el.dataset.n || ''));
    oldEl.style.zIndex = 1; newEl.style.zIndex = 2;
    const bgKeep = newEl.style.background;          // 화면 바탕색(검정 리포트 등)은 끝나고 되돌림
    newEl.style.background = 'transparent';
    const op = parts(oldEl), np = parts(newEl);
    op.filter(isKeep).forEach(el => { el.style.visibility = 'hidden'; });
    const d = back ? -1 : 1;
    const jobs = [];
    np.filter(el => !isKeep(el)).forEach(el => jobs.push(anim(el, [{ opacity: 0, translate: `${16 * d}px 0` }, { opacity: 1, translate: '0 0' }], 380, EASE_SOFT, { delay: 90 })));
    op.filter(el => !isKeep(el)).forEach(el => jobs.push(anim(el, [{ opacity: 1 }, { opacity: 0 }], 180, 'ease-out')));
    if (keepHdr) progressAnim(oldEl, newEl, back);
    await Promise.all(jobs);
    newEl.style.background = bgKeep;
    newEl.style.zIndex = ''; oldEl.style.zIndex = '';
  }
  function sameHeaderTop(a, b) {   // 하단 버튼만 같은 화면(예: 결제 단계)도 버튼은 제자리
    return !!(a.querySelector('[data-n="Frame 2147233923"]') && b.querySelector('[data-n="Frame 2147233923"]'));
  }

  async function transition(oldEl, newEl, tr) {
    if (NOANIM) return;
    const type = tr ? tr.type : 'INSTANT';
    const back = !!(tr && tr._back);
    const W = 402, H = VHD;
    const bothHdr = has(oldEl, 'hdr') && has(newEl, 'hdr');
    const bothCta = has(oldEl, 'cta') && has(newEl, 'cta') && sameHeaderTop(oldEl, newEl);
    if ((type === 'PUSH' || type === 'SLIDE_IN' || type === 'SLIDE_OUT') && (bothHdr || bothCta))
      return keepTransition(oldEl, newEl, back || (tr.direction === 'RIGHT'));
    const d = tr && tr.direction ? VEC[tr.direction] : [-1, 0];
    const into = k => `${-d[0] * W * k}px ${-d[1] * H * k}px`;
    const away = k => `${d[0] * W * k}px ${d[1] * H * k}px`;
    switch (type) {
      case 'DISSOLVE':
        await anim(newEl, [{ opacity: 0 }, { opacity: 1 }], tr.ms || 260, tr.ease || 'ease-out'); break;
      case 'PUSH': {
        if (d[1] === 0) {   // 옆으로: 새 화면은 끝까지, 이전 화면은 조금만 밀리며 살짝 어두워짐(아이폰 기본)
          await Promise.all([
            anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 460, EASE_IOS),
            anim(oldEl, [{ translate: '0 0', filter: 'brightness(1)' }, { translate: away(.25), filter: 'brightness(.95)' }], 460, EASE_IOS)]);
        } else {
          await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 480, EASE_IOS), anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 480, EASE_IOS)]);
        }
        break;
      }
      case 'MOVE_IN':
        await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 480, EASE_IOS), anim(oldEl, [{ filter: 'brightness(1)' }, { filter: 'brightness(.95)' }], 480, EASE_IOS)]); break;
      case 'MOVE_OUT':
        app.insertBefore(newEl, oldEl);
        await Promise.all([anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 420, EASE_IOS), anim(newEl, [{ filter: 'brightness(.95)' }, { filter: 'brightness(1)' }], 420, EASE_IOS)]); break;
      case 'SLIDE_IN':
        await Promise.all([anim(newEl, [{ translate: into(1) }, { translate: '0 0' }], 460, EASE_IOS), anim(oldEl, [{ translate: '0 0' }, { translate: away(.25) }], 460, EASE_IOS)]); break;
      case 'SLIDE_OUT':
        app.insertBefore(newEl, oldEl);
        await Promise.all([anim(oldEl, [{ translate: '0 0' }, { translate: away(1) }], 420, EASE_IOS), anim(newEl, [{ translate: into(.25) }, { translate: '0 0' }], 420, EASE_IOS)]); break;
      case 'SMART_ANIMATE':
      case 'SCROLL_ANIMATE':
        await smart(oldEl, newEl, 420, EASE_IOS); break;
      case 'WEB_NUM':
        await numSwap(oldEl, newEl); break;   // Figma마다 다르던 길이·튕김(0.3~0.8초, spring)을 하나로 통일
      default: break;
    }
  }

  // 12-05 카운트다운(5→1): 화면은 그대로 두고 바뀐 부분(숫자·링)만 서서히 바뀜 — 화면 전체 디졸브는 깜빡여 보였음
  async function numSwap(oldEl, newEl) {
    const leaf = root => [...root.querySelectorAll('[data-n]')].filter(n => !n.querySelector('[data-n]') && n.getClientRects().length);
    const om = new Map(); leaf(oldEl).forEach(n => { const k = namePath(n, oldEl); if (!om.has(k)) om.set(k, n); });
    const strip = h => h.replace(/ data-id="[^"]*"/g, '');
    const jobs = [];
    leaf(newEl).forEach(n => {
      const o = om.get(namePath(n, newEl));
      if (o && strip(o.outerHTML) === strip(n.outerHTML)) return;
      jobs.push(anim(n, [{ opacity: 0 }, { opacity: 1 }], 320, EASE_SOFT));
      if (o) { const b = localBox(n); if (b) { const g = o.cloneNode(true); g.removeAttribute('data-id'); Object.assign(g.style, { position: 'absolute', left: b.x + 'px', top: b.y + 'px', margin: 0, pointerEvents: 'none' }); n.parentNode.insertBefore(g, n); jobs.push(anim(g, [{ opacity: 1 }, { opacity: 0 }], 260, 'ease-out').then(() => g.remove())); } }
    });
    await Promise.all(jobs);
  }
  const isAux = id => !!(S[id] && /\((등장 애니메이션|시트 등장|시트 닫힘)\)\s*$/.test(S[id].name));
  let timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  // ---------- 바텀시트: 지금 화면 위에 딤과 시트가 올라오고, 닫으면 아래 화면이 그대로 남아 있음 ----------
  const isSheetAux = id => !!(S[id] && /\((시트 등장|시트 닫힘)\)\s*$/.test(S[id].name));
  function auxTarget(id) {   // 보조 화면이 0.01초 뒤 넘어가는 실제 화면과 그때 바꾸는 변수
    for (const it of IX[id] || []) {
      if (!it.trigger || it.trigger.type !== 'AFTER_TIMEOUT') continue;
      let dest = null; const sets = [];
      (function walk(acts) { for (const a of acts || []) { if (!a) continue; if (a.type === 'SET_VARIABLE') sets.push(a); else if (a.type === 'CONDITIONAL') { const b = (a.conditionalBlocks || []).find(b => !b.condition || evalData(b.condition)); if (b) walk(b.actions); } else if (a.type === 'NODE' && a.destinationId && !dest) dest = a.destinationId; } })(it.actions);
      if (dest) return { dest, sets };
    }
    return null;
  }
  const sheetOf = el => el && el.querySelector(':scope > .fixed > .sheet-wrap');
  async function sheetIn(el, under) {
    el.under = under;
    el.classList.add('over');                      // 바탕은 아래 화면이 대신 보여 줌
    const w = sheetOf(el), sh = w.querySelector('.sheet'), dim = w.querySelector('.sheet-dim');
    if (NOANIM) return;
    await Promise.all([anim(sh, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], 440, EASE_IOS),
      anim(dim, [{ opacity: 0 }, { opacity: 1 }], 300, 'ease-out')]);
  }
  async function sheetOut(oldEl) {
    const w = sheetOf(oldEl), sh = w.querySelector('.sheet'), dim = w.querySelector('.sheet-dim');
    if (NOANIM) return;
    const from = sh.style.transform || 'translateY(0)';   // 끌어내리던 자리에서 이어서 내려감
    await Promise.all([anim(sh, [{ transform: from }, { transform: 'translateY(100%)' }], 360, 'cubic-bezier(.4,0,.6,1)'),
      anim(dim, [{ opacity: 1 }, { opacity: 0 }], 300, 'ease-out')]);
  }
  async function sheetSwap(oldEl, el) {           // 시트 안 내용만 바뀜(예: 아코디언 펼침 화면)
    el.under = oldEl.under; if (el.under) el.classList.add('over');
    if (NOANIM) return;
    const os = sheetOf(oldEl).querySelector('.sheet'), ns = sheetOf(el).querySelector('.sheet');
    const od = sheetOf(oldEl).querySelector('.sheet-dim'); od.style.visibility = 'hidden';
    const dy = (os.getBoundingClientRect().top - ns.getBoundingClientRect().top) / zr();
    const ob = os.querySelector('.sheet-body'), nbody = ns.querySelector('.sheet-body');
    if (ob && nbody) nbody.scrollTop = ob.scrollTop;   // 펼침 화면으로 바뀌어도 보던 자리 그대로
    await Promise.all([anim(ns, [{ transform: `translateY(${dy}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 260, EASE_SOFT)]);
  }
  function closeSheet() {
    if (!cur || !sheetOf(cur) || busy) return;
    // 시트 머리의 닫기(X) 연결을 그대로 실행, 없으면 아래 화면으로
    const hdr = sheetOf(cur).querySelector('.sheet-hdr');
    for (const n of hdr ? hdr.querySelectorAll('.hit') : []) {
      const it = (IX[n.dataset.id] || []).find(i => i.trigger && i.trigger.type === 'ON_CLICK');
      const txt = JSON.stringify(it ? it.actions : '');
      if (it && (/"BACK"|"CLOSE"/.test(txt) || /시트 닫힘/.test(txt.replace(/"destinationId":"([^"]+)"/g, (m, d) => S[d] ? S[d].name : '')))) { run(it.actions, n); return; }
    }
    if (cur.under) show(cur.under.dataset.sid, null);
  }

  // ---------- 오버레이(툴팁 등): 지금 화면 위에 얹고, 아무 데나 누르면 닫힘 ----------
  function showOverlay(id) {
    if (busy || !cur) return;
    closeOverlay(true);
    const el = build(id);
    el.classList.add('overlay');
    el.style.background = 'transparent';
    applyBindings(el, false);
    const sc = cur.querySelector(':scope > .scroller');      // 아래 화면을 스크롤했으면 툴팁도 같은 자리로
    const inner = el.querySelector(':scope > .scroller > .scr-in');
    if (sc && inner && sc.scrollTop) inner.style.translate = `0 ${-sc.scrollTop}px`;
    el.under = cur;
    cur.appendChild(el);
    el.style.zIndex = 40;
    if (!NOANIM) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }
  function closeOverlay(now) {
    const o = cur && cur.querySelector(':scope > .screen.overlay');
    if (!o) return false;
    if (now || NOANIM) o.remove();
    else o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }).onfinish = () => o.remove();
    return true;
  }

  async function show(id, tr, push = true) {
    if (!S[id]) { console.warn('화면 없음', id); return; }
    if (busy) return;
    closeOverlay(true);
    if (isSheetAux(id)) {   // '시트 등장·닫힘' 보조 화면은 건너뛰고 실제 시트 동작으로
      const t = auxTarget(id);
      if (t) { t.sets.forEach(a => { vars[a.variableId] = evalData(a.variableValue); }); return show(t.dest, tr, push); }
    }
    busy = true;
    clearTimers();
    closeMenu(true);
    const old = cur;
    const reuse = old && old.under && old.under.dataset.sid === id ? old.under : null;
    const el = reuse || build(id);
    applyBindings(el, !!reuse);
    if (!reuse) app.appendChild(el);
    unboot();
    // 같은 화면의 펼침·접힘(스마트 애니메이트)은 보던 스크롤 자리를 그대로(맨 위로 튀면 펼친 내용이 안 보여 '안 된다'고 느낌)
    if (old && !reuse && tr && /SMART_ANIMATE|SCROLL_ANIMATE/.test(tr.type || '')) {
      const os_ = old.querySelector(':scope > .scroller'), ns_ = el.querySelector(':scope > .scroller');
      if (os_ && ns_ && os_.scrollTop) { fitScroll(el); ns_.classList.remove('noscroll'); ns_.scrollTop = os_.scrollTop; if (ns_.scrollHeight <= ns_.clientHeight + 1) ns_.classList.add('noscroll'); }
    }
    const newSheet = !!sheetOf(el), oldSheet = !!sheetOf(old);
    {   // 상태 바 색: 시트면 아래 화면 색 위에 어둡게 막을 덮은 색, 아니면 그 화면 맨 위 색. 넘김이 반쯤 됐을 때 바꿈
      const under = newSheet ? (oldSheet ? old && old.under : old) : null;
      const dim = newSheet && sheetOf(el).querySelector('.sheet-dim');
      const c = under ? overC(TOPC[under.dataset.sid] || '#F7F7FB', dim && dim.style.background) : (el._bar || TOPC[id] || '#F7F7FB');   // 12-07 el._bar: 화면이 스크롤로 머리 색을 바꾼 경우(03-02)
      const ty = tr && tr.type;
      const half = !old || old === el || NOANIM ? 0 : newSheet !== oldSheet ? 150 : ty === 'DISSOLVE' ? Math.round((tr.ms || 260) / 2)
        : /SMART|SCROLL/.test(ty || '') ? 210 : ty && ty !== 'INSTANT' ? 130 : 0;
      setBar(c, half);
    }
    try {
      if (old && old !== el) {
        if (newSheet && !oldSheet) { await sheetIn(el, old); }                     // 화면 위로 시트가 올라옴(아래 화면은 남김)
        else if (newSheet && oldSheet) { await sheetSwap(old, el); old.remove(); }
        else if (!newSheet && oldSheet && (reuse || old.under)) {                    // 시트가 내려감(아래 화면이 다른 화면으로 바뀌면 그 화면을 깔고)
          if (!reuse) { app.insertBefore(el, old); old.under.remove(); }
          await sheetOut(old); old.remove();
        } else { await transition(old, el, tr); old.remove(); if (old.under) old.under.remove(); }
      }
    } catch (err) { console.warn(err); if (old && old !== el && !newSheet) old.remove(); }
    el.getAnimations({ subtree: true }).forEach(a => { try { if (a.effect && a.effect.getTiming().fill === 'both') a.cancel(); } catch (e) {} });
    if (push && !(tr && tr.web_replace)) {   // web_replace: 같은 화면 안 탭 바꾸기(뒤로가기 기록에 안 남김)
      // 같은 화면으로 돌아오면(시트 닫기 등) 그 뒤 기록은 지움. 잠깐 지나가는 보조 화면(시트 등장·닫힘, 등장 애니메이션)은 기록하지 않음
      const at = hist.findIndex(h => h.id === id);
      if (at >= 0) hist.length = at;
      else if (curId && curId !== 'splash' && !isAux(curId)) hist.push({ id: curId, tr });
    }
    cur = el; curId = id; busy = false;
    idle();                                        // 화면이 스스로 넘어가는 흐름(카운트다운·분석 중 등) 도중엔 끊지 않음
    if (DEV) { const q = new URLSearchParams(location.search); q.set('s', id); q.delete('clicks'); history.replaceState(null, '', location.pathname + '?' + q.toString()); }
    (IX[id] || []).forEach(it => {
      if (!it.trigger || it.trigger.type !== 'AFTER_TIMEOUT') return;
      // Figma의 '20초 지나면 스플래시로' 연결(후기 등록 끝 화면들)도 IDLE_ON이 꺼져 있으면 쓰지 않음
      if (!IDLE_ON && (it.actions || []).some(a => a.destinationId && S[a.destinationId] && /^00-0\d|스플래시/.test(S[a.destinationId].name))) return;
      timers.push(setTimeout(() => run(it.actions, el), (it.trigger.timeout || 0) * 1000));
    });
  }
  function back() {
    const h = hist.pop();
    if (!h) return;
    return show(h.id, reverseTr(h.tr) || { type: 'PUSH', direction: 'RIGHT', _back: true }, false);
  }

  // ---------- 동작 실행 ----------
  async function run(actions, el) {
    for (const a of actions || []) {
      if (!a) continue;
      if (a.type === 'SET_VARIABLE') { vars[a.variableId] = evalData(a.variableValue); continue; }
      if (a.type === 'CONDITIONAL') {
        for (const b of a.conditionalBlocks || []) {
          if (!b.condition || evalData(b.condition)) { const stop = await run(b.actions, el); if (stop) return true; break; }
        }
        continue;
      }
      if (a.type === 'WEB_TOAST') { toast(a.text); continue; }
      if (a.type === 'WEB_FN') { if (window.EXTRAS) window.EXTRAS.fn(a.fn, el, a); continue; }   // 12-05 화면 동작(extras.js)
      if (a.type === 'WEB_MENU') { openMenu(a, el); return true; }
      if (a.type === 'WEB_WAIT') { applyBindings(cur, true); await new Promise(r => setTimeout(r, a.ms || 250)); continue; }
      if (a.type === 'BACK' || a.type === 'CLOSE') { applyBindings(cur, true); await back(); return true; }
      if (a.type === 'NODE') {
        if (a.navigation === 'NAVIGATE' || a.navigation === 'SWAP') {
          if (a.destinationId && S[a.destinationId]) { applyBindings(cur, true); await show(a.destinationId, a.transition); return true; }
          continue;
        }
        if (a.navigation === 'SCROLL_TO' && a.destinationId) {
          const t = cur && cur.querySelector(`[data-id="${CSS.escape(a.destinationId)}"]`);
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
          continue;
        }
        if (a.navigation === 'OVERLAY' && a.destinationId && S[a.destinationId]) { showOverlay(a.destinationId); return true; }
        continue;
      }
    }
    applyBindings(cur, true);
    return false;
  }

  // ---------- 드롭다운(루틴 마켓 '둘러보기 ▾' ↔ '등록하기'): 앱의 배송 요청사항 목록과 같은 모양 ----------
  // 흰 바탕·#E8EBED 테두리·모서리 12·위아래 8, 항목 높이 51·글자 16. 지금 보는 쪽은 머리 글자처럼 주황·굵게
  let menuEl = null;
  function closeMenu(now) {
    const m = menuEl; if (!m) return false;
    menuEl = null;
    if (m._chev) m._chev.style.rotate = '0deg';
    if (now || NOANIM) m.remove();
    else m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }).onfinish = () => m.remove();
    return true;
  }
  function openMenu(a, anchor) {
    if (closeMenu()) return;
    if (!anchor || !anchor.closest) return;
    const host = anchor.closest('.scr-in, .fixed') || cur;
    const k = zr(), ar = anchor.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const m = document.createElement('div'); m.className = 'dd-menu';
    m.style.left = ((ar.left - hr.left) / k - 16) + 'px';
    m.style.top = ((ar.bottom - hr.top) / k + 8) + 'px';
    (a.items || []).forEach(it => {
      const b = document.createElement('div'); b.className = 'dd-item' + (it.current ? ' on' : ''); b.textContent = it.text;
      b.addEventListener('click', () => {
        closeMenu();
        if (!it.current && it.dest) run([{ type: 'NODE', navigation: 'NAVIGATE', destinationId: it.dest, transition: { type: 'DISSOLVE', ms: 240, web_replace: true } }], anchor);
      });
      m.appendChild(b);
    });
    host.appendChild(m);
    const chev = anchor.querySelector('[data-n^="Icon/Normal/Chevron"]');
    if (chev) { chev.style.transition = 'rotate .22s cubic-bezier(.25,.1,.25,1)'; chev.style.rotate = '180deg'; m._chev = chev; }
    menuEl = m;
    if (!NOANIM) m.animate([{ opacity: 0, translate: '0 -4px' }, { opacity: 1, translate: '0 0' }], { duration: 180, easing: EASE_SOFT });
  }

  // ---------- 짧은 안내(전시에서 열리지 않는 카드 등) ----------
  let toastEl = null, toastT = null;
  function toast(text) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; }
    toastEl.textContent = text;
    (cur || app).appendChild(toastEl);
    clearTimeout(toastT);
    toastEl.getAnimations().forEach(a => a.cancel());
    toastEl.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 220, easing: EASE_SOFT, fill: 'forwards' });
    toastT = setTimeout(() => toastEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }), 2200);
  }

  // ---------- 누르기: 마이크로하게 ----------
  // 입력칸(라벨+상자)은 반응 없음. 바탕·테두리가 있는 버튼·칩은 97%, 큰 카드는 98.5%까지만 줄었다가 천천히 돌아옴(튕김 없음).
  // 바탕 없는 묶음은 안쪽 상자에만 적용(라벨은 그대로), 아이콘·글자 버튼은 살짝 흐려지기만.
  const INPUT_RE = /(Field|Textarea|Input|입력)/i;
  function findIx(target, kinds) {
    let n = target && target.closest ? target.closest('[data-id]') : null;
    while (n && app.contains(n)) {
      const ix = IX[n.dataset.id];
      if (ix) { const it = ix.find(i => i.trigger && kinds.includes(i.trigger.type)); if (it) return { el: n, it }; }
      n = n.parentElement ? n.parentElement.closest('[data-id]') : null;
    }
    return null;
  }
  function hasSurface(el) {
    const cs = getComputedStyle(el);
    const clear = c => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
    return !clear(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none') ||
      parseFloat(cs.borderTopWidth) > 0 || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) ||
      (cs.boxShadow && cs.boxShadow !== 'none');
  }
  function pressPlan(el) {
    let n = el;
    while (n && n !== app) { if (INPUT_RE.test((n.dataset && n.dataset.n) || '')) return null; n = n.parentElement; }
    // 12-05 팀 피드백: 고르는 칩(선택 모양이 바뀌는 것)은 누를 때 작아지지 않게 — 작아졌다가 새 모양이 원래 크기로 나타나 '칩 크기가 바뀐다'로 보였음.
    // 크기는 그대로 두고 색(선택 모양)만 서서히 바뀜
    const SELX = (window.WEBX && window.WEBX.SELECT) || {};
    if (el.dataset.var || SELX[el.dataset.id] || /Chip/i.test(el.dataset.n || '')) return null;
    const k0 = zr(), sa = 402 * k0 * VHD * k0;   // 화면 넓이(getBoundingClientRect 단위)
    const r = el.getBoundingClientRect(), area = r.width * r.height;
    if (area > sa * .5) return null;                         // 화면 대부분을 덮는 딤·배경 누르기
    let t = hasSurface(el) ? el : null;
    if (!t) {   // 바탕 없는 묶음: 안쪽에서 가장 큰 상자(묶음의 45% 이상)만
      let ba = 0;
      for (const c of el.querySelectorAll('div')) {
        if (c.hidden) continue;
        const q = c.getBoundingClientRect(), a = q.width * q.height;
        if (a > ba && a >= area * .45 && hasSurface(c)) { t = c; ba = a; }
      }
    }
    if (!t) return { t: [el], kf: [{ opacity: 1 }, { opacity: .55 }], dur: 120 };
    const q = t.getBoundingClientRect();
    const big = q.width * q.height > sa * .1 || q.height > 120 * zr();
    const wide = q.width > 402 * k0 * .6;                       // 폭이 넓으면 같은 비율도 크게 보여서 덜 줄임
    // 선택 모양이 기본 카드 위에 겹쳐 있는 경우(예: 구독 플랜) 겹친 두 장을 함께 줄여야 글자가 두 겹으로 보이지 않음
    const ts = [t];
    const near = (a, b) => Math.abs(a.left - b.left) < 3 && Math.abs(a.top - b.top) < 3 && Math.abs(a.width - b.width) < 3 && Math.abs(a.height - b.height) < 3;
    for (const sib of (t.parentElement ? t.parentElement.children : [])) {
      if (sib === t || sib.hidden || !sib.getClientRects().length) continue;
      if (near(sib.getBoundingClientRect(), q)) ts.push(sib);
    }
    return { t: ts, kf: [{ scale: '1' }, { scale: big ? '.985' : wide ? '.98' : '.97' }], dur: 140 };
  }
  function pressIn(el) {
    if (NOANIM) return;
    if (el._press) { el._press.forEach(a => a.cancel()); el._press = null; }
    const p = pressPlan(el); if (!p) return;
    el._press = p.t.map(t => t.animate(p.kf, { duration: p.dur, easing: EASE_SOFT, fill: 'forwards' }));
  }
  function pressOut(el) {
    const as = el._press; if (!as) return;
    el._press = null;
    as.forEach(a => {
      a.playbackRate = -0.55;          // 들어간 만큼만, 더 천천히 되돌아옴
      a.play();
      a.onfinish = () => a.cancel();
    });
  }
  let down = null;
  app.addEventListener('pointerdown', (ev) => {
    idle();
    if (menuEl && !menuEl.contains(ev.target)) { closeMenu(); down = null; return; }   // 드롭다운 밖을 누르면 닫기만
    let click = findIx(ev.target, ['ON_CLICK', 'ON_PRESS']);
    if (click && click.el.closest('.is-off')) click = null;      // 꺼진 버튼은 반응 없음
    const drag = findIx(ev.target, ['ON_DRAG', 'DRAG']);
    const hdr = ev.target.closest && ev.target.closest('.sheet-hdr');
    const sheet = hdr && cur && cur.contains(hdr) ? hdr.closest('.sheet') : null;   // 시트 머리(손잡이·제목)를 아래로 끌면 닫힘
    down = { x: ev.clientX, y: ev.clientY, click, drag, fired: false, sheet };
    if (click) pressIn(click.el);
  }, { passive: true });
  app.addEventListener('pointermove', (ev) => {
    if (!down) return;
    const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
    // 손가락 탭은 조금 밀려도 누름으로 인정(10px이면 실제 폰에서 탭이 자주 취소됨)
    if (down.click && Math.hypot(dx, dy) > 14) { pressOut(down.click.el); down.click = null; }
    if (down.drag && !down.fired && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      down.fired = true;
      const it = down.drag.it;   // 방향이 정해진 넘기기(web_left/right)면 민 방향에 맞는 화면으로
      const acts = (it.web_left || it.web_right) ? (dx < 0 ? it.web_left : it.web_right) : it.actions;
      if (acts && acts.length) run(acts, down.drag.el);
    }
    if (down.sheet && !down.fired && dy > 0 && Math.abs(dy) > Math.abs(dx)) down.sheet.style.transform = `translateY(${dy / Z}px)`;
  }, { passive: true });
  app.addEventListener('pointerup', (ev) => {
    if (!down) return;
    const d = down; down = null;
    if (d.sheet) {
      const dy = (ev.clientY - d.y) / Z;
      if (dy > 70) { closeSheet(); return; }
      if (d.sheet.style.transform) { const t = d.sheet.style.transform; d.sheet.style.transform = ''; d.sheet.animate([{ transform: t }, { transform: 'translateY(0)' }], { duration: 260, easing: EASE_SOFT }); }
      if (Math.abs(dy) > 10) return;
    }
    if (!d.click && ev.target.closest && ev.target.closest('.sheet-dim') && cur && cur.contains(ev.target)) { closeSheet(); return; }
    if (!d.click && closeOverlay()) return;          // 툴팁이 떠 있을 때 바깥을 누르면 닫힘
    if (d.click) { pressOut(d.click.el); if (!busy) run(d.click.it.actions, d.click.el); }
  });
  app.addEventListener('pointercancel', () => { if (down && down.click) pressOut(down.click.el); down = null; });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- 스플래시 = 온라인전시 히어로 영상 splash 그대로 ----------
  // 원본 film_timeline.py(v5) 시간표와 splash_motion.py의 params(t)를 그대로 옮김. t는 영상 속 시각(초), 물결은 앱이 열리는 LAUNCH0에 0번부터 재생.
  const TL = { LAUNCH0: 1.2 + 5 / 30, SYM_IN: [1.55, 2.05], SYM_OUT: [2.5, 2.8], WORD0: 1.7, WORD_LETTER: .42, WORD_STAGGER: .03,
    WORD_OUT0: 2.5, WORD_OUT: .26, WORD_OUT_STAGGER: .02, SPL2_0: 2.8, SPL2_LETTER: .42, SPL2_STAGGER: .05, APP: [3.45, 3.75] };
  TL.SPL2_DOT0 = TL.SPL2_0 + 3 * TL.SPL2_STAGGER + .25; TL.SPL2_DOT = .25;
  const c01 = u => Math.min(Math.max(u, 0), 1);
  const eInOut = u => { u = c01(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const eOut = u => 1 - Math.pow(1 - c01(u), 3);
  const eIn = u => Math.pow(c01(u), 3);
  const ROOF_SHARE = .54, WORD_M = 4, LOOP_M = .8;
  function splashParams(t) {
    const a = eInOut((t - TL.SYM_OUT[0]) / (TL.SYM_OUT[1] - TL.SYM_OUT[0]));
    const b = eInOut((t - TL.SYM_IN[0]) / (TL.SYM_IN[1] - TL.SYM_IN[0]));
    const word = [];
    for (let i = 0; i < 6; i++) {
      const ei = eOut((t - TL.WORD0 - i * TL.WORD_STAGGER) / TL.WORD_LETTER);
      const eo = eIn((t - TL.WORD_OUT0 - i * TL.WORD_OUT_STAGGER) / TL.WORD_OUT);
      word.push(eo > 0 ? 1 - ei - eo : 1 - ei);
    }
    const loop = [0, 1, 2, 3].map(i => eOut((t - TL.SPL2_0 - i * TL.SPL2_STAGGER) / TL.SPL2_LETTER));
    return { sym: [a, b], word, loop, dot: eOut((t - TL.SPL2_DOT0) / TL.SPL2_DOT) };
  }
  function splashSetup(svg) {
    const ns = 'http://www.w3.org/2000/svg', box = svg.querySelector('.clips');
    const clip = (sel, pre, m) => [...svg.querySelectorAll(sel)].map((g, i) => {
      const t = g.querySelector('.t'), b = t.getBBox();
      const c = document.createElementNS(ns, 'clipPath'); c.id = pre + i;
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', b.x - m); r.setAttribute('width', b.width + 2 * m);
      r.setAttribute('y', b.y - m); r.setAttribute('height', b.height + 2 * m);
      c.appendChild(r); box.appendChild(c);
      g.setAttribute('clip-path', `url(#${pre + i})`);
      return { g, t, h: b.height + 2 * m };
    });
    const line = cls => { const p = svg.querySelector(cls); p.removeAttribute('pathLength'); return { p, L: p.getTotalLength() }; };
    return { symFull: svg.querySelector('.symFull'), symDraw: svg.querySelector('.symDraw'), roof: line('.dRoof'), bar: line('.dBar'),
      word: clip('g.w', 'spcw', WORD_M), loop: clip('g.l', 'spcl', LOOP_M), dot: svg.querySelector('.dot') };
  }
  function splashFrame(sp, p) {
    const set = (el, on) => { el.style.display = on ? '' : 'none'; };
    const dash = (o, a, b) => { const v = Math.max(b - a, 0); set(o.p, v > 0); o.p.setAttribute('stroke-dasharray', (v * o.L) + ' ' + (3 * o.L)); o.p.setAttribute('stroke-dashoffset', -a * o.L); };
    const [a, b] = p.sym, full = a <= 0 && b >= 1, any = b > a, r = ROOF_SHARE;
    set(sp.symFull, full);
    set(sp.symDraw, any && !full);
    dash(sp.roof, Math.min(a / r, 1), Math.min(b / r, 1));
    dash(sp.bar, Math.max((a - r) / (1 - r), 0), Math.max((b - r) / (1 - r), 0));
    sp.word.forEach((w, i) => { const y = p.word[i]; set(w.g, Math.abs(y) < 1); w.t.setAttribute('transform', `translate(0,${y * w.h})`); });
    sp.loop.forEach((l, i) => { const e = p.loop[i]; set(l.g, e > 0); l.t.setAttribute('transform', `translate(0,${(1 - e) * l.h})`); });
    set(sp.dot, p.dot > 0);
    sp.dot.setAttribute('transform', `translate(298.425,433.971) scale(${p.dot}) translate(-298.425,-433.971)`);
  }
  async function playSplash() {
    clearTimers(); resetVars(); hist.length = 0;
    closeMenu(true); clearTimeout(toastT);
    setBar('#ED630B', cur ? 180 : 0);               // 스플래시 물결 맨 위 평균 색
    if (window.LIVEMAP && window.LIVEMAP.reset) window.LIVEMAP.reset();
    const el = document.createElement('div');
    el.className = 'screen splash';
    el.innerHTML = `<video class="sp-wave" muted playsinline webkit-playsinline preload="auto" poster="assets/splash/wave_poster.jpg" src="assets/splash/wave.mp4"></video><div class="sp-logo">${window.SPLASH.svg}</div>`;
    const video = el.querySelector('video'); video.muted = true;
    app.appendChild(el);
    unboot();
    const sp = splashSetup(el.querySelector('svg'));
    splashFrame(sp, splashParams(0));
    const old = cur;
    cur = el; curId = 'splash';
    if (old && old !== el) { await anim(el, [{ opacity: 0 }, { opacity: 1 }], 360, 'ease-in-out'); old.remove(); el.getAnimations().forEach(a => a.cancel()); }
    // 물결이 실제로 돌기 시작하면 시계 시작(저전력 모드 등으로 못 틀면 0.5초 뒤 그냥 시작)
    await new Promise(res => {
      let done = false; const go = () => { if (!done) { done = true; res(); } };
      video.addEventListener('playing', go, { once: true });
      try { const pr = video.play(); if (pr && pr.catch) pr.catch(go); } catch (e) { go(); }
      setTimeout(go, 500);
    });
    if (cur !== el) return;
    let t0 = performance.now();
    el.addEventListener('pointerup', () => { t0 = Math.min(t0, performance.now() - (TL.APP[0] - TL.LAUNCH0) * 1000); }, { once: true });   // 누르면 건너뜀
    const ok = await new Promise(res => {
      const tick = now => {
        if (cur !== el) return res(false);
        const t = TL.LAUNCH0 + (now - t0) / 1000;
        splashFrame(sp, splashParams(Math.min(t, TL.APP[0])));
        if (t >= TL.APP[0]) return res(true);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (!ok) return;
    // 물결·로고 전체가 첫 화면으로 디졸브(원본 APP 3.45~3.75초, smoothstep)
    await show(FIRST, { type: 'DISSOLVE', ms: Math.round((TL.APP[1] - TL.APP[0]) * 1000), ease: EASE_INOUT }, false);
    hist.length = 0;
  }

  // ---------- 20초 안 만지면 처음(스플래시)으로 ----------
  // 손가락을 대고 있는 동안(지도 끌기·목록 스크롤)·휠·키보드도 '만지는 중'으로 셈
  let idleT = null, touching = 0;
  function idle() {
    clearTimeout(idleT);
    if (DEV || !IDLE_ON) return;
    idleT = setTimeout(() => {
      if (touching > 0 || busy) return idle();
      if (curId !== 'splash' && curId !== FIRST) playSplash();
    }, IDLE_MS);
  }
  window.addEventListener('pointerdown', () => { touching++; idle(); }, { capture: true, passive: true });
  ['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => { touching = Math.max(0, touching - 1); idle(); }, { capture: true, passive: true }));
  ['pointermove', 'wheel', 'keydown'].forEach(t => window.addEventListener(t, () => { if (t !== 'pointermove' || touching > 0) idle(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') touching = 0; });
  idle();

  // ---------- 숨은 진단 창: 세 손가락으로 화면을 짚으면 열고 닫음(실제 아이폰에서 높이 값 확인용, 전시 관람객은 쓸 일 없음) ----------
  function diagText() {
    const a = area(), pr = (v) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;height:' + v; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.remove(); return Math.round(h * 10) / 10; };
    const ios = (navigator.userAgent.match(/OS (\d+[_\d]*) like Mac/) || [])[1];
    const ab = app.getBoundingClientRect();
    return ['LOOP 진단  v' + ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1],
      'iOS ' + (ios ? ios.replace(/_/g, '.') : '-') + '  홈화면앱 ' + (navigator.standalone === true) + ' / ' + (window.matchMedia && matchMedia('(display-mode: standalone)').matches),
      '기기 ' + screen.width + '×' + screen.height + '  창 ' + window.innerWidth + '×' + window.innerHeight,
      'body ' + Math.round(a.W) + '×' + Math.round(a.H * 10) / 10 + '  vv ' + (window.visualViewport ? Math.round(visualViewport.height * 10) / 10 : '-'),
      'lvh ' + pr('100lvh') + '  svh ' + pr('100svh') + '  dvh ' + pr('100dvh') + '  vh ' + pr('100vh'),
      '안전영역 위 ' + a.top + '  아래 ' + a.bot,
      '문서 ' + root.scrollHeight + '  스크롤 ' + window.scrollY + '  min-h ' + getComputedStyle(root).minHeight,
      '앱 아래끝 ' + Math.round((ab.top + ab.height * (Z / zr())) * 10) / 10 + '  Z ' + Math.round(Z * 1000) / 1000 + '  CROP ' + CROP + '  VHD ' + Math.round(VHD),
      '맞춤 ' + TALL + '  ' + tallLog.join(' · '),
      '', '(세 손가락으로 다시 짚으면 닫힘)'].join('\n');
  }
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 3) return;
    const old = document.getElementById('diag');
    if (old) { old.remove(); return; }
    const d = document.createElement('div'); d.id = 'diag'; d.textContent = diagText(); document.body.appendChild(d);
  }, { passive: true });

  // ---------- 개발용 ----------
  if (qs.get('hot')) document.body.classList.add('showhot');
  if (qs.get('list')) {
    const box = document.createElement('div'); box.id = 'devlist';
    box.innerHTML = ORDER.map(id => `<a href="?dev=1&s=${encodeURIComponent(id)}">${S[id].name}</a>`).join('');
    document.body.appendChild(box);
  }
  window.__proto = { show, vars, run, S, IX, playSplash, splashParams, TL,
    // 개발·점검용: 처음 상태로 되돌리기, 화면 넘김 중인지, 배율
    reset() { clearTimers(); resetVars(); hist.length = 0; closeOverlay(true); }, busy: () => busy, geo: () => ({ Z, CROP, VHD, zr: zr(), TALL, tallLog: tallLog.slice() }), diagText };
  if (qs.get('clicks')) {
    const list = qs.get('clicks').split(',');
    let i = 0;
    const step = () => {
      if (i >= list.length) return;
      const id = list[i++];
      const el = cur && cur.querySelector(`[data-id="${CSS.escape(id)}"]:not([hidden])`);
      const ix = IX[id] && IX[id].find(x => x.trigger && x.trigger.type === 'ON_CLICK');
      if (el && ix) run(ix.actions, el); else console.warn('못 누름', id);
      setTimeout(step, 1400);
    };
    setTimeout(step, 600);
  }

  // 개발용 ?splash=<초>: 스플래시를 그 시각에 멈춰 보여 줌(캡처 확인용)
  const freeze = qs.get('splash');
  const start = () => {
    const s = qs.get('s');
    if (freeze != null) {
      const el = document.createElement('div'); el.className = 'screen splash';
      el.innerHTML = `<div class="sp-logo">${window.SPLASH.svg}</div>`;
      app.appendChild(el); unboot();
      splashFrame(splashSetup(el.querySelector('svg')), splashParams(+freeze));
      return;
    }
    if (s && S[s]) show(s, null, false); else playSplash();
  };
  if (document.fonts) document.fonts.ready.then(start); else start();
  // 인터넷 없이도 열리게: 공개 주소(https)에서만 sw.js가 한 번 받은 파일을 모두 저장(맥 확인 서버·Claude 페이지에서는 안 씀)
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) {
    // 새 판을 올린 뒤 처음 열면 저장해 둔 옛 판이 먼저 뜸 → 새 판 저장이 끝났을 때 아직 스플래시·첫 화면이면 한 번만 새로 열어 바로 새 판으로
    const had = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had || reloaded || DEV) return;
      if (curId === 'splash' || curId === FIRST) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
