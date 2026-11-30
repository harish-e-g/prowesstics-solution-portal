# Rev 4 task brief: full re-theme + live-demo indicator

Run this AFTER Part D of PORTAL_TASK_REV3.md (real footage) is done, since that one is
a content-safety item and stays highest priority. This brief is next after it.

## Context

Harish's direction: the current "Sunrise Ops" theme (cream background `#FFF6EC`,
navy `#0A1F44`, terracotta accent `#C2410C`) reads as a recognizable AI-generated
look — warm cream + terracotta is close to Claude's own product palette, and navy is
what he's calling "Claude's native colour." He wants a palette that is clearly,
defensibly different, grounded in the real Prowesstics brand rather than invented,
and nothing anyone could point to and say "this looks like a Claude template."

Standing rule for this project (already in his preferences): UI/UX should be
researched from real market players, not default/templated choices.

## New palette (already sampled directly from the real logo file `img/pwt.png`)

Brand colors, verified by pixel sampling: cyan `#2EBDD6`, amber `#F8BB5D`. Build the
whole theme around these two instead of terracotta/navy. Direction: a cool
charcoal/graphite enterprise look (the convention used by real industrial-IoT and
security-dashboard products — dark neutral chrome, cool light panels, one or two
accent colors used deliberately) rather than a warm editorial look.

Replace the `:root` custom properties (and the matching variables duplicated inside
`apps/prospc/` and `apps/proyield/`, which the brief for Part A noted also carry
their own copy of the theme) with:

```
--ground:   #F3F5F7   /* page background: cool light grey, NOT warm cream */
--panel:    #FFFFFF   /* card/panel background, unchanged */
--line:     #E2E8EE   /* borders: cool grey, not the old warm tan #E9D2B6 */
--ink:      #15191E   /* primary text / dark chrome: neutral charcoal, NOT navy */
--sub:      #5B6670   /* secondary text, cool grey */
--accent:   #2EBDD6   /* brand cyan: primary interactive color, replaces terracotta */
--accent2:  #F8BB5D   /* brand amber: secondary accent / warm highlight */
--danger:   #E14B4B   /* overdue/alert red, distinct from accent */
--success:  #2FAE6B   /* paid/pass green */
--info:     #1C96AC   /* deeper cyan for contrast on white, e.g. chart lines */
```

Rename `--navy` to `--ink` everywhere it is used for the dark chrome/topbar/text
color (grep the whole repo for `--navy` and `var(--navy)` — every module, every
embedded app, every inline style — and replace with the new token; do not leave a
variable named "navy" pointing at a non-navy color, that is confusing, rename it
properly). Same for `--accent` (now cyan, was terracotta) and `--coral`/`--due`
(fold into `--danger`), `--amber`/`--paid` etc. — consolidate the old 7-variable set
into the new one above without leaving unused legacy tokens behind.

Rules:
- The dark chrome (topbar, nav, any dark panel) must be neutral charcoal `--ink`,
  with zero blue bias — this is the whole point, it must not read as navy.
- Primary buttons, active tab state, the "on" state of chips/filters, and anything
  that was terracotta/accent before now uses the brand cyan.
- The logo (already swapped to the real transparent PNG with no white box behind it,
  do not reintroduce a background box around `.logo`) sits directly on the new
  charcoal topbar — confirm contrast is still good (it should be; the logo's own
  cyan/amber reads fine on neutral charcoal).
- Status colors (danger/success) stay semantically correct (red = bad/overdue, green
  = good/paid) but shifted to the hexes above so nothing matches the old palette by
  accident.
- Apply this everywhere — all 9 modules including ProScan AI, both embedded apps
  (ProSPC AI, ProYield AI), every chart/heatmap color, every chip/tag/badge. After
  changing it, grep the whole repo for the old hex values (`#0A1F44`, `#C2410C`,
  `#FFF6EC`, `#E9D2B6`, `#FF6B57`, `#FFB020` outside their new semantic role, etc.)
  to confirm nothing old survived anywhere, embedded apps included.
- Do not touch layout, spacing, radii, or the glass/blur treatment from Part A —
  this is a color-system swap only, on top of that existing structure.

## Live demo button: real blinking indicator + confirm it works

Harish's direction: the "Live demo" button should visually read as an actual live
camera feed indicator — blinking, like a camera's recording/cross-hair indicator —
and should be confirmed to actually do something when clicked (it already opens the
real in-browser YOLOX live-detection screen via `openLiveDemo()`; this needs to stay
working, just made more visibly "alive" as a control).

Build:
1. Add a small indicator inside the button: a solid red dot (`●`) that blinks on a
   slow, continuous CSS keyframe animation (fade or scale pulse, not jarring — think
   a real camera's REC light, roughly a 1.2-1.8s cycle), paired with a thin
   crosshair/reticle glyph (a small plus-shaped target mark, like a camera
   viewfinder) next to or behind the dot.
2. The blink must be a real CSS animation (`@keyframes`), not a static icon — verify
   it is actually animating when rendered, not just styled to look like it could.
3. Confirm `openLiveDemo()` still fires correctly on click (no regression from the
   Part A restyle or the palette change) and that clicking gives an obvious visible
   result (the real detection screen opens) — this is the same "every CTA must
   visibly answer" rule from Part C, applied here too.
4. Style the button and its indicator using the new palette (the dot can stay a true
   red for the "live/recording" cue regardless of the rest of the palette, same as a
   real camera's REC light would).

## Report back
List every file touched by the re-theme, confirm the grep-for-old-colors check came
back clean, and confirm the Live demo button's click behavior was tested and still
opens the real detection screen.
