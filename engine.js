/* The session behind all three layouts (23/12/2026). No screen code here.
   RULE: the real app's storage is read once, copied, and never written. The trial's own state is in sessionStorage 'gymtrial.v1', gone when the tab closes. */
(function () {
  'use strict';
  var T = window.Training, P = window.GYM_PLAN, F = window.Fill, MINE = 'gymtrial.v1';
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], DAYS = [1, 3, 4, 5];
  function pad(n) { return ('0' + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function n0(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fnum(v) { return v === '' || v == null || v !== v ? '' : String(Math.round(v * 100) / 100); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function readReal(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  var REAL = readReal('ttc-gym-session-v1'), OLD = readReal('gym.v1'); REAL.sessions = REAL.sessions || {}; OLD.sessions = OLD.sessions || [];
  var today = ymd(new Date());

  var SHORT = { squat: 'Back squat', bench: 'Bench press', benchblock: 'Bench press', pullup: 'Pull-up', hipthrust: 'Hip thrust', deadbug: 'Dead bug', sideplank: 'Side plank', bridge: 'Glute bridge', rdl: 'Romanian deadlift', incline: 'Incline dumbbell press', pulldown: 'Lat pulldown', pulldownblock: 'Lat pulldown', split: 'Rear-foot split squat', goblet: 'Goblet split squat', carry: 'Kettlebell carry' };
  var MUSTKG = /^(bar|db|cable|ball|follow)$/;   // the real app's rule: these need a weight before a tick
  var KEPT = { full: 'Whole session', swap: 'Easier on my back', minimum: '20 minutes', walk: 'Easy 20, no weights' };

  var st = { ver: '', screen: 'home', date: '', sessions: {}, equip: {}, pull: '' };
  try { st = Object.assign(st, JSON.parse(sessionStorage.getItem(MINE)) || {}); } catch (e) {}
  function keep() { try { sessionStorage.setItem(MINE, JSON.stringify(st)); } catch (e) {} }
  function equip(k) { var d = { handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5 }; return st.equip[k] != null ? st.equip[k] : (REAL[k] != null && REAL[k] !== '' ? REAL[k] : d[k]); }
  function pullName() { return st.pull || (REAL.pull === 'Bar row' ? 'Bar row' : 'Pull-up'); }

  function sessionsBefore(date) { return Object.keys(REAL.sessions).filter(function (d) { return d < date; }).sort(); }
  function exIn(rec, key) { return (rec.exercises || []).filter(function (x) { return (x.key || F.keyOf(x.name)) === key && !x.testOnly; })[0]; }
  function lastSets(key, date) {
    var ds = sessionsBefore(date).reverse();
    for (var i = 0; i < ds.length; i++) { var e = exIn(REAL.sessions[ds[i]], key); if (e && (e.sets || []).some(function (z) { return z.kg || z.reps || z.sec; })) return (e.sets || []).filter(function (z) { return !z.test && !z.warmup; }); }
    return [];
  }
  function hist(key) {
    return Object.keys(REAL.sessions).sort().map(function (d) { var e = exIn(REAL.sessions[d], key); if (!e) return null; var ss = (e.sets || []).filter(function (z) { return !z.test && !z.warmup && (z.kg || z.reps || z.sec); }); return ss.length ? { date: d, sets: ss } : null; }).filter(Boolean);
  }
  function fillFor(date) { return F.build(T, P, Object.keys(REAL.sessions).filter(function (d) { return d !== date; }).map(function (d) { return clone(REAL.sessions[d]); }), date, { week: T.weekOf(null, date), pull: pullName(), dbStep: equip('dbStep'), handle: equip('handle'), dbMax: equip('dbMax'), cableStep: equip('cableStep') }); }

  // ---- the steps of a day: each run block, lift or ride is one step with sets that are ticked
  function liftStep(it, date) {
    var unit = it.unit === 'seconds' ? 'sec' : 'reps', hasKg = !(it.type === 'bw' || it.type === 'bridge') && !it.testOnly, last = it.testOnly ? [] : lastSets(it.key, date), side = it.perSide ? (/split|goblet/.test(it.key) ? ' a leg' : ' a side') : '';
    var g = it.testOnly ? 'As many clean reps as you can' : it.sets[0].test ? 'One hard set of 5, then ' + (it.sets.length - 1) + ' at 80%' : it.range[0] + ' to ' + it.range[1] + (unit === 'sec' ? ' seconds' : ' reps') + side + (it.left != null ? ', stop when you could do ' + it.left + ' more' : '');
    var notes = [it.how, it.implement === 'ball' ? 'The slam ball.' : it.implement === 'db' && /split|goblet/.test(it.key) ? 'One adjustable dumbbell, upright at the chest.' : '', it.why].concat(it.notes || []).filter(Boolean);
    return { id: it.key + (it.testOnly ? ':t' : ''), key: it.key, kind: 'lift', name: it.testOnly ? pullName() + ' test' : it.key === 'pullup' ? pullName() : (SHORT[it.key] || it.name), full: it.name, unit: unit, hasKg: hasKg, needKg: hasKg && MUSTKG.test(it.type), each: it.implement === 'db' && it.key === 'incline', side: side, guide: g, notes: notes, left: it.left, leftNow: it.left, rest: typeof it.rest === 'number' && it.rest > 0 ? it.rest : 90,
      step: it.implement === 'db' ? equip('dbStep') : it.type === 'cable' || it.key === 'pulldownblock' ? equip('cableStep') : 2.5, notch: it.notch || (it.type === 'cable' ? { dir: 1, step: equip('cableStep') } : null), db: it.implement === 'db', backoff: !!it.backoff, testKey: it.testKey || '', testOnly: !!it.testOnly, imp: it.implement || '',
      sets: it.sets.map(function (z, j) { var l = last[Math.min(j, last.length - 1)] || null; return { kg: z.kg, v: unit === 'sec' ? z.sec : z.reps, test: !!z.test, warm: false, done: false, last: l ? { kg: l.kg, v: unit === 'sec' ? l.sec : l.reps } : null }; }) };
  }
  function rideStep(cd) {
    var e = cd.efforts, g = cd.test ? '20 minutes, hard and steady' : e ? e.n + ' hard x ' + e.len + ' min, ' + e.easy + ' easy between' : 'Easy, heart rate ' + cd.hr[0] + ' to ' + cd.hr[1];
    return { id: 'ride:' + cd.kind, key: cd.kind, kind: 'ride', name: cd.kind === 'finisher' ? 'Easy bike finish' : cd.name, full: cd.name, guide: g, notes: [cd.note, e ? 'Hard efforts: heart rate ' + cd.hard[0] + ' to ' + cd.hard[1] + ', never above ' + cd.hrMax + '. Easy between: 125 to 145.' : 'Heart rate ' + cd.hr[0] + ' to ' + cd.hr[1] + (cd.hrMax ? ', never above ' + cd.hrMax : '') + '.', 'Kilometres have no target. Leave them blank if you like.'].filter(Boolean), test: !!cd.test, efforts: e ? clone(e) : null, hr: cd.hr, rest: 0,
      sets: [{ min: cd.min, km: '', hr: '', lastKm: cd.lastKm, done: false }] };
  }
  function runStep(r, fw) {
    var sets = []; for (var i = 0; i < r.runs; i++) sets.push({ sec: '', shoe: 'shoes', done: false });
    return { id: 'runs', key: 'runs', kind: 'run', name: 'Runs', full: 'Runs, before the squat', dist: r.dist, guide: r.dist + ' at ' + r.effort + ', rest: ' + r.rest.toLowerCase(), effort: r.effort, restWord: r.rest, stepName: r.step, fw: fw, rest: /min/.test(r.rest) ? n0(r.rest) * 60 : 0, step: 0.5,
      notes: ['Warm up first: easy jog for 3 minutes, then the drills.', r.buildup ? 'Two build-up runs of 60 m first, at about 60% and 80%, in running shoes. They are not counted.' : '', 'Run only if your back is 0 to 2, your legs are not sore and the ground is dry and flat. Otherwise 10 minutes of easy bike.', r.easy ? 'Easy runs only this week, never sprints.' : '', '60% is relaxed with long strides. 75 to 80% is quick but relaxed. 90 to 95% is nearly flat out but smooth.', fw.locked ? fw.why + '.' : 'Barefoot or barefoot shoes on at most ' + fw.cap + ' of the ' + r.runs + '. Fully barefoot only on short even grass or a clean smooth track.', r.why].filter(Boolean), sets: sets };
  }
  // what each version of the day changes, word for word from the programme's own swap list and short version
  function plainLift(id, name, guide, sets, kg, v, unit, note) { return { id: id, key: id, kind: 'lift', name: name, full: name, unit: unit || 'reps', hasKg: kg !== null, needKg: false, side: '', guide: guide, notes: [note], left: null, leftNow: null, rest: 90, step: 2.5, notch: null, sets: Array.apply(null, Array(sets)).map(function () { return { kg: kg === null ? '' : kg, v: v, test: false, warm: false, done: false, last: null }; }) }; }
  function easyBike(id, min, name, guide, note) { return { id: id, key: 'easy', kind: 'ride', name: name, full: name, guide: guide, notes: [note], test: false, efforts: null, hr: [125, 145], rest: 0, sets: [{ min: min, km: '', hr: '', lastKm: null, done: false }] }; }
  function runInfo(x) { return { runs: x.sets.length, dist: x.dist, effort: x.effort, rest: x.restWord, step: x.stepName }; }
  // the easy bike in place of the runs, with his reason; the runs are kept inside it, so he can go back
  function bikeForRuns(ss, i, why) { var x = ss.steps[i]; if (why === '') { if (x.orig) ss.steps[i] = x.orig; return; } if (x.orig) { x.why = why; return; } var b = easyBike('runs-bike', 10, 'Easy bike', 'In place of the runs, heart rate 125 to 145', 'Never move the runs to another day.'); b.orig = x; b.runs = runInfo(x); b.why = why; ss.steps[i] = b; }
  function swapStep(x, dow) {
    var was = 'In place of: ' + x.full + '.';
    if (x.key === 'runs') { var eb = easyBike('sw-runs', 10, 'Easy bike', 'Heart rate 125 to 145', was + ' No running with your back at 3 or more.'); eb.runs = runInfo(x); eb.why = 'back'; return eb; }
    if (x.key === 'squat') return plainLift('sw-squat', 'Goblet squat to the bench', '8 to 12 reps, bell at the chest', 3, 20, 8, 'reps', was);
    if (x.key === 'hipthrust' || x.key === 'bridge') return plainLift('sw-' + x.key, 'Floor glute bridge', '12 reps, one leg if easy', dow === 1 ? 3 : 2, null, 12, 'reps', was);
    if (x.key === 'rdl') return plainLift('sw-rdl', 'Cable pull-through', '10 to 12 reps, feel the glutes', 3, '', 10, 'reps', was + ' Rope on the low pulley.');
    if (x.key === 'carry') return plainLift('sw-carry', 'Side plank', '20 seconds a side', 2, null, 20, 'sec', was);
    if (x.key === 'split' || x.key === 'goblet') { x.name = 'Goblet split squat, foot low'; x.guide = 'Or step-ups on a low bench'; x.notes.unshift(was); return x; }
    if (x.kind === 'ride') { if (x.efforts || x.test) return easyBike('sw-ride', x.sets[0].min, 'Easy ride', 'No hard efforts today', was + ' Handlebar higher, or sit more upright.'); x.guide = 'Handlebar higher, sit upright'; }
    return x;
  }
  function build(date, kept) {
    var f = fillFor(date); if (!f) return null; var s = f.s, steps = [], items = f.items.slice(), rides = f.cardio.slice(), dow = s.dow;
    if (f.run) steps.push(runStep(f.run, T.footwearRule(sessionsBefore(date).map(function (d) { return REAL.sessions[d]; }), date, f.run)));
    items.filter(function (z) { return z.testOnly; }).forEach(function (z) { steps.push(liftStep(z, date)); });
    var used = {}; s.lifts.forEach(function (x) { if (x.cardio) { var c = rides.shift(); if (c) steps.push(rideStep(c)); return; } for (var i = 0; i < items.length; i++) if (items[i].name === x.name && !items[i].testOnly && !used[i]) { used[i] = 1; steps.push(liftStep(items[i], date)); break; } });
    if (kept === 'swap') steps = steps.map(function (x) { return swapStep(x, dow); });
    if (kept === 'walk') steps = [easyBike('walk', 20, 'Easy walk or upright ride', 'No weights today', 'Your back is at 4 to 6: easy walking or an upright easy ride only.')];
    if (kept === 'minimum') {
      if (dow === 3) steps = [easyBike('min-ride', 20, 'Easy ride or brisk walk', 'Warm-up included', 'The short version of Wednesday.')];
      else if (dow === 5) { var r5 = easyBike('min-ride', 17, 'Short bike', '3 hard x 1 min, 2 easy between', '5 minutes easy, 3 hard efforts of 1 minute with 2 minutes easy between, 5 minutes easy.'); r5.efforts = { n: 3, len: 1, easy: 2 }; steps = [r5]; }
      else { var two = steps.filter(function (x) { return x.kind === 'lift' && !x.testOnly; }).slice(0, 2); two.forEach(function (x) { x.sets = x.sets.slice(0, 2); if (x.left != null) { x.left = x.leftNow = 2; if (!x.sets[0].test) x.guide = x.guide.replace(/could do \d+ more/, 'could do 2 more'); } });
        steps = [easyBike('min-warm', 2, 'Bike warm-up', 'Easy, 2 minutes', 'The short version starts here.'), plainLift('birddog', 'Bird-dog', 'One set, 8 is only a starting number', 1, null, 8, 'reps', 'The programme names one set and no number of reps.'), plainLift('deadbug', 'Dead bug', 'One set, 8 is only a starting number', 1, null, 8, 'reps', 'The programme names one set and no number of reps.')].concat(two); }
    }
    var GAP = { 'cable notch': [/^(cable)$/, 'The size of one cable notch is not set yet (Settings). Type the new weight yourself.'], 'dumbbell weight': [/^(db)$/, 'The dumbbell handle weight is not set yet (Settings). Type what you load, handle included.'], 'dumbbell floor': [/^(db)$/, 'One dumbbell step down. Not below the handle plus one 2.5 kg plate on each end.'], 'dumbbell maximum': [/^(db)$/, 'The next step is above your heaviest dumbbell, so the weight stays.'] };
    f.gaps.forEach(function (g) { if (GAP[g]) steps.forEach(function (x) { if (x.kind === 'lift' && (x.db ? 'db' : x.notch ? 'cable' : '').match(GAP[g][0])) { x.gap = GAP[g][1]; x.notes.unshift(x.gap); } }); });
    return { date: date, dow: dow, week: f.week, type: f.type, practice: f.practice, day: s.day, title: s.title, kept: kept, steps: steps, start: null, end: null, pain: null, tight: '', foot: '', body: {}, at: 0 };
  }
  function get(date) { if (!st.sessions[date]) { var s = build(date, 'full'), r = REAL.sessions[date]; if (r && !(st.blank && st.blank[date])) s = restore(s, r); st.sessions[date] = s; } return st.sessions[date]; }
  // a session already saved for this day opens with its ticks, as in the real app. The saved record is only read.
  function restore(s, r) {
    if (r.kept && r.kept !== 'full' && KEPT[r.kept]) s = build(s.date, r.kept);
    (r.exercises || []).forEach(function (e) {
      var k = e.key || F.keyOf(e.name), x = s.steps.filter(function (q) { return q.kind === 'lift' && q.key === k && !!q.testOnly === !!e.testOnly; })[0], unit = (e.sets || []).some(function (z) { return z.sec; }) ? 'sec' : 'reps';
      if (!x) { x = plainLift('was-' + k + (e.testOnly ? ':t' : ''), e.name, 'Saved before', 0, (e.sets || []).some(function (z) { return +z.kg > 0; }) ? 0 : null, 0, unit, 'From the session saved on this phone.'); x.key = k; s.steps.push(x); }
      (e.sets || []).concat(e.warmups || []).forEach(function (z, i) { var n = z.n != null ? z.n : i, was = x.sets[n]; while (x.sets.length < n) x.sets.push({ kg: '', v: '', test: false, warm: false, done: false, last: null }); x.sets[n] = { kg: z.kg == null ? '' : z.kg, v: z[x.unit] == null ? '' : z[x.unit], test: !!z.test, warm: !!z.warmup, done: true, last: was ? was.last : null }; if (z.left != null) x.leftNow = z.left; });
    });
    (r.cardio || []).forEach(function (c) { var x = s.steps.filter(function (q) { return q.kind === 'ride' && (q.key === c.kind || (q.test && c.test)); })[0]; if (!x) { x = easyBike('was-ride-' + c.kind, 0, 'Ride', 'Saved before', 'From the session saved on this phone.'); x.key = c.kind; s.steps.push(x); } x.sets[0] = Object.assign(x.sets[0], { min: c.min == null ? '' : c.min, km: c.km == null ? '' : c.km, hr: c.hr == null ? '' : c.hr, done: true }); if (c.hrLo && c.hrHi) x.hr = [c.hrLo, c.hrHi]; if (c.efforts) x.efforts = clone(c.efforts); });
    if (r.runs) s.steps.forEach(function (x, i) { if (x.kind !== 'run') return; if (r.runs.swap) { bikeForRuns(s, i, r.runs.swap); s.steps[i].sets[0].done = true; return; } x.sets.forEach(function (z, j) { z.sec = (r.runs.secs || [])[j] || ''; z.shoe = (r.runs.shoes || [])[j] || 'shoes'; z.done = !!r.runs.done; }); s.tight = r.runs.tight || ''; s.foot = r.runs.pain || ''; });
    s.pain = r.painAfter == null ? null : r.painAfter; s.body = clone(r.body || {}); s.start = r.start || null; s.end = r.end || null; s.at = nextStep(s); return s;
  }
  // Changing the version never loses anything he logged, typed or added: a set or an exercise the new version leaves out is put aside whole (hidden sets, ss.away) and comes back as it was.
  // An exercise with logged sets that the new version leaves out stays at the top with those sets, as in the real app.
  function touched(z) { return z.done || z.typed || z.added; }
  function keyOfStep(x) { return x.id === 'runs-bike' ? 'runs' : x.id; }
  function whole(x) { x.sets.concat(x.hidden || []).forEach(function (z, n) { if (z.o == null) z.o = n; }); if (x.hidden) { x.sets = x.sets.concat(x.hidden).sort(function (a, b) { return a.o - b.o; }); delete x.hidden; } return x; }
  function setKept(ss, kept) {
    if (kept === ss.kept) return; var n = build(ss.date, kept), all = {}, order = [], away = [], extra = [];
    ss.steps.concat(ss.away || []).forEach(function (x) { var k = keyOfStep(whole(x)); if (!all[k]) order.push(k); all[k] = x; });
    var shown = n.steps.map(function (m) {
      var k = keyOfStep(m), x = all[k]; if (!x) return whole(m); delete all[k]; if (x.id !== m.id) return x;
      var want = m.sets.length, mine = x.sets.filter(function (z) { return !z.added; }).length, at = 0; if (mine < want) m.sets.slice(mine).forEach(function (z) { z.o = 1 + Math.max.apply(null, [-1].concat(x.sets.map(function (q) { return q.o; }))); x.sets.push(z); });
      var hide = x.sets.filter(function (z) { if (z.added) return false; at++; return at > want && !touched(z); }); if (hide.length) { x.sets = x.sets.filter(function (z) { return hide.indexOf(z) < 0; }); x.hidden = hide; }
      if (x.leftNow === x.left) x.leftNow = m.leftNow; x.left = m.left; x.name = m.name; x.notes = m.notes; if (!x.edited) x.guide = m.guide; return x;
    });
    order.forEach(function (k) { var x = all[k]; if (!x) return; var d = x.sets.filter(function (z) { return z.done; }); if (!d.length) return away.push(x); if (d.length < x.sets.length) { x.hidden = x.sets.filter(function (z) { return !z.done; }); x.sets = d; } extra.push(x); });
    ss.kept = kept; ss.steps = extra.concat(shown); ss.away = away; ss.at = nextStep(ss); keep();
  }

  // ---- sets
  function isDone(x) { return x.sets.every(function (z) { return z.done; }); }
  function doneN(x) { return x.sets.filter(function (z) { return z.done && !z.warm; }).length; }
  function workN(x) { return x.sets.filter(function (z) { return !z.warm; }).length; }
  function nextSet(x) { for (var i = 0; i < x.sets.length; i++) if (!x.sets[i].done) return i; return -1; }
  function nextStep(ss) { for (var i = 0; i < ss.steps.length; i++) if (!isDone(ss.steps[i])) return i; return -1; }
  function counts(ss) { var d = 0, t = 0; ss.steps.forEach(function (x) { d += doneN(x); t += workN(x); }); return { done: d, total: t }; }
  function lacks(x, z) { return x.kind !== 'lift' ? '' : x.needKg && (z.kg === '' || z.kg == null) ? 'kg' : (z.v === '' || z.v == null || !(z.v > 0)) ? 'v' : ''; }
  function setNum(x, i, k, val) {
    var z = x.sets[i]; z[k] = val; if (k === 'kg') { if (i > 0) z.typed = true;
      x.sets.forEach(function (o, j) { if (j <= i || o.done || o.typed) return; o.kg = x.backoff && i === 0 && z.test ? Math.max(20, Math.floor(val * 0.8 / 5 + 1e-9) * 5) : (x.backoff && z.test ? o.kg : val); }); }
  }
  function addSet(x) { var l = x.sets[x.sets.length - 1], c = clone(l); c.done = false; c.test = false; c.warm = false; c.added = true; c.typed = false; c.o = 1 + Math.max.apply(null, x.sets.concat(x.hidden || []).map(function (z, n) { return z.o == null ? n : z.o; })); x.sets.push(c); }

  // ---- the record, in the same shape as the real app's, so the pick can be built into it later. In the trial it is shown and thrown away.
  function record(ss) {
    var rec = { id: 'session-' + ss.date, date: ss.date, day: ss.day + ': ' + ss.title, week: ss.week, kept: ss.kept === 'walk' ? 'minimum' : ss.kept, source: 'Phone', exercises: [], cardio: [], painAfter: ss.pain, tests: {}, start: ss.start, end: ss.end };
    var ran = ss.steps.some(function (x) { return x.kind === 'run' && x.sets.some(function (z) { return z.done; }); });
    ss.steps.forEach(function (x) {
      var d = x.sets.map(function (z, n) { return Object.assign({ n: z.o == null ? n : z.o }, z); }).filter(function (z) { return z.done; }); if (!d.length) return;
      if (x.kind === 'run') { var R = x.sets.concat(x.hidden || []).sort(function (a, b) { return (a.o || 0) - (b.o || 0); }); rec.runs = { step: x.stepName, shoes: R.map(function (z) { return z.shoe; }), secs: R.map(function (z) { return z.sec; }), runs: R.length, dist: x.dist, effort: x.effort, rest: x.restWord, tight: ss.tight, pain: ss.foot, level: x.fw.level, done: d.length === R.length }; return; }
      if (x.kind === 'ride') { if (x.why && !ran) { rec.runs = { step: x.runs.step, runs: x.runs.runs, dist: x.runs.dist, effort: x.runs.effort, rest: x.runs.rest, shoes: [], secs: [], tight: '', swap: x.why, pain: '', level: 0, done: false }; return; } var c = { type: 'Cycling', kind: x.key, min: d[0].min || null, km: d[0].km || null, hr: d[0].hr || null, hrLo: x.hr[0], hrHi: x.hr[1] }; if (x.efforts) c.efforts = x.efforts; if (x.test) c.test = true; rec.cardio.push(c); return; }
      var e = { name: x.name, key: x.key, sets: [] }; d.forEach(function (z) { var q = { kg: z.kg, n: z.n }; q[x.unit] = z.v; if (z.test) q.test = true; if (z.warm) { q.warmup = true; (e.warmups = e.warmups || []).push(q); } else { if (x.leftNow != null && !z.test) q.left = x.leftNow; e.sets.push(q); } }); if (e.sets.length) rec.exercises.push(e);
    });
    if (Object.keys(ss.body).length) rec.body = clone(ss.body);
    return rec;
  }
  function best(rec, key, kind) { if (kind === 'ride') return Math.max.apply(null, [0].concat((rec.cardio || []).filter(function (c) { return c.kind === key; }).map(function (c) { return n0(c.km); }))); var e = exIn(rec, key); if (!e) return 0; var w = e.sets.some(function (z) { return +z.kg > 0; }); return Math.max.apply(null, [0].concat(e.sets.filter(function (z) { return !z.test && !z.warmup; }).map(function (z) { return w ? n0(z.kg) : n0(z.reps) || n0(z.sec); }))); }
  function summary(ss) {
    var r = record(ss), sets = 0, kg = 0, km = 0, news = [], before = Object.keys(REAL.sessions).filter(function (d) { return d !== ss.date; });
    function cmp(key, kind, name, unit) { var c = best(r, key, kind), p = Math.max.apply(null, [0].concat(before.map(function (d) { return best(REAL.sessions[d], key, kind); }))); if (p > 0 && c > p) news.push(name + ' ' + fnum(c) + ' ' + unit + ', was ' + fnum(p)); }
    r.exercises.forEach(function (e) { e.sets.forEach(function (z) { sets++; kg += n0(z.kg) * n0(z.reps); }); cmp(e.key, '', e.name, e.sets.some(function (z) { return +z.kg > 0; }) ? 'kg' : e.sets[0].sec != null ? 's' : 'reps'); });
    r.cardio.forEach(function (c) { km += n0(c.km); cmp(c.kind, 'ride', 'Ride', 'km'); });
    var runs = 0; ss.steps.forEach(function (x) { if (x.kind === 'run') runs = doneN(x); });
    return { secs: ss.start ? (Date.parse(ss.end || new Date().toISOString()) - Date.parse(ss.start)) / 1000 : 0, sets: sets, kg: Math.round(kg), km: Math.round(km * 10) / 10, rides: r.cardio.length + (r.runs && r.runs.swap ? 1 : 0), runs: runs, news: news };
  }

  function dow5(date) { return new Date(date + 'T12:00:00').getDay() === 5; }
  // ---- the week and the front page
  function monday(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); }
  function week() { var now = new Date(), m = monday(now); return [0, 2, 3, 4].map(function (o) { var x = new Date(m.getFullYear(), m.getMonth(), m.getDate() + o), k = ymd(x); return { date: k, name: NAMES[x.getDay()], today: k === today, done: !!REAL.sessions[k], past: k < today }; }); }
  function mainDay() { var d = new Date(); for (var i = 0; i < 7; i++) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); if (DAYS.indexOf(x.getDay()) >= 0) return ymd(x); } }
  function streak() { var have = {}, w, c = 0; Object.keys(REAL.sessions).concat(OLD.sessions.map(function (x) { return x.date || ''; })).forEach(function (s) { if (/^\d{4}-\d\d-\d\d/.test(s)) have[ymd(monday(new Date(s.slice(0, 10) + 'T12:00:00')))] = 1; }); w = monday(new Date()); if (!have[ymd(w)]) w.setDate(w.getDate() - 7); while (have[ymd(w)]) { c++; w.setDate(w.getDate() - 7); } return c; }
  function lastBody(date) { var d = sessionsBefore(date).filter(function (k) { return REAL.sessions[k].body; }).pop(); return d ? { date: d, b: clone(REAL.sessions[d].body) } : null; }
  function weekWord(ss) { return ss.practice ? 'Practice day, week 1 starts ' + dmy(T.DEFAULT.weekOne) : 'Week ' + ss.week + (ss.type === 'test' ? ', test week' : ss.type === 'lighter' ? ', lighter week' : ''); }
  function namesOf(date, kept) { var full = build(date, 'full').steps.map(function (x) { return x.name; }), n = build(date, kept).steps.map(function (x) { return x.name; }); return kept === 'swap' ? n.filter(function (x) { return full.indexOf(x) < 0; }) : n; }
  var TITLE = {}; function dayTitle(date) { if (dow5(date)) { if (!TITLE[date]) { var b = build(date, 'full'); TITLE[date] = b && b.steps.some(function (x) { return x.test; }) ? '20-minute ride test' : 'Bike intervals'; } return TITLE[date]; } return { 1: 'Runs and legs', 3: 'Easy ride', 4: 'Hinge day' }[new Date(date + 'T12:00:00').getDay()]; }

  window.GE = { T: T, F: F, KEPT: KEPT, NAMES: NAMES, st: st, keep: keep, today: today, dmy: dmy, fnum: fnum, n0: n0, equip: equip, pullName: pullName, hist: hist, get: get, build: build, setKept: setKept, isDone: isDone, doneN: doneN, workN: workN, nextSet: nextSet, nextStep: nextStep, counts: counts, lacks: lacks, setNum: setNum, addSet: addSet, record: record, summary: summary, week: week, mainDay: mainDay, streak: streak, dayTitle: dayTitle,
    past: function () { return Object.keys(REAL.sessions).sort().reverse().map(function (d) { return clone(REAL.sessions[d]); }); }, old: function () { return clone(OLD.sessions).reverse(); }, dow: function (d) { return new Date(d + 'T12:00:00').getDay(); }, reset: function (date) { delete st.sessions[date]; st.blank = st.blank || {}; st.blank[date] = 1; keep(); }, bikeForRuns: bikeForRuns, lastBody: lastBody, weekWord: weekWord, namesOf: namesOf };
})();
