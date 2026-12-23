/* The three layouts. Each gives home(), session(ss) and nothing else; every press is handled once in ui.js.
   list  = the whole session as one table.  focus = one exercise fills the screen, swipe for the rest.  open = one line each, only the current one is open. */
(function () {
  'use strict';
  var G = window.GE, f = G.fnum;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var I = { tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>', back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>', gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>' };
  function u(x) { return x.unit === 'sec' ? 'sec' : 'reps'; }
  function pair(x, z) { if (!z) return ''; if (x.kind === 'run') return z.sec !== '' ? f(z.sec) + ' s' : ''; if (x.kind === 'ride') return f(z.min) + ' min' + (z.km !== '' && z.km != null ? ', ' + f(z.km) + ' km' : ''); var v = f(z.v) || '?'; return (x.hasKg && z.kg !== '' && z.kg != null ? f(z.kg) + ' × ' : '') + v + (x.unit === 'sec' ? ' s' : ''); }
  function bar(ss) { var c = G.counts(ss); return '<header class="bar"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><span class="clock" data-clock>0:00</span><button class="mode" data-act="mode">' + esc(G.KEPT[ss.kept]) + I.down + '</button><span class="cnt"><b>' + c.done + '</b>/' + c.total + '</span><button class="fin" data-act="finish">Finish</button></header><p class="warn" id="warn">Back pain 4+: no weights. 7+, or a numb or weak leg: stop, see a doctor or physiotherapist.</p>'; }
  function tick(i, j, z, label) { return '<button class="tick' + (z.done ? ' on' : '') + '" data-tick="' + i + ':' + j + '" aria-pressed="' + z.done + '" aria-label="' + esc(label) + '"><i>' + I.tick + '</i></button>'; }
  function cell(i, j, k, v, unit, name, cls) { var b = v === '' || v == null; return '<button class="num' + (b ? ' blank' : '') + (cls ? ' ' + cls : '') + '" data-num="' + i + ':' + j + ':' + k + '" aria-label="' + esc(name + ', ' + (b ? 'not set' : f(v)) + ' ' + unit + ', change') + '"><b>' + (b ? '–' : esc(f(v))) + '</b><small>' + unit + '</small></button>'; }
  function idx(i, j, x, z) { return x.kind !== 'lift' ? '<span class="ix">' + (j + 1) + '</span>' : '<button class="ix' + (z.warm ? ' w' : '') + '" data-warm="' + i + ':' + j + '" aria-pressed="' + z.warm + '" aria-label="Set ' + (j + 1) + ', ' + (z.warm ? 'warm-up, does not count' : 'press to mark as warm-up') + '">' + (z.warm ? 'W' : z.test ? '<small>Test</small>' : j + 1) + '</button>'; }
  // the reps he could still have done: shown from the first logged set on, so it is seen before it is saved
  function more(i, x) { var n = G.nextSet(x); return x.leftNow == null || (n >= 0 && n < x.sets.length - 1 && !G.doneN(x)) ? '' : '<button class="lft" data-left="' + i + '">Could still do<b>' + x.leftNow + ' more</b></button>'; }
  function what(x, j) { return x.kind === 'run' ? 'Run ' + (j + 1) : x.kind === 'ride' ? x.name : 'Set ' + (j + 1); }
  // one row: number, last time, figures, tick. Used by the list and by the open exercise
  function row(i, j, x, isNext) {
    var z = x.sets[j], n = x.name + ' ' + what(x, j).toLowerCase(), mid;
    if (x.kind === 'run') mid = '<span class="was">' + (z.shoe === 'shoes' ? '' : z.shoe === 'barefoot' ? 'barefoot' : 'barefoot shoes') + '</span><span class="fix"><b>' + esc(x.dist.replace(' m', '')) + '</b><small>m</small></span>' + cell(i, j, 'sec', z.sec, 'sec', n);
    else if (x.kind === 'ride') mid = cell(i, j, 'min', z.min, 'min', n) + cell(i, j, 'km', z.km, 'km', n) + cell(i, j, 'hr', z.hr, 'bpm', n);
    else mid = '<span class="was">' + (z.last ? esc(pair(x, z.last)) : '') + '</span>' + (x.hasKg ? cell(i, j, 'kg', z.kg, 'kg', n) : '<span></span>') + cell(i, j, 'v', z.v, u(x), n);
    return '<div class="row ' + x.kind + (z.done ? ' done' : '') + (isNext ? ' next' : '') + (z.warm ? ' warm' : '') + '">' + (x.kind === 'ride' ? '' : idx(i, j, x, z)) + mid + tick(i, j, z, (z.done ? 'Undo ' : 'Log ') + n) + '</div>';
  }
  function gear() { return '<button class="txt" data-act="history">History</button><button class="ic" data-act="settings" aria-label="Settings">' + I.gear + '</button>'; }
  function brief(x) { return x.kind === 'ride' ? f(x.sets[0].min) + ' min' : x.kind === 'run' ? x.sets.length + ' × ' + x.dist : x.sets.length + (x.sets.length === 1 ? ' set' : ' sets'); }
  function weeks() { var n = G.streak(); return n ? '<b>' + n + '</b> ' + (n === 1 ? 'week' : 'weeks') + ' in a row' : 'First week'; }
  function startWord(ss) { return ss.end ? 'Open' : G.counts(ss).done ? 'Carry on' : 'Start'; }
  function wk(ss) { var g = ss.steps.filter(function (x) { return x.gap; })[0]; return esc(G.weekWord(ss)) + (g ? '. ' + esc(g.name) + ': ' + esc(g.gap.charAt(0).toLowerCase() + g.gap.slice(1)) : ''); }
  function when(d) { return d === G.today ? 'Today' : G.NAMES[G.dow(d)] + ' ' + G.dmy(d).slice(0, 5); }

  // ---------------------------------------------------------------- 1. Whole list
  var list = {
    home: function (ss) {
      return '<main class="home list"><header class="hh"><h1>' + when(ss.date) + '</h1>' + gear() + '</header><nav class="days" aria-label="This week">' + G.week().map(function (d) { return '<button data-day="' + d.date + '"' + (d.date === ss.date ? ' aria-current="date"' : '') + '><b>' + d.name.slice(0, 3) + '</b><small>' + (d.done ? 'done' : d.today ? 'today' : G.dmy(d.date).slice(0, 5)) + '</small></button>'; }).join('') + '</nav>' +
        '<div class="sub"><h2>' + G.dayTitle(ss.date) + '</h2><button class="mode" data-act="mode">' + esc(G.KEPT[ss.kept]) + I.down + '</button></div><ol class="plain">' + ss.steps.map(function (x) { return '<li' + (G.isDone(x) ? ' class="done"' : '') + '><span>' + esc(x.name) + '</span><span>' + (G.isDone(x) ? 'done' : esc(brief(x))) + '</span></li>'; }).join('') + '</ol><p class="streak">' + weeks() + '</p><p class="wk">' + wk(ss) + '</p></main><div class="foot"><button class="go" data-act="start">' + startWord(ss) + ' ' + G.NAMES[ss.dow] + '</button></div>';
    },
    session: function (ss) {
      var at = G.nextStep(ss);
      return bar(ss) + '<main class="s-list">' + ss.steps.map(function (x, i) { var nx = i === at ? G.nextSet(x) : -1; return '<section class="ex' + (G.isDone(x) ? ' all' : '') + '" data-ex="' + i + '"><div class="exh"><h2>' + esc(x.name) + '</h2><button class="ic" data-more="' + i + '" aria-label="Notes, past sessions and more for ' + esc(x.name) + '">' + I.more + '</button></div><p class="guide">' + esc(x.guide) + '</p>' + x.sets.map(function (z, j) { return row(i, j, x, j === nx); }).join('') + more(i, x) + '</section>'; }).join('') + '<button class="go end" data-act="finish">Finish</button></main>';
    }
  };

  // ---------------------------------------------------------------- 2. One at a time
  function big(i, j, k, v, unit, step, name) { var b = v === '' || v == null; return '<div class="big"><button class="pm" data-pm="' + i + ':' + j + ':' + k + ':-' + step + '" aria-label="' + esc(name) + ', ' + step + ' ' + unit + ' less">−</button><button class="huge' + (b ? ' blank' : '') + '" data-num="' + i + ':' + j + ':' + k + '" aria-label="' + esc(name + ', ' + (b ? 'not set' : f(v)) + ' ' + unit + ', change') + '"><b>' + (b ? '–' : esc(f(v))) + '</b><small>' + unit + '</small></button><button class="pm" data-pm="' + i + ':' + j + ':' + k + ':' + step + '" aria-label="' + esc(name) + ', ' + step + ' ' + unit + ' more">+</button></div>'; }
  function page(ss, x, i) {
    var all = G.isDone(x), j = x.view != null && x.sets[x.view] ? x.view : G.nextSet(x); if (j < 0) j = x.sets.length - 1;
    var z = x.sets[j], hero, nxt = ss.steps[i + 1], showDone = all && x.view == null;
    if (showDone) hero = '<div class="alldone"><i>' + I.tick + '</i><p>' + (x.kind === 'ride' ? pair(x, z) : G.doneN(x) + (x.kind === 'run' ? (G.doneN(x) === 1 ? ' run done' : ' runs done') : G.doneN(x) === 1 ? ' set done' : ' sets done')) + '</p>' + more(i, x) + '</div>';
    else if (x.kind === 'run') hero = '<div class="big one"><span class="huge"><b>' + esc(x.dist.replace(' m', '')) + '</b><small>metres at ' + esc(x.effort) + '</small></span></div>' + '<div class="opt"><button class="line" data-num="' + i + ':' + j + ':sec">' + (z.sec === '' ? 'Add a time' : f(z.sec) + ' seconds') + '</button><button class="line" data-shoe="' + i + ':' + j + '">' + ({ shoes: 'Running shoes', barefoot: 'Barefoot', 'barefoot shoes': 'Barefoot shoes' })[z.shoe] + '</button></div>';
    else if (x.kind === 'ride') hero = big(i, j, 'min', z.min, 'min', 5, 'Minutes') + '<div class="opt"><button class="line" data-num="' + i + ':' + j + ':km">' + (z.km === '' ? 'Add kilometres' : f(z.km) + ' km') + '</button><button class="line" data-num="' + i + ':' + j + ':hr">' + (z.hr === '' ? 'Add heart rate' : f(z.hr) + ' bpm') + '</button></div>';
    else hero = (x.hasKg ? big(i, j, 'kg', z.kg, x.each ? 'kg each' : 'kg', x.step, 'Weight') : '') + big(i, j, 'v', z.v, u(x) + x.side, x.unit === 'sec' ? 5 : 1, x.unit === 'sec' ? 'Seconds' : 'Reps') + '<p class="was">' + (z.last ? 'Last time ' + esc(pair(x, z.last)) : '') + '</p>' + more(i, x);
    var main = showDone ? (nxt && G.nextStep(ss) >= 0 ? '<button class="go" data-go="' + (G.nextStep(ss)) + '">Next: ' + esc(ss.steps[G.nextStep(ss)].name) + '</button>' : '<button class="go" data-act="finish">Finish session</button>')
      : '<button class="go' + (z.done ? ' un' : '') + '" data-tick="' + i + ':' + j + '" aria-pressed="' + z.done + '">' + (z.done ? 'Undo ' : 'Log ') + (x.kind === 'ride' ? 'ride' : what(x, j).toLowerCase()) + (z.warm ? ' (warm-up)' : '') + '</button>';
    return '<section class="pg" data-pg="' + i + '" aria-label="' + esc(x.name) + '"><div class="exh"><h2>' + esc(x.name) + '</h2><button class="ic" data-more="' + i + '" aria-label="Notes, past sessions and more for ' + esc(x.name) + '">' + I.more + '</button></div><p class="guide">' + esc(x.guide) + '</p><div class="hero">' + hero + '</div>' +
      (x.kind === 'ride' ? '' : '<div class="chips' + (x.sets.length > 6 ? ' many' : '') + '">' + x.sets.map(function (q, n) { return '<button data-view="' + i + ':' + n + '" class="' + (q.done ? 'done' : '') + '"' + (n === j && !showDone ? ' aria-current="true"' : '') + ' aria-label="' + what(x, n) + (q.done ? ', done' : '') + (q.warm ? ', warm-up' : '') + '"><b>' + (q.done ? I.tick : q.warm ? 'W' : q.test ? 'Test' : n + 1) + '</b><small>' + (esc(pair(x, q)) || '&nbsp;') + '</small></button>'; }).join('') + '</div>') + '<div class="act">' + main + '</div></section>';
  }
  var focus = {
    home: function (ss) {
      return '<main class="home focus"><header class="hh"><span class="streak">' + weeks() + '</span>' + gear() + '</header><div class="mid"><p>' + when(ss.date) + '</p><h1>' + G.dayTitle(ss.date) + '</h1><p>' + (ss.steps.length === 1 ? esc(brief(ss.steps[0])) : ss.steps.length + ' exercises, starting with ' + esc(ss.steps[0].name.toLowerCase())) + '</p><button class="mode" data-act="mode">' + esc(G.KEPT[ss.kept]) + I.down + '</button><p class="wk">' + wk(ss) + '</p></div></main><div class="foot"><button class="go tall" data-act="start">' + startWord(ss) + '</button><nav class="days" aria-label="This week">' + G.week().map(function (d) { return '<button data-day="' + d.date + '"' + (d.date === ss.date ? ' aria-current="date"' : '') + '><b>' + d.name.slice(0, 3) + '</b><small>' + (d.done ? 'done' : d.today ? 'today' : '&nbsp;') + '</small></button>'; }).join('') + '</nav></div>';
    },
    session: function (ss) {
      return bar(ss) + '<nav class="segs" aria-label="Exercises">' + ss.steps.map(function (x, i) { return '<button data-go="' + i + '" aria-label="' + esc(x.name) + (G.isDone(x) ? ', done' : '') + '"' + (i === ss.at ? ' aria-current="step"' : '') + '><i class="' + (G.isDone(x) ? 'done' : '') + '"></i></button>'; }).join('') + '</nav><main class="pages" id="pages">' + ss.steps.map(function (x, i) { return page(ss, x, i); }).join('') + '</main>';
    }
  };

  // ---------------------------------------------------------------- 3. Open as you go
  function result(x) { if (x.kind !== 'lift') return x.kind === 'run' ? G.doneN(x) + ' runs' : pair(x, x.sets[0]); var ks = x.sets.filter(function (z) { return z.done && !z.warm; }), one = ks.length && ks.every(function (z) { return z.kg === ks[0].kg; }); return one && x.hasKg && ks[0].kg !== '' ? f(ks[0].kg) + ' kg × ' + ks.map(function (z) { return f(z.v); }).join(', ') : ks.map(function (z) { return pair(x, z); }).join(', '); }
  var open = {
    home: function (ss) {
      return '<main class="home open"><header class="hh"><h1>This week</h1>' + gear() + '</header>' + G.week().map(function (d) {
        var on = d.date === ss.date, s2 = on ? ss : null;
        return '<section class="dl' + (on ? ' on' : '') + '"><button class="dh" data-day="' + d.date + '" aria-expanded="' + on + '"><b>' + d.name + '</b><span>' + (d.done ? 'done' : d.today ? 'today' : '') + '</span><small>' + G.dayTitle(d.date) + '</small></button>' + (on ? '<div class="db"><p>' + s2.steps.slice(0, 3).map(function (x) { return esc(x.name); }).join(', ') + (s2.steps.length > 3 ? ' and ' + (s2.steps.length - 3) + ' more' : '') + '</p><button class="mode" data-act="mode">' + esc(G.KEPT[ss.kept]) + I.down + '</button><button class="go" data-act="start">' + startWord(ss) + ' ' + d.name + '</button></div>' : '') + '</section>'; }).join('') + (G.week().some(function (d) { return d.date === ss.date; }) ? '' : '<section class="dl on"><div class="dh"><b>' + G.NAMES[ss.dow] + '</b><span></span><small>' + G.dayTitle(ss.date) + '</small></div><div class="db"><button class="go" data-act="start">' + startWord(ss) + '</button></div></section>') + '<p class="streak">' + weeks() + '</p><p class="wk">' + wk(ss) + '</p></main>';
    },
    session: function (ss) {
      return bar(ss) + '<main class="s-open">' + ss.steps.map(function (x, i) {
        var on = i === ss.at, all = G.isDone(x), nx = G.nextSet(x);
        return '<section class="ln' + (on ? ' on' : '') + (all ? ' all' : '') + '" data-ex="' + i + '"><div class="lh"><button class="lb" data-toggle="' + i + '" aria-expanded="' + on + '"><i>' + (all ? I.tick : '') + '</i><b>' + esc(x.name) + '</b><span>' + (all && !on ? esc(result(x)) : x.kind === 'ride' ? '' : G.doneN(x) + '/' + G.workN(x)) + '</span></button>' + (on ? '<button class="ic" data-more="' + i + '" aria-label="Notes, past sessions and more for ' + esc(x.name) + '">' + I.more + '</button>' : '') + '</div>' + (on ? '<div class="lbody"><p class="guide">' + esc(x.guide) + '</p>' + x.sets.map(function (z, j) { return row(i, j, x, j === nx); }).join('') + more(i, x) + '</div>' : '') + '</section>'; }).join('') + (G.nextStep(ss) < 0 ? '<button class="go end" data-act="finish">Finish session</button>' : '') + '</main>';
    }
  };
  window.GV = { esc: esc, I: I, pair: pair, what: what, list: list, focus: focus, open: open };
})();
