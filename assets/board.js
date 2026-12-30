/* =============================================================
   board.js — 上課用的白板工具
   筆、白板筆、螢光筆、方框、擦布、雷射筆、空白白板，樣式在 board.css。

   ・筆跡是 SVG 向量，座標以投影片的 1280 × 720 為準，縮放視窗不會跑掉。
   ・每一頁各自保存，翻頁再翻回來還在；關掉分頁才會消失。
   ・畫圖時由 #bdPad 接收滑鼠，切到「游標」或「雷射筆」就還給網頁，
     可以繼續操作投影片上的互動元件。
   ============================================================= */
(function () {
  'use strict';

  var W = 1280, H = 720, NS = 'http://www.w3.org/2000/svg';
  var TOOLS = [
    { id:'cursor', name:'游標',   key:'v', icon:'<path d="M5.5 3.5l13 8-5.8 1.5-3 5.4z"/>' },
    { id:'pen',    name:'筆',     key:'p', icon:'<path d="M4 20l1.2-4.4L16 4.8a2 2 0 0 1 2.9 0l.3.3a2 2 0 0 1 0 2.9L8.4 18.8zM14 6.8l3.2 3.2"/>' },
    { id:'mark',   name:'白板筆', key:'m', icon:'<path d="M8 3h8v10l-1.8 2.5H9.800L8 13zM8 7.5h8"/><path d="M10 15.5v5.500l4-2v-3.5z" fill="currentColor"/>' },
    { id:'hl',     name:'螢光筆', key:'h', icon:'<path d="M8.500 13.5L15 4l4.500 3.2-6.5 9.3H9z"/><path d="M3 21h18" stroke-width="3.2"/>' },
    { id:'box',    name:'方框',   key:'b', icon:'<path d="M4.5 5.5h15v13h-15z"/><circle cx="4.5" cy="5.5" r="1.7" fill="currentColor"/><circle cx="19.5" cy="18.5" r="1.7" fill="currentColor"/>' },
    { id:'erase',  name:'擦布',   key:'e', icon:'<path d="M4.200 14.8l8.600-8.6a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L13.200 19.5H8.900l-4.7-4.7zM9 10l6.500 6.5M6 21.5h13"/>' },
    { id:'laser',  name:'雷射筆', key:'l', icon:'<path d="M4 20l7-7"/><circle cx="14.5" cy="9.5" r="2.6" fill="currentColor"/><path d="M14.500 3v1.800M21 9.5h-1.8M19.100 4.9l-1.3 1.3M9.900 4.9l1.300 1.3M19.100 14.1l-1.3-1.3"/>' }
  ];
  var ICON = {
    undo:'<path d="M8.500 5L4.500 9l4 4M4.500 9H14a5 5 0 0 1 0 10h-3"/>',
    redo:'<path d="M15.500 5l4 4-4 4M19.500 9H10a5 5 0 0 0 0 10h3"/>',
    clear:'<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>',
    board:'<path d="M3 4h18v12H3zM12 16v2.500M8 21l4-2.5 4 2.5"/>',
    close:'<path d="M14.500 6l-6 6 6 6"/>'
  };
  var COLORS = [['ink','黑'], ['red','紅'], ['blue','藍'], ['green','綠'], ['orange','橘'], ['yellow','黃']];
  /* 三種粗細；擦布是半徑，雷射筆是光點大小 */
  var SIZE = { pen:[2.5, 4, 6.5], mark:[8, 12, 18], hl:[16, 24, 36], box:[2.5, 4.5, 8], erase:[12, 24, 48], laser:[9, 13, 19] };
  var LIFE = 450;                                     /* 雷射筆尾巴停留的毫秒數 */

  var root = document.documentElement, slides = [], tool = 'cursor', lastPen = 'pen', open = false, boardOn = false;
  var opt = { pen:['red', 1], mark:['blue', 1], hl:['yellow', 1], box:['red', 1], erase:['', 1], laser:['red', 1] };
  var pages = {}, STORE = 'cp-ink:' + location.pathname;
  var bar, tab, pad, ring, boardEl, boardSvg, stageSvg, canvas, ctx;
  var act = null, lastXY = null, penAt = -1e9, saveT = 0;

  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function reading(){ return root.getAttribute('data-mode') === 'read'; }        /* 章節版的閱讀模式；投影片沒有這個屬性 */
  function svgIcon(p){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  function cur(){ for (var i = 0; i < slides.length; i++) if (slides[i].classList.contains('is-active')) return i; return 0; }
  function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
  function draws(t){ return t === 'pen' || t === 'mark' || t === 'hl' || t === 'box'; }

  /* ---------- 儲存：重新整理後還在，關掉分頁就清空 ---------- */
  function page(key){ return pages[key] || (pages[key] = { list:[], undo:[], redo:[] }); }
  function load(){
    try {
      var d = JSON.parse(sessionStorage.getItem(STORE) || '{}');
      Object.keys(d).forEach(function(k){ page(k).list = d[k].map(function(a){ return { t:a[0], c:a[1], w:a[2], p:a[3] }; }); });
    } catch (e) {}
  }
  function save(){
    clearTimeout(saveT);
    saveT = setTimeout(function(){
      var d = {}; Object.keys(pages).forEach(function(k){ if (pages[k].list.length) d[k] = pages[k].list.map(function(s){ return [s.t, s.c, s.w, s.p]; }); });
      try { sessionStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {}
    }, 250);
  }

  /* ---------- 畫布：投影片一頁一張；閱讀模式每一小節一張；空白白板另外一張 ---------- */
  function node(tag, at){ var n = document.createElementNS(NS, tag), k; for (k in at) n.setAttribute(k, at[k]); return n; }
  function secSvg(i){
    var s = slides[i], v = s._ink;
    if (!v) { v = s._ink = node('svg', { 'class':'bd-ink bd-sec', 'aria-hidden':'true' }); s.appendChild(v); }
    return v;
  }
  /* 找出滑鼠下方是哪一張畫布，並提供「視窗座標 → 畫布座標」的換算 */
  function surface(x, y){
    var r, i, n, best = 0, d = 1e9;
    if (boardOn) {
      r = boardSvg.getBoundingClientRect(); var k = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * k) / 2, oy = r.top + (r.height - H * k) / 2;
      return { key:boardKey(), svg:boardSvg, k:k, xy:function(a, b){ return [(a - ox) / k, (b - oy) / k]; } };
    }
    if (!reading()) {
      r = stageSvg.getBoundingClientRect();
      return { key:'s' + cur(), svg:stageSvg, k:r.width / W, xy:function(a, b){ return [(a - r.left) / r.width * W, (b - r.top) / r.height * H]; } };
    }
    for (i = 0; i < slides.length; i++) {
      r = slides[i].getBoundingClientRect(); n = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      if (r.height && n < d) { d = n; best = i; }
    }
    return { key:'r' + best, svg:secSvg(best), k:1, xy:function(a, b){ var q = slides[best].getBoundingClientRect(); return [a - q.left - q.width / 2, b - q.top]; } };   /* 橫向以中央為準，視窗變寬時不會偏 */
  }
  function boardKey(){ return reading() ? 'b' : 'b' + cur(); }

  /* ---------- 筆跡 ---------- */
  function f1(x){ return Math.round(x * 10) / 10; }
  function pathOf(p){                                 /* p = [x, y, x, y, …]，用中點把折線接成平滑曲線 */
    var n = p.length / 2, d = 'M' + p[0] + ' ' + p[1], i;
    if (n === 1) return d + 'l.01 0';
    for (i = 1; i < n - 1; i++) d += 'Q' + p[2 * i] + ' ' + p[2 * i + 1] + ' ' + f1((p[2 * i] + p[2 * i + 2]) / 2) + ' ' + f1((p[2 * i + 1] + p[2 * i + 3]) / 2);
    return d + 'L' + p[2 * n - 2] + ' ' + p[2 * n - 1];
  }
  function dense(p){                                  /* 沿著曲線每 3 個單位取一點，擦布才能從中間擦斷 */
    var n = p.length / 2, out = [p[0], p[1]], i;
    if (n === 1) return out;
    function seg(ax, ay, qx, qy, bx, by){
      var L = Math.hypot(qx - ax, qy - ay) + Math.hypot(bx - qx, by - qy), m = Math.max(1, Math.round(L / 3)), j, u, w;
      for (j = 1; j <= m; j++) { u = j / m; w = 1 - u; out.push(f1(w * w * ax + 2 * w * u * qx + u * u * bx), f1(w * w * ay + 2 * w * u * qy + u * u * by)); }
    }
    var x = p[0], y = p[1];
    for (i = 1; i < n - 1; i++) { var mx = (p[2 * i] + p[2 * i + 2]) / 2, my = (p[2 * i + 1] + p[2 * i + 3]) / 2; seg(x, y, p[2 * i], p[2 * i + 1], mx, my); x = mx; y = my; }
    var ex = p[2 * n - 2], ey = p[2 * n - 1]; seg(x, y, (x + ex) / 2, (y + ey) / 2, ex, ey);
    return out;
  }
  /* 方框：p 是沿著四個角繞一圈回到起點的折線 */
  function rect(a, b, square){
    var w = b[0] - a[0], h = b[1] - a[1], m = Math.max(Math.abs(w), Math.abs(h));
    if (square) { w = w < 0 ? -m : m; h = h < 0 ? -m : m; }
    var x = f1(a[0]), y = f1(a[1]), X = f1(a[0] + w), Y = f1(a[1] + h);
    return [x, y, X, y, X, Y, x, Y, x, y];
  }
  function edges(p){                                  /* 每 3 個單位取一點，擦布才能只擦掉一段邊；四個角保持方正 */
    var out = [p[0], p[1]], i, j, m;
    for (i = 2; i < p.length; i += 2) {
      m = Math.max(1, Math.round(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 3));
      for (j = 1; j <= m; j++) out.push(f1(p[i - 2] + (p[i] - p[i - 2]) * j / m), f1(p[i - 1] + (p[i + 1] - p[i - 1]) * j / m));
    }
    return out;
  }
  function lineOf(s){ return s.t === 'box' ? 'M' + s.p.join(' ') : pathOf(s.p); }       /* M 後面接著的座標就是直線 */
  function elOf(s){
    if (s.el) return s.el;
    return s.el = node('path', { d:lineOf(s), 'data-t':s.t, 'data-c':s.c, 'stroke-width':s.w });
  }
  function paint(svg, list){
    svg.textContent = '';                             /* 螢光筆墊在底下，不會蓋住筆寫的字 */
    list.forEach(function(s){ if (s.t === 'hl') svg.appendChild(elOf(s)); });
    list.forEach(function(s){ if (s.t !== 'hl') svg.appendChild(elOf(s)); });
  }
  function commit(key, before){                       /* 記下一步，讓「復原」可以回去 */
    var g = page(key); g.undo.push(before); if (g.undo.length > 80) g.undo.shift(); g.redo = []; g.last = key; save(); sync();
  }
  function pageKey(){                                 /* 復原與清除作用在哪一頁；閱讀模式是最近畫過的小節 */
    return boardOn ? boardKey() : reading() ? (readKey || 'r0') : 's' + cur();
  }
  var readKey = '';
  function step(from, to){
    var key = pageKey(), g = page(key); if (!g[from].length) return;
    g[to].push(g.list); g.list = g[from].pop(); save(); refresh();
  }
  function clear(){
    var key, g;
    if (!boardOn && reading()) {                      /* 閱讀模式：清掉目前看得到的每一小節 */
      slides.forEach(function(s, i){ var r = s.getBoundingClientRect(), q = pages['r' + i]; if (q && q.list.length && r.bottom > 0 && r.top < innerHeight) { readKey = 'r' + i; var b = q.list; q.list = []; commit('r' + i, b); } });
      refresh(); return;
    }
    key = pageKey(); g = page(key); if (!g.list.length) return;
    var old = g.list; g.list = []; commit(key, old); refresh();
  }
  /* 擦布從 a 移到 b：把碰到的點拿掉，剩下的分成幾段 */
  function rub(g, a, b, R){
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, hit = false, out = [];
    g.list.forEach(function(s){
      var lim = R + s.w / 2, p = s.t === 'box' ? s.e || (s.e = edges(s.p)) : s.p, n = p.length / 2, runs = [], run = [], cut = false, i;
      lim *= lim;
      for (i = 0; i < n; i++) {
        var x = p[2 * i], y = p[2 * i + 1], u = L2 ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1) : 0, ex = x - a[0] - u * dx, ey = y - a[1] - u * dy;
        if (ex * ex + ey * ey < lim) { cut = true; if (run.length > 2) runs.push(run); run = []; } else run.push(x, y);
      }
      if (!cut) { out.push(s); return; }
      if (run.length > 2) runs.push(run);
      hit = true; runs.forEach(function(q){ out.push({ t:s.t, c:s.c, w:s.w, p:q }); });
    });
    if (hit) g.list = out;
    return hit;
  }

  /* ---------- 滑鼠、觸控、手寫筆 ---------- */
  /* 「下一步」「播放」這類控制列，拿著筆也要能直接按：滑鼠移到上面時，畫圖區先讓開 */
  function control(x, y){
    if (boardOn) return null;
    var L = document.elementsFromPoint(x, y), i, c;
    for (i = 0; i < L.length; i++) if (L[i] !== pad) return (c = L[i].closest('.ctrl button, .ctrl input')) && !c.disabled ? c : null;
    return null;
  }
  function yieldTo(e){
    if (act || e.buttons || pad.style.display === 'none' || e.pointerType === 'touch') return;
    pad.style.pointerEvents = control(e.clientX, e.clientY) ? 'none' : 'auto';
  }
  function slideTo(c, x){                             /* 拖曳進度條 */
    var r = c.getBoundingClientRect(); c.value = +c.min + clamp((x - r.left) / r.width, 0, 1) * (c.max - c.min); c.dispatchEvent(new Event('input', { bubbles:true }));
  }
  function down(e){
    if (act || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var c = control(e.clientX, e.clientY);            /* 觸控沒有「移到上面」這一步，直接替它按下去 */
    if (c) {
      e.preventDefault(); if (c.tagName === 'BUTTON') { c.click(); return; }
      act = { id:e.pointerId, range:c }; try { pad.setPointerCapture(e.pointerId); } catch (x) {} slideTo(c, e.clientX); return;
    }
    if (e.pointerType === 'pen') penAt = e.timeStamp;
    else if (e.pointerType === 'touch' && e.timeStamp - penAt < 4000) return;             /* 用手寫筆時，手掌碰到螢幕不算 */
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    var t = e.pointerType === 'pen' && (e.button === 5 || e.buttons & 32) ? 'erase' : tool, s = surface(e.clientX, e.clientY), g = page(s.key), q = s.xy(e.clientX, e.clientY), w = SIZE[t][opt[t][1]];
    if (reading() && !boardOn) readKey = s.key;
    act = { id:e.pointerId, t:t, s:s, g:g, before:g.list, from:q, last:q, w:w, k:s.k };
    try { pad.setPointerCapture(e.pointerId); } catch (x) {}
    if (t === 'erase') { act.R = w; act.hit = rub(g, q, q, act.R); if (act.hit) paint(s.svg, g.list); return; }
    act.st = { t:t, c:opt[t][0], w:w, p:t === 'box' ? rect(q, q) : [f1(q[0]), f1(q[1])] };
    s.svg.insertBefore(elOf(act.st), t === 'hl' ? s.svg.querySelector('path:not([data-t=hl])') : null);
  }
  function move(e){
    lastXY = [e.clientX, e.clientY]; showRing(!(act && act.range));
    if (!act || e.pointerId !== act.id) return;
    if (act.range) { slideTo(act.range, e.clientX); return; }
    if (e.pointerType === 'pen') penAt = e.timeStamp;
    var L = e.getCoalescedEvents ? e.getCoalescedEvents() : [], st = act.st; if (!L.length) L = [e];
    if (!st) {
      L.forEach(function(v){ var q = act.s.xy(v.clientX, v.clientY); if (rub(act.g, act.last, q, act.R)) act.hit = act.dirty = true; act.last = q; });
      if (act.dirty) { act.dirty = false; paint(act.s.svg, act.g.list); }
      return;
    }
    if (st.t === 'box') st.p = rect(act.from, act.s.xy(e.clientX, e.clientY), e.shiftKey);                  /* 按住 Shift 畫正方形 */
    else if (e.shiftKey) { var z = act.s.xy(e.clientX, e.clientY); st.p = [st.p[0], st.p[1], f1(z[0]), f1(z[1])]; act.last = z; }       /* 按住 Shift 畫直線 */
    else L.forEach(function(v){
      var q = act.s.xy(v.clientX, v.clientY); if (Math.hypot(q[0] - act.last[0], q[1] - act.last[1]) < 1.2) return;
      st.p.push(f1(q[0]), f1(q[1])); act.last = q;
    });
    st.el.setAttribute('d', lineOf(st));
  }
  function up(e){
    if (!act || e.pointerId !== act.id) return;
    var a = act; act = null;
    if (a.st && a.st.t === 'box' && Math.max(Math.abs(a.st.p[2] - a.st.p[0]), Math.abs(a.st.p[5] - a.st.p[1])) < 6) a.st.el.remove();      /* 只點一下、沒有拖曳：不留東西 */
    else if (a.st) { if (a.st.t !== 'box') a.st.p = dense(a.st.p); a.st.el.remove(); a.st.el = null; a.g.list = a.before.concat([a.st]); commit(a.s.key, a.before); paint(a.s.svg, a.g.list); }
    else if (a.hit) commit(a.s.key, a.before);
  }

  /* ---------- 雷射筆：不攔截滑鼠，所以可以邊指邊按按鈕 ---------- */
  var trail = [], raf = 0, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function laserMove(e){
    lastXY = [e.clientX, e.clientY]; if (tool !== 'laser') return;
    var L = e.getCoalescedEvents ? e.getCoalescedEvents() : [], now = performance.now(); if (!L.length) L = [e];
    if (!calm) L.forEach(function(v){ trail.push([v.clientX, v.clientY, now]); });
    if (!raf) raf = requestAnimationFrame(beam);
  }
  function beam(){
    raf = 0;
    var d = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight, now = performance.now(), i;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    if (tool !== 'laser' || !lastXY) { trail = []; return; }
    while (trail.length && now - trail[0][2] > LIFE) trail.shift();
    var R = SIZE.laser[opt.laser[1]], col = getComputedStyle(boardSvg).getPropertyValue('--c-' + opt.laser[0]).trim() || '#ff3b30';
    /* 尾巴是一條越後面越細的光帶，一次填滿，才不會有一節一節的重疊 */
    var P = trail.filter(function(q, n){ return !n || Math.hypot(q[0] - trail[n - 1][0], q[1] - trail[n - 1][1]) > .5; }), A = [], Z = [];
    for (i = 0; i < P.length && P.length > 1; i++) {
      var p = P[Math.max(0, i - 1)], n = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, u = R * .55 * (1 - (now - P[i][2]) / LIFE);
      A.push([P[i][0] - (n[1] - p[1]) / L * u, P[i][1] + (n[0] - p[0]) / L * u]); Z.unshift([P[i][0] + (n[1] - p[1]) / L * u, P[i][1] - (n[0] - p[0]) / L * u]);
    }
    ctx.fillStyle = col; ctx.globalAlpha = .5; ctx.beginPath();
    A.concat(Z).forEach(function(q, n){ if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.fill();
    var x = lastXY[0], y = lastXY[1], g = ctx.createRadialGradient(x, y, R * .3, x, y, R * 2.2);
    ctx.globalAlpha = .5; g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 2.2, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, R * .62, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(x, y, R * .22, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    if (trail.length) raf = requestAnimationFrame(beam);
  }

  /* ---------- 畫面同步 ---------- */
  function dark(){ return !boardOn && !reading() && !!slides[cur()] && slides[cur()].classList.contains('film'); }        /* 動畫頁是黑底，黑筆改成白色 */
  function scaleNow(){ return boardOn || !reading() ? surface(0, 0).k : 1; }
  function showRing(on){
    var use = on && tool === 'erase' && lastXY; ring.style.display = use ? 'block' : 'none'; if (!use) return;
    var d = SIZE.erase[opt.erase[1]] * 2 * scaleNow(); ring.style.width = ring.style.height = d + 'px';
    ring.style.transform = 'translate(' + (lastXY[0] - d / 2) + 'px,' + (lastXY[1] - d / 2) + 'px)';
  }
  function cursorCss(){                               /* 筆的游標就是筆尖：同樣的顏色與粗細 */
    if (!draws(tool)) return tool === 'erase' ? 'none' : '';
    var col = getComputedStyle(dark() ? stageSvg : boardSvg).getPropertyValue('--c-' + opt[tool][0]).trim();
    if (tool === 'box') {                             /* 方框是十字，對準要框的角 */
      var x = '<path d="M12.5 2.5v20M2.5 12.5h20" stroke-linecap="round" ';
      return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="' + NS + '" width="25" height="25">' + x + 'stroke="#000" stroke-opacity=".45" stroke-width="5"/>' + x + 'stroke="#fff" stroke-width="4"/>' + x + 'stroke="' + col + '" stroke-width="2"/></svg>') + '") 12 12, crosshair';
    }
    var d = clamp(SIZE[tool][opt[tool][1]] * scaleNow(), 5, 26), z = Math.ceil(d) + 6, c = z / 2;
    var s = '<svg xmlns="' + NS + '" width="' + z + '" height="' + z + '"><circle cx="' + c + '" cy="' + c + '" r="' + d / 2 + '" fill="' + col + '" fill-opacity="' + (tool === 'hl' ? .55 : 1) + '" stroke="#fff" stroke-width="2.5"/><circle cx="' + c + '" cy="' + c + '" r="' + (d / 2 + 1.3) + '" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".8"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '") ' + Math.round(c) + ' ' + Math.round(c) + ', crosshair';
  }
  function sync(){                                    /* 工具列的狀態 */
    var g = page(pageKey()), o = opt[tool];
    $$('[data-tool]', bar).forEach(function(b){ var on = b.dataset.tool === tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('[data-c]', bar).forEach(function(b){ var on = !!o && o[0] === b.dataset.c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('[data-w]', bar).forEach(function(b){ var on = !!o && o[1] === +b.dataset.w; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('[data-do=undo]', bar).disabled = !g.undo.length; $('[data-do=redo]', bar).disabled = !g.redo.length;
    $('[data-do=clear]', bar).disabled = !boardOn && reading() ? !slides.some(function(_, i){ return pages['r' + i] && pages['r' + i].list.length; }) : !g.list.length;
    var b = $('[data-do=board]', bar); b.classList.toggle('on', boardOn); b.setAttribute('aria-pressed', boardOn); $('span', b).textContent = boardOn ? '返回' : '空白板'; b.title = (boardOn ? '收起空白板，回到原本的畫面' : '蓋上一張空白板') + '（W）';
    pad.style.display = tool === 'cursor' || tool === 'laser' ? 'none' : 'block'; pad.style.pointerEvents = 'auto'; pad.style.cursor = cursorCss();
    var C = document.body.classList; C.toggle('bd-laser', tool === 'laser'); C.toggle('bd-on', open); C.toggle('bd-board', boardOn);
    showRing(false); if (tool === 'laser' && !raf) raf = requestAnimationFrame(beam); if (tool !== 'laser') { trail = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }
  function refresh(){                                 /* 換頁、換模式後重畫筆跡 */
    var rd = reading();
    stageSvg.style.display = rd ? 'none' : ''; stageSvg.classList.toggle('bd-dark', dark());
    if (!rd) paint(stageSvg, page('s' + cur()).list);
    slides.forEach(function(s, i){ var p = pages['r' + i]; if (rd && p && (p.list.length || s._ink)) paint(secSvg(i), p.list); if (s._ink) s._ink.style.display = rd ? '' : 'none'; });
    boardEl.style.display = boardOn ? 'block' : 'none'; if (boardOn) paint(boardSvg, page(boardKey()).list);
    sync();
  }
  function drop(){ if (act) { if (act.st) act.st.el.remove(); else if (act.g) act.g.list = act.before; act = null; } }           /* 畫到一半換頁：放棄這一筆 */

  function choose(t){ drop(); tool = t; if (draws(t)) lastPen = t; if (!open) show(true); else sync(); }
  function board(on){ drop(); boardOn = on; if (on) { if (!open) show(true); if (!draws(tool)) { tool = 'mark'; lastPen = 'mark'; } } refresh(); place(); }
  function show(on){ open = on; if (!on) { drop(); tool = 'cursor'; boardOn = false; } bar.style.display = on ? 'flex' : 'none'; refresh(); place(); }

  /* ---------- 工具列的位置：預設靠邊，可以拖動 ---------- */
  var pos = null;                                     /* [x, y]，0～1，工具列中心在視窗中的比例 */
  function place(){
    if (!open) return;
    var fit = reading() && !boardOn ? 1 : clamp(parseFloat(getComputedStyle(root).getPropertyValue('--fit')) || 1, .72, 1), h = bar.offsetHeight, w = bar.offsetWidth, k = Math.min(fit, (innerHeight - 12) / h);
    var head = pos || boardOn ? null : $(reading() ? '#top' : '#home'), top = head ? head.getBoundingClientRect().bottom + 5 : 2;       /* 視窗很矮時避開左上角的「課程總覽」；閱讀模式避開頁首 */
    if (top > 2) k = Math.min(k, (innerHeight - top - 5) / h);
    var x = pos ? pos[0] * innerWidth - w * k / 2 : reading() ? root.clientWidth - w * k - 14 : 4, y = pos ? pos[1] * innerHeight - h * k / 2 : (innerHeight - h * k) / 2;
    bar.style.transform = 'translate(' + clamp(x, 2, innerWidth - w * k - 2) + 'px,' + clamp(y, top, Math.max(top, innerHeight - h * k - 2)) + 'px) scale(' + k + ')';
  }
  function dragBar(g){
    var off = null;
    g.addEventListener('pointerdown', function(e){ var r = bar.getBoundingClientRect(); off = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; g.setPointerCapture(e.pointerId); e.preventDefault(); });
    g.addEventListener('pointermove', function(e){ if (!off) return; pos = [(e.clientX - off[0]) / innerWidth, (e.clientY - off[1]) / innerHeight]; place(); });
    g.addEventListener('pointerup', function(){ off = null; }); g.addEventListener('pointercancel', function(){ off = null; });
    g.addEventListener('dblclick', function(){ pos = null; place(); });
  }

  /* ---------- 建立介面 ---------- */
  function el(tag, id, cls){ var n = document.createElement(tag); if (id) n.id = id; if (cls) n.className = cls; return n; }
  function build(){
    var stage = $('#stage');
    stageSvg = node('svg', { id:'bdInk', 'class':'bd-ink', viewBox:'0 0 ' + W + ' ' + H, preserveAspectRatio:'none', 'aria-hidden':'true' }); stage.appendChild(stageSvg);
    boardEl = el('div', 'bdBoard'); boardSvg = node('svg', { 'class':'bd-ink', viewBox:'0 0 ' + W + ' ' + H, 'aria-hidden':'true' }); boardEl.appendChild(boardSvg);
    pad = el('div', 'bdPad'); ring = el('div', 'bdRing'); canvas = el('canvas', 'bdLaser'); ctx = canvas.getContext('2d');
    tab = el('button', 'bdTab'); tab.type = 'button'; tab.title = '開啟白板工具（P 筆、M 白板筆、B 方框、E 擦布、L 雷射筆）'; tab.innerHTML = svgIcon(TOOLS[1].icon) + '<span>白板</span>';
    bar = el('div', 'bdBar'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', '白板工具');
    bar.innerHTML = '<div class="grip" title="拖曳可移動工具列，按兩下回到原位"></div>' +
      TOOLS.map(function(t){ return '<button type="button" class="t" data-tool="' + t.id + '" title="' + t.name + '（' + t.key.toUpperCase() + '）' + (t.id === 'laser' ? '：可以邊指邊按按鈕' : t.id === 'box' ? '：從一個角拖到對角，按住 Shift 畫正方形' : draws(t.id) ? '：按住 Shift 畫直線' : '') + '">' + svgIcon(t.icon) + '<span>' + t.name + '</span></button>'; }).join('') +
      '<hr><div class="cs">' + COLORS.map(function(c){ return '<button type="button" class="c" data-c="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '色"><i></i></button>'; }).join('') + '</div>' +
      '<div class="ws">' + ['細', '中', '粗'].map(function(n, i){ return '<button type="button" class="w" data-w="' + i + '" title="' + n + '" aria-label="' + n + '"><i></i></button>'; }).join('') + '</div><hr>' +
      '<div class="two2"><button type="button" class="s" data-do="undo" title="復原（Ctrl + Z）" aria-label="復原">' + svgIcon(ICON.undo) + '</button><button type="button" class="s" data-do="redo" title="重做（Ctrl + Y）" aria-label="重做">' + svgIcon(ICON.redo) + '</button></div>' +
      '<button type="button" class="t" data-do="clear" title="清除這一頁的筆跡（可以復原）">' + svgIcon(ICON.clear) + '<span>清除</span></button>' +
      '<button type="button" class="t" data-do="board">' + svgIcon(ICON.board) + '<span></span></button><hr>' +
      '<button type="button" class="s" data-do="close" title="收起工具列，筆跡會留著" aria-label="收起工具列">' + svgIcon(ICON.close) + '</button>';
    [boardEl, pad, ring, tab, bar, canvas].forEach(function(n){ document.body.appendChild(n); });
    var tools = $('#top #tools');                     /* 章節版的閱讀模式：按鈕放在頁首 */
    if (tools) { var h = el('button', 'bdTop'); h.type = 'button'; h.title = tab.title; h.textContent = '白板'; tools.insertBefore(h, tools.firstChild); h.addEventListener('click', function(){ if (open) show(false); else choose(lastPen); }); }

    tab.addEventListener('click', function(){ choose(lastPen); });
    [bar, tab].forEach(function(n){ n.addEventListener('mousedown', function(e){ e.preventDefault(); }); });                /* 不搶走鍵盤焦點，空白鍵與方向鍵照常使用 */
    dragBar($('.grip', bar));
    bar.addEventListener('click', function(e){
      var b = e.target.closest('button'), d; if (!b) return; d = b.dataset;
      if (d.tool) choose(d.tool);
      else if (d.c) { if (!opt[tool] || tool === 'erase') choose(lastPen); opt[tool][0] = d.c; sync(); }
      else if (d.w) { if (!opt[tool]) choose(lastPen); opt[tool][1] = +d.w; sync(); }
      else if (d['do'] === 'undo') step('undo', 'redo'); else if (d['do'] === 'redo') step('redo', 'undo');
      else if (d['do'] === 'clear') clear(); else if (d['do'] === 'board') board(!boardOn); else if (d['do'] === 'close') show(false);
    });
    pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('pointerleave', function(){ if (!act) showRing(false); }); pad.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    pad.addEventListener('wheel', function(e){ if (boardOn) e.preventDefault(); }, { passive:false });
    window.addEventListener('pointermove', yieldTo, true); window.addEventListener('pointermove', laserMove, true); window.addEventListener('pointerdown', laserMove, true);
    document.addEventListener('pointerleave', function(){ if (tool === 'laser') { lastXY = null; if (!raf) raf = requestAnimationFrame(beam); } });
    window.addEventListener('resize', function(){ sync(); place(); });
  }

  /* 快捷鍵；正在輸入文字時不作用 */
  function keys(e){
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(range|checkbox|radio)$/.test(e.target.type) || e.target.isContentEditable || e.altKey) return;
    var k = (/^Key[A-Z]$/.test(e.code) ? e.code.charAt(3) : e.key || '').toLowerCase(), i;
    if (e.ctrlKey || e.metaKey) {
      if (open && (k === 'z' || k === 'y')) { if (k === 'y' || e.shiftKey) step('redo', 'undo'); else step('undo', 'redo'); e.preventDefault(); }
      return;
    }
    if (k === 'escape' && !$('#overview.open')) {     /* 先放下筆，再收起空白板，最後才輪到網頁原本的 Esc */
      if (tool !== 'cursor') choose('cursor'); else if (boardOn) board(false); else return;
      e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    if (e.repeat) return;
    if (k === 'w') { board(!boardOn); return; }
    if (k === 'v' && !open) return;
    for (i = 0; i < TOOLS.length; i++) if (TOOLS[i].key === k) { choose(k === 'l' && tool === 'laser' ? 'cursor' : TOOLS[i].id); return; }
  }

  function init(){
    slides = $$('#stage .slide'); if (!slides.length) return;
    build(); load(); show(false);
    window.addEventListener('keydown', keys, true);
    document.addEventListener('slide:enter', function(){ drop(); boardOn = false; refresh(); place(); });
    if (window.MutationObserver) new MutationObserver(function(){ drop(); boardOn = false; pos = null; refresh(); place(); }).observe(root, { attributes:true, attributeFilter:['data-mode'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
