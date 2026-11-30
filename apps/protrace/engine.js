'use strict';
/* Station 240 Verification Cockpit, server-side engine.
   One Engine instance per authenticated session. The browser never receives this file. */

/* crypto not needed in the browser build */

const TAKT = 58, OPR = 'OP-2231';
const MODELS = {
  A: { name: 'Model A · 5-door hatch', bumperBolts: 5, retainers: 0, lampBolts: 2, fascia: 'F-A', labelSpec: '1.2 GL A4 · 0165 R6G TKN' },
  B: { name: 'Model B · compact SUV', bumperBolts: 2, retainers: 4, lampBolts: 2, fascia: 'F-B', labelSpec: '1.2 GLS M5 · G328 SAW YPX' },
  C: { name: 'Model C · EV sedan', bumperBolts: 6, retainers: 0, lampBolts: 2, fascia: 'F-C', labelSpec: 'EV LR AWD · 2B14 CZZ QNM' }
};
const MODEL_SEQ = ['A', 'A', 'B', 'C', 'A', 'B', 'C', 'C'];
const NONCODED = ['Fascia guide rail LH clip', 'Fascia guide rail RH clip', 'Hood latch cable routed'];
const FAILTYPES = { missing: 'Presence', wrong: 'Wrong batch', position: 'Position / count', torque: 'Torque', prev: 'Previous station', ocr: 'Label spec' };
const MSL_H = { '2': 8760, '2a': 672, '3': 168, '4': 72, '5': 48, '5a': 24 };
const PP_ATTR = [['Battery identifier (unique ID, QR)', 1], ['Manufacturer, place and date of manufacture', 1], ['Battery model, category, weight', 1], ['Chemistry and critical raw materials', 1], ['Carbon footprint declaration', 0], ['Recycled content: Co, Li, Ni, Pb', 0], ['Rated capacity, voltage, power', 1], ['Cell and module genealogy', 1], ['Due diligence report reference', 0], ['Dismantling and safety information', 1], ['Test report reference (EOL)', 1], ['State of health (dynamic, from BMS)', 1]];
const STN_DEF = [{ id: '220', name: 'Underbody marriage', ct: 52 }, { id: '230', name: 'Front module fit', ct: 55 }, { id: '240', name: 'Six-part verification', ct: 0 }, { id: '250', name: 'HV harness routing', ct: 54 }, { id: '260', name: 'Pack marriage', ct: 57 }, { id: '270', name: 'EOL HV check', ct: 50 }];

const pad = (n, w) => String(n).padStart(w, '0');
const rnd = (a, b) => a + Math.random() * (b - a);
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
function hash(s){s=String(s);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return ('00000000'+h.toString(16)).slice(-8)+String.fromCharCode(0x2026);}
function nowStr() { const d = new Date(); return pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2); }
function fmtDur(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + 'm ' + pad(s % 60, 2) + 's'; }
function fmtH(h) { if (h <= 0) return '0 h'; if (h < 48) return h.toFixed(1) + ' h'; return Math.round(h / 24) + ' d ' + Math.round(h % 24) + ' h'; }

function partsFor(m) {
  const M = MODELS[m], sfx = m === 'A' ? 'K7' : m === 'B' ? 'N9' : 'GI';
  return [
    { n: 1, kind: 'coded', name: 'Front bumper beam, ' + M.fascia, mat: '86530' + sfx + '000', batch: 'B26-09' + (m === 'A' ? '17' : m === 'B' ? '21' : '19'), scan: 1, vision: 1, torque: 0, parent: 'Front bumper area' },
    { n: 2, kind: 'fastener', name: 'Bumper beam bolts M8 x 25', mat: '11403-08256', batch: 'H-2609-04', count: M.bumperBolts, scan: 0, vision: 1, torque: 1, spec: [22, 18, 26], parent: 'Front bumper area' },
    { n: 3, kind: 'fastener', name: 'Push retainers, fascia to carrier', mat: '86590-2W000', batch: 'R-2608-11', count: M.retainers, scan: 0, vision: 1, torque: 0, parent: 'Front bumper area', optional: M.retainers === 0 },
    { n: 4, kind: 'coded', name: 'Headlamp LH + ' + M.lampBolts + ' bolts', mat: '92101' + sfx + '100', serial: true, scan: 1, vision: 1, torque: 1, spec: [8, 6.5, 9.5], count: M.lampBolts, parent: 'Front bumper area' },
    { n: 5, kind: 'coded', name: 'Headlamp RH + ' + M.lampBolts + ' bolts', mat: '92102' + sfx + '100', serial: true, scan: 1, vision: 1, torque: 1, spec: [8, 6.5, 9.5], count: M.lampBolts, parent: 'Front bumper area' },
    { n: 6, kind: 'label', name: 'ID label, LH sill panel', mat: 'LBL-ID-' + m, batch: 'print', scan: 1, vision: 1, torque: 0, ocr: M.labelSpec, parent: 'LH sill panel' },
    { n: 7, kind: 'label', name: 'VIN label, rear quarter panel', mat: 'LBL-VIN', batch: 'print', scan: 1, vision: 1, torque: 0, parent: 'Rear quarter panel', image: true }
  ].filter(p => !p.optional);
}
const torqueSample = (p, nok) => { const nom = p.spec[0], sd = (p.spec[2] - p.spec[1]) / 11; let v = nom + gauss() * sd; if (nok) v = p.spec[2] + rnd(1.5, 4); return r1(v); };
const geoSample = (p, ng) => (p.count ? (ng ? p.count - 1 : p.count) : r2(gauss() * (p.kind === 'label' ? 0.5 : 0.33)));

class Engine {
  constructor(viewer) {
    this.viewer = viewer || 'viewer';
    this.S = { running: true, speed: 3, mode: 'sim', t: 0, phase: 'idle', phaseT: 0, cur: null, vinSeq: 48217, history: [], holds: [], sapLog: [], bus: [], busN: 0, built: 1234, inject: '', lotSeq: 10001234, notifSeq: 200004411, docSeq: 4900112233, confSeq: 1000556677, sapErr: 0, lat: [], step: 0, idleGap: 1.5 };
    this.WIPSERIES = []; this.trSel = null; this.packSel = null;
    this.initWip(); this.initMsd(); this.initLead(); this.initPacks(); this.initRoute(); this.seed();
    this.last = Date.now(); this.acc = 0;
    this.timer = setInterval(() => this.loop(), 250);
    this.touch();
  }
  touch() { this.lastSeen = Date.now(); }
  destroy() { clearInterval(this.timer); }
  vin() { return 'WAC1P2L2-' + pad(this.S.vinSeq, 8); }

  /* ---------- chassis ---------- */
  newChassis(fault) {
    const S = this.S; S.vinSeq++;
    const m = MODEL_SEQ[S.vinSeq % MODEL_SEQ.length];
    const c = { vin: this.vin(), model: m, order: '1000234571', startT: S.t, checks: [], nc: [], fails: [], firstPass: true, result: null, cycle: 0, torque: {}, lot: null, ud: null, opr: OPR, fault: fault || '', vis: {}, geo: {}, ocr: {}, override: null, parts: partsFor(m), wall: nowStr() };
    c.parts.forEach(p => { let batch = p.serial ? 'SN ' + pad(Math.floor(rnd(100000, 999999)), 6) : p.batch; if (fault === 'wrong' && p.n === 1) batch = 'B26-0902'; c.checks.push({ p, batch, scan: p.scan ? 'pending' : 'na', vision: 'pending', torque: p.torque ? 'pending' : 'na' }); });
    NONCODED.forEach(n => c.nc.push({ name: n, ok: false }));
    return c;
  }
  busMsg(topic, payload) { const S = this.S; S.busN++; S.bus.unshift({ t: nowStr(), topic, p: payload }); if (S.bus.length > 60) S.bus.pop(); }
  sap(txn, obj, payload, opts = {}) {
    const S = this.S;
    const e = { t: nowStr(), txn, obj, payload, status: S.mode === 'mapped' ? 'mapped' : S.mode === 'live' ? 'dark' : 'queued', doc: '', lat: rnd(0.8, 2.4), due: S.t + rnd(0.8, 2.4), fail: !!opts.fail, retries: 0 };
    if (S.mode === 'mapped') e.doc = '(target only)'; if (S.mode === 'live') e.doc = 'queued for replay';
    S.sapLog.unshift(e); if (S.sapLog.length > 80) S.sapLog.pop(); this.busMsg('sap/' + txn.toLowerCase(), obj); return e;
  }
  docNo(txn) { const S = this.S; if (txn === 'CO11N') return 'Conf ' + (S.confSeq++); if (txn === 'MIGO 261') return 'Mat doc ' + (S.docSeq++); if (txn === 'QA11') return 'UD posted'; if (txn === 'QM01') return 'Notif ' + (S.notifSeq++); if (txn === 'QA32') return 'Lot ' + S.lotSeq; return 'OK'; }
  tickSap() {
    const S = this.S;
    S.sapLog.forEach(e => {
      if (e.status === 'queued' && S.t >= e.due) {
        if (e.fail && e.retries === 0) { e.status = 'error'; e.retries = 1; e.due = S.t + 3; S.sapErr++; this.toast('SAP posting error on ' + e.txn + ', retry scheduled', 'ng'); this.busMsg('sap/error', e.txn + ' HTTP 503, retry in 3 s'); }
        else { e.status = 'posted'; e.doc = this.docNo(e.txn); S.lat.push(e.lat + (e.retries ? 3 : 0)); if (S.lat.length > 50) S.lat.shift(); }
      } else if (e.status === 'error' && S.t >= e.due) { e.status = 'posted'; e.doc = this.docNo(e.txn); S.lat.push(e.lat + 3); }
    });
  }
  toast(msg, kind) { this.toasts = this.toasts || []; this.toasts.push({ msg, kind: kind || '', t: Date.now() }); }
  setPhase(ph) { this.S.phase = ph; this.S.phaseT = 0; this.S.step = 0; }
  tick(dt) {
    const S = this.S; S.t += dt; S.phaseT += dt; const c = S.cur;
    if (S.phase === 'idle') { if (S.phaseT >= S.idleGap) this.arrive(); return; }
    if (S.phase === 'held') return;
    if (S.phase === 'gate') {
      if (S.phaseT > 1.2) {
        if (c.fault === 'prev' && !c.prevCleared) { c.gPrev = 'ng'; return this.hold(c, 'prev', 'Station 230 confirmation missing in SAP (CO11N not posted)'); }
        c.gPrev = 'ok'; c.gOrd = 'ok'; this.sap('CO03', 'Order 1000234571 op 0240 read', c.vin); this.busMsg('s240/plc/pallet_present', '1 · ' + c.vin); this.setPhase('scan');
      }
    } else if (S.phase === 'scan') {
      let i = S.step; while (i < c.checks.length && c.checks[i].scan === 'na') i++; S.step = i;
      if (i < c.checks.length) {
        const ck = c.checks[i]; ck.scan = 'wait';
        if (S.phaseT > 1.1) {
          S.phaseT = 0;
          if (c.fault === 'missing' && ck.p.n === 4) { ck.scan = 'ng'; return this.hold(c, 'missing', 'Headlamp LH barcode not read within timeout, presence not confirmed'); }
          if (c.fault === 'wrong' && ck.p.n === 1) { ck.scan = 'ng'; return this.hold(c, 'wrong', 'Bumper beam batch B26-0902 not in BOM for ' + MODELS[c.model].name + ' (expected ' + ck.p.batch + ')'); }
          if (ck.p.kind === 'label' && ck.p.ocr) c.ocr[ck.p.n] = ck.p.ocr;
          ck.scan = 'ok'; this.busMsg('s240/scanner/' + ck.p.n, (ck.p.kind === 'label' ? 'LBL ' : 'MAT ') + ck.p.mat + ' · ' + ck.batch); S.step++;
        }
      } else this.setPhase('vision');
    } else if (S.phase === 'vision') {
      c.checks.forEach(ck => { ck.vision = 'wait'; });
      if (S.phaseT > 2.2) {
        c.checks.forEach(ck => { c.vis[ck.p.n] = r1(rnd(96.2, 99.8)); c.geo[ck.p.n] = geoSample(ck.p); ck.vision = 'ok'; });
        if (c.fault === 'position') { const ckb = c.checks[1]; ckb.vision = 'ng'; c.geo[2] = ckb.p.count - 1; c.vis[2] = r1(rnd(97, 99.5)); this.busMsg('s240/vision/result', 'bumper bolts ' + c.geo[2] + '/' + ckb.p.count + ' COUNT_NG'); return this.hold(c, 'position', 'Bumper beam bolts: ' + c.geo[2] + ' of ' + ckb.p.count + ' present, position ' + ckb.p.count + ' empty, model ' + c.model); }
        if (c.fault === 'ocr') { const ckl = c.checks.find(x => x.p.n === 6); ckl.vision = 'ng'; c.ocr[6] = MODELS[c.model === 'A' ? 'B' : 'A'].labelSpec; this.busMsg('s240/vision/ocr', 'ID label spec mismatch'); return this.hold(c, 'ocr', 'ID label reads "' + c.ocr[6] + '", order requires "' + MODELS[c.model].labelSpec + '"'); }
        this.busMsg('s240/vision/result', c.checks.length + '/' + c.checks.length + ' PRESENT_OK · counts OK · label position OK'); this.setPhase('torque');
      }
    } else if (S.phase === 'torque') {
      const parts = c.checks.filter(ck => ck.p.torque); const j = S.step;
      if (j < parts.length) {
        const ck3 = parts[j]; ck3.torque = 'wait';
        if (S.phaseT > 1.6) {
          S.phaseT = 0; const nok = c.fault === 'torque' && ck3.p.n === 2; const vals = [];
          for (let b = 0; b < ck3.p.count; b++) vals.push(torqueSample(ck3.p, nok && b === 1));
          c.torque[ck3.p.n] = vals; this.busMsg('s240/torque/' + ck3.p.n, vals.join(' / ') + ' Nm');
          if (nok) { ck3.torque = 'ng'; return this.hold(c, 'torque', 'Bumper beam bolt 2 torque ' + vals[1] + ' Nm above USL ' + ck3.p.spec[2] + ' Nm'); }
          ck3.torque = 'ok'; S.step++;
        }
      } else this.setPhase('noncoded');
    } else if (S.phase === 'noncoded') {
      const k = S.step; if (k < c.nc.length) { if (S.phaseT > 0.5) { S.phaseT = 0; c.nc[k].ok = true; S.step++; } } else this.setPhase('release');
    } else if (S.phase === 'release') { if (S.phaseT > 0.8) this.release(c, false); }
  }
  arrive() { const S = this.S; const f = S.inject; S.inject = ''; S.cur = this.newChassis(f); this.busMsg('s240/conveyor/arrive', S.cur.vin); if (f === 'sap') S.cur.sapFail = true; this.setPhase('gate'); }
  hold(c, type, detail) {
    const S = this.S; c.firstPass = false; const pm = detail.match(/(?:Part |bolts:|Headlamp LH|Bumper beam batch|ID label)/);
    c.fails.push({ type, detail, part: type === 'torque' ? 2 : type === 'position' ? 2 : type === 'wrong' ? 1 : type === 'ocr' ? 6 : type === 'missing' ? 4 : 0 });
    S.phase = 'held'; const h = { c, type, detail, since: S.t, status: 'held', notif: this.sap('QM01', 'Q-notification F2 · ' + FAILTYPES[type], c.vin) };
    S.holds.push(h); this.busMsg('s240/plc/interlock', 'HOLD · ' + FAILTYPES[type]); this.toast('Andon: ' + c.vin + ' held, ' + FAILTYPES[type], 'ng');
  }
  rework() {
    const S = this.S, c = S.cur; if (S.phase !== 'held') return;
    const h = S.holds.find(x => x.c === c && x.status === 'held'); if (h) { h.status = 'cleared'; h.clearedAt = S.t; h.by = OPR; }
    c.fault = ''; c.prevCleared = true;
    c.checks.forEach(ck => { ck.scan = ck.p.scan ? 'pending' : 'na'; ck.vision = 'pending'; ck.torque = ck.p.torque ? 'pending' : 'na'; });
    c.nc.forEach(n => { n.ok = false; }); this.busMsg('s240/hmi/rework_done', c.vin); this.setPhase('gate');
  }
  override(reason, badge) {
    const S = this.S, c = S.cur; if (S.phase !== 'held') return;
    const h = S.holds.find(x => x.c === c && x.status === 'held'); if (h) { h.status = 'override'; h.clearedAt = S.t; h.by = badge; h.reason = reason; }
    c.override = { reason, by: badge };
    c.checks.forEach(ck => { if (ck.scan !== 'na') ck.scan = 'ok'; ck.vision = 'ok'; if (ck.torque !== 'na') ck.torque = 'ok'; if (ck.p.torque && !c.torque[ck.p.n]) { const v = []; for (let b = 0; b < ck.p.count; b++) v.push(torqueSample(ck.p)); c.torque[ck.p.n] = v; } if (c.geo[ck.p.n] == null) c.geo[ck.p.n] = geoSample(ck.p); });
    c.nc.forEach(n => { n.ok = true; }); this.busMsg('s240/hmi/override', reason + ' by ' + badge); this.release(c, true); this.toast('Override recorded and written to as-built record', 'ok');
  }
  release(c, ovr) {
    const S = this.S; c.cycle = r1(S.t - c.startT); c.result = ovr ? 'override' : c.firstPass ? 'pass' : 'rework';
    c.lot = S.lotSeq++; c.ud = ovr ? 'A (deviation)' : 'A'; S.built++; c.wall = nowStr();
    this.sap('CO11N', 'Confirmation op 0240 · ' + c.vin, 'yield 1', { fail: c.sapFail }); this.sap('MIGO 261', 'Goods issue 6 components', c.vin); this.sap('QA32', 'Inspection lot ' + c.lot + ' · 6 characteristics', c.vin); this.sap('QA11', 'Usage decision ' + c.ud, c.vin);
    this.busMsg('s240/plc/interlock', 'RELEASE · to Station 250'); S.history.unshift(c); if (S.history.length > 400) S.history.pop();
    S.cur = null; this.setPhase('idle'); S.idleGap = rnd(2, 4); this.releasedFlag = 2;
  }
  seed() {
    const S = this.S, n = 46;
    for (let i = 0; i < n; i++) {
      let f = ''; const r = Math.random(); if (r < 0.015) f = 'torque'; else if (r < 0.025) f = 'position'; else if (r < 0.032) f = 'wrong'; else if (r < 0.037) f = 'missing'; else if (r < 0.042) f = 'ocr';
      const c = this.newChassis(f); c.startT = -(n - i) * 62;
      c.checks.forEach(ck => { if (ck.scan !== 'na') ck.scan = 'ok'; ck.vision = 'ok'; if (ck.p.torque) { ck.torque = 'ok'; const v = []; for (let b = 0; b < ck.p.count; b++) v.push(torqueSample(ck.p)); c.torque[ck.p.n] = v; } c.vis[ck.p.n] = r1(rnd(96.2, 99.8)); c.geo[ck.p.n] = geoSample(ck.p); if (ck.p.ocr) c.ocr[ck.p.n] = ck.p.ocr; });
      c.nc.forEach(x => { x.ok = true; });
      if (f) { c.firstPass = false; const part = f === 'torque' ? 2 : f === 'position' ? 2 : f === 'wrong' ? 1 : f === 'ocr' ? 6 : 4; c.fails.push({ type: f, detail: FAILTYPES[f] + ' on item ' + part, part }); const h = { c, type: f, detail: FAILTYPES[f], since: c.startT, status: i % 3 === 0 ? 'override' : 'cleared', clearedAt: c.startT + rnd(90, 300), by: i % 3 === 0 ? 'SUP-1187' : OPR, reason: i % 3 === 0 ? 'OVR-02' : null }; S.holds.push(h); if (h.status === 'override') c.override = { reason: 'OVR-02', by: 'SUP-1187' }; }
      c.result = c.override ? 'override' : c.firstPass ? 'pass' : 'rework'; c.cycle = r1(c.firstPass ? rnd(21, 27) : rnd(120, 330)); c.lot = S.lotSeq++; c.ud = c.override ? 'A (deviation)' : 'A';
      const d = new Date(Date.now() - (n - i) * 62000); c.wall = pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2);
      S.history.unshift(c);
    }
    S.built = 1234;
  }

  /* ---------- metrics ---------- */
  metrics() {
    const S = this.S, h = S.history, n = h.length, fp = h.filter(c => c.firstPass).length;
    const cleared = S.holds.filter(x => x.clearedAt != null);
    return { n, fpy: n ? fp / n * 100 : 0, ppm: n ? Math.round((n - fp) / n * 1e6) : 0, ovr: h.filter(c => c.override).length, takt: n ? h.filter(c => c.cycle <= TAKT).length / n * 100 : 0, mttc: cleared.length ? cleared.reduce((a, x) => a + (x.clearedAt - x.since), 0) / cleared.length : 0, heldNow: S.holds.filter(x => x.status === 'held').length, holds: S.holds.length, copq: (n - fp) * 18500 };
  }
  spcData() {
    const pts = this.S.history.slice(0, 25).reverse().map(c => { let v = (c.torque[2] || [22, 22]).slice(0, 6); if (v.length < 2) v = [22, 22]; const m = v.reduce((a, b) => a + b, 0) / v.length; return { x: r2(m), r: r2(Math.max(...v) - Math.min(...v)), vin: c.vin }; });
    if (!pts.length) return null;
    const xbar = pts.reduce((a, p) => a + p.x, 0) / pts.length, rbar = pts.reduce((a, p) => a + p.r, 0) / pts.length, A2 = 0.729, d2 = 2.059, D4 = 2.282, sig = rbar / d2 || 0.01, usl = 26, lsl = 18;
    return { pts, xbar: r2(xbar), rbar: r2(rbar), ucl: r2(xbar + A2 * rbar), lcl: r2(xbar - A2 * rbar), uclR: r2(D4 * rbar), cpk: r2(Math.min((usl - xbar) / (3 * sig), (xbar - lsl) / (3 * sig))), usl, lsl };
  }
  pareto() { const counts = {}; this.S.history.forEach(c => c.fails.forEach(f => { counts[f.type] = (counts[f.type] || 0) + 1; })); return Object.keys(counts).map(k => ({ k, label: FAILTYPES[k], v: counts[k] })).sort((a, b) => b.v - a.v); }

  /* ---------- WIP ---------- */
  initWip() {
    this.STN = STN_DEF.map(s => ({ ...s, apt: rnd(2400, 2900), adot: rnd(20, 90), blt: rnd(0, 120), stt: rnd(0, 90), busy: Math.random() < .8, p95: s.ct ? s.ct + rnd(2, 8) : 0, pbt: 3000 }));
    this.BUF = []; for (let b = 0; b < this.STN.length - 1; b++) this.BUF.push({ units: 2 + Math.floor(Math.random() * 3), min: 1, max: 5, age: rnd(30, 200) });
  }
  tickWip(dt) {
    const S = this.S, STN = this.STN, BUF = this.BUF;
    STN.forEach((st, i) => {
      st.pbt += dt;
      if (i === 2) { const run = S.phase !== 'idle'; st.busy = run; if (S.phase === 'held') st.adot += dt; else if (run) st.apt += dt; else st.stt += dt; return; }
      const inb = i > 0 ? BUF[i - 1] : null, outb = i < BUF.length ? BUF[i] : null, starved = inb && inb.units === 0, blocked = outb && outb.units >= outb.max;
      if (starved) st.stt += dt; else if (blocked) st.blt += dt; else st.apt += dt; st.busy = !starved && !blocked;
      if (st.busy && Math.random() < dt / st.ct * (1 + gauss() * 0.08)) { if (inb) inb.units = Math.max(0, inb.units - 1); if (outb) outb.units = Math.min(outb.max + 1, outb.units + 1); }
    });
    if (S.phase === 'release' && S.phaseT < 0.3 && BUF[2].units < BUF[2].max + 1) BUF[2].units++;
    if (S.phase === 'gate' && S.phaseT < 0.3 && BUF[1].units > 0) BUF[1].units--;
    BUF.forEach(bf => { bf.age = bf.units ? bf.age + dt * (bf.units > bf.max ? 1.5 : 0.6) : 0; });
    STN[2].p95 = S.history.length ? S.history.slice(0, 20).map(c => c.cycle).sort((a, b) => a - b)[Math.min(18, S.history.length - 1)] : 0;
  }

  /* ---------- MSD ---------- */
  initMsd() {
    this.reelSeq = 7315500; this.REELS = []; this.FEED = []; this.feedErr = 0;
    [['BGA 256, BMS MCU', '3', 120, 'SMT-2 slot 14'], ['QFN 48, gate driver', '3', 40, 'SMT-2 slot 21'], ['SOIC 16, CAN transceiver', '2a', 300, 'SMT-1 slot 06'], ['LQFP 100, inverter MCU', '4', 66, 'SMT-2 slot 09'], ['PLCC LED, status', '5a', 6, 'Kitting'], ['DFN 8, isolator', '4', 12, 'Dry cabinet'], ['BGA 144, memory', '3', 150, 'Dry cabinet'], ['QFN 32, current sense', '5', 20, 'SMT-1 slot 18'], ['TQFP 64, OBC controller', '3', 96, 'SMT-2 slot 27'], ['SO-8, MOSFET driver', '4', 70, 'SMT-2 slot 31']].forEach(r => this.REELS.push(this.mkReel(...r)));
    this.feedMsg('Reel SUD6047315501 verified on SMT-2 slot 14 · MAT matches feeder setup'); this.feedMsg('Splice SUD6047315512 to SUD6047315525, both IDs linked to job BMS-2609-B'); this.feedMsg('Reel SUD6047315519 rejected on SMT-1 slot 18: SnPb finish on lead-free line', 'ng');
  }
  mkReel(part, msl, opened, loc) { this.reelSeq++; return { id: 'SUD604' + this.reelSeq, part, msl, opened, loc, paused: loc === 'Dry cabinet', bake: null, loaded: loc.indexOf('SMT') === 0 }; }
  feedMsg(m, kind) { this.FEED.unshift({ t: nowStr(), m, k: kind || 'ok' }); if (this.FEED.length > 30) this.FEED.pop(); if (kind === 'ng') this.feedErr++; }
  remainH(r) { return MSL_H[r.msl] - r.opened; }
  tickMsd(dt) { const hrs = dt / 3600 * 60; this.REELS.forEach(r => { if (!r.paused && !r.bake) r.opened += hrs; if (r.bake) { r.bake.left -= hrs; if (r.bake.left <= 0) { r.bake = null; r.opened = 0; r.loc = 'Kitting'; r.paused = false; this.feedMsg('Bake complete ' + r.id + ', floor life reset'); } } }); }
  reelAct(id, act) {
    const r = this.REELS.find(x => x.id === id); if (!r) return;
    if (act === 'bake') { const thick = /BGA|LQFP|TQFP/.test(r.part); r.bake = { regime: thick ? '125 C, 24 h' : '90 C / 5 % RH, 48 h', left: thick ? 24 : 48 }; r.loc = 'Bake oven'; r.loaded = false; this.feedMsg('Reel ' + r.id + ' sent to bake, ' + r.bake.regime); this.toast('Reel ' + r.id.slice(-4) + ' to bake queue', 'ok'); }
    else if (act === 'dry') { r.paused = true; r.loc = 'Dry cabinet'; this.feedMsg('Reel ' + r.id + ' placed in dry cabinet, floor life paused'); }
  }
  msdOpen() { const r = this.mkReel('BGA 256, BMS MCU', '3', 0, 'Kitting'); r.loaded = false; this.REELS.unshift(r); this.feedMsg('Bag opened ' + r.id + ', MSL 3, HIC card checked, 168 h floor life started'); this.busMsg('pcba/msd/bag_open', r.id + ' MSL 3'); }
  msdExpire() { const r = this.REELS.find(x => !x.paused && !x.bake && x.loaded); if (!r) return; r.opened = MSL_H[r.msl] + 1; this.feedMsg('Reel ' + r.id + ' floor life expired on ' + r.loc + ': feeder interlock, line stop, reel to bake', 'ng'); this.busMsg('pcba/msd/expired', r.id + ' on ' + r.loc); this.toast('MSD expiry: ' + r.id.slice(-4) + ' blocked at feeder', 'ng'); }

  /* ---------- lead, packs ---------- */
  initLead() {
    this.SEG = [{ line: 'SMT-1', proc: 'Lead-free', paste: 'SAC305', pot: 'SN100C, Pb 42 ppm', stencil: 'Green tag set A', rework: 'RW-1 lead-free', mark: 'e1 / e4 only', ok: true }, { line: 'SMT-2', proc: 'Leaded, exemption', paste: 'Sn63Pb37', pot: 'Sn63Pb37', stencil: 'Red tag set B', rework: 'RW-2 leaded', mark: 'SnPb marked', ok: true }, { line: 'Selective solder', proc: 'Lead-free', paste: 'SAC305 wire', pot: 'SAC305, Pb 61 ppm', stencil: 'n/a', rework: 'RW-1', mark: 'e1', ok: true }];
    this.XRF = [['SMT-1 pot sample', '42 ppm Pb'], ['SMT-1 board 2609-B-0114', 'below LOD'], ['Selective pot sample', '61 ppm Pb'], ['SMT-1 stencil A3', 'below LOD']];
    this.EXEMPT = [['7(a)', 'High melting temperature lead solder, 85 % Pb or more', 'Power module die attach, 3 parts', 'Under review, EU', 'warn'], ['7(c)-I', 'Lead in glass or ceramic of electrical components', 'MLCC, 12 parts', 'Valid', 'ok'], ['6(c)', 'Copper alloy up to 4 % lead', 'Busbar terminals, 2 parts', 'Valid', 'ok'], ['15', 'Lead in solders for flip-chip packages', 'BMS MCU BGA, 1 part', 'Expires within 12 months', 'warn']];
  }
  initPacks() { this.packSeq = 2260918; this.PACKS = []; for (let i = 0; i < 18; i++) this.PACKS.push(this.mkPack()); }
  mkPack() {
    this.packSeq++; let spread = r1(rnd(4, 11)), ins = Math.round(rnd(420, 980)), leak = Math.round(rnd(0.11, 0.42) * 1000) / 1000; const r = Math.random(); const fail = r < 0.03 ? 'leak' : r < 0.05 ? 'hipot' : r < 0.07 ? 'spread' : '';
    if (fail === 'leak') leak = Math.round(rnd(0.6, 1.2) * 1000) / 1000; if (fail === 'hipot') ins = Math.round(rnd(60, 140)); if (fail === 'spread') spread = r1(rnd(14, 22));
    return { id: 'PK-' + this.packSeq, cells: 96, spread, ir: r2(rnd(0.21, 0.29)), leakmA: leak, ins, hvil: true, leak: Math.round(rnd(3, 14)), fw: '2.4.1', fail, pp: PP_ATTR.map(a => a[1] ? 1 : (Math.random() < 0.3 ? 1 : 0)), t: nowStr() };
  }
  tickPack() { if (Math.random() < 0.004) { const p = this.mkPack(); this.PACKS.unshift(p); if (this.PACKS.length > 40) this.PACKS.pop(); this.busMsg('pack/eol/result', p.id + (p.fail ? ' NG ' + p.fail : ' PASS')); } }

  /* ---------- loop ---------- */
  loop() {
    const now = Date.now(), real = (now - this.last) / 1000; this.last = now; const S = this.S;
    if (S.running || S.phase === 'held') { const dt = real * S.speed; this.tick(dt); this.tickSap(); this.tickWip(dt); this.tickMsd(dt); this.tickPack(); this.tickRoute(dt); }
    this.acc += real; if (this.acc > 1) { this.acc = 0; this.WIPSERIES.push(this.BUF.reduce((a, b) => a + b.units, 0)); if (this.WIPSERIES.length > 300) this.WIPSERIES.shift(); if (this.releasedFlag > 0) this.releasedFlag--; if (Math.random() < 0.15) { this.zoneJitter = (this.zoneJitter || 0) + 1; } }
  }

  /* ---------- sub-assembly route interlock (thermal module line SA-3) ---------- */
  initRoute() {
    const st = (id, step, name, kind, extra) => Object.assign({ id, step, name, kind }, extra || {});
    this.RT_ORDER = ['010', '020', '030R', '030L', '040', '050', '060', '070', '080', '090', '100'];
    this.RT_STN = [
      st('010', '010', 'Vacuum cleaning', 'clean'),
      st('020', '020', 'Collar assembly', 'press', { child: 'collar' }),
      st('030R', '030R', 'Hot nut insertion RH', 'nut', { child: 'nutsR' }),
      st('030L', '030L', 'Hot nut insertion LH', 'nut', { child: 'nutsL' }),
      st('040', '040', 'Pressure switch torque LH', 'torque', { child: 'sensorL', spec: [4.5, 3.8, 5.2], n: 1 }),
      st('050', '050', 'Pressure switch torque RH', 'torque', { child: 'sensorR', spec: [4.5, 3.8, 5.2], n: 1 }),
      st('060', '060', 'Upper cover torque assembly', 'torque', { child: 'cover', spec: [6.0, 5.2, 6.8], n: 6 }),
      st('070', '070', 'Chiller torque assembly', 'torque', { child: 'chiller', spec: [9.0, 8.0, 10.0], n: 4 }),
      st('080', '080', 'Pressure drop test', 'pdrop'),
      st('090R', '090', 'Leak test, RH nest', 'leak'),
      st('090L', '090', 'Leak test, LH nest', 'leak'),
      st('100', '100', 'Final vacuum clean', 'clean')
    ];
    this.RT_LEAK_LIM = [1.0, 0.5, 3.0, 1.5, 0.8];
    const pmDue = { '010': 212, '020': 96, '030R': 44, '030L': 44, '040': 130, '050': 130, '060': 18, '070': -2, '080': 60, '090R': 150, '090L': 150, '100': 212 };
    this.rt = { seq: 400, acc: 0, beat: 22, pos: new Array(this.RT_ORDER.length).fill(null), parts: new Map(), ng: [], fi: null, fiLog: [], panel: {}, bypass: null, bypassLog: [], armed: '', halted: '', okCnt: 0, okSinceConf: 0, fiCnt: 0, notDone: 0, ngCnt: 0, blocked: 0, review: 0, dup: 0,
      py: Object.fromEntries(this.RT_STN.map(s => [s.id, { ok: true, at: '06:0' + (1 + (s.id.charCodeAt(1) % 8)), by: 'OP-2231', pm: pmDue[s.id] }])) };
    for (let k = 0; k < 14; k++) this.rtAdvance(true);
  }
  rtNewPart() {
    const R = this.rt; R.seq++; const bc = 'TM3-26273-' + pad(R.seq, 5);
    const lot = (p, b) => p + ' lot B26-' + pad(b, 4);
    const p = { bc, seq: R.seq, nest: R.seq % 2 ? 'R' : 'L', route: {}, state: 'wip', born: nowStr(), skip: '',
      child: { housing: lot('HSG', 1004), collar: lot('CLR', 998), nutsR: lot('NUT', 971), nutsL: lot('NUT', 971), sensorL: 'PS ' + pad(Math.floor(rnd(100000, 999999)), 6), sensorR: 'PS ' + pad(Math.floor(rnd(100000, 999999)), 6), cover: lot('CVR', 1011), chiller: 'CHL ' + pad(Math.floor(rnd(100000, 999999)), 6) } };
    R.parts.set(bc, p); if (R.parts.size > 260) R.parts.delete(R.parts.keys().next().value);
    return p;
  }
  rtStation(step, nest) { return this.RT_STN.find(s => s.step === step && (step !== '090' || s.id === '090' + nest)); }
  rtValues(s, p, fail) {
    if (s.kind === 'clean') return { txt: 'vacuum ' + r2(-rnd(0.55, 0.68)) + ' bar · ' + r1(rnd(5.6, 6.4)) + ' s' };
    if (s.kind === 'press') return { txt: 'press ' + r2(rnd(1.72, 1.9)) + ' kN · depth ' + r2(rnd(11.95, 12.05)) + ' mm' };
    if (s.kind === 'nut') return { txt: '4 nuts · ' + Math.round(rnd(238, 248)) + ' °C · flush ' + r2(rnd(-0.05, 0.05)) + ' mm' };
    if (s.kind === 'torque') { const t = []; for (let i = 0; i < s.n; i++) t.push(r2(s.spec[0] + gauss() * (s.spec[2] - s.spec[1]) / 12)); return { tq: t, txt: t.join(' / ') + ' Nm (' + s.spec[1] + ' to ' + s.spec[2] + ')' }; }
    if (s.kind === 'pdrop') return { cells: [r2(rnd(24.8, 25.3)).toFixed(3) + ' l/min', r2(rnd(20.0, 20.5)).toFixed(3) + ' l/min', Math.round(rnd(360, 420)) + ' Pa', Math.round(rnd(510, 590)) + ' Pa', '--'], lims: ['25 set', '20 set', '≤ 450 Pa', '≤ 650 Pa', 'spare'] };
    if (s.kind === 'leak') { const base = [0.26, 0.022, 1.6, 0.56, 0.15]; const v = base.map((b, i) => Math.max(0.004, b * (1 + gauss() * 0.12))); if (fail) v[2] = this.RT_LEAK_LIM[2] + rnd(0.4, 1.2); return { leak: v.map(x => +x.toFixed(3)), cells: v.map(x => x.toFixed(3) + ' cm³/min'), lims: this.RT_LEAK_LIM.map(x => '≤ ' + x) }; }
    return {};
  }
  rtProcess(i) {
    const R = this.rt, p = R.pos[i]; if (!p) return; const step = this.RT_ORDER[i], s = this.rtStation(step, p.nest);
    if (p.skip === step) { this.busMsg('sa3/' + step + '/skip', p.bc + ' carried past Op ' + step); return; }
    let prev = 'pass';
    if (i > 0) { const r = p.route[this.RT_ORDER[i - 1]]; prev = r && (r.res === 'pass' || r.res === 'bypass') ? 'pass' : 'fail'; }
    if (prev === 'fail') {
      R.panel[s.id] = { bc: p.bc, prev: 'fail', comp: null, note: 'Previous station not done · part rejected', t: nowStr() };
      this.rtReject(p, 'Op ' + this.RT_ORDER[i - 1] + ' not done, stopped at Op ' + step, i); R.blocked++;
      this.toast('SA-3 Op ' + step + ': ' + p.bc + ' previous station not done, part rejected', 'ng'); return;
    }
    if (R.bypass && R.bypass.step === step) {
      p.route[step] = { res: 'bypass', t: nowStr(), nest: p.nest, by: R.bypass.badge };
      R.panel[s.id] = { bc: p.bc, prev, comp: 'bypass', note: 'BYPASS ' + R.bypass.reason + ' · ' + R.bypass.badge, t: nowStr() };
      R.bypass.left--; this.busMsg('sa3/' + step + '/bypass', p.bc);
      if (R.bypass.left <= 0) { R.bypassLog.unshift({ t: nowStr(), m: 'Bypass on Op ' + step + ' expired after 5 parts' }); R.bypass = null; }
      return;
    }
    let fail = false;
    if (R.armed === 'leak' && s.kind === 'leak') { fail = true; R.armed = ''; }
    if (R.armed === 'skipMid' && step === '040') { p.skip = '050'; R.armed = ''; }
    if (R.armed === 'carry' && step === '080') { p.skip = '100'; R.armed = ''; }
    const v = this.rtValues(s, p, fail);
    const rec = Object.assign({ res: fail ? 'fail' : 'pass', t: nowStr(), nest: p.nest }, v);
    if (s.kind === 'leak' && !fail) rec.mark = '88410-TM3 26273 ' + pad(p.seq, 5) + ' ' + p.nest;
    p.route[step] = rec;
    R.panel[s.id] = { bc: p.bc, prev, comp: rec.res, vals: v, mark: rec.mark || '', note: fail ? 'Leak above limit on circuit 3 · part to NG rack' : '', t: nowStr() };
    this.busMsg('sa3/' + step + '/' + rec.res, p.bc);
    if (fail) { this.rtReject(p, 'Leak test NG, circuit 3 ' + v.cells[2], i); R.ngCnt++; this.sap('QM01', 'Q-notification F2 · SA-3 leak NG ' + p.bc, 'leak'); this.toast('SA-3 leak test NG: ' + p.bc, 'ng'); }
  }
  rtReject(p, why, i) { const R = this.rt; p.state = 'rejected'; p.why = why; R.ng.unshift({ bc: p.bc, why, t: nowStr() }); if (R.ng.length > 14) R.ng.pop(); if (i != null) R.pos[i] = null; }
  rtEval(p) {
    const miss = [], fails = [], byp = [];
    this.RT_ORDER.forEach(st => { const r = p.route[st]; if (!r) miss.push(st); else if (r.res === 'fail') fails.push(st); else if (r.res === 'bypass') byp.push(st); });
    const last = p.route['100'];
    const prev = last && last.res !== 'fail' ? 'pass' : 'fail', comp = fails.length ? 'fail' : 'pass';
    let res, title, detail;
    if (miss.length) { res = 'notdone'; title = 'PREVIOUS STATION NOT DONE'; detail = 'Missing: Op ' + miss.join(', Op ') + (fails.length ? ' · Failed: Op ' + fails.join(', Op ') : ''); }
    else if (fails.length) { res = 'ng'; title = 'COMPONENT NG'; detail = 'Failed at Op ' + fails.join(', Op '); }
    else if (byp.length) { res = 'review'; title = 'BYPASS · HOLD FOR 100 % RE-CHECK'; detail = 'Bypassed at Op ' + byp.join(', Op '); }
    else { res = 'ok'; title = 'FINAL INSPECTION OK'; detail = 'All ' + this.RT_ORDER.length + ' operations passed in sequence'; }
    return { res, title, detail, prev, comp, route: this.RT_ORDER.map(st => ({ op: st, name: this.rtStation(st, (p.route[st] && p.route[st].nest) || p.nest).name.replace(/, [RL]H nest/, ''), res: p.route[st] ? p.route[st].res : 'missing', t: p.route[st] ? p.route[st].t : '' })) };
  }
  rtFinal(p, source) {
    const R = this.rt; let e;
    if (!p) { e = { res: 'unknown', title: 'UNKNOWN BARCODE', detail: 'No route record for this barcode on SA-3', prev: 'fail', comp: 'fail', route: [] }; }
    else if (p.state === 'ok' && source === 'scan') { e = Object.assign(this.rtEval(p), { res: 'dup', title: 'DUPLICATE SCAN', detail: 'Already passed final inspection at ' + p.fiAt + ' · label not reprinted' }); R.dup++; }
    else if (p.state === 'wip' && source === 'scan') { const at = R.pos.indexOf(p); e = Object.assign(this.rtEval(p), { res: 'notdone', title: 'PREVIOUS STATION NOT DONE', detail: 'Part still in process at Op ' + this.RT_ORDER[at] }); e.prev = 'fail'; R.notDone++; }
    else {
      e = this.rtEval(p);
      if (e.res === 'ok') { p.state = 'ok'; p.fiAt = nowStr(); R.okCnt++; R.okSinceConf++; if (R.okSinceConf >= 10) { R.okSinceConf = 0; this.sap('CO11N', 'SA-3 thermal module, 10 pcs confirmed, backflush 261', 'collective'); } }
      else { if (e.res === 'notdone') R.notDone++; if (e.res === 'review') { R.review++; p.state = 'review'; } if (p.state === 'wip') this.rtReject(p, e.detail + ' · caught at final inspection'); else if (p.state === 'rejected' && source === 'scan' && p.why.indexOf('re-presented') < 0) p.why = p.why + ' · re-presented at final inspection'; if (e.res === 'notdone' && source === 'auto') this.toast('SA-3 final inspection: ' + p.bc + ' previous station not done', 'ng'); }
    }
    e.bc = p ? p.bc : String(source === 'scan' ? this.rtLastScan : ''); e.t = nowStr(); e.src = source; R.fiCnt++;
    if (source === 'scan' || e.res !== 'ok') { R.fi = e; R.fiHold = 3; } else if (R.fiHold > 0) R.fiHold--; else R.fi = e;
    R.fiLog.unshift({ t: e.t, bc: e.bc, res: e.res, title: e.title, detail: e.detail, src: source }); if (R.fiLog.length > 40) R.fiLog.pop();
    this.busMsg('sa3/fi/' + e.res, e.bc);
  }
  rtLockedStation() { const R = this.rt; const s = this.RT_STN.find(x => !R.py[x.id].ok); return s ? s.id : ''; }
  rtAdvance(seed) {
    const R = this.rt; const lk = this.rtLockedStation();
    if (lk && !seed) { R.halted = 'Line stopped: Op ' + lk + ' poka-yoke masters not verified for this shift'; return; }
    R.halted = '';
    const last = R.pos[R.pos.length - 1]; if (last) this.rtFinal(last, 'auto');
    for (let i = R.pos.length - 1; i > 0; i--) R.pos[i] = R.pos[i - 1];
    R.pos[0] = this.rtNewPart();
    for (let i = 0; i < R.pos.length; i++) this.rtProcess(i);
  }
  tickRoute(dt) { const R = this.rt; R.acc += dt; while (R.acc >= R.beat) { R.acc -= R.beat; this.rtAdvance(false); } const lk = this.rtLockedStation(); R.halted = lk ? 'Line stopped: Op ' + lk + ' poka-yoke masters not verified for this shift' : ''; }
  rtAction(a) {
    const R = this.rt;
    if (a.type === 'rtFault') { R.armed = ['leak', 'skipMid', 'carry'].includes(a.value) ? a.value : ''; if (R.armed) this.toast('SA-3 fault armed: ' + ({ leak: 'leak test NG', skipMid: 'skip Op 050', carry: 'skip Op 100' })[R.armed]); }
    if (a.type === 'rtScan') { const bc = String(a.bc || '').trim().toUpperCase().slice(0, 40); this.rtLastScan = bc; this.rtFinal(R.parts.get(bc) || null, 'scan'); }
    if (a.type === 'rtBypass') { const s = this.RT_STN.find(x => x.id === a.stn); if (s && !R.bypass) { R.bypass = { step: s.step, stn: s.id, reason: String(a.reason || 'BYP-01').slice(0, 40), badge: String(a.badge || 'SUP-0000').slice(0, 12), left: 5, since: nowStr() }; R.bypassLog.unshift({ t: nowStr(), m: 'Bypass ON at Op ' + s.step + ' · ' + R.bypass.reason + ' · ' + R.bypass.badge + ' · next 5 parts flagged' }); this.toast('Bypass active on Op ' + s.step + ', next 5 parts flagged for re-check', 'warn'); } }
    if (a.type === 'rtBypassOff') { if (R.bypass) { R.bypassLog.unshift({ t: nowStr(), m: 'Bypass OFF at Op ' + R.bypass.step + ', ended by supervisor' }); R.bypass = null; } }
    if (a.type === 'rtShift') { this.RT_STN.forEach(s => { R.py[s.id].ok = false; R.py[s.id].at = ''; R.py[s.id].by = ''; }); this.toast('New shift: poka-yoke master checks required before SA-3 can run', 'warn'); }
    if (a.type === 'rtPy') { const ids = a.id === 'all' ? this.RT_STN.map(s => s.id) : [a.id]; ids.forEach(id => { if (R.py[id]) { R.py[id].ok = true; R.py[id].at = nowStr(); R.py[id].by = 'OP-2231'; this.busMsg('sa3/' + id + '/pokayoke', 'OK master accepted, NG master rejected'); } }); }
  }
  rtPartView(bc) {
    const p = this.rt.parts.get(String(bc || '').toUpperCase()); if (!p) return null; const e = this.rtEval(p);
    const childName = { housing: 'Housing', collar: 'Collar', nutsR: 'Hot nuts RH (4)', nutsL: 'Hot nuts LH (4)', sensorL: 'Pressure switch LH', sensorR: 'Pressure switch RH', cover: 'Upper cover', chiller: 'Chiller' };
    const rows = [['Barcode', 'Op', 'Operation', 'Result', 'Time', 'Values', 'Child part', 'Lot or serial']].concat(this.RT_ORDER.map(st => { const r = p.route[st], s = this.rtStation(st, (r && r.nest) || p.nest); return [p.bc, st, s.name, r ? r.res : 'missing', r ? r.t : '', r ? (r.txt || (r.cells ? r.cells.join(' | ') : '')) + (r.mark ? ' · mark ' + r.mark : '') : '', s.child ? childName[s.child] : (st === '010' ? 'Housing' : ''), s.child ? p.child[s.child] : (st === '010' ? p.child.housing : '')]; }));
    const tree = [{ l: 1, t: '<b>' + p.bc + '</b> · ' + (p.state === 'ok' ? 'final inspection OK at ' + p.fiAt : p.state === 'rejected' ? 'rejected: ' + p.why : p.state === 'review' ? 'bypass review' : 'in process') }]
      .concat(this.RT_ORDER.map(st => { const r = p.route[st], s = this.rtStation(st, (r && r.nest) || p.nest); return { l: 2, ng: !r || r.res === 'fail', t: 'Op ' + st + ' ' + s.name + ' · <b>' + (r ? r.res.toUpperCase() : 'NOT DONE') + '</b>' + (r && r.txt ? ' · ' + r.txt : '') + (r && r.cells ? ' · ' + r.cells.join(' | ') : '') + (s.child ? ' · ' + childName[s.child] + ' <span class="mono">' + p.child[s.child] + '</span>' : '') }; }))
      .concat([{ l: 3, t: 'Housing <span class="mono">' + p.child.housing + '</span> · marking ' + ((p.route['090'] && p.route['090'].mark) || 'not marked') }]);
    return { p, e, rows, tree };
  }
  rtSnap() {
    const R = this.rt, lk = this.rtLockedStation();
    const stations = this.RT_STN.map(s => { const pn = R.panel[s.id] || {}; return { id: s.id, step: s.step, name: s.name, kind: s.kind, bc: pn.bc || '', prev: pn.prev || null, comp: pn.comp || null, vals: pn.vals || null, mark: pn.mark || '', note: pn.note || '', t: pn.t || '', bypass: !!(R.bypass && R.bypass.step === s.step), locked: !R.py[s.id].ok }; });
    const recent = []; for (const p of R.parts.values()) if (p.state !== 'wip') recent.push(p); recent.reverse();
    const fiN = R.fiLog.filter(x => x.src === 'auto').length;
    return { stations, fi: R.fi, fiLog: R.fiLog.slice(0, 14), ng: R.ng.slice(), halted: R.halted, armed: R.armed, bypass: R.bypass, bypassLog: R.bypassLog.slice(0, 8),
      py: this.RT_STN.map(s => ({ id: s.id, name: s.name, ok: R.py[s.id].ok, at: R.py[s.id].at, by: R.py[s.id].by, pm: R.py[s.id].pm })), pyOk: this.RT_STN.filter(s => R.py[s.id].ok).length, pyN: this.RT_STN.length,
      kpi: { ok: R.okCnt, fi: R.fiCnt, notDone: R.notDone, blocked: R.blocked, ng: R.ngCnt, review: R.review, dup: R.dup, fpy: fiN ? r1(R.fiLog.filter(x => x.src === 'auto' && x.res === 'ok').length / fiN * 100) : null, wip: R.pos.filter(Boolean).length },
      picks: recent.slice(0, 5).map(p => ({ bc: p.bc, state: p.state })).concat(R.ng.slice(0, 3).map(n => ({ bc: n.bc, state: 'rejected' }))).filter((x, i, a) => a.findIndex(y => y.bc === x.bc) === i).slice(0, 8), inproc: R.pos[5] ? R.pos[5].bc : '' };
  }

  /* ---------- actions from the thin client ---------- */
  action(a) {
    this.touch(); const S = this.S;
    switch (a.type) {
      case 'run': S.running = !S.running; this.busMsg('s240/conveyor/' + (S.running ? 'run' : 'stop'), 'from HMI'); break;
      case 'speed': S.speed = Math.max(1, Math.min(8, +a.value || 3)); break;
      case 'inject': S.inject = ['missing', 'wrong', 'position', 'torque', 'prev', 'sap', 'ocr'].includes(a.value) ? a.value : ''; if (S.inject) this.toast('Fault armed for next chassis: ' + S.inject); break;
      case 'mode': if (['mapped', 'sim', 'live'].includes(a.value)) { S.mode = a.value; this.toast('SAP mode: ' + a.value); if (S.mode === 'sim') S.sapLog.forEach(e => { if (e.status === 'dark' || e.status === 'mapped') { e.status = 'queued'; e.due = S.t + rnd(0.5, 1.5); } }); } break;
      case 'rework': this.rework(); break;
      case 'override': this.override(String(a.reason || 'OVR-01').slice(0, 12), String(a.badge || 'SUP-0000').slice(0, 12)); break;
      case 'msdOpen': this.msdOpen(); break;
      case 'msdExpire': this.msdExpire(); break;
      case 'reel': this.reelAct(String(a.id || ''), a.act === 'bake' ? 'bake' : 'dry'); break;
      case 'selectVin': this.trSel = S.history.find(c => c.vin === a.vin) || null; break;
      case 'selectPack': this.packSel = this.PACKS.find(p => p.id === a.id) || null; break;
      case 'rtFault': case 'rtScan': case 'rtBypass': case 'rtBypassOff': case 'rtShift': case 'rtPy': this.rtAction(a); break;
      default: break;
    }
  }

  /* ---------- records and reports (server-side) ---------- */
  chassisJson(c) { return { vin: c.vin, model: c.model, model_name: MODELS[c.model].name, order: c.order, operation: '0240', result: c.result, cycle_s: c.cycle, operator: c.opr, inspection_lot: c.lot, usage_decision: c.ud, override: c.override, failures: c.fails, items: c.checks.map(ck => { const p = ck.p; return { n: p.n, parent: p.parent, part: p.name, material: p.mat, batch_or_serial: ck.batch, vision_pct: c.vis[p.n], count_present: p.count ? c.geo[p.n] : undefined, count_required: p.count, torque_Nm: c.torque[p.n], torque_spec: p.spec, label_spec: c.ocr[p.n] }; }), record_hash: hash(c.vin + c.lot) }; }
  chassisRows(c) { const rows = [['VIN', 'Model', 'Order', 'Operation', 'Result', 'Cycle s', 'Operator', 'Item', 'Part', 'Material', 'Batch or serial', 'Vision %', 'Count present', 'Count required', 'Torque Nm', 'Torque spec', 'Label spec', 'Inspection lot', 'UD', 'Override reason', 'Override by']]; c.checks.forEach(ck => { const p = ck.p; rows.push([c.vin, c.model, c.order, '0240', c.result, c.cycle, c.opr, p.n, p.name, p.mat, ck.batch, c.vis[p.n] || '', p.count ? (c.geo[p.n] != null ? c.geo[p.n] : '') : '', p.count || '', c.torque[p.n] ? c.torque[p.n].join(' / ') : '', p.spec ? p.spec[1] + '-' + p.spec[2] : '', c.ocr[p.n] || '', c.lot, c.ud, c.override ? c.override.reason : '', c.override ? c.override.by : '']); }); return rows; }
  report(kind, q) {
    const S = this.S; q = String(q || '').trim().toUpperCase(); const c = (q && S.history.find(x => x.vin === q)) || this.trSel || S.history[0]; const m = this.metrics();
    if (kind === 'asbuilt') return { name: 'as_built_' + c.vin, title: 'As-built record', sub: c.vin, rows: this.chassisRows(c), json: this.chassisJson(c), view: this.recordView(c) };
    if (kind === 'back') { const rows = [['VIN', 'Item', 'Part', 'Material', 'Batch or serial', 'Supplier lot']].concat(c.checks.map(ck => [c.vin, ck.p.n, ck.p.name, ck.p.mat, ck.batch, ck.p.serial ? 'per serial' : 'SL-' + String(ck.batch).replace('B26-', '26') + '-' + ck.p.mat.slice(-3)])).concat([[c.vin, 'pack', 'HV battery pack', '', this.PACKS[3].id, 'CL-2609-114, CL-2609-117']]); const tree = [{ l: 1, t: '<b>' + c.vin + '</b> resolves to the lots below in 0.18 s' }].concat(c.checks.map(ck => ({ l: 2, t: ck.p.name + ' · <span class="mono">' + ck.batch + '</span> · supplier lot ' + (ck.p.serial ? 'per serial' : 'SL-' + String(ck.batch).replace('B26-', '26') + '-' + ck.p.mat.slice(-3)) }))).concat([{ l: 2, t: 'HV battery pack · <span class="mono">' + this.PACKS[3].id + '</span> · 96 cells · cell lots CL-2609-114, CL-2609-117' }, { l: 3, t: 'BMS board · job BMS-2609-B · reels ' + this.REELS.slice(0, 3).map(r => r.id).join(', ') + ' · MSD exposure within floor life' }, { l: 3, t: 'Depth: vehicle to reel, 5 levels · IPC-1782 level 3' }]); return { name: 'backward_trace_' + c.vin, title: 'Backward trace', sub: c.vin, rows, json: { vin: c.vin, levels: 5, items: this.chassisJson(c).items, pack: this.PACKS[3].id, reels: this.REELS.slice(0, 3).map(r => r.id) }, view: { tree } }; }
    if (kind === 'fwd') { const lot = q || 'B26-0917'; const hits = S.history.filter(x => x.checks.some(ck => String(ck.batch).toUpperCase() === lot)); return { name: 'forward_trace_' + lot, title: 'Forward trace', sub: lot, rows: [['Lot', 'VIN', 'Result', 'Inspection lot', 'Cycle s']].concat(hits.map(x => [lot, x.vin, x.result, x.lot, x.cycle])), json: { lot, vehicles: hits.map(x => x.vin) }, view: { tree: [{ l: 1, t: '<b>Lot ' + lot + '</b> went into ' + hits.length + ' vehicles this shift · resolved in 0.22 s' }].concat(hits.slice(0, 12).map(x => ({ l: 2, t: '<span class="mono">' + x.vin + '</span> · ' + (x.result === 'pass' ? 'first pass' : x.result) + ' · lot ' + x.lot }))).concat(hits.length > 12 ? [{ l: 3, t: 'and ' + (hits.length - 12) + ' more' }] : []) } }; }
    if (kind === 'cont') { const lot = q || 'B26-0921'; const hits = S.history.filter(x => x.checks.some(ck => String(ck.batch).toUpperCase() === lot)); this.sap('QM01', 'Q-notification F2 · containment ' + lot, 'scope ' + hits.length); this.toast('Containment pack generated, F2 raised', 'ok'); return { name: 'containment_' + lot, title: 'Containment pack', sub: lot, rows: [['Suspect lot', 'VIN', 'Model', 'Result', 'Inspection lot', 'Location', 'Action']].concat(hits.map((x, i) => [lot, x.vin, x.model, x.result, x.lot, i < 3 ? 'Line 2 buffer' : 'Beyond Station 240', 'Hold, F2 ' + lot])), json: { suspect_lot: lot, scope: hits.length, shipped: 0, actions: ['F2 raised', 'lot blocked QI', 'Andon on scan'], vehicles: hits.map(x => this.chassisJson(x)) }, view: { tree: [{ l: 1, t: '<b>Suspect lot ' + lot + '</b>' }, { l: 2, t: 'Scope: ' + hits.length + ' vehicles at Station 240 and beyond, 0 shipped, ' + Math.min(hits.length, 3) + ' in Line 2 buffers' }, { l: 2, t: 'Actions: Q-notification F2 raised, lot blocked in SAP (QI stock), Andon at 240 for any new scan of this lot' }, { l: 2, t: 'Evidence: as-built records attached for every VIN, torque and vision data included' }, { l: 3, t: 'Generated ' + nowStr() + ' · signed by ' + OPR + ' · hash ' + hash(lot + S.t) }] } }; }
    if (kind === 'iatf') { const spc = this.spcData() || { cpk: 0 }; return { name: 'iatf_audit_pack', title: 'IATF 16949 audit pack', sub: 'clause 8.5.2', rows: [['Clause', 'Evidence', 'Value']].concat([['8.5.2', 'Traceability completeness', '100%'], ['8.5.2', 'Vehicles with full record', m.n], ['8.7', 'Holds', m.holds], ['8.7', 'Overrides with reason code', m.ovr], ['9.1.1.1', 'FPY', m.fpy.toFixed(1) + '%'], ['9.1.1.1', 'Cpk torque', spc.cpk.toFixed(2)], ['LPA', 'Audits completed', '3 of 3'], ['Integrity', 'Hash chain breaks', 0]]).concat(S.history.map(x => ['record', x.vin, x.result + ' lot ' + x.lot])), json: { shift: 'A', metrics: m, vehicles: S.history.map(x => this.chassisJson(x)) }, view: { tree: [{ l: 1, t: '<b>Identification and traceability evidence, shift A</b>' }, { l: 2, t: 'Traceability completeness 100% · ' + m.n + ' vehicles · every unit has lot, serial, operator, station, time' }, { l: 2, t: 'Control of nonconforming output (8.7): ' + m.holds + ' holds, ' + m.ovr + ' with documented override and reason code' }, { l: 2, t: 'Monitoring of processes (9.1.1.1): FPY ' + m.fpy.toFixed(1) + '%, Cpk on torque ' + spc.cpk.toFixed(2) + ', MSA per characteristic' }, { l: 2, t: 'Layered process audit: 3 of 3 completed this shift' }, { l: 3, t: 'Record integrity: hash chain verified, 0 breaks' }] } }; }
    if (kind === 'passport') { const p = this.packSel || this.PACKS[0]; const json = { battery_id: p.id, carrier: 'QR', manufacturer: 'AutoCo Plant 1', model: 'EV-LR-96S', chemistry: 'NMC 811', rated_capacity_kwh: 77.4, cells: p.cells, genealogy: { cell_lots: ['CL-2609-114', 'CL-2609-117'], bms_job: 'BMS-2609-B' }, eol_test: { hipot_leakage_mA: p.leakmA, insulation_MOhm: p.ins, ocv_spread_mV: p.spread, leak_Pa_min: p.leak, bms_fw: p.fw }, carbon_footprint: null, recycled_content: null, state_of_health: 'dynamic, BMS' }; return { name: 'battery_passport_' + p.id, title: 'Battery passport export', sub: p.id, rows: null, json, view: { pre: JSON.stringify(json, null, 2), note: 'null fields are the attributes not yet populated upstream; mandatory from 18 Feb 2027 for packs above 2 kWh on the EU market.' } }; }
    if (kind === 'route') { const ps = [...this.rt.parts.values()].filter(p => p.state !== 'wip').reverse(); const rows = [['Barcode', 'State', 'Reason'].concat(this.RT_ORDER.map(st => 'Op ' + st)).concat(['Final inspection'])].concat(ps.map(p => [p.bc, p.state, p.why || ''].concat(this.RT_ORDER.map(st => p.route[st] ? p.route[st].res : 'missing')).concat([p.state === 'ok' ? 'OK ' + p.fiAt : this.rtEval(p).title]))); return { name: 'sa3_route_history', title: 'SA-3 route history', sub: ps.length + ' parts', rows, json: { line: 'SA-3 thermal module', operations: this.RT_ORDER, parts: ps.map(p => ({ barcode: p.bc, state: p.state, reason: p.why || null, fi_at: p.fiAt || null, route: p.route, child_parts: p.child })), fi_log: this.rt.fiLog, bypass_log: this.rt.bypassLog }, view: null }; }
    if (kind === 'rtpart') { const v = this.rtPartView(q); if (!v) return null; return { name: 'sa3_part_' + v.p.bc, title: 'SA-3 part route and child parts', sub: v.p.bc, rows: v.rows, json: { barcode: v.p.bc, state: v.p.state, final_inspection: v.e.title, route: v.p.route, child_parts: v.p.child }, view: { tree: v.tree } }; }
    return null;
  }
  recordView(c) {
    const tree = [{ l: 1, t: '<b>' + c.vin + '</b> · Order ' + c.order + ' · Op 0240 · ' + (c.result === 'pass' ? 'First pass' : c.result === 'override' ? 'Override ' + c.override.reason + ' by ' + c.override.by : 'Rework, then pass') + ' · cycle ' + c.cycle.toFixed(1) + ' s · operator ' + c.opr }];
    let lp = ''; c.checks.forEach(ck => { const p = ck.p; if (p.parent !== lp) { lp = p.parent; tree.push({ l: 2, nav: true, t: '<b>' + p.parent + '</b>' + (p.parent === 'Front bumper area' ? ' · ' + MODELS[c.model].name : '') }); } tree.push({ l: 3, t: p.n + '. ' + p.name + ' <span class="mono">' + (p.kind === 'label' ? '' : 'MAT ' + p.mat + ' · ') + ck.batch + '</span> · vision ' + (c.vis[p.n] || '--') + '%' + (p.count ? ' · ' + (c.geo[p.n] != null ? c.geo[p.n] : '--') + ' of ' + p.count + ' present' : '') + (c.torque[p.n] ? ' · torque ' + c.torque[p.n].join(' / ') + ' Nm (spec ' + p.spec[1] + ' to ' + p.spec[2] + ')' : '') + (p.ocr ? ' · spec "' + (c.ocr[p.n] || '') + '"' : '') + (p.image ? ' · label image stored' : '') }); });
    c.fails.forEach(f => tree.push({ l: 2, ng: true, t: 'Failure: ' + FAILTYPES[f.type] + ' · ' + f.detail }));
    tree.push({ l: 3, t: 'SAP: Inspection lot ' + c.lot + ' · UD ' + c.ud + ' · CO11N confirmed · 261 goods issue posted' + (c.fails.length ? ' · Q-notification F2 raised' : '') });
    tree.push({ l: 3, t: 'Record hash <span class="mono">' + hash(c.vin + c.lot) + '</span> · chained to previous chassis' });
    return { tree };
  }

  /* ---------- snapshot for the thin client: display data only ---------- */
  snapshot(opts = {}) {
    const S = this.S, c = S.cur, m = this.metrics(), spc = this.spcData(), M = c ? MODELS[c.model] : MODELS.A;
    const phaseNames = { idle: 'Idle, waiting for pallet', gate: 'Reading order and previous station', scan: 'Scanning parts', vision: 'ProVision AI inspecting', torque: 'Reading torque controller', noncoded: 'Operator checklist', release: 'Releasing to Station 250', held: 'HELD, Andon raised' };
    const plist = c ? c.parts : partsFor('A');
    const checks = plist.map((p, i) => { const ck = c ? c.checks[i] : { scan: p.scan ? 'pending' : 'na', vision: 'pending', torque: p.torque ? 'pending' : 'na', batch: p.serial ? 'Serial-tracked' : p.batch }; return { n: p.n, name: p.name, mat: p.mat, kind: p.kind, parent: p.parent, batch: ck.batch, scan: ck.scan, vision: ck.vision, torque: ck.torque, count: p.count || 0, present: c && c.geo[p.n] != null && p.count ? c.geo[p.n] : null, torques: c && c.torque[p.n] ? c.torque[p.n] : null, ocr: c && c.ocr[p.n] ? c.ocr[p.n] : (p.ocr ? '' : null), image: !!p.image, vis: c ? c.vis[p.n] || null : null, serial: !!p.serial }; });
    let release; const held = S.phase === 'held';
    if (held) release = { cls: 'ng', title: 'NG · PALLET HELD', sub: c.fails[c.fails.length - 1].detail, plc: 'PLC DB240.DBX0.0 = 0 · Andon Q240 = 1', actions: true };
    else if (S.phase === 'release' || (S.phase === 'idle' && this.releasedFlag > 0)) release = { cls: 'ok', title: 'RELEASED', sub: 'Interlock open · Station 250 accepted', plc: 'PLC DB240.DBX0.0 = 1' };
    else if (S.phase === 'idle') release = { cls: 'idle', title: 'Waiting for chassis', sub: 'Interlock closed', plc: 'PLC DB240.DBX0.0 = 0' };
    else release = { cls: 'warn', title: 'VERIFYING', sub: 'Interlock closed until 6 of 6 green', plc: 'PLC DB240.DBX0.0 = 0' };
    const tot = this.BUF.reduce((a, b) => a + b.units, 0), tr = 3600 / TAKT * (m.takt / 100 || 1), aqt = tot / (tr / 3600);
    const worstB = [...this.STN].sort((a, b) => b.blt / b.pbt - a.blt / a.pbt)[0], worstS = [...this.STN].sort((a, b) => b.stt / b.pbt - a.stt / a.pbt)[0], bn = [...this.STN].sort((a, b) => (b.apt / b.pbt) - (a.apt / a.pbt))[0];
    const exp24 = this.REELS.filter(r => !r.bake && this.remainH(r) <= 24 && !r.paused);
    const okPacks = this.PACKS.filter(p => !p.fail).length, ppAvg = this.PACKS.reduce((a, p) => a + p.pp.reduce((x, y) => x + y, 0), 0) / (this.PACKS.length * PP_ATTR.length) * 100;
    const A = this.STN.reduce((a, st) => a + st.apt / st.pbt, 0) / this.STN.length;
    const buckets = new Array(8).fill(0); S.history.forEach(x => { const age = S.t - x.startT; const b = 7 - Math.min(7, Math.floor(age / 600)); if (age < 4800) buckets[b]++; });
    const f = []; for (let i = Math.min(S.history.length, 40) - 1; i >= 0; i--) { const win = S.history.slice(i, i + 20); if (win.length < 5) continue; f.push(r1(win.filter(x => x.firstPass).length / win.length * 100)); }
    const heldH = S.holds.filter(x => x.status === 'held')[0];
    const snap = {
      viewer: this.viewer, clock: nowStr(),
      header: { built: S.built, order: '1000234571', mode: S.mode, running: S.running, speed: S.speed, inject: S.inject },
      andonBar: heldH ? heldH.c.vin + ' · ' + heldH.detail : null, holdCnt: m.heldNow, msdCnt: exp24.length,
      toasts: (this.toasts || []).splice(0),
      line: { vin: c ? c.vin : '--', model: c ? c.model : null, modelName: M.name, bumperBolts: M.bumperBolts, retainers: M.retainers, cycle: c ? r1(S.t - c.startT) : 0, phase: S.phase, phaseName: phaseNames[S.phase], gPrev: c ? c.gPrev || 'wait' : 'wait', gOrd: c ? c.gOrd || 'wait' : 'wait', checks, nc: c ? c.nc : NONCODED.map(n => ({ name: n, ok: false })), release, fpy: r1(m.fpy), last: S.history[0] ? S.history[0].cycle : null, thr: S.history.length ? Math.round(3600 / (Math.max(1, S.history.slice(0, 10).reduce((a, x) => a + x.cycle, 0) / Math.min(10, S.history.length)) + 3)) : null, cycleSeries: S.history.slice(0, 30).reverse().map(x => Math.min(x.cycle, 120)) },
      andon: { heldNow: m.heldNow, holds: m.holds, mttc: m.mttc ? fmtDur(m.mttc) : '--', ovr: m.ovr, rows: [...S.holds].reverse().slice(0, 12).map(h => ({ vin: h.c.vin, type: FAILTYPES[h.type], detail: h.detail, dur: fmtDur((h.clearedAt != null ? h.clearedAt : S.t) - h.since), notif: h.notif && h.notif.doc ? h.notif.doc : 'F2 queued', status: h.status, by: h.by || '', reason: h.reason || '' })) },
      quality: { fpy: r1(m.fpy), ppm: m.ppm, cpk: spc ? spc.cpk : null, spc, pareto: this.pareto(), fpySeries: f, partFail: partsFor('C').map(p => { const cnt = t => S.history.reduce((a, x) => a + x.fails.filter(y => y.type === t && y.part === p.n).length, 0); return { n: p.n, name: p.name.replace(/ \+ \d bolts/, ''), missing: cnt('missing'), wrong: cnt('wrong'), position: cnt('position') + cnt('ocr'), torque: p.torque ? cnt('torque') : null }; }) },
      trace: { rows: S.history.slice(0, 40).map(x => ({ vin: x.vin, time: x.wall, result: x.result, cycle: x.cycle, lot: x.lot, ud: x.ud, batches: x.checks.map(ck => String(ck.batch)) })), sel: this.trSel ? this.trSel.vin : null, comp: 100 },
      sap: { log: S.sapLog.slice(0, 40).map(e => ({ t: e.t, txn: e.txn, obj: e.obj, doc: e.doc, status: e.status, lat: r1(e.lat) })), auto: (() => { const p = S.sapLog.filter(e => e.txn === 'CO11N'); const ok = p.filter(e => e.status === 'posted' || e.status === 'mapped').length; return p.length ? Math.round(ok / p.length * 100) : 100; })(), lat: S.lat.length ? r1(S.lat.reduce((a, b) => a + b, 0) / S.lat.length) : null, err: S.sapErr, queued: S.sapLog.filter(e => e.status === 'queued' || e.status === 'dark').length, latSeries: S.lat.slice(-50).map(r1) },
      cxo: { pass: r1(m.fpy), takt: r1(m.takt), ovr: m.ovr, copq: m.copq, buckets, oee: r1(A * 0.96 * 0.99 * 100), rty: r1((m.fpy / 100) * (okPacks / this.PACKS.length) * 0.992 * 100), msd: exp24.length, pack: r1(okPacks / this.PACKS.length * 100), passport: Math.round(ppAvg) },
      wip: { tot, aqt: r1(aqt / 60), tr: Math.round(tr), worstB: r1(worstB.blt / worstB.pbt * 100) + '% · ' + worstB.id, worstS: r1(worstS.stt / worstS.pbt * 100) + '% · ' + worstS.id, bn: bn.id, bnName: bn.name, stn: this.STN.map(st => ({ id: st.id, name: st.name, busy: st.busy, apt: Math.round(st.apt / 60), adot: r1(st.adot / 60), blt: r1(st.blt / 60), stt: r1(st.stt / 60), av: r1(st.apt / st.pbt * 100), bl: r1(st.blt / st.pbt * 100), sv: r1(st.stt / st.pbt * 100), p95: st.p95 ? r1(st.p95) : null, starved: st.stt > st.blt })), buf: this.BUF.map(b => ({ units: b.units, min: b.min, max: b.max, age: r1(b.age / 60) })), series: this.WIPSERIES.slice() },
      plant: { zones: [{ flow: 'A', name: 'PCBA area · SMT lines 1 and 2', note: 'BMS, inverter, OBC boards · IPC-1782 level 3', wip: 88 + ((this.zoneJitter || 0) % 7) - 3, min: 40, max: 120, bn: 'SMT-2 reflow', andon: 0, go: 'msd' }, { flow: 'B', name: 'Pack line · module to pack', note: 'Battery passport attributes · EOL hipot 1000 V DC', wip: 11 + ((this.zoneJitter || 0) % 3) - 1, min: 6, max: 18, bn: 'Busbar laser weld', andon: 0, go: 'pack' }, { flow: 'C', name: 'Vehicle assembly · Line 2', note: 'Six-part verification at Station 240', wip: tot, min: 5, max: 25, bn: bn.id + ' ' + bn.name, andon: m.heldNow, go: 'line' }] },
      msd: { reels: this.REELS.map(r => { const h = this.remainH(r); return { id: r.id, part: r.part, msl: r.msl, opened: Math.round(r.opened), remain: r.bake ? null : fmtH(h), remainH: Math.max(0, h), total: MSL_H[r.msl], loc: r.loc, state: r.bake ? 'bake' : r.paused ? 'paused' : h <= 0 ? 'expired' : h <= 24 ? 'expiring' : 'ok', act: (h <= 24 && !r.bake) ? 'bake' : (!r.paused && !r.bake && r.loc === 'Kitting') ? 'dry' : null, bakeRegime: r.bake ? r.bake.regime : null, bakeLeft: r.bake ? fmtH(r.bake.left) : null }; }), onFloor: this.REELS.filter(r => !r.bake).length, exp24: exp24.length, exp24Ids: exp24.map(r => r.id.slice(-4)).join(', '), loadedExpired: this.REELS.filter(r => r.loaded && this.remainH(r) <= 0).length, dry: this.REELS.filter(r => r.paused).length, bake: this.REELS.filter(r => r.bake).length, feederErr: this.feedErr, feed: this.FEED.slice() },
      lead: { seg: this.SEG, xrf: this.XRF, exempt: this.EXEMPT, exp: this.EXEMPT.filter(e => e[4] === 'warn').length },
      pack: { rows: this.PACKS.map(p => ({ id: p.id, cells: p.cells, spread: p.spread, ir: p.ir, leakmA: p.leakmA, ins: p.ins, leak: p.leak, fw: p.fw, fail: p.fail, pp: p.pp.reduce((x, y) => x + y, 0) })), fpy: r1(okPacks / this.PACKS.length * 100), hipot: r1(this.PACKS.filter(p => p.leakmA < 0.5).length / this.PACKS.length * 100), ir: Math.min(...this.PACKS.map(p => p.ins)), spread: r1(Math.max(...this.PACKS.map(p => p.spread))), leak: r1(this.PACKS.filter(p => p.leak < 20).length / this.PACKS.length * 100), readiness: Math.round(ppAvg), sel: this.packSel ? { id: this.packSel.id, attrs: PP_ATTR.map((a, i) => ({ name: a[0], ok: !!this.packSel.pp[i] })) } : null, hist: (() => { const bins = new Array(10).fill(0); this.PACKS.forEach(p => { bins[Math.min(9, Math.floor(p.leakmA / 0.15))]++; }); return bins; })() },
      bus: { n: S.busN, items: S.bus.slice() },
      route: this.rtSnap()
    };
    if (opts.record && this.trSel) snap.trace.record = this.recordView(this.trSel);
    return snap;
  }
}
Engine.MODELS = MODELS; Engine.partsFor = partsFor; Engine.toCsv = rows => rows.map(r => r.map(v => { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n');
if(typeof window!=='undefined')window.Engine=Engine;if(typeof module!=='undefined'&&module.exports)module.exports=Engine;
