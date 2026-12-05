/* ===== Live analytics + live clock (Task 5) ==========================================
   - Topbar clock: real local day, date and time, ticking every second, on every module.
   - Camera-module greeting time follows the real clock (no static "HH:00").
   - Live analytics panel for each camera module, beside / under the camera feeds:
       1. Trend, last 30 min, today vs the same 30 min yesterday (line + dashed comparison)
       2. This shift by hour, today vs 7-day average (columns + average ticks)
       3. Breakdown (horizontal bars, counts that grow as events happen)
     Values are simulated in the browser, anchored to the real clock and seeded per module
     per day, so every viewer sees the same shape and the "now" end moves every 2 s.
   Single-hue charts only (the brand pastels are not separable as categorical series);
   comparison series are dashed neutral ink and every series is labelled in text.
   ===================================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var p2 = function (n) { return String(n).padStart(2, '0'); };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------- live clock ---------- */
  function clockText(d) { return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  function tickClock() {
    var d = new Date(), el = $('tclock');
    if (el) { el.textContent = clockText(d); el.setAttribute('datetime', d.toISOString()); }
    var hm = p2(d.getHours()) + ':' + p2(d.getMinutes());
    document.querySelectorAll('[data-hm]').forEach(function (e) { if (e.textContent !== hm) e.textContent = hm; });
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- deterministic noise (same numbers for every viewer on a given day) ---------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  /* ---------- per-module configuration ---------- */
  var CFG = {
    proinspect: { trend: { title: 'Units verified per minute, line 2', base: 14, amp: 3, noise: 1.6 }, hourly: { title: 'Holds per hour, last 12 hours', base: 1.3, noise: 1.4 },
      mix: { title: 'Holds by station, today', items: [['ST-2', 2], ['ST-4', 5], ['ST-7', 1], ['ST-9', 1]] }, src: 'Station sensors and ProVision AI' },
    prowms: { trend: { title: 'Picks per minute, all aisles', base: 38, amp: 8, noise: 4 }, hourly: { title: 'Pick exceptions per hour, last 12 hours', base: 2.2, noise: 1.8 },
      mix: { title: 'Exceptions by bay, today', items: [['A-01', 1], ['A-03', 3], ['A-05', 1], ['A-07', 2], ['C-02', 1]] }, src: 'Bay cameras and WMS task feed' },
    promember: { trend: { title: 'People on the floor', base: 22, amp: 3.5, noise: 1.5 }, hourly: { title: 'Check-ins per hour, last 12 hours', base: 12, noise: 6 },
      mix: { title: 'Visits by programme, this week', items: null }, src: 'Entry camera and check-in desk' },
    proshield: { trend: { title: 'Items scanned per minute, all tills', base: 96, amp: 20, noise: 9 }, hourly: { title: 'Unscanned-item flags per hour, last 12 hours', base: 0.9, noise: 1.1 },
      mix: { title: 'Cases by till lane, today', items: [['Lane 1', 1], ['Lane 2', 1], ['Lane 3', 5], ['Lane 4', 1]] }, src: 'Till cameras and POS feed' },
    prosafe: { trend: { title: 'People in monitored zones', base: 64, amp: 12, noise: 3 }, hourly: { title: 'Safety events per hour, last 12 hours', base: 0.7, noise: 0.9 },
      mix: { title: 'Events by zone, today', items: [['A1', 1], ['B2', 0], ['C3', 1], ['D4', 2], ['E5', 1], ['F6', 0]] }, src: 'Zone cameras, smoke and heat sensors' }
  };

  var STEP = 30 * 1000, NPTS = 61;              // 30 s readings, last 30 min
  var st = null, timer = null;

  function trendVal(mod, cfg, t, dayOffset) {
    var d = new Date(t - dayOffset * 864e5), mins = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    var slot = Math.floor(t / STEP);
    var wave = Math.sin(2 * Math.PI * (mins / 190) + hash(mod + 'ph' + dayOffset) * 6.28);
    var slow = Math.sin(2 * Math.PI * (mins / 47) + hash(mod + 'ph2') * 6.28) * 0.35;
    var k = slot / 8, k0 = Math.floor(k), f = k - k0, sm = f * f * (3 - 2 * f);
    var n0 = hash(mod + dayKey(d) + ':k' + k0 + ':' + dayOffset), n1 = hash(mod + dayKey(d) + ':k' + (k0 + 1) + ':' + dayOffset);
    var n = ((n0 + (n1 - n0) * sm) - 0.5) * 2 + (hash(mod + ':' + slot + ':' + dayOffset) - 0.5) * 0.5;
    return Math.max(0, cfg.base * (dayOffset ? 0.94 : 1) + cfg.amp * (wave + slow) * 0.7 + cfg.noise * n);
  }
  function hourVal(mod, cfg, day, h, salt) { var prof = h < 5 ? 0.35 : h < 7 ? 0.7 : h <= 10 ? 1.35 : h <= 19 ? 1 : 0.6; return Math.max(0, prof * (cfg.base + cfg.noise * (hash(mod + day + ':' + h + ':' + salt) - 0.35) * 2)); }

  function mixItems(mod, cfg) {
    if (window.LIVEVIZ_MIX && window.LIVEVIZ_MIX[mod]) return window.LIVEVIZ_MIX[mod](); // same register the tiles and reports use
    if (cfg.mix.items) return cfg.mix.items.map(function (x) { return [x[0], x[1]]; });
    var by = {}; (typeof GMEM !== 'undefined' ? GMEM : []).forEach(function (m) { by[m.pr] = (by[m.pr] || 0) + Math.round(m.week || 0); });
    return Object.keys(by).map(function (k) { return [k, by[k]]; });
  }

  /* ---------- tooltip ---------- */
  function tip() { var t = $('lvTip'); if (!t) { t = document.createElement('div'); t.id = 'lvTip'; t.className = 'lvtip'; t.hidden = true; document.body.appendChild(t); } return t; }
  function showTip(html, ev) { var t = tip(); t.innerHTML = html; t.hidden = false; var x = ev.clientX + 14, y = ev.clientY + 14; var w = t.offsetWidth, h = t.offsetHeight; if (x + w > innerWidth - 8) x = ev.clientX - w - 14; if (y + h > innerHeight - 8) y = ev.clientY - h - 14; t.style.left = x + 'px'; t.style.top = y + 'px'; }
  function hideTip() { var t = $('lvTip'); if (t) t.hidden = true; }

  function chartW(id) { var b = $(id); return Math.max(320, Math.round((b && b.clientWidth) || 640)); }
  function fmt(v) { return v >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1); }
  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
  function hm(t) { var d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }

  /* ---------- 1. trend: today vs yesterday ---------- */
  function drawTrend() {
    var c = st.cfg.trend, now = Date.now(), end = Math.floor(now / STEP) * STEP;
    var T = [], Y = [], X = [];
    for (var i = NPTS - 1; i >= 0; i--) { var t = end - i * STEP; X.push(t); T.push(trendVal(st.mod, c, t, 0)); Y.push(trendVal(st.mod, c, t, 1)); }
    T[T.length - 1] = Math.max(0, T[T.length - 1] + st.jit * c.noise * 0.6); X[X.length - 1] = now;   // live "now" end
    var A = window.LIVEVIZ_ANCHOR && window.LIVEVIZ_ANCHOR[st.mod]; if (A) { var a = A(), last = T[T.length - 1]; if (last > 0.5) { var f = a / last; T = T.map(function (x) { return x * f; }); Y = Y.map(function (x) { return x * f; }); } else { var shift = a - last; T = T.map(function (x) { return Math.max(0, x + shift); }); Y = Y.map(function (x) { return Math.max(0, x + shift); }); } T[T.length - 1] = a; } // scale, not shift: 'now' equals the register and the vs-yesterday % keeps its real size
    st.trend = { X: X, T: T, Y: Y };
    var W = chartW('lvTrend'), H = 210, L = 40, R = 74, TOP = 12, B = 26, pw = W - L - R, ph = H - TOP - B;
    var ymax = niceMax(Math.max.apply(null, T.concat(Y)) * 1.1);
    var sx = function (i) { return L + i / (NPTS - 1) * pw; }, sy = function (v) { return TOP + ph - v / ymax * ph; };
    var path = function (A) { return A.map(function (v, i) { return (i ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(v).toFixed(1); }).join(''); };
    var grid = [0, 0.5, 1].map(function (f) { var v = ymax * f, y = sy(v); return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="lv-grid"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" class="lv-ax" text-anchor="end">' + fmt(v) + '</text>'; }).join('');
    var xl = [0, 30, 60].map(function (i) { return '<text x="' + sx(i) + '" y="' + (H - 6) + '" class="lv-ax" text-anchor="' + (i === 0 ? 'start' : i === 60 ? 'end' : 'middle') + '">' + (i === 60 ? 'now' : hm(X[i])) + '</text>'; }).join('');
    var lt = T[T.length - 1], ly = Y[Y.length - 1], yT = sy(lt), yY = sy(ly); if (Math.abs(yT - yY) < 14) { if (yT < yY) yY = yT + 14; else yY = yT - 14; }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="lv-svg" role="img" aria-label="' + esc(c.title) + ', last 30 minutes, today versus yesterday">' + grid + xl +
      '<path d="' + path(T) + 'L' + sx(NPTS - 1) + ' ' + sy(0) + 'L' + sx(0) + ' ' + sy(0) + 'Z" class="lv-area"/>' +
      '<path d="' + path(Y) + '" class="lv-cmp"/><path d="' + path(T) + '" class="lv-line"/>' +
      '<circle cx="' + sx(NPTS - 1) + '" cy="' + sy(lt) + '" r="4.5" class="lv-now"/>' +
      '<text x="' + (W - R + 8) + '" y="' + (yT + 4) + '" class="lv-dl"><tspan class="lv-dlv">' + fmt(lt) + '</tspan> today</text>' +
      '<text x="' + (W - R + 8) + '" y="' + (yY + 4) + '" class="lv-dl lv-dlc">' + fmt(ly) + ' yday</text>' +
      '<line id="lvX" class="lv-xh" x1="0" x2="0" y1="' + TOP + '" y2="' + (TOP + ph) + '" visibility="hidden"/>' +
      '<rect x="' + L + '" y="' + TOP + '" width="' + pw + '" height="' + ph + '" fill="transparent" id="lvHit"/></svg>';
    var box = $('lvTrend'); if (!box) return; box.innerHTML = svg;
    var avgT = T.reduce(function (a, b) { return a + b; }, 0) / T.length, avgY = Y.reduce(function (a, b) { return a + b; }, 0) / Y.length;
    var dPct = avgY ? (avgT - avgY) / avgY * 100 : 0, up = dPct >= 0;
    $('lvTrendNow').innerHTML = '<div class="lv-k"><span class="lv-kv">' + fmt(lt) + '</span><span class="lv-kl">now</span></div>' +
      '<div class="lv-k"><span class="lv-kv">' + fmt(avgT) + '</span><span class="lv-kl">30-min average</span></div>' +
      '<div class="lv-k"><span class="lv-kv">' + fmt(Math.max.apply(null, T)) + '</span><span class="lv-kl">30-min peak</span></div>' +
      '<div class="lv-k"><span class="lv-kv">' + (up ? '▲ ' : '▼ ') + Math.abs(dPct).toFixed(1) + '%</span><span class="lv-kl">vs same 30 min yesterday</span></div>';
    var hit = $('lvHit'), xh = $('lvX'), svgEl = box.querySelector('svg');
    hit.onpointermove = function (ev) { var r = svgEl.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, i = Math.max(0, Math.min(NPTS - 1, Math.round((x - L) / pw * (NPTS - 1)))); xh.setAttribute('x1', sx(i)); xh.setAttribute('x2', sx(i)); xh.setAttribute('visibility', 'visible');
      showTip('<b>' + (i === NPTS - 1 ? 'Now' : hm(X[i])) + '</b><div><i class="sw sw-l"></i>Today <b>' + fmt(T[i]) + '</b></div><div><i class="sw sw-d"></i>Yesterday <b>' + fmt(Y[i]) + '</b></div>', ev); };
    hit.onpointerleave = function () { xh.setAttribute('visibility', 'hidden'); hideTip(); };
  }

  /* ---------- 2. this shift by hour vs 7-day average ---------- */
  function drawHourly() {
    var c = st.cfg.hourly, d = new Date(), day = dayKey(d), hNow = d.getHours(), hrs = [];
    for (var k = 11; k >= 0; k--) hrs.push((hNow - k + 24) % 24);
    var frac = (d.getMinutes() * 60 + d.getSeconds()) / 3600;
    var vals = hrs.map(function (h) { var v = hourVal(st.mod, c, day, h, 't'); return h === hNow ? Math.round(v * frac + st.extra) : Math.round(v); });
    var avgs = hrs.map(function (h) { var s = 0; for (var k = 1; k <= 7; k++) s += hourVal(st.mod, c, 'avg' + k, h, 'a'); return s / 7; });
    var W = chartW('lvHourly'), H = 200, L = 40, R = 12, TOP = 12, B = 26, pw = W - L - R, ph = H - TOP - B;
    var ymax = niceMax(Math.max.apply(null, vals.concat(avgs)) * 1.15), n = hrs.length, slot = pw / n, bw = Math.min(42, slot - 6);
    var sy = function (v) { return TOP + ph - v / ymax * ph; };
    var grid = [0, 0.5, 1].map(function (f) { var v = ymax * f, y = sy(v); return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="lv-grid"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" class="lv-ax" text-anchor="end">' + fmt(v) + '</text>'; }).join('');
    var bars = hrs.map(function (h, i) {
      var cx = L + slot * i + slot / 2, x = cx - bw / 2, y = sy(vals[i]), hgt = Math.max(0, sy(0) - y), r = Math.min(4, hgt), live = h === hNow;
      var bar = hgt > 0 ? '<path d="M' + x + ' ' + sy(0) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + bw - r) + 'Q' + (x + bw) + ' ' + y + ' ' + (x + bw) + ' ' + (y + r) + 'V' + sy(0) + 'Z" class="lv-col' + (live ? ' lv-live' : '') + '"/>' : '';
      var ay = sy(avgs[i]);
      return '<g class="lv-hb" data-i="' + i + '">' + bar + '<line x1="' + (cx - bw / 2 - 3) + '" x2="' + (cx + bw / 2 + 3) + '" y1="' + ay + '" y2="' + ay + '" class="lv-avg"/>' +
        '<text x="' + cx + '" y="' + (H - 6) + '" class="lv-ax" text-anchor="middle">' + (live ? 'now' : p2(h)) + '</text>' +
        '<rect x="' + (cx - slot / 2) + '" y="' + TOP + '" width="' + slot + '" height="' + ph + '" fill="transparent"/></g>';
    }).join('');
    var box = $('lvHourly'); if (!box) return;
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="lv-svg" role="img" aria-label="' + esc(c.title) + ', today versus 7-day average">' + grid + bars + '</svg>';
    box.querySelectorAll('.lv-hb').forEach(function (g) { var i = +g.dataset.i;
      g.onpointermove = function (ev) { showTip('<b>' + p2(hrs[i]) + ':00–' + p2((hrs[i] + 1) % 24) + ':00' + (hrs[i] === hNow ? ' (so far)' : '') + '</b><div><i class="sw sw-c"></i>Today <b>' + vals[i] + '</b></div><div><i class="sw sw-a"></i>7-day average <b>' + fmt(avgs[i]) + '</b></div>', ev); };
      g.onpointerleave = hideTip; });
  }

  /* ---------- 3. breakdown ---------- */
  function drawMix() {
    var it = st.mix, tot = it.reduce(function (a, b) { return a + b[1]; }, 0), mx = Math.max.apply(null, it.map(function (x) { return x[1]; }).concat([1]));
    var box = $('lvMix'); if (!box) return;
    box.innerHTML = it.map(function (x, i) { var pct = tot ? Math.round(x[1] / tot * 100) : 0;
      return '<div class="lv-mr" data-i="' + i + '"><span class="lv-ml">' + esc(x[0]) + '</span><span class="lv-mt"><i style="width:' + (x[1] / mx * 100).toFixed(1) + '%"' + (st.bump === i ? ' class="bump"' : '') + '></i></span><span class="lv-mv num">' + x[1] + '</span></div>'; }).join('') +
      '<div class="lv-mtot">Total <b class="num">' + tot + '</b></div>';
    box.querySelectorAll('.lv-mr').forEach(function (r) { var i = +r.dataset.i;
      r.onpointermove = function (ev) { showTip('<b>' + esc(it[i][0]) + '</b><div>' + it[i][1] + ' of ' + tot + ' (' + (tot ? Math.round(it[i][1] / tot * 100) : 0) + '%)</div>', ev); };
      r.onpointerleave = hideTip; });
  }

  function tick() {
    if (!st || !$('lvTrend')) { stop(); return; }
    st.jit = (Math.random() - 0.5) * 2;
    st.bump = -1;
    if (false) { var w = st.mix.map(function (x) { return x[1] + 0.5; }), s = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * s; for (var i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) { st.mix[i][1]++; st.bump = i; st.extra += Math.random() < 0.6 ? 1 : 0; break; } } }
    drawTrend(); drawHourly(); drawMix();
    var u = $('lvUpd'); if (u) { var d = new Date(); u.textContent = 'Updated ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } hideTip(); }

  /* markup for the panel; app.js places it in the live screen */
  function panel(mod) {
    var c = CFG[mod]; if (!c) return '';
    return '<div class="grid lv" id="lvPanel">' +
      '<div class="card c8"><div class="lv-h"><div class="ct">' + esc(c.trend.title) + ' · last 30 min</div><span class="live"><span class="pd"></span><span id="lvUpd">LIVE</span></span></div>' +
      '<div class="lv-kpis" id="lvTrendNow"></div><div id="lvTrend" class="lv-chart"></div>' +
      '<div class="legend2"><span class="lg"><span class="lv-key lv-key-l"></span>Today</span><span class="lg"><span class="lv-key lv-key-d"></span>Same time yesterday</span></div></div>' +
      '<div class="card c4"><div class="ct">' + esc(c.mix.title) + '</div><div id="lvMix" class="lv-mix"></div><div class="foot">Same records as the register below. Source: ' + esc(c.src) + '.</div></div>' +
      '<div class="card c12"><div class="lv-h"><div class="ct">' + esc(c.hourly.title) + '</div><div class="legend2"><span class="lg"><span class="lv-key lv-key-c"></span>Today</span><span class="lg"><span class="lv-key lv-key-a"></span>7-day average</span></div></div><div id="lvHourly" class="lv-chart"></div></div>' +
      '</div>';
  }
  function start(mod) {
    stop(); var c = CFG[mod]; if (!c || !$('lvTrend')) return;
    st = { mod: mod, cfg: c, jit: 0, extra: 0, bump: -1, mix: mixItems(mod, c) };
    tick(); timer = setInterval(tick, 2000);
  }
  window.LiveViz = { panel: panel, start: start, stop: stop, clockText: clockText };
})();
