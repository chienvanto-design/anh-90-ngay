(function () {
'use strict';
var D = window.NGAY, ALL = [], BY = {};
D.forEach(function (d, i) { d.tu.forEach(function (t) { t.day = i + 1; ALL.push(t); BY[t.w] = t; }); });
var KEY = 'ta90_v1', INT = [0, 1, 3, 7, 14, 30, 60, 120];
var $ = function (s) { return document.querySelector(s); };
var app = $('#app');

/* ---------- ngày tháng & lưu trữ ---------- */
function ymd(d) { var m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (x < 10 ? '0' : '') + x; }
function today() { return ymd(new Date()); }
function addDays(s, n) { var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return ymd(d); }
function load() {
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.cards) return s; } catch (e) {}
  return { start: today(), done: [], cards: {}, log: {}, rate: 0.85 };
}
var S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function bump(k, n) { var t = today(); S.log[t] = S.log[t] || { l: 0, r: 0 }; S.log[t][k] += n; save(); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------- giọng đọc ---------- */
var voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  var vs = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
  voice = vs.filter(function (v) { return /Samantha|Ava|Allison|Google US|Enhanced|Premium/i.test(v.name) && /US/i.test(v.lang); })[0] ||
          vs.filter(function (v) { return v.lang.replace('_', '-') === 'en-US'; })[0] || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, slow) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; if (voice) u.voice = voice;
    u.rate = slow ? Math.max(0.4, S.rate * 0.65) : S.rate;
    speechSynthesis.speak(u);
  } catch (e) {}
}
/* ---------- hội thoại tuần ---------- */
var HT = window.HT || [], T = null, stopTalk = false;
function weekOpen(n) { return S.done.indexOf(n * 7) >= 0 || (n === 13 && S.done.indexOf(91) >= 0); }
function weekDone(n) { return !!(S.ht && S.ht[n]); }
function nextWeek() { for (var n = 1; n <= HT.length; n++) if (weekOpen(n) && !weekDone(n)) return n; return 0; }
function sayLine(text, who, cb) {
  if (!('speechSynthesis' in window)) { if (cb) setTimeout(cb, 600); return; }
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; if (voice) u.voice = voice;
    u.rate = S.rate; u.pitch = who === 'A' ? 0.85 : 1.15;
    if (cb) { u.onend = cb; u.onerror = cb; }
    speechSynthesis.speak(u);
  } catch (e) { if (cb) cb(); }
}
function playAll(from) {
  stopTalk = false; var d = HT[T.w - 1].d, i = from || 0;
  (function next() {
    if (stopTalk || i >= d.length) { markPlaying(-1); return; }
    var line = d[i]; markPlaying(i);
    var skip = T.role && line[0] === T.role;
    if (skip) { markPlaying(i); setTimeout(function () { if (!stopTalk) { i++; next(); } }, 3500); return; }
    sayLine(line[1], line[0], function () { setTimeout(function () { i++; next(); }, 350); });
  })();
}
function markPlaying(i) {
  document.querySelectorAll('.dl').forEach(function (e, k) { e.style.outline = k === i ? '3px solid var(--warm)' : 'none'; });
}
function vTalk() {
  var w = T.w, h = HT[w - 1], r = T.role;
  var s = '<div class="prog">Hội thoại tuần ' + w + '</div><h1>' + esc(h.t) + '</h1>' +
    '<p class="mut">' + (r ? 'Anh đang đóng vai <b>' + r + '</b>. Dòng của anh bị che: hãy tự nói trước, rồi chạm vào dòng đó để kiểm tra. Máy sẽ đọc vai còn lại.' : 'Nghe cả đoạn, rồi chọn một vai để đóng thử.') + '</p>' +
    '<div class="row"><button class="btn small" data-act="playall">▶ Nghe cả đoạn</button><button class="btn alt small" data-act="stoptalk">⏹ Dừng</button></div>' +
    '<div class="row"><button class="btn alt small" data-act="role" data-r="A">Đóng vai A</button><button class="btn alt small" data-act="role" data-r="B">Đóng vai B</button><button class="btn alt small" data-act="role" data-r="">Xem lại cả hai</button></div>';
  s += h.d.map(function (l, i) {
    var mine = r && l[0] === r, shown = !mine || T.rev[i];
    return '<div class="card dl" data-act="line" data-i="' + i + '" style="margin:8px 0;padding:12px 14px;' + (l[0] === 'A' ? '' : 'margin-left:22px;background:#f3fafb') + '">' +
      '<b style="color:var(--teal)">' + l[0] + '</b> ' +
      (shown ? '<span style="font-size:20px;font-weight:600">' + esc(l[1]) + '</span><div class="mut">' + esc(l[2]) + '</div>' :
        '<span style="font-size:20px;color:var(--mut)">🎤 Lượt của anh · nghĩa: ' + esc(l[2]) + '<br><small>Chạm để xem đáp án</small></span>') + '</div>';
  }).join('');
  s += '<button class="btn warm" data-act="talkdone">' + (weekDone(w) ? '✓ Đã luyện xong (bấm để luyện lại)' : '✔ Tôi đã luyện xong đoạn này') + '</button>';
  app.innerHTML = s;
}
var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function norm(s) { return s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }

/* ---------- thẻ ôn tập (lặp lại ngắt quãng) ---------- */
function dueWords() {
  var t = today();
  return Object.keys(S.cards).filter(function (w) { return S.cards[w].due <= t; })
    .sort(function (a, b) { return S.cards[a].due < S.cards[b].due ? -1 : 1; });
}
function nextDay() { for (var i = 1; i <= D.length; i++) if (S.done.indexOf(i) < 0) return i; return 0; }
function streak() {
  var n = 0, d = today();
  if (!S.log[d]) d = addDays(d, -1);
  while (S.log[d] && (S.log[d].l + S.log[d].r) > 0) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------- câu hỏi ---------- */
function blanked(t) {
  var w = t.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var re = new RegExp('\\b' + w + '\\b', 'i');
  if (re.test(t.en)) return t.en.replace(re, '_____');
  re = new RegExp('\\b' + w + '\\w*', 'i');
  if (re.test(t.en)) return t.en.replace(re, '_____');
  return null;
}
function distract(t, field, n) {
  var same = ALL.filter(function (x) { return x.w !== t.w && x.loai === t.loai; });
  var pool = shuffle(same.length >= n ? same : ALL.filter(function (x) { return x.w !== t.w; }));
  var out = [], seen = {}; seen[t[field]] = 1;
  for (var i = 0; i < pool.length && out.length < n; i++) { var v = pool[i][field]; if (!seen[v]) { seen[v] = 1; out.push(v); } }
  return out;
}
function makeQ(t, kind) {
  var type = kind;
  if (type === 'cloze' && !blanked(t)) type = 'meaning';
  if (type === 'type' && !blanked(t)) type = 'listen';
  var q = { t: t, type: type };
  if (type === 'meaning') { q.opts = shuffle([t.nghia].concat(distract(t, 'nghia', 3))); q.ans = t.nghia; }
  else if (type === 'listen' || type === 'cloze') { q.opts = shuffle([t.w].concat(distract(t, 'w', 3))); q.ans = t.w; }
  else { q.ans = t.w; }
  return q;
}
function kindFor(box, i) {
  if (box <= 1) return ['meaning', 'listen', 'meaning'][i % 3];
  if (box <= 3) return ['cloze', 'listen', 'meaning', 'cloze'][i % 4];
  return ['type', 'cloze', 'listen'][i % 3];
}

/* ---------- màn hình ---------- */
var view = 'home', L = null, R = null;
function setTab(v) {
  document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === v); });
  var n = dueWords().length, bd = $('#badge'); bd.hidden = !n; bd.textContent = n > 99 ? '99+' : n;
}
function go(v) { view = v; L = null; R = null; render(); window.scrollTo(0, 0); }

function render() {
  setTab(view);
  var f = { home: vHome, review: vReview, path: vPath, stats: vStats, settings: vSettings, learn: vLearn, quiz: vQuiz, talk: vTalk }[view] || vHome;
  f();
}

function vHome() {
  var nd = nextDay(), done = S.done.length, due = dueWords().length, st = streak();
  var pct = Math.round(done / D.length * 100);
  var h = '<h1>Chào anh Chiến 👋</h1><p class="mut">Mỗi ngày 20–25 phút. Học đều quan trọng hơn học nhiều.</p>';
  h += '<div class="card hero"><div class="mut">Tiến độ khóa học</div><div style="font-size:30px;font-weight:700">Ngày ' + Math.min(done + 1, D.length) + ' / ' + D.length + '</div>' +
       '<div class="bar"><b style="width:' + pct + '%"></b></div><div class="mut">Đã học ' + Object.keys(S.cards).length + ' / ' + ALL.length + ' từ · chuỗi ' + st + ' ngày liên tục 🔥</div></div>';
  if (nd) {
    var d = D[nd - 1];
    h += '<div class="card"><div class="mut">Bài hôm nay · Ngày ' + nd + '</div><h2 style="margin-top:2px">' + esc(d.chuDe) + '</h2>' +
         '<p class="mut">' + d.tu.map(function (t) { return esc(t.w); }).join(' · ') + '</p>' +
         '<button class="btn" data-act="learn" data-day="' + nd + '">▶ Bắt đầu học ' + d.tu.length + ' từ mới</button></div>';
  } else { h += '<div class="card center"><div class="big">🎉</div><h2>Anh đã hoàn thành cả 91 ngày!</h2><p>Hãy tiếp tục ôn tập để giữ vững kiến thức.</p></div>'; }
  var nw = nextWeek();
  if (nw) h += '<div class="card" style="border-color:var(--warm)"><div class="mut">Mới mở · Hội thoại tuần ' + nw + '</div><h2 style="margin-top:2px">' + esc(HT[nw - 1].t) + '</h2>' +
    '<p class="mut">Một đoạn hội thoại ngắn dùng đúng những từ anh vừa học. Nghe, rồi đóng vai thử.</p><button class="btn warm" data-act="talk" data-w="' + nw + '">💬 Luyện hội thoại</button></div>';
  h += '<div class="card"><div class="mut">Ôn tập hôm nay</div><h2 style="margin-top:2px">' + (due ? due + ' từ cần ôn' : 'Chưa có từ cần ôn') + '</h2>' +
       '<p class="mut">' + (due ? 'Ôn đúng lúc sắp quên là cách nhớ lâu nhất. Mất khoảng ' + Math.max(2, Math.round(due * 0.4)) + ' phút.' : 'Học bài mới xong, các từ sẽ tự xếp lịch ôn lại.') + '</p>' +
       (due ? '<button class="btn warm" data-act="review">🔁 Ôn ngay</button>' : '') + '</div>';
  h += '<div class="card"><b>Mẹo hôm nay</b><p class="mut">' + tip() + '</p></div>';
  app.innerHTML = h;
}
function tip() {
  var T = ['Đọc to thành tiếng mỗi câu mẫu 2–3 lần. Miệng nhớ lâu hơn mắt.',
    'Mỗi từ mới, hãy tự nghĩ một câu về chính anh (công việc, gia đình). Câu của mình dễ nhớ nhất.',
    'Học vào 2 khung giờ cố định, ví dụ 10 phút sáng và 10 phút tối. Não nhớ tốt hơn khi có giấc ngủ xen giữa.',
    'Quên là bình thường. Từ nào sai, app sẽ cho gặp lại sớm hơn. Anh không cần lo.',
    'Nghe giọng mẫu rồi nhại lại theo, bắt chước cả nhịp và ngữ điệu, không chỉ từ.',
    'Đừng cố hiểu hết ngữ pháp. Hãy nhớ nguyên cả câu mẫu như một khối.'];
  return T[new Date().getDate() % T.length];
}

/* ----- học bài mới ----- */
function vLearn() {
  var d = D[L.day - 1];
  if (L.phase === 'cards') {
    var t = d.tu[L.i], n = d.tu.length;
    var h = '<div class="prog">Ngày ' + L.day + ' · ' + esc(d.chuDe) + ' · từ ' + (L.i + 1) + '/' + n + '</div><div class="bar dark"><b style="width:' + ((L.i + 1) / n * 100) + '%"></b></div>';
    h += '<div class="card"><div class="word">' + esc(t.w) + '</div><div class="ipa">' + esc(t.pa) + (t.loai ? '<span class="pos">' + esc(t.loai) + '</span>' : '') + '</div>' +
         '<button class="say" data-act="say" data-t="' + esc(t.w) + '">🔊</button><button class="say" data-act="say" data-t="' + esc(t.w) + '" data-slow="1">🐢 Chậm</button>' +
         '<div class="mean">' + esc(t.nghia) + '</div>' +
         '<div class="ex"><div class="en">' + esc(t.en) + '</div><div class="vi">' + esc(t.vi) + '</div></div>' +
         '<button class="say" data-act="say" data-t="' + esc(t.en) + '">🔊 Nghe câu</button><button class="say" data-act="say" data-t="' + esc(t.en) + '" data-slow="1">🐢 Chậm</button>' +
         '<button class="say" data-act="speak">🎤 Nói thử</button><div id="spk" class="mut" style="margin-top:6px">Nghe xong, hãy đọc to theo 2 lần rồi bấm "Nói thử" nếu muốn kiểm tra.</div></div>';
    h += '<div class="row">' + (L.i > 0 ? '<button class="btn alt" data-act="prev">← Trước</button>' : '') +
         '<button class="btn" data-act="next">' + (L.i === n - 1 ? 'Làm bài kiểm tra ✓' : 'Từ tiếp →') + '</button></div>';
    app.innerHTML = h;
    setTimeout(function () { say(t.w); }, 250);
  }
}
function startQuiz(words, onDone, seed) {
  var q = [];
  shuffle(words).forEach(function (t, i) { q.push(makeQ(t, kindFor(seed ? (S.cards[t.w] || { box: 0 }).box : 0, i))); });
  R = { q: q, i: 0, wrong: {}, total: q.length, onDone: onDone, answered: false, solved: 0, review: !!seed };
  view = 'quiz'; render();
}
function vQuiz() {
  if (!R.q.length) { R.onDone(); return; }
  var q = R.q[0], t = q.t, left = R.q.length;
  var h = '<div class="prog">' + (R.review ? 'Ôn tập' : 'Kiểm tra') + ' · còn ' + left + ' câu</div><div class="bar dark"><b style="width:' + (R.solved / R.total * 100) + '%"></b></div><div class="card">';
  if (q.type === 'meaning') {
    h += '<div class="mut">Từ này nghĩa là gì?</div><div class="word">' + esc(t.w) + '</div><button class="say" data-act="say" data-t="' + esc(t.w) + '">🔊</button>';
  } else if (q.type === 'listen') {
    h += '<div class="mut">Nghe và chọn từ đúng</div><div class="center"><button class="say" style="font-size:40px;padding:14px 30px" data-act="say" data-t="' + esc(t.w) + '">🔊</button></div>' +
         '<div class="mut center">Nghĩa gợi ý: ' + esc(t.nghia) + '</div>';
  } else if (q.type === 'cloze') {
    h += '<div class="mut">Chọn từ điền vào chỗ trống</div><div class="ex"><div class="en">' + esc(blanked(t)) + '</div><div class="vi">' + esc(t.vi) + '</div></div>';
  } else {
    h += '<div class="mut">Gõ lại từ còn thiếu</div><div class="ex"><div class="en">' + esc(blanked(t)) + '</div><div class="vi">' + esc(t.vi) + '</div></div>' +
         '<div class="mut">Nghĩa: ' + esc(t.nghia) + '</div><div class="gap"></div><input id="ty" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Gõ đáp án...">' +
         '<button class="btn" data-act="check">Kiểm tra</button>';
  }
  if (q.opts) h += q.opts.map(function (o) { return '<button class="opt" data-act="pick" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('');
  h += '<div id="fb"></div></div>';
  app.innerHTML = h;
  if (q.type === 'listen' || q.type === 'meaning') setTimeout(function () { say(t.w); }, 250);
  var ty = $('#ty'); if (ty) ty.focus();
}
function answer(ok, shown) {
  if (R.answered) return; R.answered = true;
  var q = R.q[0], t = q.t;
  var fb = $('#fb');
  if (ok) { R.solved++; fb.innerHTML = '<div class="fb ok">✅ Đúng rồi! <b>' + esc(t.w) + '</b> = ' + esc(t.nghia) + '</div>'; say(t.w); }
  else {
    R.wrong[t.w] = 1;
    fb.innerHTML = '<div class="fb bad">❌ Chưa đúng. Đáp án: <b>' + esc(q.type === 'meaning' ? t.nghia : t.w) + '</b><br><span class="mut">' + esc(t.en) + ' — ' + esc(t.vi) + '</span></div>';
    say(t.en);
  }
  document.querySelectorAll('.opt').forEach(function (b) {
    if (b.dataset.v === q.ans) b.classList.add('ok'); else if (b.dataset.v === shown) b.classList.add('bad');
    b.disabled = true;
  });
  var ty = $('#ty'); if (ty) { ty.disabled = true; }
  var chk = document.querySelector('[data-act=check]'); if (chk) chk.remove();
  fb.insertAdjacentHTML('beforeend', '<button class="btn" data-act="qnext">Tiếp tục →</button>');
  q.ok = ok;
}
function qnext() {
  var q = R.q.shift();
  if (!q.ok) { var again = makeQ(q.t, q.type === 'meaning' ? 'listen' : 'meaning'); R.q.splice(Math.min(2, R.q.length), 0, again); }
  R.answered = false;
  if (!R.q.length) R.onDone(); else render();
}

function finishLesson() {
  var day = L.day, d = D[day - 1], first = S.done.indexOf(day) < 0, t = today();
  d.tu.forEach(function (x) { if (!S.cards[x.w]) S.cards[x.w] = { box: 1, due: addDays(t, 1), ok: 0, bad: 0 }; });
  if (first) { S.done.push(day); bump('l', d.tu.length); }
  save();
  var wrong = Object.keys(R.wrong).length;
  view = 'home';
  app.innerHTML = '<div class="card center hero"><div class="big">🎉</div><h1>Xong bài ngày ' + day + '!</h1><p>Anh vừa học ' + d.tu.length + ' từ mới' + (wrong ? ', ' + wrong + ' từ cần gặp lại.' : ' và trả lời đúng hết.') + '</p><p class="mut">Ngày mai các từ này sẽ hiện trong phần Ôn tập.</p></div>' +
    '<button class="btn" data-go="home">Về trang chính</button>';
  setTab('home'); window.scrollTo(0, 0);
}

/* ----- ôn tập ----- */
function vReview() {
  var due = dueWords();
  if (!due.length) {
    var n = Object.keys(S.cards).length;
    app.innerHTML = '<h1>Ôn tập</h1><div class="card center"><div class="big">✨</div><h2>Hôm nay đã ôn xong!</h2><p class="mut">' + (n ? 'Các từ sẽ tự hiện lại khi đến hạn.' : 'Hãy học bài đầu tiên, các từ sẽ tự xếp lịch ôn.') + '</p></div>' +
      (n ? '<button class="btn alt" data-act="practice">Luyện thêm 10 từ ngẫu nhiên</button>' : '');
    return;
  }
  var take = due.slice(0, 20);
  app.innerHTML = '<h1>Ôn tập</h1><div class="card"><h2 style="margin-top:0">' + due.length + ' từ đến hạn</h2><p class="mut">Mỗi lượt ôn tối đa 20 từ. Đúng thì từ hiện lại sau lâu hơn, sai thì gặp lại sớm.</p>' +
    '<button class="btn warm" data-act="startreview">Bắt đầu ôn ' + take.length + ' từ</button></div>';
}
function doReview(words, count) {
  var graded = {};
  startQuiz(words, function () {
    var t = today();
    words.forEach(function (w) {
      var c = S.cards[w.w]; if (!c || !count) return;
      if (R.wrong[w.w]) { c.box = 1; c.due = addDays(t, 1); c.bad = (c.bad || 0) + 1; }
      else { c.box = Math.min(7, (c.box || 1) + 1); c.due = addDays(t, INT[c.box]); c.ok = (c.ok || 0) + 1; }
    });
    bump('r', words.length); save();
    view = 'home';
    var wrong = Object.keys(R.wrong).length;
    app.innerHTML = '<div class="card center hero"><div class="big">💪</div><h1>Ôn xong ' + words.length + ' từ!</h1><p>' + (wrong ? wrong + ' từ chưa chắc, sẽ gặp lại vào ngày mai.' : 'Đúng hết. Tuyệt vời!') + '</p></div><button class="btn" data-go="home">Về trang chính</button>';
    setTab('home');
  }, true);
}

/* ----- lộ trình, tiến độ, cài đặt ----- */
function vPath() {
  var nd = nextDay(), h = '<h1>Lộ trình 91 ngày</h1><p class="mut">Xanh = đã học · Cam = bài kế tiếp. Bỏ lỡ ngày nào cũng không sao, anh cứ học tiếp bài cam.</p><div class="card"><div class="grid">';
  for (var i = 1; i <= D.length; i++) {
    var cls = S.done.indexOf(i) >= 0 ? 'done' : (i === nd ? 'next' : 'lock');
    h += '<button class="dbtn ' + cls + '" data-act="learn" data-day="' + i + '"' + (cls === 'lock' ? ' disabled' : '') + '>' + i + '</button>';
  }
  h += '</div></div><div class="card"><b>Hội thoại mỗi tuần</b><p class="mut">Mở khi anh học xong ngày thứ 7, 14, 21...</p>';
  HT.forEach(function (x, k) {
    var n = k + 1, op = weekOpen(n);
    h += '<button class="opt" style="' + (op ? '' : 'opacity:.5') + '" ' + (op ? 'data-act="talk" data-w="' + n + '"' : 'disabled') + '>' + (op ? (weekDone(n) ? '✅ ' : '💬 ') : '🔒 ') + 'Tuần ' + n + ': ' + esc(x.t) + '</button>';
  });
  h += '</div><div class="card"><b>Các chủ đề sắp tới</b>';
  for (var k = nd || D.length; k < Math.min((nd || D.length) + 5, D.length + 1); k++) h += '<p>Ngày ' + k + ': ' + esc(D[k - 1].chuDe) + '</p>';
  app.innerHTML = h + '</div>';
}
function vStats() {
  var cards = S.cards, ws = Object.keys(cards), mastered = ws.filter(function (w) { return cards[w].box >= 5; }).length;
  var h = '<h1>Tiến độ</h1><div class="stats"><div class="stat"><b>' + ws.length + '</b>từ đã học</div><div class="stat"><b>' + mastered + '</b>từ đã thuộc chắc</div>' +
    '<div class="stat"><b>' + S.done.length + '</b>ngày hoàn thành</div><div class="stat"><b>' + streak() + '🔥</b>ngày liên tục</div></div>';
  var days = [], mx = 1, i;
  for (i = 6; i >= 0; i--) { var d = addDays(today(), -i), g = S.log[d] || { l: 0, r: 0 }, v = g.l + g.r; days.push({ d: d, v: v }); if (v > mx) mx = v; }
  h += '<div class="card"><b>7 ngày gần nhất (số từ học + ôn)</b><div class="chart">' + days.map(function (x) {
    return '<div><i style="height:' + Math.round(x.v / mx * 80) + 'px"></i>' + x.v + '<br>' + x.d.slice(8) + '/' + x.d.slice(5, 7) + '</div>'; }).join('') + '</div></div>';
  var weak = ws.filter(function (w) { return (cards[w].bad || 0) > 0; }).sort(function (a, b) { return cards[b].bad - cards[a].bad; }).slice(0, 8);
  if (weak.length) h += '<div class="card"><b>Từ hay quên nhất</b><p class="mut">' + weak.map(function (w) { return esc(w) + ' (' + esc(BY[w].nghia) + ')'; }).join('<br>') + '</p></div>';
  app.innerHTML = h;
}
function vSettings() {
  app.innerHTML = '<h1>Cài đặt</h1><div class="card"><b>Tốc độ giọng đọc</b><p class="mut">Chậm hơn giúp nghe rõ từng âm.</p>' +
    '<input type="range" id="rate" min="0.5" max="1.1" step="0.05" value="' + S.rate + '" style="width:100%"><div class="row"><button class="btn alt small" data-act="say" data-t="Nice to meet you. How are you today?">🔊 Nghe thử</button></div></div>' +
    '<div class="card"><b>Sao lưu tiến độ</b><p class="mut">Phòng khi đổi điện thoại hoặc xóa trình duyệt. Bấm "Sao chép", dán vào Ghi chú để giữ. Muốn khôi phục thì dán lại vào ô rồi bấm "Khôi phục".</p>' +
    '<textarea id="bk" placeholder="Mã sao lưu sẽ hiện ở đây"></textarea><button class="btn small" data-act="export">📋 Tạo & sao chép mã</button><button class="btn alt small" data-act="import">♻️ Khôi phục từ mã</button></div>' +
    '<div class="card"><b>Làm lại từ đầu</b><p class="mut">Xóa toàn bộ tiến độ trên máy này.</p><button class="btn alt small" data-act="reset" style="color:#c0392b;border-color:#c0392b">Xóa tiến độ</button></div>' +
    '<p class="mut center">Tiếng Anh 90 Ngày · dữ liệu lưu ngay trên điện thoại, không gửi đi đâu.</p>';
  $('#rate').oninput = function () { S.rate = +this.value; save(); };
}

/* ---------- sự kiện ---------- */
document.addEventListener('click', function (e) {
  var g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  var a = b.dataset.act;
  if (a === 'say') say(b.dataset.t, !!b.dataset.slow);
  else if (a === 'learn') { L = { day: +b.dataset.day, i: 0, phase: 'cards' }; view = 'learn'; render(); window.scrollTo(0, 0); }
  else if (a === 'next') {
    var d = D[L.day - 1];
    if (L.i < d.tu.length - 1) { L.i++; render(); window.scrollTo(0, 0); }
    else { var day = L.day; startQuiz(d.tu.slice(), function () { L = { day: day }; finishLesson(); }, false); }
  }
  else if (a === 'prev') { L.i--; render(); }
  else if (a === 'pick') answer(b.dataset.v === R.q[0].ans, b.dataset.v);
  else if (a === 'check') { var v = $('#ty').value; answer(norm(v) === norm(R.q[0].ans), v); }
  else if (a === 'qnext') qnext();
  else if (a === 'review') go('review');
  else if (a === 'startreview') doReview(dueWords().slice(0, 20).map(function (w) { return BY[w]; }), true);
  else if (a === 'practice') doReview(shuffle(Object.keys(S.cards)).slice(0, 10).map(function (w) { return BY[w]; }), false);
  else if (a === 'speak') speak();
  else if (a === 'talk') { T = { w: +b.dataset.w, role: '', rev: {} }; view = 'talk'; render(); window.scrollTo(0, 0); }
  else if (a === 'playall') { playAll(0); }
  else if (a === 'stoptalk') { stopTalk = true; try { speechSynthesis.cancel(); } catch (x) {} markPlaying(-1); }
  else if (a === 'role') { stopTalk = true; try { speechSynthesis.cancel(); } catch (x) {} T.role = b.dataset.r; T.rev = {}; render(); }
  else if (a === 'line') {
    var i = +b.dataset.i, ln = HT[T.w - 1].d[i];
    if (T.role && ln[0] === T.role && !T.rev[i]) { T.rev[i] = 1; var y = window.scrollY; render(); window.scrollTo(0, y); }
    stopTalk = true; sayLine(ln[1], ln[0]);
  }
  else if (a === 'talkdone') { S.ht = S.ht || {}; if (!S.ht[T.w]) { S.ht[T.w] = 1; bump('r', 3); } save(); stopTalk = true; go('home'); }
  else if (a === 'export') {
    var code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $('#bk').value = code;
    try { navigator.clipboard.writeText(code).then(function () { $('#bk').placeholder = 'Đã sao chép'; }); } catch (x) {}
    $('#bk').select();
  }
  else if (a === 'import') {
    try { var o = JSON.parse(decodeURIComponent(escape(atob($('#bk').value.trim())))); if (!o.cards) throw 0; S = o; save(); alert('Đã khôi phục tiến độ.'); go('home'); }
    catch (x) { alert('Mã không đúng. Hãy dán đầy đủ mã đã sao chép.'); }
  }
  else if (a === 'reset') { if (confirm('Xóa toàn bộ tiến độ? Không thể hoàn lại.')) { S = { start: today(), done: [], cards: {}, log: {}, rate: S.rate }; save(); go('home'); } }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && view === 'quiz') {
    var c = document.querySelector('[data-act=check]'), n = document.querySelector('[data-act=qnext]');
    if (n) n.click(); else if (c) c.click();
  }
});

function speak() {
  var box = $('#spk'), t = D[L.day - 1].tu[L.i];
  if (!SR) { box.innerHTML = 'Điện thoại này chưa hỗ trợ chấm phát âm. Anh cứ đọc to theo giọng mẫu 2–3 lần là được.'; return; }
  try {
    var r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3;
    box.textContent = '🎙️ Đang nghe... hãy đọc câu mẫu.';
    r.onresult = function (ev) {
      var heard = ev.results[0][0].transcript, a = norm(t.en).split(' '), h = norm(heard).split(' ');
      var hit = a.filter(function (w) { return h.indexOf(w) >= 0; }).length, pct = Math.round(hit / a.length * 100);
      box.innerHTML = (pct >= 80 ? '🌟 Rất tốt! ' : pct >= 50 ? '👍 Khá ổn, thử lại cho rõ hơn. ' : '🔁 Chưa rõ, nghe lại giọng mẫu rồi thử lần nữa. ') + 'Máy nghe được: <i>"' + esc(heard) + '"</i> (' + pct + '% khớp)';
    };
    r.onerror = function () { box.textContent = 'Không nghe được. Hãy cho phép micro rồi thử lại, hoặc cứ đọc to theo giọng mẫu.'; };
    r.start();
  } catch (e) { box.textContent = 'Không bật được micro. Anh cứ đọc to theo giọng mẫu.'; }
}

if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); }); }
render();
})();
