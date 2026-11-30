# PORTAL_TASK_REV5.md — Per-camera real footage, bolt-marker fix, 20s floor, full glossy re-theme

Run this AFTER Part D of REV3 and REV4 if those are mid-flight; if not yet started, this brief now supersedes them for footage/theme — do this instead, in this order. This is a standing-rule task: everything here applies across ALL 9 modules (ProInspect, ProWMS, ProTrace, ProSPC, ProYield, ProMember, ProShield, ProSafe, ProScan), not just the module named as the example.

## Confirmed by direct inspection just now (ffprobe on the live repo)

| file | used by | duration | problem |
|---|---|---|---|
| media/_placeholder.mp4 | ProMember (3 cams), ProShield (3 cams), ProSafe (3 cams) | 6.0s | same 6s clip looping on every camera tile in 3 modules — no real footage at all |
| media/asm.mp4 | ProInspect (3 cams: ST-4, ST-2, ST-7) | 18.6s | same single clip on all 3 camera tiles, and under the 20s floor |
| media/wh.mp4 | ProWMS (3 cams: Aisle A, Aisle B, Dispatch) | 10.68s | same single clip on all 3 camera tiles, well under the 20s floor |
| media/gym_wide.mp4, gym_close.mp4 | not currently wired to any feed (orphaned after the safety swap) | 29.5s / 33s | real gym length footage exists but isn't in use — must be replaced with clean content, not reused as-is per the earlier safety finding |
| media/fire.mp4 | not currently wired (orphaned after the safety swap) | 60s | same — replace with content that doesn't show a fire already raging |

This matches every complaint in the user's message exactly: 3 cameras per module playing the *same* video is real and repo-wide, not isolated to the gym.

## Part 1 — Hard rule: one distinct clip per camera tile, 20s minimum, everywhere

- No two camera tiles anywhere in the app may point at the same `src`. Every `feeds.big` and every entry in `feeds.smalls`, across all 9 modules, gets its own file.
- Every video file used as a camera feed must be >= 20 seconds. Anything shorter is not acceptable — pad by sourcing a longer real clip, never by looping/stretching a short one (a looped 6s clip is not a 20s clip and must not be used to satisfy this rule).
- Source real, non-CGI footage only (per the standing safety rule already in PORTAL_TASK_REV3.md Part D): free-to-reuse stock/creative-commons industrial, retail, warehouse, gym and logistics video, or screen-recorded public demo footage. No third-party brand names/logos visible, no identifiable faces where avoidable, content must visually match what that camera claims to monitor. IP risk is pre-authorized by Harish — do not hold up delivery over it.
- Each module's cameras must show genuinely different vantage points/activity consistent with their labels (e.g. ProWMS: Aisle A picking, Aisle B racking, Dispatch loading — not the same aisle shot three times).
- Sweep the whole repo (`grep -rn "src:'media/" app.js` plus any embedded apps/prospc, apps/proyield feeds) and fix every instance, not just the five modules in the table above.
- Rebuild the gym (ProMember) and ProShield/ProSafe feeds from scratch with distinct real footage per camera — these currently run the placeholder because the original clips were pulled for safety reasons (kissing/same-outfit footage in gym, Costco branding in ProShield, already-raging fire in ProSafe). Do not restore the original flagged clips.

## Part 2 — ProInspect bolt-detection overlay: fix the marker shape and highlight logic

Current behavior highlights/boxes the whole mother-part region. Required behavior:
- Each of the 4 bolt positions gets its own small marker with rounded corners/fillets (not sharp rectangles) — a rounded-rect or capsule shape per bolt position, consistently sized and placed at the actual bolt locations on the part.
- Only the bolt(s) that are actually missing/flagged get highlighted (filled or colored outline, e.g. the existing red/amber alert color) with the "MISSING" label attached to that one marker.
- The 3 bolts that are present must be shown as neutral/quiet markers (thin outline, low-opacity, no alert color, no label) — not hidden, just not shouting. This makes the view read instantly as "3 fine, 1 missing" instead of one big red box over the whole part.
- Apply the same rounded-marker + only-flag-the-fault logic anywhere else in the app that draws a found/missing overlay on a part or shelf position (ProWMS pick-slot markers, ProTrace component markers, etc. — audit for the same pattern, per the standing "fix it everywhere, not just the example" rule).

## Part 3 — Full glossy/glass re-theme (color palette may change)

The current theme pass (Part A of REV3) added rounded corners and some blur but does not read as glossy. Go further:
- You may change the color palette itself if it serves the glossy/glass goal better than the current cyan/amber set — the only hard constraints are: no navy (`#0A1F44` family), nothing that reads as a stock Claude-orange/Claude-cream look, must still pass as clearly NOT Claude-generated to an outside viewer, and the Prowesstics cyan/amber brand colors from the logo (`#2EBDD6`, `#F8BB5D`) should still appear somewhere as accents even if they aren't the dominant surface colors.
- Glossy finish means: real specular highlights on panel tops (subtle light-angle gradient, not flat fill), soft multi-layer shadows for depth, glass panels with visible blur + a thin light border catching the "edge", buttons/chips with a subtle inner highlight so they read as physical glossy surfaces, not flat material-design chips.
- Apply uniformly across all 9 modules, the dashboards, charts/heatmaps, the topbar, and both embedded apps (apps/prospc, apps/proyield) — sweep for leftover flat/matte components after the pass and fix stragglers.
- Keep the Live demo blinking REC-dot + crosshair spec from PORTAL_TASK_REV4.md if that part hasn't shipped yet; fold it into this same pass.

## Verification before pushing

1. `grep -n "src:'media/" app.js` — confirm no `src` value repeats within any one module's `feeds` block.
2. `ffprobe` every file referenced by a `feeds` block — confirm every one reports >= 20.0s.
3. Open ProInspect live view, trigger a missing-bolt case — confirm 4 rounded markers are visible, only the missing one is highlighted/labelled.
4. Visually confirm the glossy pass (specular highlight + blur + soft shadow) on at least one panel per module.
5. Commit and push after each part (footage, bolt-marker fix, re-theme) so progress isn't lost in one giant commit.
