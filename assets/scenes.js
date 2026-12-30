/* =============================================================
   scenes.js — 各週的概念動畫（引擎在 anim.js）
   畫面大小 1280 × 470；每個 s.beat() 是按「下一段」會停下來的地方。
   字幕裡 <b> 黃色、<i> 藍色、<u> 紅色、<code> 程式碼。
   ============================================================= */
(function (F) {
  'use strict';
  var add = F.add, PI = Math.PI;
  function range(a, b){ var r = []; for (var i = a; i < b; i++) r.push(i); return r; }

  /* 長條圖：每一條是一個群組，原點在底部中央 */
  function bars(s, C, data, o){
    return data.map(function(v, i){
      var h = v * o.k, r = s.rect({ p:[0, -h / 2], w:o.w, h:h, rx:5, fill:o.color || C.blue, stroke:null }), t = s.text(String(v), { p:[0, -h - 17], size:22, font:'code', weight:600 });
      var g = s.group([r, t], { p:[o.x + i * o.gap, o.y] }); g.r = r; g.n = t; g.val = v; return g;
    });
  }

  /* ================= W01 從原始碼到執行 ================= */
  add('compile', function(s, C){
    function card(x, w, title, col){ return { r:s.rect({ p:[x, 245], w:w, h:260, rx:10, stroke:col, fill:C.panel }), t:s.text(title, { p:[x, 92], size:20, font:'code', fill:col, weight:600 }) }; }
    var src = card(230, 330, 'Hello.java', C.blue);
    var L = ['public class Hello {', '  public static void', '    main(String[] a) {', '    System.out', '      .println("Hi");', '  }', '}'].map(function(l, i){ return s.code(l, { p:[86, 146 + i * 33], size:17 }); });
    s.beat('這是你寫的<b>原始碼</b>：給人看的文字，電腦其實看不懂。');
    s.play(s.create(src.r), { d:.9 }); s.play(s.write(src.t), { d:.5 }); s.play(s.write(L), { d:.7, lag:.14, hold:.3 });

    var m = s.rect({ p:[575, 245], w:170, h:130, rx:14, stroke:C.gold, fill:C.panel }), mt = [s.text('編譯器', { p:[575, 230], size:24, fill:C.gold, weight:600 }), s.text('javac', { p:[575, 264], size:18, font:'code', fill:C.grey })];
    var a1 = s.arrow([400, 245], [484, 245], { stroke:C.grey }), ok = s.text('✓ 語法檢查', { p:[575, 338], size:19, fill:C.green });
    s.beat('存檔時，Eclipse 會自動呼叫<b>編譯器</b>。它先檢查語法；只要有一個錯誤，就停在這裡。');
    s.play([s.create(m), s.write(mt), s.create(a1)], { d:.9 });
    s.play(L.map(function(l){ return s.to(s.clone(l), { p:[540, 245], s:.12, o:0 }, { e:'in_' }); }), { d:.9, lag:.09 });
    s.play([s.indicate(m, { c:C.gold, k:1.08 }), s.write(ok)], { d:.8, hold:.2 });

    var cls = card(910, 260, 'Hello.class', C.teal), a2 = s.arrow([666, 245], [770, 245], { stroke:C.grey });
    var B = ['CA FE BA BE', '00 00 00 45', '00 1D 0A 00', '02 00 03 07', '00 04 0C 00'].map(function(l, i){ return s.text(l, { p:[910, 165 + i * 40], size:21, font:'code', fill:'#9fb4bd' }); });
    s.beat('檢查通過，就翻譯成<b>位元組碼</b> <code>.class</code>。這不是給人看的，也還不是電腦的機器語言。');
    s.play([s.create(a2), s.create(cls.r), s.write(cls.t)], { d:.9 }); s.play(s.write(B), { d:.6, lag:.12, hold:.3 });

    var j = s.circle({ p:[1250, 245], R:78, stroke:C.purple, fill:C.panel, sw:3 }), jt = [s.text('JVM', { p:[1250, 236], size:34, fill:C.purple, weight:700 }), s.text('Java 虛擬機器', { p:[1250, 268], size:14.5, fill:C.grey })];
    var a3 = s.arrow([1048, 245], [1163, 245], { stroke:C.grey }), Y = [110, 245, 380];
    var os = ['Windows', 'macOS', 'Linux'].map(function(n, i){ return [s.rect({ p:[1590, Y[i]], w:200, h:76, rx:10, stroke:C.grey, fill:C.panel }), s.text(n, { p:[1590, Y[i]], size:23 })]; });
    var a4 = Y.map(function(y){ return s.arrow([1334, 245 + (y - 245) * .18], [1482, y], { stroke:C.dim }); });
    s.beat('按下 Run，換 <b>JVM</b> 上場：它讀取 <code>.class</code>，再翻成<b>這台電腦</b>聽得懂的指令。');
    s.play(s.to(s.cam, { p:[-620, 0] }), { d:1.4 }); s.play([s.create(a3), s.create(j), s.write(jt)], { d:1 });
    s.play([s.create(a4), s.create(os)], { d:.7, lag:.07, hold:.3 });

    var hi = Y.map(function(y){ return s.text('Hi', { p:[1770, y], size:34, font:'code', fill:C.green, weight:700 }); });
    s.beat('所以同一份 <code>.class</code> 拿到不同的系統都能跑，結果也一樣。這就是 Java 的「<b>寫一次，到處執行</b>」。');
    s.play(s.indicate(j, { c:C.purple, k:1.1 }), { d:.8 }); s.play(hi.map(function(h){ return s.fadeIn(h, { from:[-60, 0] }); }), { d:.7, lag:.18, hold:.5 });
  });

  /* ================= W03 指定：先算右邊，再放進左邊 ================= */
  add('assign', function(s, C){
    var box = s.rect({ p:[640, 350], w:200, h:130, rx:8, stroke:C.blue, fill:C.panel, sw:3 }), lab = s.text('score', { p:[640, 262], size:24, font:'code', fill:C.blue }), v = s.text('85', { p:[640, 350], size:60, font:'code', weight:700 });
    s.beat('變數就像貼了名字的盒子。現在 <code>score</code> 裡面裝著 <b>85</b>。');
    s.play([s.create(box), s.write(lab)], { d:.9 }); s.play(s.grow(v), { d:.7, hold:.2 });

    var T = s.row([['score', C.blue], ' = ', ['score', C.blue], ' + ', ['5', C.green], ';'], { x:640, y:95, size:46, font:'code' }), eq = T[1];
    var rx = (T[2].v.p[0] + T[4].v.p[0]) / 2, ar = s.arrow([rx, 56], [T[0].v.p[0], 56], { stroke:C.yellow, bend:-64, sw:3 });
    s.beat('<code>=</code> 不是「等於」。它的意思是：<b>把右邊算好，放進左邊</b>。');
    s.play(s.write(T), { d:.6, lag:.12 }); s.play([s.indicate(eq, { k:1.5 }), s.create(ar)], { d:1, hold:.3 });

    var c = s.clone(v), p = s.clone(T[3]), f = s.clone(T[4]);
    s.beat('第一步，只看<b>右邊</b>：把 <code>score</code> 換成盒子裡目前的值。');
    s.play([s.dim([T[0], T[1]], .3), s.fadeOut(ar)], { d:.5 });
    s.play(s.to(c, { p:[T[2].v.p[0], 185], s:.77 }, { arc:-.9 }), { d:1.1 }); s.play([s.by(p, 0, 90), s.by(f, 0, 90)], { d:.6, lag:.1, hold:.3 });

    var n = s.text('90', { p:[rx, 185], size:60, font:'code', weight:700, fill:C.yellow });
    s.beat('算出 85 + 5 = <b>90</b>。這時候盒子裡還是 85，什麼都還沒改變。');
    s.play([c, p, f].map(function(m){ return s.to(m, { p:[rx, 185], o:0, s:.5 }); }), { d:.7 }); s.play(s.grow(n), { d:.6 }); s.play(s.indicate(v), { d:.8, hold:.2 });

    s.beat('第二步，放進<b>左邊</b>的盒子。原本的 85 被蓋掉，<u>再也找不回來</u>。');
    s.play(s.to(T[0], { o:1 }), { d:.4 });
    s.play([s.to(v, { p:[640, 452], o:0, fill:C.red, r:18 }, { delay:.45, d:.8, e:'in_' }), s.to(n, { p:[640, 350] }, { arc:.8, d:1.1 })]); s.play(s.to(n, { fill:C.white }), { d:.5, hold:.2 });

    var sh = s.code('score += 5;', { p:[640, 185], size:40, anchor:'middle' });
    s.beat('這個動作太常用了，所以有簡寫：<code>score += 5;</code>，意思完全一樣。');
    s.play(s.to(T, { o:.35 }), { d:.4 }); s.play(s.write(sh), { d:1.1, hold:.6 });
  });

  /* ================= W03 整數除法 ================= */
  add('intdiv', function(s, C){
    var f1 = s.row(['7', ' / ', '2', [' = ', C.grey], ['3', C.yellow]], { x:390, y:76, size:44, font:'code' }), Y = 236;
    var b = range(0, 7).map(function(i){ return s.rect({ p:[412 + i * 76, Y], w:62, h:62, rx:7, fill:C.blue, stroke:null }); });
    s.beat('<code>7 / 2</code> 到底在問什麼？它在問：7 個東西，每 2 個一組，<b>可以分成幾組</b>？');
    s.play(s.write(f1.slice(0, 3)), { d:.6, lag:.1 }); s.play(s.grow(b), { d:.5, lag:.08, hold:.2 });

    var X = [270, 490, 710, 930], fr = X.slice(0, 3).map(function(x){ return s.rect({ p:[x, Y], w:166, h:96, rx:12, stroke:C.teal, sw:3 }); }), nm = X.slice(0, 3).map(function(x, i){ return s.text('第 ' + (i + 1) + ' 組', { p:[x, Y + 74], size:19, fill:C.teal }); });
    s.beat('兩個兩個圈起來，剛好 <b>3 組</b>。');
    s.play(b.map(function(m, i){ return s.to(m, { p:[X[i >> 1] + (i % 2 ? 37 : -37), Y] }); }), { d:1, lag:.03 });
    s.play(fr.map(function(r, i){ return [s.create(r, { delay:i * .25 }), s.fadeIn(nm[i], { delay:i * .25 + .2 })]; }), { d:.6, hold:.2 });

    var last = b[6];
    s.beat('剩下的 1 個湊不滿一組。<code>int</code> 裝不下小數，所以<u>直接丟掉</u>：答案是 <b>3</b>，不是 3.5。');
    s.play(s.to(last, { fill:C.red }), { d:.4 }); s.play([s.by(last, 40, 190, { e:'in_' }), s.to(last, { r:70, o:0 }, { e:'in_' })], { d:1 }); s.play(s.write(f1.slice(3)), { d:.7, hold:.3 });

    var f2 = s.row(['7', ' % ', '2', [' = ', C.grey], ['1', C.gold]], { x:890, y:76, size:44, font:'code' });
    s.beat('想知道剩下多少，就用 <code>%</code>：它把被丟掉的部分<b>撿回來</b>。');
    s.play(s.write(f2.slice(0, 3)), { d:.7 }); s.play([s.to(last, { p:[X[3] - 37, Y], r:0, fill:C.gold }), s.to(last, { o:1 }, { d:.3 })], { d:.9 }); s.play(s.write(f2.slice(3)), { d:.6, hold:.3 });

    var f3 = s.row([['(double) ', C.teal], '7', ' / ', '2', [' = ', C.grey], ['3.5', C.yellow]], { x:890, y:76, size:36, font:'code' }), g4 = s.rect({ p:[X[3], Y], w:166, h:96, rx:12, stroke:C.teal, sw:3, dash:'7 8' }), n4 = s.text('半組 = 0.5', { p:[X[3], Y + 74], size:19, fill:C.teal });
    s.beat('如果先轉成 <code>double</code>，剩下的 1 個就算<b>半組</b>，答案是 3.5。小數有地方放，就不會不見。');
    s.play(s.fadeOut(f2), { d:.4 }); s.play(s.write(f3.slice(0, 4)), { d:.8 }); s.play([s.fadeIn(g4), s.fadeIn(n4), s.to(last, { fill:C.blue })], { d:.8 }); s.play(s.write(f3.slice(4)), { d:.7, hold:.6 });
  });

  /* ================= W06 % 把數線捲成圓 ================= */
  add('modclock', function(s, C){
    var HUE = ['#fc6255', '#f0ac5f', '#ffe066', '#83c167', '#5cd0b3', '#58c4dd', '#b189c6'], N = 21, O = [390, 238], R = 84;
    function pos(k, u){                               /* 曲率從 0 變到 1/R，數線就慢慢捲起來 */
      var ph = u * 2 * PI / 7, L = 56 + (R * 2 * PI / 7 - 56) * u, e = 31 * k / 7 * u * u, th = ph * k, x0 = 80 + (O[0] - 80) * u, y0 = 238 + (O[1] - R - 238) * u;
      if (ph < 1e-4) return [x0 + L * k, y0];
      var q = L / ph; return [x0 + q * Math.sin(th) + e * Math.sin(th), y0 + q * (1 - Math.cos(th)) - e * Math.cos(th)];
    }
    var ray = [0, 2, 5].map(function(r){ var a = r * 2 * PI / 7 - PI / 2; return s.line([O[0] + 30 * Math.cos(a), O[1] + 30 * Math.sin(a)], [O[0] + 205 * Math.cos(a), O[1] + 205 * Math.sin(a)], { stroke:HUE[r], sw:3 }); });
    var st = s.custom({ u:0, hue:0 }, function(el, n, A, node){
      var c = el._k; if (!c) { c = el._k = { p:el.appendChild(node('path')), d:[], t:[] }; range(0, N).forEach(function(k){ c.d.push(el.appendChild(node('circle'))); var t = el.appendChild(node('text')); t.textContent = k; t.setAttribute('style', 'font:600 13px Consolas,monospace'); t.setAttribute('text-anchor', 'middle'); c.t.push(t); }); }
      var d = '', i, L = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (i = 0; i <= (N - 1) * 8; i++) { var q = pos(i / 8, n.u); L.push(q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      var z = Math.min(1, 410 / Math.max(1, y1 - y0), 1200 / (x1 - x0)), ox = Math.max(30, Math.min(x0, 1250 - (x1 - x0) * z)), oy = Math.max(24, Math.min(y0, 440 - (y1 - y0) * z));      /* 捲到一半會變很大，縮放讓它留在畫面內 */
      function at(k){ var q = L[k * 8]; return [ox + (q[0] - x0) * z, oy + (q[1] - y0) * z]; }
      L.forEach(function(q, i){ d += (i ? 'L' : 'M') + (ox + (q[0] - x0) * z).toFixed(1) + ' ' + (oy + (q[1] - y0) * z).toFixed(1); });
      A(c.p, 'd', d); A(c.p, 'fill', 'none'); A(c.p, 'stroke', C.dim); A(c.p, 'stroke-width', 2);
      c.d.forEach(function(x, k){ var q = at(k), on = n.hue > k / N; A(x, 'cx', q[0]); A(x, 'cy', q[1]); A(x, 'r', 13); A(x, 'fill', on ? HUE[k % 7] : '#23303c'); A(c.t[k], 'x', q[0]); A(c.t[k], 'y', q[1] + 4.6); A(c.t[k], 'fill', on ? '#0b0f14' : C.white); });
    });
    s.beat('先把整數排在一條數線上：0、1、2、3 …');
    s.play(s.fadeIn(st), { d:1.2, hold:.2 });
    s.beat('現在把這條線<b>捲起來</b>，每 7 格剛好繞一圈。這就是 <code>% 7</code> 在做的事。');
    s.play(s.to(st, { u:1 }), { d:3.4, hold:.3 });

    var tx = [0, 2, 5].map(function(r, i){ return s.row([[r + '、' + (r + 7) + '、' + (r + 14), HUE[r]], ['　除以 7，餘數都是 ', C.grey], [String(r), HUE[r]]], { x:690, y:150 + i * 88, size:27, anchor:'start', weight:600 }); });
    s.beat('落在<b>同一個方向</b>的數，除以 7 的餘數都一樣。餘數就是「繞完整圈之後，停在哪裡」。');
    s.play(s.to(st, { hue:1 }, { e:'linear' }), { d:1.6 }); ray.forEach(function(l, i){ s.play([s.create(l), s.fadeIn(tx[i], { from:[30, 0] })], { d:.7, hold:.15 }); });

    var ring = s.circle({ p:O, R:122, stroke:C.dim, sw:3 }), D = ['日', '一', '二', '三', '四', '五', '六'], day = D.map(function(d, i){ var a = i * 2 * PI / 7 - PI / 2; return s.text(d, { p:[O[0] + 160 * Math.cos(a), O[1] + 160 * Math.sin(a)], size:28, weight:600, fill:HUE[i] }); });
    var idx = D.map(function(d, i){ var a = i * 2 * PI / 7 - PI / 2; return s.text(String(i), { p:[O[0] + 98 * Math.cos(a), O[1] + 98 * Math.sin(a)], size:16, font:'code', fill:C.grey }); });
    var hand = s.arrow([0, 0], [0, -78], { p:O, r:2 * 360 / 7, stroke:C.white, sw:5, tip:20 }), hub = s.dot({ p:O, R:8 });
    var q1 = s.text('今天星期二', { p:[690, 120], size:30, anchor:'start', weight:600 }), cn = s.number(0, function(n){ return '過了 ' + Math.round(n) + ' 天'; }, { p:[690, 180], size:30, anchor:'start', fill:C.yellow, weight:600 });
    s.beat('星期就是這樣一個圓。今天是<b>星期二</b>，100 天後是星期幾？');
    s.play([s.fadeOut(st), s.fadeOut(ray), s.fadeOut(tx)], { d:.8 }); s.play([s.create(ring), s.fadeIn(day), s.fadeIn(idx)], { d:.9 }); s.play([s.create(hand), s.grow(hub), s.write(q1)], { d:.8, hold:.2 });

    var w1 = s.text('100 = 14 圈 × 7 + 2', { p:[690, 262], size:28, anchor:'start', font:'code' }), w2 = s.code('(2 + 100) % 7', { p:[690, 330], size:28 }), w3 = s.text('→ 4，星期四', { p:[930, 330], size:28, anchor:'start', fill:C.teal, weight:600 });
    s.beat('讓指針真的走 100 步：整圈的部分<b>完全不影響答案</b>，只有餘數重要。');
    s.play(s.fadeIn(cn), { d:.3 }); s.play([s.to(hand, { r:102 * 360 / 7 }), s.count(cn, 100)], { d:6 }); s.play([s.indicate(day[4], { k:1.6 }), s.write(w1)], { d:1 }); s.play(s.write(w2), { d:.8 }); s.play(s.write(w3), { d:.7, hold:.5 });
  });

  /* ================= W07 && 與 ||：數線上的重疊 ================= */
  add('logic', function(s, C){
    var X = function(v){ return 330 + 7.6 * v; }, Y = [78, 176, 318], ax = Y.map(function(y, i){ return s.axis({ x:330, y:y, w:760, min:0, max:100, step:20, color:C.dim, labels:i === 2 ? [0, 20, 40, 60, 80, 100] : [] }).m; });
    function seg(a, b, y, col){ return s.rect({ p:[X((a + b) / 2), y], w:(b - a) * 7.6, h:18, rx:9, fill:col, stroke:null, O:.85 }); }
    var c1 = s.code('score >= 60', { p:[64, Y[0]], size:24 }), c2 = s.code('score < 80', { p:[64, Y[1]], size:24 }), a = seg(60, 100, Y[0], C.blue), b = seg(0, 80, Y[1], C.gold);
    var da = s.dot({ p:[X(60), Y[0]], R:11, fill:C.blue, stroke:C.bg, sw:3 }), db = s.circle({ p:[X(80), Y[1]], R:10, fill:C.bg, stroke:C.gold, sw:4 }), na = s.text('60', { p:[X(60), Y[0] - 28], size:18, font:'code', fill:C.blue }), nb = s.text('80', { p:[X(80), Y[1] - 28], size:18, font:'code', fill:C.gold });
    function sweep(r, from){ var p = r.v.p, w = r.v.w; return [s.to(r, { o:r.O }, { d:.05 }), { acts:[{ m:r, p:'p', from:[X(from), p[1]], to:p }, { m:r, p:'w', from:0, to:w }] }]; }
    s.beat('一個條件，就是數線上的<b>一段範圍</b>。<code>score &gt;= 60</code> 包含 60 這個點，所以是實心。');
    s.play([s.create(ax[0]), s.write(c1)], { d:.8 }); s.play([s.grow(da), s.fadeIn(na)], { d:.5 }); s.play(sweep(a, 60), { d:1, hold:.2 });
    s.beat('<code>score &lt; 80</code> 往左邊延伸。它<b>不包含</b> 80，所以是空心。');
    s.play([s.create(ax[1]), s.write(c2)], { d:.8 }); s.play([s.grow(db), s.fadeIn(nb)], { d:.5 }); s.play(sweep(b, 80), { d:1, hold:.2 });

    var a2 = s.clone(a), b2 = s.clone(b), r = seg(60, 80, Y[2], C.green), t1 = s.code('score >= 60 && score < 80', { p:[X(50), Y[2] + 72], size:26, anchor:'middle' }), g = [s.line([X(60), Y[0] + 14], [X(60), Y[2] - 14], { stroke:C.green, sw:2, dash:'4 7' }), s.line([X(80), Y[1] + 14], [X(80), Y[2] - 14], { stroke:C.green, sw:2, dash:'4 7' })];
    s.beat('<code>&amp;&amp;</code> 是「<b>而且</b>」：把兩段疊在一起，只留下<b>重疊</b>的部分。');
    s.play(s.create(ax[2]), { d:.6 }); s.play([s.by(a2, 0, Y[2] - Y[0]), s.by(b2, 0, Y[2] - Y[1])], { d:1.1 }); s.play(s.fadeIn(g), { d:.4 }); s.play([s.fadeIn(r), s.to([a2, b2], { o:0 })], { d:.7 }); s.play(s.write(t1), { d:.9, hold:.2 });

    var lamp = Y.map(function(y){ return s.text('', { p:[1180, y], size:24, font:'code', weight:700 }); }), pin = s.line([0, 42], [0, Y[2] + 12], { p:[X(30), 0], stroke:C.white, sw:2 }), pv = s.number(30, function(n){ return String(Math.round(n)); }, { p:[X(30), 24], size:24, font:'code', weight:700 });
    function test(v, first){ var q = [v >= 60, v < 80, v >= 60 && v < 80]; s.set(lamp, { str:' ' }); if (!first) s.play([s.to(pin, { p:[X(v), 0] }), s.to(pv, { p:[X(v), 24] }), s.count(pv, v)], { d:1 }); lamp.forEach(function(m, i){ s.set(m, { str:String(q[i]), fill:q[i] ? C.green : C.red }); s.play(s.grow(m), { d:.35 }); }); s.wait(.5); }
    s.beat('拿三個分數來試。30 和 90 都只碰到一段；只有 <b>70</b> 同時落在兩段裡。');
    s.play([s.create(pin), s.fadeIn(pv)], { d:.5 }); test(30, true); test(90); test(70);

    var u = seg(0, 100, Y[2], C.red), t2 = s.code('score >= 60 || score < 80', { p:[X(50), Y[2] + 72], size:26, anchor:'middle' });
    s.beat('如果誤寫成 <code>||</code>「<b>或者</b>」，兩段合起來蓋滿整條線：<u>任何分數都成立</u>，這個判斷就沒有意義了。');
    s.play([s.fadeOut([pin, pv, r, t1]), s.fadeOut(lamp), s.fadeOut(g)], { d:.5 }); s.set(a2, { p:a.v.p, o:a.O }); s.set(b2, { p:b.v.p, o:b.O });
    s.play([s.by(a2, 0, Y[2] - Y[0]), s.by(b2, 0, Y[2] - Y[1])], { d:1 }); s.play([s.fadeIn(u), s.to([a2, b2], { o:0 }), s.write(t2)], { d:.9, hold:.6 });
  });

  /* ================= W07 else if：剩下的才輪到下一個 ================= */
  add('elseif', function(s, C){
    var X = function(v){ return 560 + 6.4 * v; }, Y = [182, 252, 322, 392], T = 88, col = { A:C.green, B:C.blue, C:C.gold, F:C.red };
    var pc = [[90, 100, 'A'], [80, 90, 'B'], [60, 80, 'C'], [0, 60, 'F']].map(function(q){ var r = s.rect({ p:[X((q[0] + q[1]) / 2), T], w:(q[1] - q[0]) * 6.4 - 3, h:46, rx:5, fill:C.dim, stroke:null }); r.g = q[2]; return r; });
    var nums = [0, 60, 80, 90, 100].map(function(v){ return s.text(String(v), { p:[X(v), T - 42], size:17, font:'code', fill:C.grey }); });
    var cd = ['if (score >= 90)', 'else if (score >= 80)', 'else if (score >= 60)', 'else'].map(function(c, i){ return s.code(c, { p:[64, Y[i]], size:23 }); }), lane = Y.map(function(y){ return s.line([560, y + 30], [1200, y + 30], { stroke:C.line, sw:1.5 }); });
    var tag = ['A', 'B', 'C', 'F'].map(function(g, i){ return s.text(g, { p:[500, Y[i]], size:32, weight:700, fill:col[g] }); }), hb = s.rect({ p:[244, Y[0]], w:380, h:48, rx:6, stroke:C.yellow, sw:2.5 });
    var up = s.text('還沒決定的分數', { p:[64, T], size:21, anchor:'start', fill:C.grey });
    s.beat('把所有可能的分數 0～100 排成一條。<code>else if</code> 就像<b>依序撈魚</b>的網子，一層一層往下。');
    s.play(s.fadeIn(pc, { from:[0, -30] }), { d:.6, lag:.07 }); s.play([s.fadeIn(nums), s.fadeIn(up)], { d:.6 }); s.play([s.write(cd), s.create(lane), s.fadeIn(tag)], { d:.8, lag:.05, hold:.2 });

    function drop(list, i, g){ return s.play(list.map(function(m){ return [s.to(m, { p:[m.v.p[0], Y[i]], fill:col[g] })]; }), { d:.9 }); }
    s.beat('第一層撈 <code>&gt;= 90</code>：90 分以上的被帶走，<b>直接結束</b>，不會再往下。');
    s.play(s.create(hb), { d:.4 }); drop([pc[0]], 0, 'A'); s.play(s.indicate(tag[0], { k:1.3 }), { d:.6, hold:.2 });
    s.beat('第二層只面對<b>剩下的</b>。90 分以上早就不在了，所以不用再寫 <code>&amp;&amp; score &lt; 90</code>。');
    s.play(s.to(hb, { p:[244, Y[1]] }), { d:.5 }); drop([pc[1]], 1, 'B'); s.play(s.indicate(tag[1], { k:1.3 }), { d:.6, hold:.3 });
    s.beat('第三層撈走 60～79，最後剩下的<b>全部</b>歸 <code>else</code>。每個分數剛好進一個格子。');
    s.play(s.to(hb, { p:[244, Y[2]] }), { d:.4 }); drop([pc[2]], 2, 'C'); s.play(s.to(hb, { p:[244, Y[3]] }), { d:.4 }); drop([pc[3]], 3, 'F'); s.play(s.fadeOut(hb), { d:.4 });

    s.beat('如果把順序寫反，先問 <code>&gt;= 60</code> 會怎樣？');
    s.play(pc.map(function(m){ return s.to(m, { p:[m.v.p[0], T], fill:C.dim }); }), { d:.9 });
    var n0 = s.code('if (score >= 60)', { p:[64, Y[0]], size:23 }), n2 = s.code('else if (score >= 90)', { p:[64, Y[2]], size:23 });
    s.play([s.fadeOut([cd[0], cd[2]], { d:.3 }), s.fadeIn(n0, { from:[0, 40], delay:.2 }), s.fadeIn(n2, { from:[0, -40], delay:.2 }), s.retext(tag[0], 'C'), s.retext(tag[2], 'A'), s.to(tag[0], { fill:col.C }), s.to(tag[2], { fill:col.A })], { d:.8, hold:.2 });
    var no = [1, 2].map(function(i){ return s.text('沒有剩下的分數了', { p:[880, Y[i]], size:20, fill:C.red }); });
    s.beat('第一層就把 60 分以上<u>全部撈走</u>。後面的網子永遠是空的，考 95 分也只拿到 C。');
    s.play([s.to(hb, { p:[244, Y[0]], o:0 }, { d:.05 })]); s.play(s.create(hb), { d:.4 }); drop(pc.slice(0, 3), 0, 'C'); s.play(s.to(hb, { p:[244, Y[1]] }), { d:.4 }); s.play(s.fadeIn(no[0]), { d:.4 }); s.play(s.to(hb, { p:[244, Y[2]] }), { d:.4 }); s.play(s.fadeIn(no[1]), { d:.4 }); s.play(s.to(hb, { p:[244, Y[3]] }), { d:.4 }); drop([pc[3]], 3, 'F'); s.wait(.4);
  });

  /* ================= W08 == 比位址，equals 比內容 ================= */
  add('streq', function(s, C){
    function name(t, y){ return [s.rect({ p:[150, y], w:120, h:56, rx:8, stroke:C.blue, fill:C.panel }), s.text(t, { p:[150, y], size:27, font:'code', weight:600, fill:C.blue })]; }
    function obj(y, ad){ var c = s.cells(['A', 'm', 'y'], { x:490, y:y, size:58, gap:6, idx:false, color:C.teal }); return { f:s.rect({ p:[554, y], w:226, h:88, rx:12, stroke:C.dim, fill:'#10161d' }), c:c, ad:s.text('位址 ' + ad, { p:[554, y + 62], size:17, font:'code', fill:C.grey }) }; }
    var ya = 92, yb = 262, A = name('a', ya), B = name('b', yb), o1 = obj(ya, '@3f2a'), o2 = obj(yb, '@71c0');
    [o1, o2].forEach(function(o){ o.c.sq.concat(o.c.val).forEach(function(m){ o.f.el.parentNode.appendChild(m.el); }); });
    var ra = s.arrow([214, ya], [436, ya], { stroke:C.blue }), rb = s.arrow([214, yb], [436, yb], { stroke:C.blue }), k1 = s.code('String a = sc.next();', { p:[214, ya - 34], size:17 }), k2 = s.code('String b = "Amy";', { p:[214, yb - 34], size:17 });
    function show(o){ s.play(s.fadeIn(o.f), { d:.4 }); s.play([s.create(o.c.sq), s.write(o.c.val)], { d:.6, lag:.06 }); }
    s.beat('字串變數裡裝的不是文字，而是一支<b>箭頭</b>，指向記憶體裡的字串物件。');
    s.play([s.create(A), s.write(k1)], { d:.7 }); show(o1); s.play([s.create(ra), s.fadeIn(o1.ad)], { d:.7, hold:.2 });
    s.beat('程式裡直接寫的 <code>"Amy"</code> 是<b>另一個物件</b>。字一樣，但放在不同的地方。');
    s.play([s.create(B), s.write(k2)], { d:.7 }); show(o2); s.play([s.create(rb), s.fadeIn(o2.ad)], { d:.7, hold:.2 });

    var q = s.code('a == b', { p:[1000, 60], size:36, anchor:'middle' }), x1 = s.text('@3f2a', { p:[554, ya + 62], size:17, font:'code', fill:C.yellow }), x2 = s.text('@71c0', { p:[554, yb + 62], size:17, font:'code', fill:C.yellow }), ne = s.text('≠', { p:[1000, 150], size:40, fill:C.red }), f = s.text('false', { p:[1000, 225], size:40, font:'code', weight:700, fill:C.red });
    s.beat('<code>==</code> 比的是<b>箭頭</b>：兩支箭頭指到不同的地方，所以是 <u>false</u>。');
    s.play(s.write(q), { d:.7 }); s.play([s.indicate(ra), s.indicate(rb)], { d:.9 }); s.play([s.to(x1, { o:1 }, { d:.1 }), s.to(x2, { o:1 }, { d:.1 }), s.to(x1, { p:[890, 150], s:1.7 }), s.to(x2, { p:[1110, 150], s:1.7 })], { d:1 }); s.play(s.grow(ne), { d:.4 }); s.play(s.grow(f), { d:.6, hold:.3 });

    var q2 = s.code('a.equals(b)', { p:[1000, 60], size:36, anchor:'middle' }), t = s.text('true', { p:[1000, 395], size:40, font:'code', weight:700, fill:C.green });
    s.beat('<code>equals()</code> 會順著箭頭走過去，<b>一個字一個字</b>比對內容。');
    s.play(s.fadeOut([q, x1, x2, ne, f]), { d:.4 }); s.play(s.write(q2), { d:.7 });
    [0, 1, 2].forEach(function(i){ var y = 145 + i * 72, c1 = [s.clone(o1.c.sq[i]), s.clone(o1.c.val[i])], c2 = [s.clone(o2.c.sq[i]), s.clone(o2.c.val[i])], ok = s.text('✓', { p:[1000, y], size:32, fill:C.green }); s.play([s.to(c1, { p:[920, y] }), s.to(c2, { p:[1080, y] })], { d:.8 }); s.play([s.grow(ok), s.to([c1[0], c2[0]], { stroke:C.green })], { d:.35 }); });
    s.play(s.grow(t), { d:.6, hold:.3 });

    var Cc = name('c', 420), k3 = s.code('String c = "Amy";', { p:[230, 420], size:17 }), rc = s.arrow([214, 398], [440, 296], { stroke:C.gold }), q3 = s.code('b == c', { p:[720, 405], size:30 }), t3 = s.text('→ true', { p:[850, 405], size:30, font:'code', anchor:'start', fill:C.gold, weight:700 });
    s.beat('那為什麼有時候 <code>==</code> 也會對？因為程式裡相同的常值會<b>共用</b>同一個物件。這只是巧合，不能依賴。');
    s.play(s.fadeOut(t), { d:.3 }); s.play([s.create(Cc), s.write(k3)], { d:.7 }); s.play(s.create(rc), { d:.8 }); s.play([s.write(q3), s.write(t3)], { d:.8, hold:.6 });
  });

  /* ================= W08 0.1 + 0.2：放大數線 ================= */
  add('float', function(s, C){
    var Y = 230, U = 5.551115123125783e-17, HALF = .05;        /* U：0.25～0.5 之間相鄰兩個 double 的距離（2 的 -54 次方） */
    function X(off, z){ return 640 + off / (HALF * Math.pow(10, -z)) * 560; }
    var ax = s.custom({ z:0 }, function(el, n, A, node){
      var c = el._k || (el._k = { l:el.appendChild(node('path')), t:[] }), used = 0; A(c.l, 'd', 'M60 ' + Y + 'H1220'); A(c.l, 'stroke', C.grey); A(c.l, 'stroke-width', 2);
      for (var L = Math.max(1, Math.floor(n.z)); L <= n.z + 3.2 && L <= 17; L++) {          /* 每放大 10 倍，就冒出下一層刻度 */
        var gap = Math.pow(10, n.z - L) / HALF * 560, op = Math.max(0, Math.min(1, (Math.log(gap) / Math.LN10 - .95) / .9)); if (op <= 0) continue;
        for (var k = -Math.floor(580 / gap); k <= 580 / gap; k++) {
          var t = c.t[used] || (c.t[used] = el.appendChild(node('path'))), x = 640 + k * gap, h = 6 + 12 * op; used++;
          A(t, 'display', null); A(t, 'd', 'M' + x.toFixed(1) + ' ' + (Y - h) + 'V' + (Y + h)); A(t, 'stroke', C.grey); A(t, 'stroke-opacity', (op * .9).toFixed(2)); A(t, 'stroke-width', 1.5);
        }
      }
      for (; used < c.t.length; used++) A(c.t[used], 'display', 'none');
    });
    var c0 = s.line([640, Y - 62], [640, Y + 30], { stroke:C.yellow, sw:3 }), l0 = s.text('0.3', { p:[640, Y - 84], size:32, font:'code', weight:700, fill:C.yellow });
    var zoom = s.number(0, function(z){ var m = Math.pow(10, z); return '放大 ' + (m < 1e4 ? Math.round(m) + ' ' : m < 1e8 ? Math.round(m / 1e4) + ' 萬' : m < 1e12 ? Math.round(m / 1e8) + ' 億' : Math.round(m / 1e12) + ' 兆') + '倍'; }, { p:[1200, 34], size:24, anchor:'end', fill:C.grey });
    s.beat('這是 0.3 附近的數線。看起來很平滑，好像每個數都在上面。');
    s.play(s.fadeIn(ax), { d:.8 }); s.play([s.create(c0), s.write(l0)], { d:.8 }); s.play(s.fadeIn(zoom), { d:.4 });

    var ZE = Math.log(HALF / 1.5e-16) / Math.LN10;
    var pts = range(-3, 4).map(function(j){ return s.dot({ p:[X((j - .2) * U, ZE), Y], R:11, fill:C.blue }); }).filter(function(m){ return m.v.p[0] > 60 && m.v.p[0] < 1220; });
    s.beat('一直放大、一直放大 … <code>double</code> 只有 64 個位元，總有一刻會<b>看見縫隙</b>。');
    s.play([s.to(ax, { z:ZE }), s.count(zoom, ZE)], { d:7 }); s.play([s.dim(ax, .25), s.grow(pts)], { d:.8, lag:.04, hold:.2 });

    var P = pts.reduce(function(a, m){ return Math.abs(m.v.p[0] - X(-.2 * U, ZE)) < 1 ? m : a; }, null), Q = pts.reduce(function(a, m){ return Math.abs(m.v.p[0] - X(.8 * U, ZE)) < 1 ? m : a; }, null);
    var tr = s.text('真正的 0.3 在這裡，但沒有點可以放', { p:[640, Y - 128], size:20, fill:C.yellow });
    s.beat('<code>double</code> 只能停在這些<i>藍點</i>上。真正的 0.3 落在<b>兩點之間</b>，存不進去。');
    s.play(s.write(tr), { d:.9 }); s.play(pts.map(function(m){ return s.indicate(m, { k:1.5 }); }), { d:.6, lag:.08, hold:.2 });

    var px = P.v.p[0], qx = Q.v.p[0], a1 = s.arrow([px - 60, Y + 88], [px - 6, Y + 18], { stroke:C.teal }), t1 = [s.code('0.3', { p:[px - 105, Y + 116], size:28, anchor:'middle' }), s.text('存成左邊這個點', { p:[px - 105, Y + 150], size:18, fill:C.teal })];
    var a2 = s.arrow([qx + 60, Y + 88], [qx + 6, Y + 18], { stroke:C.red }), t2 = [s.code('0.1 + 0.2', { p:[qx + 110, Y + 116], size:28, anchor:'middle' }), s.text('算出來是右邊這個點', { p:[qx + 110, Y + 150], size:18, fill:C.red })];
    s.beat('寫 <code>0.3</code> 時，存成最近的<b>左邊</b>那個點；<code>0.1 + 0.2</code> 累積了誤差，落在<b>右邊</b>那個點。');
    s.play([s.to(P, { fill:C.teal, R:14 }), s.create(a1), s.write(t1)], { d:1, hold:.3 }); s.play([s.to(Q, { fill:C.red, R:14 }), s.create(a2), s.write(t2)], { d:1, hold:.3 });

    var eq = s.code('0.1 + 0.2 == 0.3', { p:[640, 34], size:30, anchor:'middle' }), ff = s.text('→ false', { p:[850, 34], size:30, font:'code', anchor:'start', weight:700, fill:C.red });
    s.beat('兩個點只差一格，但 <code>==</code> 要求<b>完全同一個點</b>，所以結果是 <u>false</u>。');
    s.play(s.write(eq), { d:.8 }); s.play(s.write(ff), { d:.6, hold:.3 });

    var ZB = Math.log(HALF / 2.6e-9) / Math.LN10, wd = X(1e-9, ZB) - 640, bk = s.rect({ p:[640, Y], w:wd * 2, h:76, rx:10, stroke:C.green, fill:C.green, fo:.13, sw:3 }), bl = s.text('誤差在 1e-9 以內', { p:[640, Y + 66], size:21, fill:C.green }), e2 = s.code('Math.abs(a - b) < 1e-9', { p:[640, 34], size:30, anchor:'middle' }), ft = s.text('→ true', { p:[880, 34], size:30, font:'code', anchor:'start', weight:700, fill:C.green });
    s.beat('正確做法：退後一步看。只要兩個點<b>靠得夠近</b>，就當作相等。');
    s.play([s.fadeOut([tr, eq, ff, a1, a2]), s.fadeOut(t1), s.fadeOut(t2), s.fadeOut(pts.filter(function(m){ return m !== P && m !== Q; })), s.dim(ax, 1)], { d:.6 });
    s.play([s.to(ax, { z:ZB }), s.count(zoom, ZB), s.to(P, { p:[640, Y] }, { d:1.2 }), s.to(Q, { p:[640, Y] }, { d:1.2 })], { d:3.2 }); s.play([s.create(bk), s.fadeIn(bl)], { d:.9 }); s.play(s.write(e2), { d:.9 }); s.play(s.write(ft), { d:.6, hold:.6 });
  });

  /* ================= W04 方法呼叫：一段一段換成回傳值 ================= */
  add('method', function(s, C){
    var SZ = 30, YT = 44, u = 33, RX = 574, RY = 322;
    function T(str, col){ var m = s.text(str, { size:SZ, font:'code', fill:col || C.white }); m.wd = s.measure(str, SZ, 'code'); return m; }
    function place(list){ var w = 0; list.forEach(function(m){ w += m.wd; }); var x = 640 - w / 2; return list.map(function(m){ var p = [x + m.wd / 2, YT]; x += m.wd; return p; }); }
    var L = [T('double c = '), T('Math.sqrt(', C.gold), T('Math.pow(3, 2)', C.blue), T(' + '), T('Math.pow(4, 2)', C.teal), T(')', C.gold), T(';')];
    place(L).forEach(function(p, i){ L[i].v.p = L[i].init.p = p; });
    /* 直角三角形：直角在 (RX, RY)，兩股 3 與 4 */
    var tri = s.path('M0 0V' + (-3 * u) + 'L' + 4 * u + ' 0Z', { p:[RX, RY], stroke:C.white, fill:C.white, fo:.08, sw:3 }), cells = [], a = [], b = [], i, j;
    var n3 = s.text('3', { p:[RX + 15, RY - 1.45 * u], size:21, font:'code' }), n4 = s.text('4', { p:[RX + 1.6 * u, RY - 15], size:21, font:'code' });
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) a.push(s.rect({ p:[RX - (j + .5) * u, RY - (i + .5) * u], w:u - 3, h:u - 3, rx:3, fill:C.blue, stroke:null, O:.9 }));
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) b.push(s.rect({ p:[RX + (j + .5) * u, RY + (i + .5) * u], w:u - 3, h:u - 3, rx:3, fill:C.teal, stroke:null, O:.9 }));
    function swapIn(from, to, str, col){                /* 把第 from～to-1 段換成一段新文字 */
      var old = L.slice(from, to), w = 0, x0 = old[0].v.p[0] - old[0].wd / 2; old.forEach(function(m){ w += m.wd; });
      var n = T(str, col); n.v.p = n.init.p = [x0 + w / 2, YT]; L.splice.apply(L, [from, to - from, n]);
      s.play([s.fadeOut(old, { d:.5 }), old.map(function(m){ return s.to(m, { p:[x0 + w / 2, YT], s:.4 }, { d:.5 }); })]); s.play(s.grow(n), { d:.5 });
      var P = place(L); s.play(L.map(function(m, k){ return s.to(m, { p:P[k] }); }), { d:.7, hold:.25 });
    }
    s.beat('直角三角形兩股是 3 和 4，斜邊多長？這一行很長，電腦會<b>從最裡面的括號</b>開始，一次換掉一段。');
    s.play(s.write(L), { d:.6, lag:.14 }); s.play([s.create(tri), s.fadeIn([n3, n4])], { d:1, hold:.2 });
    s.beat('<code>Math.pow(3, 2)</code> 算完，<b>整段就換成它的回傳值</b> 9.0。圖上是邊長 3 的正方形，共 9 格。');
    s.play(s.indicate(L[2], { k:1.08 }), { d:.7 }); s.play(s.grow(a), { d:.4, lag:.05 }); swapIn(2, 3, '9.0', C.blue);
    s.beat('同樣地，<code>Math.pow(4, 2)</code> 換成 16.0。方法就像機器：<b>放引數進去，拿回傳值出來</b>。');
    s.play(s.indicate(L[4], { k:1.08 }), { d:.7 }); s.play(s.grow(b), { d:.4, lag:.035 }); swapIn(4, 5, '16.0', C.teal);

    var ux = [4 / 5, 3 / 5], nx = [3 / 5, -4 / 5], O = [RX, RY - 3 * u], ang = Math.atan2(3, 4) * 180 / PI, all = a.concat(b);
    s.beat('9.0 + 16.0 = 25.0。兩個正方形的格子，剛好拼成<b>斜邊上的</b>大正方形。');
    s.play(all.map(function(m, k){ var r = Math.floor(k / 5), c = k % 5; return s.to(m, { p:[O[0] + ((c + .5) * ux[0] + (r + .5) * nx[0]) * u, O[1] + ((c + .5) * ux[1] + (r + .5) * nx[1]) * u], r:ang }, { arc:.7 }); }), { d:1.2, lag:.05 }); s.play(s.to(all, { fill:C.gold }), { d:.5 }); swapIn(2, 5, '25.0', C.gold);

    var side = s.line(O, [RX + 4 * u, RY], { stroke:C.yellow, sw:6 }), n5 = s.text('5', { p:[RX + 1.55 * u, RY - .95 * u], size:27, font:'code', weight:700, fill:C.yellow });
    s.beat('<code>Math.sqrt(25.0)</code> 換成 5.0：面積 25 的正方形，邊長是 5。最後才輪到 <code>=</code>，把 5.0 存進 <code>c</code>。');
    s.play(s.fadeOut([n3, n4]), { d:.3 }); s.play([s.create(side), s.grow(n5)], { d:.9 }); swapIn(1, 4, '5.0', C.yellow); s.play(s.indicate(L[1]), { d:.8, hold:.5 });
  });

  /* ================= W06 substring：索引是「切的位置」 ================= */
  add('substring', function(s, C){
    var W = '2026-12-23'.split(''), Z = 74, G = 12, X0 = 640 - 4.5 * (Z + G), Y = 260, c = s.cells(W, { x:X0, y:Y, size:Z, gap:G, font:36, color:C.dim }), cut = function(i){ return X0 + (i - .5) * (Z + G); };
    var t0 = s.code('String date = "2026-12-23";', { p:[640, 44], size:27, anchor:'middle' });
    s.beat('字串裡的每個字都有<b>索引</b>，從 0 開始。例如 <code>date.charAt(5)</code> 就是索引 5 的字：1。');
    s.play(s.write(t0), { d:.8 }); s.play([s.create(c.sq), s.write(c.val)], { d:.5, lag:.05 }); s.play(s.fadeIn(c.idx), { d:.4, lag:.04 }); s.play([s.indicate(c.val[5], { k:1.4 }), s.indicate(c.idx[5], { k:1.7 })], { d:.9, hold:.2 });

    var ticks = range(0, 11).map(function(i){ return s.line([cut(i), Y - 48], [cut(i), Y + 46], { stroke:C.dim, sw:2, dash:'3 6' }); }), ten = s.text('10', { p:[cut(10), Y + 64], size:20, font:'code', fill:C.grey });
    s.beat('用 <code>substring</code> 時，換個角度看：把索引想成<b>下刀的位置</b>。5 就是「索引 5 的字<b>前面</b>」那一刀。');
    s.play([c.idx.map(function(m, i){ return s.to(m, { p:[cut(i), Y + 64], s:1.33 }); }), s.fadeIn(ticks, { delay:.4 }), s.fadeIn(ten, { delay:.5 })], { d:1, hold:.2 });

    var k1 = s.line([cut(5), Y - 66], [cut(5), Y + 48], { stroke:C.red, sw:4 }), k2 = s.line([cut(7), Y - 66], [cut(7), Y + 48], { stroke:C.red, sw:4 }), q = s.code('date.substring(5, 7)', { p:[640, 100], size:30, anchor:'middle' });
    var pc = [5, 6].map(function(i){ return [s.clone(c.sq[i]), s.clone(c.val[i])]; }), r = s.text('→ "12"', { p:[840, 100], size:30, font:'code', anchor:'start', fill:C.yellow, weight:600 });
    s.beat('<code>substring(5, 7)</code>：在 <b>5</b> 切一刀，在 <b>7</b> 切一刀，把中間那段複製出來。');
    s.play(s.write(q), { d:.8 }); s.play([s.create(k1), s.to(c.idx[5], { fill:C.red })], { d:.5 }); s.play([s.create(k2), s.to(c.idx[7], { fill:C.red })], { d:.5 });
    s.play([s.by(pc, 0, 0), s.to([pc[0][0], pc[1][0]], { stroke:C.yellow }), pc.map(function(p){ return s.by(p, 0, -92); })], { d:.9 }); s.play(s.write(r), { d:.6, hold:.2 });

    var br = s.brace(cut(5), cut(7), Y + 84, { stroke:C.yellow }), bt = s.text('7 − 5 = 2 個字', { p:[(cut(5) + cut(7)) / 2, Y + 130], size:24, fill:C.yellow }), no = s.circle({ p:c.at(7), R:46, stroke:C.red, sw:3 });
    s.beat('所以索引 7 的字<u>不會被拿到</u>，而且長度剛好是 <b>結束 − 開始</b>，不用再加 1 或減 1。');
    s.play(s.create(no), { d:.8 }); s.play([s.create(br), s.write(bt)], { d:.9, hold:.2 });

    var q2 = s.code('date.substring(8)', { p:[640, 100], size:30, anchor:'middle' }), r2 = s.text('→ "23"', { p:[815, 100], size:30, font:'code', anchor:'start', fill:C.yellow, weight:600 }), k3 = s.line([cut(8), Y - 66], [cut(8), Y + 48], { stroke:C.red, sw:4 });
    s.beat('只給一個數字就<b>只切一刀</b>，後面全部拿走。拿到的都是<b>複製品</b>：原本的 <code>date</code> 從頭到尾沒有改變。');
    s.play([s.fadeOut([q, r, k1, k2, br, bt, no]), s.fadeOut(pc), s.to([c.idx[5], c.idx[7]], { fill:C.grey })], { d:.6 }); s.play([s.write(q2), s.create(k3), s.to(c.idx[8], { fill:C.red })], { d:.8 });
    var pd = [8, 9].map(function(i){ return [s.clone(c.sq[i]), s.clone(c.val[i])]; });
    s.play([s.to([pd[0][0], pd[1][0]], { stroke:C.yellow }), pd.map(function(p){ return s.by(p, 0, -92); })], { d:.9 }); s.play(s.write(r2), { d:.6 }); s.play(s.indicate(t0, { k:1.12 }), { d:.9, hold:.5 });
  });

  /* ================= W11 for：一個圓圈 ================= */
  add('forloop', function(s, C){
    var O = [860, 262], R = 150, P = { a:[590, 112], c:[860, 112], b:[O[0] + R * Math.cos(PI / 6), O[1] + R / 2], u:[O[0] - R * Math.cos(PI / 6), O[1] + R / 2] }, ARC = 2 * PI / 3;
    var T = s.row(['for (', ['int i = 1', C.gold], '; ', ['i <= 3', C.yellow], '; ', ['i++', C.teal], ') {'], { x:52, y:50, size:23, font:'code', anchor:'start' }), body = s.text('println(i);', { p:[106, 86], size:23, font:'code', anchor:'start', fill:C.blue }), end = s.text('}', { p:[52, 122], size:23, font:'code', anchor:'start' });
    var ring = s.circle({ p:O, R:R, stroke:C.dim, sw:3 }), tips = [-30, 90, 210].map(function(d){ var a = d * PI / 180; return s.path('M-9 -10L8 0L-9 10', { p:[O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)], r:d + 90, stroke:C.grey, sw:3 }); });
    var inA = s.arrow([665, 112], [782, 112], { stroke:C.dim }), outA = s.arrow([938, 112], [1086, 112], { stroke:C.dim }), out = s.text('離開迴圈', { p:[1150, 112], size:22, fill:C.grey });
    function box(p, w, col, lab, dy){ return { r:s.rect({ p:p, w:w, h:52, rx:9, stroke:col, fill:C.panel, sw:3 }), l:s.text(lab, { p:[p[0] + (p === P.b ? 38 : 0), p[1] + dy], size:18, fill:C.grey }) }; }
    var N = { a:box(P.a, 150, C.gold, '① 初始化', -46), c:box(P.c, 150, C.yellow, '② 檢查條件', -46), b:box(P.b, 170, C.blue, '執行本體', 46), u:box(P.u, 110, C.teal, '③ 更新', 46) };
    s.beat('<code>for</code> 把三件事擠在同一行。把它們拆開來排好，其實是一個<b>圓圈</b>。');
    s.play([s.write(T), s.write(body), s.write(end)], { d:.6, lag:.08 }); s.play([s.create(ring), s.create([N.a, N.c, N.b, N.u].map(function(n){ return n.r; }))], { d:1 });
    var cl = [[T[1], P.a], [T[3], P.c], [body, null], [T[5], P.u]].map(function(q){ var m; if (q[1]) { m = s.clone(q[0]); s.play(s.to(m, { p:q[1] }, { arc:.5 }), { d:.7 }); } else { m = s.text('println(i);', { p:P.b, size:23, font:'code', fill:C.blue }); s.play(s.fadeIn(m, { from:[106 + 76 - P.b[0], 86 - P.b[1]] }), { d:.8 }); } return m; });
    s.play([s.fadeIn([N.a.l, N.c.l, N.b.l, N.u.l]), s.fadeIn(tips), s.create([inA, outA]), s.fadeIn(out)], { d:.7, hold:.2 });

    var ib = s.rect({ p:[130, 268], w:130, h:92, rx:8, stroke:C.white, fill:C.panel }), il = s.text('i', { p:[130, 204], size:23, font:'code' }), iv = s.text('1', { p:[130, 268], size:46, font:'code', weight:700 });
    var ol = s.text('輸出', { p:[290, 204], size:19, fill:C.grey }), nc = s.number(0, function(n){ return '檢查條件 ' + Math.round(n) + ' 次'; }, { p:[66, 376], size:23, anchor:'start', fill:C.yellow }), nb = s.number(0, function(n){ return '執行本體 ' + Math.round(n) + ' 次'; }, { p:[66, 414], size:23, anchor:'start', fill:C.blue });
    var dot = s.dot({ p:P.a, R:13, fill:C.white, stroke:C.bg, sw:3, O:.95 }), tru = s.text('true', { p:[860, 164], size:21, font:'code', weight:700, fill:C.green }), lap = s.text('第 1 圈', { p:[860, 262], size:27, weight:600 }), t = 0;
    function near(p, dx, dy){ return [p[0] + dx, p[1] + dy]; }
    var Q = { a:near(P.a, 0, 26), c:near(P.c, 0, 26), b:near(P.b, 0, -26), u:near(P.u, 0, -26) };
    s.set(dot, { p:Q.a });
    s.beat('<b>① 初始化</b>只做一次，<code>i</code> 從 1 開始。它在圓圈<b>外面</b>，之後不會再回來。');
    s.play([s.create(ib), s.fadeIn([il, ol]), s.fadeIn([nc, nb])], { d:.6 }); s.play([s.grow(dot), s.indicate(N.a.r, { k:1.1 })], { d:.7 }); s.play(s.grow(iv), { d:.5, hold:.2 });

    function lapRun(i, k){
      s.play(s.to(dot, { p:Q.c }, i === 1 ? {} : { arc:ARC }), { d:.9 * k }); t++;
      s.play([s.indicate(N.c.r, { k:1.1 }), s.count(nc, t), s.fadeIn(tru)], { d:.6 * k }); if (i === 1) s.play(s.fadeIn(lap), { d:.3 }); else s.play(s.retext(lap, '第 ' + i + ' 圈'), { d:.4 * k });
      s.play([s.to(dot, { p:Q.b }, { arc:ARC }), s.fadeOut(tru)], { d:.9 * k });
      var o = s.text(String(i), { p:[290, 214 + i * 32], size:25, font:'code', weight:600, fill:C.blue }); s.play([s.indicate(N.b.r, { k:1.1 }), s.count(nb, i), s.fadeIn(o, { from:[P.b[0] - 290, P.b[1] - 214 - i * 32] })], { d:.9 * k });
      s.play(s.to(dot, { p:Q.u }, { arc:ARC }), { d:.9 * k }); s.play([s.indicate(N.u.r, { k:1.12 }), s.retext(iv, String(i + 1)), s.indicate(ib, { c:C.teal, k:1.08 })], { d:.8 * k, hold:.15 });
    }
    s.beat('第 1 圈：<b>② 檢查</b>成立 → <b>執行本體</b> → <b>③ 更新</b>。注意 <code>i++</code> 是本體<b>做完之後</b>才執行的。');
    lapRun(1, 1.15);
    s.beat('回到條件，再轉一圈，又一圈。每一圈的順序都一樣：<b>檢查、執行、更新</b>。');
    lapRun(2, .75); lapRun(3, .6);
    var fl = s.text('false', { p:[860, 164], size:21, font:'code', weight:700, fill:C.red });
    s.beat('現在 <code>i</code> 是 4，<code>4 &lt;= 3</code> 不成立，從圓圈<u>離開</u>。本體執行 3 次，條件卻檢查了 <b>4 次</b>。');
    s.play(s.to(dot, { p:Q.c }, { arc:ARC }), { d:.9 }); s.play([s.indicate(N.c.r, { c:C.red, k:1.1 }), s.fadeIn(fl), s.count(nc, 4)], { d:.7 });
    s.play([s.to(dot, { p:[1086, 138] }), s.to(outA, { stroke:C.white }), s.to(out, { fill:C.white })], { d:1 }); s.play([s.indicate(nc, { k:1.12 }), s.indicate(nb, { k:1.12 }), s.fadeOut(lap)], { d:.9, hold:.5 });
  });

  /* ================= W11 巢狀迴圈：時針與分針 ================= */
  add('nested', function(s, C){
    var rim = s.circle({ p:[0, 0], R:165, stroke:C.grey, sw:3 }), tk = range(0, 12).map(function(i){ var a = i * PI / 6; return s.line([148 * Math.sin(a), -148 * Math.cos(a)], [158 * Math.sin(a), -158 * Math.cos(a)], { stroke:C.dim, sw:3 }); });
    var hh = s.arrow([0, 0], [0, -88], { stroke:C.gold, sw:8, tip:24 }), mh = s.arrow([0, 0], [0, -138], { stroke:C.blue, sw:5, tip:20 }), hub = s.dot({ p:[0, 0], R:9 }), clk = s.group([rim, tk, hh, mh, hub], { p:[640, 230] });
    s.beat('看時鐘：<i>分針</i>要繞完<b>整整一圈</b>，時針才走一格。巢狀迴圈就是這樣的兩根針。');
    s.play([s.create(rim), s.fadeIn(tk), s.create([hh, mh]), s.grow(hub)], { d:.9 });
    [1, 2].forEach(function(k){ s.play(s.to(mh, { r:360 * k }, { e:'linear' }), { d:1.5 }); s.play(s.to(hh, { r:30 * k }, { e:'over' }), { d:.45, hold:.15 }); });

    var X = function(j){ return 660 + (j - 1) * 90; }, Y = function(i){ return 92 + (i - 1) * 84; }, k1 = s.code('for (int i = 1; i <= 4; i++)', { p:[52, 40], size:21 }), k2 = s.code('for (int j = 1; j <= 5; j++)', { p:[80, 76], size:21 }), k3 = s.code('System.out.print("★");', { p:[108, 112], size:21 }), k5 = s.code('System.out.println();', { p:[80, 148], size:21 });
    var li = s.text('i：外層', { p:[312, 296], size:23, anchor:'start', fill:C.gold, weight:600 }), lj = s.text('j：內層', { p:[312, 340], size:23, anchor:'start', fill:C.blue, weight:600 });
    var row = range(1, 5).map(function(i){ return s.text('i = ' + i, { p:[565, Y(i)], size:22, font:'code', fill:C.gold }); }), col = range(1, 6).map(function(j){ return s.text('j = ' + j, { p:[X(j), 34], size:18, font:'code', fill:C.blue }); });
    var pit = [], star = {}; range(1, 5).forEach(function(i){ range(1, 6).forEach(function(j){ pit.push(s.dot({ p:[X(j), Y(i)], R:4, fill:C.dim })); star[i + ',' + j] = s.text('★', { p:[X(j), Y(i)], size:44, fill:C.yellow }); }); });
    var cnt = s.number(0, function(n){ return '本體執行 ' + Math.round(n) + ' 次'; }, { p:[1236, 440], size:23, anchor:'end' }), n = 0, mr = 720;
    function inner(i, d){ s.play(s.fadeIn(row[i - 1]), { d:.3 }); range(1, 6).forEach(function(j){ n++; mr += 72; s.play([s.to(mh, { r:mr }), s.grow(star[i + ',' + j]), s.count(cnt, n), s.indicate(col[j - 1], { k:1.25, c:C.white })], { d:d }); }); s.play(s.to(hh, { r:90 * i }, { e:'over' }), { d:.45 }); }
    s.beat('外層的 <code>i</code> 停在 1 不動，內層的 <code>j</code> 從 1 走到 5，印出<b>一整列</b>。');
    s.play([s.to(clk, { p:[172, 322], s:.72 }), s.to(hh, { r:0 })], { d:1 }); s.play([s.write([k1, k2, k3, k5]), s.fadeIn([li, lj])], { d:.7, lag:.1 }); s.play([s.fadeIn(pit), s.fadeIn(col), s.fadeIn(cnt)], { d:.5 }); inner(1, .6);
    s.beat('內層繞完一圈，外層才走一格：<code>i</code> 變成 2，而 <code>j</code> <b>重新從 1 開始</b>。');
    s.play(s.indicate(k1, { k:1.04 }), { d:.6 }); inner(2, .5);

    var b1 = s.brace(X(1) - 32, X(5) + 32, 384, { stroke:C.blue }), b1t = s.text('每列 5 個', { p:[X(3), 428], size:22, fill:C.blue }), b2 = s.brace(0, Y(4) - Y(1) + 60, 0, { p:[X(5) + 48, Y(4) + 30], r:-90, stroke:C.gold }), b2t = s.text('4 列', { p:[X(5) + 108, (Y(1) + Y(4)) / 2], size:22, fill:C.gold }), eq = s.text('4 × 5 = 20', { p:[1236, 404], size:25, anchor:'end', font:'code', weight:600, fill:C.yellow });
    s.beat('外層走 4 圈，每一圈內層都跑 5 次，所以本體總共執行 <b>4 × 5 = 20</b> 次。');
    inner(3, .2); inner(4, .16); s.play([s.create([b1, b2]), s.fadeIn([b1t, b2t])], { d:.8 }); s.play(s.write(eq), { d:.7, hold:.2 });

    var k4 = s.code('for (int j = 1; j <= i; j++)', { p:[80, 76], size:21 }), gone = [], e2 = s.text('1 + 2 + 3 + 4 = 10', { p:[1236, 404], size:25, anchor:'end', font:'code', weight:600, fill:C.yellow });
    range(1, 5).forEach(function(i){ range(i + 1, 6).forEach(function(j){ gone.push(star[i + ',' + j]); }); });
    s.beat('把內層條件改成 <code>j &lt;= i</code>：第 <code>i</code> 列只印 <code>i</code> 個。每圈次數不同，形狀就變成<b>三角形</b>。');
    s.play([s.fadeOut([b1, b2, b1t, b2t, eq]), s.fadeOut(k2, { d:.4 }), s.fadeIn(k4, { from:[0, 18], delay:.3 })], { d:.7 }); s.play(s.to(gone, { fill:C.red }), { d:.5 });
    s.play([gone.map(function(m){ return [s.by(m, 0, 60, { e:'in_' }), s.to(m, { o:0 }, { e:'in_' })]; }), s.count(cnt, 10)], { d:.9 }); s.play(s.write(e2), { d:.8, hold:.5 });
  });

  /* ================= W12 陣列：索引是距離 ================= */
  add('array', function(s, C){
    var D = [90, 75, 60, 82, 48], Z = 96, G = 8, X0 = 640 - 2 * (Z + G), Y = 215, cx = function(i){ return X0 + i * (Z + G); };
    var P0 = [[250, 130], [520, 330], [700, 110], [900, 320], [1080, 150]], c = s.cells(D, { x:X0, y:Y, size:Z, gap:G, font:36 }), nm = D.map(function(d, i){ return s.text('s' + (i + 1), { p:[P0[i][0], P0[i][1] - 66], size:23, font:'code', fill:C.blue }); });
    c.sq.forEach(function(m, i){ s.set([m, c.val[i]], { p:P0[i] }); });
    s.beat('五個分數、五個變數：得想五個名字，而且 <code>s1</code>、<code>s2</code> 這種名字，<u>迴圈沒辦法替你換</u>。');
    s.play(c.sq.map(function(m, i){ return [s.create(m, { delay:i * .12 }), s.write(c.val[i], { delay:i * .12 + .2 }), s.write(nm[i], { delay:i * .12 + .2 })]; }), { d:.7, hold:.2 });

    var name = s.text('scores', { p:[190, Y], size:30, font:'code', weight:600, fill:C.blue }), ar = s.arrow([256, Y], [cx(0) - 62, Y], { stroke:C.blue });
    s.beat('<b>陣列</b>把它們排成連續的一排，共用一個名字 <code>scores</code>，再用<b>索引</b>區分每一格。');
    s.play([s.fadeOut(nm, { d:.4 }), c.sq.map(function(m, i){ return s.to([m, c.val[i]], { p:[cx(i), Y] }, { arc:.35 }); })], { d:1.2 }); s.play([s.write(name), s.create(ar)], { d:.7 }); s.play(s.fadeIn(c.idx, { from:[0, 14] }), { d:.4, lag:.08, hold:.2 });

    var q = s.code('scores[3]', { p:[640, 44], size:34, anchor:'middle' }), hop = range(0, 3).map(function(i){ return s.arrow([cx(i) + 8, Y - 54], [cx(i + 1) - 8, Y - 54], { stroke:C.yellow, bend:36, sw:3 }); }), hn = range(0, 3).map(function(i){ return s.text('+' + (i + 1), { p:[(cx(i) + cx(i + 1)) / 2, Y - 90], size:18, font:'code', fill:C.yellow }); }), r3 = s.text('→ 82', { p:[752, 44], size:34, font:'code', anchor:'start', weight:700, fill:C.yellow });
    s.beat('為什麼從 0 開始？因為索引是「<b>離開頭幾格</b>」。<code>scores[3]</code> 就是從開頭往後跳 3 格。');
    s.play(s.write(q), { d:.7 }); s.play(s.indicate(c.sq[0]), { d:.6 }); range(0, 3).forEach(function(i){ s.play([s.create(hop[i]), s.fadeIn(hn[i])], { d:.5 }); }); s.play([s.indicate(c.sq[3]), s.indicate(c.val[3]), s.write(r3)], { d:.9, hold:.3 });

    var f = s.code('for (int i = 0; i < scores.length; i++)', { p:[640, 44], size:27, anchor:'middle' }), ptr = s.path('M0 0L-13 22H13Z', { p:[cx(0), Y + 88], stroke:null, fill:C.gold }), pi = s.number(0, function(n){ return 'i = ' + Math.round(n); }, { p:[cx(0), Y + 130], size:25, font:'code', weight:600, fill:C.gold });
    var br = s.brace(cx(0) - 48, cx(4) + 48, Y + 156, { stroke:C.teal }), bt = s.text('length = 5', { p:[640, Y + 200], size:23, font:'code', fill:C.teal });
    s.beat('有了索引，迴圈就能從 0 走到 4：<b>同一行程式</b>處理每一格。5 格的陣列，最後一個索引是 4。');
    s.play([s.fadeOut([q, r3]), s.fadeOut(hop), s.fadeOut(hn)], { d:.4 }); s.play(s.write(f), { d:.9 }); s.play([s.create(br), s.fadeIn(bt), s.grow(ptr), s.fadeIn(pi)], { d:.6 });
    range(0, 5).forEach(function(i){ if (i) s.play([s.to(ptr, { p:[cx(i), Y + 88] }), s.to(pi, { p:[cx(i), Y + 130], num:i })], { d:.5 }); s.play([s.indicate(c.sq[i], { k:1.08 }), s.indicate(c.val[i], { k:1.2 })], { d:.45 }); }); s.wait(.2);

    var f2 = s.code('for (int i = 0; i <= scores.length; i++)', { p:[640, 44], size:27, anchor:'middle' }), gh = s.rect({ p:[cx(5), Y], w:Z, h:Z, rx:5, stroke:C.red, sw:3, dash:'8 8' }), gq = s.text('?', { p:[cx(5), Y], size:44, weight:700, fill:C.red }), ex = [s.text('ArrayIndexOutOfBoundsException', { p:[640, 98], size:23, font:'code', weight:600, fill:C.red }), s.text('Index 5 out of bounds for length 5', { p:[640, 130], size:20, font:'code', fill:C.red })];
    s.beat('如果條件寫成 <code>&lt;=</code>，<code>i</code> 會多走一步到 5。那裡<u>沒有格子</u>，程式當場中斷。');
    s.play([s.fadeOut(f, { d:.4 }), s.fadeIn(f2, { from:[0, 18], delay:.3 })], { d:.6 }); s.play([s.to(ptr, { p:[cx(5), Y + 88], fill:C.red }), s.to(pi, { p:[cx(5), Y + 130], num:5, fill:C.red })], { d:.9 }); s.play([s.fadeIn(gh), s.grow(gq)], { d:.5 }); s.play(s.write(ex), { d:.8, lag:.3, hold:.5 });
  });

  /* ================= W12 累加、平均、最小值 ================= */
  add('accum', function(s, C){
    var D = [90, 75, 60, 82, 48], K = 2.3, B = 286, bx = function(i){ return 150 + i * 104; }, HUE = [C.blue, C.teal, C.green, C.gold, C.purple], SX = 118, SK = 2.55, SY = 392, sum = 0;
    var bar = D.map(function(v, i){ return s.rect({ p:[bx(i), B - v * K / 2], w:68, h:v * K, rx:5, fill:HUE[i], stroke:null }); }), num = D.map(function(v, i){ return s.number(v, null, { p:[bx(i), B - 24], size:22, font:'code', weight:700, fill:C.bg }); }), base = s.line([96, B + 2], [620, B + 2], { stroke:C.dim, sw:2 }), ix = D.map(function(v, i){ return s.text('[' + i + ']', { p:[bx(i), B + 24], size:16, font:'code', fill:C.grey }); });
    var code = s.code('sum += scores[i];', { p:[790, 60], size:27 }), sl = s.text('sum', { p:[790, 160], size:27, font:'code', anchor:'start', fill:C.yellow }), sv = s.number(0, null, { p:[884, 158], size:62, font:'code', anchor:'start', weight:700, fill:C.yellow }), slot = s.rect({ p:[SX + 355 * SK / 2, SY], w:355 * SK + 8, h:54, rx:6, stroke:C.dim, sw:2, dash:'5 7' });
    s.beat('要算五個分數的總和，先準備 <code>sum = 0</code>：一條<b>還是空的</b>長條。');
    s.play([s.create(base), s.grow(bar), s.fadeIn(num), s.fadeIn(ix)], { d:.6, lag:.03 }); s.play([s.write(sl), s.fadeIn(sv), s.create(slot)], { d:.8, hold:.2 });
    var seg = [];
    s.beat('迴圈每走一格，就把那個分數<b>接上去</b>。舊的總和不會消失，只會變長。');
    s.play(s.write(code), { d:.7 });
    D.forEach(function(v, i){ var g = s.clone(bar[i]), x = SX + (sum + v / 2) * SK, t = s.text(String(v), { p:[x, SY], size:21, font:'code', weight:700, fill:C.bg }); sum += v; s.play([s.to(g, { p:[x, SY], w:v * SK - 2, h:46 }), s.count(sv, sum), s.indicate(num[i], { k:1.4, c:C.white })], { d:i < 2 ? 1 : .7 }); s.play(s.fadeIn(t), { d:.2 }); seg.push(g, t); });
    s.wait(.2);

    var cuts = range(1, 5).map(function(i){ return s.line([SX + 71 * i * SK, SY - 40], [SX + 71 * i * SK, SY + 40], { stroke:C.white, sw:3 }); }), s71 = range(0, 5).map(function(i){ return s.text('71', { p:[SX + 71 * (i + .5) * SK, SY + 50], size:19, font:'code' }); }), av = s.line([96, B - 71 * K], [620, B - 71 * K], { stroke:C.white, sw:3, dash:'9 8' }), avt = s.text('平均 71', { p:[636, B - 71 * K], size:23, anchor:'start', weight:600 }), code2 = s.code('(double) sum / scores.length', { p:[790, 60], size:24 });
    s.beat('平均就是把這條<b>平分成 5 段</b>。也等於把高的削下來，補給矮的，直到<b>一樣高</b>：355 ÷ 5 = 71。');
    s.play([s.fadeOut(code, { d:.4 }), s.fadeIn(code2, { delay:.3 })], { d:.6 }); s.play([s.create(cuts), s.fadeIn(s71)], { d:.7, lag:.05 }); s.play([s.create(av), s.fadeIn(avt)], { d:.6 });
    s.play([bar.map(function(m){ return s.to(m, { p:[m.v.p[0], B - 71 * K / 2], h:71 * K }); }), num.map(function(m){ return s.count(m, 71); })], { d:1.6, hold:.4 });

    var ln = s.line([96, 0], [620, 0], { p:[0, B - 90 * K], stroke:C.red, sw:3 }), ml = s.text('min', { p:[790, 160], size:27, font:'code', anchor:'start', fill:C.red }), mv = s.number(90, null, { p:[884, 158], size:62, font:'code', anchor:'start', weight:700, fill:C.red }), code3 = s.code('int min = scores[0];', { p:[790, 60], size:27 }), ptr = s.path('M0 0L-12 20H12Z', { p:[bx(0), B + 44], stroke:null, fill:C.white });
    s.beat('換個問題：最小值是多少？先假設<b>第一個就是最小</b>，把線畫在 90 的高度。');
    s.play([s.fadeOut(seg), s.fadeOut([slot, av, avt, code2, sl, sv]), s.fadeOut(cuts), s.fadeOut(s71)], { d:.6 }); s.play([bar.map(function(m, i){ return s.to(m, { p:[bx(i), B - D[i] * K / 2], h:D[i] * K, fill:C.dim }); }), num.map(function(m, i){ return s.to(m, { fill:C.white, num:D[i] }); })], { d:.9 });
    s.play([s.write(code3), s.create(ln), s.write(ml), s.fadeIn(mv), s.grow(ptr), s.to(bar[0], { fill:C.red })], { d:.9, hold:.2 });

    var m = 90, mi = 0, code4 = s.code('if (scores[i] < min)  min = scores[i];', { p:[790, 60], size:20 }), say = s.text('', { p:[790, 236], size:25, font:'code', anchor:'start' });
    s.beat('往右走：遇到<b>更矮的</b>，線就降下來；沒有更矮就跳過。走完一遍，線停在 48。找最大值只要把 <code>&lt;</code> 改成 <code>&gt;</code>。');
    s.play([s.fadeOut(code3, { d:.4 }), s.fadeIn(code4, { delay:.3 })], { d:.7 });
    range(1, 5).forEach(function(i){
      var ok = D[i] < m; s.play(s.to(ptr, { p:[bx(i), B + 44] }), { d:.5 }); s.set(say, { str:D[i] + ' < ' + m + (ok ? '  → true' : '  → false'), fill:ok ? C.green : C.grey }); s.play([s.fadeIn(say), s.indicate(num[i], { k:1.4, c:C.white })], { d:.6 });
      if (ok) { s.play([s.to(ln, { p:[0, B - D[i] * K] }), s.count(mv, D[i]), s.to(bar[mi], { fill:C.dim }), s.to(bar[i], { fill:C.red })], { d:.9 }); m = D[i]; mi = i; } else s.wait(.4);
      s.play(s.fadeOut(say), { d:.25 });
    }); s.play(s.indicate(mv), { d:.8, hold:.4 });
  });

  /* ================= W14 b = a 只複製箭頭 ================= */
  add('refcopy', function(s, C){
    var Z = 78, cx = function(i){ return 500 + i * (Z + 6); };
    function name(t, y, col){ return [s.rect({ p:[150, y], w:110, h:60, rx:8, stroke:col, fill:C.panel }), s.text(t, { p:[150, y], size:30, font:'code', weight:600, fill:col })]; }
    var a = name('a', 80, C.blue), b = name('b', 220, C.gold), c = name('c', 384, C.teal), m = s.cells([10, 20, 30], { x:500, y:150, size:Z, font:32 });
    var ra = s.arrow([210, 84], [448, 138], { stroke:C.blue, sw:3 }), rb = s.arrow([210, 216], [448, 162], { stroke:C.gold, sw:3 }), rc = s.arrow([210, 384], [448, 384], { stroke:C.teal, sw:3 });
    var K = ['int[] a = {10, 20, 30};', 'int[] b = a;', 'b[0] = 99;', 'int[] c = a.clone();', 'c[1] = 55;'].map(function(t, i){ return s.code(t, { p:[850, 74 + i * 62], size:25 }); }), hb = s.rect({ p:[1010, 74], w:360, h:46, rx:6, stroke:C.yellow, sw:2 });
    function line(i){ var x = [s.write(K[i])]; if (i) x.push(s.to(hb, { p:[1010, 74 + i * 62] })); else x.push(s.create(hb)); s.play(x, { d:.8 }); }
    s.beat('陣列變數 <code>a</code> 裡面放的不是那些數字，而是一支指向它們的<b>箭頭</b>，也就是位址。');
    line(0); s.play([s.create(m.sq), s.write(m.val), s.fadeIn(m.idx)], { d:.6, lag:.05 }); s.play(s.create(a), { d:.6 }); s.play(s.create(ra), { d:.7, hold:.2 });

    s.beat('<code>b = a</code> 複製的是<b>箭頭</b>，不是陣列。現在兩個名字<u>指向同一個陣列</u>。');
    line(1); s.play(s.create(b), { d:.6 }); var fly = s.clone(ra); s.play([s.to(fly, { a:[210, 216], b:[448, 162], stroke:C.gold })], { d:1.1 }); s.play(s.indicate(m.sq, { k:1.05 }), { d:.8, hold:.2 });

    var d1 = s.dot({ p:[150, 220], R:11, fill:C.gold }), d2 = s.dot({ p:[150, 80], R:11, fill:C.blue }), n99 = s.text('99', { p:cxy(0, 150), size:32, font:'code', weight:700, fill:C.red }), q = s.text('a[0] 也是 99', { p:[330, 292], size:25, fill:C.red, weight:600 });
    function cxy(i, y){ return [cx(i), y]; }
    s.beat('透過 <code>b</code> 把第 0 格改成 99。從 <code>a</code> 走過去看，也是 <u>99</u>：因為根本只有一個陣列。');
    line(2); s.play(s.grow(d1), { d:.3 }); s.play(s.to(d1, { p:[452, 162] }), { d:.8 }); s.play([s.fadeOut(m.val[0], { to:[0, 40] }), s.grow(n99), s.fadeOut(d1), s.indicate(m.sq[0], { c:C.red })], { d:.8 });
    s.play(s.grow(d2), { d:.3 }); s.play(s.to(d2, { p:[452, 138] }), { d:.8 }); s.play([s.fadeOut(d2), s.indicate(n99, { k:1.4 }), s.write(q)], { d:.8, hold:.3 });

    s.beat('想要真的多一份，用 <code>a.clone()</code>：把<b>整排格子</b>都複製出來，<code>c</code> 指向新的那排。');
    line(3); s.play(s.fadeOut(q), { d:.3 }); var c2 = [0, 1, 2].map(function(i){ return [s.clone(m.sq[i]), i ? s.clone(m.val[i]) : s.clone(n99), s.clone(m.idx[i])]; });
    s.play(c2.map(function(g){ return s.by(g, 0, 234); }), { d:1.2 }); s.play([s.to(c2.map(function(g){ return g[0]; }), { stroke:C.teal }), s.to(c2[0][1], { fill:C.white }), s.to(n99, { fill:C.white })], { d:.5 }); s.play([s.create(c), s.create(rc)], { d:.8, hold:.2 });

    var n55 = s.text('55', { p:cxy(1, 384), size:32, font:'code', weight:700, fill:C.teal });
    s.beat('現在改 <code>c</code>，只有 <code>c</code> 自己的格子會變，<code>a</code> 和 <code>b</code> <b>完全不受影響</b>。');
    line(4); s.play([s.fadeOut(c2[1][1], { to:[0, 36] }), s.grow(n55), s.indicate(c2[1][0], { c:C.white })], { d:.9 }); s.play(s.indicate(m.val.slice(1).concat(n99), { k:1.25 }), { d:.9, hold:.5 });
  });

  /* 排序共用：長條、右邊的比較紀錄 */
  var SD = [5, 2, 8, 1, 6];
  function sortStage(s, C){
    var X = function(i){ return 130 + i * 104; }, B = 322, b = bars(s, C, SD, { x:130, y:B, gap:104, w:72, k:27 }), base = s.line([80, B + 2], [596, B + 2], { stroke:C.dim, sw:2 });
    var ix = SD.map(function(v, i){ return s.text('[' + i + ']', { p:[X(i), B + 24], size:16, font:'code', fill:C.grey }); }), D = function(r, c){ return [840 + c * 62, 96 + r * 62]; };
    var rows = range(0, 4).map(function(r){ return s.text('第 ' + (r + 1) + ' 趟', { p:[748, D(r, 0)[1]], size:20, fill:C.grey }); });
    return { X:X, B:B, b:b, base:base, ix:ix, D:D, rows:rows, dots:[], ord:range(0, 5) };
  }

  /* ================= W14 Bubble Sort ================= */
  add('bubble', function(s, C){
    var g = sortStage(s, C), o = g.ord, sw = 0;
    var code = s.code('if (a[j] > a[j + 1]) 交換', { p:[338, 40], size:25, anchor:'middle' }), br = s.brace(0, 176, 0, { p:[g.X(0) - 36, g.B + 44], stroke:C.yellow }), say = s.text('', { p:[0, g.B + 98], size:25, font:'code', weight:600 });
    s.beat('<b>Bubble Sort</b> 只做一個動作：比較<b>相鄰</b>的兩個，左邊比較大就交換。');
    s.play([s.create(g.base), s.fadeIn(g.b, { from:[0, 30] }), s.fadeIn(g.ix)], { d:.6, lag:.05 }); s.play(s.write(code), { d:1, hold:.2 });
    function pass(r, k){
      s.play(s.fadeIn(g.rows[r]), { d:.3 });
      range(0, 4 - r).forEach(function(j){
        var A = g.b[o[j]], Z = g.b[o[j + 1]], ok = A.val > Z.val, mid = (g.X(j) + g.X(j + 1)) / 2, d = s.dot({ p:g.D(r, j), R:16, fill:ok ? C.gold : C.blue }); d.rc = [r, j]; g.dots.push(d);
        if (r === 0 && j === 0) s.play(s.create(br), { d:.4 }); else s.play(s.to(br, { p:[g.X(j) - 36, g.B + 44] }), { d:.4 * k });
        s.set(say, { str:A.val + ' > ' + Z.val + (ok ? ' → 交換' : ' → 不動'), fill:ok ? C.gold : C.grey, p:[mid, g.B + 98] });
        s.play([s.fadeIn(say), s.to([A.r, Z.r], { fill:C.yellow }), s.grow(d)], { d:.5 * k, hold:.25 * k });
        if (ok) { sw++; s.play([s.to(A, { p:Z.v.p }), s.to(Z, { p:A.v.p })], { d:.7 * k }); var t = o[j]; o[j] = o[j + 1]; o[j + 1] = t; }
        s.play([s.to([A.r, Z.r], { fill:C.blue }), s.fadeOut(say)], { d:.3 * k });
      });
      s.play(s.to(g.b[o[4 - r]].r, { fill:C.green }), { d:.5, hold:.15 });
    }
    s.beat('從左到右走一趟，較大的數會一直被<b>往右推</b>。走完時，<b>最大的 8 一定到底</b>，位置就確定了。');
    pass(0, 1.1);
    s.beat('第 2 趟不用再碰最後一格，所以<b>少比一次</b>。次大的 6 也就定位。');
    pass(1, .85);
    s.beat('每一趟確定一個。做完 4 趟，剩下的那一個自然也在正確的位置。');
    pass(2, .7); pass(3, .7); s.play([s.to(g.b[o[0]].r, { fill:C.green }), s.fadeOut(br)], { d:.5, hold:.2 });

    var cp = g.dots.map(function(d){ var c = s.clone(d); c.rc = d.rc; return c; }), w = s.brace(g.D(0, 0)[0] - 22, g.D(0, 4)[0] + 22, g.D(3, 0)[1] + 34, { stroke:C.grey }), wt = s.text('5', { p:[g.D(0, 2)[0], g.D(3, 0)[1] + 78], size:24, font:'code' }), hh = s.brace(0, 3 * 62 + 44, 0, { p:[g.D(0, 4)[0] + 36, g.D(3, 0)[1] + 22], r:-90, stroke:C.grey }), ht = s.text('4', { p:[g.D(0, 4)[0] + 82, (g.D(0, 0)[1] + g.D(3, 0)[1]) / 2], size:24, font:'code' });
    var eq = s.text('5 × 4 ÷ 2 = 10 次', { p:[964, 424], size:30, font:'code', weight:600, fill:C.yellow }), leg = s.text('● 有交換　', { p:[790, 40], size:18, fill:C.gold, anchor:'start' }), leg2 = s.text('● 只比較', { p:[900, 40], size:18, fill:C.blue, anchor:'start' });
    s.beat('右邊每一點是一次比較。拿<b>同樣一份倒過來</b>，剛好拼成 5 × 4 的長方形，所以總共比較 20 ÷ 2 = <b>10 次</b>。');
    s.play(s.fadeIn([leg, leg2]), { d:.5 }); s.play(s.fadeOut(g.rows), { d:.3 }); s.play([s.by(cp, 0, 0), s.to(cp, { fill:C.dim }, { d:.4 }), cp.map(function(c){ return s.to(c, { p:g.D(3 - c.rc[0], 4 - c.rc[1]) }, { arc:PI * .9 }); })], { d:1.8 }); s.play([s.create([w, hh]), s.fadeIn([wt, ht])], { d:.7 }); s.play(s.write(eq), { d:.8, hold:.5 });
  });

  /* ================= W14 Selection Sort ================= */
  add('selection', function(s, C){
    var g = sortStage(s, C), o = g.ord, sw = 0, swaps = [];
    var flag = s.group([s.path('M0 0L-12 20H12Z', { stroke:null, fill:C.red }), s.text('minIdx', { p:[0, 38], size:20, font:'code', weight:600, fill:C.red })], { p:[g.X(0), g.B + 44] }), jp = s.group([s.path('M0 0L-10 -17H10Z', { stroke:null, fill:C.yellow }), s.text('j', { p:[0, -32], size:20, font:'code', weight:600, fill:C.yellow })], { p:[g.X(1), 0] });
    var code = s.code('if (a[j] < a[minIdx]) minIdx = j;', { p:[338, 440], size:23, anchor:'middle' });
    function top(k){ return g.B - g.b[k].val * 27 - 38; }
    s.beat('<b>Selection Sort</b> 換一個想法：先<b>找出最小的</b>，再把它一次放到定位。');
    s.play([s.create(g.base), s.fadeIn(g.b, { from:[0, 30] }), s.fadeIn(g.ix)], { d:.6, lag:.05 }); s.play(s.write(code), { d:1, hold:.2 });
    function pass(r, k){
      var mi = r; s.play([s.fadeIn(g.rows[r]), r ? s.to(flag, { p:[g.X(r), g.B + 44] }) : s.fadeIn(flag), s.to(g.b[o[r]].r, { fill:C.red })], { d:.5 });
      range(r + 1, 5).forEach(function(j){
        var b = g.b[o[j]], ok = b.val < g.b[o[mi]].val, d = s.dot({ p:g.D(r, j - r - 1), R:16, fill:C.blue }); g.dots.push(d);
        if (j === r + 1) { s.set(jp, { p:[g.X(j), top(o[j])] }); s.play(s.fadeIn(jp), { d:.25 }); } else s.play(s.to(jp, { p:[g.X(j), top(o[j])] }), { d:.45 * k });
        s.play([s.indicate(b.n, { k:1.35 }), s.grow(d)], { d:.5 * k });
        if (ok) { s.play([s.to(g.b[o[mi]].r, { fill:C.blue }), s.to(b.r, { fill:C.red }), s.to(flag, { p:[g.X(j), g.B + 44] })], { d:.6 * k, hold:.15 }); mi = j; }
      });
      s.play(s.fadeOut(jp), { d:.25 }); var y = g.D(r, 0)[1], t;
      if (mi !== r) { sw++; t = s.text('交換', { p:[1160, y], size:21, fill:C.gold, weight:600 }); var A = g.b[o[r]], Z = g.b[o[mi]]; s.play([s.to(A, { p:Z.v.p }), s.to(Z, { p:A.v.p }), s.fadeIn(t)], { d:1 * k }); var q = o[r]; o[r] = o[mi]; o[mi] = q; }
      else { t = s.text('不用換', { p:[1160, y], size:21, fill:C.grey }); s.play([s.fadeIn(t), s.indicate(g.b[o[r]].n)], { d:.7 }); }
      swaps.push(t); s.play(s.to(g.b[o[r]].r, { fill:C.green }), { d:.45, hold:.15 });
    }
    s.beat('<code>j</code> 往右掃，看到更小的，就把 <b>minIdx</b> 移過去。掃到底才交換<b>一次</b>：1 到了最前面。');
    pass(0, 1.15);
    s.beat('第 2 趟從剩下的開始找。最小的 2 本來就在最前面，所以<b>不用交換</b>。');
    pass(1, .85);
    s.beat('重複下去，左邊綠色的部分<b>一格一格變長</b>，直到全部排好。');
    pass(2, .8); pass(3, .8); s.play([s.to(g.b[o[4]].r, { fill:C.green }), s.fadeOut(flag)], { d:.5, hold:.2 });

    var a = SD.slice(), bs = 0, i, j, t; for (i = 0; i < 4; i++) for (j = 0; j < 4 - i; j++) if (a[j] > a[j + 1]) { t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; bs++; }   /* 同一組資料用 Bubble 要交換幾次 */
    var hd = s.row([['比較次數', C.blue], ['交換次數', C.gold]], { x:1010, y:362, size:21, gap:36, weight:600 }), r1 = s.row([['Bubble', C.white]], { x:800, y:402, size:22, font:'code' }), r2 = s.row([['Selection', C.white]], { x:800, y:442, size:22, font:'code' }), xs = hd.map(function(m){ return m.v.p[0]; });
    var v = [s.text('10', { p:[xs[0], 402], size:26, font:'code', weight:700 }), s.text(String(bs), { p:[xs[1], 402], size:26, font:'code', weight:700, fill:C.gold }), s.text(String(g.dots.length), { p:[xs[0], 442], size:26, font:'code', weight:700 }), s.text(String(sw), { p:[xs[1], 442], size:26, font:'code', weight:700, fill:C.gold })];
    s.beat('同一組資料，兩種排序都比較 10 次；但 Bubble 交換了 ' + bs + ' 次，Selection 每趟<b>最多交換一次</b>，只要 ' + sw + ' 次。');
    s.play(s.indicate(g.dots, { k:1.2 }), { d:.6 }); s.play([s.write(hd), s.write(r1), s.write(r2)], { d:.7 }); s.play(s.grow(v), { d:.5, lag:.25 }); s.play(s.indicate([v[1], v[3]], { k:1.4 }), { d:.9, hold:.5 });
  });

  /* ================= W15 二維陣列 ================= */
  add('grid', function(s, C){
    var V = [[90, 75, 60, 82], [48, 88, 71, 95], [66, 59, 80, 77]], P = 86, X = function(c){ return 190 + c * P; }, Y = function(r){ return 130 + r * P; }, sq = [], tx = [];
    V.forEach(function(row, r){ sq.push([]); tx.push([]); row.forEach(function(v, c){ sq[r].push(s.rect({ p:[X(c), Y(r)], w:78, h:78, rx:6, stroke:C.blue, fill:C.panel })); tx[r].push(s.text(String(v), { p:[X(c), Y(r)], size:29, font:'code', weight:600 })); }); });
    var ci = range(0, 4).map(function(c){ return s.text(String(c), { p:[X(c), 68], size:21, font:'code', fill:C.gold }); }), ri = range(0, 3).map(function(r){ return s.text(String(r), { p:[122, Y(r)], size:21, font:'code', fill:C.teal }); });
    var t1 = s.code('int[] a = {90, 75, 60, 82};', { p:[640, 130], size:26 }), t2 = s.code('int[][] a = new int[3][4];', { p:[640, 130], size:26 }), t2b = [s.text('3 列', { p:[640, 190], size:24, anchor:'start', fill:C.teal, weight:600 }), s.text('4 行', { p:[730, 190], size:24, anchor:'start', fill:C.gold, weight:600 })];
    s.beat('一位學生的四次小考，用一排就夠。三位學生呢？把三排<b>疊起來</b>，就是二維陣列。');
    s.play([s.create(sq[0]), s.write(tx[0])], { d:.5, lag:.06 }); s.play(s.write(t1), { d:.8, hold:.3 });
    [1, 2].forEach(function(r){ s.play([s.fadeIn(sq[r].concat(tx[r]), { from:[0, -P] })], { d:.7 }); }); s.play([s.fadeOut(t1, { d:.4 }), s.write(t2, { delay:.3 })], { d:.8 }); s.play([s.fadeIn(ri), s.fadeIn(ci), s.fadeIn(t2b)], { d:.6, hold:.2 });

    var bandR = s.rect({ p:[X(1.5), Y(1)], w:4 * P + 8, h:P + 4, rx:9, stroke:C.teal, fill:C.teal, fo:.16, sw:3 }), bandC = s.rect({ p:[X(2), Y(1)], w:P + 4, h:3 * P + 8, rx:9, stroke:C.gold, fill:C.gold, fo:.16, sw:3 }), q = s.row([['a', C.blue], '[', ['1', C.teal], ']', '[', ['2', C.gold], ']'], { x:640, y:290, size:42, font:'code', anchor:'start' }), qa = s.text('→ 71', { p:[850, 290], size:42, font:'code', anchor:'start', weight:700, fill:C.yellow });
    s.beat('<code>a[1][2]</code> 要讀兩次：第一個索引選<b>列</b>，第二個索引選<b>行</b>，兩條帶子交會的那格就是答案。');
    s.play(s.write(q), { d:.6, lag:.06 }); s.play([s.create(bandR), s.indicate(q[2], { k:1.4 }), s.indicate(ri[1], { k:1.5 })], { d:1 }); s.play([s.create(bandC), s.indicate(q[5], { k:1.4 }), s.indicate(ci[2], { k:1.5 })], { d:1 }); s.play([s.indicate(tx[1][2], { k:1.5 }), s.write(qa)], { d:.9, hold:.3 });

    function walk(cells, k){
      var cur = s.rect({ p:[X(cells[0][1]), Y(cells[0][0])], w:P, h:P, rx:9, stroke:C.yellow, sw:4 }), path = [], no = []; s.play(s.create(cur), { d:.4 });
      cells.forEach(function(q, n){
        var p = [X(q[1]), Y(q[0])], t = s.text(String(n + 1), { p:[p[0] - 27, p[1] - 26], size:14, font:'code', weight:700, fill:C.yellow }); no.push(t);
        if (n) { var a = [X(cells[n - 1][1]), Y(cells[n - 1][0])], jump = Math.abs(a[0] - p[0]) + Math.abs(a[1] - p[1]) > P * 1.2; s.play(s.to(cur, { p:p }, { e:jump ? 'smooth' : 'out' }), { d:(jump ? .8 : .38) * k }); if (jump) s.wait(.1); }
        s.play([s.fadeIn(t), s.to(sq[q[0]][q[1]], { fill:'#3a3a1c' })], { d:.14 });
      }); return function(){ return [s.fadeOut([cur].concat(no)), s.to(flatten(sq), { fill:C.panel })]; };
    }
    function flatten(a){ return a[0].concat(a[1], a[2]); }
    var f = [s.code('for (int i = 0; i < 3; i++)', { p:[640, 270], size:23 }), s.code('  for (int j = 0; j < 4; j++)', { p:[640, 306], size:23 }), s.code('    a[i][j]', { p:[640, 342], size:23 })], rr = [], cc = [];
    range(0, 3).forEach(function(r){ range(0, 4).forEach(function(c){ rr.push([r, c]); }); }); range(0, 4).forEach(function(c){ range(0, 3).forEach(function(r){ cc.push([r, c]); }); });
    s.beat('走訪用巢狀迴圈：外層 <code>i</code> 停在一列，內層 <code>j</code> 把那列走完，再換下一列。順序和<b>讀橫式的書</b>一樣。');
    s.play(s.fadeOut([bandR, bandC, qa].concat(q)), { d:.5 }); s.play(s.write(f), { d:.7, lag:.12 }); var clear = walk(rr, 1); s.wait(.2);

    var f2 = [s.code('for (int j = 0; j < 4; j++)', { p:[640, 270], size:23 }), s.code('  for (int i = 0; i < 3; i++)', { p:[640, 306], size:23 })];
    s.beat('把兩層迴圈<b>對調</b>，就變成一行一行往下走。每格一樣走一次，只是<b>順序不同</b>：算每行總和時就用這種。');
    s.play(clear(), { d:.5 }); s.play([s.to(f[0], { p:[640, 306], o:0 }), s.to(f[1], { p:[640, 270], o:0 }), s.fadeIn(f2[0], { from:[0, 36] }), s.fadeIn(f2[1], { from:[0, -36] })], { d:.8 }); clear = walk(cc, .9); s.wait(.2);

    var sp = [0, 130, 260], rf = range(0, 3).map(function(r){ return s.rect({ p:[330, 105 + r * 130], w:70, h:70, rx:6, stroke:C.teal, fill:C.panel }); }), rl = range(0, 3).map(function(r){ return s.text('a[' + r + ']', { p:[250, 105 + r * 130], size:21, font:'code', fill:C.teal }); }), na = s.text('a', { p:[96, 235], size:36, font:'code', weight:700, fill:C.blue }), n1 = s.arrow([122, 235], [200, 235], { stroke:C.blue }), hd = range(0, 3).map(function(r){ return s.arrow([330, 105 + r * 130], [636, 105 + r * 130], { stroke:C.teal, sw:3 }); }), dt = range(0, 3).map(function(r){ return s.dot({ p:[330, 105 + r * 130], R:7, fill:C.teal }); });
    var l1 = s.text('a.length = 3', { p:[330, 440], size:22, font:'code', fill:C.teal }), l2 = s.text('a[0].length = 4', { p:[812, 440], size:22, font:'code', fill:C.gold });
    s.beat('拆開來看，Java 的二維陣列其實是<b>陣列的陣列</b>：<code>a</code> 有 3 格，每一格是一支<b>箭頭</b>，指向一整列。');
    s.play([s.fadeOut(f[2]), s.fadeOut(f2), s.fadeOut(t2), s.fadeOut(t2b), s.fadeOut(ri), s.fadeOut(ci), clear()], { d:.6 });
    s.play(sq.map(function(row, r){ return row.map(function(m, c){ return s.to([m, tx[r][c]], { p:[683 + c * P, 105 + r * 130] }); }); }), { d:1.2 }); s.play([s.create(rf), s.fadeIn(rl), s.write(na), s.create(n1)], { d:.7 }); s.play([s.grow(dt), s.create(hd)], { d:.7, lag:.08 }); s.play([s.write(l1), s.write(l2)], { d:.8, hold:.5 });
  });

  /* ================= W15 對角線與轉置 ================= */
  add('transpose', function(s, C){
    var P = 88, N = 3, AX = 190, AY = 130, BX = 760, row = [C.red, C.gold, C.blue];
    function mat(x, R, K, y){ var m = { sq:[], tx:[], at:function(i, j){ return [x + j * P, (y || AY) + i * P]; } }; range(0, R * K).forEach(function(n){ var i = Math.floor(n / K), j = n % K, q = s.rect({ p:m.at(i, j), w:80, h:80, rx:6, stroke:C.dim, fill:C.panel }); q.i = i; q.j = j; m.sq.push(q); }); m.sq.forEach(function(q, n){ var t = s.text(String(n + 1), { p:q.v.p, size:32, font:'code', weight:600, fill:row[q.i] }); t.i = q.i; t.j = q.j; m.tx.push(t); }); return m; }
    var a = mat(AX, N, N), dl = s.line([AX - 62, AY - 62], [AX + 2 * P + 62, AY + 2 * P + 62], { stroke:C.yellow, sw:3, dash:'10 9' }), dg = a.sq.filter(function(m){ return m.i === m.j; }), la = s.text('a', { p:[AX + P, 400], size:28, font:'code', weight:600 }), k1 = s.code('i == j', { p:[520, 218], size:34 }); s.under(dl, a.tx[0]);
    s.beat('列和行的編號<b>相同</b>的格子（<code>i == j</code>），會排成一條斜線，叫做<b>主對角線</b>。');
    s.play([s.create(a.sq), s.write(a.tx), s.fadeIn(la)], { d:.5, lag:.03 }); s.play([s.write(k1), s.to(dg, { stroke:C.yellow, fill:'#3a3a1c' })], { d:.9 }); s.play(s.create(dl), { d:.9, hold:.2 });

    var c = a.sq.concat(a.tx).map(function(m){ var q = s.clone(m); q.i = m.i; q.j = m.j; return q; }), dl2 = s.clone(dl), lb = s.text('b', { p:[BX + P, 400], size:28, font:'code', weight:600 }), k2 = s.code('b[j][i] = a[i][j];', { p:[BX + P, 34], size:28, anchor:'middle' }); s.under(dl2, c[9]);
    s.beat('<b>轉置</b>就是把這條斜線當成<b>鏡子</b>，整張翻過去：第 <code>i</code> 列第 <code>j</code> 行，跑到第 <code>j</code> 列第 <code>i</code> 行。');
    s.play(s.fadeOut(k1), { d:.3 }); s.play([s.by(c, BX - AX, 0), s.to(dl2, { p:[BX - AX, 0] }), s.fadeIn(lb)], { d:1.2 }); s.play(s.write(k2), { d:.8 });
    s.play(c.map(function(m){ return [s.to(m, { p:[BX + m.i * P, AY + m.j * P] }), { acts:[{ m:m, p:'s', to:m.i === m.j ? 1 : 1.12, u1:.5 }, { m:m, p:'s', to:1, u0:.5 }] }]; }), { d:2.2, hold:.3 });

    var hr = range(0, 3).map(function(i){ return s.rect({ p:[AX + P, AY + i * P], w:3 * P + 4, h:P, rx:9, stroke:row[i], sw:4 }); }), hc = range(0, 3).map(function(i){ return s.rect({ p:[BX + i * P, AY + P], w:P, h:3 * P + 4, rx:9, stroke:row[i], sw:4 }); });
    s.beat('看顏色最清楚：<code>a</code> 的每一<b>列</b>，變成 <code>b</code> 的每一<b>行</b>。對角線上的 1、5、9 完全沒動。');
    s.play(s.fadeOut([dl, dl2]), { d:.3 }); range(0, 3).forEach(function(i){ s.play(s.create(hr[i]), { d:.5 }); var f = s.clone(hr[i]); s.play([s.to(f, { p:hc[i].v.p, w:P, h:3 * P + 4 })], { d:.9 }); hc[i] = f; s.wait(.1); }); s.play(s.indicate(c.filter(function(m){ return m.kind === 'text' && m.i === m.j; }), { k:1.4 }), { d:.8 });

    var sm = a.tx.map(function(t){ return s.text(String(t.i + t.j), { p:t.v.p, size:32, font:'code', weight:600, fill:[C.grey, C.blue, C.teal, C.purple, C.grey][t.i + t.j] }); }), al = s.line([AX + 2 * P + 62, AY - 62], [AX - 62, AY + 2 * P + 62], { stroke:C.teal, sw:3, dash:'10 9' }), k3 = [s.text('每格改寫成 i + j', { p:[560, 130], size:27, anchor:'start', weight:600 }), s.text('相同的數字，剛好在同一條斜線上', { p:[560, 180], size:23, anchor:'start', fill:C.grey }), s.code('i + j == n - 1', { p:[560, 250], size:30 }), s.text('n = 3 時就是 i + j == 2：副對角線', { p:[560, 300], size:23, anchor:'start', fill:C.teal })]; s.under(al, sm[0]);
    s.beat('另一條斜線怎麼找？每格寫上 <code>i + j</code>：和等於 <code>n - 1</code> 的那些格子，就是<b>副對角線</b>。');
    s.play([s.fadeOut(c), s.fadeOut(hr), s.fadeOut(hc), s.fadeOut([lb, k2]), s.to(dg, { stroke:C.dim, fill:C.panel })], { d:.6 }); s.play([s.fadeOut(a.tx, { d:.4 }), s.grow(sm, { delay:.3 })], { d:.6 }); s.play(s.write(k3.slice(0, 2)), { d:.8, lag:.3 });
    s.play([s.to(a.sq.filter(function(m){ return m.i + m.j === 2; }), { stroke:C.teal, fill:'#15332d' }), s.create(al), s.write(k3[2])], { d:1 }); s.play(s.write(k3[3]), { d:.7, hold:.3 });

    var d = mat(AX, 2, 3, AY + 20), e = d.sq.concat(d.tx), k4 = [s.code('int[][] a = new int[2][3];', { p:[AX - 40, 380], size:22 }), s.code('int[][] b = new int[3][2];', { p:[BX - 60, 420], size:22 })];
    s.beat('如果不是正方形，翻過去之後<b>列數和行數會對調</b>：2 × 3 變成 3 × 2，新陣列的大小<u>別忘了也要反過來</u>。');
    s.play([s.fadeOut(a.sq), s.fadeOut(sm), s.fadeOut(k3), s.fadeOut([al, la])], { d:.6 }); s.play([s.create(d.sq), s.write(d.tx), s.write(k4[0])], { d:.8 });
    var e2 = e.map(function(m){ var q = s.clone(m); q.i = m.i; q.j = m.j; return q; }); s.play(s.by(e2, BX - AX, 0), { d:1 }); s.play(e2.map(function(m){ return s.to(m, { p:[BX + m.i * P, AY + 20 + m.j * P] }); }), { d:1.8 }); s.play([s.write(k4[1]), s.write(s.set(k2, { p:[590, 34] }) && k2)], { d:.9, hold:.5 });
  });

  /* ================= 例題 1 窗框：外框、兩條對角線、判斷的先後 ================= */
  add('windowframe', function(s, C){
    var N = 7, P = 54, X = function(j){ return 116 + j * P; }, Y = function(i){ return 84 + i * P; }, RX = 540, sq = [], tx = [], mid = N - 1;
    function frame(n, i, j){ return i === 0 || i === n - 1 || j === 0 || j === n - 1; }
    range(0, N).forEach(function(i){ sq.push(range(0, N).map(function(j){ return s.rect({ p:[X(j), Y(i)], w:P - 6, h:P - 6, rx:4, stroke:C.dim, fill:C.panel, sw:2 }); })); });
    range(0, N).forEach(function(i){ tx.push(range(0, N).map(function(j){ return s.text('.', { p:[X(j), Y(i)], size:30, font:'code', weight:700, fill:C.grey }); })); });
    var ri = range(0, N).map(function(i){ return s.text(String(i), { p:[X(0) - 48, Y(i)], size:18, font:'code', fill:C.grey }); }), ci = range(0, N).map(function(j){ return s.text(String(j), { p:[X(j), Y(0) - 44], size:18, font:'code', fill:C.grey }); }), ij = [s.text('j', { p:[X(0) - 48, Y(0) - 44], size:18, font:'code', italic:true, fill:C.grey }), s.text('i', { p:[X(0) - 76, Y(0)], size:18, font:'code', italic:true, fill:C.grey })];
    function mark(i, j, c, col, wait){ var o = { delay:wait || 0 }; return [s.retext(tx[i][j], c, o), s.to(tx[i][j], { fill:col }, o), s.to(sq[i][j], { stroke:col }, o)]; }

    var side = [['i == 0', '第一列', function(k){ return [0, k]; }], ['i == n - 1', '最後一列', function(k){ return [mid, k]; }], ['j == 0', '第一行', function(k){ return [k, 0]; }], ['j == n - 1', '最後一行', function(k){ return [k, mid]; }]];
    var c1 = side.map(function(q, k){ return [s.code(q[0], { p:[RX, 130 + k * 58], size:28 }), s.text(q[1], { p:[RX + 220, 130 + k * 58], size:23, anchor:'start', fill:C.grey })]; }), seen = {};
    s.beat('N = 7：先把 7 × 7 格都當成 <code>.</code>，再處理<i>最外圈</i>。碰到上、下、左、右任何一邊，都要改成 <code>#</code>。');
    s.play([s.create(sq), s.fadeIn(ri), s.fadeIn(ci), s.fadeIn(ij)], { d:.35, lag:.01 }); s.play(s.fadeIn(tx), { d:.3, lag:.008 });
    side.forEach(function(q, k){
      var cells = range(0, N).map(q[2]).filter(function(p){ var a = p.join(); if (seen[a]) return false; seen[a] = 1; return true; });
      s.play([s.write(c1[k], { d:.5 }), cells.map(function(p, x){ return mark(p[0], p[1], '#', C.blue, x * .06); })], { d:.45, hold:.15 });
    });

    var l1 = s.line([X(0) - 22, Y(0) - 22], [X(mid) + 22, Y(mid) + 22], { stroke:C.yellow, sw:3, dash:'10 9' }), c2 = [s.code('i == j', { p:[RX, 130], size:32 }), s.text('列編號和行編號相同', { p:[RX, 180], size:23, anchor:'start', fill:C.yellow })];
    s.under(l1, tx[0][0]);
    s.beat('第一條對角線從<b>左上到右下</b>：1 列 1 行、2 列 2 行、3 列 3 行……列和行的編號<b>都相同</b>。');
    s.play(s.fadeOut(c1), { d:.4 }); s.play([s.create(l1), s.write(c2)], { d:.9, lag:.15 });
    range(1, mid).forEach(function(k){ s.play([mark(k, k, 'X', C.yellow), s.indicate([ri[k], ci[k]], { k:1.5 })], { d:.5 }); }); s.play(s.dim(l1, .28), { d:.4, hold:.2 });

    var l2 = s.line([X(mid) + 22, Y(0) - 22], [X(0) - 22, Y(mid) + 22], { stroke:C.teal, sw:3, dash:'10 9' }), c3 = [s.code('i + j == n - 1', { p:[RX, 130], size:32 }), s.text('列加 1，行就減 1，所以相加不變', { p:[RX, 180], size:23, anchor:'start', fill:C.teal })];
    var eq = range(1, mid).map(function(k){ return s.text(k + ' + ' + (mid - k) + ' = ' + mid, { p:[RX, 232 + (k - 1) * 40], size:25, anchor:'start', font:'code' }); });
    s.under(l2, tx[0][0]);
    s.beat('第二條從<b>右上到左下</b>：每往下一列，行就往左一格。把 <code>i + j</code> 加起來，<b>每一格都是 6</b>，也就是 n − 1。');
    s.play(s.fadeOut(c2), { d:.4 }); s.play([s.create(l2), s.write(c3[0])], { d:.9 });
    range(1, mid).forEach(function(k){ s.play([k === mid - k ? s.indicate(tx[k][k], { c:C.teal, k:1.5 }) : mark(k, mid - k, 'X', C.teal), s.fadeIn(eq[k - 1]), s.indicate([ri[k], ci[mid - k]], { k:1.5 })], { d:.6 }); }); s.play([s.write(c3[1]), s.dim(l2, .28)], { d:.7, hold:.3 });

    var m = mid / 2, c4 = [s.code('i == j && i + j == n - 1', { p:[RX, 130], size:32 }), s.text('兩個條件同時成立，改放 +', { p:[RX, 180], size:23, anchor:'start', fill:C.pink }), s.text('3 == 3 而且 3 + 3 == 6', { p:[RX, 240], size:25, anchor:'start', font:'code' })];
    s.beat('兩條線在<b>正中間</b>交會。這一格<b>同時</b>符合兩個條件，所以要改成 <code>+</code>。');
    s.play([s.fadeOut(c3), s.fadeOut(eq)], { d:.4 }); s.play([s.around(X(m), Y(m), P + 12, P + 12, { c:C.pink }), s.write(c4[0])], { d:1 }); s.play([mark(m, m, '+', C.pink), s.write(c4.slice(1))], { d:.8, hold:.4 });

    var RY = function(k){ return 142 + k * 82; }, rung = ['if (i == 0 || i == n - 1 || j == 0 || j == n - 1)', 'else if (i == j && i + j == n - 1)', 'else if (i == j || i + j == n - 1)', 'else'].map(function(c, k){ return s.code(c, { p:[RX, RY(k)], size:21 }); });
    var out = ['#', '+', 'X', '.'].map(function(c, k){ return s.text(c, { p:[1220, RY(k)], size:32, font:'code', weight:700, fill:[C.blue, C.pink, C.yellow, C.grey][k] }); }), bar = s.rect({ p:[880, RY(0)], w:716, h:58, rx:8, stroke:C.white, sw:3 }), cur = s.rect({ p:[X(0), Y(0)], w:P + 4, h:P + 4, rx:7, stroke:C.white, sw:4 }), tag = s.text('i = 0, j = 0', { p:[RX, 62], size:26, anchor:'start', font:'code', weight:600 }), cor = [[0, 0], [0, mid], [mid, 0], [mid, mid]];
    s.beat('四個角<u>也在對角線上</u>，但題目說<i>外框優先</i>，所以外框要<b>第一個判斷</b>。每一格從上往下問，停在第一個成立的條件。');
    s.play(s.fadeOut(c4), { d:.4 }); s.play(cor.map(function(q){ return s.indicate([sq[q[0]][q[1]], tx[q[0]][q[1]]], { c:C.red, k:1.2 }); }), { d:1 }); s.play([s.write(rung, { d:.6 }), s.fadeIn(out)], { d:.5, lag:.1 }); s.play([s.create(cur), s.create(bar), s.fadeIn(tag)], { d:.6 });
    [[0, 0, 0], [m, m, 1], [1, 1, 2], [1, 2, 3]].forEach(function(q, x){
      if (x) s.play([s.to(cur, { p:[X(q[1]), Y(q[0])] }), s.to(bar, { p:[880, RY(0)] }), s.retext(tag, 'i = ' + q[0] + ', j = ' + q[1])], { d:.6 });
      range(1, q[2] + 1).forEach(function(k){ s.play(s.to(bar, { p:[880, RY(k)] }), { d:.4, hold:.12 }); });
      s.play([s.indicate(out[q[2]], { k:1.6, c:C.white }), s.indicate(tx[q[0]][q[1]], { k:1.6, c:C.white })], { d:.7, hold:.2 });
    });

    var n = 6, OX = 143, OY = 111, sq2 = [], tx2 = [], A = function(j){ return OX + j * P; }, B = function(i){ return OY + i * P; };
    range(0, n * n).forEach(function(q){ var i = Math.floor(q / n), j = q % n, e = frame(n, i, j), a = i === j, b = i + j === n - 1, col = e ? C.blue : a ? C.yellow : b ? C.teal : C.grey; sq2.push(s.rect({ p:[A(j), B(i)], w:P - 6, h:P - 6, rx:4, stroke:e || a || b ? col : C.dim, fill:C.panel, sw:2 })); });
    var m1 = s.line([A(0) - 22, B(0) - 22], [A(5) + 22, B(5) + 22], { stroke:C.yellow, sw:3, dash:'10 9' }), m2 = s.line([A(5) + 22, B(0) - 22], [A(0) - 22, B(5) + 22], { stroke:C.teal, sw:3, dash:'10 9' });
    range(0, n * n).forEach(function(q){ var i = Math.floor(q / n), j = q % n, e = frame(n, i, j), a = i === j, b = i + j === n - 1; tx2.push(s.text(e ? '#' : a || b ? 'X' : '.', { p:[A(j), B(i)], size:30, font:'code', weight:700, fill:e ? C.blue : a ? C.yellow : b ? C.teal : C.grey })); });
    var ring = s.circle({ p:[A(2.5), B(2.5)], R:17, stroke:C.pink, sw:4 }), c6 = [s.text('N = 6,  n - 1 = 5', { p:[RX, 130], size:30, font:'code', anchor:'start', weight:700 }), s.text('交會的格子要 i = j，而且 i + j = 5', { p:[RX, 200], size:24, anchor:'start' }), s.text('但是 i + i 一定是偶數，不可能等於 5', { p:[RX, 246], size:24, anchor:'start', fill:C.pink }), s.text('沒有任何一格符合，+ 自然不會出現', { p:[RX, 316], size:24, anchor:'start', fill:C.grey })];
    s.beat('N 是<b>偶數</b>呢？兩條線從格子<b>之間</b>穿過，沒有共用的格子，所以不會有 <code>+</code>。程式<b>完全不用改</b>。');
    s.play([s.fadeOut(sq), s.fadeOut(tx), s.fadeOut([ri, ci, ij]), s.fadeOut([l1, l2, cur, bar, tag]), s.fadeOut(rung), s.fadeOut(out)], { d:.6 });
    s.play([s.fadeIn(sq2), s.fadeIn(tx2)], { d:.4, lag:.008 }); s.play([s.create(m1), s.create(m2), s.write(c6[0])], { d:.9 }); s.play([s.create(ring), s.write(c6[1])], { d:.8, lag:.2 }); s.play([s.write(c6.slice(2)), s.dim([m1, m2], .5)], { d:.8, lag:.5, hold:.5 });
  });

  /* ================= 例題 2 HollowTree：用「離中心線幾格」決定每一格 ================= */
  add('hollowtree', function(s, C){
    var R = 5, K = 7, M = 3, P = 62, X = function(j){ return 172 + j * P; }, Y = function(i){ return 98 + i * P; }, sym = [], O = [], E = [], num = [];
    function tri(i, j){ return i < R - 1 && Math.abs(j - M) < i; }
    range(0, R).forEach(function(i){ sym.push(range(0, K).map(function(j){ var on = tri(i, j), t = s.text(on ? 'o' : '=', { p:[X(j), Y(i)], size:36, font:'code', weight:700, fill:on ? C.yellow : C.dim }); (on ? O : E).push(t); return t; })); });
    var b1 = s.brace(X(1) - 22, X(5) + 22, 376), b1t = s.text('N = 5', { p:[X(3), 424], size:25, font:'code', weight:600, fill:C.yellow });
    var c1 = [s.code('int cols = n + 2;', { p:[720, 130], size:27 }), s.text('5 + 2 = 7 行', { p:[720, 172], size:23, anchor:'start', fill:C.grey })];
    s.beat('N = 5：三角形的底邊有 <b>5</b> 個 <code>o</code>，外面再包一圈 <code>=</code>，所以寬度是 7。');
    s.play(s.grow(O), { d:.45, lag:.09 }); s.play([s.create(b1), s.write(b1t)], { d:.7 }); s.play(s.fadeIn(E), { d:.4, lag:.04 }); s.play(s.write(c1), { d:.8, lag:.3, hold:.3 });

    var cnt = [1, 3, 5].map(function(v, i){ return s.text(String(v), { p:[X(6) + 72, Y(i + 1)], size:30, font:'code', weight:700, fill:C.yellow }); }), plus = [0, 1].map(function(i){ return s.text('+2', { p:[X(6) + 112, Y(i + 1.5)], size:20, font:'code', fill:C.gold }); });
    var c2 = [s.code('int rows = (n + 1) / 2 + 2;', { p:[720, 250], size:27 }), s.text('三角形高 3 列，上下再各加 1 列', { p:[720, 292], size:23, anchor:'start', fill:C.grey })];
    s.beat('三角形每往下一列就多 <b>2 個</b>：1、3、5。到 N 為止共有 <code>(N + 1) / 2</code> 列。');
    [1, 2, 3].forEach(function(i){ s.play([s.indicate(sym[i].filter(function(_, j){ return tri(i, j); }), { k:1.3, c:C.white }), s.fadeIn(cnt[i - 1]), i > 1 ? s.fadeIn(plus[i - 2]) : null], { d:.7 }); }); s.play(s.write(c2), { d:.9, lag:.3, hold:.3 });

    var ci = range(0, K).map(function(j){ return s.text(String(j), { p:[X(j), 34], size:20, font:'code', fill:j === M ? C.blue : C.grey, weight:j === M ? 700 : 400 }); }), ax = s.rect({ p:[X(M), Y(2)], w:P - 12, h:5 * P + 2, rx:8, stroke:C.blue, fill:C.blue, fo:.13, sw:2.5, dash:'9 8' }); s.under(ax, sym[0][0]);
    range(0, R).forEach(function(i){ num.push(range(0, K).map(function(j){ return s.text(String(Math.abs(j - M)), { p:[X(j), Y(i)], size:30, font:'code', weight:600, fill:C.white }); })); });
    var c3 = [s.code('int mid = cols / 2;', { p:[720, 130], size:27 }), s.text('7 / 2 = 3，中心線在第 3 行', { p:[720, 172], size:23, anchor:'start', fill:C.blue }), s.code('Math.abs(j - mid)', { p:[720, 250], size:27 }), s.text('離中心線幾格（左右都算正的）', { p:[720, 292], size:23, anchor:'start', fill:C.grey })];
    s.beat('關鍵：畫一條<i>中心線</i>，每一格改寫成「離中心線<b>幾格</b>」。每一列都是 3 2 1 0 1 2 3。');
    s.play([s.fadeOut(c1), s.fadeOut(c2), s.fadeOut([b1, b1t]), s.fadeOut(cnt), s.fadeOut(plus)], { d:.5 }); s.play([s.fadeIn(ci), s.create(ax), s.write(c3.slice(0, 2))], { d:.9 }); s.play([s.fadeOut(O), s.fadeOut(E)], { d:.4 });
    s.play([M, 2, 4, 1, 5, 0, 6].map(function(j){ return num.map(function(r){ return s.grow(r[j], { delay:Math.abs(j - M) * .28 }); }); }), { d:.45 }); s.play(s.write(c3.slice(2)), { d:.8, lag:.25, hold:.3 });

    var ri = range(0, R).map(function(i){ return s.text('i = ' + i, { p:[82, Y(i)], size:20, font:'code', fill:C.teal }); }), band = s.rect({ p:[X(3), Y(1)], w:K * P, h:P - 6, rx:8, stroke:C.teal, sw:3 }), q = [s.code('Math.abs(j - mid) < i', { p:[720, 130], size:27 }), s.text('成立的格子放 o', { p:[720, 172], size:23, anchor:'start', fill:C.yellow })], qi = s.text('距離 < 1：只有 0', { p:[720, 250], size:25, anchor:'start', weight:600, fill:C.teal });
    s.beat('第 <code>i</code> 列留下距離<b>比 i 小</b>的格子：第 1 列只有 0，第 2 列是 0、1，第 3 列是 0、1、2。');
    s.play([s.fadeOut(c3), s.fadeIn(ri)], { d:.5 }); s.play(s.write(q), { d:.8, lag:.2 });
    [1, 2, 3].forEach(function(i){
      s.play([i === 1 ? s.create(band) : s.to(band, { p:[X(3), Y(i)] }), i === 1 ? s.fadeIn(qi) : s.retext(qi, i === 2 ? '距離 < 2：0 和 1' : '距離 < 3：0、1、2')], { d:.6 });
      s.play(num[i].map(function(t, j){ return s.to(t, { fill:tri(i, j) ? C.yellow : C.dim }); }), { d:.4 }); s.play(num[i].filter(function(_, j){ return tri(i, j); }).map(function(t){ return s.retext(t, 'o'); }), { d:.6, hold:.15 });
    });

    var g = s.code('i < rows - 1 && Math.abs(j - mid) < i', { p:[640, 130], size:25 }), g2 = s.text('最後一列直接排除，全部放 =', { p:[640, 172], size:23, anchor:'start', fill:C.gold }), rest = [];
    range(0, R).forEach(function(i){ num[i].forEach(function(t, j){ if (!tri(i, j)) rest.push(t); }); });
    s.beat('陷阱：最後一列 <code>i = 4</code>，距離 0～3 <u>全部小於 4</u>，會印出一整排 o。加一個條件把它擋掉。');
    s.play([s.to(band, { p:[X(3), Y(4)], stroke:C.red }), s.fadeOut(qi)], { d:.6 }); s.play(num[4].map(function(t){ return s.to(t, { fill:C.red }); }), { d:.5, hold:.5 });
    s.play([s.fadeOut(q, { d:.4 }), s.write(g, { delay:.3 }), s.fadeIn(g2, { delay:.8 })], { d:.9 }); s.play([s.fadeOut([band, ax]), rest.map(function(t){ return [s.retext(t, '='), s.to(t, { fill:C.dim })]; })], { d:.8, hold:.5 });
  });

  /* ================= 例題 3 乘法表：大表格切塊再疊起來 ================= */
  add('timestable', function(s, C){
    var m = 5, n = 3, W = 118, H = 44, col = [C.blue, C.gold], T = [];
    range(2, m + 1).forEach(function(j){ range(1, m + 1).forEach(function(i){
      var b = Math.floor((j - 2) / n), p = [140 + (j - 2) * W, 118 + (i - 1) * H], q = s.rect({ p:p, w:W - 8, h:H - 8, rx:5, stroke:C.dim, fill:C.panel, sw:2 }), t = s.text(j + 'x' + i + '=' + j * i, { p:p, size:20, font:'code', weight:600 });
      T.push({ j:j, i:i, b:b, q:q, t:t, k:b * 100 + i * 10 + j });
    }); });
    function all(f){ return T.filter(f || function(){ return true; }).map(function(c){ return [c.q, c.t]; }); }
    var hj = range(2, m + 1).map(function(j){ return s.text('j = ' + j, { p:[140 + (j - 2) * W, 74], size:19, font:'code', fill:C.grey }); }), hi = range(1, m + 1).map(function(i){ return s.text('i = ' + i, { p:[44, 118 + (i - 1) * H], size:19, font:'code', fill:C.grey }); });
    var k1 = [s.text('m = 5', { p:[820, 130], size:34, font:'code', anchor:'start', weight:700 }), s.text('從 2 乘到 5，每個數都乘 1～5', { p:[820, 180], size:23, anchor:'start', fill:C.grey })];
    s.beat('輸入 <code>5 3</code>。先不管 n，把 2～5 的乘法當成一張<b>大表格</b>：<code>j</code> 是被乘數，<code>i</code> 是乘數。');
    s.play([s.write(k1), s.fadeIn(hj), s.fadeIn(hi)], { d:.8, lag:.05 }); s.play(T.slice().sort(function(a, b){ return a.i * 10 + a.j - b.i * 10 - b.j; }).map(function(c){ return [s.create(c.q), s.write(c.t)]; }), { d:.4, lag:.045, hold:.3 });

    var k2 = [s.text('n = 3', { p:[820, 260], size:34, font:'code', anchor:'start', weight:700, fill:C.yellow }), s.text('每一橫項最多放 3 組', { p:[820, 310], size:23, anchor:'start', fill:C.grey })], cut = s.line([140 + 2.5 * W, 60], [140 + 2.5 * W, 330], { stroke:C.yellow, sw:4, dash:'11 9' });
    s.beat('但是每一橫項只能放 <code>n = 3</code> 組，所以從第 3 組的後面<b>切一刀</b>，分成 2～4 和 5 兩塊。');
    s.play(s.write(k2), { d:.7, lag:.2 }); s.play(s.create(cut), { d:.7 }); s.play([T.map(function(c){ return s.to(c.q, { stroke:col[c.b] }); }), s.by(all(function(c){ return c.b === 1; }), 46, 0), s.by(hj[3], 46, 0), s.by(cut, 23, 0)], { d:.9, hold:.2 });

    function L(c){ return [128 + (c.j - 2 - c.b * n) * W, 36 + (c.b * (m + 1) + c.i - 1) * 39]; }
    var gap = s.rect({ p:[128 + W, 36 + m * 39], w:3 * W - 8, h:30, rx:5, stroke:C.dim, dash:'6 6', sw:2 }), gt = s.text('空一行', { p:[128 + W, 36 + m * 39], size:18, fill:C.grey });
    s.beat('切下來的那塊<b>搬到下面</b>，中間空一行，就變成題目要的格式。');
    s.play([s.fadeOut([cut].concat(hj, hi)), s.fadeOut(k1), s.fadeOut(k2)], { d:.5 }); s.play(T.map(function(c){ return [s.to(c.q, { p:L(c), h:33 }), s.to(c.t, { p:L(c) })]; }), { d:1.6 }); s.play([s.create(gap), s.fadeIn(gt)], { d:.6, hold:.3 });

    var f = [s.code('for (int s = 2; s <= m; s += n)', { p:[590, 60], size:23 }), s.code('  for (int i = 1; i <= m; i++)', { p:[590, 98], size:23 }), s.code('    for (int j = s; j <= e; j++)', { p:[590, 136], size:23 })], nt = ['選哪一塊', '選哪一列', '由左到右'].map(function(x, k){ return s.text(x, { p:[1060, 60 + k * 38], size:19, anchor:'start', fill:[C.yellow, C.teal, C.pink][k] }); });
    var lab = ['s', 'i', 'j'].map(function(x, k){ return s.text(x, { p:[640 + k * 130, 220], size:22, font:'code', fill:[C.yellow, C.teal, C.pink][k] }); }), bx = range(0, 3).map(function(k){ return s.rect({ p:[640 + k * 130, 272], w:86, h:62, rx:6, stroke:[C.yellow, C.teal, C.pink][k], fill:C.panel }); }), vs = [2, 1, 2].map(function(v, k){ return s.number(v, null, { p:[640 + k * 130, 272], size:32, font:'code', weight:700 }); });
    var O = T.slice().sort(function(a, b){ return a.k - b.k; }), cur = s.rect({ p:L(O[0]), w:W, h:39, rx:7, stroke:C.white, sw:4 });
    s.beat('照著<b>印的順序</b>寫迴圈：最外層 <b>s</b> 換塊，中間 <code>i</code> 換列，最內層 <code>j</code> 由左到右。');
    s.play([s.write(f), s.fadeIn(nt)], { d:.8, lag:.12 }); s.play([s.fadeIn(lab), s.create(bx), s.fadeIn(vs), s.create(cur)], { d:.6 });
    O.forEach(function(c, k){ var ln = k && O[k - 1].i !== c.i; s.set(vs[0], { num:2 + c.b * n }); s.set(vs[1], { num:c.i }); s.set(vs[2], { num:c.j }); if (k) s.play(s.to(cur, { p:L(c) }), { d:ln ? .42 : .24 }); s.play(s.to(c.q, { fill:'#2c3420' }), { d:.12, hold:.06 }); });

    var gh = []; range(1, m + 1).forEach(function(i){ [6, 7].forEach(function(j){ var p = L({ j:j, i:i, b:1 }); gh.push(s.rect({ p:p, w:W - 8, h:33, rx:5, stroke:C.red, dash:'6 6', sw:2 }), s.text(j + 'x' + i + '=' + j * i, { p:p, size:20, font:'code', fill:C.red })); }); });
    var e1 = [s.code('int e = Math.min(s + n - 1, m);', { p:[590, 370], size:23 }), s.text('min(7, 5) = 5', { p:[590, 412], size:25, font:'code', anchor:'start', weight:700, fill:C.yellow })];
    s.beat('最後一塊常常<b>不滿 n 組</b>：<code>s + n - 1 = 7</code> 已經<u>超過 m</u>，所以右邊界要取兩者中較小的 5。');
    s.play([s.fadeOut(cur), s.fadeIn(gh)], { d:.7, hold:.4 }); s.play(s.write(e1), { d:.9, lag:.4 }); s.play(s.shrink(gh), { d:.7, hold:.5 });
  });

  /* ================= 例題 4 bomb：讀 a、寫 b ================= */
  add('bomb', function(s, C){
    var P = 62, N = 5, D = [[1, 1], [4, 4]], AX = 96, BX = 850, Y0 = 118, at = function(x){ return function(i, j){ return [x + j * P, Y0 + i * P]; }; }, A = at(AX), B = at(BX), id = range(0, 25).map(function(k){ return [Math.floor(k / 5), k % 5]; });
    function bomb(i, j){ return D.some(function(d){ return d[0] === i && d[1] === j; }); }
    function cross(i, j){ return [[0, 0], [-1, 0], [0, 1], [1, 0], [0, -1]].map(function(d){ return [i + d[0], j + d[1]]; }); }
    function ok(c){ return c[0] >= 0 && c[0] < N && c[1] >= 0 && c[1] < N; }
    var dg = id.map(function(c, k){ var on = bomb(c[0], c[1]); return s.text(on ? '1' : '0', { p:[128 + k * 40, 210], size:28, font:'code', weight:700, fill:on ? C.red : C.grey }); }), nn = s.text('1', { p:[128 + 25 * 40 + 14, 210], size:28, font:'code', weight:700, fill:C.gold }), nb = s.text('n', { p:[128 + 25 * 40 + 14, 254], size:21, font:'code', fill:C.gold });
    var sq = id.map(function(c){ var r = s.rect({ p:A(c[0], c[1]), w:P - 6, h:P - 6, rx:5, stroke:C.dim, fill:C.panel, sw:2 }); return s.under(r, dg[0]); }), la = s.text('a（原本的矩陣）', { p:[AX + 2 * P, 62], size:22, weight:600, fill:C.blue }), kn = s.text('n = 1', { p:[620, 62], size:27, font:'code', weight:700, fill:C.gold });
    s.beat('輸入是一長串：前 25 個數字，每 5 個<b>折成一列</b>；最後一個是爆炸範圍 <code>n</code>。');
    s.play([s.write(dg), s.write(nn)], { d:.4, lag:.03 }); s.play(s.fadeIn(nb), { d:.4, hold:.3 });
    range(0, 5).forEach(function(i){ s.play(range(0, 5).map(function(j){ return [s.to(dg[i * 5 + j], { p:A(i, j) }), s.create(sq[i * 5 + j], { delay:.25 })]; }), { d:.7 }); }); s.play([s.fadeIn(la), s.fadeOut([nn, nb]), s.write(kn)], { d:.6, hold:.2 });

    var bq = id.map(function(c){ return s.rect({ p:B(c[0], c[1]), w:P - 6, h:P - 6, rx:5, stroke:C.dim, fill:C.panel, sw:2 }); }), bt = id.map(function(c){ return s.text('0', { p:B(c[0], c[1]), size:28, font:'code', weight:700, fill:C.dim }); }), lb = s.text('b（結果，全部從 0 開始）', { p:[BX + 2 * P, 62], size:22, weight:600, fill:C.teal }), cur = s.rect({ p:A(0, 0), w:P, h:P, rx:7, stroke:C.yellow, sw:4 });
    var c1 = [s.code('if (a[i][j] == 1)', { p:[475, 190], size:23 }), s.text('從原本的 a 找炸彈', { p:[475, 228], size:20, anchor:'start', fill:C.blue }), s.code('b[..][..] = 1;', { p:[475, 290], size:23 }), s.text('爆炸結果寫到 b', { p:[475, 328], size:20, anchor:'start', fill:C.teal })];
    function hit(c){ var k = c[0] * 5 + c[1]; return [s.to(bq[k], { fill:'#5a2320', stroke:C.red }), s.to(bt[k], { str:'1', fill:C.white })]; }
    function boom(i, j, cells){ var w = s.circle({ p:A(i, j), R:10, stroke:C.red, sw:5 }); s.play([s.to(w, { R:46 }), s.fadeIn(w, { d:.12 }), s.fadeOut(w, { delay:.35, d:.3 }), s.indicate(dg[i * 5 + j], { k:1.5 })], { d:.65 }); s.play(hit(cells[0]), { d:.3 }); }
    s.beat('另外開一個<b>全是 0</b> 的 <code>b</code>。一格一格看 <code>a</code>，遇到 1 就引爆：自己和上下左右各 1 格，在 <code>b</code> 寫成 1。');
    s.play([s.create(bq), s.fadeIn(bt), s.fadeIn(lb)], { d:.7 }); s.play([s.create(cur), s.write(c1)], { d:.7, lag:.08 });
    range(1, 7).forEach(function(k){ s.play(s.to(cur, { p:A(id[k][0], id[k][1]) }), { d:.24 }); }); var X1 = cross(1, 1); boom(1, 1, X1); s.play(X1.slice(1).map(hit), { d:.55, hold:.4 });

    var X2 = cross(4, 4), bad = X2.filter(function(c){ return !ok(c); }), xm = bad.map(function(c){ return [s.rect({ p:B(c[0], c[1]), w:P - 6, h:P - 6, rx:5, stroke:C.red, dash:'6 6', sw:2 }), s.text('✗', { p:B(c[0], c[1]), size:28, weight:700, fill:C.red })]; }), c2 = [s.code('i + k >= 0 && i + k < 5', { p:[475, 385], size:21 }), s.text('索引合法才寫', { p:[475, 420], size:20, anchor:'start', fill:C.gold })];
    s.beat('第二顆在<b>角落</b>：往下是第 5 列、往右是第 5 行，都<u>沒有那一格</u>。寫入前要先檢查索引，否則會越界。');
    range(7, 25).forEach(function(k){ s.play(s.to(cur, { p:A(id[k][0], id[k][1]) }), { d:.11 }); }); boom(4, 4, X2); s.play(X2.slice(1).filter(ok).map(hit), { d:.5 }); s.play(s.fadeIn(xm), { d:.4, hold:.2 }); s.play([s.write(c2), s.fadeOut(xm, { delay:.8 })], { d:.8, hold:.3 });

    /* 直接改 a：掃描時會把剛寫的 1 當成炸彈 */
    var V = id.map(function(c){ return bomb(c[0], c[1]) ? 1 : 0; }), was = V.slice(), c3 = [s.code('a[..][..] = 1;', { p:[475, 190], size:23 }), s.text('把結果直接寫回 a', { p:[475, 228], size:20, anchor:'start', fill:C.red })], cn = s.number(2, function(x){ return 'a 裡有 ' + Math.round(x) + ' 個 1'; }, { p:[475, 300], size:25, anchor:'start', weight:700, fill:C.white });
    s.beat('如果偷懶<u>直接改 a</u> 呢？剛寫進去的 1，等一下掃到時會被當成<b>新的炸彈</b>，一路連鎖下去。');
    s.play([s.fadeOut(c1), s.fadeOut(c2), s.dim(bq, .25), s.dim(bt, .25), s.dim(lb, .3), s.to(cur, { p:A(0, 0) })], { d:.6 }); s.play([s.write(c3), s.fadeIn(cn)], { d:.7, lag:.1 });
    id.forEach(function(c, k){
      if (k) s.play(s.to(cur, { p:A(c[0], c[1]) }), { d:.2 }); if (!V[k]) return;
      var add_ = cross(c[0], c[1]).filter(ok).map(function(q){ return q[0] * 5 + q[1]; }).filter(function(q){ return !V[q]; }); add_.forEach(function(q){ V[q] = 1; });
      s.play([s.to(sq[k], { stroke:C.red }), add_.map(function(q){ return [s.to(sq[q], { fill:'#5a2320' }), s.to(dg[q], { str:'1', fill:C.gold })]; }), add_.length ? s.count(cn, V.filter(Boolean).length) : null], { d:.26 });
    });
    s.wait(.3);

    var no = s.text('✗ ' + V.filter(Boolean).length + ' 個 1', { p:[AX + 2 * P, 430], size:27, weight:700, fill:C.red }), yes = s.text('✓ 8 個 1', { p:[BX + 2 * P, 430], size:27, weight:700, fill:C.green }), kk = [s.text('讀 a', { p:[590, 210], size:34, weight:700, fill:C.blue }), s.text('寫 b', { p:[590, 268], size:34, weight:700, fill:C.teal })];
    s.beat('正確答案只有 8 個 1。記住：<i>判斷看原本的 a</i>，<b>結果寫到新的 b</b>，兩件事不要混在同一個陣列。');
    s.play([s.fadeOut(cur), s.fadeOut(c3), s.fadeOut(cn), s.dim(bq, 1), s.dim(bt, 1), s.dim(lb, 1), s.dim(kn, .35)], { d:.7 }); s.play([s.write(no), s.write(yes)], { d:.8 }); s.play(s.write(kk), { d:.8, lag:.3, hold:.5 });
  });

  /* ================= 例題 5 encryption：從中心往外一圈一圈填 ================= */
  add('spiral', function(s, C){
    var Z = 'Java is a high-level programming language.', P = 58, c = 3, X = function(j){ return 84 + j * P; }, Y = function(i){ return 62 + i * P; }, sq = {}, put = {}, RC = [C.grey, C.blue, C.gold, C.pink], ch = Z.split('').map(function(x, k){ return s.text(x === ' ' ? '␣' : x, { p:[526 + k * 16.8, 52], size:22, font:'code', weight:600, fill:x === ' ' ? C.dim : C.white }); });
    range(0, 7).forEach(function(i){ range(0, 7).forEach(function(j){ var k = Math.max(Math.abs(i - c), Math.abs(j - c)), r = s.rect({ p:[X(j), Y(i)], w:P - 6, h:P - 6, rx:5, stroke:RC[k], fill:C.panel, sw:2 }); r.k = k; sq[i + ',' + j] = r; }); });
    function ring(k){ return Object.keys(sq).map(function(q){ return sq[q]; }).filter(function(r){ return r.k === k; }); }
    var cen = s.text('空', { p:[X(c), Y(c)], size:20, fill:C.grey }), t0 = s.text('42 個字', { p:[526, 98], size:23, anchor:'start', weight:600, fill:C.yellow }), cap = [['3 × 3 − 1 =  8', '不夠'], ['5 × 5 − 1 = 24', '不夠'], ['7 × 7 − 1 = 48', '夠了']].map(function(x, k){ return [s.text(x[0], { p:[560, 190 + k * 54], size:27, font:'code', anchor:'start', fill:RC[k + 1] }), s.text(x[1], { p:[840, 190 + k * 54], size:24, anchor:'start', weight:600, fill:k === 2 ? C.green : C.grey })]; }), cl = s.code('while (size * size - 1 < s.length()) size += 2;', { p:[526, 370], size:22 });
    s.beat('先決定大小。邊長是<b>奇數</b>才有正中心，中心要留空，所以要找到 <code>size × size − 1</code> 裝得下 42 個字。');
    s.play([s.write(ch), s.fadeIn(t0, { delay:.8 })], { d:.35, lag:.02 }); s.play([s.create(sq['3,3']), s.fadeIn(cen)], { d:.5 }); [1, 2, 3].forEach(function(k){ s.play([s.grow(ring(k)), s.write(cap[k - 1])], { d:.7, hold:.3 }); }); s.play(s.write(cl), { d:1, hold:.3 });

    var dir = [['↑ 往上', 'i--;'], ['→ 往右', 'j++;'], ['↓ 往下', 'i++;'], ['← 往左', 'j--;']].map(function(x, k){ return [s.text(x[0], { p:[560, 190 + k * 50], size:25, anchor:'start', weight:600, fill:C.grey }), s.text(x[1], { p:[730, 190 + k * 50], size:25, font:'code', anchor:'start', fill:C.grey })]; });
    var rk = s.text('第 1 圈　每個方向 2 步', { p:[560, 134], size:26, anchor:'start', weight:700, fill:RC[1] }), cur = s.rect({ p:[X(2), Y(4)], w:P, h:P, rx:7, stroke:C.yellow, sw:4 }), p = 0, blank = [];
    var DI = [-1, 0, 1, 0], DJ = [0, 1, 0, -1];
    function walk(k, d){
      var i = c + k, j = c - k, a, t, cell;
      for (a = 0; a < 4; a++) {
        s.play([s.to(dir[a], { fill:RC[k] }), a ? s.to(dir[a - 1], { fill:C.grey }) : null], { d:.15 });
        for (t = 0; t < 2 * k; t++) {
          cell = [X(j), Y(i)]; put[i + ',' + j] = p < 42 ? Z.charAt(p) : ' ';
          if (p < 42) { var f = s.clone(ch[p]); s.play([s.to(cur, { p:cell }), s.to(f, { p:cell, s:1.25 }), s.dim(ch[p], .22)], { d:d }); f.key = i; put['m' + i + ',' + j] = f; }
          else { var b = s.text('␣', { p:cell, size:26, font:'code', fill:C.dim }); blank.push(b); s.play([s.to(cur, { p:cell }), s.fadeIn(b)], { d:d }); put['m' + i + ',' + j] = b; }
          p++; i += DI[a]; j += DJ[a];
        }
      }
      s.play([s.to(cur, { p:[X(j), Y(i)] }), s.to(dir[3], { fill:C.grey })], { d:d });
    }
    s.beat('第 1 圈從<b>左下角</b>出發，往上、往右、往下、往左<b>各走 2 步</b>，每一步放一個字，走完剛好回到起點。');
    s.play([s.fadeOut(cap), s.fadeOut(cl), s.fadeOut(t0)], { d:.4 }); s.play([s.write(rk), s.fadeIn(dir), s.create(cur)], { d:.6, hold:.2 }); walk(1, .42); s.wait(.2);

    s.beat('第 2 圈的起點再往<b>左下移一格</b>，方向順序完全一樣，只是每個方向變成 4 步。');
    s.play([s.to(cur, { p:[X(1), Y(5)] }), s.retext(rk, '第 2 圈　每個方向 4 步'), s.to(rk, { fill:RC[2] })], { d:.8 }); walk(2, .2); s.wait(.2);

    var rule = s.text('第 k 圈：每個方向 2k 步', { p:[560, 408], size:26, anchor:'start', weight:700, fill:C.yellow });
    s.beat('第 3 圈每個方向 6 步，規律是<b>第 k 圈走 2k 步</b>。42 個字放完後還剩 6 格，全部<b>補空白</b>。');
    s.play([s.to(cur, { p:[X(0), Y(6)] }), s.retext(rk, '第 3 圈　每個方向 6 步'), s.to(rk, { fill:RC[3] })], { d:.8 }); walk(3, .15); s.play([s.write(rule), s.indicate(blank, { k:1.4 })], { d:.9, hold:.3 });

    var band = s.rect({ p:[X(3), Y(0)], w:7 * P + 2, h:P, rx:8, stroke:C.yellow, fill:C.yellow, fo:.12, sw:3 }), out = [], tt = s.text('輸出', { p:[560, 134], size:24, anchor:'start', weight:600, fill:C.grey }); s.under(band, ch[0]);
    s.beat('最後<b>由上往下、一列一列</b>讀出來就是密文。填和印的順序<i>不同</i>，所以要先存進二維陣列。');
    s.play([s.fadeOut([cur, rk, rule]), s.fadeOut(dir), s.dim(ch, 0)], { d:.5 }); s.play([s.fadeIn(tt), s.create(band)], { d:.5 });
    range(0, 7).forEach(function(i){ if (i) s.play(s.to(band, { p:[X(3), Y(i)] }), { d:.3 }); s.play(range(0, 7).map(function(j){ var v = i === c && j === c ? ' ' : put[i + ',' + j], t = s.text(v === ' ' ? '␣' : v, { p:[574 + j * 24, 180 + i * 37], size:27, font:'code', weight:600, fill:v === ' ' ? C.dim : C.white }); out.push(t); return s.fadeIn(t); }), { d:.25, lag:.05 }); }); s.wait(.5);
  });

  /* ================= 例題 6 rotatearray：% 就是繞圈 ================= */
  add('rotate', function(s, C){
    var n = 5, G = 96, col = [C.blue, C.teal, C.green, C.gold, C.pink], X = function(i){ return 150 + i * G; }, a = s.cells([null, null, null, null, null], { x:150, y:120, size:G - 8, gap:8, color:C.dim }), b = s.cells([null, null, null, null, null], { x:150, y:330, size:G - 8, gap:8, color:C.dim }), v = range(0, n).map(function(i){ return s.text(String(i + 1), { p:[X(i), 120], size:40, font:'code', weight:700, fill:col[i] }); });
    var la = s.text('a', { p:[60, 120], size:32, font:'code', weight:700 }), lb = s.text('b', { p:[60, 330], size:32, font:'code', weight:700 }), km = s.text('m = 2', { p:[880, 62], size:32, font:'code', anchor:'start', weight:700, fill:C.yellow }), f1 = s.code('b[i + m] = a[i];', { p:[880, 130], size:27 });
    var fl = range(0, n).map(function(i){ return null; }), ar = [0, 1, 2].map(function(i){ return s.arrow([X(i) + 14, 184], [X(i + 2) - 14, 268], { stroke:col[i], sw:3 }); });
    s.beat('每個元素往右 <b>2 格</b>：索引 <code>i</code> 的數字，放到新陣列的 <code>i + 2</code>。前三個都沒問題。');
    s.play([s.create(a.sq), s.fadeIn(a.idx), s.write(v), s.write(la)], { d:.7 }); s.play([s.create(b.sq), s.fadeIn(b.idx), s.write(lb), s.write(km)], { d:.7 }); s.play(s.write(f1), { d:.7 });
    [0, 1, 2].forEach(function(i){ var c = fl[i] = s.clone(v[i]); s.play([s.create(ar[i]), s.to(c, { p:[X(i + 2), 330] })], { d:.8 }); }); s.wait(.2);

    var gh = [5, 6].map(function(i){ return [s.rect({ p:[X(i), 330], w:G - 8, h:G - 8, rx:5, stroke:C.red, dash:'8 7' }), s.text(String(i), { p:[X(i), 391], size:15, font:'code', fill:C.red })]; }), m1 = [s.text('(3 + 2) % 5 = 0', { p:[880, 200], size:26, font:'code', anchor:'start', fill:col[3], weight:600 }), s.text('(4 + 2) % 5 = 1', { p:[880, 244], size:26, font:'code', anchor:'start', fill:col[4], weight:600 })], f2 = s.code('b[(i + m) % n] = a[i];', { p:[880, 130], size:27 });
    s.beat('後兩個會跑到索引 5 和 6，<u>超出陣列</u>。用 <code>% n</code> 取餘數，等於減掉一整圈，回到 0 和 1。');
    s.play([s.fadeOut(ar), s.fadeIn(gh)], { d:.6 }); s.play([3, 4].map(function(i){ var c = fl[i] = s.clone(v[i]); return s.to(c, { p:[X(i + 2), 330] }); }), { d:.9, hold:.3 }); s.play([s.fadeOut(f1, { d:.4 }), s.write(f2, { delay:.3 })], { d:.8 });
    [3, 4].forEach(function(i, k){ s.play([s.write(m1[k]), s.to(fl[i], { p:[X(i - 3), 330] }, { arc:-PI * .55 })], { d:1.2 }); }); s.play(s.fadeOut(gh), { d:.4, hold:.3 });

    var cx = 340, cy = 240, R = 158, ang = function(i){ return -PI / 2 + i * 2 * PI / n; }, Q = function(i, r){ return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))]; }, rim = s.circle({ p:[cx, cy], R:R, stroke:C.line, sw:3 }), num = s.number(0, function(x){ return String(Math.round(x)); }, { p:[cx, cy - 8], size:46, font:'code', weight:700, fill:C.yellow }), nt = s.text('已轉格數', { p:[cx, cy + 36], size:18, fill:C.grey }), pos = range(0, n); s.under(rim, a.sq[0]);
    function turn(d, e){ s.play(range(0, n).map(function(i){ pos[i]++; return s.to(v[i], { p:Q(pos[i] % n, R) }, { arc:2 * PI / n, e:e }); }), { d:d, e:e }); }
    s.beat('換個角度看：把 5 個格子<b>圍成一圈</b>，尾巴接著開頭，就沒有「超出」這回事，大家一起轉 2 格就好。');
    s.play([s.fadeOut([la, lb]), s.fadeOut(b.sq), s.fadeOut(b.idx), s.fadeOut(fl), s.fadeOut(m1)], { d:.5 });
    s.play(range(0, n).map(function(i){ return [s.to(a.sq[i], { p:Q(i, R), w:74, h:74, rx:37, stroke:C.grey }), s.to(v[i], { p:Q(i, R) }), s.to(a.idx[i], { p:Q(i, R + 58), s:1.3 })]; }), { d:1.4 }); s.play([s.fadeIn(rim), s.fadeIn(num), s.fadeIn(nt)], { d:.5 });
    range(0, 2).forEach(function(k){ turn(.9); s.set(num, { num:k + 1 }); s.wait(.12); }); s.wait(.3);

    var m2 = [s.text('m = 12', { p:[700, 200], size:32, font:'code', anchor:'start', weight:700, fill:C.yellow }), s.text('5 格一圈，轉 2 圈回到原位', { p:[700, 250], size:24, anchor:'start', fill:C.grey }), s.text('12 % 5 = 2', { p:[700, 306], size:32, font:'code', anchor:'start', weight:700, fill:C.teal }), s.text('真正要移動的只有 2 格', { p:[700, 352], size:24, anchor:'start', fill:C.grey })];
    s.beat('<code>m</code> 可以比 <code>n</code> 大。m = 12 時，轉 10 格剛好 2 圈、<b>等於沒轉</b>，只剩 <code>12 % 5 = 2</code> 格。');
    s.play([s.fadeOut(km), s.to(f2, { p:[700, 70] }), s.write(m2[0]), range(0, n).map(function(i){ return s.to(v[i], { p:Q(i, R) }); })], { d:.9 }); pos = range(0, n); s.set(num, { num:0 });
    range(1, 13).forEach(function(k){ turn(k > 10 ? .7 : .3, k > 10 ? 'smooth' : 'linear'); s.set(num, { num:k }); if (k === 5) { s.play(s.indicate(num, { k:1.4, c:C.white }), { d:.4 }); } if (k === 10) { s.play([s.indicate(num, { k:1.4, c:C.white }), s.write(m2[1])], { d:.7 }); } }); s.play(s.write(m2.slice(2)), { d:.8, lag:.3, hold:.4 });

    var W1 = 880, r1 = s.rect({ p:[700, 170], w:W1, h:58, rx:5, fill:C.red, stroke:null }), r2 = s.rect({ p:[262, 340], w:4, h:58, rx:1, fill:C.green, stroke:null }), tx = [s.text('一次搬 1 格，搬 m 次', { p:[260, 116], size:24, anchor:'start', weight:600, fill:C.red }), s.text('n × m = 10⁵ × 10⁹ = 10¹⁴ 步，每秒 10 億步也要 28 小時', { p:[700, 170], size:23, weight:600, fill:'#2a0f0c' }), s.text('直接算出新位置', { p:[260, 286], size:24, anchor:'start', weight:600, fill:C.green }), s.text('只要 n = 10⁵ 步，一瞬間就完成', { p:[290, 340], size:23, anchor:'start', fill:C.white })];
    s.beat('題目的 n 最大 10⁵、m 最大 10⁹：<u>一格一格搬</u>一定超時，<b>一次算出新位置</b>才過得了。');
    s.play([s.fadeOut(m2), s.fadeOut([f2, rim, num, nt]), s.fadeOut(v), s.fadeOut(a.sq), s.fadeOut(a.idx)], { d:.6 }); s.play([s.write(tx[0]), s.fadeIn(r1, { d:.1 }), { acts:[{ m:r1, p:'w', from:4, to:W1 }, { m:r1, p:'p', from:[262, 170], to:[260 + W1 / 2, 170] }], d:1.6 }], { d:.8 }); s.play(s.fadeIn(tx[1]), { d:.5, hold:.3 }); s.play([s.write(tx[2]), s.fadeIn(r2)], { d:.7 }); s.play(s.write(tx[3]), { d:.8, hold:.5 });
  });
})(window.Film);
