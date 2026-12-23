/* =============================================================
   anim.js — 仿 Manim 風格的動畫引擎（純 SVG，不需安裝任何東西）

   場景寫法與 Manim 相近：先建立物件，再用 play() 讓它們動。
     Film.add('名稱', function (s, C) {
       var t = s.text('Hello', { p:[640, 200], size:60 });
       s.beat('這一段的說明文字');          // 每個 beat 是「下一段」會停下來的地方
       s.play(s.write(t));
       s.play(s.to(t, { p:[640, 100], fill:C.yellow }), { d:1.2 });
     });
   頁面放 <div data-film="名稱"></div>，進入該頁時才會建立場景。

   每個屬性都記錄成時間軸上的區段，任何時間點都能直接算出畫面，
   所以可以往前、往後、拖曳與調速。
   ============================================================= */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg', W = 1280, H = 470;
  var C = { bg:'#0b0f14', panel:'#131a22', line:'#2b3440', white:'#eef1f5', grey:'#8d98a5', dim:'#4a5561',
            blue:'#58c4dd', teal:'#5cd0b3', green:'#83c167', yellow:'#ffe066', gold:'#f0ac5f', red:'#fc6255', purple:'#b189c6', pink:'#e48fb3' };
  var FONT = { code:'"JetBrains Mono","Cascadia Mono","SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace',
               math:'"Latin Modern Math","STIX Two Math","Cambria Math",Cambria,"Times New Roman",serif',
               sans:'"Helvetica Neue",-apple-system,"Segoe UI","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif' };

  function smooth(u){ return u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 + u * (6 * u - 15)); }
  var EASE = {
    smooth:smooth, linear:function(u){ return u; },
    out:function(u){ return 1 - Math.pow(1 - u, 3); }, in_:function(u){ return u * u * u; },
    over:function(u){ var c = 1.9, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; }
  };
  function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
  function flat(x, out){ out = out || []; if (Array.isArray(x)) x.forEach(function(y){ flat(y, out); }); else if (x) out.push(x); return out; }
  function rgb(c){ return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, u){ var x = rgb(a), y = rgb(b); return '#' + [0, 1, 2].map(function(i){ var v = Math.round(x[i] + (y[i] - x[i]) * u); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function along(a, b, u, arc){                       /* 沿圓弧移動，arc 是圓心角（弧度） */
    if (!arc) return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], k = 1 / (2 * Math.tan(arc / 2));
    var cx = mx - dy * k, cy = my + dx * k, t = arc * u, c = Math.cos(t), s = Math.sin(t), x = a[0] - cx, y = a[1] - cy;
    return [cx + x * c - y * s, cy + x * s + y * c];
  }
  function lerp(a, b, u, arc){
    if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
    if (Array.isArray(a)) return along(a, b, u, arc);
    if (typeof a === 'string' && a.charAt(0) === '#' && b.charAt(0) === '#') return mix(a, b, u);
    return u < .5 ? a : b;
  }
  function node(tag){ return document.createElementNS(NS, tag); }
  function A(el, k, v){                               /* 只在數值真的改變時才動 DOM */
    var c = el._c || (el._c = {}); v = typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : v;
    if (c[k] === v) return; c[k] = v; if (v === null) el.removeAttribute(k); else el.setAttribute(k, v);
  }
  var ctx;
  function measure(str, size, font, weight){ ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = (weight || 400) + ' ' + size + 'px ' + FONT[font || 'sans']; return ctx.measureText(str).width; }

  /* ---------------- 物件 ---------------- */
  function Mob(s, kind, v){
    this.s = s; this.kind = kind;
    this.v = { p:[0, 0], s:1, sx:1, sy:1, r:0, o:0, draw:1, wr:1 };
    for (var k in v) this.v[k] = v[k];
    this.O = v.O == null ? 1 : v.O; this.init = {}; for (k in this.v) this.init[k] = this.v[k];
    this.now = {}; this.tr = {}; this.kids = null; this.stale = true;
    this.el = node(kind === 'circle' || kind === 'rect' || kind === 'path' || kind === 'text' ? kind : 'g');
    s.root.appendChild(this.el); s.mobs.push(this);
  }
  Mob.prototype.at = function(p, t){
    var T = this.tr[p]; if (!T) return this.init[p];
    for (var i = T.length - 1; i >= 0; i--) {
      var k = T[i]; if (t <= k.t0) continue;                       /* 剛好停在分段點時，下一段還不算開始 */
      return t >= k.t1 ? k.b : lerp(k.a, k.b, k.e((t - k.t0) / (k.t1 - k.t0)), k.arc);
    }
    return this.init[p];
  };
  Mob.prototype.leaves = function(){ return this.kids ? flat(this.kids.map(function(m){ return m.leaves(); })) : [this]; };
  Mob.prototype.pos = function(){ return this.v.p; };
  Mob.prototype.render = function(t){
    var n = this.now, dirty = this.stale, k, x;
    for (k in this.tr) { x = this.at(k, t); if (Array.isArray(x) ? !n[k] || n[k][0] !== x[0] || n[k][1] !== x[1] : n[k] !== x) { n[k] = x; dirty = true; } }
    if (this.stale) for (k in this.init) if (!(k in this.tr)) n[k] = this.init[k];
    if (!dirty) return; this.stale = false;
    if (n.o <= .002) { A(this.el, 'display', 'none'); return; }
    A(this.el, 'display', null); A(this.el, 'opacity', n.o >= .999 ? null : n.o);
    var tf = 'translate(' + n.p[0].toFixed(2) + ' ' + n.p[1].toFixed(2) + ')' + (n.r ? ' rotate(' + n.r.toFixed(2) + ')' : '') +
             (n.s * n.sx !== 1 || n.s * n.sy !== 1 ? ' scale(' + (n.s * n.sx).toFixed(4) + ' ' + (n.s * n.sy).toFixed(4) + ')' : '');
    A(this.el, 'transform', tf);
    if (PAINT[this.kind]) PAINT[this.kind](this.el, n, this);
  };
  function paint(el, n){
    var d = n.draw;
    A(el, 'fill', n.fill || 'none'); A(el, 'fill-opacity', (n.fo == null ? 1 : n.fo) * clamp((d - .45) / .55, 0, 1));
    A(el, 'stroke', n.stroke || 'none'); A(el, 'stroke-width', n.sw || 2.5); A(el, 'stroke-linecap', 'round'); A(el, 'stroke-linejoin', 'round');
    if (d < .999) { A(el, 'pathLength', 1); A(el, 'stroke-dasharray', Math.max(d, .0001).toFixed(4) + ' 2'); }
    else { A(el, 'pathLength', null); A(el, 'stroke-dasharray', n.dash || null); }
  }
  function tip(x, y, ang, z){ return 'M' + x + ' ' + y + 'L' + (x - z * Math.cos(ang - .42)) + ' ' + (y - z * Math.sin(ang - .42)) + 'L' + (x - z * Math.cos(ang + .42)) + ' ' + (y - z * Math.sin(ang + .42)) + 'Z'; }
  var PAINT = {
    rect:function(el, n){ A(el, 'x', -n.w / 2); A(el, 'y', -n.h / 2); A(el, 'width', Math.max(0, n.w)); A(el, 'height', Math.max(0, n.h)); A(el, 'rx', n.rx || 0); paint(el, n); },
    circle:function(el, n){ A(el, 'r', Math.max(0, n.R)); paint(el, n); },
    path:function(el, n){ A(el, 'd', n.d); paint(el, n); },
    line:function(el, n){                             /* 線段或箭頭；bend 是中點往左側偏移的距離 */
      if (!el._l) { el._l = el.appendChild(node('path')); el._t = el.appendChild(node('path')); }
      var a = n.a, b = n.b, d = n.draw, len = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1, z = Math.min(n.tip || 0, len * .5);
      var q = [(a[0] + b[0]) / 2 + (b[1] - a[1]) / len * (n.bend || 0), (a[1] + b[1]) / 2 - (b[0] - a[0]) / len * (n.bend || 0)];
      function at(u){ var w = 1 - u; return [w * w * a[0] + 2 * w * u * q[0] + u * u * b[0], w * w * a[1] + 2 * w * u * q[1] + u * u * b[1]]; }
      var e = at(d), h = at(Math.max(0, d - .02)), ang = Math.atan2(e[1] - h[1], e[0] - h[0]), path = 'M' + a[0] + ' ' + a[1], i, m = n.bend ? 18 : 1, back = z ? z * .8 : 0;
      for (i = 1; i <= m; i++) { var c = at(d * i / m); if (i === m) c = [c[0] - back * Math.cos(ang), c[1] - back * Math.sin(ang)]; path += 'L' + c[0].toFixed(2) + ' ' + c[1].toFixed(2); }
      A(el._l, 'd', path); A(el._l, 'fill', 'none'); A(el._l, 'stroke', n.stroke); A(el._l, 'stroke-width', n.sw || 2.5); A(el._l, 'stroke-linecap', z ? 'butt' : 'round'); A(el._l, 'stroke-dasharray', n.dash || null);
      A(el._t, 'd', z && d > .03 ? tip(e[0], e[1], ang, z) : 'M0 0'); A(el._t, 'fill', n.stroke);
    },
    text:function(el, n, m){
      var str = n.num != null ? m.fmt(n.num) : n.str;
      if (m._s !== str) {
        m._s = str; el.textContent = ''; m.units = [];
        var segs = n.num == null && m.segs && str === m.init.str ? m.segs : [[str]];
        segs.forEach(function(sg){ Array.from(sg[0]).forEach(function(ch){ var t = el.appendChild(node('tspan')); t.textContent = ch; if (sg[1]) t.setAttribute('class', sg[1]); if (sg[2]) { t.setAttribute('fill', sg[2]); t._f = sg[2]; } m.units.push(t); }); });
        A(el, 'style', 'white-space:pre;font:' + (n.weight || 400) + ' ' + n.size + 'px ' + FONT[n.font] + (n.italic ? ';font-style:italic' : ''));
        A(el, 'text-anchor', n.anchor || 'middle');
      }
      A(el, 'y', n.size * .35); A(el, 'x', 0); A(el, 'fill', n.fill);
      var u = n.wr, N = m.units.length, w = N > 1 ? .4 : 1;
      if (u >= .999) { if (m._w) { m.units.forEach(function(t){ A(t, 'stroke', null); A(t, 'stroke-width', null); A(t, 'fill-opacity', null); A(t, 'stroke-dasharray', null); }); m._w = 0; } return; }
      m._w = 1;
      m.units.forEach(function(t, i){                 /* 先描邊、再填色，一個字接一個字 */
        var x = clamp((u - (N > 1 ? i / (N - 1) * (1 - w) : 0)) / w, 0, 1), L = n.size * 3.2;
        A(t, 'stroke', x >= 1 || x <= 0 ? null : t._f || n.fill); A(t, 'stroke-width', n.size * .028);
        A(t, 'stroke-dasharray', x >= 1 || x <= 0 ? null : (L * Math.min(1, x * 1.6)).toFixed(1) + ' ' + L); A(t, 'fill-opacity', clamp((x - .45) / .55, 0, 1));
      });
    },
    custom:function(el, n, m){ m.fn(el, n, A, node); }
  };

  /* ---------------- 場景 ---------------- */
  function Scene(){
    this.svg = node('svg'); A(this.svg, 'viewBox', '0 0 ' + W + ' ' + H); A(this.svg, 'class', 'film-svg'); A(this.svg, 'data-codetheme', 'vscode');
    this.root = this.svg.appendChild(node('g')); this.mobs = []; this.t = 0; this.beats = [];
    this.cam = new Mob(this, 'g', { o:1 }); this.root = this.cam.el;       /* 所有東西都在鏡頭裡，移動 cam 就是運鏡 */
  }
  var S = Scene.prototype;
  S.measure = measure;
  S.beat = function(cap){ this.beats.push({ t0:this.t, cap:cap }); return this; };
  S.wait = function(d){ this.t += d; return this; };
  S.track = function(m, p, to, t0, t1, e, arc, from){
    var a = from === undefined ? m.v[p] : from; if (a === undefined) a = to;
    (m.tr[p] || (m.tr[p] = [])).push({ t0:t0, t1:t1, a:a, b:to, e:EASE[e] || smooth, arc:arc }); m.v[p] = to;
  };
  /* anims 可以是巢狀陣列；lag 讓它們依序錯開 */
  S.play = function(anims, o){
    o = o || {}; var self = this, d = o.d || 1, end = 0;
    flat(anims).forEach(function(an, i){
      var off = (an.delay || 0) + i * (o.lag || 0), dd = an.d || d;
      an.acts.forEach(function(x){ self.track(x.m, x.p, x.to, self.t + off + (x.u0 || 0) * dd, self.t + off + (x.u1 == null ? 1 : x.u1) * dd, x.e || an.e || o.e, x.arc, x.from); });
      end = Math.max(end, off + dd);
    });
    this.t += end + (o.hold || 0); return this;
  };
  function anim(acts, o){ o = o || {}; return { acts:acts, d:o.d, delay:o.delay, e:o.e }; }

  /* 物件建立（預設看不見，等 play 出場；加 on:true 則一開始就在畫面上） */
  function make(s, kind, v, o){ o = o || {}; for (var k in o) if (o[k] !== undefined) v[k] = o[k]; if (v.on) v.o = v.O == null ? 1 : v.O; return new Mob(s, kind, v); }
  S.text = function(str, o){ var segs = null; if (Array.isArray(str)) { segs = str; str = segs.map(function(x){ return x[0]; }).join(''); } var m = make(this, 'text', { str:str, size:26, font:'sans', fill:C.white }, o); m.segs = segs; return m; };
  S.code = function(str, o){ o = o || {}; o.font = 'code'; if (o.anchor == null) o.anchor = 'start'; return this.text(o.plain ? str : hl(str), o); };
  S.number = function(x, fmt, o){ var m = this.text('', o); m.fmt = fmt || function(n){ return String(Math.round(n)); }; m.v.num = m.init.num = x; return m; };
  S.rect = function(o){ return make(this, 'rect', { w:100, h:60, rx:4, stroke:C.white }, o); };
  S.circle = function(o){ return make(this, 'circle', { R:40, stroke:C.white }, o); };
  S.dot = function(o){ return make(this, 'circle', { R:7, fill:C.white, stroke:null }, o); };
  S.path = function(d, o){ return make(this, 'path', { d:d, stroke:C.white }, o); };
  S.line = function(a, b, o){ return make(this, 'line', { a:a, b:b, stroke:C.white, bend:0 }, o); };
  S.arrow = function(a, b, o){ o = o || {}; if (o.tip == null) o.tip = 15; return this.line(a, b, o); };
  S.custom = function(v, fn, o){ var m = make(this, 'custom', v, o); m.fn = fn; return m; };
  S.brace = function(x0, x1, y, o){                   /* 水平大括號，尖端朝下；up:true 朝上 */
    o = o || {}; var w = x1 - x0, k = o.up ? -1 : 1, q = Math.min(14, w / 4), h = 12 * k;
    return this.path('M0 0 Q0 ' + h + ' ' + q + ' ' + h + ' L' + (w / 2 - q) + ' ' + h + ' Q' + w / 2 + ' ' + h + ' ' + w / 2 + ' ' + 2 * h + ' Q' + w / 2 + ' ' + h + ' ' + (w / 2 + q) + ' ' + h + ' L' + (w - q) + ' ' + h + ' Q' + w + ' ' + h + ' ' + w + ' 0', Object.assign({ p:[x0, y], stroke:C.grey }, o));
  };
  S.vbrace = function(y0, y1, x, o){                  /* 垂直大括號，尖端朝左 */
    return this.brace(0, y1 - y0, 0, Object.assign({ p:[x, y0], r:90 }, o));
  };
  S.group = function(list, o){ var g = make(this, 'g', { o:1 }, o); g.kids = flat(list); g.kids.forEach(function(m){ g.el.appendChild(m.el); }); return g; };
  S.under = function(m, ref){ ref.el.parentNode.insertBefore(m.el, ref.el); return m; };          /* 把 m 疊到 ref 的下面 */
  S.clone = function(m, o){ var v = {}, k; for (k in m.v) v[k] = m.v[k]; v.O = m.O; var c = make(this, m.kind, v, o), op = c.v.o; c.v.o = c.init.o = 0; this.track(c, 'o', op, this.t, this.t); c.segs = m.segs; c.fmt = m.fmt; c.fn = m.fn; if (m.segs) c.init.str = m.init.str; return c; };
  /* 一排陣列格子：sq 方格、val 數值、idx 索引 */
  S.cells = function(vals, o){
    var s = this, z = o.size || 64, g = o.gap == null ? 6 : o.gap, x0 = o.x, y = o.y, r = { sq:[], val:[], idx:[], size:z, at:function(i){ return [x0 + i * (z + g), y]; } };
    vals.forEach(function(v, i){
      r.sq.push(s.rect({ p:r.at(i), w:z, h:z, rx:5, stroke:o.color || C.blue, fill:C.panel }));
      if (v !== null) r.val.push(s.text(String(v), { p:r.at(i), size:o.font || z * .42, font:'code', weight:600 }));
      if (o.idx !== false) r.idx.push(s.text(String(i), { p:[r.at(i)[0], y + z / 2 + 17], size:15, font:'code', fill:C.grey }));
    });
    r.all = [r.sq, r.val, r.idx]; return r;
  };
  S.axis = function(o){                               /* 數線 */
    var s = this, k = o.w / (o.max - o.min), X = function(v){ return o.x + (v - o.min) * k; }, m = [s.line([o.x - 14, o.y], [o.x + o.w + 14, o.y], { stroke:o.color || C.grey, sw:2 })], v;
    for (v = o.min; v <= o.max + 1e-9; v += o.step) m.push(s.line([X(v), o.y - 6], [X(v), o.y + 6], { stroke:o.color || C.grey, sw:2 }));
    (o.labels || []).forEach(function(l){ m.push(s.text(String(l), { p:[X(l), o.y + 24], size:16, font:'code', fill:C.grey })); });
    return { m:m, X:X };
  };
  S.row = function(parts, o){                         /* 由左到右排好一列文字 */
    var s = this, gap = o.gap || 0, total = 0, out = [];
    parts.forEach(function(p){ var q = Array.isArray(p) ? p : [p]; q.w = measure(q[0], o.size, o.font, o.weight); total += q.w + gap; out.push(q); }); total -= gap;
    var x = o.anchor === 'start' ? o.x : o.x - total / 2;
    return out.map(function(q){ var m = s.text(q[0], { p:[x + q.w / 2, o.y], size:o.size, font:o.font, weight:o.weight, fill:q[1] || o.fill || C.white }); m.wd = q.w; x += q.w + gap; return m; });
  };

  /* 動作 */
  S.to = function(m, props, o){ return flat(m).map(function(x){ return anim(Object.keys(props).map(function(p){ return { m:x, p:p, to:props[p], arc:o && o.arc }; }), o); }); };
  S.by = function(m, dx, dy, o){ return flat(m).map(function(x){ return anim([{ m:x, p:'p', to:[x.v.p[0] + dx, x.v.p[1] + dy], arc:o && o.arc }], o); }); };
  S.set = function(m, props){ var s = this; flat(m).forEach(function(x){ for (var k in props) s.track(x, k, props[k], s.t, s.t); }); return this; };
  S.fadeIn = function(m, o){
    o = o || {}; return flat(m).map(function(x){
      var a = x.leaves().map(function(l){ return { m:l, p:'o', to:l.O }; });
      if (o.from) { var to = x.v.p; a.push({ m:x, p:'p', from:[to[0] + o.from[0], to[1] + o.from[1]], to:to, e:'out' }); }
      return anim(a, o);
    });
  };
  S.fadeOut = function(m, o){
    o = o || {}; return flat(m).map(function(x){
      var a = x.leaves().map(function(l){ return { m:l, p:'o', to:0 }; });
      if (o.to) a.push({ m:x, p:'p', to:[x.v.p[0] + o.to[0], x.v.p[1] + o.to[1]] });
      return anim(a, o);
    });
  };
  S.dim = function(m, k, o){ return flat(m).map(function(x){ return anim(x.leaves().map(function(l){ return { m:l, p:'o', to:k }; }), o); }); };
  S.create = function(m, o){ return flat(m).map(function(x){ return anim(flat(x.leaves().map(function(l){ return l.kind === 'text' ? wr(l) : [{ m:l, p:'o', to:l.O, u1:0 }, { m:l, p:'draw', from:0, to:1 }]; })), o); }); };
  function wr(l){ return [{ m:l, p:'o', to:l.O, u1:0 }, { m:l, p:'wr', from:0, to:1, e:'linear' }]; }
  S.write = S.create;
  S.grow = function(m, o){ return flat(m).map(function(x){ return anim(x.leaves().map(function(l){ return { m:l, p:'o', to:l.O, u1:.3 }; }).concat([{ m:x, p:'s', from:.2, to:x.v.s, e:'over' }]), o); }); };
  S.shrink = function(m, o){ return flat(m).map(function(x){ return anim(x.leaves().map(function(l){ return { m:l, p:'o', to:0, u0:.5 }; }).concat([{ m:x, p:'s', to:.2 }, { m:x, p:'s', to:1, u0:1 }]), o); }); };
  S.indicate = function(m, o){                        /* 放大一下並閃過強調色 */
    o = o || {}; return flat(m).map(function(x){
      var z = x.v.s, k = x.kind === 'text' || x.v.fill && !x.v.stroke ? 'fill' : 'stroke', c0 = x.v[k], c = o.c || C.yellow, a = [{ m:x, p:'s', to:z * (o.k || 1.25), u1:.5 }, { m:x, p:'s', to:z, u0:.5 }];
      if (c0 && c0.charAt(0) === '#' && !x.kids) a.push({ m:x, p:k, to:c, u1:.5 }, { m:x, p:k, to:c0, u0:.5 });
      return anim(a, o);
    });
  };
  S.around = function(x, y, w, h, o){                 /* 畫一個框圈起來再淡出 */
    o = o || {}; var r = this.rect({ p:[x, y], w:w, h:h, rx:8, stroke:o.c || C.yellow, sw:3 });
    return anim([{ m:r, p:'o', to:1, u1:0 }, { m:r, p:'draw', from:0, to:1, u1:.5 }, { m:r, p:'o', to:0, u0:.8 }], { d:o.d || 1.4, delay:o.delay });
  };
  S.count = function(m, to, o){ return anim([{ m:m, p:'num', to:to }], o); };
  S.retext = function(m, str, o){ return anim([{ m:m, p:'o', to:0, u1:.45 }, { m:m, p:'str', to:str, u0:.45, u1:.45 }, { m:m, p:'o', to:m.O, u0:.55 }], o); };
  S.swap = function(a, b, o){ var pa = a.v.p, pb = b.v.p, arc = o && o.arc || Math.PI * .75; return [anim([{ m:a, p:'p', to:pb, arc:arc }], o), anim([{ m:b, p:'p', to:pa, arc:arc }], o)]; };

  function hl(str){                                   /* 借用投影片的 Java 上色 */
    var d = document.createElement('div'), out = []; d.innerHTML = global.Deck.hlLine(str, { block:false });
    Array.prototype.forEach.call(d.childNodes, function(n){ out.push([n.textContent, n.className || '']); });
    return out.length ? out : [[str]];
  }
  S.render = function(t){ for (var i = 0; i < this.mobs.length; i++) this.mobs[i].render(t); };

  /* ---------------- 播放介面 ---------------- */
  var defs = {}, films = [];
  function rate(){ return { slow:.55, mid:1, fast:1.7 }[global.Deck.speed()] || 1; }
  function Film(host){
    var self = this; this.host = host; this.name = host.dataset.film; this.t = 0; this.goal = null; this.raf = 0;
    var s = this.scene = new Scene(); defs[this.name](s, C);
    this.total = s.t; s.beats.forEach(function(b, i){ b.t1 = i + 1 < s.beats.length ? s.beats[i + 1].t0 : s.t; });
    host.innerHTML = '<div class="film-stage"></div><div class="film-cap" aria-live="polite"></div>' +
      '<div class="ctrl film-ctl"><button class="btn sm" data-a="reset">↺ 從頭</button><button class="btn sm" data-a="again">↻ 重播這段</button>' +
      '<button class="btn sm" data-a="prev">◀ 上一段</button><button class="btn pri sm" data-a="next">下一段 ▶</button><button class="btn sm" data-a="all"></button>' +
      '<span class="film-seek"><input type="range" class="seek" min="0" step="0.01" aria-label="進度"><span class="film-ticks"></span></span><span class="step-count" data-cnt></span>' +
      '<span class="spd">速度<button data-s="slow">慢</button><button data-s="mid">中</button><button data-s="fast">快</button></span></div>';
    host.querySelector('.film-stage').appendChild(s.svg);
    this.cap = host.querySelector('.film-cap'); this.seek = host.querySelector('.seek'); this.seek.max = this.total;
    host.querySelector('.film-ticks').innerHTML = s.beats.slice(1).map(function(b){ return '<i style="left:' + (b.t0 / s.t * 100).toFixed(2) + '%"></i>'; }).join('');
    host.addEventListener('click', function(e){ var b = e.target.closest('button[data-a]'); if (b) self[b.dataset.a](); });
    this.seek.addEventListener('input', function(){ self.stop(); self.t = +self.seek.value; self.draw(); });
    this.draw(); films.push(this); global.Deck.markSpeed();
  }
  Film.prototype = {
    beatAt:function(){ var B = this.scene.beats, i = 0; while (i + 1 < B.length && this.t > B[i].t1 + 1e-6) i++; return i; },
    draw:function(){
      this.scene.render(this.t);
      var i = this.beatAt(), B = this.scene.beats, run = !!this.goal;
      if (this._b !== i) { this._b = i; this.cap.innerHTML = '<span>' + B[i].cap + '</span>'; }
      this.seek.value = this.t;
      this.host.querySelector('[data-cnt]').textContent = (this.t <= 0 ? 0 : i + 1) + ' / ' + B.length;
      this.btn('all').textContent = this.auto ? '❚❚ 暫停' : '▶ 連續播放';
      this.btn('reset').disabled = this.btn('prev').disabled = this.btn('again').disabled = this.t <= 0;
      this.btn('next').disabled = !run && this.t >= this.total - 1e-6;
    },
    btn:function(a){ return this.host.querySelector('[data-a=' + a + ']'); },
    stop:function(){ if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.goal = null; this.auto = false; this.hold = 0; },
    run:function(goal){
      var self = this, last = null; this.goal = goal;
      if (this.raf) cancelAnimationFrame(this.raf);
      function frame(ts){
        var dt = last == null ? 0 : Math.min((ts - last) / 1000, .1) * rate(); last = ts;
        if (self.hold > 0) { self.hold -= dt; self.raf = requestAnimationFrame(frame); return; }
        self.t = Math.min(self.t + dt, self.goal);
        if (self.t >= self.goal - 1e-6) {
          self.t = self.goal; var i = self.beatAt(), B = self.scene.beats;
          if (self.auto && i + 1 < B.length) { self.goal = B[i + 1].t1; self.hold = 1 + B[i].cap.replace(/<[^>]+>/g, '').length * .05; }   /* 連播時留時間讀字幕 */
          else { self.stop(); self.draw(); return; }
        }
        self.draw(); self.raf = requestAnimationFrame(frame);
      }
      this.raf = requestAnimationFrame(frame); this.draw();
    },
    next:function(){
      if (this.goal && !this.auto) { var g = this.goal; this.stop(); this.t = g; this.draw(); return; }                              /* 播到一半再按：直接到這段結尾 */
      this.stop(); var B = this.scene.beats, i = this.beatAt(); if (this.t >= B[i].t1 - 1e-6 && i + 1 < B.length) i++;
      if (this.t < B[i].t1) this.run(B[i].t1);
    },
    prev:function(){ this.stop(); this.t = this.scene.beats[this.beatAt()].t0; this.draw(); },
    again:function(){ this.stop(); var b = this.scene.beats[this.beatAt()]; this.t = b.t0; this.run(b.t1); },
    reset:function(){ this.stop(); this.t = 0; this.draw(); },
    all:function(){ if (this.auto) { this.stop(); this.draw(); return; } this.stop(); if (this.t >= this.total - 1e-6) this.t = 0; var B = this.scene.beats, i = this.beatAt(); if (this.t >= B[i].t1 - 1e-6 && i + 1 < B.length) i++; this.auto = true; this.run(B[i].t1); },
    jump:function(i, end){ this.stop(); this.t = end === false ? this.scene.beats[i].t0 : this.scene.beats[i].t1; this.draw(); }
  };
  function build(host){
    if (host._film) return host._film;
    try { return host._film = new Film(host); }
    catch (e) { host.innerHTML = '<p class="film-err">動畫無法載入：' + (e.message || e) + '</p>'; if (global.console) console.error(e); return null; }
  }
  document.addEventListener('slide:enter', function(e){
    var host = e.detail.el.querySelector('[data-film]');
    films.forEach(function(f){ if (f.host !== host && f.goal) { f.stop(); f.draw(); } });
    document.body.classList.toggle('film-on', !!host);
    if (!host) return;
    var f = build(host), calm = global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (f && f.t === 0 && !f.seen && !calm) { f.seen = true; f.next(); }                                                              /* 第一次進來先自動播第一段 */
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== ' ' || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) return;
    var h = document.querySelector('.slide.is-active [data-film]'); if (h && h._film) { e.preventDefault(); h._film.next(); }
  });

  global.Film = { add:function(name, fn){ defs[name] = fn; }, defs:defs, films:films, build:build, C:C, W:W, H:H };
})(window);
