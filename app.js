// app.js - reads the published Google Sheet (CSV), works out deficits, and draws the dashboard.
// Steps: 1) download 3 CSV tabs  2) clean them into one row per day  3) calculate  4) draw.
(function () {
  'use strict';
  var C = window.CONFIG;

  // ---------- small helpers ----------
  function csvUrl(gid) {
    if (location.search.indexOf('sample') !== -1) return 'sample/' + gid + '.csv'; // local test data
    return 'https://docs.google.com/spreadsheets/d/e/' + C.PUBLISH_ID + '/pub?gid=' + gid + '&single=true&output=csv';
  }
  function parseRows(text) {           // turns CSV text into a list of rows (each a list of cells)
    var rows = [], row = [], cell = '', q = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function parseCSV(text) {            // turns CSV text into a list of {column: value} objects
    var rows = parseRows(text), head = rows.shift() || [];
    return rows.map(function (r) {
      var o = {}; head.forEach(function (h, k) { o[h.trim()] = (r[k] || '').trim(); }); return o;
    });
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
  function fetchTab(gid, raw) {
    return fetch(csvUrl(gid)).then(function (r) {
      if (!r.ok) throw new Error('Could not load a sheet tab (HTTP ' + r.status + ').');
      return r.text();
    }).then(raw ? parseRows : parseCSV);
  }
  function addDays(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function weekStart(d) { var dow = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; return addDays(d, -dow); } // Monday
  function todayStr() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); }
  function r0(n) { return Math.round(n).toLocaleString('en-GB'); }
  function signed(n) { return (n > 0 ? '+' : '') + n; }
  function avg(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }

  // ---------- step 2: one number per day ----------
  // If a date has several rows (different sources, partial syncs, copies) we keep the HIGHEST value.
  function maxPerDay(rows, col) {
    var m = {};
    rows.forEach(function (r) {
      var v = num(r[col]); if (v === null || !r.Date) return;
      if (m[r.Date] === undefined || v > m[r.Date]) m[r.Date] = v;
    });
    return m;
  }
  function dailyAverages(rows, col) {   // several weigh-ins in a day -> their average. Renpho only.
    var sums = {};
    rows.forEach(function (r) {
      if ((r['Source(s)'] || '').toLowerCase().indexOf(C.WEIGHT_SOURCE) === -1) return;
      var v = num(r[col]); if (v === null) return;         // skip blanks
      var d = (r['Date/Time'] || '').slice(0, 10); if (!d || d < C.START_DATE) return;
      (sums[d] = sums[d] || []).push(v);
    });
    return Object.keys(sums).sort().map(function (d) { return { date: d, value: avg(sums[d]) }; });
  }

  // ---------- step 3: calculate ----------
  function buildDays(eaten, burned, today) {
    var out = [];
    Object.keys(burned).forEach(function (d) {
      if (d < C.START_DATE || d >= today || eaten[d] === undefined) return; // skip days with missing data, and today (unfinished)
      var assumed = eaten[d] < C.MIN_LOGGED_KCAL;
      // Incomplete logging: assume you ate exactly what you burned (so deficit = 0). The low logged value is kept in 'logged'.
      out.push({ date: d, burned: burned[d], logged: eaten[d], assumed: assumed,
                 eaten: assumed ? burned[d] : eaten[d],
                 deficit: assumed ? 0 : Math.round(burned[d] - eaten[d]) });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function group(days, keyFn) {
    var g = {};
    days.forEach(function (d) { var k = keyFn(d.date); (g[k] = g[k] || []).push(d); });
    return Object.keys(g).sort().map(function (k) {
      var total = g[k].reduce(function (s, d) { return s + d.deficit; }, 0);
      return { key: k, n: g[k].length, total: total, avg: total / g[k].length };
    });
  }
  function rolling(series) {
    return series.map(function (p) {
      var from = addDays(p.date, -(C.ROLLING_DAYS - 1));
      var w = series.filter(function (q) { return q.date >= from && q.date <= p.date; });
      return avg(w.map(function (q) { return q.value; }));
    });
  }

  // ---------- step 4: draw ----------
  function card(label, value, sub, cls) {
    var c = el('div', null, 'card');
    c.appendChild(el('div', label, 'label'));
    c.appendChild(el('div', value, 'value ' + (cls || '')));
    c.appendChild(el('div', sub || '', 'sub'));
    document.getElementById('cards').appendChild(c);
  }
  function table(id, head, rows) {
    var t = document.getElementById(id); t.textContent = '';
    var tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', h)); }); t.appendChild(tr);
    rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (c) {
        var td = el('td');
        if (c && c.tag) td.appendChild(el('span', c.tag, 'tag')); else td.textContent = c;
        row.appendChild(td);
      });
      t.appendChild(row);
    });
  }
  function chartDefaults() {
    Chart.defaults.color = '#98a0b0'; Chart.defaults.borderColor = '#262b35';
    Chart.defaults.maintainAspectRatio = false;
  }

  function render(days, weights, fats, today) {
    var wk = weekStart(today), mo = today.slice(0, 7);
    var thisWeek = days.filter(function (d) { return d.date >= wk; });
    var thisMonth = days.filter(function (d) { return d.date.slice(0, 7) === mo; });
    var sum = function (a) { return a.reduce(function (s, d) { return s + d.deficit; }, 0); };

    card('This week\'s deficit', thisWeek.length ? r0(sum(thisWeek)) + ' kcal' : '–',
         thisWeek.length ? r0(sum(thisWeek) / thisWeek.length) + '/day over ' + thisWeek.length + ' day(s)' : 'no finished days yet');
    card('This month\'s deficit', thisMonth.length ? r0(sum(thisMonth)) + ' kcal' : '–',
         thisMonth.length ? r0(sum(thisMonth) / thisMonth.length) + '/day over ' + thisMonth.length + ' day(s)' : 'no finished days yet');
    if (weights.length) {
      var cur = weights[weights.length - 1], change = cur.value - weights[0].value;
      card('Change since ' + C.START_DATE, signed(+change.toFixed(2)) + ' kg', 'from ' + weights[0].value.toFixed(1) + ' kg (first Renpho weigh-in)', change <= 0 ? 'good' : 'bad');
      card('Current weight', cur.value.toFixed(1) + ' kg', cur.date);
    }
    if (fats.length) { var f = fats[fats.length - 1]; card('Current body fat', f.value.toFixed(1) + ' %', f.date); }

    document.getElementById('thr').textContent = C.MIN_LOGGED_KCAL;
    chartDefaults();

    new Chart(document.getElementById('c-daily'), {
      type: 'bar',
      data: { labels: days.map(function (d) { return d.date.slice(5); }),
        datasets: [{ minBarLength: 4, data: days.map(function (d) { return d.deficit; }),
          backgroundColor: days.map(function (d) { return d.assumed ? '#f5b942' : d.deficit >= 0 ? '#3ecf8e' : '#ff6b6b'; }) }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: function (c) {
        var d = days[c.dataIndex]; return 'Burned ' + r0(d.burned) + ', ate ' + r0(d.eaten) + (d.assumed ? ' (assumed maintenance)' : ''); } } } } }
    });

    table('t-week', ['Week of', 'Days', 'Total', 'Avg/day'],
      group(days, weekStart).reverse().map(function (g) { return [g.key, g.n, r0(g.total), r0(g.avg)]; }));
    table('t-month', ['Month', 'Days', 'Total', 'Avg/day'],
      group(days, function (d) { return d.slice(0, 7); }).reverse().map(function (g) { return [g.key, g.n, r0(g.total), r0(g.avg)]; }));

    var roll = rolling(weights);
    new Chart(document.getElementById('c-weight'), {
      type: 'line',
      data: { labels: weights.map(function (p) { return p.date.slice(5); }), datasets: [
        { label: 'Daily', data: weights.map(function (p) { return +p.value.toFixed(2); }), borderColor: 'transparent', backgroundColor: '#98a0b0', pointRadius: 3, showLine: false },
        { label: C.ROLLING_DAYS + '-day average', data: roll.map(function (v) { return +v.toFixed(2); }), borderColor: '#5aa2ff', pointRadius: 0, tension: 0.3 }] },
      options: { scales: { y: { grace: '5%' } } }
    });
    new Chart(document.getElementById('c-fat'), {
      type: 'line',
      data: { labels: fats.map(function (p) { return p.date.slice(5); }), datasets: [
        { data: fats.map(function (p) { return +p.value.toFixed(2); }), borderColor: '#f5b942', pointRadius: 3, tension: 0.3 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { grace: '5%' } } }
    });

    table('t-days', ['Date', 'Burned', 'Eaten', 'Deficit', ''],
      days.slice().reverse().map(function (d) {
        return [d.date, r0(d.burned), r0(d.eaten), signed(d.deficit), d.assumed ? { tag: 'assumed maintenance (logged ' + r0(d.logged) + ')' } : ''];
      }));
  }


  // ---------- lifts ----------
  function liftDate(v) {              // accepts 2026-12-07 or 07/12/2026
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v);
    return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : v.slice(0, 10);
  }
  function renderLifts(rows) {
    // Layout: row 1 = dates (one per pair of columns), row 2 = Weight/Reps labels, column A = machine names.
    var by = {}, dates = rows[0] || [], j, i;
    for (j = 1; j < dates.length; j++) {
      var d = liftDate((dates[j] || '').trim());
      if (!d) continue;                                  // no date typed above this pair -> skip it
      for (i = 2; i < rows.length; i++) {
        var m = (rows[i][0] || '').trim(), w = num(rows[i][j]), reps = num(rows[i][j + 1]);
        if (!m || w === null) continue;
        var est = w * (1 + (reps || 1) / 30);
        var day = ((by[m] = by[m] || {})[d] = by[m][d] || { top: 0, est: 0 });
        day.top = Math.max(day.top, w); day.est = Math.max(day.est, est);
      }
    }
    var sel = document.getElementById('machine'), chart = null;
    C.MACHINES.forEach(function (m) { var o = el('option', m); o.value = m; sel.appendChild(o); });
    function series(m) { var o = by[m] || {}; return Object.keys(o).sort().map(function (d) { return { date: d, top: o[d].top, est: o[d].est }; }); }
    function draw() {
      var s = series(sel.value);
      if (chart) chart.destroy();
      chart = new Chart(document.getElementById('c-lift'), { type: 'line',
        data: { labels: s.map(function (p) { return p.date.slice(5); }), datasets: [
          { label: 'Top weight (kg)', data: s.map(function (p) { return p.top; }), borderColor: '#3ecf8e', pointRadius: 3, tension: 0.2 },
          { label: 'Estimated strength (kg)', data: s.map(function (p) { return +p.est.toFixed(1); }), borderColor: '#5aa2ff', pointRadius: 3, tension: 0.2, borderDash: [5, 4] }] },
        options: { scales: { y: { grace: '10%' } } } });
    }
    sel.addEventListener('change', draw); draw();
    table('t-lifts', ['Machine', 'Latest', 'Best', 'Change'], C.MACHINES.map(function (m) {
      var s = series(m); if (!s.length) return [m, '–', '–', '–'];
      var last = s[s.length - 1].top, best = Math.max.apply(null, s.map(function (p) { return p.top; }));
      return [m, last + ' kg', best + ' kg', signed(+(last - s[0].top).toFixed(1)) + ' kg'];
    }));
  }

  // ---------- start ----------
  var status = document.getElementById('status');
  if (!C.PUBLISH_ID && location.search.indexOf('sample') === -1) {
    status.textContent = 'Setup needed: paste your "Publish to web" code into PUBLISH_ID in config.js (see README).';
    status.className = 'error'; return;
  }
  Promise.all([fetchTab(C.GIDS.nutrition), fetchTab(C.GIDS.activity), fetchTab(C.GIDS.body), fetchTab(C.GIDS.lifts, true)])
    .then(function (t) {
      var today = todayStr();
      var days = buildDays(maxPerDay(t[0], 'Nutrition calories (kcal)'), maxPerDay(t[1], 'Total Calories (kcal)'), today);
      render(days, dailyAverages(t[2], 'Weight (kg)'), dailyAverages(t[2], 'Body Fat (%)'), today);
      renderLifts(t[3]);
      status.textContent = 'Updated ' + new Date().toLocaleString('en-GB') + ' · today (' + today + ') is excluded until it finishes';
    })
    .catch(function (e) { status.textContent = e.message; status.className = 'error'; });
})();
