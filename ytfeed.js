/* ===== YouTube-hosted camera feeds (Creative Commons footage) =====================
   Some camera tiles play Creative Commons (CC BY) footage directly from YouTube instead of
   a local file: muted, no controls, looping a chosen fixed-camera stretch [start, end].
   The local <video> stays underneath as a fallback: if the YouTube player has not started
   playing within 8 s (offline demo laptop, blocked network, embed refused) the player is
   removed and the local clip shows. Overlays read time from YTF.time(id).
   ================================================================================== */
(function () {
  'use strict';
  var players = {}, pending = [], apiReady = false, apiLoading = false;
  var FALLBACK_MS = 8000;

  function loadApi() {
    if (apiReady || apiLoading) return;
    apiLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      apiReady = true; if (typeof prev === 'function') prev();
      var q = pending.slice(); pending.length = 0; q.forEach(make);
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = function () { pending.slice().forEach(function (o) { fail(o.id); }); pending.length = 0; };
    document.head.appendChild(s);
  }

  function fail(id) {
    var p = players[id]; if (p && p.done) return;
    var host = document.getElementById(id);
    if (host && host.parentNode) { host.parentNode.classList.add('yt-failed'); host.parentNode.removeChild(host); }
    document.body.classList.add('yt-off'); // network-wide: if one YouTube feed can't play, treat YouTube as unavailable for credits
    try { if (p && p.player && p.player.destroy) p.player.destroy(); } catch (e) {}
    players[id] = { failed: true, done: true };
  }

  function make(o) {
    var host = document.getElementById(o.id); if (!host) return;
    var rec = players[o.id] = { start: o.start || 0, end: o.end || 0, playing: false, done: false };
    rec.timer = setTimeout(function () { if (!rec.playing) fail(o.id); }, FALLBACK_MS);
    rec.player = new window.YT.Player(o.id, {
      host: 'https://www.youtube-nocookie.com',
      videoId: o.yt,
      playerVars: { autoplay: 1, mute: 1, controls: 0, cc_load_policy: 0, disablekb: 1, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 0, start: Math.floor(o.start || 0), end: Math.floor(o.end || 0) || undefined },
      events: {
        onReady: function (e) {
          try { var f = e.target.getIframe(); if (o.zoom && o.zoom !== 1) { f.style.transform = 'scale(' + o.zoom + ')'; f.style.transformOrigin = o.focus; } } catch (x) {}
          try { e.target.unloadModule('captions'); } catch (x) {} // no auto-captions ("[Music]") over the camera
          try { e.target.mute(); e.target.playVideo(); } catch (x) {}
        },
        onStateChange: function (e) {
          if (e.data === 1) { rec.playing = true; try { e.target.unloadModule('captions'); } catch (x) {} }
          if (e.data === 0) { try { e.target.seekTo(rec.start, true); e.target.playVideo(); } catch (x) {} } // loop the chosen stretch
        },
        onError: function () { fail(o.id); }
      }
    });
    rec.done = false;
  }

  /* markup for one feed: an absolutely-positioned host div layered over the local fallback video */
  function html(id, f) {
    if (!f || !f.yt) return '';
    var z = f.zoom || 1, fo = f.focus || [0.5, 0.5];
    return '<div class="ytfeed" id="' + id + '" data-yt="' + f.yt + '" data-start="' + (f.start || 0) + '" data-end="' + (f.end || 0) + '" data-zoom="' + z + '" data-focus="' + (fo[0] * 100) + '% ' + (fo[1] * 100) + '%"></div>';
  }

  /* call after the markup is in the DOM */
  function init(root) {
    var nodes = (root || document).querySelectorAll('.ytfeed[data-yt]');
    if (!nodes.length) return;
    Object.keys(players).forEach(function (k) { if (!document.getElementById(k)) { try { players[k].player && players[k].player.destroy(); } catch (e) {} delete players[k]; } });
    document.body.classList.remove('yt-off');
    nodes.forEach(function (n) {
      var o = { id: n.id, yt: n.getAttribute('data-yt'), start: +n.getAttribute('data-start') || 0, end: +n.getAttribute('data-end') || 0, zoom: +n.getAttribute('data-zoom') || 1, focus: n.getAttribute('data-focus') || '50% 50%' };
      if (apiReady && window.YT && window.YT.Player) make(o); else { pending.push(o); loadApi(); }
    });
    // if the API script itself never arrives, fall back to the local clips
    setTimeout(function () { if (!apiReady) { pending.slice().forEach(function (o) { fail(o.id); }); pending.length = 0; } }, FALLBACK_MS);
  }

  function active(id) { var p = players[id]; return !!(p && p.playing && !p.failed); }
  function time(id) { var p = players[id]; try { return active(id) ? Math.max(0, p.player.getCurrentTime() - p.start) : null; } catch (e) { return null; } }
  function seekFrac(id, frac) { var p = players[id]; if (!active(id)) return false; try { var span = (p.end || p.player.getDuration()) - p.start; p.player.seekTo(p.start + frac * span, true); return true; } catch (e) { return false; } }

  window.YTF = { html: html, init: init, active: active, time: time, seekFrac: seekFrac };
})();
