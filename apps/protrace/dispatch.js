/* Lot Release & SAP Handshake (cockpit v7)
   Reference mock of a lot-release pattern: EOL inspection and labelling, lot declaration, 6-hour conditioning
   interlock, burn-in and hi-pot test, serial genealogy check, SAP goods receipt with inspection lot, usage
   decision and order confirmation, then hand-over to the client's warehouse system (outside our scope).
   Every message is drawn on the handshake console and logged with link, payload, result and latency. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('s-disp')) return;

  var HOUR = 3600 * 1000, COND = 6 * HOUR, UNITS = 12;
  var LANES = ['Scanner / rig', 'E-con module', 'MES', 'SAP', 'Client WMS'];
  var LX = [80, 230, 380, 530, 680];
  var L = { DEV: 0, ECON: 1, MES: 2, SAP: 3, WMS: 4 };
  var LINK = {
    '0-1': 'TCP/IP frame', '1-0': 'TCP/IP frame', '1-2': 'TCP/IP JSON', '2-1': 'TCP/IP JSON',
    '0-2': 'Wi-Fi TCP/IP', '2-0': 'Wi-Fi TCP/IP',
    '2-3': 'RFC / OData', '3-2': 'RFC / OData', '2-4': 'Client interface', '4-2': 'Client interface'
  };
  var STEPS = [
    { id: 1, name: 'EOL inspection and labelling', sys: 'mfg', sg: 'Shop floor' },
    { id: 2, name: 'Lot declared in MES', sys: 'mfg', sg: 'MES' },
    { id: 3, name: 'Conditioning, 6 hours', sys: 'mfg', sg: 'MES interlock' },
    { id: 4, name: 'Burn-in and hi-pot test', sys: 'mfg', sg: 'Test rig' },
    { id: 5, name: 'Serial genealogy check', sys: 'mfg', sg: 'Handheld scanner' },
    { id: 6, name: 'Goods receipt and inspection lot', sys: 'sap', sg: 'SAP QM' },
    { id: 7, name: 'Usage decision', sys: 'sap', sg: 'SAP QM' },
    { id: 8, name: 'Order confirmation', sys: 'sap', sg: 'SAP PP' },
    { id: 9, name: 'Hand-over to warehouse system', sys: 'out', sg: 'Client scope boundary' }
  ];
  var USERS = {
    1: { id: 'OP-112', role: 'Line inspector', skill: 'EOL inspection' },
    2: { id: 'SV-118', role: 'Shift supervisor', skill: 'Lot declaration' },
    4: { id: 'TE-204', role: 'Test technician', skill: 'Burn-in and hi-pot' },
    5: { id: 'QC-061', role: 'Quality inspector', skill: 'Genealogy scan' }
  };
  var DOCS = [['gr', 'GR material document', 'Movement 101 from the production order'], ['qa', 'Inspection lot', 'Type 04, created by SAP at GR, results recorded'], ['ud', 'Usage decision', 'Code A1, accepted, stock released'], ['cf', 'Order confirmation', 'Yield confirmed against the order']];

  /* ---------- state ---------- */
  var S, token = 0, armed = {};
  function rnd(n) { var s = ''; for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; }
  function newLot() {
    var base = new Date(); base.setHours(7, 20, 0, 0);
    var lot = 'L' + String(base.getFullYear()).slice(2) + String(base.getMonth() + 1).padStart(2, '0') + String(base.getDate()).padStart(2, '0') + '-' + rnd(2);
    var pre = 'PCM' + rnd(2) + 'B';
    var serials = []; var start = 10000 + Math.floor(Math.random() * 80000);
    for (var i = 0; i < UNITS; i++) serials.push(pre + String(start + i).padStart(5, '0'));
    return {
      lot: lot, order: '3000' + rnd(6), material: 'PCM-' + rnd(4) + '-A', serials: serials,
      sim: base.getTime(), t0: null, cond: false, condDone: false,
      step: 0, status: {}, stamp: {}, user: {}, docs: {}, scanned: {}, held: false, done: false,
      msgs: [], seq: [], audit: [], ack: 0, nak: 0, retry: 0, mid: 0, link: 'up', running: false
    };
  }

  /* ---------- helpers ---------- */
  function hhmmss(ms) { ms = Math.max(0, ms); var h = Math.floor(ms / HOUR), m = Math.floor(ms % HOUR / 60000), s = Math.floor(ms % 60000 / 1000); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }
  function clock(t) { return new Date(t).toLocaleTimeString('en-GB', { hour12: false }); }
  function speed() { return Number($('dpSpeed').value) || 1800; }
  function sleep(ms, tk) { return new Promise(function (res, rej) { setTimeout(function () { tk === token ? res() : rej('reset'); }, ms); }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hx(b) { return b.toString(16).padStart(2, '0').toUpperCase(); }
  function frameHex(obj) {
    var json = JSON.stringify(obj), bytes = [0x02, (json.length >> 8) & 255, json.length & 255], sum = 0;
    for (var i = 0; i < json.length; i++) { var c = json.charCodeAt(i) & 255; bytes.push(c); sum = (sum + c) & 255; }
    bytes.push(sum, 0x03);
    return bytes.slice(0, 40).map(hx).join(' ') + (bytes.length > 40 ? ' ... ' + bytes.slice(-2).map(hx).join(' ') : '') + '  (' + bytes.length + ' bytes)';
  }
  function okCount() { return S.serials.filter(function (s) { return S.scanned[s] === 'ok'; }).length; }

  /* ---------- rendering ---------- */
  function renderStrip() {
    $('dpStrip').innerHTML = STEPS.map(function (st) {
      var s = S.status[st.id] || 'wait', u = S.user[st.id], ts = S.stamp[st.id];
      var px = s === 'pass' ? '<span class="dp-px p1">' + (st.sys === 'out' ? 'HANDED OVER' : 'PASS') + '</span>' : s === 'fail' ? '<span class="dp-px f1">FAIL</span>' : s === 'hold' ? '<span class="dp-px h1">HOLD</span>' : s === 'run' ? '<span class="dp-px r1">RUNNING</span>' : '<span class="dp-px">WAITING</span>';
      return '<div class="dp-st ' + st.sys + (s === 'run' ? ' run' : '') + '"><span class="n">STEP ' + st.id + '</span><span class="nm">' + esc(st.name) + '</span><span class="sg">' + esc(st.sg) + '</span>' + px + '<span class="us">' + (u ? esc(u) : '&nbsp;') + '</span><span class="ts">' + (ts ? clock(ts) : '&nbsp;') + '</span></div>';
    }).join('');
  }
  function renderSeq() {
    var svg = '';
    LX.forEach(function (x, i) {
      var out = i === L.WMS;
      svg += '<line class="lane" x1="' + x + '" y1="38" x2="' + x + '" y2="414"' + (out ? ' style="stroke-dasharray:2 6"' : '') + '/><rect class="lh' + (out ? ' out' : '') + '" x="' + (x - 66) + '" y="6" width="132" height="26" rx="5"/><text class="lht' + (out ? ' out' : '') + '" x="' + x + '" y="23" text-anchor="middle">' + LANES[i] + '</text>';
    });
    svg += '<line x1="' + (LX[4] - 75) + '" y1="38" x2="' + (LX[4] - 75) + '" y2="414" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="8 5"/><text class="mp" x="' + (LX[4] - 70) + '" y="410">our scope ends here</text>';
    S.seq.slice(-11).forEach(function (m, i) {
      var y = 62 + i * 33, bad = m.res === 'NAK' || m.res === 'TIMEOUT' || m.res === 'FAIL', mid = m.res === 'RETRY' || m.res === 'BUFFERED';
      var col = bad ? '#FF2A1F' : mid ? 'var(--gold)' : m.note ? 'var(--muted)' : '#2E9C6A';
      if (m.note) {
        var x = LX[m.from];
        svg += '<rect x="' + (x - 72) + '" y="' + (y - 13) + '" width="144" height="22" rx="4" fill="var(--tint)" stroke="' + col + '"/><text class="ml" x="' + x + '" y="' + (y + 2) + '" text-anchor="middle">' + esc(m.type) + '</text>';
        return;
      }
      var x1 = LX[m.from], x2 = LX[m.to], dir = x2 > x1 ? 1 : -1;
      svg += '<line x1="' + x1 + '" y1="' + y + '" x2="' + (x2 - dir * 8) + '" y2="' + y + '" stroke="' + col + '" stroke-width="2.4"' + (m.res === 'BUFFERED' ? ' stroke-dasharray="6 4"' : '') + '/>';
      svg += '<path d="M' + x2 + ' ' + y + ' l' + (-dir * 10) + ' -5 l0 10 z" fill="' + col + '"/>';
      svg += '<text class="ml" x="' + ((x1 + x2) / 2) + '" y="' + (y - 5) + '" text-anchor="middle"><tspan font-weight="700">' + esc(m.type) + '</tspan>  ' + esc(m.res) + '</text>';
    });
    $('dpSeq').innerHTML = svg;
  }
  function renderDocs() {
    $('dpDocs').innerHTML = DOCS.map(function (d) {
      var v = S.docs[d[0]];
      return '<tr><td>' + d[1] + '<div class="dp-note" style="font-weight:400">' + d[2] + '</div></td><td class="mono">' + (v ? esc(v) : '--') + '</td><td>' + (v ? '<span class="pill ok">RETURNED</span>' : '<span class="pill idle">PENDING</span>') + '</td></tr>';
    }).join('');
  }
  function renderSerials() {
    $('dpSer').innerHTML = S.serials.map(function (s) { var st = S.scanned[s]; return '<span class="' + (st === 'ok' ? 'ok' : '') + '" title="' + s + '">' + s + '</span>'; }).join('');
  }
  function renderKpi() {
    $('dpLot').textContent = S.lot; $('dpOrder').textContent = 'Order ' + S.order + ' · ' + S.material;
    $('dpDecl').textContent = S.t0 ? clock(S.t0) : '--'; $('dpDeclBy').textContent = S.t0 ? 'by ' + USERS[2].id + ' · ' + USERS[2].role : 'Not declared yet';
    var rem = S.t0 ? COND - (S.sim - S.t0) : COND;
    $('dpCool').textContent = S.condDone ? 'RELEASED' : hhmmss(rem);
    $('dpCoolT').textContent = S.t0 ? (S.condDone ? 'Burn-in enabled at ' + clock(S.t0 + COND) : 'Burn-in blocked until ' + clock(S.t0 + COND)) : 'Starts at lot declaration';
    $('dpDocsN').textContent = Object.keys(S.docs).length + ' / 4';
    $('dpSerN').textContent = okCount() + ' / ' + UNITS;
    $('dpMsgN').textContent = S.msgs.length; $('dpMsgT').textContent = 'ACK ' + S.ack + ' · NAK ' + S.nak + ' · retry ' + S.retry;
    var frac = S.t0 ? Math.min(1, (S.sim - S.t0) / COND) : 0;
    $('dpRing').setAttribute('stroke-dashoffset', (314.16 * (1 - frac)).toFixed(1)); $('dpRing').style.stroke = S.condDone ? '#00C22A' : 'var(--teal)';
    $('dpRingT').textContent = S.condDone ? 'DONE' : hhmmss(rem); $('dpRingS').textContent = S.condDone ? 'conditioning complete' : (S.cond && speed() > 1 ? 'remaining · accelerated x' + speed() : 'remaining');
    var cp = $('dpCoolPill');
    if (!S.t0) { cp.className = 'pill idle'; cp.textContent = 'WAITING FOR LOT'; } else if (S.condDone) { cp.className = 'pill ok'; cp.textContent = 'BURN-IN ENABLED'; } else { cp.className = 'pill warn'; cp.textContent = 'BURN-IN BLOCKED'; }
    $('dpLink').textContent = S.link === 'up' ? 'links up · TCP/IP' : 'E-con to MES link DOWN · buffering';
  }
  function renderAll() { renderStrip(); renderSeq(); renderDocs(); renderSerials(); renderKpi(); }
  function banner(text, kind) { var b = $('dpBanner'); if (!text) { b.hidden = true; return; } b.hidden = false; b.className = 'dp-banner ' + (kind || ''); b.textContent = text; }
  function addLog(m) {
    var tr = document.createElement('tr'); tr.className = 'new';
    var cls = m.res === 'ACK' || m.res === 'PASS' || m.res === 'OK' || m.res === 'REPLAYED' ? 'ok' : m.res === 'RETRY' || m.res === 'BUFFERED' ? 'rt' : 'ng';
    var pl = $('dpHex').checked && m.hex ? m.hex : m.body;
    tr.innerHTML = '<td class="num">' + clock(m.t) + '</td><td>' + LANES[m.from] + '</td><td>' + (m.note ? '' : LANES[m.to]) + '</td><td>' + esc(m.link) + '</td><td><b>' + esc(m.type) + '</b></td><td class="pl">' + esc(pl) + '</td><td><span class="dp-r ' + cls + '">' + esc(m.res) + '</span></td><td class="num">' + (m.lat == null ? '' : m.lat) + '</td>';
    tr.dataset.body = m.body; tr.dataset.hex = m.hex || '';
    var tb = $('dpLog'); tb.insertBefore(tr, tb.firstChild);
  }
  function audit(step, user, ev, res) {
    var a = { t: S.sim, step: step, user: user, ev: ev, res: res }; S.audit.push(a);
    var tr = document.createElement('tr'); tr.innerHTML = '<td class="num">' + clock(a.t) + '</td><td>' + step + '</td><td>' + esc(user) + '</td><td>' + esc(ev) + '</td><td><span class="dp-r ' + (res === 'PASS' || res === 'OK' ? 'ok' : 'ng') + '">' + esc(res) + '</span></td>';
    var tb = $('dpAudit'); tb.insertBefore(tr, tb.firstChild);
  }

  /* ---------- messaging ---------- */
  function msg(from, to, type, body, opt) {
    opt = opt || {};
    S.mid++;
    var id = opt.mid || ('M' + String(S.mid).padStart(5, '0'));
    var payload = Object.assign({ msg_id: id, lot: S.lot }, body || {});
    var link = LINK[from + '-' + to] || 'internal';
    var tcp = link.indexOf('TCP') === 0 || link.indexOf('Wi-Fi') === 0;
    var res = opt.res || 'ACK';
    var lat = opt.lat != null ? opt.lat : (tcp ? 8 + Math.floor(Math.random() * 30) : 180 + Math.floor(Math.random() * 420));
    S.sim += Math.max(lat, 300);
    var m = { t: S.sim, from: from, to: to, type: type, body: JSON.stringify(payload), hex: tcp ? frameHex(payload) : '', link: link, res: res, lat: lat };
    if (res === 'ACK' || res === 'OK' || res === 'PASS' || res === 'REPLAYED') S.ack++; else if (res === 'RETRY' || res === 'BUFFERED') S.retry++; else S.nak++;
    S.msgs.push(m); S.seq.push(m); addLog(m); renderSeq(); renderKpi();
    return id;
  }
  function note(lane, text) { var m = { t: S.sim, from: lane, to: lane, type: text, body: text, link: 'internal', res: 'OK', lat: null, note: true }; S.msgs.push(m); S.seq.push(m); addLog(m); renderSeq(); }
  function setStep(id, st) { S.status[id] = st; if (st !== 'wait') S.stamp[id] = S.sim; renderStrip(); }
  function userRow(step, usr, skill, ok) { var tr = document.createElement('tr'); tr.innerHTML = '<td>Step ' + step + '</td><td>' + esc(usr) + '</td><td>' + esc(skill) + '</td><td><span class="dp-r ' + (ok ? 'ok' : 'ng') + '">' + (ok ? 'VALIDATED' : 'REJECTED') + '</span></td>'; var tb = $('dpUsers'); tb.insertBefore(tr, tb.firstChild); }
  function signIn(step, u, tk, bad) {
    if (bad) {
      msg(L.DEV, L.ECON, 'USER_SIGNIN', { station: 'S' + step, user: 'OP-131', badge: 'RFID' });
      return sleep(450, tk).then(function () { msg(L.ECON, L.MES, 'USER_SIGNIN', { station: 'S' + step, user: 'OP-131' }); return sleep(350, tk); })
        .then(function () {
          msg(L.MES, L.ECON, 'USER_REJECT', { user: 'OP-131', reason: 'SKILL_NOT_QUALIFIED', skill: u.skill }, { res: 'NAK' });
          userRow(step, 'OP-131 · Trainee', 'Not qualified: ' + u.skill, false); audit(step, 'OP-131', 'Sign-in at station', 'REJECTED');
          banner('Step ' + step + ': OP-131 is not qualified for ' + u.skill + '. MES refused the sign-in and the rig stays locked until a qualified user signs in.', 'warn');
          return sleep(1400, tk);
        }).then(function () { banner(''); return signIn(step, u, tk, false); });
    }
    msg(L.DEV, L.ECON, 'USER_SIGNIN', { station: 'S' + step, user: u.id, badge: 'RFID' });
    return sleep(320, tk).then(function () { msg(L.ECON, L.MES, 'USER_SIGNIN', { station: 'S' + step, user: u.id }); return sleep(280, tk); })
      .then(function () {
        msg(L.MES, L.ECON, 'USER_OK', { user: u.id, skill: u.skill, valid_until: 'shift end' });
        S.user[step] = u.id + ' · ' + u.role; userRow(step, S.user[step], u.skill, true); audit(step, u.id, 'Sign-in at station', 'OK'); renderStrip();
        return sleep(240, tk);
      });
  }
  function take(f) { if (armed[f]) { delete armed[f]; renderArmed(); return true; } return false; }

  /* ---------- the steps ---------- */
  var RUN = {
    1: function (tk) {
      return signIn(1, USERS[1], tk).then(function () {
        if (take('nak')) {
          msg(L.DEV, L.ECON, 'LABEL_VERIFY', { station: 'EOL-01', vision: 'PASS', labels: UNITS }, { res: 'NAK', lat: 6 });
          note(L.ECON, 'Checksum error, ask resend');
          banner('A frame from the EOL station failed its checksum. The E-con module answered NAK and the station resent it. Nothing is accepted on a corrupt frame.', 'warn');
          return sleep(900, tk).then(function () { msg(L.DEV, L.ECON, 'LABEL_VERIFY', { station: 'EOL-01', vision: 'PASS', labels: UNITS, resend: 1 }, { res: 'RETRY' }); return sleep(450, tk); })
            .then(function () { banner(''); msg(L.ECON, L.DEV, 'ACK', { ref: 'LABEL_VERIFY' }); return sleep(280, tk); });
        }
        msg(L.DEV, L.ECON, 'LABEL_VERIFY', { station: 'EOL-01', vision: 'PASS', labels: UNITS }); return sleep(380, tk);
      }).then(function () { msg(L.ECON, L.MES, 'EOL_RESULT', { result: 'PASS', units: UNITS }); return sleep(360, tk); })
        .then(function () { audit(1, USERS[1].id, 'EOL inspection, ' + UNITS + ' serial labels verified', 'PASS'); return sleep(200, tk); });
    },
    2: function (tk) {
      return signIn(2, USERS[2], tk).then(function () { msg(L.DEV, L.ECON, 'LOT_DECLARE', { order: S.order, material: S.material, qty: UNITS }); return sleep(380, tk); })
        .then(function () {
          if (take('net')) {
            S.link = 'down'; renderKpi();
            banner('E-con module to MES link is down. The declaration is stored on the edge and will replay in order once the link returns. Nothing is lost or posted twice.', 'warn');
            var mid = msg(L.ECON, L.MES, 'LOT_DECLARE', { order: S.order, qty: UNITS }, { res: 'BUFFERED', lat: 0 });
            note(L.ECON, 'Stored: 1 message queued');
            return sleep(2600, tk).then(function () {
              S.link = 'up'; renderKpi(); banner('Link restored. Replaying the queue in order.', 'ok');
              msg(L.ECON, L.MES, 'LOT_DECLARE', { order: S.order, qty: UNITS, replay: true }, { res: 'REPLAYED', mid: mid }); return sleep(380, tk);
            }).then(function () { msg(L.MES, L.ECON, 'ACK', { ref: mid, dedup: 'first receipt' }); return sleep(650, tk); }).then(function () { banner(''); });
          }
          msg(L.ECON, L.MES, 'LOT_DECLARE', { order: S.order, qty: UNITS }); return sleep(330, tk).then(function () { msg(L.MES, L.ECON, 'ACK', { ref: 'LOT_DECLARE' }); });
        }).then(function () { S.t0 = S.sim; note(L.MES, 'Lot declared: conditioning starts'); audit(2, USERS[2].id, 'Lot declared in MES', 'OK'); renderKpi(); return sleep(280, tk); });
    },
    3: function (tk) {
      S.cond = true; S.user[3] = 'MES interlock'; renderStrip(); note(L.MES, 'Interlock: 6 h conditioning');
      var early = take('early');
      return new Promise(function (res, rej) {
        var did = false;
        var iv = setInterval(function () {
          if (tk !== token) { clearInterval(iv); return rej('reset'); }
          renderKpi();
          if (early && !did && S.sim - S.t0 > COND * 0.4) {
            did = true;
            msg(L.DEV, L.ECON, 'BURNIN_START_REQ', { rig: 'BI-02' });
            msg(L.ECON, L.MES, 'BURNIN_START_REQ', { rig: 'BI-02' });
            msg(L.MES, L.ECON, 'START_REJECT', { reason: 'CONDITIONING_NOT_COMPLETE', remaining: hhmmss(COND - (S.sim - S.t0)) }, { res: 'NAK', lat: 12 });
            audit(3, 'BI-02', 'Burn-in start attempted during conditioning', 'BLOCKED');
            banner('Burn-in start refused by MES: the lot has conditioned for only ' + hhmmss(S.sim - S.t0) + '. The 6-hour rule cannot be bypassed from the rig.', 'ng');
            setTimeout(function () { if (tk === token) banner(''); }, 2600);
          }
          if (S.sim - S.t0 >= COND) { clearInterval(iv); S.sim = S.t0 + COND; S.cond = false; S.condDone = true; renderKpi(); res(); }
        }, 100);
      }).then(function () { msg(L.MES, L.ECON, 'RIG_ENABLE', { rig: 'BI-02', conditioned: '06:00:00' }); return sleep(320, tk); })
        .then(function () { msg(L.ECON, L.DEV, 'RIG_ENABLE', { rig: 'BI-02' }); audit(3, 'MES', '6-hour conditioning complete, burn-in enabled', 'OK'); return sleep(260, tk); });
    },
    4: function (tk) {
      return signIn(4, USERS[4], tk, take('user')).then(function () { msg(L.DEV, L.ECON, 'BURNIN_START', { rig: 'BI-02', profile: 'BI-45C-30M' }); return sleep(850, tk); })
        .then(function () {
          if (take('smoke')) {
            msg(L.DEV, L.ECON, 'TEST_RESULT', { rig: 'BI-02', burn_in: 'PASS', hipot: 'FAIL', leakage_mA: 4.7, limit_mA: 3.0, unit: S.serials[7] }, { res: 'FAIL' });
            return sleep(330, tk).then(function () {
              msg(L.ECON, L.MES, 'TEST_RESULT', { result: 'FAIL', code: 'HIPOT-LEAK', unit: S.serials[7] }, { res: 'FAIL' });
              note(L.MES, 'Lot on HOLD'); S.held = true; audit(4, USERS[4].id, 'Hi-pot FAIL on ' + S.serials[7], 'FAIL');
              banner('Hi-pot FAIL on unit ' + S.serials[7] + ' (leakage 4.7 mA, limit 3.0 mA). MES put lot ' + S.lot + ' on HOLD. Nothing posts to SAP until quality disposes the unit.', 'ng');
              throw 'hold';
            });
          }
          msg(L.DEV, L.ECON, 'TEST_RESULT', { rig: 'BI-02', burn_in: 'PASS', hipot: 'PASS', leakage_mA_max: 1.2, limit_mA: 3.0 }); return sleep(330, tk);
        }).then(function () { msg(L.ECON, L.MES, 'TEST_RESULT', { result: 'PASS', units: UNITS }); audit(4, USERS[4].id, 'Burn-in and hi-pot after 6-hour conditioning', 'PASS'); return sleep(260, tk); });
    },
    5: function (tk) {
      return signIn(5, USERS[5], tk).then(function () {
        $('dpScan').disabled = false; $('dpScanNext').disabled = false;
        var hp = $('dpHstPill'); hp.className = 'pill warn'; hp.textContent = 'SCANNING';
        if (!S.running) $('dpScan').focus();
        var wrong = take('wrong'), dup = take('dup'), i = 0;
        return new Promise(function (res, rej) {
          S.scanDone = res; S.scanTk = tk;
          if (!S.running) return;
          var next = function () {
            if (tk !== token) return rej('reset');
            if (okCount() === UNITS) return;
            if (wrong && i === 4) { wrong = false; scan('PCM' + rnd(2) + 'B' + rnd(5)); return setTimeout(next, 900); }
            if (dup && i === 8) { dup = false; scan(S.serials[0]); return setTimeout(next, 900); }
            var s = S.serials.find(function (x) { return S.scanned[x] !== 'ok'; }); i++; scan(s); setTimeout(next, 380);
          };
          next();
        });
      }).then(function () {
        $('dpScan').disabled = true; $('dpScanNext').disabled = true;
        var hp = $('dpHstPill'); hp.className = 'pill ok'; hp.textContent = UNITS + ' / ' + UNITS + ' VERIFIED';
        note(L.MES, 'Genealogy complete'); audit(5, USERS[5].id, 'All ' + UNITS + ' serials verified against lot genealogy', 'PASS'); return sleep(300, tk);
      });
    },
    6: function (tk) {
      S.user[6] = 'MES-RFC · SAP technical user'; renderStrip();
      var grId = null, p = Promise.resolve();
      if (take('sapto')) {
        p = p.then(function () {
          grId = msg(L.MES, L.SAP, 'GR_FROM_ORDER', { order: S.order, material: S.material, qty: UNITS, movement: '101' }, { res: 'TIMEOUT', lat: 5000 });
          banner('SAP did not answer within 5 s. MES keeps the posting in its queue and retries with the same message ID, so SAP can never book it twice.', 'warn');
          return sleep(1300, tk);
        }).then(function () { msg(L.MES, L.SAP, 'GR_FROM_ORDER', { order: S.order, material: S.material, qty: UNITS, movement: '101', retry: 1 }, { res: 'RETRY', lat: 5000, mid: grId }); return sleep(1200, tk); })
          .then(function () { banner(''); });
      }
      return p.then(function () { msg(L.MES, L.SAP, 'GR_FROM_ORDER', { order: S.order, material: S.material, qty: UNITS, movement: '101' }, grId ? { mid: grId } : {}); return sleep(650, tk); })
        .then(function () { S.docs.gr = '5000' + rnd(6); msg(L.SAP, L.MES, 'GR_POSTED', { material_doc: S.docs.gr }); renderDocs(); renderKpi(); return sleep(450, tk); })
        .then(function () { S.docs.qa = '0400000' + rnd(5); note(L.SAP, 'Inspection lot created (04)'); msg(L.SAP, L.MES, 'INSP_LOT_CREATED', { inspection_lot: S.docs.qa, type: '04' }); renderDocs(); renderKpi(); return sleep(450, tk); })
        .then(function () { msg(L.MES, L.SAP, 'RESULT_RECORDING', { inspection_lot: S.docs.qa, eol: 'PASS', burn_in: 'PASS', hipot_leakage_mA_max: 1.2, genealogy: UNITS + '/' + UNITS }); return sleep(550, tk); })
        .then(function () { msg(L.SAP, L.MES, 'RESULTS_RECORDED', { inspection_lot: S.docs.qa }); audit(6, 'MES-RFC', 'GR posted, inspection lot created, results recorded', 'OK'); return sleep(260, tk); });
    },
    7: function (tk) {
      S.user[7] = 'MES-RFC · QM usage decision'; renderStrip();
      msg(L.MES, L.SAP, 'USAGE_DECISION', { inspection_lot: S.docs.qa, code: 'A1', stock: 'unrestricted' });
      return sleep(600, tk).then(function () { S.docs.ud = 'A1 · ' + S.docs.qa; msg(L.SAP, L.MES, 'UD_POSTED', { inspection_lot: S.docs.qa, code: 'A1' }); renderDocs(); renderKpi(); audit(7, 'MES-RFC', 'Usage decision A1, stock released', 'OK'); return sleep(260, tk); });
    },
    8: function (tk) {
      S.user[8] = 'MES-RFC · SAP technical user'; renderStrip();
      msg(L.MES, L.SAP, 'ORDER_CONFIRMATION', { order: S.order, yield: UNITS, scrap: 0 });
      return sleep(600, tk).then(function () { S.docs.cf = '0000' + rnd(6); msg(L.SAP, L.MES, 'CONFIRMED', { confirmation: S.docs.cf }); renderDocs(); renderKpi(); audit(8, 'MES-RFC', 'Order confirmation', 'OK'); return sleep(260, tk); });
    },
    9: function (tk) {
      S.user[9] = 'MES event · client interface'; renderStrip();
      msg(L.MES, L.WMS, 'LOT_RELEASED', { lot: S.lot, material: S.material, qty: UNITS, serials: S.serials.length, insp_lot: S.docs.qa, ud: 'A1' });
      return sleep(600, tk).then(function () { msg(L.WMS, L.MES, 'ACK', { received: S.lot }); note(L.WMS, 'Dispatch: client scope'); audit(9, 'MES', 'Lot handed over to the client warehouse system', 'OK'); return sleep(260, tk); });
    }
  };
  function scan(serial) {
    if (!serial) return;
    serial = serial.trim().toUpperCase();
    var on = S.serials.indexOf(serial) >= 0;
    msg(L.DEV, L.MES, 'GENEALOGY_SCAN', { serial: serial, user: USERS[5].id });
    if (!on) { msg(L.MES, L.DEV, 'SCAN_REJECT', { serial: serial, reason: 'NOT_IN_LOT' }, { res: 'NAK' }); audit(5, USERS[5].id, 'Scan ' + serial + ': not in lot ' + S.lot, 'REJECTED'); banner('Unit ' + serial + ' does not belong to lot ' + S.lot + '. MES rejected it at the scanner; the mixed unit is pulled before anything posts to SAP.', 'ng'); setTimeout(function () { banner(''); }, 2400); return; }
    if (S.scanned[serial] === 'ok') { msg(L.MES, L.DEV, 'SCAN_REJECT', { serial: serial, reason: 'DUPLICATE_SCAN' }, { res: 'NAK' }); audit(5, USERS[5].id, 'Scan ' + serial + ': already verified', 'REJECTED'); banner('Unit ' + serial + ' was already verified. MES rejected the repeat scan, so the count cannot be inflated.', 'ng'); setTimeout(function () { banner(''); }, 2400); return; }
    S.scanned[serial] = 'ok'; msg(L.MES, L.DEV, 'SCAN_OK', { serial: serial, count: okCount() + '/' + UNITS });
    renderSerials(); renderKpi();
    if (okCount() === UNITS && S.scanDone) { var d = S.scanDone; S.scanDone = null; d(); }
  }

  /* ---------- runner ---------- */
  function runStep(tk) {
    if (S.held || S.step >= STEPS.length) return Promise.resolve(false);
    var st = STEPS[S.step];
    setStep(st.id, 'run');
    return RUN[st.id](tk).then(function () {
      setStep(st.id, 'pass'); S.step++;
      if (S.step >= STEPS.length) { S.done = true; banner('Lot ' + S.lot + ' released: conditioned 6 h, burn-in and hi-pot passed, ' + UNITS + ' serials verified, GR and inspection lot posted, usage decision A1, order confirmed, and handed over to the warehouse system.', 'ok'); }
      return true;
    }, function (e) {
      if (e === 'hold') { setStep(st.id, 'fail'); STEPS.slice(S.step + 1).forEach(function (x) { S.status[x.id] = 'hold'; }); renderStrip(); return false; }
      throw e;
    });
  }
  function busy(on) { S.running = on; $('dpRun').disabled = on; $('dpStep').disabled = on; }
  function runAll() {
    if (S.done || S.held) return;
    var tk = token; busy(true);
    var loop = function () { return runStep(tk).then(function (more) { if (more && !S.done && !S.held) return sleep(450, tk).then(loop); }); };
    loop().then(function () { busy(false); }, function () { });
  }
  function stepOnce() {
    if (S.done || S.held) return;
    var tk = token; S.running = false; $('dpRun').disabled = true; $('dpStep').disabled = true;
    runStep(tk).then(function () { $('dpRun').disabled = false; $('dpStep').disabled = false; }, function () { });
  }
  function reset() {
    token++; S = newLot(); armed = {}; renderArmed();
    ['dpLog', 'dpAudit', 'dpUsers'].forEach(function (id) { $(id).innerHTML = ''; });
    $('dpScan').disabled = true; $('dpScanNext').disabled = true; $('dpScan').value = '';
    var hp = $('dpHstPill'); hp.className = 'pill idle'; hp.textContent = 'WAITING FOR BURN-IN';
    banner(''); busy(false); renderAll();
  }

  /* ---------- faults ---------- */
  var FNAME = { nak: 'Device NAK at EOL', net: 'Network drop at lot declaration', user: 'Unauthorised user at burn-in', early: 'Burn-in start during conditioning', smoke: 'Burn-in / hi-pot FAIL', wrong: 'Unit not in lot', dup: 'Duplicate serial', sapto: 'SAP timeout at GR' };
  function renderArmed() {
    var k = Object.keys(armed);
    $('dpArmed').textContent = k.length ? 'Armed: ' + k.map(function (x) { return FNAME[x]; }).join(', ') + '.' : 'No fault armed.';
    document.querySelectorAll('#s-disp [data-f]').forEach(function (b) { b.classList.toggle('on', !!armed[b.dataset.f]); b.setAttribute('aria-pressed', !!armed[b.dataset.f]); });
  }
  document.querySelectorAll('#s-disp [data-f]').forEach(function (b) {
    b.addEventListener('click', function () { var f = b.dataset.f; if (armed[f]) delete armed[f]; else armed[f] = 1; renderArmed(); });
  });

  /* ---------- downloads ---------- */
  function csv(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); }
  function save(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  $('dpDlMsg').addEventListener('click', function () {
    save(S.lot + '_message_log.csv', csv([['time', 'from', 'to', 'link', 'message', 'payload', 'tcp_frame_hex', 'result', 'latency_ms']].concat(S.msgs.map(function (m) { return [new Date(m.t).toISOString(), LANES[m.from], m.note ? '' : LANES[m.to], m.link, m.type, m.body, m.hex || '', m.res, m.lat]; }))));
  });
  $('dpDlAud').addEventListener('click', function () {
    save(S.lot + '_audit_trail.csv', csv([['time', 'step', 'user', 'event', 'result']].concat(S.audit.map(function (a) { return [new Date(a.t).toISOString(), a.step, a.user, a.ev, a.res]; }))));
  });

  /* ---------- wiring ---------- */
  $('dpRun').addEventListener('click', runAll);
  $('dpStep').addEventListener('click', stepOnce);
  $('dpReset').addEventListener('click', reset);
  $('dpScanNext').addEventListener('click', function () { var s = S.serials.find(function (x) { return S.scanned[x] !== 'ok'; }); scan(s); });
  $('dpScan').addEventListener('keydown', function (e) { if (e.key === 'Enter') { scan($('dpScan').value); $('dpScan').value = ''; } });
  $('dpHex').addEventListener('change', function () { document.querySelectorAll('#dpLog tr').forEach(function (tr) { var td = tr.querySelector('.pl'); if (td) td.textContent = $('dpHex').checked && tr.dataset.hex ? tr.dataset.hex : tr.dataset.body; }); });
  setInterval(function () { if (S && S.cond) S.sim += 100 * speed(); }, 100);
  reset();
})();
