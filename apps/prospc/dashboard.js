/* ═══════════════════════════════════════════════════════════════════════════
   SPC Dashboard · Prowesstics ProSPC AI
   dashboard.js · Complete client-side logic
   ═══════════════════════════════════════════════════════════════════════════ */

'use strict';

/* ══ THEME TOKENS ════════════════════════════════════════════════════════════
   Read the live REV8 tokens from <html> (set by the shared ../../theme.js).
   Chart.js and inline SVG need string color values, so we resolve them at
   runtime and re-resolve/rebuild whenever the portal switches theme. */
function tok(name, fallback){
  var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback || '';
}
function themeColors(){
  return {
    a1:   tok('--a1', '#C8F560'),   // lime / primary accent
    a2:   tok('--a2', '#8EE3EF'),   // cyan / info
    a3:   tok('--a3', '#D9C2FF'),   // lilac
    a4:   tok('--a4', '#FFB36B'),   // amber / secondary accent
    a5:   tok('--a5', '#FF8A8A'),   // red / danger
    ink:  tok('--ink',  '#F1F3EC'),
    ink2: tok('--ink2', '#AEB4A6'),
    ink3: tok('--ink3', '#7F8576'),
    bg1:  tok('--bg1',  '#15181A'),
    line: tok('--line', 'rgba(255,255,255,.10)'),
  };
}
var THEME = themeColors();

/* Inline status dot (vector, replaces emoji) */
function DOT(c){return '<svg width="9" height="9" viewBox="0 0 9 9" style="vertical-align:-1px"><circle cx="4.5" cy="4.5" r="4.5" fill="'+c+'"/></svg>';}

/* ══ CONFIG ══════════════════════════════════════════════════════════════════ */
const MACHINES_CFG = {
  'GRD-01': {
    nominal: 50.000, usl: 50.050, lsl: 49.950,
    sigma: 0.010, colorKey: 'a1',
    part: 'Bearing Outer Race', partNo: 'PT-BR-001'
  },
  'GRD-02': {
    nominal: 50.010, usl: 50.050, lsl: 49.950,
    sigma: 0.013, colorKey: 'a4',
    part: 'Valve Housing', partNo: 'PT-VH-002'
  },
  'GRD-03': {
    nominal: 50.015, usl: 50.050, lsl: 49.950,
    sigma: 0.016, colorKey: 'a2',
    part: 'Camshaft Bearing', partNo: 'PT-CB-003'
  },
};

const OEE_DATA = { avail: 94.5, perf: 89.2, qual: 98.4 };

/* Resolve a machine's live series color from the current theme. */
function cfgColor(cfg){ return THEME[cfg && cfg.colorKey] || THEME.a1; }

/* ══ XBAR-R CONSTANTS (n=5) ══════════════════════════════════════════════════ */
const XBAR_N  = 5;
const XBAR_A2 = 0.577;
const XBAR_D3 = 0;
const XBAR_D4 = 2.114;

/* ══ STATE ═══════════════════════════════════════════════════════════════════ */
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

const state = {
  machine: 'GRD-01',
  shift:   'all',
  date:    todayStr(),
  alerts:  [],
  readings: {}   // keyed by machine_id
};

/* ══ CLOCK ═══════════════════════════════════════════════════════════════════ */
function updateClock() {
  const now  = new Date();
  const hh   = String(now.getHours()).padStart(2, '0');
  const mm   = String(now.getMinutes()).padStart(2, '0');
  const ss   = String(now.getSeconds()).padStart(2, '0');
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const mons = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dateStr = `${days[now.getDay()]}, ${now.getDate()} ${mons[now.getMonth()]} ${now.getFullYear()}`;

  const clockEl = document.getElementById('clock');
  const dateEl  = document.getElementById('clockDate');
  if (clockEl) clockEl.textContent = `${hh}:${mm}:${ss}`;
  if (dateEl)  dateEl.textContent  = dateStr;
}
setInterval(updateClock, 1000);
updateClock();

/* ══ STATISTICS ══════════════════════════════════════════════════════════════ */
function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdev(arr, population = false) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const sq = arr.map(v => (v - m) ** 2);
  return Math.sqrt(sq.reduce((a, b) => a + b, 0) / (population ? arr.length : arr.length - 1));
}

function normalPDF(x, mu, sigma) {
  if (sigma === 0) return 0;
  const exp = -0.5 * ((x - mu) / sigma) ** 2;
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(exp);
}

function calcSPC(values, usl, lsl) {
  if (values.length < 5) return null;
  const n   = values.length;
  const m   = mean(values);
  const s   = stdev(values);       // sample stdev (Cp/Cpk)
  const sp  = stdev(values, true); // population stdev (Pp/Ppk)

  const tol = usl - lsl;
  const cp  = s  > 0 ? tol / (6 * s)  : 0;
  const pp  = sp > 0 ? tol / (6 * sp) : 0;

  const cpu  = s  > 0 ? (usl - m) / (3 * s)  : 0;
  const cpl  = s  > 0 ? (m - lsl) / (3 * s)  : 0;
  const cpk  = Math.min(cpu, cpl);

  const ppu  = sp > 0 ? (usl - m) / (3 * sp) : 0;
  const ppl  = sp > 0 ? (m - lsl) / (3 * sp) : 0;
  const ppk  = Math.min(ppu, ppl);

  return {
    n, mean: m, sigma: s, sigmaPop: sp,
    cp: +cp.toFixed(3), cpk: +cpk.toFixed(3),
    pp: +pp.toFixed(3), ppk: +ppk.toFixed(3),
    usl, lsl
  };
}

function capabilityStatus(val) {
  if (val === null || val === undefined || isNaN(val)) return { label: '·', cls: '' };
  if (val >= 1.67) return { label: 'Excellent', cls: 'badge-green' };
  if (val >= 1.33) return { label: 'Capable',   cls: 'badge-green' };
  if (val >= 1.00) return { label: 'Monitor',   cls: 'badge-yellow' };
  return { label: 'Incapable', cls: 'badge-red' };
}

/* ══ SUBGROUPS ════════════════════════════════════════════════════════════════ */
function groupIntoSubgroups(readings, n = XBAR_N) {
  const values = readings.map(r => r.value);
  const groups = [];
  for (let i = 0; i + n <= values.length; i += n) {
    const slice = values.slice(i, i + n);
    const xbar  = mean(slice);
    const range = Math.max(...slice) - Math.min(...slice);
    const label = `#${Math.floor(i / n) + 1}`;
    groups.push({ xbar: +xbar.toFixed(5), range: +range.toFixed(5), label });
  }
  return groups;
}

/* ══ CHART INSTANCES ═════════════════════════════════════════════════════════ */
const charts = { run: null, bell: null, xbar: null, r: null };

function destroyCharts() {
  Object.keys(charts).forEach(k => {
    if (charts[k]) { charts[k].destroy(); charts[k] = null; }
  });
}

/* Built fresh each chart render so Chart.js picks up live theme tokens. */
function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    plugins: {
      legend: { labels: { color: THEME.ink2, font: { size: 11 }, boxWidth: 12 } },
      tooltip: {
        backgroundColor: THEME.bg1,
        borderColor: THEME.line,
        borderWidth: 1,
        titleColor: THEME.ink,
        bodyColor: THEME.ink2,
      }
    },
    scales: {
      x: {
        ticks: { color: THEME.ink2, maxTicksLimit: 15, font: { size: 10 } },
        grid:  { color: THEME.line },
      },
      y: {
        ticks: { color: THEME.ink2, font: { size: 10 } },
        grid:  { color: THEME.line },
      }
    }
  };
}

function mergeDeep(target, source) {
  const out = Object.assign({}, target);
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      out[key] = mergeDeep(target[key] || {}, source[key]);
    } else {
      out[key] = source[key];
    }
  }
  return out;
}

/* ── Build Run Chart ─────────────────────────────────────────────────────── */
function buildRunChart(readings, spc, machineId) {
  const canvas = document.getElementById('runChart');
  if (!canvas) return;
  if (charts.run) { charts.run.destroy(); charts.run = null; }

  const cfg = MACHINES_CFG[machineId];
  const labels = readings.map((r, i) => {
    const ts = r.ts ? r.ts.slice(11, 16) : `#${i+1}`;
    return ts;
  });
  const values = readings.map(r => r.value);
  const n = values.length;

  const meanVal    = spc ? spc.mean   : cfg.nominal;
  const nt         = cfg.nominal;

  const uslArr  = Array(n).fill(cfg.usl);
  const lslArr  = Array(n).fill(cfg.lsl);
  const meanArr = Array(n).fill(+meanVal.toFixed(5));
  const nomArr  = Array(n).fill(nt);

  const pointColors = readings.map(r =>
    r.status === 'ng' ? THEME.a5 :
    (r.value > cfg.usl - (cfg.usl - cfg.nominal) * 0.5 || r.value < cfg.lsl + (cfg.nominal - cfg.lsl) * 0.5)
      ? THEME.a4 : THEME.a1
  );

  charts.run = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Measured Value',
          data: values,
          borderColor: cfgColor(cfg),
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: pointColors,
          pointBorderColor: pointColors,
          tension: 0.3,
          order: 1,
        },
        {
          label: `USL (${cfg.usl})`,
          data: uslArr,
          borderColor: THEME.a5,
          borderDash: [6, 3],
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0,
          order: 2,
        },
        {
          label: `LSL (${cfg.lsl})`,
          data: lslArr,
          borderColor: THEME.a5,
          borderDash: [6, 3],
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0,
          order: 3,
        },
        {
          label: `Mean (${meanVal.toFixed(4)})`,
          data: meanArr,
          borderColor: THEME.a2,
          borderDash: [4, 2],
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0,
          order: 4,
        },
        {
          label: `Nominal (${nt})`,
          data: nomArr,
          borderColor: THEME.ink3,
          borderDash: [2, 4],
          borderWidth: 1,
          pointRadius: 0,
          tension: 0,
          order: 5,
        }
      ]
    },
    options: mergeDeep(chartDefaults(), {
      scales: {
        y: {
          min: cfg.lsl - 0.015,
          max: cfg.usl + 0.015,
          ticks: { callback: v => v.toFixed(3) }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => {
              const r = readings[ctx.dataIndex];
              if (ctx.datasetIndex === 0 && r) {
                return [`Value: ${ctx.raw}`, `Status: ${r.status?.toUpperCase()}`, `Shift: ${r.shift}`];
              }
              return ctx.dataset.label + ': ' + ctx.raw;
            }
          }
        }
      }
    })
  });
}

/* ── Build Bell Curve ────────────────────────────────────────────────────── */
function buildBellChart(readings, spc, machineId) {
  const canvas = document.getElementById('bellChart');
  if (!canvas) return;
  if (charts.bell) { charts.bell.destroy(); charts.bell = null; }

  const cfg = MACHINES_CFG[machineId];
  const mu    = spc ? spc.mean  : cfg.nominal;
  const sigma = spc ? spc.sigma : cfg.sigma;

  if (sigma === 0) return;

  const range  = sigma * 4;
  const steps  = 80;
  const xs     = [];
  const yNorm  = [];

  for (let i = 0; i <= steps; i++) {
    const x = (mu - range) + (2 * range * i / steps);
    xs.push(+x.toFixed(5));
    yNorm.push(normalPDF(x, mu, sigma));
  }

  // Histogram overlay (binned from readings)
  const histBins = 15;
  const allVals = readings.map(r => r.value);
  const minV = Math.min(...allVals, cfg.lsl - 0.005);
  const maxV = Math.max(...allVals, cfg.usl + 0.005);
  const binW = (maxV - minV) / histBins;
  const counts = Array(histBins).fill(0);
  allVals.forEach(v => {
    let bi = Math.floor((v - minV) / binW);
    if (bi >= histBins) bi = histBins - 1;
    if (bi < 0) bi = 0;
    counts[bi]++;
  });
  const histMax = Math.max(...counts, 1);
  const normMax = Math.max(...yNorm);
  const scaledCounts = counts.map(c => (c / histMax) * normMax * 0.9);
  const histLabels = counts.map((_, i) => +((minV + (i + 0.5) * binW)).toFixed(4));

  charts.bell = new Chart(canvas, {
    type: 'line',
    data: {
      labels: xs,
      datasets: [
        {
          label: 'Distribution',
          data: yNorm,
          borderColor: cfgColor(cfg),
          backgroundColor: cfgColor(cfg) + '22',
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
        },
        {
          label: 'USL',
          data: xs.map(x => x >= cfg.usl ? normalPDF(cfg.usl, mu, sigma) : null),
          borderColor: THEME.a5,
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [5, 3],
          fill: false,
        },
        {
          label: 'LSL',
          data: xs.map(x => x <= cfg.lsl ? normalPDF(cfg.lsl, mu, sigma) : null),
          borderColor: THEME.a5,
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [5, 3],
          fill: false,
        },
      ]
    },
    options: mergeDeep(chartDefaults(), {
      scales: {
        x: {
          ticks: {
            callback: (_, i) => xs[i] !== undefined ? xs[i].toFixed(3) : '',
            maxTicksLimit: 8,
          }
        },
        y: {
          ticks: { callback: v => v.toFixed ? v.toFixed(0) : v }
        }
      },
      plugins: {
        annotation: {}
      }
    })
  });
}

/* ── Build X-bar Chart ───────────────────────────────────────────────────── */
function buildXbarChart(subgroups, machineId) {
  const canvas = document.getElementById('xbarChart');
  const wrap   = document.getElementById('xbarWrap');
  const msg    = document.getElementById('xbarMsg');
  if (!canvas) return;
  if (charts.xbar) { charts.xbar.destroy(); charts.xbar = null; }

  if (subgroups.length < 2) {
    if (wrap) wrap.style.display = 'none';
    if (msg)  msg.style.display  = '';
    return;
  }
  if (wrap) wrap.style.display = '';
  if (msg)  msg.style.display  = 'none';

  const cfg    = MACHINES_CFG[machineId];
  const labels = subgroups.map(g => g.label);
  const xbars  = subgroups.map(g => g.xbar);
  const ranges = subgroups.map(g => g.range);

  const xbarMean = mean(xbars);
  const rMean    = mean(ranges);

  const ucl = xbarMean + XBAR_A2 * rMean;
  const lcl = xbarMean - XBAR_A2 * rMean;

  const pointColors = xbars.map(v =>
    (v > ucl || v < lcl) ? THEME.a5 : THEME.a1
  );

  charts.xbar = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'X̄',
          data: xbars,
          borderColor: cfgColor(cfg),
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 5,
          pointBackgroundColor: pointColors,
          pointBorderColor: pointColors,
          tension: 0.2,
        },
        {
          label: `UCL (${ucl.toFixed(4)})`,
          data: Array(xbars.length).fill(+ucl.toFixed(5)),
          borderColor: THEME.a5,
          borderDash: [6, 3],
          borderWidth: 1.5,
          pointRadius: 0,
        },
        {
          label: `CL (${xbarMean.toFixed(4)})`,
          data: Array(xbars.length).fill(+xbarMean.toFixed(5)),
          borderColor: THEME.a2,
          borderDash: [4, 2],
          borderWidth: 1.5,
          pointRadius: 0,
        },
        {
          label: `LCL (${lcl.toFixed(4)})`,
          data: Array(xbars.length).fill(+lcl.toFixed(5)),
          borderColor: THEME.a5,
          borderDash: [6, 3],
          borderWidth: 1.5,
          pointRadius: 0,
        },
      ]
    },
    options: mergeDeep(chartDefaults(), {
      scales: {
        y: { ticks: { callback: v => v.toFixed(3) } }
      }
    })
  });
}

/* ── Build R Chart ───────────────────────────────────────────────────────── */
function buildRChart(subgroups, machineId) {
  const canvas = document.getElementById('rChart');
  const wrap   = document.getElementById('rWrap');
  const msg    = document.getElementById('rMsg');
  if (!canvas) return;
  if (charts.r) { charts.r.destroy(); charts.r = null; }

  if (subgroups.length < 2) {
    if (wrap) wrap.style.display = 'none';
    if (msg)  msg.style.display  = '';
    return;
  }
  if (wrap) wrap.style.display = '';
  if (msg)  msg.style.display  = 'none';

  const cfg    = MACHINES_CFG[machineId];
  const labels = subgroups.map(g => g.label);
  const ranges = subgroups.map(g => g.range);

  const rMean = mean(ranges);
  const rUCL  = XBAR_D4 * rMean;
  const rLCL  = XBAR_D3 * rMean;

  const pointColors = ranges.map(v =>
    (v > rUCL || (rLCL > 0 && v < rLCL)) ? THEME.a5 : THEME.a2
  );

  charts.r = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Range',
          data: ranges,
          borderColor: THEME.a2,
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 5,
          pointBackgroundColor: pointColors,
          pointBorderColor: pointColors,
          tension: 0.2,
        },
        {
          label: `UCL (${rUCL.toFixed(4)})`,
          data: Array(ranges.length).fill(+rUCL.toFixed(5)),
          borderColor: THEME.a5,
          borderDash: [6, 3],
          borderWidth: 1.5,
          pointRadius: 0,
        },
        {
          label: `CL (${rMean.toFixed(4)})`,
          data: Array(ranges.length).fill(+rMean.toFixed(5)),
          borderColor: THEME.a2,
          borderDash: [4, 2],
          borderWidth: 1.5,
          pointRadius: 0,
        },
      ]
    },
    options: mergeDeep(chartDefaults(), {
      scales: {
        y: { min: 0, ticks: { callback: v => v.toFixed(4) } }
      }
    })
  });
}

/* ══ SSE MANAGER ═════════════════════════════════════════════════════════════ */
let currentSSE = null;
let sseRetryTimer = null;

function connectSSE(machineId) {
  if (currentSSE) {
    currentSSE.close();
    currentSSE = null;
  }
  if (sseRetryTimer) { clearTimeout(sseRetryTimer); sseRetryTimer = null; }

  const url = `/api/stream?machine=${encodeURIComponent(machineId)}`;

  try {
    const es = new EventSource(url);
    currentSSE = es;

    es.onopen = () => {
      setServerStatus(true);
    };

    es.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data);
        if (payload.type === 'reading' && payload.reading) {
          const r = payload.reading;
          const mid = r.machine_id;

          // Add to state
          if (!state.readings[mid]) state.readings[mid] = [];
          state.readings[mid].push(r);
          // Keep only last 200
          if (state.readings[mid].length > 200) {
            state.readings[mid] = state.readings[mid].slice(-200);
          }

          // If this is the currently viewed machine, refresh
          if (mid === state.machine) {
            refresh();
          }

          // Alert
          if (payload.alert) {
            state.alerts.unshift(payload.alert);
            renderAlerts();
            const a = payload.alert;
            const icon = a.severity === 'critical' ? DOT(THEME.a5) : a.severity === 'warning' ? DOT(THEME.a4) : DOT(THEME.a2);
            showToast(
              a.severity === 'critical' ? 'NG Part Detected!' : 'Process Warning',
              a.message,
              a.severity === 'critical' ? 'error' : 'warning'
            );
          }

          // Update tab dots
          updateTabDots();

          // Check CPK from SSE payload
          if (payload.cpk !== null && payload.cpk !== undefined) {
            checkCpkAlert(payload.cpk, mid);
          }
        }
      } catch (_) {}
    };

    es.onerror = () => {
      setServerStatus(false);
      es.close();
      currentSSE = null;
      // Reconnect after 3s
      sseRetryTimer = setTimeout(() => {
        if (state.machine !== 'all') {
          connectSSE(state.machine);
        }
      }, 3000);
    };

  } catch (err) {
    setServerStatus(false);
  }
}

function setServerStatus(online) {
  const dot = document.getElementById('serverDot');
  if (!dot) return;
  dot.classList.toggle('offline', !online);
  dot.title = online ? 'Server connected · live data streaming' : 'Reconnecting…';
}

let lastCpkAlertTime = {};

function checkCpkAlert(cpk, machineId) {
  if (cpk === null || cpk === undefined) return;
  const now = Date.now();
  const last = lastCpkAlertTime[machineId] || 0;
  if (now - last < 60000) return; // throttle 1 per minute

  if (cpk < 1.0) {
    showToast(`Cpk Alert · ${machineId}`, `Cpk = ${cpk.toFixed(3)} · Process out of control!`, 'error');
    lastCpkAlertTime[machineId] = now;
  } else if (cpk < 1.33) {
    showToast(`Cpk Warning · ${machineId}`, `Cpk = ${cpk.toFixed(3)} · Monitor process`, 'warning');
    lastCpkAlertTime[machineId] = now;
  }
}

/* ══ DATA LOADING ════════════════════════════════════════════════════════════ */
async function loadReadings(machineId, shift, readingDate) {
  try {
    const params = new URLSearchParams({ machine: machineId });
    if (shift && shift !== 'all') params.set('shift', shift);
    if (readingDate) params.set('date', readingDate);

    const res  = await fetch(`/api/readings?${params}`);
    const data = await res.json();
    state.readings[machineId] = data;
    if (machineId === state.machine) refresh();
  } catch (err) {
    console.warn('loadReadings error:', err);
    setServerStatus(false);
  }
}

async function loadAlerts() {
  try {
    const res  = await fetch('/api/alerts?limit=50');
    const data = await res.json();
    state.alerts = data;
    renderAlerts();
  } catch (err) {
    console.warn('loadAlerts error:', err);
  }
}

async function loadMachinesSummary() {
  try {
    const res  = await fetch('/api/machines');
    const data = await res.json();
    renderAllMachines(data);
    updateTabDotsFromSummary(data);
    const tsEl = document.getElementById('allRefreshTs');
    if (tsEl) tsEl.textContent = `Updated ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    console.warn('loadMachinesSummary error:', err);
  }
}

/* ══ RENDER FUNCTIONS ════════════════════════════════════════════════════════ */

function applyFilters(readings) {
  let filtered = [...readings];
  if (state.shift && state.shift !== 'all') {
    filtered = filtered.filter(r => r.shift === state.shift);
  }
  return filtered;
}

function refresh() {
  if (state.machine === 'all') return;

  const allReadings = state.readings[state.machine] || [];
  const readings    = applyFilters(allReadings);
  const cfg         = MACHINES_CFG[state.machine];
  const values      = readings.map(r => r.value);
  const spc         = calcSPC(values, cfg.usl, cfg.lsl);

  renderStatus(readings, spc);
  renderSPC(spc);
  renderLastReading(readings, spc);

  // Charts
  if (readings.length > 0) {
    buildRunChart(readings, spc, state.machine);
    buildBellChart(readings, spc, state.machine);
  }

  const subgroups = groupIntoSubgroups(readings);
  buildXbarChart(subgroups, state.machine);
  buildRChart(subgroups, state.machine);

  // Update meta
  const metaPart   = document.getElementById('metaPart');
  const metaPartNo = document.getElementById('metaPartNo');
  if (metaPart)   metaPart.textContent   = cfg.part;
  if (metaPartNo) metaPartNo.textContent = cfg.partNo;

  // Current shift
  const shiftEl = document.getElementById('metaShiftCur');
  if (shiftEl) shiftEl.textContent = currentShiftLabel();
}

function currentShiftLabel() {
  const h = new Date().getHours();
  if (h >= 6  && h < 14) return 'Shift A';
  if (h >= 14 && h < 22) return 'Shift B';
  return 'Shift C';
}

function renderStatus(readings, spc) {
  const total    = readings.length;
  const ng       = readings.filter(r => r.status === 'ng').length;
  const pass     = total - ng;
  const passPct  = total > 0 ? (pass / total * 100).toFixed(1) : '100.0';
  const cpk      = spc ? spc.cpk : null;

  setText('kpiTotal',    total);
  setText('kpiPass',     pass);
  setText('kpiNG',       ng);
  setText('kpiPassPct',  passPct + '%');

  // Traffic lights + status badge
  const tlRed    = document.getElementById('tlRed');
  const tlYellow = document.getElementById('tlYellow');
  const tlGreen  = document.getElementById('tlGreen');
  const badge    = document.getElementById('statusBadge');

  if (!tlRed) return;

  tlRed.classList.remove('active');
  tlYellow.classList.remove('active');
  tlGreen.classList.remove('active');

  if (cpk === null) {
    badge.textContent = 'LOADING';
    badge.className   = 'status-badge badge-blue';
    tlGreen.classList.add('active');
  } else if (cpk >= 1.33) {
    tlGreen.classList.add('active');
    badge.textContent = 'IN CONTROL';
    badge.className   = 'status-badge badge-green';
  } else if (cpk >= 1.00) {
    tlYellow.classList.add('active');
    badge.textContent = 'MONITOR';
    badge.className   = 'status-badge badge-yellow';
  } else {
    tlRed.classList.add('active');
    badge.textContent = 'OUT OF CONTROL';
    badge.className   = 'status-badge badge-red';
  }
}

function renderSPC(spc) {
  if (!spc) {
    ['Cp','Cpk','Pp','Ppk'].forEach(k => {
      setText('spc' + k, '·');
      const s = document.getElementById('spc' + k + 'S');
      if (s) { s.textContent = 'Need ≥5 readings'; s.className = 'spc-status'; }
    });
    return;
  }

  const setIdx = (id, val) => {
    const el  = document.getElementById('spc' + id);
    const sel = document.getElementById('spc' + id + 'S');
    if (!el) return;
    el.textContent = val !== undefined && val !== null ? val.toFixed(3) : '·';
    const st = capabilityStatus(val);
    // shared tile: number stays in ink, the status colour goes on the left accent bar only
    const tile = el.closest('.stile');
    if (tile) tile.style.setProperty('--tile-accent',
                     st.cls === 'badge-green' ? 'var(--green)' :
                     st.cls === 'badge-yellow' ? 'var(--yellow)' :
                     st.cls === 'badge-red'    ? 'var(--red)' : 'var(--a2, #8EE3EF)');
    if (sel) {
      sel.textContent = st.label;
      sel.className   = 'spc-status ' + st.cls;
    }
  };

  setIdx('Cp',  spc.cp);
  setIdx('Cpk', spc.cpk);
  setIdx('Pp',  spc.pp);
  setIdx('Ppk', spc.ppk);
}

function renderLastReading(readings, spc) {
  const grid = document.getElementById('readingGrid');
  if (!grid) return;

  if (!readings.length) {
    grid.innerHTML = '<div style="color:var(--sub);font-size:12px;text-align:center;padding:20px">No readings yet</div>';
    return;
  }

  const last = readings[readings.length - 1];
  const cfg  = MACHINES_CFG[state.machine];

  const dev     = (last.value - cfg.nominal).toFixed(5);
  const devSign = parseFloat(dev) >= 0 ? '+' + dev : dev;
  const pct     = spc ? (spc.n) : '·';

  grid.innerHTML = `
    <div class="reading-value-big">
      <div class="rv ${last.status}">${last.value.toFixed(5)}</div>
      <div class="ru">mm &nbsp;|&nbsp; ${last.status === 'ng' ? 'NG' : 'PASS'}</div>
    </div>
    ${row('Deviation', devSign + ' mm')}
    ${row('USL', cfg.usl.toFixed(3) + ' mm')}
    ${row('LSL', cfg.lsl.toFixed(3) + ' mm')}
    ${row('Nominal', cfg.nominal.toFixed(3) + ' mm')}
    ${row('Shift', last.shift)}
    ${row('Timestamp', last.ts ? last.ts.slice(11, 19) : '·')}
    ${row('Sample Size', pct)}
  `;
}

function row(label, value) {
  return `<div class="reading-row"><span class="reading-lbl">${label}</span><span class="reading-val">${value}</span></div>`;
}

function renderOEE() {
  const grid = document.getElementById('oeeGrid');
  if (!grid) return;

  const oee = OEE_DATA.avail * OEE_DATA.perf * OEE_DATA.qual / 10000;

  const items = [
    { label: 'Availability', value: OEE_DATA.avail, color: THEME.a2 },
    { label: 'Performance',  value: OEE_DATA.perf,  color: THEME.a4 },
    { label: 'Quality',      value: OEE_DATA.qual,  color: THEME.a1 },
  ];

  grid.innerHTML = items.map(item => `
    <div class="oee-item">
      <div class="oee-header">
        <span class="oee-label">${item.label}</span>
        <span class="oee-value">${item.value}%</span>
      </div>
      <div class="oee-bar-bg">
        <div class="oee-bar-fill" style="width:${item.value}%;background:${item.color}"></div>
      </div>
    </div>
  `).join('') + `
    <div class="oee-total">
      <div class="ot-val">${oee.toFixed(1)}%</div>
      <div class="ot-lbl">OEE Overall</div>
    </div>
  `;
}

function renderAllMachines(summaries) {
  const tbody     = document.getElementById('allMachinesTbody');
  const miniCards = document.getElementById('miniCardsRow');
  if (!tbody) return;

  tbody.innerHTML = summaries.map(s => {
    const cpkDisplay = s.cpk !== null && s.cpk !== undefined ? s.cpk.toFixed(3) : '·';
    const status     = cpkClass(s.cpk);
    return `
      <tr>
        <td class="machine-id-cell" onclick="switchMachine('${s.machine_id}')">${s.machine_id}</td>
        <td>${s.part}</td>
        <td style="color:var(--sub)">${s.part_no}</td>
        <td style="text-align:right">${s.total}</td>
        <td style="text-align:right;color:var(--green)">${s.pass}</td>
        <td style="text-align:right;color:var(--red)">${s.ng}</td>
        <td style="text-align:right;font-weight:600">${s.pass_pct}%</td>
        <td style="text-align:right;font-weight:700;color:${cpkColor(s.cpk)}">${cpkDisplay}</td>
        <td><span class="status-badge ${status.cls}">${status.label}</span></td>
      </tr>
    `;
  }).join('');

  // Mini cards
  if (miniCards) {
    miniCards.innerHTML = summaries.map(s => {
      const cardCls = s.cpk === null ? '' : s.cpk >= 1.33 ? 'green-card' : s.cpk >= 1.0 ? 'yellow-card' : 'red-card';
      return `
        <div class="mini-card stile ${cardCls} fade-in" onclick="switchMachine('${s.machine_id}')">
          <div class="mini-card-header">
            <div>
              <div class="mini-card-id">${s.machine_id}</div>
              <div class="mini-card-part">${s.part}</div>
            </div>
            <span class="status-badge ${cpkClass(s.cpk).cls}" style="font-size:10px">${cpkClass(s.cpk).label}</span>
          </div>
          <div class="mini-card-stats">
            <div class="mini-stat"><div class="sv" style="color:var(--ink,#fff)">${s.total}</div><div class="sl">Total</div></div>
            <div class="mini-stat"><div class="sv" style="color:var(--ink,#fff)">${s.pass}</div><div class="sl">Pass</div></div>
            <div class="mini-stat"><div class="sv" style="color:var(--ink,#fff)">${s.ng}</div><div class="sl">NG</div></div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function cpkClass(cpk) {
  if (cpk === null || cpk === undefined) return { cls: 'badge-blue', label: 'NO DATA' };
  if (cpk >= 1.67) return { cls: 'badge-green',  label: 'EXCELLENT' };
  if (cpk >= 1.33) return { cls: 'badge-green',  label: 'CAPABLE'   };
  if (cpk >= 1.00) return { cls: 'badge-yellow', label: 'MONITOR'   };
  return              { cls: 'badge-red',    label: 'INCAPABLE' };
}

function cpkColor(cpk) {
  if (cpk === null || cpk === undefined) return 'var(--sub)';
  if (cpk >= 1.33) return 'var(--green)';
  if (cpk >= 1.00) return 'var(--yellow)';
  return 'var(--red)';
}

function renderAlerts() {
  const list  = document.getElementById('alertList');
  const badge = document.getElementById('bellBadge');
  const label = document.getElementById('alertCountLabel');
  if (!list) return;

  const unacked = state.alerts.filter(a => !a.acknowledged);

  if (badge) {
    badge.textContent = unacked.length;
    badge.style.display = unacked.length > 0 ? 'flex' : 'none';
  }
  if (label) {
    label.textContent = `${unacked.length} unacknowledged`;
  }

  if (!state.alerts.length) {
    list.innerHTML = '<div class="alert-empty">No alerts recorded</div>';
    return;
  }

  const icons = { critical: DOT(THEME.a5), warning: DOT(THEME.a4), info: DOT(THEME.a2) };

  list.innerHTML = state.alerts.map(a => `
    <div class="alert-item ${a.severity} ${a.acknowledged ? 'acked' : ''}" id="alert-item-${a.id}">
      <div class="alert-item-header">
        <span class="alert-severity-icon">${icons[a.severity] || DOT(THEME.a2)}</span>
        <span class="alert-machine">${a.machine_id}</span>
        <span class="alert-ts">${a.ts ? a.ts.slice(11, 19) : ''}</span>
      </div>
      <div class="alert-msg">${escHtml(a.message)}</div>
      ${!a.acknowledged
        ? `<button class="alert-ack-btn" onclick="acknowledgeAlert(${a.id})">Acknowledge</button>`
        : '<span style="font-size:10px;color:var(--dim);align-self:flex-end">Acknowledged</span>'}
    </div>
  `).join('');
}

function updateTabDots() {
  const readings = state.readings;
  Object.keys(MACHINES_CFG).forEach(mid => {
    const vals = (readings[mid] || []).map(r => r.value);
    const cfg  = MACHINES_CFG[mid];
    const spc  = calcSPC(vals, cfg.usl, cfg.lsl);
    const dot  = document.getElementById('dot-' + mid);
    if (!dot) return;
    if (!spc) {
      dot.className = 'tab-dot';
      return;
    }
    dot.className = spc.cpk >= 1.33 ? 'tab-dot green-dot'
                  : spc.cpk >= 1.00 ? 'tab-dot yellow-dot'
                  :                   'tab-dot red-dot';
  });
}

function updateTabDotsFromSummary(summaries) {
  summaries.forEach(s => {
    const dot = document.getElementById('dot-' + s.machine_id);
    if (!dot) return;
    dot.className = s.cpk === null ? 'tab-dot'
                  : s.cpk >= 1.33  ? 'tab-dot green-dot'
                  : s.cpk >= 1.00  ? 'tab-dot yellow-dot'
                  :                  'tab-dot red-dot';
  });
}

/* ══ ALERT SYSTEM ════════════════════════════════════════════════════════════ */
function toggleAlertDrawer() {
  const drawer  = document.getElementById('alertDrawer');
  const overlay = document.getElementById('alertOverlay');
  if (!drawer) return;
  const isOpen = drawer.classList.contains('open');
  drawer.classList.toggle('open', !isOpen);
  overlay.classList.toggle('visible', !isOpen);
}

async function acknowledgeAlert(id) {
  try {
    await fetch('/api/alerts/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const alert = state.alerts.find(a => a.id === id);
    if (alert) alert.acknowledged = 1;
    renderAlerts();
  } catch (err) {
    console.warn('ack error:', err);
  }
}

async function ackAllAlerts() {
  const unacked = state.alerts.filter(a => !a.acknowledged);
  for (const a of unacked) {
    await acknowledgeAlert(a.id);
  }
}

function showToast(title, message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: DOT(THEME.a1), warning: DOT(THEME.a4), error: DOT(THEME.a5), info: DOT(THEME.a2) };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || DOT(THEME.a2)}</span>
    <div class="toast-body">
      <div class="toast-title">${escHtml(title)}</div>
      <div class="toast-msg">${escHtml(message)}</div>
    </div>
    <button class="toast-close" onclick="dismissToast(this.closest('.toast'))">&times;</button>
  `;

  container.appendChild(toast);

  // Auto-dismiss after 4s
  setTimeout(() => dismissToast(toast), 4000);
}

function dismissToast(toast) {
  if (!toast || !toast.parentNode) return;
  toast.classList.add('toast-exit');
  setTimeout(() => toast.parentNode && toast.parentNode.removeChild(toast), 300);
}

/* ══ MACHINE / SHIFT / DATE SWITCHING ═══════════════════════════════════════ */
function switchMachine(machineId) {
  state.machine = machineId;

  // Update active tab
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.machine === machineId);
  });

  const allView     = document.getElementById('allMachinesView');
  const machineView = document.getElementById('machineView');

  if (machineId === 'all') {
    if (allView)     allView.style.display     = '';
    if (machineView) machineView.style.display  = 'none';
    destroyCharts();
    if (currentSSE) { currentSSE.close(); currentSSE = null; }
    loadMachinesSummary();
    return;
  }

  if (allView)     allView.style.display     = 'none';
  if (machineView) machineView.style.display  = '';

  destroyCharts();
  connectSSE(machineId);
  loadReadings(machineId, state.shift, state.date);
}

function switchShift(shift) {
  state.shift = shift;

  // Update shift tabs
  document.querySelectorAll('.shift-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.shift === shift);
  });

  if (state.machine !== 'all') {
    loadReadings(state.machine, shift, state.date);
  }
}

function onDateChange(dateVal) {
  state.date = dateVal;
  if (state.machine !== 'all') {
    loadReadings(state.machine, state.shift, state.date);
  }
}

/* ══ PDF EXPORT ══════════════════════════════════════════════════════════════ */
function exportPDF() {
  const header = document.getElementById('mainHeader');
  const now    = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' });

  const origTitle = document.title;
  document.title  = `SPC Report · ${state.machine === 'all' ? 'All Machines' : state.machine} · ${dateStr}`;

  if (header) header.setAttribute('data-print-date', now.toLocaleString('en-IN'));

  window.print();

  // Restore after a tick
  setTimeout(() => {
    document.title = origTitle;
    if (header) header.removeAttribute('data-print-date');
  }, 1000);
}

/* ══ UTILITY ═════════════════════════════════════════════════════════════════ */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ══ INIT ════════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  // Set date input to today
  const dateInput = document.getElementById('dateInput');
  if (dateInput) dateInput.value = todayStr();

  // Render OEE (static)
  renderOEE();

  // Initial data load
  loadMachinesSummary();
  loadAlerts();

  // Start with GRD-01 per-machine view
  switchMachine('GRD-01');

  // Periodic refresh
  setInterval(loadMachinesSummary, 15000);
  setInterval(loadAlerts, 30000);

  // Initial server status check
  fetch('/api/machines')
    .then(() => setServerStatus(true))
    .catch(() => setServerStatus(false));
});

/* ══ THEME SWITCH ════════════════════════════════════════════════════════════
   The shared ../../theme.js re-applies tokens on the <html> element and fires a
   'pwt-theme' CustomEvent (same tab) / 'storage' event (portal in another frame)
   when the palette changes. Re-read the tokens and rebuild every chart + the OEE
   bars + status dots so Chart.js (which holds baked color strings) recolors. */
function onThemeChange() {
  THEME = themeColors();
  renderOEE();
  updateTabDots();
  if (state.machine !== 'all') {
    refresh();
  } else {
    loadMachinesSummary();
  }
}
window.addEventListener('pwt-theme', onThemeChange);
window.addEventListener('storage', (e) => { if (e.key === 'pwt_theme') onThemeChange(); });
