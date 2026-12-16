/* ===== AI overlay engine: real detections + fixed-camera zones + live intimations =====
   Every camera tile gets a canvas drawn by this engine.
   - Detections: media/det/<clip>.json, produced offline by ProSight Core (the engine the
     Live demo runs in the browser) over the actual clip, with a greedy IoU tracker. Boxes are model
     output, replayed in sync with video.currentTime and interpolated per track between samples.
   - Zones: polygons on the fixed camera view (static cameras keep geometry valid). A zone counts the
     tracked objects whose ground point falls inside it; an 'alert' zone turns red and raises an
     intimation when something enters it.
   - YouTube-hosted tiles: their pixels can't be read by the page, so they show zones and scene
     intimations only, never invented boxes.
   Coordinates are in a 960x540 frame; the engine maps them to each tile (cover / contain).
   ===================================================================================== */
(function () {
  'use strict';
  var cache = {}, W = 960, H = 540;
  function tok(n, f) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || f; } catch (e) { return f; } }
  var C = { person: function () { return tok('--a2', '#8EE3EF'); }, vehicle: function () { return tok('--a4', '#FFB36B'); }, item: function () { return tok('--a1', '#C8F560'); }, alert: function () { return tok('--a5', '#FF8A8A'); }, zone: function () { return '#C08BFF'; } };
  var VEH = { car: 1, truck: 1, bus: 1, motorcycle: 1, bicycle: 1 };

  function load(name) {
    if (!name) return null;
    if (cache[name]) return cache[name].data;
    cache[name] = { data: null };
    fetch('media/det/' + name + '.json?v=' + (window.ASSET_V || '')).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { cache[name].data = j; }).catch(function () {});
    return null;
  }

  /* boxes at time t: interpolate each track between the bracketing samples */
  function boxesAt(d, t, cfg) {
    if (!d || !d.f || !d.f.length) return [];
    var dur = d.f[d.f.length - 1][0] + 1 / d.fps; t = ((t % dur) + dur) % dur;
    var i = Math.min(d.f.length - 1, Math.floor(t * d.fps)), j = Math.min(d.f.length - 1, i + 1);
    var a = d.f[i], b = d.f[j], u = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0;
    var nb = {}; b[1].forEach(function (r) { nb[r[0]] = r; });
    var keep = cfg.keep, ren = cfg.rename || {}, out = [];
    a[1].forEach(function (r) {
      var name = d.cls[r[1]]; if (keep && keep.indexOf(name) < 0) return;
      var q = nb[r[0]] || r, k = function (x) { return r[x] + (q[x] - r[x]) * u; };
      out.push({ id: r[0], name: ren[name] || name, raw: name, x0: k(2), y0: k(3), x1: k(4), y1: k(5), s: r[6] / 100 });
    });
    return out;
  }

  function inside(pts, x, y) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

  function rr(ctx, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function pill(ctx, x, y, text, col, sc, fill) {
    ctx.font = '800 ' + Math.round(12 * sc) + 'px Avenir,sans-serif'; var w = ctx.measureText(text).width + 12 * sc, h = 18 * sc;
    x = Math.max(2, Math.min(x, ctx.canvas.width - w - 2)); y = Math.max(2, y);
    ctx.fillStyle = fill || col; rr(ctx, x, y, w, h, 6 * sc); ctx.fill();
    ctx.fillStyle = fill ? col : '#08090A'; ctx.fillText(text, x + 6 * sc, y + 13 * sc); return w;
  }

  /* geometry: map 960x540 into the tile. mode 'cover' (video object-fit:cover) or 'contain' (YouTube iframe) */
  function geom(cw, ch, mode, zoom, focus) {
    var s = mode === 'contain' ? Math.min(cw / W, ch / H) : Math.max(cw / W, ch / H), ox = (cw - W * s) / 2, oy = (ch - H * s) / 2;
    if (zoom && zoom !== 1) { // same zoom the tile applies to its YouTube iframe (CSS scale about the focus point)
      var fx = cw * (focus ? focus[0] : 0.5), fy = ch * (focus ? focus[1] : 0.5);
      s *= zoom; ox = fx + (ox - fx) * zoom; oy = fy + (oy - fy) * zoom;
    }
    return { s: s, ox: ox, oy: oy };
  }

  /* main draw. cfg = feed.ai ; t = seconds into clip ; opts = {mode, zoom, small, yt} ; returns stats */
  function draw(ctx, cfg, t, opts) {
    opts = opts || {}; var cw = ctx.canvas.width, ch = ctx.canvas.height;
    var g = geom(cw, ch, opts.mode || 'cover', opts.zoom, opts.focus), sc = Math.max(0.55, Math.min(1.2, g.s * (opts.small ? 1.6 : 1)));
    // main camera: the 960px canvas is shown smaller on screen, so draw lines and labels at their on-screen size
    var disp = (!opts.small && ctx.canvas.clientWidth) ? Math.max(1, Math.min(2, cw / ctx.canvas.clientWidth)) : 1; sc *= disp;
    var X = function (x) { return g.ox + x * g.s; }, Y = function (y) { return g.oy + y * g.s; };
    var d = opts.yt ? null : load(cfg.det), boxes = d ? boxesAt(d, t, cfg) : [];
    var stats = { people: 0, vehicles: 0, items: 0, alerts: [], zones: {} };
    boxes.forEach(function (b) { if (b.raw === 'person') stats.people++; else if (VEH[b.raw]) stats.vehicles++; else stats.items++; });

    // zones first (under boxes)
    (cfg.zones || []).forEach(function (z) {
      var n = 0, hit = [];
      boxes.forEach(function (b) { var fx = (b.x0 + b.x1) / 2, fy = b.y1 - 4; if ((!z.cls || z.cls.indexOf(b.raw) >= 0) && inside(z.pts, fx, fy)) { n++; hit.push(b); } });
      stats.zones[z.label] = n;
      // hazard = a standing danger area on the fixed view (always red); alert = turns red when something enters
      var alert = z.kind === 'alert' && n > 0, hazard = z.kind === 'hazard', col = (alert || hazard) ? C.alert() : (z.col ? tok(z.col, '#D9C2FF') : C.zone());
      if (hazard && !z.fill) z.fill = 0.1;
      ctx.save(); ctx.beginPath(); z.pts.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath();
      ctx.globalAlpha = alert ? 0.26 + 0.1 * Math.sin(Date.now() / 160) : Math.max(z.fill || 0, 0.16); ctx.fillStyle = col; ctx.fill();
      // dark halo under a bright line keeps the boundary readable on light and dark scenes alike
      ctx.globalAlpha = 0.55; ctx.setLineDash([]); ctx.lineWidth = (alert ? 6 : 5) * sc; ctx.strokeStyle = '#08090A'; ctx.stroke();
      ctx.globalAlpha = 1; ctx.setLineDash(alert || hazard ? [] : [16 * sc, 7 * sc]); ctx.lineWidth = (alert ? 3.2 : 2.6) * sc; ctx.strokeStyle = col; ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = col; z.pts.forEach(function (p) { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 3.2 * sc, 0, 6.283); ctx.fill(); }); ctx.restore();
      var lx = X(z.lab ? z.lab[0] : z.pts[0][0]) + 4 * sc, ly = Y(z.lab ? z.lab[1] : z.pts[0][1]) + 4 * sc;
      var txt = z.label + (z.kind === 'count' || z.kind === 'alert' ? ' · ' + n : '') + (z.note ? ' · ' + z.note : '');
      if (!opts.small || z.small !== false) pill(ctx, lx, ly, txt, col, sc * (opts.small ? 0.85 : 1)); // solid tag in the zone colour
      if (alert) stats.alerts.push((z.alertText || 'Zone entry') + ' · ' + hit.map(function (b) { return '#' + b.id; }).join(' ') + ' · ' + z.label);
    });

    // detections
    boxes.forEach(function (b) {
      var hl = cfg.highlight && cfg.highlight.id === b.id;
      var col = hl ? tok('--a4', '#FFB36B') : b.raw === 'person' ? C.person() : VEH[b.raw] ? C.vehicle() : C.item();
      var x = X(b.x0), y = Y(b.y0), w = (b.x1 - b.x0) * g.s, h = (b.y1 - b.y0) * g.s; if (w < 4 || h < 4) return;
      ctx.save(); ctx.lineWidth = 2 * sc; ctx.strokeStyle = col; rr(ctx, x, y, w, h, 6 * sc); ctx.stroke();
      ctx.globalAlpha = 0.12; ctx.fillStyle = col; rr(ctx, x, y, w, h, 6 * sc); ctx.fill(); ctx.restore();
      var lab = (opts.small ? b.name.toUpperCase() + ' #' + b.id : b.name.toUpperCase() + ' · #' + b.id + ' · ' + b.s.toFixed(2));
      if (hl) lab = 'TRACK #' + b.id + ' · ' + cfg.highlight.label + ' · ' + b.s.toFixed(2);
      pill(ctx, x, y - 20 * sc, lab, col, sc * (opts.small ? 0.8 : 0.9));
    });

    // live stats strip (top-left on main camera, compact on tiles)
    if (!opts.noStats) {
      var parts = [];
      if (!opts.yt) parts.push(stats.people + ' people'), stats.vehicles && parts.push(stats.vehicles + ' vehicle' + (stats.vehicles > 1 ? 's' : '')), stats.items && parts.push(stats.items + ' items');
      if (cfg.scene) parts.push(cfg.scene);
      var head = opts.yt ? 'Zones live' : (window.PW_ENGINE||'ProSight') + ' · tracking';
      if (opts.small) { if (parts.length) pill(ctx, cw - 8, ch - 26 * sc, parts.join(' · '), C.item(), sc * 0.8, 'rgba(8,9,10,.72)'); }
      else { var w0 = pill(ctx, 12, 12, head, C.item(), disp); pill(ctx, 12 + 6 * disp + w0, 12, parts.join(' · ') || 'scene clear', C.item(), disp, 'rgba(8,9,10,.72)'); }
    }
    // intimations (alerts) under the stats strip on the main camera
    if (!opts.small) stats.alerts.slice(0, 2).forEach(function (a, i) { pill(ctx, 12, 12 + (28 + i * 24) * disp, '⚠ ' + a, C.alert(), disp, 'rgba(8,9,10,.8)'); });
    return stats;
  }

  window.AIOV = { draw: draw, load: load, geom: geom };
})();
