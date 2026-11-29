/*
 * In-browser demo backend · lets the dashboard run as a static site (GitHub Pages).
 * Mirrors server.py: same machines, simulator, Cpk logic and /api responses,
 * answered by patching fetch() and EventSource. Data lives in memory per tab.
 * When served by server.py on localhost, this file does nothing.
 */
(function () {
  'use strict';

  // The Prowesstics portal is a static site with no server.py backend, so the
  // in-browser demo backend always runs (it patches fetch and EventSource).
  // It idles harmlessly if a real backend ever answers the same /api routes.

  // ── CONFIG (same as server.py) ────────────────────────────────────────────
  const MACHINES = {
    'GRD-01': { nominal: 50.000, sigma: 0.010, drift: 0.002, usl: 50.050, lsl: 49.950, part: 'Bearing Outer Race', part_no: 'PT-BR-001' },
    'GRD-02': { nominal: 50.010, sigma: 0.013, drift: 0.005, usl: 50.050, lsl: 49.950, part: 'Valve Housing',      part_no: 'PT-VH-002' },
    'GRD-03': { nominal: 50.015, sigma: 0.016, drift: 0.008, usl: 50.050, lsl: 49.950, part: 'Camshaft Bearing',   part_no: 'PT-CB-003' },
  };

  const readings = [];
  const alerts = [];
  const subscribers = {};  // machine_id -> Set of DemoEventSource
  Object.keys(MACHINES).forEach(m => { subscribers[m] = new Set(); });

  // ── HELPERS ───────────────────────────────────────────────────────────────
  function gauss(mu, sigma) {
    let u1 = 0;
    while (u1 === 0) u1 = Math.random();
    const u2 = Math.random();
    return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  const pad = n => String(n).padStart(2, '0');
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function nowTs() {
    const d = new Date();
    return `${todayStr()}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  function currentShift() {
    const h = new Date().getHours();
    return h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C';
  }
  const round5 = v => Math.round(v * 1e5) / 1e5;

  function calcCpk(vals, usl, lsl) {
    const n = vals.length;
    if (n < 5) return null;
    const mean = vals.reduce((a, b) => a + b, 0) / n;
    const variance = vals.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1);
    const sigma = variance > 0 ? Math.sqrt(variance) : 1e-9;
    const cpk = Math.min((usl - mean) / (3 * sigma), (mean - lsl) / (3 * sigma));
    return Math.round(cpk * 1000) / 1000;
  }

  // ── STORE ─────────────────────────────────────────────────────────────────
  function insertReading(machine_id, value, status, shift, ts) {
    const r = { id: readings.length + 1, machine_id, value, status, shift, reading_date: todayStr(), ts: ts || nowTs() };
    readings.push(r);
    return r;
  }
  function insertAlert(machine_id, severity, message, ts) {
    const a = { id: alerts.length + 1, machine_id, severity, message, acknowledged: 0, ts: ts || nowTs() };
    alerts.push(a);
    return a;
  }
  function getReadings(machine_id, shift, date) {
    return readings
      .filter(r => r.machine_id === machine_id
        && (!shift || shift === 'all' || r.shift === shift)
        && (!date || r.reading_date === date))
      .slice(0, 200);
  }
  function machineSummary(machine_id) {
    const cfg = MACHINES[machine_id];
    const today = readings.filter(r => r.machine_id === machine_id && r.reading_date === todayStr());
    const total = today.length;
    const ng = today.filter(r => r.status === 'ng').length;
    const pass = total - ng;
    const vals = readings.filter(r => r.machine_id === machine_id).slice(-30).map(r => r.value);
    return {
      machine_id, part: cfg.part, part_no: cfg.part_no, total, ng, pass,
      pass_pct: total > 0 ? Math.round(pass / total * 1000) / 10 : 100.0,
      cpk: vals.length >= 5 ? calcCpk(vals, cfg.usl, cfg.lsl) : null,
      usl: cfg.usl, lsl: cfg.lsl, nominal: cfg.nominal,
    };
  }

  // Seed 25 historical readings per machine (like init_db)
  Object.entries(MACHINES).forEach(([mid, cfg]) => {
    const n = 25, shifts = ['A', 'B', 'C'];
    for (let i = 0; i < n; i++) {
      const val = round5(gauss(cfg.nominal + (i / (n - 1)) * cfg.drift, cfg.sigma));
      const status = val > cfg.usl || val < cfg.lsl ? 'ng' : 'pass';
      insertReading(mid, val, status, shifts[i % 3]);
      if (status === 'ng') {
        insertAlert(mid, 'critical', `NG part detected on ${mid}: value=${val.toFixed(5)} (USL=${cfg.usl}, LSL=${cfg.lsl})`);
      }
    }
  });

  // ── SIMULATOR (one reading per machine every 8 s) ─────────────────────────
  let cycle = 0;
  function simulate() {
    Object.entries(MACHINES).forEach(([mid, cfg]) => {
      const val = round5(gauss(cfg.nominal + (cycle % 50) * (cfg.drift / 50), cfg.sigma));
      const status = val > cfg.usl || val < cfg.lsl ? 'ng' : 'pass';
      const reading = insertReading(mid, val, status, currentShift());

      let alert = null;
      if (status === 'ng') {
        alert = insertAlert(mid, 'critical', `NG part on ${mid}: ${val.toFixed(5)}mm (USL=${cfg.usl}, LSL=${cfg.lsl})`);
      }
      const vals = getReadings(mid, null, todayStr()).slice(-30).map(r => r.value);
      const cpk = calcCpk(vals, cfg.usl, cfg.lsl);
      if (cpk !== null && cpk < 1.33) {
        alert = insertAlert(mid, cpk < 1.0 ? 'critical' : 'warning',
          `Cpk=${cpk.toFixed(3)} on ${mid} · ${cpk < 1.0 ? 'Process out of control' : 'Monitor process'}`);
      }
      const payload = { type: 'reading', reading, cpk };
      if (alert) payload.alert = alert;
      const data = JSON.stringify(payload);
      subscribers[mid].forEach(es => es._emit(data));
    });
    cycle++;
  }
  setTimeout(() => { simulate(); setInterval(simulate, 8000); }, 2000);

  // ── API ROUTER ────────────────────────────────────────────────────────────
  function apiPath(url) {
    const u = new URL(url, location.href);
    if (u.origin !== location.origin) return null;
    const i = u.pathname.indexOf('/api/');
    return i === -1 ? null : { path: u.pathname.slice(i), qs: u.searchParams };
  }

  function handle(path, qs, init) {
    switch (path) {
      case '/api/readings': {
        const m = qs.get('machine') || 'GRD-01';
        if (!MACHINES[m]) return [{ error: 'Unknown machine' }, 400];
        return [getReadings(m, qs.get('shift'), qs.get('date') || todayStr())];
      }
      case '/api/machines':
        return [Object.keys(MACHINES).map(machineSummary)];
      case '/api/alerts': {
        const limit = parseInt(qs.get('limit') || '50', 10);
        return [alerts.slice().reverse().slice(0, limit)];
      }
      case '/api/alerts/ack': {
        try {
          const id = parseInt(JSON.parse(init && init.body).id, 10);
          const a = alerts.find(x => x.id === id);
          if (a) a.acknowledged = 1;
          return [{ ok: true }];
        } catch (e) {
          return [{ error: String(e) }, 400];
        }
      }
    }
    return [{ error: 'Not found' }, 404];
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    const api = apiPath(url);
    if (!api) return realFetch(input, init);
    const [body, status = 200] = handle(api.path, api.qs, init);
    return Promise.resolve(new Response(JSON.stringify(body), {
      status, headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }));
  };

  // ── SSE ───────────────────────────────────────────────────────────────────
  const RealEventSource = window.EventSource;
  class DemoEventSource {
    constructor(url) {
      const api = apiPath(url);
      if (!api || api.path !== '/api/stream') return new RealEventSource(url);
      this.url = url;
      this.readyState = 0;
      this.onopen = this.onmessage = this.onerror = null;
      this._listeners = {};
      this._machine = api.qs.get('machine') || 'GRD-01';
      setTimeout(() => {
        if (this.readyState === 2) return;
        if (!subscribers[this._machine]) { this._dispatch('error', new Event('error')); return; }
        this.readyState = 1;
        subscribers[this._machine].add(this);
        this._dispatch('open', new Event('open'));
      }, 0);
    }
    _emit(data) { this._dispatch('message', new MessageEvent('message', { data })); }
    _dispatch(type, evt) {
      const h = this['on' + type];
      if (typeof h === 'function') h.call(this, evt);
      (this._listeners[type] || []).forEach(fn => fn.call(this, evt));
    }
    addEventListener(type, fn) { (this._listeners[type] = this._listeners[type] || []).push(fn); }
    removeEventListener(type, fn) { this._listeners[type] = (this._listeners[type] || []).filter(f => f !== fn); }
    close() {
      this.readyState = 2;
      if (subscribers[this._machine]) subscribers[this._machine].delete(this);
    }
  }
  window.EventSource = DemoEventSource;
})();
