/* Every press, the number pad, the rest countdown, the sheets and the end of a session: one copy for all three layouts (23/12/2026). */
(function () {
  'use strict';
  var G = window.GE, V = window.GV, st = G.st, esc = V.esc, I = V.I, f = G.fnum, stage = document.getElementById('stage'), sheet = document.getElementById('sheet'), restEl = document.getElementById('rest'), live = document.getElementById('live');
  var VERS = ['list', 'focus', 'open'], q = new URLSearchParams(location.search), rest = st.rest || null, pad = null, lastFocus = null, just = '', lastLog = 0;
  function setRest(r) { rest = r; st.rest = r; G.keep(); }
  if (VERS.indexOf(q.get('v')) >= 0) st.ver = q.get('v'); if (VERS.indexOf(st.ver) < 0) st.ver = 'list';
  if (/^\d{4}-\d\d-\d\d$/.test(q.get('d') || '') && [1, 3, 4, 5].indexOf(G.dow(q.get('d'))) >= 0) { st.date = q.get('d'); } if (!st.date) st.date = G.mainDay();
  function S() { return G.get(st.date); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }
  function toast(t) { var o = document.querySelector('.toast'); if (o) o.remove(); var e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); say(t); setTimeout(function () { e.remove(); }, 3600); }

  function render(top) {
    var y = window.scrollY, ss = S(), foc = document.activeElement && stage.contains(document.activeElement) ? keyOf(document.activeElement) : '';
    document.body.dataset.ver = st.ver; document.body.dataset.screen = st.screen;
    document.querySelectorAll('[data-ver]').forEach(function (b) { if (b.tagName === 'BUTTON') { if (b.dataset.ver === st.ver) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } });
    stage.innerHTML = st.screen === 'home' ? V[st.ver].home(ss) : st.screen === 'session' ? V[st.ver].session(ss) : st.screen === 'finish' ? finishHtml(ss) : st.screen === 'history' ? historyHtml() : settingsHtml();
    if (st.screen === 'session' && st.ver === 'focus') { var p = document.getElementById('pages'); p.scrollLeft = Math.max(0, ss.at) * p.clientWidth; p.addEventListener('scroll', onSwipe, { passive: true }); }
    window.scrollTo(0, top ? 0 : y); if (foc) { var b = stage.querySelector(foc); if (b) b.focus({ preventScroll: true }); }
    if (just) { var j = stage.querySelector('.tick[data-tick="' + just + '"]'); if (j) j.classList.add('pop'); just = ''; }
    tickClock(); G.keep();
    try { var url = new URL(location.href); url.searchParams.set('v', st.ver); url.searchParams.delete('d'); history.replaceState(null, '', url); } catch (e) {}
  }
  function keyOf(el) { var r = ''; Array.prototype.forEach.call(el.attributes, function (a) { if (!r && /^data-(tick|num|warm|more|go|view|pm|toggle|act|day|q|shoe)$/.test(a.name)) r = '[' + a.name + '="' + a.value + '"]'; }); return r; }
  // the exercise in view follows the swipe; only the marks at the top change, the page itself is not drawn again
  var swT = 0; function onSwipe(e) { var p = e.currentTarget; clearTimeout(swT); swT = setTimeout(function () { var ss = S(), i = Math.round(p.scrollLeft / Math.max(1, p.clientWidth)); if (i !== ss.at && ss.steps[i]) { ss.at = i; G.keep(); document.querySelectorAll('.segs button').forEach(function (b, n) { if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); } }, 80); }
  function goTo(i) { var ss = S(), x = ss.steps[i]; if (!x) return; ss.at = i; x.view = null; var p = document.getElementById('pages'); if (st.ver === 'focus' && p) { var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, from = p.scrollLeft; render(); p = document.getElementById('pages'); p.scrollLeft = from; p.scrollTo({ left: i * p.clientWidth, behavior: calm ? 'auto' : 'smooth' }); } else render(); }

  // ---- clock and rest
  function tickClock() {
    var ss = S(), c = document.querySelector('[data-clock]'); if (c) c.textContent = ss.start ? mmss((Date.now() - Date.parse(ss.start)) / 1000) : '0:00';
    if (!rest || st.screen !== 'session') { restEl.hidden = true; document.body.classList.remove('resting'); return; }
    var left = Math.ceil((rest.end - Date.now()) / 1000);
    if (restEl.hidden) { restEl.innerHTML = '<i></i><b></b><button data-rest="-15" aria-label="15 seconds less">−15</button><button data-rest="15" aria-label="15 seconds more">+15</button><button data-rest="skip">Skip</button>'; restEl.hidden = false; document.body.classList.add('resting'); }
    if (left <= 0) { if (!rest.rung) { rest.rung = Date.now(); say('Rest is over'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} } if (Date.now() - rest.rung > 8000 || Date.now() - rest.end > 60000) { setRest(null); return tickClock(); } }
    restEl.querySelector('b').textContent = left > 0 ? mmss(left) : 'Go'; restEl.querySelector('i').style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / rest.total)) + ')';
  }
  setInterval(tickClock, 250);
  function startRest(x) { if (x.rest > 0) setRest({ end: Date.now() + x.rest * 1000, total: x.rest, rung: 0 }); }

  // ---- log a set
  function log(i, j) {
    var ss = S(), x = ss.steps[i], z = x.sets[j];
    if (Date.now() - lastLog < 350) return;   // the second half of a double tap
    if (z.done) { z.done = false; setRest(null); if (st.ver !== 'focus') ss.at = i; else x.view = null; render(); return; }
    var need = G.lacks(x, z); if (need) { openPad(i, j, need, true); return; }
    z.done = true; lastLog = Date.now(); x.view = null; if (!ss.start) ss.start = new Date().toISOString(); just = i + ':' + j; startRest(x); var all = G.isDone(x), n = G.nextStep(ss); if (n < 0) setRest(null);
    say(V.what(x, j) + ' logged' + (all ? ', ' + x.name + ' finished' : ''));
    if (st.ver !== 'focus' && all) ss.at = n; render(); if (st.ver !== 'focus') reveal();
    if (st.ver === 'focus' && all && n >= 0) setTimeout(function () { if (st.ver === 'focus' && st.screen === 'session' && S() === ss && ss.at === i && sheet.hidden && G.isDone(x) && x.view == null) goTo(n); }, 700);   // the last set of an exercise moves on by itself
  }
  // keeps the next set in view after a tick: moves only when it is hidden behind the top or the rest bar
  function reveal() { var r = stage.querySelector('.row.next') || stage.querySelector('.go.end'); if (!r) return; var b = r.getBoundingClientRect(), h = stage.querySelector('.warn'), top = h ? h.getBoundingClientRect().bottom : 0, bot = innerHeight - (restEl.hidden ? 12 : restEl.offsetHeight + 12), ex = r.closest('[data-ex]'); if (b.bottom <= bot && b.top >= top) return; var t = b.top >= top && ex ? ex.getBoundingClientRect() : b, d = b.top < top ? b.top - top - 60 : Math.max(b.bottom - bot + 8, Math.min(t.top - top, b.bottom - bot + 160)); window.scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

  // ---- sheets
  function showSheet(html, label) { if (sheet.hidden) lastFocus = document.activeElement; sheet.innerHTML = '<div class="veil" data-veil></div><div class="panel" role="dialog" aria-modal="true" aria-label="' + esc(label) + '" tabindex="-1">' + html + '</div>'; sheet.hidden = false; stage.inert = true; document.querySelector('.switch').inert = true; restEl.inert = true; sheet.querySelector('.panel').focus({ preventScroll: true }); }
  function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; stage.inert = false; document.querySelector('.switch').inert = false; restEl.inert = false; pad = null; if (lastFocus) { var k = keyOf(lastFocus), b = document.contains(lastFocus) ? lastFocus : k && stage.querySelector(k); if (b) b.focus({ preventScroll: true }); } }
  function head(t) { return '<div class="sh"><h2>' + esc(t) + '</h2><button class="txt" data-close>Close</button></div>'; }

  // the number pad: one or more figures, a step down and up, digits. fields: { k, name, step, get, set }
  function openPad(i, j, k, ask) {
    var x = S().steps[i], z = x.sets[j], F = [];
    if (x.kind === 'run') F = [['sec', 'seconds', 0.5]]; else if (x.kind === 'ride') F = [['min', 'minutes', 5], ['km', 'km', 0.5], ['hr', 'heart rate', 5]]; else { if (x.hasKg) F.push(['kg', x.each ? 'kg each' : 'kg', x.step]); F.push(['v', x.unit === 'sec' ? 'seconds' : 'reps', x.unit === 'sec' ? 5 : 1]); }
    pad = { title: x.kind === 'ride' ? x.name : x.name + ', ' + V.what(x, j).toLowerCase(), ask: ask ? (k !== 'kg' ? 'Type how many you did' : x.sets.some(function (o, n) { return n > j && !o.done && !o.typed; }) ? (x.backoff && z.test && j === 0 ? 'Type the weight once; the next sets take 80% of it' : 'Type the weight once; later sets copy it') : 'Type the weight') : '', fields: F.map(function (a) { return { k: a[0], name: a[1], step: a[2], v: f(z[a[0]]), old: f(z[a[0]]) }; }), at: 0, fresh: true, ok: z.done ? 'Keep' : x.kind === 'ride' ? 'Log ride' : 'Log ' + V.what(x, j).toLowerCase(), keep: !z.done,
      done: function (alsoLog) { pad.fields.forEach(function (a) { if (a.v !== a.old) G.setNum(x, j, a.k, a.v === '' ? '' : G.n0(a.v)); }); var need = alsoLog && !z.done && G.lacks(x, z); if (need) { pad.fields.forEach(function (a, n) { a.old = a.v; if (a.k === need) pad.at = n; }); pad.fresh = true; pad.ask = need === 'kg' ? 'The weight is still blank' : 'The number is still blank'; drawPad(); return; } closeSheet(); if (alsoLog && !z.done) log(i, j); else render(); } };
    pad.fields.forEach(function (a, n) { if (a.k === k) pad.at = n; }); drawPad();
  }
  function onePad(title, name, step, v, done, note) { pad = { title: title, ask: note || '', fields: [{ k: 'x', name: name, step: step, v: f(v), old: f(v) }], at: 0, fresh: true, ok: 'Keep', done: function () { done(pad.fields[0].v === '' ? '' : G.n0(pad.fields[0].v)); } }; drawPad(); }
  function drawPad() {
    var a = pad.fields[pad.at], keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
    showSheet('<div class="sh"><h2>' + esc(pad.title) + '</h2><button class="txt" data-close>Cancel</button></div>' + (pad.ask ? '<p class="ask">' + esc(pad.ask) + '</p>' : '') + '<div class="pf">' + pad.fields.map(function (b, n) { return '<button data-pf="' + n + '"' + (n === pad.at ? ' aria-current="true"' : '') + '><b>' + (b.v === '' ? '–' : esc(b.v)) + '</b><small>' + esc(b.name) + '</small></button>'; }).join('') + '</div><div class="ps"><button data-step="-1">− ' + a.step + '</button><button data-step="1">+ ' + a.step + '</button></div><div class="keys">' + keys.map(function (k) { return '<button data-key="' + k + '"' + (k === 'del' ? ' aria-label="Delete"' : '') + '>' + (k === 'del' ? '⌫' : k) + '</button>'; }).join('') + '</div><div class="pe">' + (pad.keep ? '<button class="line" data-pok="0">Only change it</button>' : '') + '<button class="go" data-pok="1">' + esc(pad.ok) + '</button></div>', pad.title);
  }
  function press(k) { var a = pad.fields[pad.at]; if (k === 'del') a.v = pad.fresh ? '' : a.v.slice(0, -1); else if (k === '.') a.v = pad.fresh ? '0.' : a.v.indexOf('.') < 0 ? (a.v || '0') + '.' : a.v; else a.v = pad.fresh ? k : (a.v + k).replace(/^0(\d)/, '$1').slice(0, 6); pad.fresh = false; drawPad(); }

  function chart(h, x) {
    var w = h.some(function (s) { return s.sets.some(function (z) { return +z.kg > 0; }); }), val = function (s) { return Math.max.apply(null, s.sets.map(function (z) { return w ? G.n0(z.kg) : G.n0(z.reps) || G.n0(z.sec); })); }, hs = h.slice(-8), vs = hs.map(val), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), r = hi - lo || 1, P = vs.map(function (v, i) { return [hs.length === 1 ? 160 : 20 + i * 280 / (hs.length - 1), hi === lo ? 45 : 70 - (v - lo) / r * 46]; });
    return '<svg class="chart" viewBox="0 0 320 90" role="img" aria-label="Best set, last ' + hs.length + ' sessions: ' + vs.map(f).join(', ') + '"><polyline points="' + P.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>' + P.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '">' + f(vs[i]) + '</text>'; }).join('') + '</svg><ul class="past">' + hs.slice().reverse().map(function (s) { return '<li><span>' + G.dmy(s.date) + '</span><span>' + s.sets.map(function (z) { return (+z.kg > 0 ? f(z.kg) + ' × ' : '') + (f(z.reps) || f(z.sec) + ' s'); }).join(', ') + '</span></li>'; }).join('') + '</ul>';
  }
  function more(i) {
    var x = S().steps[i], h = '', b = [];
    if (x.kind === 'lift') {
      if (!x.testOnly) b.push('<button data-add="' + i + '">Add a set</button>');
      if (x.notch) b.push('<button data-notch="' + i + ':' + (x.notch.dir * (x.notch.step || G.equip('cableStep'))) + '">' + (x.notch.dir > 0 ? 'One notch up, +' : 'One notch down, −') + f(x.notch.step || G.equip('cableStep')) + ' kg</button>');
      if (x.db) b.push('<button data-max="' + i + '">This is my heaviest dumbbell</button>');
      if (x.key === 'pullup') b.push('<button data-pull="' + i + '">Change to ' + (G.pullName() === 'Pull-up' ? 'bar row' : 'pull-up') + '</button>');
      if (x.leftNow != null) b.push('<button data-left="' + i + '">Could still do<b>' + x.leftNow + ' more</b></button>');
      var j = st.ver === 'focus' && x.view != null && x.sets[x.view] ? x.view : G.nextSet(x); if (j < 0) j = x.sets.length - 1; b.push('<button data-warm="' + i + ':' + j + '">Set ' + (j + 1) + (x.sets[j].warm ? ' counts again' : ' is a warm-up') + '</button>');
    }
    if (x.kind === 'run') x.sets.forEach(function (z, j) { b.push('<button data-shoe="' + i + ':' + j + '">Run ' + (j + 1) + '<b>' + ({ shoes: 'Running shoes', barefoot: 'Barefoot', 'barefoot shoes': 'Barefoot shoes' })[z.shoe] + '</b></button>'); });
    if (x.kind === 'run' || x.orig) b.push('<button data-bike="' + i + '">' + (x.orig ? 'I ran after all' : 'I did the easy bike instead') + '</button>');
    if (x.kind === 'ride') ['Heart rate from', 'Heart rate to'].forEach(function (a, n) { b.push('<button data-hrs="' + i + ':' + n + '">' + a + '<b>' + x.hr[n] + '</b></button>'); });
    if (x.kind === 'ride' && x.efforts) [['n', 'Hard efforts'], ['len', 'Minutes each'], ['easy', 'Easy minutes between']].forEach(function (a) { b.push('<button data-eff="' + i + ':' + a[0] + '">' + a[1] + '<b>' + x.efforts[a[0]] + '</b></button>'); });
    if (b.length) h += '<div class="menu">' + b.join('') + '</div>';
    if (x.kind === 'lift') { var hs = G.hist(x.key); h += '<h3>Past sessions</h3>' + (hs.length ? chart(hs, x) : '<p>None yet.</p>'); }
    h += '<h3>Notes</h3><ul class="notes">' + (x.full !== x.name ? '<li>' + esc(x.full) + '.</li>' : '') + x.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    showSheet(head(x.name) + h, x.name);
  }
  function mode() {
    var ss = S(), nm = function (k) { return G.namesOf(ss.date, k); }, sw = nm('swap'), o = [['full', 'Back 0 to 2. Everything as written.'], ['swap', 'Back 3. Gentler exercises today.'], ['minimum', 'Short of time. The first lifts only.'], ['walk', 'Back 4 to 6. A walk or an easy ride.']]; if (ss.dow === 3) o[2][1] = 'Short of time. A 20-minute ride.'; if (ss.dow === 5) o[2][1] = 'Short of time. A short bike session.';
    o[1][2] = sw.length ? sw.join(', ') : 'Nothing to swap, only go more gently'; o[2][2] = nm('minimum').join(', ');
    showSheet(head('Today’s version') + '<div class="menu two">' + o.map(function (a) { return '<button data-kept="' + a[0] + '" aria-pressed="' + (ss.kept === a[0]) + '">' + G.KEPT[a[0]] + '<small>' + a[1] + '</small>' + (a[2] ? '<small>Today: ' + esc(a[2]) + '</small>' : '') + '</button>'; }).join('') + '</div><p class="ask">Any of these counts as training today. Sets you logged stay. Back at 7 or more, or a numb or weak leg: stop, see a doctor or physiotherapist.</p>', 'Today’s version');
  }

  // ---- the end: at most one question on the screen, then the result
  function questions(ss) { var a = [], run = ss.steps.filter(function (x) { return x.kind === 'run' && G.doneN(x); })[0]; a.push('pain'); if (run) { a.push('tight'); if (run.sets.some(function (z) { return z.done && z.shoe !== 'shoes'; })) a.push('foot'); } if (ss.dow === 1) a.push('body'); a.push('sum'); return a; }
  function finish(sure) {
    var ss = S(); if (!G.counts(ss).done) { toast('Tick a set first.'); return; }
    var open_ = 0, blank_ = 0; ss.steps.forEach(function (x) { if (G.doneN(x)) x.sets.forEach(function (z) { if (!z.done && !z.warm) { open_++; if (G.lacks(x, z)) blank_++; } }); });
    if (open_ && !sure) { showSheet('<div class="sh"><h2>' + open_ + (open_ === 1 ? ' set is' : ' sets are') + ' not ticked</h2></div><p class="ask">Did you do ' + (open_ === 1 ? 'it' : 'them') + '?' + (blank_ ? ' ' + blank_ + (blank_ === 1 ? ' has' : ' have') + ' no number, so ' + (blank_ === 1 ? 'it is' : 'they are') + ' left out unless you type it.' : '') + '</p><div class="pe col"><button class="go" data-fin="yes">Yes, tick and finish</button><button class="line" data-fin="no">No, leave out and finish</button><button class="line" data-close>Back to the session</button></div>', 'Sets not ticked'); return; }
    ss.end = ss.end || new Date().toISOString(); setRest(null); st.fin = 0; st.screen = 'finish'; render(true);
  }
  function finishHtml(ss) {
    var Q = questions(ss), k = Q[Math.min(st.fin || 0, Q.length - 1)], h = '', skip = '<button class="line" data-q="next">Skip</button>';
    if (k === 'pain') h = '<h1>How is your back now?</h1><p>0 is no pain, 10 is the worst.</p><div class="pain">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button data-q="pain:' + n + '" aria-pressed="' + (ss.pain === n) + '">' + n + '</button>'; }).join('') + '</div>' + skip;
    if (k === 'tight') h = '<h1>Tight thighs or calves after the runs?</h1><p>No answer counts as yes.</p><div class="yn"><button data-q="tight:no">No</button><button data-q="tight:yes">Yes</button></div>' + skip;
    if (k === 'foot') h = '<h1>Foot, calf or Achilles pain?</h1><p>No answer counts as yes: next Monday in shoes.</p><div class="yn"><button data-q="foot:no">No</button><button data-q="foot:yes">Yes</button></div>' + skip;
    if (k === 'body') { var B = [['kg', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['rhr', 'Resting heart rate', 'bpm']]; if (!G.past().some(function (r) { return r.body && r.body.height; })) B.push(['height', 'Height', 'cm']); var LB = G.lastBody(ss.date); h = '<h1>Monday numbers</h1><p>Only if you measured today.' + (LB ? ' Last time was ' + G.dmy(LB.date) + '.' : '') + '</p><div class="menu">' + B.map(function (b) { return '<button data-body="' + b[0] + '"><span>' + b[1] + (LB && LB.b[b[0]] != null && LB.b[b[0]] !== '' ? '<small>last ' + f(LB.b[b[0]]) + ' ' + b[2] + '</small>' : '') + '</span><b>' + (ss.body[b[0]] != null ? f(ss.body[b[0]]) + ' ' + b[2] : 'Add') + '</b></button>'; }).join('') + '</div><button class="go" data-q="next">Continue</button>'; }
    if (k === 'sum') { var m = G.summary(ss), T = [['Time', mmss(m.secs)], ['Sets', m.sets]]; if (m.runs) T.push(['Runs', m.runs]); if (m.kg) T.push(['Lifted', m.kg.toLocaleString('en-GB') + ' kg']); if (m.rides) T.push(['Ridden', m.km ? m.km + ' km' : m.rides + (m.rides === 1 ? ' ride' : ' rides')]); if (!m.sets) T.splice(1, 1);
      h = '<h1>' + G.NAMES[ss.dow] + ' done</h1><p>' + (m.news.length ? '' : 'No new best this time.') + '</p>' + (m.news.length ? '<ul class="best">' + m.news.map(function (n) { return '<li>New best: ' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + '<dl class="tot">' + T.map(function (t) { return '<div><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd></div>'; }).join('') + '</dl><p>In the real app this is kept and sent to the computer. Here it is not.</p><button class="go" data-q="done">Done</button><button class="line" data-q="again">Start this day over</button>'; }
    return '<main class="finish"><button class="ic" data-q="back" aria-label="Back">' + I.back + '</button>' + h + '</main>';
  }
  function historyHtml() {
    var p = G.past(), o = G.old();
    return '<main class="sub-page"><header class="hh"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><h1>History</h1></header>' + (p.length ? '<ul class="hist">' + p.map(function (r, n) { var c = (r.cardio || [])[0]; return '<li><button data-past="' + n + '"><b>' + G.NAMES[G.dow(r.date)] + ' ' + G.dmy(r.date) + '</b><small>' + (r.exercises || []).length + ' exercises' + (c ? ', ride ' + (c.km ? f(c.km) + ' km' : f(c.min) + ' min') : '') + (r.painAfter != null ? ', back ' + r.painAfter : '') + '</small></button></li>'; }).join('') + '</ul>' : '<p class="none">Nothing saved on this phone yet.</p>') + (o.length ? '<h2>Old plan</h2><ul class="hist">' + o.slice(0, 80).map(function (r) { return '<li><div><b>' + G.dmy(r.date) + '</b><small>' + esc(r.day) + ', ' + (r.exercises || []).length + ' exercises</small></div></li>'; }).join('') + '</ul>' : '') + '</main>';
  }
  function pastSheet(n) { var r = G.past()[n]; showSheet(head(G.dmy(r.date)) + '<ul class="past">' + (r.exercises || []).map(function (e) { return '<li><span>' + esc(e.name) + '</span><span>' + (e.sets || []).map(function (z) { return (+z.kg > 0 ? f(z.kg) + ' × ' : '') + (f(z.reps) || (f(z.sec) ? f(z.sec) + ' s' : '–')); }).join(', ') + '</span></li>'; }).join('') + (r.cardio || []).map(function (c) { return '<li><span>Ride</span><span>' + [c.min ? f(c.min) + ' min' : '', c.km ? f(c.km) + ' km' : '', c.hr ? f(c.hr) + ' bpm' : ''].filter(Boolean).join(', ') + '</span></li>'; }).join('') + '</ul>', 'Session'); }
  var EQ = [['handle', 'Empty dumbbell handle', 1], ['dbMax', 'Heaviest dumbbell', 5], ['dbStep', 'Dumbbell step', 5], ['cableStep', 'Cable notch', 0.5]];
  function settingsHtml() { return '<main class="sub-page"><header class="hh"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><h1>Settings</h1></header><h2>Equipment</h2><div class="menu">' + EQ.map(function (e) { return '<button data-eq="' + e[0] + '">' + e[1] + '<b>' + f(G.equip(e[0])) + ' kg</b></button>'; }).join('') + '<button data-pull="s">Pulling exercise<b>' + G.pullName() + '</b></button></div><h2>Computer</h2><p class="none">Sending is off in this trial. The real app still sends.</p></main>'; }

  // ---- every press
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button,[data-close],[data-veil]'); if (!b) return; var d = b.dataset, ss = S(), a, x;
    if (d.veil != null) { if (pad && pad.fields.some(function (q3) { return q3.v !== q3.old; })) return pad.done(false); return closeSheet(); }
    if (Date.now() - lastLog < 350 && (b.closest('.act') || d.toggle || d.warm)) return;
    if (d.ver) { if (st.ver !== d.ver) { st.ver = d.ver; closeSheet(); if (ss.at < 0 || st.screen === 'session') { ss.at = G.nextStep(ss); if (ss.at < 0) ss.at = st.ver === 'focus' ? ss.steps.length - 1 : -1; } render(true); if (st.screen === 'session') reveal(); } return; }
    if (d.close != null) return closeSheet();
    if (d.act) { if (d.act === 'start') { st.screen = 'session'; ss.end = null; ss.at = G.nextStep(ss); if (ss.at < 0 && st.ver === 'focus') ss.at = ss.steps.length - 1; render(true); reveal(); } else if (d.act === 'finish') finish(); else if (d.act === 'mode') mode(); else { st.screen = d.act; render(true); } return; }
    if (d.day) { st.date = d.day; render(); return; }
    if (d.tick) { a = d.tick.split(':'); return log(+a[0], +a[1]); }
    if (d.num) { a = d.num.split(':'); return openPad(+a[0], +a[1], a[2]); }
    if (d.pm) { a = d.pm.split(':'); x = ss.steps[+a[0]]; G.setNum(x, +a[1], a[2], Math.max(0, Math.round((G.n0(x.sets[+a[1]][a[2]]) + parseFloat(a[3])) * 100) / 100)); return render(); }
    if (d.warm) { a = d.warm.split(':'); x = ss.steps[+a[0]]; x.sets[+a[1]].warm = !x.sets[+a[1]].warm; closeSheet(); toast('Set ' + (+a[1] + 1) + (x.sets[+a[1]].warm ? ' is a warm-up, it does not count.' : ' counts again.')); return render(); }
    if (d.view) { a = d.view.split(':'); ss.steps[+a[0]].view = +a[1]; ss.at = +a[0]; return render(); }
    if (d.go) return goTo(+d.go);
    if (d.toggle) { ss.at = ss.at === +d.toggle ? -1 : +d.toggle; return render(); }
    if (d.more) return more(+d.more);
    if (d.rest) { if (d.rest === 'skip') setRest(null); else if (rest) { rest.end = Math.max(Date.now(), Math.max(rest.end, d.rest > 0 ? Date.now() : 0) + d.rest * 1000); rest.rung = 0; rest.total = Math.max(rest.total, (rest.end - Date.now()) / 1000); } return tickClock(); }
    if (d.kept) { G.setKept(ss, d.kept); if (ss.at < 0 && st.ver === 'focus') ss.at = ss.steps.length - 1; closeSheet(); return render(true); }
    if (d.add) { G.addSet(ss.steps[+d.add]); ss.at = +d.add; ss.steps[+d.add].view = null; closeSheet(); return render(); }
    if (d.notch) { a = d.notch.split(':'); x = ss.steps[+a[0]]; x.sets.forEach(function (z) { if (!z.done && z.kg !== '') { z.kg = Math.max(0, z.kg + parseFloat(a[1])); } }); closeSheet(); return render(); }
    if (d.max) { x = ss.steps[+d.max]; var m = Math.max.apply(null, x.sets.map(function (z) { return G.n0(z.kg); })); if (m) { st.equip.dbMax = m; toast('Heaviest dumbbell: ' + f(m) + ' kg each.'); } closeSheet(); return render(); }
    if (d.pull) { st.pull = G.pullName() === 'Pull-up' ? 'Bar row' : 'Pull-up'; Object.keys(st.sessions).forEach(function (k) { st.sessions[k].steps.forEach(function (q2) { if (q2.key === 'pullup') q2.name = G.pullName() + (q2.testOnly ? ' test' : ''); }); }); closeSheet(); return render(); }
    if (d.left) { x = ss.steps[+d.left]; return onePad('How many more could you have done?', 'more reps, in your hardest set', 1, x.leftNow, function (v) { x.leftNow = v === '' ? null : v; if (v === '') x.leftNow = x.left; closeSheet(); render(); }); }
    if (d.bike) { x = ss.steps[+d.bike]; if (x.orig) { G.bikeForRuns(ss, +d.bike, ''); ss.at = +d.bike; closeSheet(); return render(); } return showSheet(head('Why the bike?') + '<div class="menu">' + [['back', 'Back hurt'], ['soreness', 'Sore legs'], ['ground', 'Bad ground'], ['other', 'Another reason']].map(function (w) { return '<button data-why="' + d.bike + ':' + w[0] + '">' + w[1] + '</button>'; }).join('') + '</div>', 'Why the bike?'); }
    if (d.why) { a = d.why.split(':'); G.bikeForRuns(ss, +a[0], a[1]); ss.at = +a[0]; closeSheet(); return render(); }
    if (d.hrs) { a = d.hrs.split(':'); x = ss.steps[+a[0]]; return onePad(x.name, +a[1] ? 'heart rate to' : 'heart rate from', 5, x.hr[+a[1]], function (v) { if (v > 0) { x.edited = true; x.hr = x.hr.slice(); x.hr[+a[1]] = v; x.guide = x.guide.replace(/heart rate \d+ to \d+/i, function (g) { return g.slice(0, 11) + x.hr[0] + ' to ' + x.hr[1]; }); } closeSheet(); render(); }); }
    if (d.eff) { a = d.eff.split(':'); x = ss.steps[+a[0]]; return onePad(x.name, { n: 'hard efforts', len: 'minutes each', easy: 'easy minutes' }[a[1]], 1, x.efforts[a[1]], function (v) { x.edited = true; if (v !== '') x.efforts[a[1]] = v; x.guide = x.efforts.n + ' hard x ' + x.efforts.len + ' min, ' + x.efforts.easy + ' easy between'; closeSheet(); render(); }); }
    if (d.shoe) { a = d.shoe.split(':'); x = ss.steps[+a[0]]; var z = x.sets[+a[1]], W = ['shoes', 'barefoot shoes', 'barefoot'], to = W[(W.indexOf(z.shoe) + 1) % 3]; if (to !== 'shoes') { if (x.fw.locked) { toast(x.fw.why + '.'); return; } var n = x.sets.filter(function (o) { return o !== z && o.shoe !== 'shoes'; }).length; if (n + 1 > x.fw.cap) { toast('Only ' + x.fw.cap + ' of the ' + x.sets.length + ' runs barefoot this time.'); return; } } z.shoe = to; render(); if (!sheet.hidden) more(+a[0]); return; }
    if (d.pf) { pad.at = +d.pf; pad.fresh = true; return drawPad(); }
    if (d.step) { x = pad.fields[pad.at]; x.v = f(Math.max(0, G.n0(x.v) + (+d.step) * x.step)); pad.fresh = true; return drawPad(); }
    if (d.key) return press(d.key);
    if (d.pok) return pad.done(d.pok === '1');
    if (d.fin) { if (d.fin === 'yes') ss.steps.forEach(function (o) { if (G.doneN(o)) o.sets.forEach(function (z2) { if (!z2.warm && !G.lacks(o, z2)) z2.done = true; }); }); closeSheet(); return finish(true); }
    if (d.body) { return onePad('Monday numbers', { kg: 'kg', waist: 'cm at the navel', rhr: 'beats, on waking', height: 'cm' }[d.body], d.body === 'kg' ? 0.5 : 1, ss.body[d.body], function (v) { if (v === '') delete ss.body[d.body]; else ss.body[d.body] = v; closeSheet(); render(); }); }
    if (d.eq) { x = EQ.filter(function (e) { return e[0] === d.eq; })[0]; return onePad(x[1], 'kg', x[2], G.equip(d.eq), function (v) { if (d.eq === 'dbStep' && (!(v > 0) || v % 5)) { pad.ask = 'Use 5, 10 or 15: both ends stay the same'; drawPad(); return; } if (v > 0) st.equip[d.eq] = v; closeSheet(); render(); }, 'Used from the next session you open'); }
    if (d.past) return pastSheet(+d.past);
    if (d.q) { a = d.q.split(':'); if (a[0] === 'back') { if (st.fin > 0) st.fin--; else { st.screen = 'session'; ss.end = null; } } else if (a[0] === 'done') { st.screen = 'home'; st.fin = 0; } else if (a[0] === 'again') { G.reset(st.date); st.screen = 'home'; st.fin = 0; } else { if (a[0] === 'pain') ss.pain = +a[1]; if (a[0] === 'tight') ss.tight = a[1]; if (a[0] === 'foot') ss.foot = a[1]; st.fin = (st.fin || 0) + 1; } return render(true); }
  });
  document.addEventListener('keydown', function (e) { if (sheet.hidden) return; if (e.key === 'Escape') { e.preventDefault(); return closeSheet(); } if (pad && /^[0-9.]$/.test(e.key)) return press(e.key); if (pad && e.key === 'Backspace') return press('del'); if (e.key === 'Tab') { var L = sheet.querySelectorAll('button'); if (!L.length) return; if (e.shiftKey && (document.activeElement === L[0] || !document.activeElement.matches('button'))) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === L[L.length - 1]) { e.preventDefault(); L[0].focus(); } } });
  window.addEventListener('resize', function () { var p = document.getElementById('pages'); if (p) p.scrollLeft = Math.max(0, S().at) * p.clientWidth; });
  render(true);
})();
