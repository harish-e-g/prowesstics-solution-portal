/* REV8 theme engine — two palettes, switchable, default Graphite Lime.
   Tokens are adopted verbatim from PORTAL_TASK_REV8.md (SalesDay Mission Control system).
   Shared across the portal and both embedded apps via the same localStorage key. */
(function(){
  'use strict';
  var THEMES = {
    graphite: { name:'Graphite Lime', mode:'dark',
      bg0:'#08090A', bg1:'#15181A', glow1:'rgba(200,245,96,.12)', glow2:'rgba(142,227,239,.07)',
      ink:'#F1F3EC', ink2:'#AEB4A6', ink3:'#7F8576',
      card1:'rgba(255,255,255,.07)', card2:'rgba(255,255,255,.015)',
      tint1:'rgba(200,245,96,.20)', tint2:'rgba(120,150,40,.14)',
      line:'rgba(255,255,255,.10)', track:'rgba(255,255,255,.07)',
      a1:'#C8F560', a2:'#8EE3EF', a3:'#D9C2FF', a4:'#FFB36B', a5:'#FF8A8A',
      onA2:'#06191C', face:'#1A1D12', shadow:'rgba(0,0,0,.85)' },
    aubergine: { name:'Aubergine Dusk', mode:'dark',
      bg0:'#0F0818', bg1:'#25123B', glow1:'rgba(200,90,200,.28)', glow2:'rgba(255,184,217,.10)',
      ink:'#F7EEFA', ink2:'#C4B2CF', ink3:'#97839F',
      card1:'rgba(255,255,255,.085)', card2:'rgba(255,255,255,.02)',
      tint1:'rgba(190,100,200,.42)', tint2:'rgba(90,40,120,.34)',
      line:'rgba(255,255,255,.11)', track:'rgba(255,255,255,.07)',
      a1:'#FFB8D9', a2:'#FFE08A', a3:'#B9C4FF', a4:'#FF9F7A', a5:'#FF8FA3',
      onA2:'#2A2005', face:'#2A1630', shadow:'rgba(0,0,0,.8)' }
  };
  var KEY = 'pwt_theme';         // shared across portal + embedded apps
  var DEFAULT = 'graphite';

  function apply(name){
    var t = THEMES[name] || THEMES[DEFAULT];
    var s = document.documentElement.style;
    for (var k in t){ if (k==='name'||k==='mode') continue; s.setProperty('--'+k, t[k]); }
    document.documentElement.setAttribute('data-theme', name);
    try { localStorage.setItem(KEY, name); } catch(e){}
    try { window.dispatchEvent(new CustomEvent('pwt-theme', { detail: name })); } catch(e){}
  }
  function stored(){
    try { var s = localStorage.getItem(KEY); if (s && THEMES[s]) return s; } catch(e){}
    return DEFAULT;
  }
  function current(){ return document.documentElement.getAttribute('data-theme') || DEFAULT; }

  // Apply ASAP (script is loaded in <head>) to avoid a flash of the fallback palette.
  apply(stored());

  // Re-theme live when another tab/frame (e.g. the portal switching) changes the key.
  window.addEventListener('storage', function(e){ if (e.key===KEY && e.newValue && THEMES[e.newValue]) apply(e.newValue); });

  // Build/wire the topbar swatch picker if a host element (#swatches) exists.
  function wireSwatches(){
    var host = document.getElementById('swatches');
    if (!host) return;
    if (!host.children.length){
      Object.keys(THEMES).forEach(function(id){
        var b = document.createElement('button');
        b.className = 'sw'; b.dataset.t = id; b.type = 'button';
        b.setAttribute('aria-label', THEMES[id].name);
        b.title = THEMES[id].name;
        host.appendChild(b);
      });
    }
    Array.prototype.forEach.call(host.querySelectorAll('.sw'), function(b){
      b.onclick = function(){ apply(b.dataset.t); mark(); };
    });
    mark();
    function mark(){
      var c = current();
      Array.prototype.forEach.call(host.querySelectorAll('.sw'), function(b){
        b.classList.toggle('on', b.dataset.t === c);
        b.setAttribute('aria-pressed', b.dataset.t === c ? 'true' : 'false');
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireSwatches);
  else wireSwatches();

  window.PWT_THEME = { THEMES: THEMES, apply: apply, current: current, KEY: KEY };
})();
