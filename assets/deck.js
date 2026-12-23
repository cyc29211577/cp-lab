/* ===========================================================
   計算機程式設計 — 簡報引擎
   翻頁 / Java 語法上色 / VS Code ⇄ Eclipse 主題 / 逐步執行追蹤
   =========================================================== */
(function (global) {
  'use strict';

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- localStorage（可能被擋掉，一律包起來） ---------- */
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsSet(k,v){ try { localStorage.setItem(k,v); } catch(e){} }

  /* =========================================================
     Java 語法上色
     ========================================================= */
  var KW_CTL = ['if','else','for','while','do','switch','case','default','break',
                'continue','return','try','catch','finally','throw','throws'];
  var KW = ['public','private','protected','static','final','abstract','class','interface',
            'enum','extends','implements','new','this','super','import','package','void',
            'int','double','float','long','short','byte','char','boolean','true','false',
            'null','instanceof','synchronized','volatile','transient','native','strictfp'];
  var TYPES = ['String','Scanner','Math','System','Integer','Double','Long','Boolean',
               'Character','Arrays','Object','Exception','StringBuilder','ArrayList','Random',
               'InputMismatchException','StringIndexOutOfBoundsException',
               'ArrayIndexOutOfBoundsException','ArithmeticException','NullPointerException'];

  function esc(s){
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  /* 把一行 Java 原始碼轉成帶 span 的 HTML（支援跨行註解狀態） */
  function hlLine(line, state){
    var out = '', i = 0, n = line.length;
    state = state || { block:false };

    function peek(k){ return line.charAt(i+(k||0)); }

    while (i < n) {
      /* 續行的區塊註解 */
      if (state.block) {
        var end = line.indexOf('*/', i);
        if (end === -1) { out += '<span class="tk-cm">' + esc(line.slice(i)) + '</span>'; i = n; }
        else { out += '<span class="tk-cm">' + esc(line.slice(i, end+2)) + '</span>'; i = end+2; state.block = false; }
        continue;
      }
      var c = peek(), c2 = peek(1);

      /* 行註解 */
      if (c === '/' && c2 === '/') {
        out += '<span class="tk-cm">' + esc(line.slice(i)) + '</span>'; break;
      }
      /* 區塊註解開始 */
      if (c === '/' && c2 === '*') {
        var e2 = line.indexOf('*/', i+2);
        if (e2 === -1) { out += '<span class="tk-cm">' + esc(line.slice(i)) + '</span>'; i = n; state.block = true; }
        else { out += '<span class="tk-cm">' + esc(line.slice(i, e2+2)) + '</span>'; i = e2+2; }
        continue;
      }
      /* 字串 */
      if (c === '"') {
        var j = i+1;
        while (j < n) { if (line.charAt(j) === '\\') { j += 2; continue; } if (line.charAt(j) === '"') { j++; break; } j++; }
        out += '<span class="tk-st">' + esc(line.slice(i, j)) + '</span>'; i = j; continue;
      }
      /* 字元 */
      if (c === "'") {
        var k = i+1;
        while (k < n) { if (line.charAt(k) === '\\') { k += 2; continue; } if (line.charAt(k) === "'") { k++; break; } k++; }
        out += '<span class="tk-ch">' + esc(line.slice(i, k)) + '</span>'; i = k; continue;
      }
      /* 數字 */
      if (/[0-9]/.test(c)) {
        var m = line.slice(i).match(/^[0-9][0-9_.]*(e-?[0-9]+)?[dDfFlL]?/);
        var t = m ? m[0] : c;
        out += '<span class="tk-nu">' + esc(t) + '</span>'; i += t.length; continue;
      }
      /* 註記 */
      if (c === '@' && /[A-Za-z]/.test(c2)) {
        var ma = line.slice(i).match(/^@[A-Za-z_$][\w$]*/);
        out += '<span class="tk-an">' + esc(ma[0]) + '</span>'; i += ma[0].length; continue;
      }
      /* 識別字 */
      if (/[A-Za-z_$一-鿿]/.test(c)) {
        var mi = line.slice(i).match(/^[A-Za-z_$一-鿿][\w$一-鿿]*/);
        var w = mi[0], cls;
        var after = line.slice(i + w.length).match(/^\s*\(/);
        if (KW_CTL.indexOf(w) >= 0)      cls = 'tk-ctl';
        else if (KW.indexOf(w) >= 0)     cls = 'tk-kw';
        else if (TYPES.indexOf(w) >= 0)  cls = 'tk-ty';
        else if (after)                  cls = 'tk-fn';
        else if (/^[A-Z]/.test(w))       cls = 'tk-ty';
        else                             cls = 'tk-va';
        out += '<span class="' + cls + '">' + esc(w) + '</span>'; i += w.length; continue;
      }
      /* 運算子 */
      if ('+-*/%=<>!&|^~?:'.indexOf(c) >= 0) {
        var mo = line.slice(i).match(/^[+\-*/%=<>!&|^~?:]+/);
        out += '<span class="tk-op">' + esc(mo[0]) + '</span>'; i += mo[0].length; continue;
      }
      /* 其他符號 */
      out += '<span class="tk-pn">' + esc(c) + '</span>'; i++;
    }
    return out;
  }

  /* 整段原始碼 → 以 .ln 包好每一行 */
  function hl(src){
    var lines = String(src).replace(/\t/g, '    ').split('\n');
    while (lines.length && lines[0].trim() === '') lines.shift();
    while (lines.length && lines[lines.length-1].trim() === '') lines.pop();
    /* 去掉共同縮排 */
    var ind = 1e9;
    lines.forEach(function(l){ if (l.trim()) ind = Math.min(ind, l.match(/^ */)[0].length); });
    if (ind === 1e9) ind = 0;
    var st = { block:false };
    /* .ln 是 block，若再留換行字元會在 <pre> 裡變成雙倍行距，所以直接相接 */
    return lines.map(function(l){
      return '<span class="ln">' + (hlLine(l.slice(ind), st) || '&nbsp;') + '</span>';
    }).join('');
  }

  /* 把頁面上所有 .code pre 上色 */
  function highlightAll(root){
    $$('.code pre', root).forEach(function(pre){
      if (pre.dataset.done) return;
      pre.innerHTML = hl(pre.textContent);
      pre.dataset.done = '1';
    });
  }

  /* 建立一個程式碼區塊的 HTML 字串 */
  function codeBlock(src, opt){
    opt = opt || {};
    var bar = opt.file
      ? '<div class="bar"><span class="dot"></span><span class="name">' + esc(opt.file) + '</span>' +
        (opt.right ? '<span class="right">' + esc(opt.right) + '</span>' : '') + '</div>'
      : '';
    return '<div class="code ' + (opt.cls || '') + '">' + bar +
           '<pre data-done="1">' + hl(src) + '</pre></div>';
  }

  /* =========================================================
     主題切換
     ========================================================= */
  function setTheme(t){
    document.documentElement.setAttribute('data-codetheme', t);
    lsSet('cp-codetheme', t);
    $$('#themeToggle button').forEach(function(b){
      b.classList.toggle('on', b.dataset.theme === t);
    });
  }
  function initTheme(){
    var saved = lsGet('cp-codetheme') || 'vscode';
    var el = document.createElement('div');
    el.id = 'themeToggle';
    el.innerHTML =
      '<button data-theme="vscode" title="程式碼用 VS Code 深色顯示"><span class="sw" style="background:#1e1e1e"></span>VS&nbsp;Code&nbsp;深色</button>' +
      '<button data-theme="eclipse" title="程式碼用 Eclipse 淺色顯示"><span class="sw" style="background:#ffffff"></span>Eclipse&nbsp;淺色</button>';
    document.body.appendChild(el);
    el.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (b) setTheme(b.dataset.theme);
    });
    setTheme(saved);
  }

  /* =========================================================
     播放控制（全站共用）：重設、上一步、下一步、自動播放、拖曳進度、速度
     ========================================================= */
  var SPEED = { slow:3000, mid:1800, fast:900 };      /* 每一步停留的毫秒數 */
  var players = [];
  function speedName(){ var v = lsGet('cp-speed'); return SPEED.hasOwnProperty(v) ? v : 'mid'; }
  function stepMs(rate){ return SPEED[speedName()] * (rate || 1); }
  function markSpeed(){ $$('.spd button').forEach(function(b){ b.classList.toggle('on', b.dataset.s === speedName()); }); }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.spd button'); if (!b) return;
    lsSet('cp-speed', b.dataset.s); markSpeed();
  });

  /* host 會被填入整排按鈕。
     o.len()   總步數        o.draw(k)  畫出第 k 步（k 從 start 開始，預設 -1 表示尚未執行）
     o.rate    速度倍率      o.jump     { label, next(k) } 一次跳多步
     o.compact 不顯示進度條  o.playLabel */
  function player(host, o){
    var lo = o.start == null ? -1 : o.start, k = lo, timer = null, seek;
    host.classList.add('ctrl', 'player');
    host.innerHTML =
      '<button class="btn sm" data-a="reset">↺ 重設</button>' +
      '<button class="btn sm" data-a="prev">◀ 上一步</button>' +
      '<button class="btn pri sm" data-a="next">下一步 ▶</button>' +
      (o.jump ? '<button class="btn sm" data-a="jump"></button>' : '') +
      '<button class="btn sm" data-a="play"></button>' +
      (o.compact ? '' : '<input type="range" class="seek" data-a="seek" step="1" aria-label="進度">') +
      '<span class="step-count" data-cnt></span>' +
      '<span class="spd">速度<button data-s="slow">慢</button><button data-s="mid">中</button><button data-s="fast">快</button></span>';
    function q(a){ return host.querySelector('[data-a=' + a + ']'); }
    seek = q('seek');
    function last(){ return o.len() - 1; }
    function draw(){
      if (k > last()) k = last();
      o.draw(k);
      q('prev').disabled = q('reset').disabled = k <= lo;
      q('next').disabled = k >= last();
      if (o.jump) { q('jump').disabled = k >= last(); q('jump').textContent = (typeof o.jump.label === 'function' ? o.jump.label() : o.jump.label) + ' ⏭'; }
      if (seek) { seek.min = lo; seek.max = last(); seek.value = k; }
      host.querySelector('[data-cnt]').textContent = (k - lo) + ' / ' + (last() - lo);
    }
    function label(){ q('play').textContent = timer ? '❚❚ 暫停' : (o.playLabel || '▶ 自動播放'); }
    function stop(){ if (timer) { clearTimeout(timer); timer = null; } label(); }
    function tick(){
      if (k >= last()) { stop(); return; }
      k++; draw();
      if (k >= last()) { stop(); return; }
      timer = setTimeout(tick, stepMs(o.rate));
    }
    host.addEventListener('click', function(e){
      var b = e.target.closest('button[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'play') { if (timer) { stop(); return; } if (k >= last()) k = lo; timer = 1; tick(); label(); return; }
      stop();
      if (a === 'next' && k < last()) k++;
      if (a === 'prev' && k > lo) k--;
      if (a === 'reset') k = lo;
      if (a === 'jump') k = Math.min(last(), Math.max(k + 1, o.jump.next(k)));
      draw();
    });
    if (seek) seek.addEventListener('input', function(){ stop(); k = +seek.value; draw(); });
    var api = { host:host, stop:stop, draw:draw, reset:function(){ stop(); k = lo; draw(); }, get k(){ return k; }, set k(v){ k = v; } };
    players.push(api); label(); markSpeed();
    return api;
  }

  /* =========================================================
     逐步執行追蹤器
     設定寫在 <div data-trace> 裡的 JSON：
       code   程式碼（每行一個字串）；沒有 steps 時會自動逐步執行（需要 jrun.js）
       vars   要顯示的變數與順序，省略則全部顯示
       arr    以格子顯示的陣列或字串：[{ name, ptr:["i"], done:"_k < i", row, col, seen }]
       table  追蹤表：{ at:["2c"], cols:["i","sum"], heads:[...] }，at 是「行號（從 0 起）＋種類」
       say    補充說明：{ "4t":"左邊 {a[j]} 比較大" }；i 初值、t/f 條件真假、u 更新、s 敘述
       params 可調整的資料：[{ k:"data", label:"資料", type:"ints|int|str", value, min, max, random }]，程式碼用 {{data}} 引用
       tabs   多個程式切換：[{ label, code, ... }]
       steps  手寫步驟（舊格式）：[{ l, v:{}, out, note }]
     ========================================================= */
  function trace(host, base){
    var tab = 0, P = {}, conf, res, pl, ui = {};
    (base.params || []).concat((base.tabs || []).reduce(function(a, t){ return a.concat(t.params || []); }, [])).forEach(function(p){ if (!(p.k in P)) P[p.k] = String(p.value); });
    host.innerHTML =
      '<div class="trace-ui">' +
        '<div class="tr-top"></div>' +
        '<div class="tr-row" data-top></div>' +
        '<div class="tr-main"><div class="tr-l"></div><div class="tr-r"></div></div>' +
        '<div class="tr-note" data-note></div>' +
        '<div data-ctl></div>' +
      '</div>';
    var root = host.firstChild, topBar = root.querySelector('.tr-top');

    function fill(t){ return t.replace(/\{\{(\w+)\}\}/g, function(_, k){ return P[k]; }); }
    function merge(){
      conf = {}; var k; for (k in base) conf[k] = base[k];
      var t = base.tabs && base.tabs[tab]; if (t) for (k in t) conf[k] = t[k];
    }
    function valid(p, v){
      v = String(v).trim();
      if (p.type === 'mat') return v;
      if (p.type === 'str') return v.length >= 1 && v.length <= (p.max || 8) && !/["\\]/.test(v) ? v : null;
      if (p.type === 'num') return /^-?\d+(\.\d+)?$/.test(v) ? v : null;
      if (p.type === 'ints') {
        var a = v.split(/[,，\s]+/).filter(Boolean);
        return a.length >= (p.min || 1) && a.length <= (p.max || 8) && a.every(function(x){ return /^-?\d{1,4}$/.test(x); }) ? a.map(Number).join(', ') : null;
      }
      if (!/^-?\d{1,7}$/.test(v)) return null; v = +v;
      if (p.odd && v % 2 === 0) return null;                                    /* 只收奇數 */
      return (p.min != null && v < p.min) || (p.max != null && v > p.max) ? null : String(v);
    }
    function drawTop(){
      var h = '';
      if (base.tabs) h += '<div class="tr-tabs">' + base.tabs.map(function(t, i){ return '<button data-tab="' + i + '" class="' + (i === tab ? 'on' : '') + '">' + esc(t.label) + '</button>'; }).join('') + '</div>';
      (conf.params || []).forEach(function(p){
        if (p.type !== 'mat') h += '<label class="fld">' + esc(p.label) + ' <input type="text" data-p="' + p.k + '" value="' + esc(P[p.k]) + '" spellcheck="false" style="width:' + (p.w || (p.type === 'ints' ? 190 : p.type === 'str' ? 90 : 62)) + 'px"></label>';
        if (p.random) h += '<button class="btn sm" data-rand="' + p.k + '">⇄ 換一組</button>';
      });
      topBar.innerHTML = h; topBar.style.display = h ? '' : 'none';
    }
    function normalize(){
      if (!conf.steps) {
        res = JRun.run(fill(conf.code.join('\n')), { input:fill(conf.input || ''), arr:conf.arr, table:conf.table, say:conf.say && JSON.parse(fill(JSON.stringify(conf.say))), max:conf.max, end:conf.end });
        return;
      }
      var vals = {}, out = [], order = conf.vars || [], steps = conf.steps.map(function(sp){
        var chg = [], k; for (k in (sp.v || {})) { vals[k] = String(sp.v[k]); chg.push(k); }
        if (sp.out != null) out.push({ s:sp.out });
        var copy = {}; for (k in vals) copy[k] = vals[k];
        var row = conf.table && sp.v ? order.map(function(n){ return n in copy ? copy[n] : '—'; }) : null;
        return { line:Array.isArray(sp.l) ? sp.l[0] : (sp.l == null ? -1 : sp.l), kind:'s', vals:copy, arrs:{}, chg:chg, rd:[], wr:[], o:out.length, note:sp.note ? esc(sp.note) : '', row:row, rowChg:chg };
      });
      res = { steps:steps, out:out, loops:[], order:order, kinds:{}, code:conf.code };
    }
    function build(){
      merge(); drawTop(); normalize();
      var names = conf.vars || res.order.filter(function(n){ return res.kinds[n] !== 'Scanner' && !/\[\]$/.test(res.kinds[n]); });
      ui.names = names;
      var st = { block:false };
      ui.src = res.code.map(function(l){ return l.replace(/\t/g, '    '); });
      ui.html = ui.src.map(function(l){ return hlLine(l, st) || '&nbsp;'; });
      var text = res.out.map(function(x){ return x.s; }).join(''), rows = Math.min(conf.rows || 7, Math.max(2, text.split('\n').length));
      var hasOut = conf.console !== false && (text !== '' || conf.console);
      var side = hasOut && !conf.table && names.length > 0 && names.length + (conf.meter ? 1 : 0) <= 2;   /* 變數少時放在 Console 左邊，省高度 */
      var cls = conf.xs ? 'xs' : conf.lg ? '' : 'sm';
      root.querySelector('.tr-main').style.gridTemplateColumns = conf.split || '6fr 4fr';
      root.querySelector('.tr-l').innerHTML =
        '<div class="code ' + cls + '">' + (conf.file ? '<div class="bar"><span class="dot"></span><span class="name">' + esc(conf.file) + '</span></div>' : '') +
        '<pre data-done="1">' + ui.html.map(function(h){ return '<span class="ln">' + h + '</span>'; }).join('') + '</pre></div>' +
        (conf.why ? '<div class="tr-why">' + conf.why + '</div>' : '');
      var arrBox = conf.arr ? '<div class="tr-arrs' + (conf.arrRow ? ' row' : '') + '" data-arr></div>' : '';
      root.querySelector('[data-top]').innerHTML = conf.arrTop ? arrBox : '';
      root.querySelector('[data-top]').style.display = conf.arrTop ? '' : 'none';
      root.querySelector('.tr-r').innerHTML =
        (conf.arrTop ? '' : arrBox) +
        (side ? '<div class="tr-side">' : '') +
        (names.length || conf.meter ? '<div data-vbox></div>' : '') +
        (hasOut && conf.table ? '<div class="tr-pair">' : '') +
        (hasOut ? '<div class="console sm"><div class="bar">Console<span class="sq"></span></div><div class="out" data-out style="height:' + (rows * 21 + 20) + 'px"></div></div>' : '') +
        (conf.table ? '<div data-tbl style="height:' + (conf.tblH || (hasOut ? Math.max(rows * 21 + 47, 120) : 150)) + 'px"></div>' : '') +
        (hasOut && conf.table ? '</div>' : '') + (side ? '</div>' : '');
      ui.lines = $$('.ln', root); ui.note = root.querySelector('[data-note]');
      ['arr', 'vbox', 'out', 'tbl'].forEach(function(n){ ui[n] = root.querySelector('[data-' + n + ']'); });
      var outer = res.loops.filter(function(l){ return l.kids; })[0] || res.loops[0];
      ui.outer = outer;
      /* 先保留最大高度，走每一步時版面才不會跳動 */
      if (ui.arr) {
        var tall = 0, row = 0;
        res.steps.forEach(function(st){
          var ids = {}, sum = 0;
          conf.arr.forEach(function(ar){
            var v = st.arrs[ar.name]; if (v && ids[v.id]) return; if (v) ids[v.id] = 1;
            var h = !v ? 44 : v.a.length && v.a[0] && v.a[0].a ? 15 + 39 * v.a.length : 79; sum += h + 7; row = Math.max(row, h);
          });
          tall = Math.max(tall, sum - 7);
        });
        ui.arr.style.minHeight = (conf.arrRow ? row : tall) + 'px';
      }
      var wide = res.steps.some(function(st){
        var t = st.note.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '_'), w = 0;
        for (var c = 0; c < t.length; c++) w += t.charCodeAt(c) > 255 ? 1 : .58;
        return w + (st.note.split('class="inl"').length - 1) * .8 > 71;
      });
      ui.note.style.minHeight = wide ? '68px' : '';
      if (pl) pl.reset();
    }
    function jumpNext(k){
      var i, L = ui.outer; if (!L) return res.steps.length - 1;
      for (i = k + 1; i < res.steps.length; i++) if (res.steps[i].line === L.line && /[tf]/.test(res.steps[i].kind)) return i;
      return res.steps.length - 1;
    }

    /* 陣列 / 字串格子 */
    function hit(list, id, i){ return list.some(function(r){ return r[0] === id && r[1] === i; }); }
    function arrays(k){
      var s = k >= 0 ? res.steps[k] : null, seen = {}, used = {};
      if (s) for (var q = 0; q <= k; q++) res.steps[q].rd.concat(res.steps[q].wr).forEach(function(r){ seen[r[0] + '/' + r[1]] = 1; });
      return (conf.arr || []).map(function(ar){
        var v = s && s.arrs[ar.name], ptr = s && s.ptr && s.ptr[ar.name] || [];
        if (!v) return '<div class="tr-a"><div class="tr-an">' + esc(ar.name) + '</div><div class="tr-none">' + (s && ar.name in s.arrs ? 'null' : '還沒建立') + '</div></div>';
        if (used[v.id]) { return ''; }
        used[v.id] = 1;
        var nm = conf.arr.filter(function(x){ return s.arrs[x.name] && s.arrs[x.name].id === v.id; }).map(function(x){ return x.name; });
        var label = '<div class="tr-an">' + nm.map(esc).join('、') + (nm.length > 1 ? '<small>同一個陣列</small>' : '') + '</div>';
        function cell(id, i, txt, dn, dm){
          var c = hit(s.wr, id, i) ? ' wr' : hit(s.rd, id, i) ? ' rd' : dn ? ' dn' : dm ? ' dm' : ar.seen && seen[id + '/' + i] ? ' sn' : '';
          return '<div class="tr-c' + c + '">' + (txt === null ? 'null' : txt === ' ' ? '␣' : txt === '\0' ? '&nbsp;' : esc(txt)) + '</div>';
        }
        if (v.a.length && v.a[0] && v.a[0].a) {                                   /* 二維 */
          var cols = v.a.reduce(function(m, r){ return Math.max(m, r ? r.a.length : 0); }, 0), h = '<div class="tr-g" style="grid-template-columns:auto repeat(' + cols + ',auto)"><div></div>', j;
          for (j = 0; j < cols; j++) h += '<div class="tr-gi' + (ptr.col === j ? ' on' : '') + '">' + (ptr.col === j ? esc(ar.col) + ' = ' : '') + j + '</div>';
          v.a.forEach(function(r, i){
            h += '<div class="tr-gi r' + (ptr.row === i ? ' on' : '') + '">' + (ptr.row === i ? esc(ar.row) + ' = ' : '') + i + '</div>';
            for (j = 0; j < cols; j++) h += r && j < r.a.length ? cell(r.id, j, r.a[j], false) : '<div></div>';
          });
          return '<div class="tr-a two">' + label + h + '</div></div>';
        }
        var bad = ptr.filter(function(p){ return p.i < 0 || p.i >= v.a.length; });
        return '<div class="tr-a">' + label + '<div class="tr-cs">' + v.a.map(function(x, i){
          var ps = ptr.filter(function(p){ return p.i === i; }).map(function(p){ return esc(p.e); });
          return '<div class="tr-cw"><div class="tr-ci">' + i + '</div>' + cell(v.id, i, x, s.done && s.done[ar.name] && s.done[ar.name][i], s.dim && s.dim[ar.name] && s.dim[ar.name][i]) + '<div class="tr-cp">' + (ps.length ? '▲<br>' + ps.join(', ') : '') + '</div></div>';
        }).join('') + (bad.length ? '<div class="tr-oob">' + bad.map(function(p){ return esc(p.e) + ' = ' + p.i; }).join('、') + '<br>沒有這一格</div>' : '') + '</div></div>';
      }).join('');
    }
    function draw(k){
      var s = k >= 0 ? res.steps[k] : null;
      ui.lines.forEach(function(el, i){
        var on = !!s && s.line === i; el.classList.toggle('cur', on);
        if (on && s.c) { var l = ui.src[i], b = { block:false }; el.innerHTML = hlLine(l.slice(0, s.c[0]), b) + '<span class="seg">' + hlLine(l.slice(s.c[0], s.c[1]), b) + '</span>' + hlLine(l.slice(s.c[1]), b); el._seg = 1; }
        else if (el._seg) { el.innerHTML = ui.html[i]; el._seg = 0; }
      });
      if (ui.arr) ui.arr.innerHTML = arrays(k);
      var meter = '';
      if (conf.meter) meter = '<div class="box"><div class="cap">' + esc(conf.meter.label) + '</div><div class="val">' + (res.out.slice(0, s ? s.o : 0).map(function(x){ return x.s; }).join('').match(new RegExp(conf.meter.re, 'g')) || []).length + '</div></div>';
      if (ui.vbox) ui.vbox.innerHTML = '<div class="boxes">' + ui.names.map(function(n){
        var has = s && n in s.vals, v = has ? s.vals[n] : '—', cur = has && s.chg.indexOf(n) >= 0;
        return '<div class="box' + (cur ? ' active' : '') + (has ? '' : ' empty') + '"><div class="cap">' + esc(n) + '</div><div class="val"' + (v.length > 7 ? ' style="font-size:' + (v.length > 12 ? 12 : 14) + 'px"' : '') + '>' + esc(v) + '</div></div>';
      }).join('') + meter + '</div>';
      if (ui.out) {
        ui.out.innerHTML = res.out.slice(0, s ? s.o : 0).map(function(x){ return x.k ? '<span class="' + x.k + '">' + esc(x.s) + '</span>' : esc(x.s); }).join('') + '<span class="cursor"></span>';
        ui.out.scrollTop = ui.out.scrollHeight;
      }
      if (ui.tbl) {
        var cols = conf.table.cols || ui.names, heads = conf.table.heads || cols, prev = null, rows = [];
        for (var q = 0; q <= k; q++) if (res.steps[q].row) rows.push([res.steps[q].row, q === k, res.steps[q].rowChg]);
        ui.tbl.innerHTML = '<table class="vars"><thead><tr>' + heads.map(function(h){ return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function(r){
          var h = '<tr' + (r[1] ? ' class="now"' : '') + '>' + r[0].map(function(c, i){ var ch = r[2] ? r[2].indexOf(cols[i]) >= 0 : prev && prev[i] !== c; return '<td class="' + (ch ? 'chg' : '') + '">' + esc(c) + '</td>'; }).join('') + '</tr>';
          prev = r[0]; return h;
        }).join('') + '</tbody></table>';
        ui.tbl.scrollTop = ui.tbl.scrollHeight;
      }
      ui.note.innerHTML = s ? (s.note || '&nbsp;') : '<span class="muted">按「下一步」開始，或拖曳進度條。' + (ui.outer ? '「下一圈」會直接跳到' + (ui.outer.kids ? '外層迴圈' : '迴圈') + '的下一次條件判斷。' : '') + '</span>';
    }
    topBar.addEventListener('click', function(e){
      var b = e.target.closest('[data-tab]'), r = e.target.closest('[data-rand]');
      if (b) { tab = +b.dataset.tab; build(); }
      if (r) {
        var p = conf.params.filter(function(x){ return x.k === r.dataset.rand; })[0], n = p.random === true ? 5 : p.random, a = [];
        if (p.type === 'mat') {
          for (n = 0; n < p.rows; n++) { var row = []; while (row.length < p.cols) row.push(Math.floor(Math.random() * 90) + 1); a.push('{' + row.join(', ') + '}'); }
        } else while (a.length < n) { var v = (Math.floor(Math.random() * 18) + 2) * 5; if (a.indexOf(v) < 0) a.push(v); }
        P[p.k] = a.join(', '); build();
      }
    });
    topBar.addEventListener('change', function(e){
      var i = e.target.closest('[data-p]'); if (!i) return;
      var p = conf.params.filter(function(x){ return x.k === i.dataset.p; })[0], v = valid(p, i.value);
      if (v == null) { i.classList.add('bad'); return; }
      P[p.k] = v; build();
    });
    build();
    pl = player(root.querySelector('[data-ctl]'), {
      len:function(){ return res.steps.length; }, draw:draw, rate:base.rate,
      jump: (base.tabs || [base]).some(function(t){ return !(t.steps || base.steps); }) && res.loops.length ? { label:function(){ return ui.outer && ui.outer.kids ? (conf.jump || '外層下一圈') : '下一圈'; }, next:jumpNext } : null
    });
    pl.draw();
    return pl;
  }
  function buildTrace(host){
    if (host.dataset.built) return;
    var el = host.querySelector('script[type="application/json"]'); if (!el) return;
    host.dataset.built = '1';
    try { trace(host, JSON.parse(el.textContent)); }
    catch (e) { host.innerHTML = '<div class="note" style="color:var(--bad)">追蹤元件無法執行：' + esc(e.message || e) + '</div>'; if (global.console) console.error(e); }
  }

  function initTraces(root){ $$('[data-trace]', root).forEach(buildTrace); }

  /* =========================================================
     簡報導覽
     ========================================================= */
  var slides = [], cur = 0;

  function go(i, push){
    if (i < 0 || i >= slides.length) return;
    /* 離開頁面時停掉自動播放 */
    players.forEach(function(p){ if (slides[cur].contains(p.host)) p.stop(); });
    slides[cur].classList.remove('is-active');
    cur = i;
    slides[cur].classList.add('is-active');
    $('#bar').style.width = ((cur + 1) / slides.length * 100) + '%';
    $('#navIdx').textContent = (cur + 1) + ' / ' + slides.length;
    $('#navPrev').disabled = cur === 0;
    $('#navNext').disabled = cur === slides.length - 1;
    slides[cur].querySelector('.s-body') && (slides[cur].querySelector('.s-body').scrollTop = 0);
    if (push !== false) { try { history.replaceState(null, '', '#' + (cur + 1)); } catch(e){} }
    $$('#ovGrid .ovItem').forEach(function(el, n){ el.classList.toggle('cur', n === cur); });
    document.dispatchEvent(new CustomEvent('slide:enter', { detail:{ index:cur, el:slides[cur] } }));
  }

  function fit(){
    var st = $('#stage'); if (!st) return;
    var pad = 1;
    var k = Math.min((window.innerWidth - 2 * pad) / 1280, (window.innerHeight - 2 * pad) / 720);
    st.style.transform = 'scale(' + k + ')';
    document.documentElement.style.setProperty('--fit', Math.min(1, k));      /* 動畫頁的翻頁列跟著縮小，才不會蓋到播放按鈕 */
  }

  function initNav(){
    var bar = document.createElement('div'); bar.id = 'bar'; document.body.appendChild(bar);

    var nav = document.createElement('div'); nav.id = 'nav';
    nav.innerHTML =
      '<button class="nbtn wide" id="navOv" title="全部投影片（O）">總覽</button>' +
      '<button class="nbtn" id="navPrev" title="上一頁（←）">◀</button>' +
      '<span class="idx" id="navIdx"></span>' +
      '<button class="nbtn" id="navNext" title="下一頁（→）">▶</button>';
    document.body.appendChild(nav);

    var ov = document.createElement('div'); ov.id = 'overview';
    ov.innerHTML = '<h3>全部投影片 — 點擊跳頁，按 Esc 關閉</h3><div id="ovGrid"></div>';
    document.body.appendChild(ov);

    var grid = $('#ovGrid');
    slides.forEach(function(s, i){
      var t = s.dataset.title || (s.querySelector('h1,h2') ? s.querySelector('h1,h2').textContent.trim() : '');
      var d = document.createElement('div');
      d.className = 'ovItem';
      d.innerHTML = '<span class="n">' + String(i+1).padStart(2,'0') + '</span><span class="t">' + esc(t) + '</span>';
      d.addEventListener('click', function(){ ov.classList.remove('open'); go(i); });
      grid.appendChild(d);
    });

    $('#navPrev').addEventListener('click', function(){ go(cur - 1); });
    $('#navNext').addEventListener('click', function(){ go(cur + 1); });
    $('#navOv').addEventListener('click', function(){ ov.classList.toggle('open'); });
    ov.addEventListener('click', function(e){ if (e.target === ov) ov.classList.remove('open'); });

    document.addEventListener('keydown', function(e){
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape') { ov.classList.remove('open'); return; }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft'  || e.key === 'PageUp')   { go(cur - 1); e.preventDefault(); }
      if (e.key === 'Home') { go(0); }
      if (e.key === 'End')  { go(slides.length - 1); }
      if (e.key === 'o' || e.key === 'O') { ov.classList.toggle('open'); }
    });
  }

  function boot(){
    slides = $$('#stage .slide');
    if (!slides.length) return;
    highlightAll();
    initTraces();
    initTheme();
    initNav();
    window.addEventListener('resize', fit);
    fit();
    var h = parseInt((location.hash || '').slice(1), 10);
    slides[0].classList.add('is-active');
    go(h && h >= 1 && h <= slides.length ? h - 1 : 0, false);
  }

  global.Deck = {
    $:$, $$:$$, esc:esc, hl:hl, hlLine:hlLine, code:codeBlock,
    highlightAll:highlightAll, player:player, trace:trace, stepMs:stepMs, speed:speedName, markSpeed:markSpeed, go:function(i){ go(i); },
    onSlide:function(i, fn){
      document.addEventListener('slide:enter', function(e){ if (e.detail.index === i) fn(e.detail.el); });
    },
    boot:boot
  };

  /* 這支腳本放在 body 結尾，投影片都已解析完畢。
     先同步上色並建好追蹤器，讓各週自己的腳本抓得到 .ln 這些節點，
     其餘（主題、導覽、縮放）再等 DOMContentLoaded。 */
  try { highlightAll(); initTraces(); } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window);
