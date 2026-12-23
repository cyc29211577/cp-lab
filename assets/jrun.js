/* =============================================================
   jrun.js — 在瀏覽器裡逐步執行一小部分 Java 語法
   用途：追蹤元件只要給程式碼，就能自動產生每一步的
         變數值、條件代入、陣列讀寫位置與主控台輸出。
   支援：int long double boolean char String、一維／二維陣列、
         if / else、for、for-each、while、do-while、break、continue、
         System.out.print / println / printf、Scanner、Math、Arrays、
         常用的 String 方法。
   ============================================================= */
(function (global) {
  'use strict';

  var PRIM = { 'int':1, 'long':1, 'double':1, 'boolean':1, 'char':1 };
  var KW = { 'if':1, 'else':1, 'for':1, 'while':1, 'do':1, 'break':1, 'continue':1, 'new':1, 'true':1, 'false':1, 'null':1, 'final':1, 'import':1,
             'int':1, 'long':1, 'double':1, 'boolean':1, 'char':1 };
  var OPS = ['++','--','+=','-=','*=','/=','%=','==','!=','<=','>=','&&','||','+','-','*','/','%','<','>','=','!','?',':',';',',','.','(',')','[',']','{','}'];

  function Err(msg, line){ this.message = msg + (line != null ? '（第 ' + (line + 1) + ' 行）' : ''); }
  Err.prototype = Object.create(Error.prototype);
  function Thrown(cls, msg){ this.cls = cls; this.msg = msg; }
  var BREAK = { s:'break' }, CONT = { s:'continue' }, STOP = { s:'stop' };

  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  /* ---------------- 詞法 ---------------- */
  function lex(src){
    var T = [], i = 0, line = 0, bol = 0, n = src.length, ch, m, s, k, v;
    function push(kind, val, a, b){ T.push({ k:kind, v:val, a:a, b:b, line:line, c0:a - bol, c1:b - bol }); }
    function escape_(){
      var c = src.charAt(++i); i++;
      if (c === 'n') return '\n'; if (c === 't') return '\t'; if (c === 'r') return '\r'; if (c === '0') return '\0';
      if (c === 'u') { var h = src.substr(i, 4); i += 4; return String.fromCharCode(parseInt(h, 16)); }
      if (c === '\\' || c === '"' || c === "'") return c;
      throw new Err('不合法的跳脫序列 \\' + c, line);
    }
    while (i < n) {
      ch = src.charAt(i);
      if (ch === '\n') { line++; i++; bol = i; continue; }
      if (ch === ' ' || ch === '\t' || ch === '\r') { i++; continue; }
      if (ch === '/' && src.charAt(i + 1) === '/') { while (i < n && src.charAt(i) !== '\n') i++; continue; }
      if (ch === '/' && src.charAt(i + 1) === '*') {
        i += 2; while (i < n && src.substr(i, 2) !== '*/') { if (src.charAt(i) === '\n') { line++; bol = i + 1; } i++; } i += 2; continue;
      }
      s = i;
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(src.charAt(i + 1)))) {
        m = /^(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?([dDlL]?)/.exec(src.substr(i, 40)); i += m[0].length;
        if (m[3] === 'l' || m[3] === 'L') push('num', { t:'long', v:parseInt(m[1], 10) }, s, i);
        else if (/\./.test(m[1]) || m[2] || m[3]) push('num', { t:'double', v:parseFloat(m[1] + (m[2] || '')) }, s, i);
        else push('num', { t:'int', v:parseInt(m[1], 10) }, s, i);
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        while (i < n && /[\w$]/.test(src.charAt(i))) i++;
        v = src.slice(s, i); push(KW.hasOwnProperty(v) ? 'kw' : 'id', v, s, i); continue;
      }
      if (ch === '"') {
        v = ''; i++;
        while (src.charAt(i) !== '"') { if (i >= n || src.charAt(i) === '\n') throw new Err('字串沒有結尾的雙引號', line); if (src.charAt(i) === '\\') v += escape_(); else v += src.charAt(i++); }
        i++; push('str', v, s, i); continue;
      }
      if (ch === "'") {
        i++; if (src.charAt(i) === '\\') v = escape_(); else v = src.charAt(i++);
        if (src.charAt(i) !== "'") throw new Err('字元要用單引號包住剛好一個字', line);
        i++; push('chr', v.charCodeAt(0), s, i); continue;
      }
      for (k = 0; k < OPS.length; k++) if (src.substr(i, OPS[k].length) === OPS[k]) break;
      if (k === OPS.length) throw new Err('看不懂的符號 ' + ch, line);
      i += OPS[k].length; push('op', OPS[k], s, i);
    }
    push('eof', '', n, n);
    return T;
  }

  /* ---------------- 語法 ---------------- */
  function parse(src, exprOnly){
    var T = lex(src), p = 0, loops = [], depth = 0;
    function t(o){ return T[Math.min(p + (o || 0), T.length - 1)]; }
    function is(v, o){ var x = t(o); return (x.k === 'op' || x.k === 'kw') && x.v === v; }
    function eat(v){ if (is(v)) { p++; return true; } return false; }
    function need(v){ if (!eat(v)) throw new Err('這裡應該要有 ' + v, t(-1) && p ? t(-1).line : t().line); }
    function id(){ var x = t(); if (x.k !== 'id') throw new Err('這裡應該是名稱', x.line); p++; return x.v; }
    function fin(node, st){
      var e = T[Math.max(p - 1, 0)];
      node.a = st.a; node.b = e.b; node.line = st.line; node.c0 = st.c0; node.c1 = e.line === st.line ? e.c1 : null;
      return node;
    }
    function typeStart(){
      var x = t();
      if (x.k === 'kw' && PRIM[x.v]) return true;
      if (x.k !== 'id' || !/^[A-Z]/.test(x.v)) return false;
      return t(1).k === 'id' || (is('[', 1) && is(']', 2));
    }
    function type(){
      var x = t(), s = x.v; p++;
      while (is('[') && is(']', 1)) { p += 2; s += '[]'; }
      return s;
    }
    function varDecl(){
      var st = t(); eat('final');
      var ty = type(), ds = [];
      do {
        var nm = id(), ty2 = ty;
        while (is('[') && is(']', 1)) { p += 2; ty2 += '[]'; }
        var init = null;
        if (eat('=')) init = is('{') ? arrLit(ty2) : expr();
        ds.push({ name:nm, ty:ty2, init:init });
      } while (eat(','));
      return fin({ n:'Var', ds:ds }, st);
    }
    function arrLit(ty){
      var st = t(), el = [], et = ty.slice(0, -2); need('{');
      while (!is('}')) { el.push(is('{') ? arrLit(et) : expr()); if (!eat(',')) break; }
      need('}');
      return fin({ n:'ArrLit', ty:ty, el:el }, st);
    }
    function cond(){ need('('); var e = expr(); need(')'); return e; }
    function loop(node, st, body){ var me = { line:st.line, depth:depth, kids:0 }; node.dep = depth; loops.push(me); depth++; var before = loops.length; body(); me.kids = loops.length - before; depth--; return fin(node, st); }
    function stmt(){
      var st = t(), node;
      if (eat('{')) { node = { n:'Block', body:[] }; while (!is('}')) { if (t().k === 'eof') throw new Err('少了一個 }', st.line); node.body.push(stmt()); } p++; return fin(node, st); }
      if (eat(';')) return fin({ n:'Empty' }, st);
      if (eat('import')) { while (!eat(';')) p++; return fin({ n:'Empty', skip:true }, st); }
      if (eat('if')) { node = { n:'If' }; node.cond = cond(); node.th = stmt(); if (eat('else')) node.el = stmt(); return fin(node, st); }
      if (eat('while')) { node = { n:'While' }; return loop(node, st, function(){ node.cond = cond(); node.body = stmt(); }); }
      if (eat('do')) { node = { n:'Do' }; return loop(node, st, function(){ node.body = stmt(); need('while'); node.cond = cond(); need(';'); }); }
      if (eat('for')) {
        need('(');
        if (typeStart()) {
          var q = p, ty = type();
          if (t().k === 'id' && is(':', 1)) {
            node = { n:'ForEach', ty:ty, name:id() }; p++; node.head = fin({}, T[q]);
            return loop(node, st, function(){ node.e = expr(); node.head = fin({}, T[q]); need(')'); node.body = stmt(); });
          }
          p = q;
        }
        node = { n:'For', init:null, cond:null, upd:[] };
        if (!is(';')) node.init = typeStart() ? varDecl() : fin({ n:'Expr', e:expr() }, t());
        need(';');
        if (!is(';')) node.cond = expr();
        need(';');
        while (!is(')')) { node.upd.push(expr()); if (!eat(',')) break; }
        need(')');
        return loop(node, st, function(){ node.body = stmt(); });
      }
      if (eat('break')) { need(';'); return fin({ n:'Break' }, st); }
      if (eat('continue')) { need(';'); return fin({ n:'Continue' }, st); }
      if (is('final') || typeStart()) { node = varDecl(); need(';'); return fin(node, st); }
      node = { n:'Expr', e:expr() }; need(';'); return fin(node, st);
    }
    function expr(){
      var st = t(), l = tern(), x = t();
      if (x.k === 'op' && /^([-+*\/%]?=)$/.test(x.v)) { p++; var r = expr(); return fin({ n:'Asg', op:x.v, l:l, r:r }, st); }
      return l;
    }
    function tern(){
      var st = t(), c = bin(0);
      if (eat('?')) { var a = expr(); need(':'); var b = tern(); return fin({ n:'Tern', c:c, x:a, y:b }, st); }
      return c;
    }
    var LV = [['||'], ['&&'], ['==','!='], ['<','>','<=','>='], ['+','-'], ['*','/','%']];
    function bin(lv){
      if (lv === LV.length) return unary();
      var st = t(), l = bin(lv + 1), x;
      while ((x = t()).k === 'op' && LV[lv].indexOf(x.v) >= 0) { p++; var r = bin(lv + 1); l = fin({ n:lv < 2 ? 'Log' : 'Bin', op:x.v, l:l, r:r }, st); }
      return l;
    }
    function unary(){
      var st = t(), x = t();
      if (is('++') || is('--')) { p++; var e = unary(); return fin({ n:'Inc', op:x.v, pre:true, e:e }, st); }
      if (is('-') || is('+') || is('!')) { p++; var u = unary(); return fin({ n:'Un', op:x.v, e:u }, st); }
      if (is('(') && t(1).k === 'kw' && PRIM[t(1).v] && is(')', 2)) { var cty = t(1).v; p += 3; var c = unary(); return fin({ n:'Cast', ty:cty, e:c }, st); }
      return postfix();
    }
    function args(){ var a = []; need('('); while (!is(')')) { a.push(expr()); if (!eat(',')) break; } need(')'); return a; }
    function postfix(){
      var st = t(), e = primary();
      for (;;) {
        if (eat('[')) { var i = expr(); need(']'); e = fin({ n:'Idx', o:e, i:i }, st); }
        else if (is('.')) { p++; var nm = id(); e = is('(') ? fin({ n:'Call', o:e, name:nm, args:args() }, st) : fin({ n:'Fld', o:e, name:nm }, st); if (e.n === 'Call') fin(e, st); }
        else if (is('++') || is('--')) { var op = t().v; p++; e = fin({ n:'Inc', op:op, pre:false, e:e }, st); }
        else return e;
      }
    }
    function primary(){
      var st = t(), x = t(); p++;
      if (x.k === 'num') return fin({ n:'Lit', val:x.v }, st);
      if (x.k === 'str') return fin({ n:'Lit', val:{ t:'String', v:x.v } }, st);
      if (x.k === 'chr') return fin({ n:'Lit', val:{ t:'char', v:x.v } }, st);
      if (x.k === 'kw' && (x.v === 'true' || x.v === 'false')) return fin({ n:'Lit', val:{ t:'boolean', v:x.v === 'true' } }, st);
      if (x.k === 'kw' && x.v === 'null') return fin({ n:'Lit', val:{ t:'null', v:null } }, st);
      if (x.k === 'op' && x.v === '(') { var e = expr(); need(')'); return fin({ n:'Paren', e:e }, st); }
      if (x.k === 'kw' && x.v === 'new') {
        var b = t(), ty = b.v, dims = []; p++;
        if (is('(')) { var a = args(); return fin({ n:'New', ty:ty, args:a }, st); }
        while (is('[')) { p++; ty += '[]'; if (eat(']')) continue; dims.push(expr()); need(']'); }
        if (is('{')) return fin(arrLit(ty), st);
        return fin({ n:'NewArr', ty:ty, dims:dims }, st);
      }
      if (x.k === 'id') return fin({ n:'Name', name:x.v }, st);
      throw new Err('看不懂這裡的寫法：' + (x.v || '程式結尾'), x.line);
    }
    if (exprOnly) { var one = expr(); if (t().k !== 'eof') throw new Err('運算式後面有多餘的內容'); return one; }
    var body = [];
    while (t().k !== 'eof') body.push(stmt());
    return { body:body, loops:loops };
  }

  /* ---------------- 值的字串表示（與 Java 相同） ---------------- */
  function dbl(x){
    if (isNaN(x)) return 'NaN'; if (!isFinite(x)) return x > 0 ? 'Infinity' : '-Infinity';
    if (x === 0) return 1 / x < 0 ? '-0.0' : '0.0';
    var a = Math.abs(x), s;
    if (a >= 1e-3 && a < 1e7) { s = String(x); return s.indexOf('.') < 0 ? s + '.0' : s; }
    s = x.toExponential().split('e'); return (s[0].indexOf('.') < 0 ? s[0] + '.0' : s[0]) + 'E' + Number(s[1]);
  }
  function raw(ty, v){
    if (v === null) return 'null';
    if (ty === 'double') return dbl(v);
    if (ty === 'char') return String.fromCharCode(v);
    if (/\[\]$/.test(ty)) return '[' + (ty.length > 6 && /\[\]\[\]$/.test(ty) ? '[' : '') + ({ 'int':'I', 'double':'D', 'char':'C', 'boolean':'Z', 'long':'J' }[ty.replace(/\[\]/g, '')] || 'Ljava.lang.String;') + '@1b6d3586';
    return String(v);
  }
  function str(x){ return raw(x.t, x.v); }
  function show(x){                       /* 說明文字與變數盒子用：字串加引號 */
    if (x.v === null) return 'null';
    if (x.t === 'String') return '"' + x.v.replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"';
    if (x.t === 'char') return "'" + String.fromCharCode(x.v) + "'";
    return str(x);
  }
  function half(x, d){                    /* 十進位四捨五入（HALF_UP），與 String.format 相同 */
    var neg = x < 0 || (x === 0 && 1 / x < 0), s = Math.abs(x);
    s = s >= 1e21 ? s.toLocaleString('en', { useGrouping:false }) : (s < 1e-6 && s > 0 ? s.toFixed(20) : String(s));
    var q = s.split('.'), ip = q[0], fp = q[1] || '';
    if (fp.length <= d) { while (fp.length < d) fp += '0'; return (neg ? '-' : '') + ip + (d ? '.' + fp : ''); }
    var g = (ip + fp.slice(0, d)).split('').map(Number), i = g.length - 1;
    if (+fp.charAt(d) >= 5) { while (i >= 0) { if (g[i] < 9) { g[i]++; break; } g[i] = 0; i--; } if (i < 0) g.unshift(1); }
    var r = g.join(''), k = r.length - d; return (neg ? '-' : '') + r.slice(0, k) + (d ? '.' + r.slice(k) : '');
  }
  function format(f, args){
    var i = 0, NAME = { 'int':'Integer', 'long':'Long', 'double':'Double', 'char':'Character', 'boolean':'Boolean', 'String':'String' };
    return f.replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([a-zA-Z%])/g, function(all, minus, zero, w, prec, c){
      var s, a;
      if (c === 'n') return '\n'; if (c === '%') return '%';
      if (i >= args.length) throw new Thrown('MissingFormatArgumentException', "Format specifier '" + all + "'");
      a = args[i++];
      if (c === 'd') { if (a.t !== 'int' && a.t !== 'long') throw new Thrown('IllegalFormatConversionException', 'd != java.lang.' + NAME[a.t]); s = String(a.v); }
      else if (c === 'f') { if (a.t !== 'double') throw new Thrown('IllegalFormatConversionException', 'f != java.lang.' + NAME[a.t]); s = half(a.v, prec === undefined ? 6 : +prec); }
      else if (c === 's') s = str(a);
      else if (c === 'c') { if (a.t !== 'char') throw new Thrown('IllegalFormatConversionException', 'c != java.lang.' + NAME[a.t]); s = str(a); }
      else throw new Err('不支援的格式 ' + all);
      w = +w || 0; while (s.length < w) s = minus ? s + ' ' : (zero ? '0' : ' ') + s;
      return s;
    });
  }

  function elem(ty){ return ty.slice(0, -2); }
  function isArr(ty){ return /\[\]$/.test(ty); }
  function zero(ty){ return ty === 'boolean' ? false : PRIM[ty] ? 0 : null; }

  /* ---------------- 執行 ---------------- */
  function run(src, o){
    o = o || {};
    var prog = parse(src), max = o.max || 3000;
    var scopes = [{}], order = [], kinds = {}, aid = 0, steps = [], out = [], quiet = 0;
    var rd = [], wr = [], chg = [], doneOnce = {}, lastExc = null;
    var input = String(o.input == null ? '' : o.input).split(/\s+/).filter(function(x){ return x; }), eaten = [];
    var cache = {}, cells = {}, curLine = 0;
    (o.arr || []).forEach(function(a){ cells[a.name] = 1; });

    function V(ty, v){ return { t:ty, v:v }; }
    function newArr(ty, a){ return V(ty, { id:++aid, t:ty, a:a }); }
    function find(nm){ for (var i = scopes.length - 1; i >= 0; i--) if (scopes[i].hasOwnProperty(nm)) return scopes[i][nm]; return null; }
    function declare(nm, ty, val, line){
      if (find(nm)) throw new Err('變數 ' + nm + ' 重複宣告', line);
      scopes[scopes.length - 1][nm] = { t:ty, val:val };
      if (order.indexOf(nm) < 0) order.push(nm);
      kinds[nm] = ty; if (val) chg.push(nm);
    }
    function fit(val, ty, line, lit){              /* 指定時的型態轉換 */
      if (val.t === ty) return val;
      if (ty === 'double' && (val.t === 'int' || val.t === 'long' || val.t === 'char')) return V('double', val.v);
      if (ty === 'long' && (val.t === 'int' || val.t === 'char')) return V('long', val.v);
      if (ty === 'int' && val.t === 'char') return V('int', val.v);
      if (ty === 'char' && val.t === 'int' && lit) return V('char', val.v);
      if (val.t === 'null' && !PRIM[ty]) return V(ty, null);
      throw new Err('Type mismatch: cannot convert from ' + val.t + ' to ' + ty, line);
    }
    function num(x, nd){ if (!PRIM[x.t] || x.t === 'boolean') throw new Err('這裡需要數字', nd.line); return x; }
    function arith(op, l, r, nd){
      if (op === '+' && (l.t === 'String' || r.t === 'String')) return V('String', str(l) + str(r));
      num(l, nd); num(r, nd);
      var a = l.v, b = r.v, ty = (l.t === 'double' || r.t === 'double') ? 'double' : (l.t === 'long' || r.t === 'long') ? 'long' : 'int', x;
      if (ty !== 'double' && (op === '/' || op === '%') && b === 0) throw new Thrown('ArithmeticException', '/ by zero');
      switch (op) { case '+': x = a + b; break; case '-': x = a - b; break; case '*': x = ty === 'int' ? Math.imul(a, b) : a * b; break; case '/': x = a / b; break; default: x = a % b; }
      if (ty === 'int') x = x | 0; else if (ty === 'long') x = Math.trunc(x) + 0;
      return V(ty, x);
    }
    function compare(op, l, r, nd){
      var a = l.v, b = r.v;
      if (op === '==' || op === '!=') {
        if (l.t === 'String' && r.t === 'String') throw new Err('追蹤器不示範用 == 比較字串', nd.line);
        if (isArr(l.t) && a) a = a.id; if (isArr(r.t) && b) b = b.id;
        return V('boolean', op === '==' ? a === b : a !== b);
      }
      num(l, nd); num(r, nd);
      return V('boolean', op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b);
    }
    function ev(nd){ var v = ev0(nd); nd._v = v; return v; }
    function ev0(nd){
      var a, b, x, ref;
      switch (nd.n) {
        case 'Lit': return nd.val;
        case 'Paren': return ev(nd.e);
        case 'Name':
          ref = find(nd.name); if (!ref) throw new Err(nd.name + ' cannot be resolved to a variable', nd.line);
          if (!ref.val) throw new Err('The local variable ' + nd.name + ' may not have been initialized', nd.line);
          return ref.val;
        case 'Idx': ref = slot(nd); if (!quiet) rd.push([ref.arr.id, ref.i]); return V(elem(ref.arr.t), ref.arr.a[ref.i]);
        case 'Fld':
          if (nd.o.n === 'Name' && !find(nd.o.name)) {
            if (nd.o.name === 'Math' && nd.name === 'PI') return V('double', Math.PI);
            if (nd.o.name === 'Integer' && nd.name === 'MAX_VALUE') return V('int', 2147483647);
            if (nd.o.name === 'Integer' && nd.name === 'MIN_VALUE') return V('int', -2147483648);
          }
          a = ev(nd.o);
          if (isArr(a.t) && nd.name === 'length') { if (!a.v) throw new Thrown('NullPointerException', ''); return V('int', a.v.a.length); }
          throw new Err('不支援 ' + nd.name, nd.line);
        case 'Bin':
          nd.r._v = null; a = ev(nd.l); b = ev(nd.r);
          return /^[-+*\/%]$/.test(nd.op) ? arith(nd.op, a, b, nd) : compare(nd.op, a, b, nd);
        case 'Log':
          clear(nd.r); a = ev(nd.l); if (a.t !== 'boolean') throw new Err('這裡需要 boolean', nd.line);
          if (nd.op === '&&' ? !a.v : a.v) return V('boolean', a.v);
          b = ev(nd.r); if (b.t !== 'boolean') throw new Err('這裡需要 boolean', nd.line); return V('boolean', b.v);
        case 'Un':
          a = ev(nd.e); if (nd.op === '!') { if (a.t !== 'boolean') throw new Err('! 只能用在 boolean', nd.line); return V('boolean', !a.v); }
          num(a, nd); x = a.t === 'char' ? 'int' : a.t; return nd.op === '-' ? V(x, x === 'int' ? (-a.v) | 0 : -a.v) : V(x, a.v);
        case 'Cast':
          a = num(ev(nd.e), nd);
          if (nd.ty === 'double') return V('double', a.v);
          if (nd.ty === 'char') return V('char', Math.trunc(a.v) & 0xffff);
          if (nd.ty === 'int') return V('int', a.t === 'double' ? (isNaN(a.v) ? 0 : Math.max(-2147483648, Math.min(2147483647, Math.trunc(a.v))) + 0) : a.v | 0);
          return V('long', Math.trunc(a.v) + 0);
        case 'Tern': clear(nd.x); clear(nd.y); a = ev(nd.c); return ev(a.v ? nd.x : nd.y);
        case 'Inc':
          ref = slot(nd.e); a = get(ref); num(a, nd); x = a.v + (nd.op === '++' ? 1 : -1);
          b = V(a.t, a.t === 'int' ? x | 0 : a.t === 'char' ? x & 0xffff : x); nd._old = a; put(ref, b); nd._new = b; return nd.pre ? b : a;
        case 'Asg':
          ref = slot(nd.l); nd._old = ref.arr || ref.v.val ? get(ref) : null;
          if (nd.op === '=') a = fit(nd.r.n === 'ArrLit' ? ev(nd.r) : ev(nd.r), ref.arr ? elem(ref.arr.t) : ref.v.t, nd.line, nd.r.n === 'Lit');
          else {
            b = ev(nd.r); x = arith(nd.op.charAt(0), nd._old, b, nd); a = nd._old.t === x.t ? x : nd._old.t === 'int' ? V('int', Math.trunc(x.v) | 0) : fit(x, nd._old.t, nd.line);
          }
          put(ref, a); nd._new = a; return a;
        case 'ArrLit':
          x = elem(nd.ty); a = nd.el.map(function(e){ var v = ev(e); return fit(v, x, nd.line, e.n === 'Lit').v; }); return newArr(nd.ty, a);
        case 'NewArr':
          a = nd.dims.map(function(d){ return ev(d).v; });
          return (function mk(ty, k){
            if (a[k] < 0) throw new Thrown('NegativeArraySizeException', String(a[k]));
            var q = [], et = elem(ty); for (var z = 0; z < a[k]; z++) q.push(k + 1 < a.length ? mk(et, k + 1).v : zero(et)); return newArr(ty, q);
          })(nd.ty, 0);
        case 'New':
          if (nd.ty === 'Scanner') return V('Scanner', {}); if (nd.ty === 'String') return ev(nd.args[0]);
          throw new Err('不支援 new ' + nd.ty, nd.line);
        case 'Call': return call(nd);
      }
      throw new Err('不支援的寫法', nd.line);
    }
    function clear(nd){ nd._v = undefined; ['l','r','e','o','i','c','x','y'].forEach(function(k){ if (nd[k] && nd[k].n) clear(nd[k]); }); if (nd.args) nd.args.forEach(clear); }
    function slot(nd){
      if (nd.n === 'Paren') return slot(nd.e);
      if (nd.n === 'Name') { var v = find(nd.name); if (!v) throw new Err(nd.name + ' cannot be resolved to a variable', nd.line); return { v:v, name:nd.name }; }
      if (nd.n !== 'Idx') throw new Err('等號左邊必須是變數或陣列元素', nd.line);
      var b = ev(nd.o), i = ev(nd.i); if (!isArr(b.t)) throw new Err('只有陣列可以用 [ ]', nd.line);
      if (!b.v) throw new Thrown('NullPointerException', ''); if (i.t !== 'int' && i.t !== 'char') throw new Err('索引必須是 int', nd.line);
      if (i.v < 0 || i.v >= b.v.a.length) throw new Thrown('ArrayIndexOutOfBoundsException', 'Index ' + i.v + ' out of bounds for length ' + b.v.a.length);
      return { arr:b.v, i:i.v };
    }
    function get(r){ if (r.arr) return V(elem(r.arr.t), r.arr.a[r.i]); return r.v.val; }
    function put(r, v){ if (r.arr) { r.arr.a[r.i] = v.v; wr.push([r.arr.id, r.i]); } else { r.v.val = v; chg.push(r.name); } }

    function print(s, kind){ if (s !== '') out.push(kind ? { s:s, k:kind } : { s:s }); }
    function call(nd){
      var nm = nd.name, ob = nd.o, a, s, x, y;
      if (ob.n === 'Fld' && ob.o.n === 'Name' && ob.o.name === 'System') {
        a = nd.args.map(ev);
        if (nm === 'printf') s = format(a[0].v, a.slice(1));
        else { s = a.length ? (a[0].t === 'char[]' ? String.fromCharCode.apply(null, a[0].v.a) : str(a[0])) : ''; if (nm === 'println') s += '\n'; else if (nm !== 'print') throw new Err('不支援 ' + nm, nd.line); }
        nd._out = s; print(s, ob.name === 'err' ? 'er' : ''); return V('void', null);
      }
      if (ob.n === 'Name' && !find(ob.name)) {
        a = nd.args.map(ev); x = a[0]; y = a[1];
        if (ob.name === 'Math') {
          var both = a.some(function(q){ return q.t === 'double'; }) ? 'double' : a.some(function(q){ return q.t === 'long'; }) ? 'long' : 'int';
          switch (nm) {
            case 'max': return V(both, Math.max(x.v, y.v)); case 'min': return V(both, Math.min(x.v, y.v)); case 'abs': return V(both, Math.abs(x.v));
            case 'pow': return V('double', Math.pow(x.v, y.v)); case 'sqrt': return V('double', Math.sqrt(x.v)); case 'ceil': return V('double', Math.ceil(x.v)); case 'floor': return V('double', Math.floor(x.v));
            case 'round': return V('long', Math.floor(x.v + 0.5)); case 'floorMod': return V('int', ((x.v % y.v) + y.v) % y.v);
          }
        }
        if (ob.name === 'Arrays') {
          if (nm === 'toString') return V('String', x.v ? '[' + x.v.a.map(function(q){ return raw(elem(x.t), q); }).join(', ') + ']' : 'null');
          if (nm === 'sort') { x.v.a.sort(function(p, q){ return p < q ? -1 : p > q ? 1 : 0; }); x.v.a.forEach(function(_, i){ wr.push([x.v.id, i]); }); return V('void', null); }
          if (nm === 'fill') { x.v.a = x.v.a.map(function(_, i){ wr.push([x.v.id, i]); return fit(y, elem(x.t), nd.line).v; }); return V('void', null); }
          if (nm === 'copyOf') { s = x.v.a.slice(0, y.v); while (s.length < y.v) s.push(zero(elem(x.t))); return newArr(x.t, s); }
          if (nm === 'equals') return V('boolean', x.v.a.length === y.v.a.length && x.v.a.every(function(q, i){ return q === y.v.a[i]; }));
        }
        throw new Err('不支援 ' + ob.name + '.' + nm, nd.line);
      }
      ob = ev(ob); a = nd.args.map(ev); x = a[0]; y = a[1];
      if (ob.t === 'Scanner') {
        if (!input.length) throw new Thrown('NoSuchElementException', '');
        s = input[0];
        if (nm === 'nextInt' && !/^-?\d+$/.test(s)) throw new Thrown('InputMismatchException', '');
        if (nm === 'nextDouble' && !/^-?\d*\.?\d+$/.test(s)) throw new Thrown('InputMismatchException', '');
        input.shift(); eaten.push(s); print(s + '\n', 'in');
        return nm === 'nextInt' ? V('int', parseInt(s, 10)) : nm === 'nextDouble' ? V('double', parseFloat(s)) : V('String', s);
      }
      if (ob.t === 'String') {
        if (ob.v === null) throw new Thrown('NullPointerException', ''); s = ob.v;
        switch (nm) {
          case 'length': return V('int', s.length);
          case 'charAt': if (x.v < 0 || x.v >= s.length) throw new Thrown('StringIndexOutOfBoundsException', 'Index ' + x.v + ' out of bounds for length ' + s.length); if (!quiet && nd.o.n === 'Name') rd.push(['s:' + nd.o.name, x.v]); return V('char', s.charCodeAt(x.v));
          case 'indexOf': return V('int', s.indexOf(x.t === 'char' ? String.fromCharCode(x.v) : x.v, y ? y.v : 0));
          case 'substring': y = y ? y.v : s.length; if (x.v < 0 || y > s.length || x.v > y) throw new Thrown('StringIndexOutOfBoundsException', 'Range [' + x.v + ', ' + y + ') out of bounds for length ' + s.length); return V('String', s.substring(x.v, y));
          case 'toUpperCase': return V('String', s.toUpperCase()); case 'toLowerCase': return V('String', s.toLowerCase());
          case 'equals': return V('boolean', s === x.v); case 'equalsIgnoreCase': return V('boolean', s.toLowerCase() === x.v.toLowerCase());
          case 'isEmpty': return V('boolean', s === ''); case 'strip': case 'trim': return V('String', s.trim());
        }
      }
      throw new Err('不支援 ' + nm + '()', nd.line);
    }

    /* ---------------- 說明文字 ---------------- */
    function S(nd){ return src.slice(nd.a, nd.b).replace(/\s+/g, ' '); }
    function sub(nd){                                /* 把變數換成目前的值 */
      switch (nd.n) {
        case 'Lit': return S(nd);
        case 'Paren': return '(' + sub(nd.e) + ')';
        case 'Bin': case 'Log': return sub(nd.l) + ' ' + nd.op + ' ' + sub(nd.r);
        case 'Un': return nd.op + sub(nd.e);
        case 'Cast': return '(' + nd.ty + ') ' + sub(nd.e);
        case 'Call': if (nd.o.n === 'Name' && nd.o.name === 'Math') return 'Math.' + nd.name + '(' + nd.args.map(sub).join(', ') + ')';
      }
      return nd._v === undefined || nd._v === null || isArr(nd._v.t) ? S(nd) : show(nd._v);
    }
    function red(nd){                                /* 兩側都算完，只剩比較或邏輯運算 */
      if (nd.n === 'Paren') return '(' + red(nd.e) + ')';
      if (nd.n === 'Log') return red(nd.l) + ' ' + nd.op + ' ' + red(nd.r);
      if (nd.n === 'Un' && nd.op === '!') return '!' + red(nd.e);
      if (nd.n === 'Bin' && !/^[-+*\/%]$/.test(nd.op)) return val(nd.l) + ' ' + nd.op + ' ' + val(nd.r);
      return val(nd);
    }
    function val(nd){ return nd._v === undefined || nd._v === null || isArr(nd._v.t) ? S(nd) : show(nd._v); }
    function skipped(nd){ return nd.n === 'Log' && (nd.r._v === undefined) ? '（' + nd.op + ' 左邊已經決定結果，右邊不用算）' : ''; }
    function code(s){ return '<code class="inl">' + esc(s) + '</code>'; }
    function tf(v){ return '<b class="tr-' + (v ? 't' : 'f') + '">' + v + '</b>'; }
    function chain(nd, noSrc){                       /* a[j] > a[j + 1] → 50 > 20 */
      var q = noSrc ? [] : [code(S(nd))], last = S(nd), x = sub(nd);
      if (x !== last) { q.push(esc(x)); last = x; }
      x = red(nd); if (x !== last && x !== show(nd._v)) q.push(esc(x));
      return q;
    }
    function condNote(nd){ return chain(nd).concat(tf(nd._v.v)).join(' → ') + skipped(nd); }
    function lhs(nd){ return nd.n === 'Idx' ? lhs(nd.o) + '[' + show(nd.i._v) + ']' : S(nd); }
    function valueNote(nd){ var q = chain(nd, true), v = show(nd._v); return q.filter(function(x){ return x !== esc(v); }); }
    function exprNote(nd){
      if (nd.n === 'Inc') return code(S(nd)) + ' → ' + esc(lhs(nd.e)) + ' 從 ' + esc(show(nd._old)) + ' 變成 <b>' + esc(show(nd._new)) + '</b>';
      if (nd.n === 'Asg') {
        if (isArr(nd._new.t)) return code(S(nd)) + ' → ' + esc(lhs(nd.l)) + ' 改指向' + (nd.r.n === 'Name' ? '和 ' + nd.r.name + ' 相同的陣列' : '新的陣列');
        var q = nd.op === '=' ? valueNote(nd.r) : [esc(show(nd._old) + ' ' + nd.op.charAt(0) + ' ' + (nd.r.n === 'Bin' ? '(' + sub(nd.r) + ')' : sub(nd.r)))];
        return [code(S(nd))].concat(q).join(' → ') + ' → ' + esc(lhs(nd.l)) + ' 變成 <b>' + esc(show(nd._new)) + '</b>' + (nd.l.n === 'Idx' && nd._old && !(nd._old.t === 'char' && nd._old.v === 0) ? '（原本是 ' + esc(show(nd._old)) + '）' : '');
      }
      if (nd.n === 'Call' && nd._out != null) {
        var s = nd._out, vis = s.replace(/\n$/, '');
        if (s === '\n') return '換行';
        var pre = nd.name !== 'printf' && nd.args.length && nd._v && nd.args[0]._v.t !== 'String' && !/^(Lit|Name)$/.test(nd.args[0].n) ? chain(nd.args[0]).join(' → ') + ' → ' : '';
        return pre + '印出 <b>' + esc(vis === '' ? '（空字串）' : /^\s|\s$/.test(vis) ? '"' + vis + '"' : vis).replace(/\n/g, '⏎') + '</b>' + (/\n$/.test(s) && nd.name !== 'print' ? '，然後換行' : '');
      }
      return '執行 ' + code(S(nd));
    }
    function varNote(s){
      return s.ds.map(function(d){
        var e = d.init, v = e && e._v;
        if (!e) return '宣告 <b>' + d.name + '</b>，還沒有值';
        if (v.t === 'Scanner') return '準備好從鍵盤讀取輸入';
        if (isArr(d.ty)) {
          if (e.n === 'Name') return '<b>' + d.name + '</b> 只是指向和 ' + e.name + ' <b>同一個陣列</b>，沒有複製';
          var n = v.v.a.length;
          return isArr(elem(d.ty)) ? '建立二維陣列 <b>' + d.name + '</b>：' + n + ' 列' + (v.v.a[0] ? '、每列 ' + v.v.a[0].a.length + ' 格' : '')
            : '建立陣列 <b>' + d.name + '</b>：' + n + ' 格' + (e.n === 'NewArr' ? '，每格預設是 ' + esc(raw(elem(d.ty), zero(elem(d.ty)))) : '');
        }
        if (e.n === 'Call' && eaten.length && /^next/.test(e.name)) return '讀入 <b>' + esc(show(v)) + '</b>，放進 ' + d.name;
        var q = e.n === 'Lit' ? [] : [code(S(e))].concat(valueNote(e));
        if (e.n === 'Lit' && v.t === d.ty) return '宣告 <b>' + d.name + '</b> = <b>' + esc(show(v)) + '</b>';
        if (e._v.t !== d.ty) return (q.length ? q.join(' → ') + ' → ' : '') + esc(show(e._v)) + ' 放進 ' + d.ty + '，<b>' + d.name + '</b> 是 <b>' + esc(show(find(d.name).val)) + '</b>';
        return q.join(' → ') + ' → <b>' + d.name + '</b> = <b>' + esc(show(v)) + '</b>';
      }).join('；');
    }

    /* ---------------- 記錄一步 ---------------- */
    function quietly(text){
      quiet++;
      try { if (!cache[text]) cache[text] = parse(text, true); clear(cache[text]); return ev(cache[text]); }
      catch (e) { return null; }
      finally { quiet--; }
    }
    function say(line, kind){
      var s = o.say, k = s && [line + kind, (kind === 't' || kind === 'f') ? line + 'c' : '', String(line)].filter(function(x){ return x && s[x] != null; })[0];
      if (k == null) return null;
      return s[k].replace(/\{([^{}]+)\}/g, function(_, e){ var v = quietly(e); return v ? esc(str(v)) : '—'; });
    }
    function mask(e, a){                             /* 逐格計算條件，_k 是格子的索引；變數不在範圍內時傳回 null */
      var ok = true, m = a.map(function(_, i){ scopes.push({ _k:{ t:'int', val:V('int', i) } }); var v = quietly(e); scopes.pop(); if (!v) ok = false; return !!(v && v.v); });
      return ok ? m : null;
    }
    function copyArr(x){ return { id:x.id, t:x.t, a:isArr(elem(x.t)) ? x.a.map(function(r){ return r ? copyArr(r) : null; }) : x.a.map(function(q){ return raw(elem(x.t), q); }) }; }
    function emit(line, kind, note, c){
      if (steps.length >= max) throw STOP;
      var st = { line:line, kind:kind, c:c || null, vals:{}, arrs:{}, chg:chg, rd:rd, wr:wr, o:out.length, key:line + kind };
      scopes.forEach(function(sc){
        Object.keys(sc).forEach(function(nm){
          var v = sc[nm]; if (v.t === 'Scanner') return;
          if (isArr(v.t)) { st.arrs[nm] = v.val && v.val.v ? copyArr(v.val.v) : null; return; }
          st.vals[nm] = v.val ? show(v.val) : '?';
          if (v.t === 'String' && cells[nm]) st.arrs[nm] = v.val && v.val.v != null ? { id:'s:' + nm, t:'String', a:v.val.v.split('') } : null;
        });
      });
      var extra = say(line, kind);
      st.note = extra == null ? note : extra.charAt(0) === '=' ? extra.slice(1) : note + '。' + extra;
      (o.arr || []).forEach(function(ar){
        var x = st.ptr || (st.ptr = {});
        x[ar.name] = (ar.ptr || []).map(function(e){ var v = quietly(e); return v && v.t === 'int' ? { e:e, i:v.v } : null; }).filter(Boolean);
        ['row', 'col'].forEach(function(d){ if (ar[d]) { var v = quietly(ar[d]); if (v && v.t === 'int') x[ar.name][d] = v.v; } });
        if (!st.arrs[ar.name]) return;
        if (ar.done) {
          var m = mask(ar.done, st.arrs[ar.name].a);
          if (m) doneOnce[ar.name] = true; else m = st.arrs[ar.name].a.map(function(){ return !!doneOnce[ar.name]; });
          (st.done || (st.done = {}))[ar.name] = m;
        }
        if (ar.dim) (st.dim || (st.dim = {}))[ar.name] = mask(ar.dim, st.arrs[ar.name].a);
      });
      if (o.table && kind !== 'e') {
        var hit = o.table.at.some(function(a){ a = String(a); return a === st.key || a === String(line) || (a === line + 'c' && (kind === 't' || kind === 'f')); });
        if (hit) st.row = o.table.cols.map(function(e){ var v = quietly(e); return v ? str(v) : '—'; });
      }
      rd = []; wr = []; chg = [];
      steps.push(st);
    }
    var deep = prog.loops.reduce(function(m, l){ return Math.max(m, l.depth); }, 0);
    function lv(s){ return !deep ? '' : '<span class="tr-lv' + (s.dep ? ' in' : '') + '">' + (s.dep === 0 ? '外層' : s.dep === deep ? '內層' : '中層') + '</span> '; }
    function rng(nd){ return nd.c1 == null ? null : [nd.c0, nd.c1]; }

    /* ---------------- 敘述 ---------------- */
    function scoped(f){ scopes.push({}); var r = f(); scopes.pop(); return r; }   /* 例外時不收回，才看得到當下的變數 */
    function test(nd){ curLine = nd.line; var v = ev(nd); if (v.t !== 'boolean') throw new Err('Type mismatch: cannot convert from ' + v.t + ' to boolean', nd.line); return v.v; }
    function body(s){ return s.n === 'Block' ? exec(s) : scoped(function(){ return exec(s); }); }
    function exec(s){
      var r, n, go;
      if (s.n !== 'Block') curLine = s.line;
      switch (s.n) {
        case 'Empty': return;
        case 'Block': return scoped(function(){ for (var i = 0; i < s.body.length; i++) { var q = exec(s.body[i]); if (q) return q; } });
        case 'Var':
          s.ds.forEach(function(d){ var v = null; eaten = []; if (d.init) v = fit(ev(d.init), d.ty, s.line, d.init.n === 'Lit' || d.init.n === 'Un'); declare(d.name, d.ty, v, s.line); });
          emit(s.line, 's', varNote(s)); return;
        case 'Expr': ev(s.e); emit(s.line, 's', exprNote(s.e)); return;
        case 'If':
          go = test(s.cond); emit(s.cond.line, go ? 't' : 'f', condNote(s.cond) + (go ? '，執行 if 的內容' : s.el ? '，改看 else' : '，跳過 if 的內容'), rng(s.cond));
          return go ? body(s.th) : s.el ? body(s.el) : undefined;
        case 'While':
          for (n = 1; ; n++) {
            go = test(s.cond); emit(s.line, go ? 't' : 'f', lv(s) + '條件 ' + condNote(s.cond) + (go ? '，進入第 ' + n + ' 圈' : '，離開迴圈'), rng(s.cond));
            if (!go) return; r = body(s.body); if (r === BREAK) return;
          }
        case 'Do':
          for (n = 1; ; n++) {
            r = body(s.body); if (r === BREAK) return;
            go = test(s.cond); emit(s.cond.line, go ? 't' : 'f', lv(s) + '條件 ' + condNote(s.cond) + (go ? '，回到 do 做第 ' + (n + 1) + ' 圈' : '，離開迴圈'), rng(s.cond));
            if (!go) return;
          }
        case 'For':
          return scoped(function(){
            if (s.init) {
              if (s.init.n === 'Var') { s.init.ds.forEach(function(d){ declare(d.name, d.ty, d.init ? fit(ev(d.init), d.ty, s.line, true) : null, s.line); }); emit(s.line, 'i', lv(s) + '① 初值 ' + varNote(s.init).replace(/^宣告 /, ''), rng(s.init)); }
              else { ev(s.init.e); emit(s.line, 'i', lv(s) + '① 初值：' + exprNote(s.init.e), rng(s.init)); }
            }
            for (n = 1; ; n++) {
              go = s.cond ? test(s.cond) : true;
              emit(s.line, go ? 't' : 'f', lv(s) + '② 條件 ' + (s.cond ? condNote(s.cond) : '省略，視為 true') + (go ? '，進入第 ' + n + ' 圈' : '，離開迴圈'), s.cond ? rng(s.cond) : null);
              if (!go) return; r = body(s.body); if (r === BREAK) return;
              if (s.upd.length) { curLine = s.line; s.upd.forEach(ev); emit(s.line, 'u', lv(s) + '③ 更新 ' + s.upd.map(exprNote).join('；') + '，回到條件', [s.upd[0].c0, s.upd[s.upd.length - 1].c1]); }
            }
          });
        case 'ForEach':
          var arr = ev(s.e).v, et = elem(arr.t), tag = S(s.e); rd = [];
          for (n = 0; n < arr.a.length; n++) {
            r = scoped(function(){ declare(s.name, s.ty, fit(V(et, arr.a[n]), s.ty, s.line), s.line); rd.push([arr.id, n]); emit(s.line, 't', '第 ' + (n + 1) + ' 圈：' + s.name + ' 拿到 ' + esc(tag) + '[' + n + '] 的值 <b>' + esc(show(find(s.name).val)) + '</b>', rng(s.head)); return body(s.body); });
            if (r === BREAK) return;
          }
          emit(s.line, 'f', '每一格都拿過了，離開迴圈', rng(s.head)); return;
        case 'Break': emit(s.line, 's', '<b>break</b>：立刻離開迴圈'); return BREAK;
        case 'Continue': emit(s.line, 's', '<b>continue</b>：跳過這一圈剩下的部分'); return CONT;
      }
    }
    var stopped = false;
    try {
      for (var i = 0; i < prog.body.length; i++) exec(prog.body[i]);
      if (o.end !== false) emit(-1, 'e', '程式執行完畢');
    } catch (e) {
      if (e === STOP) { stopped = true; steps[steps.length - 1].note += '。<b class="tr-f">示範到這裡停止，實際上程式會一直跑下去</b>'; }
      else if (e instanceof Thrown) {
        lastExc = 'java.' + (/^(Input|NoSuch|Missing|Illegal)/.test(e.cls) ? 'util' : 'lang') + '.' + e.cls + (e.msg ? ': ' + e.msg : '');
        out.push({ s:(out.length && !/\n$/.test(out[out.length - 1].s) ? '\n' : '') + 'Exception in thread "main" ' + lastExc + '\n', k:'er' });
        emit(curLine, 'x', '<b class="tr-f">拋出例外 ' + esc(e.cls + (e.msg ? ': ' + e.msg : '')) + '</b>，程式中止');
      } else throw e;
    }
    return { steps:steps, out:out, exc:lastExc, stopped:stopped, loops:prog.loops, order:order, kinds:kinds, code:src.split('\n'),
             text:out.filter(function(x){ return !x.k; }).map(function(x){ return x.s; }).join('') };
  }

  global.JRun = { run:run, parse:parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.JRun;
})(typeof window !== 'undefined' ? window : globalThis);
