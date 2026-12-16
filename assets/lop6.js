(function () {
  'use strict';
  var L = window.LESSON;
  if (!L) return;

  /* ---------- Lưu tiến độ trên máy của học sinh ---------- */
  var KEY = 'lop6hk1-' + L.id + '-v1', store;
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  if (!store.c) store.c = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  /* ---------- Tiện ích ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html) { var b = el('button', cls, html); b.type = 'button'; return b; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
  var uid = 0;
  var KHEN = ['Đúng rồi!', 'Chính xác!', 'Giỏi lắm!', 'Tuyệt vời!'];

  function normNum(s) {
    s = String(s).replace(/\s+/g, '').replace(/[−–—]/g, '-');
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    return parseFloat(s);
  }
  function normText(s) {
    return String(s).normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?;,]+$/g, '').replace(/\s+/g, ' ').trim();
  }
  function fillRight(q, v) {
    if (q.kind === 'text') { var t = normText(v); return q.ans.some(function (a) { return normText(a) === t; }); }
    var n = normNum(v); if (n === null) return false;
    return q.ans.some(function (a) { return normNum(a) === n; });
  }
  function fmt10(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }

  /* ---------- Một câu hỏi ---------- */
  function makeQ(q, n, mode, onDone) {
    var box = el('div', 'cau');
    var head = el('div', 'cau-de');
    head.appendChild(el('span', 'cau-so', String(n)));
    head.appendChild(el('div', 'cau-hoi', q.q));
    box.appendChild(head);
    var body = el('div', 'cau-than'); box.appendChild(body);
    var kq = el('div', 'kq'); kq.hidden = true; kq.setAttribute('role', 'status');
    var api = { box: box, q: q, done: false, right: false };
    var lock = function () {};
    var checkBtn = null;

    function finish(isRight, correctHtml) {
      if (api.done) return;
      api.done = true; api.right = isRight; lock();
      if (checkBtn) checkBtn.hidden = true;
      if (api.hintBtn) { api.hintBtn.hidden = true; }
      box.classList.remove('thieu');
      box.classList.add(isRight ? 'dung' : 'sai');
      kq.hidden = false;
      kq.innerHTML = '<strong>' + (isRight ? pick(KHEN) : (api.blank ? 'Em chưa làm câu này.' : 'Chưa đúng.')) + '</strong>' +
        (isRight ? '' : ' Đáp án đúng: <b>' + correctHtml + '</b>.') +
        (q.why ? '<div class="vi-sao">' + q.why + '</div>' : '');
      if (onDone) onDone(isRight);
    }
    function addCheck(isReady) {
      if (mode !== 'luyen') return;
      checkBtn = btn('nut', 'Kiểm tra');
      checkBtn.addEventListener('click', function () {
        if (!isReady()) { box.classList.add('thieu'); return; }
        api.grade();
      });
      return checkBtn;
    }

    if (q.t === 'mc' || q.t === 'tf') {
      var opts = q.t === 'tf'
        ? [{ x: 'Đúng', ok: q.ok === true }, { x: 'Sai', ok: q.ok === false }]
        : q.a.map(function (x, i) { return { x: x, ok: i === (q.ok || 0) }; });
      if (q.t === 'mc' && !q.keep) opts = shuffle(opts);
      var wrap = el('div', 'chon'), chosen = null, btns = [];
      opts.forEach(function (o, i) {
        var b = btn('lua', '<span class="chu-cai">' + 'ABCD'[i] + '</span><span>' + o.x + '</span>');
        b._o = o;
        b.addEventListener('click', function () {
          if (api.done) return;
          box.classList.remove('thieu');
          chosen = b;
          btns.forEach(function (x) { x.classList.toggle('da-chon', x === b); });
          if (mode === 'luyen') api.grade();
        });
        btns.push(b); wrap.appendChild(b);
      });
      body.appendChild(wrap);
      api.answered = function () { return !!chosen; };
      api.grade = function () {
        api.blank = !chosen;
        var ok = chosen && chosen._o.ok;
        btns.forEach(function (b) {
          if (b._o.ok) b.classList.add('la-dung');
          else if (b === chosen) b.classList.add('la-sai');
        });
        var right = opts.filter(function (o) { return o.ok; })[0];
        finish(!!ok, right ? right.x : '');
      };
      lock = function () { btns.forEach(function (b) { b.disabled = true; }); };
      api.solve = function (ok) {
        var pickB = btns.filter(function (b) { return b._o.ok === !!ok; })[0];
        if (pickB) pickB.click();
      };
    }

    else if (q.t === 'fill') {
      var row = el('div', 'dien'), inp = el('input');
      inp.type = 'text'; inp.id = 'q' + (++uid); inp.autocomplete = 'off';
      inp.setAttribute('inputmode', q.kind === 'text' ? 'text' : 'decimal');
      inp.setAttribute('aria-label', 'Câu trả lời câu ' + n);
      inp.placeholder = q.kind === 'text' ? 'Gõ câu trả lời' : 'Gõ số';
      inp.addEventListener('input', function () { box.classList.remove('thieu'); });
      row.appendChild(inp);
      if (q.unit) row.appendChild(el('span', '', q.unit));
      body.appendChild(row);
      api.answered = function () { return inp.value.trim() !== ''; };
      api.grade = function () {
        api.blank = inp.value.trim() === '';
        finish(fillRight(q, inp.value), String(q.ans[0]).replace('-', '−') + (q.unit ? ' ' + q.unit : ''));
      };
      lock = function () { inp.disabled = true; };
      var c2 = addCheck(api.answered);
      if (c2) {
        row.appendChild(c2);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (!api.done) c2.click(); } });
      }
      api.solve = function (ok) { inp.value = ok ? String(q.ans[0]) : 'sai'; if (checkBtn) checkBtn.click(); };
    }

    else if (q.t === 'order') {
      var tiles = q.items.map(function (x) { return { x: x }; }), sh = shuffle(tiles), tries = 0;
      while (tiles.length > 1 && tries++ < 8 && sh.every(function (t, i) { return t.x === q.items[i]; })) sh = shuffle(tiles);
      var dong = el('div', 'dong'), kho = el('div', 'kho');
      dong.setAttribute('aria-label', 'Câu trả lời của em');
      sh.forEach(function (t) {
        var b = btn('manh', t.x); b._x = t.x; t.b = b;
        b.addEventListener('click', function () {
          if (api.done) return;
          (b.parentNode === kho ? dong : kho).appendChild(b); box.classList.remove('thieu');
        });
        kho.appendChild(b);
      });
      body.appendChild(dong); body.appendChild(kho);
      api.answered = function () { return kho.children.length === 0; };
      api.grade = function () {
        api.blank = dong.children.length === 0;
        var cur = [].map.call(dong.children, function (c) { return c._x; });
        finish(cur.length === q.items.length && cur.every(function (x, i) { return x === q.items[i]; }), q.items.join(q.sep || ' '));
      };
      lock = function () { tiles.forEach(function (t) { t.b.disabled = true; }); };
      var c3 = addCheck(api.answered); if (c3) body.appendChild(c3);
      api.solve = function (ok) {
        var seq = ok ? q.items.slice() : q.items.slice().reverse();
        seq.forEach(function (x) { var b = [].filter.call(kho.children, function (c) { return c._x === x; })[0]; if (b) b.click(); });
        if (checkBtn) checkBtn.click();
      };
    }

    else if (q.t === 'match') {
      var rights = shuffle(q.pairs.map(function (p) { return p[1]; })), rows = [];
      var nw = el('div', 'noi');
      shuffle(q.pairs).forEach(function (p) {
        var r = el('div', 'noi-hang'), id = 'tl' + (++uid);
        var lb = el('label', '', p[0]); lb.setAttribute('for', id);
        var s = el('select'); s.id = id;
        s.appendChild(new Option('Chọn…', ''));
        rights.forEach(function (x) { s.appendChild(new Option(x, x)); });
        s.addEventListener('change', function () { box.classList.remove('thieu'); });
        r.appendChild(lb); r.appendChild(s); nw.appendChild(r); rows.push({ p: p, s: s });
      });
      body.appendChild(nw);
      api.answered = function () { return rows.every(function (r) { return r.s.value !== ''; }); };
      api.grade = function () {
        api.blank = rows.every(function (r) { return r.s.value === ''; });
        var ok = true;
        rows.forEach(function (r) { var g = r.s.value === r.p[1]; if (!g) ok = false; r.s.classList.add(g ? 'la-dung' : 'la-sai'); });
        finish(ok, q.pairs.map(function (p) { return p[0] + ' – ' + p[1]; }).join('; '));
      };
      lock = function () { rows.forEach(function (r) { r.s.disabled = true; }); };
      var c4 = addCheck(api.answered); if (c4) body.appendChild(c4), c4.style.marginTop = '10px';
      api.solve = function (ok) {
        rows.forEach(function (r, i) { r.s.value = ok ? r.p[1] : rows[(i + 1) % rows.length].p[1]; });
        if (checkBtn) checkBtn.click();
      };
    }

    if (q.hint && mode === 'luyen') {
      var hb = btn('goi-y', 'Xem gợi ý'), hd = el('div', 'goi-y-nd', q.hint); hd.hidden = true;
      hb.addEventListener('click', function () { hd.hidden = !hd.hidden; hb.textContent = hd.hidden ? 'Xem gợi ý' : 'Ẩn gợi ý'; });
      api.hintBtn = hb; box.appendChild(hb); box.appendChild(hd);
    }
    box.appendChild(kq);
    return api;
  }

  /* ---------- Bài luyện tập của một chặng ---------- */
  var tests = {};
  function runQuiz(host) {
    var id = host.getAttribute('data-quiz'), qs = (L.quiz || {})[id] || [];
    host.innerHTML = '';
    host.appendChild(el('div', 'quiz-dau', '<h3>Luyện tập</h3><p>Trả lời xong câu nào, máy chấm ngay câu đó và giải thích vì sao.</p>'));
    var list = el('div', 'quiz-ds'), tong = el('div', 'tong'); tong.hidden = true;
    host.appendChild(list); host.appendChild(tong);
    var n = 0, r = 0, apis = [];
    qs.forEach(function (q, i) {
      var a = makeQ(q, i + 1, 'luyen', function (ok) { n++; if (ok) r++; if (n === qs.length) end(); });
      apis.push(a); list.appendChild(a.box);
    });
    tests[id] = apis;
    function end() {
      var old = store.c[id] ? store.c[id].r : 0;
      store.c[id] = { r: Math.max(r, old), n: qs.length }; save(); paint();
      var ratio = r / qs.length;
      var msg = ratio === 1 ? 'Xuất sắc! Em nắm chắc chặng này rồi.'
        : ratio >= 0.6 ? 'Khá tốt. Đọc lại lời giải thích ở các câu sai rồi đi tiếp nhé.'
        : 'Chưa sao cả. Đọc lại các thẻ kiến thức ở trên rồi bấm “Làm lại chặng này”.';
      tong.hidden = false; tong.innerHTML = '';
      tong.appendChild(el('div', 'diem-do', r + '/' + qs.length));
      tong.appendChild(el('p', '', msg));
      var hang = el('div', 'nut-hang');
      var again = btn('nut phu', 'Làm lại chặng này');
      again.addEventListener('click', function () { runQuiz(host); host.scrollIntoView({ block: 'start' }); });
      hang.appendChild(again);
      var sec = host.closest('.chang'), next = sec && sec.nextElementSibling;
      while (next && !next.classList.contains('chang')) next = next.nextElementSibling;
      if (next) { var go = el('a', 'nut', next.id === 'kiem-tra' ? 'Sang bài kiểm tra cuối' : 'Sang chặng tiếp theo'); go.href = '#' + next.id; hang.appendChild(go); }
      tong.appendChild(hang);
    }
  }

  /* ---------- Bài kiểm tra cuối giờ ---------- */
  function runExam(host) {
    var qs = shuffle(L.kt || []);
    host.innerHTML = '';
    host.appendChild(el('div', 'quiz-dau', '<h3>Bài kiểm tra ' + qs.length + ' câu</h3><p>Làm hết các câu rồi bấm “Nộp bài”. Máy chấm điểm theo thang 10 và chỉ ra phần em cần ôn lại.</p>'));
    var list = el('div', 'quiz-ds'), bao = el('div', 'bao'), tong = el('div', 'tong'); bao.hidden = true; tong.hidden = true;
    var apis = qs.map(function (q, i) { var a = makeQ(q, i + 1, 'thi'); list.appendChild(a.box); return a; });
    tests.kt = apis;
    var nop = btn('nut', 'Nộp bài'), asked = false;
    host.appendChild(list); host.appendChild(bao); host.appendChild(el('div', 'nut-hang')).appendChild(nop); host.appendChild(tong);
    nop.addEventListener('click', function () {
      var miss = []; apis.forEach(function (a, i) { a.box.classList.remove('thieu'); if (!a.answered()) { miss.push(i + 1); a.box.classList.add('thieu'); } });
      if (miss.length && !asked) {
        asked = true; bao.hidden = false;
        bao.textContent = 'Em còn ' + miss.length + ' câu chưa làm xong: câu ' + miss.join(', ') + '. Làm tiếp, hoặc bấm “Nộp bài” lần nữa nếu em vẫn muốn nộp.';
        apis[miss[0] - 1].box.scrollIntoView({ block: 'center' });
        return;
      }
      bao.hidden = true; nop.parentNode.hidden = true;
      var r = 0, weak = {};
      apis.forEach(function (a) { a.grade(); if (a.right) r++; else if (a.q.c) weak[a.q.c] = (weak[a.q.c] || 0) + 1; });
      var score = r / qs.length * 10;
      store.kt = { best: Math.max(score, store.kt ? store.kt.best : 0), last: score }; save(); paint();
      var msg = score >= 8 ? 'Rất tốt! Em đã nắm vững kiến thức học kì 1.'
        : score >= 5 ? 'Đạt yêu cầu. Ôn thêm các chặng dưới đây để điểm cao hơn.'
        : 'Em cần ôn lại. Hãy học lại các chặng dưới đây rồi làm lại bài kiểm tra.';
      tong.hidden = false; tong.innerHTML = '';
      tong.appendChild(el('div', 'diem-do', fmt10(score)));
      tong.appendChild(el('p', '', 'Em làm đúng ' + r + '/' + qs.length + ' câu. ' + msg));
      var ks = Object.keys(weak).sort();
      if (ks.length) {
        var ul = el('ul');
        ks.forEach(function (k) {
          var s = (L.chang || {})[k]; if (!s) return;
          ul.appendChild(el('li', '', '<a href="#chang-' + k + '">Ôn lại chặng ' + k + ': ' + s + '</a> (sai ' + weak[k] + ' câu)'));
        });
        tong.appendChild(ul);
      }
      var hang = el('div', 'nut-hang'), again = btn('nut phu', 'Làm lại bài kiểm tra');
      again.addEventListener('click', function () { runExam(host); host.scrollIntoView({ block: 'start' }); });
      hang.appendChild(again); tong.appendChild(hang);
      tong.scrollIntoView({ block: 'center' });
    });
  }

  /* ---------- Máy ra đề (luyện vô hạn) ---------- */
  function runGens(host) {
    var ids = (host.getAttribute('data-gens') || '').split(',').map(function (s) { return s.trim(); });
    var gens = (L.gens || []).filter(function (g) { return ids.indexOf(g.id) >= 0; });
    if (!gens.length) { host.hidden = true; return; }
    var cur = gens[0], item = null, streak = 0, total = 0, answered = false;
    host.innerHTML = '';
    host.appendChild(el('h3', '', 'Máy ra đề: luyện bao nhiêu câu cũng được'));
    host.appendChild(el('p', 'mo-ta', 'Mỗi lần bấm “Câu khác” là một đề mới. Máy chấm và giải từng bước.'));
    var loai = el('div', 'loai'); host.appendChild(loai);
    var de = el('div', 'de'), than = el('div', 'dien'), kq = el('div', 'kq'), dem = el('div', 'dem');
    de.setAttribute('aria-live', 'polite'); kq.hidden = true; kq.setAttribute('role', 'status');
    host.appendChild(de); host.appendChild(than); host.appendChild(kq); host.appendChild(dem);
    gens.forEach(function (g) {
      var b = btn('', g.ten); b.setAttribute('aria-pressed', String(g === cur));
      b.addEventListener('click', function () { cur = g; $$('button', loai).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); next(); });
      loai.appendChild(b);
    });
    function count() { dem.innerHTML = 'Đúng liên tiếp: <b>' + streak + '</b> câu. Tổng số câu đúng: <b>' + total + '</b>.'; }
    function done(ok) {
      if (answered) return; answered = true;
      if (ok) { streak++; total++; } else streak = 0;
      kq.hidden = false; kq.className = 'kq' + (ok ? ' ok' : '');
      kq.innerHTML = '<strong>' + (ok ? pick(KHEN) : 'Chưa đúng.') + '</strong>' + (ok ? '' : ' Đáp án đúng: <b>' + (item.opts ? item.opts[item.ok] : String(item.ans).replace('-', '−')) + '</b>.') + '<div class="vi-sao">' + item.why + '</div>';
      $$('input,button.lua,button.cham', than).forEach(function (x) { x.disabled = true; });
      var nx = btn('nut', 'Câu khác'); nx.addEventListener('click', next); than.appendChild(nx); nx.focus();
      count();
    }
    function next() {
      item = cur.make(); answered = false; kq.hidden = true; than.innerHTML = '';
      de.innerHTML = item.q;
      if (item.opts) {
        item.opts.forEach(function (o, i) { var b = btn('lua', '<span>' + o + '</span>'); b.addEventListener('click', function () { b.classList.add(i === item.ok ? 'la-dung' : 'la-sai'); done(i === item.ok); }); than.appendChild(b); });
      } else {
        var inp = el('input'); inp.type = 'text'; inp.id = 'may' + (++uid); inp.autocomplete = 'off'; inp.setAttribute('inputmode', 'text'); inp.placeholder = 'Gõ số'; inp.setAttribute('aria-label', 'Câu trả lời');
        var ck = btn('nut cham', 'Kiểm tra');
        var go = function () { if (inp.value.trim() === '') return; done(normNum(inp.value) === normNum(item.ans)); };
        ck.addEventListener('click', go); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (!answered) go(); } });
        than.appendChild(inp); if (item.unit) than.appendChild(el('span', '', item.unit)); than.appendChild(ck);
      }
    }
    next(); count();
  }

  /* ---------- Thanh 60 phút, điểm, đồng hồ ---------- */
  function paint() {
    var doneN = 0, all = 0;
    $$('.gio a[data-id]').forEach(function (a) {
      var id = a.getAttribute('data-id'), phu = $('.phu', a);
      if (id === 'kt') {
        if (store.kt) { a.classList.add('xong'); phu.innerHTML = fmt10(store.kt.best) + '<span class="dai"> điểm</span><span class="ngan">đ</span>'; }
        return;
      }
      all++;
      var s = store.c[id];
      if (s) { doneN++; a.classList.add('xong'); phu.innerHTML = '<span class="dai">đúng </span>' + s.r + '/' + s.n; }
    });
    var d = $('#diem-kt'), t = $('#tien-do');
    if (d) d.innerHTML = store.kt ? fmt10(store.kt.best) + '<small>điểm</small>' : '?<small>điểm</small>';
    if (t) t.textContent = 'Em đã xong ' + doneN + '/' + all + ' chặng.' + (store.kt ? ' Điểm kiểm tra cao nhất của em ở trên.' : ' Làm bài kiểm tra cuối để có điểm.');
  }

  function clock() {
    var b = $('#dong-ho'); if (!b) return;
    var left = 3600, endAt = 0, timer = null;
    function show() { var m = Math.floor(left / 60), s = left % 60; b.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
    function tick() {
      left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); show();
      if (left === 0) { clearInterval(timer); timer = null; b.classList.remove('chay'); b.classList.add('het'); b.textContent = 'Hết giờ'; b.setAttribute('aria-label', 'Đã hết 60 phút. Bấm để đặt lại đồng hồ.'); }
    }
    b.addEventListener('click', function () {
      if (b.classList.contains('het')) { b.classList.remove('het'); left = 3600; show(); b.setAttribute('aria-label', 'Đồng hồ 60 phút. Bấm để bắt đầu.'); return; }
      if (timer) { clearInterval(timer); timer = null; b.classList.remove('chay'); b.setAttribute('aria-label', 'Đồng hồ đang dừng. Bấm để chạy tiếp.'); }
      else { endAt = Date.now() + left * 1000; timer = setInterval(tick, 500); b.classList.add('chay'); b.setAttribute('aria-label', 'Đồng hồ đang chạy. Bấm để tạm dừng.'); }
    });
    show();
  }

  function spy() {
    if (!('IntersectionObserver' in window)) return;
    var links = {}; $$('.gio a[data-id]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { for (var k in links) links[k].removeAttribute('aria-current'); if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'true'); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.chang').forEach(function (s) { io.observe(s); });
  }

  /* ---------- Nghe phát âm tiếng Anh ---------- */
  function speech() {
    if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
    if (!$('[data-say]')) return;
    document.body.classList.add('co-loa');
    function voice() {
      var vs = []; try { vs = speechSynthesis.getVoices() || []; } catch (e) {}
      return vs.filter(function (v) { return /^en[-_]GB/i.test(v.lang); })[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
    }
    try { speechSynthesis.getVoices(); } catch (e) {}
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-say]') : null; if (!t) return;
      try {
        var u = new SpeechSynthesisUtterance(t.getAttribute('data-say')), v = voice();
        u.lang = v ? v.lang : 'en-GB'; if (v) u.voice = v; u.rate = 0.85;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (err) {}
    });
  }

  $$('.quiz[data-quiz]').forEach(runQuiz);
  var kt = $('#bai-kt'); if (kt) runExam(kt);
  $$('.may[data-gens]').forEach(runGens);
  paint(); clock(); spy(); speech();
  window.__lop6 = { tests: tests, store: function () { return store; } };
})();
