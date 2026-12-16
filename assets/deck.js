/* ===========================================================
   計算機程式設計 實習課 — 簡報引擎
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
      '<button data-theme="vscode" title="VS Code 深色模式"><span class="sw" style="background:#1e1e1e"></span>VS&nbsp;Code</button>' +
      '<button data-theme="eclipse" title="Eclipse 淺色模式"><span class="sw" style="background:#ffffff"></span>Eclipse</button>';
    document.body.appendChild(el);
    el.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (b) setTheme(b.dataset.theme);
    });
    setTheme(saved);
  }

  /* =========================================================
     逐步執行追蹤器
     ========================================================= */
  function buildTrace(host){
    if (host.dataset.built) return;
    var cfgEl = host.querySelector('script[type="application/json"]');
    if (!cfgEl) return;
    host.dataset.built = '1';
    var cfg = JSON.parse(cfgEl.textContent);
    var code    = cfg.code || [];
    var steps   = cfg.steps || [];
    var vars    = cfg.vars || [];
    var showTbl = !!cfg.table;
    var showCon = cfg.console !== false;
    var layout  = cfg.layout || 'side';
    var codeCls = cfg.sm ? 'sm' : (cfg.xs ? 'xs' : '');

    var wrap = document.createElement('div');
    wrap.className = 'trace-ui';
    wrap.innerHTML =
      '<div class="' + (layout === 'stack' ? 'stack' : 'grid g-6-4') + '" style="gap:14px">' +
        '<div>' +
          '<div class="code ' + codeCls + '" data-c>' +
            (cfg.file ? '<div class="bar"><span class="dot"></span><span class="name">' + esc(cfg.file) + '</span></div>' : '') +
            '<pre data-done="1"></pre>' +
          '</div>' +
        '</div>' +
        '<div class="stack" style="gap:10px">' +
          (vars.length ? '<div data-vbox></div>' : '') +
          (showCon ? '<div class="console sm"><div class="bar">Console<span class="sq"></span></div><div class="out" data-out></div></div>' : '') +
          (showTbl ? '<div data-tbl style="max-height:168px;overflow:auto"></div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ctrl" style="margin-top:12px">' +
        '<button class="btn sm" data-a="reset">↺ 重設</button>' +
        '<button class="btn sm" data-a="prev">◀ 上一步</button>' +
        '<button class="btn pri sm" data-a="next">下一步 ▶</button>' +
        '<button class="btn sm" data-a="play">▶ 自動播放</button>' +
        '<span class="step-count" data-cnt></span>' +
        '<span class="small" data-note style="margin-left:8px;color:var(--accent);font-weight:600"></span>' +
      '</div>';
    host.appendChild(wrap);

    var pre   = wrap.querySelector('pre');
    var vbox  = wrap.querySelector('[data-vbox]');
    var out   = wrap.querySelector('[data-out]');
    var tbl   = wrap.querySelector('[data-tbl]');
    var cnt   = wrap.querySelector('[data-cnt]');
    var note  = wrap.querySelector('[data-note]');

    var st = { block:false };
    pre.innerHTML = code.map(function(l){
      return '<span class="ln">' + (hlLine(l, st) || '&nbsp;') + '</span>';
    }).join('');
    var lineEls = $$('.ln', pre);

    var k = -1, timer = null;

    function stateAt(idx){
      var v = {}, console_ = '', rows = [];
      vars.forEach(function(name){ v[name] = '—'; });
      for (var s = 0; s <= idx; s++) {
        var sp = steps[s]; if (!sp) continue;
        var changed = [];
        if (sp.v) for (var key in sp.v) { v[key] = sp.v[key]; changed.push(key); }
        if (sp.out != null) console_ += sp.out;
        if (sp.row) rows.push({ cells: sp.row, chg: sp.chg || [] });
        else if (showTbl && sp.v) rows.push({ cells: vars.map(function(nm){ return v[nm]; }), chg: changed, label: sp.label });
      }
      return { v:v, console:console_, rows:rows };
    }

    function render(){
      var s = stateAt(k);
      var cur = k >= 0 ? steps[k] : null;
      var lines = cur ? (Array.isArray(cur.l) ? cur.l : (cur.l == null ? [] : [cur.l])) : [];
      lineEls.forEach(function(el, i){ el.classList.toggle('cur', lines.indexOf(i) >= 0); });

      if (vbox) {
        vbox.innerHTML = '<div class="boxes">' + vars.map(function(nm){
          var changed = cur && cur.v && (nm in cur.v);
          return '<div class="box ' + (changed ? 'active' : '') + (s.v[nm] === '—' ? ' empty' : '') + '">' +
                 '<div class="cap">' + esc(nm) + '</div>' +
                 '<div class="val">' + esc(s.v[nm]) + '</div></div>';
        }).join('') + '</div>';
      }
      if (out) {
        out.innerHTML = esc(s.console) + '<span class="cursor"></span>';
      }
      if (tbl) {
        var head = (cfg.cols || vars);
        tbl.innerHTML = '<table class="vars"><thead><tr>' +
          head.map(function(h){ return '<th>' + esc(h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          s.rows.map(function(r){
            return '<tr>' + r.cells.map(function(c, ci){
              var nm = head[ci];
              return '<td class="' + (r.chg.indexOf(nm) >= 0 || r.chg.indexOf(ci) >= 0 ? 'chg' : '') + '">' + esc(c) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table>';
        tbl.scrollTop = tbl.scrollHeight;
      }
      cnt.textContent = (k + 1) + ' / ' + steps.length;
      note.textContent = cur && cur.note ? cur.note : '';
      wrap.querySelector('[data-a=prev]').disabled = k < 0;
      wrap.querySelector('[data-a=next]').disabled = k >= steps.length - 1;
    }

    function stop(){ if (timer) { clearInterval(timer); timer = null; wrap.querySelector('[data-a=play]').textContent = '▶ 自動播放'; } }

    wrap.addEventListener('click', function(e){
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'next') { stop(); if (k < steps.length - 1) { k++; render(); } }
      if (a === 'prev') { stop(); if (k >= 0) { k--; render(); } }
      if (a === 'reset'){ stop(); k = -1; render(); }
      if (a === 'play') {
        if (timer) { stop(); return; }
        if (k >= steps.length - 1) k = -1;
        b.textContent = '❚❚ 暫停';
        timer = setInterval(function(){
          if (k >= steps.length - 1) { stop(); return; }
          k++; render();
        }, cfg.speed || 850);
      }
    });

    host.__stopTrace = stop;
    render();
  }

  function initTraces(root){ $$('[data-trace]', root).forEach(buildTrace); }

  /* =========================================================
     簡報導覽
     ========================================================= */
  var slides = [], cur = 0;

  function go(i, push){
    if (i < 0 || i >= slides.length) return;
    /* 離開頁面時停掉自動播放 */
    $$('[data-trace]', slides[cur]).forEach(function(t){ if (t.__stopTrace) t.__stopTrace(); });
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
    highlightAll:highlightAll, go:function(i){ go(i); },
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
