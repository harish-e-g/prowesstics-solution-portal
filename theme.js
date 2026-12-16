/* Theme engine: five calm palettes (four light, one soft dark) and six bright light palettes, switchable, default Ivory Teal. No neon, no navy.
   Tokens are adopted verbatim from PORTAL_TASK_REV8.md (SalesDay Mission Control system).
   Shared across the portal and both embedded apps via the same localStorage key. */
(function(){
  'use strict';
  var THEMES = {
    ivory: {"name":"Ivory Teal","mode":"light","bg0":"#F5F3EE","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#1E2320","ink2":"#525A55","ink3":"#858C87","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(15,118,110,.16)","tint2":"rgba(15,118,110,.08)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#0F766E","a2":"#B7791F","a3":"#7357B8","a4":"#D2691E","a5":"#C0392B","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F5F3EE","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    sand: {"name":"Sand Terracotta","mode":"light","bg0":"#F7F1E9","bg1":"#FFFDF9","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#2A2420","ink2":"#5F5650","ink3":"#8F8680","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(180,83,42,.16)","tint2":"rgba(180,83,42,.08)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#B4532A","a2":"#2F7D5B","a3":"#8A5A9E","a4":"#C98A1B","a5":"#B42318","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F7F1E9","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    pearl: {"name":"Pearl Emerald","mode":"light","bg0":"#F2F5F3","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#1C2420","ink2":"#4F5B55","ink3":"#838E88","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(30,122,76,.16)","tint2":"rgba(30,122,76,.08)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#1E7A4C","a2":"#0E7490","a3":"#7E57C2","a4":"#C2570C","a5":"#B91C1C","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F2F5F3","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    stone: {"name":"Stone Plum","mode":"light","bg0":"#F4F3F6","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#221F26","ink2":"#57525E","ink3":"#8A8590","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(122,62,143,.16)","tint2":"rgba(122,62,143,.08)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#7A3E8F","a2":"#0F766E","a3":"#B7791F","a4":"#D9480F","a5":"#B42318","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F4F3F6","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    charcoal: {"name":"Charcoal Copper","mode":"dark","bg0":"#1B1C1E","bg1":"#24262A","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#EDEAE4","ink2":"#B5B0A8","ink3":"#8A857E","card1":"#2A2C30","card2":"#2A2C30","tint1":"rgba(208,140,79,.20)","tint2":"rgba(208,140,79,.10)","line":"rgba(255,255,255,.10)","track":"rgba(255,255,255,.07)","a1":"#D08C4F","a2":"#6FB3A9","a3":"#B49BD6","a4":"#E0B04F","a5":"#E07A6A","onA2":"#1B1C1E","onAccent":"#1B1C1E","face":"#24262A","shadow":"rgba(0,0,0,.45)","hover":"rgba(255,255,255,.07)","hi":"rgba(255,255,255,.05)","sh":"rgba(0,0,0,.35)","field":"#1F2124","scrim":"rgba(0,0,0,.6)"},
    coral: {"name":"Sunrise Coral","mode":"light","bright":true,"bg0":"#FFF5EF","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#2B1D18","ink2":"#664F46","ink3":"#9A8279","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(238,75,43,.18)","tint2":"rgba(238,75,43,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#EE4B2B","a2":"#0E9F9A","a3":"#8B5CF6","a4":"#F59E0B","a5":"#DB2777","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#FFF5EF","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    mango: {"name":"Mango Fresh","mode":"light","bright":true,"bg0":"#FFF9E8","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#2A2210","ink2":"#665A3C","ink3":"#978B6E","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(224,112,0,.18)","tint2":"rgba(224,112,0,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#E07000","a2":"#0F9D58","a3":"#C026D3","a4":"#0891B2","a5":"#DC2626","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#FFF9E8","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    berry: {"name":"Berry Pop","mode":"light","bright":true,"bg0":"#FFF3F7","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#2A1520","ink2":"#694E5B","ink3":"#9C8390","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(214,31,105,.18)","tint2":"rgba(214,31,105,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#D61F69","a2":"#0D9488","a3":"#7C3AED","a4":"#EA580C","a5":"#DC2626","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#FFF3F7","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    violet: {"name":"Electric Violet","mode":"light","bright":true,"bg0":"#F6F3FF","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#1F1830","ink2":"#574F6B","ink3":"#8B84A0","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(124,58,237,.18)","tint2":"rgba(124,58,237,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#7C3AED","a2":"#F97316","a3":"#0EA5A4","a4":"#EAB308","a5":"#E11D48","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F6F3FF","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    aqua: {"name":"Aqua Splash","mode":"light","bright":true,"bg0":"#EEFBFB","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#102526","ink2":"#46605F","ink3":"#7C9392","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(8,145,178,.18)","tint2":"rgba(8,145,178,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#0891B2","a2":"#F97316","a3":"#DB2777","a4":"#16A34A","a5":"#DC2626","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#EEFBFB","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"},
    leaf: {"name":"Fresh Leaf","mode":"light","bright":true,"bg0":"#F1FAEE","bg1":"#FFFFFF","glow1":"rgba(0,0,0,0)","glow2":"rgba(0,0,0,0)","ink":"#16241A","ink2":"#4B5F50","ink3":"#7F9184","card1":"#FFFFFF","card2":"#FFFFFF","tint1":"rgba(21,163,74,.18)","tint2":"rgba(21,163,74,.09)","line":"rgba(30,32,30,.13)","track":"rgba(30,32,30,.07)","a1":"#15A34A","a2":"#0284C7","a3":"#C026D3","a4":"#F59E0B","a5":"#DC2626","onA2":"#FFFFFF","onAccent":"#FFFFFF","face":"#F1FAEE","shadow":"rgba(40,38,30,.10)","hover":"rgba(30,32,30,.06)","hi":"rgba(255,255,255,0)","sh":"rgba(40,38,30,.08)","field":"#FFFFFF","scrim":"rgba(30,28,24,.38)"}
  };
  var KEY = 'pwt_theme';         // shared across portal + embedded apps
  var DEFAULT = 'ivory';

  function apply(name){
    var t = THEMES[name] || THEMES[DEFAULT];
    var s = document.documentElement.style;
    for (var k in t){ if (k==='name'||k==='mode') continue; s.setProperty('--'+k, t[k]); }
    document.documentElement.setAttribute('data-theme', name);
    document.documentElement.setAttribute('data-mode', t.mode||'light');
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
    if (!host.querySelector('select')){
      host.innerHTML = '';
      var dot = document.createElement('span'); dot.className = 'swdot'; host.appendChild(dot);
      var sel = document.createElement('select'); sel.className = 'themesel'; sel.setAttribute('aria-label','Colour theme');
      [['Calm', function(t){return !t.bright;}], ['Bright', function(t){return !!t.bright;}]].forEach(function(g){
        var og = document.createElement('optgroup'); og.label = g[0];
        Object.keys(THEMES).forEach(function(id){ if (!g[1](THEMES[id])) return;
          var o = document.createElement('option'); o.value = id; o.textContent = THEMES[id].name; og.appendChild(o); });
        sel.appendChild(og);
      });
      sel.onchange = function(){ apply(sel.value); mark(); };
      host.appendChild(sel);
    }
    function mark(){
      var c = current(), t = THEMES[c] || THEMES[DEFAULT];
      var sel = host.querySelector('select'); if (sel) sel.value = c;
      var dot = host.querySelector('.swdot'); if (dot) dot.style.background = 'linear-gradient(135deg,'+t.a1+' 50%,'+t.bg0+' 51%)';
    }
    mark();
    window.addEventListener('pwt-theme', mark);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireSwatches);
  else wireSwatches();

  window.PWT_THEME = { THEMES: THEMES, apply: apply, current: current, KEY: KEY };
})();
