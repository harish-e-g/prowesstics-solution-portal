# Rev 3 task brief: Upload & Analyze module + glass/glossy UI restyle

Two independent pieces of work. Do the UI restyle across the whole portal first since
it touches every screen; then add the new module using the restyled component library
so it is glass-styled from day one, not retrofitted.

---

## Part A — Global UI restyle: glass / glossy design DNA

Direction from Harish: every rectangular box, card, chip, button and panel currently
has sharp corners. Restyle the whole portal (all 8 modules, every screen: dashboards,
KPI tiles, nav tabs, tables, timeline/feed cards, modals, buttons, quick-question
chips, bounding-box overlay labels) with:

- **Rounded corners and fillets everywhere.** No sharp rectangles left anywhere in the
  app. Suggested radii: 16-20px on cards/panels/modals, 10-12px on buttons/chips/tags,
  full pill shape on small status tags and the quick-question chips.
- **Glass surface treatment**: semi-transparent panel backgrounds (roughly 65-85%
  opacity) + `backdrop-filter: blur(14-20px)` + a 1px low-opacity light border to read
  as a glass edge + a soft multi-layer box-shadow for elevation (a faint top highlight
  plus a soft drop shadow reads as "glossy").
- Keep the existing Sunrise Ops palette unchanged (`--navy:#0A1F44; --accent:#C2410C;
  --coral:#FF6B57; --amber:#FFB020; --teal:#19B8C2; --green:#7ED957; --paid:#1E7448;
  --due:#B4232D;`). This is a surface/material restyle, not a rebrand — colors stay,
  only the panel/box treatment changes.
- Keep text contrast legible: do not let blur or transparency wash out numbers, KPI
  values or table text. Test every tile against its background.
- Apply uniformly: if one card type gets the glass treatment, every instance of that
  pattern across every module gets it too — do not leave some screens flat while
  others are glassy (Harish's standing instruction: a design fix found on one page
  applies everywhere, not page by page).
- No layout, copy, or functional changes in this part — surface restyle only.

Centralize this in the existing CSS custom properties / shared classes in `index.html`
so every module embed inherits it rather than hand-styling each `apps/*/index.html`
separately where avoidable.

---

## Part B — New module: Upload & Analyze (working name "ProScan AI")

Scope, from Harish: a module where the user uploads either an Excel file, a Word
file, or a short video (max 10 minutes, max 1GB), and the system analyzes it and
produces engineering analytics and insights about what it shows. "The concept is
anything and everything" — this is a general-purpose analysis tool, not scoped to
one specific use case or industry. It should figure out what the input is about and
report accordingly, rather than assuming one fixed scenario.

**Keep this honest, matching the house rule already followed for the Live demo and
for ProTrace's pending-cockpit panel — real capability only, clearly labelled, no
faked AI.**

### Video path (reuse what already exists)
The portal already runs a real in-browser object detector: YOLOX-Tiny + YOLOX-Nano
ensemble via onnxruntime-web, documented in `MODELS.md`, used today in `livedemo.js`.
Reuse that exact pipeline for uploaded video, not a new/different model:
1. Accept a video file upload, enforce the 10-minute / 1GB caps client-side with a
   clear error if exceeded.
2. Sample frames from the uploaded video (e.g. every N seconds) and run them through
   the existing `detect()` pipeline in `livedemo.js`.
3. Aggregate results into: per-class object counts over the whole video, a timeline
   of when each class appears/disappears, and a confidence/agreement summary (reuse
   the existing "2 of 2 models agree" language).
4. Generate a plain-language narrative that infers what the footage is likely about
   from the dominant detected classes (e.g. mostly `person` + `suitcase`/`handbag` in
   a corridor reads as a passage/entry scenario; mostly vehicles reads as a yard or
   loading-dock scenario; mostly `bottle`/`cup`/kitchen objects reads as a different
   setting entirely) — keep this inference visibly a heuristic based on detected
   COCO classes, not a claim that the model "understands" the footage semantically.
5. Label the detector plainly on screen, same as the Live demo page: "Detection:
   YOLOX-Tiny + YOLOX-Nano ensemble, running in your browser. See MODELS.md."
6. Do NOT claim or simulate SAM 3 segmentation. SAM 3 is documented in
   `SERVER_PLAN.md` as a GPU-class, server-side future capability and is not a
   browser model. If segmentation-level analysis is wanted here, show the same kind
   of honest pending-panel pattern used for ProTrace's cockpit link: state plainly
   that pixel-level segmentation (SAM 3) is part of the planned ProVision inference
   service, not available in this client-side demo today, with no fake overlay.

### Excel / Word path
This is a different, non-visual kind of input and should be handled as such, not
forced through the vision pipeline:
1. Parse `.xlsx`/`.csv` client-side (e.g. SheetJS) and `.docx` client-side (e.g.
   mammoth.js) — no server, consistent with the rest of this static portal.
2. Produce a lightweight data/content summary: for spreadsheets, column types, row
   counts, basic stats (min/max/avg on numeric columns), and any obvious
   engineering-relevant fields (dates, quantities, tolerances, pass/fail columns) if
   present; for Word docs, a structural summary (headings, word count, any tables
   found) plus key terms.
3. Present this as a distinct "document insights" report, visually consistent with
   the video report but clearly not claiming object detection happened on a document.

### UI
Build this module's screens using the Part A glass/rounded design system from the
start (upload dropzone, progress/processing state, results dashboard with KPI tiles,
timeline, and narrative summary panel).

### Integration
Add it as a ninth entry in the `MODULES`/`ORDER` structure in `app.js` alongside the
existing eight, named `ProScan AI` (or propose a better name if one fits the existing
naming pattern better — confirm with Harish before finalizing the name, everything
else can proceed without waiting on that).

---

## Final report
When done, report back (same format as the logos task): what was built, any
limitations (e.g. large-video performance in a browser tab, realistic frame-sampling
rate), and anything that needs Harish's input before shipping further (e.g. the final
module name, or whether the Excel/Word path needs a different visual treatment).

---

## Part C — Make every CTA visibly answer, everywhere, and lock down naming/scope

Harish's concern, verified live on the deployed site: the "ASK · PICK A QUESTION"
chips ARE correctly wired (confirmed by testing "Who has not paid and is inside now?"
on ProMember AI — it correctly filtered the register to the right 5 members). The
problem is not logic, it is visibility: the filtered result lands in a register table
far below the fold with nothing visibly tying it back to the question that was
clicked, and the separate filter-chip row above the register ("All 15" / "Inside now"
/ "Fees due") keeps showing "All 15" as selected even when an Ask-question filter is
active — so to someone watching a live client demo, clicking a question looks like it
did nothing. This is a client-facing demo tool; a CTA that does not visibly answer is
worse than no CTA. Fix this everywhere it exists, not just on ProMember AI:

1. When an Ask question is clicked, make the answer immediately obvious without
   scrolling: e.g. show an inline result strip directly under the ASK panel
   ("5 members: Sanjay P, Meera S, Karthik M, Priya N, Vikram S" or similar, pulled
   from the same filtered list already computed), AND smooth-scroll the register
   into view with a brief highlight border/pulse so the cause-and-effect is visible
   even on a long page.
2. Fix the filter-chip row so it correctly reflects state: when an Ask-question
   filter is active, the "All / Inside now / Fees due" row should not show "All" as
   falsely selected. Either deselect those chips entirely while an Ask filter is
   active, or replace the row with a small "Answering: <question text> ✕" label that
   clears back to "All" when dismissed.
3. Audit every module for the same class of bug, not just the Ask panel: this
   applies to ProInspect AI, ProWMS AI, ProShield AI, ProSafe AI (all five
   camera-kind modules share this Ask pattern — same fix across all five, identical
   behavior, do not leave one inconsistent). Also check ProSPC and ProYield's own
   internal dashboards (embedded apps, separate HTML/JS) for any button, filter chip,
   or quick-action control that looks clickable but produces no visible change —
   list anything found and fix or clearly disable it (a demo tool should never have
   a dead-looking live button). Same for ProTrace AI's panel.
4. General rule going forward for this portal: every clickable control must produce
   a visible, correct result the first time it is clicked, with no scrolling required
   to notice that something happened. This is a sales demo shown live to client
   stakeholders — a control that looks wired but gives no visible feedback reads as
   broken software in front of a prospect, regardless of what the code is actually
   doing underneath.

### Naming and scope hygiene (separate from the above)

Confirmed explicitly by Harish: **SalesDay Demo App** and **Prowesstics Solution
Portal** are two separate, unrelated products in two separate repos/folders. Nothing
from one should be assumed to apply to the other. For this repo specifically:

1. Add a one-line clarification near the top of `README.md`: this repo is the
   Prowesstics Solution Portal only (ProInspect AI, ProWMS AI, ProTrace AI, ProSPC,
   ProYield, ProMember AI, ProShield AI, ProSafe AI); it is not SalesDay / PERCH /
   PIP+ and does not share code, data, or scope with that product.
2. Sweep the whole repo (`index.html`, `app.js`, every file under `apps/`, every
   `.md` file) for any leftover inconsistent naming — old working names, typos in a
   module name, a module missing its "AI" suffix (already fixed for ProSPC/ProYield
   in a prior commit — confirm it stuck), or any copy that doesn't match the current
   8-module list exactly. Report anything found and fixed.
3. This naming-consistency check is a standing rule for this repo going forward:
   whenever a module name, label, or CTA copy changes, grep the whole repo for the
   old string to make sure nothing was missed, the same way the ProSPC/ProYield AI
   suffix fix was swept across every file that referenced it.

---

## Part D — Real, appropriate footage in every camera module (do this FIRST)

**Highest priority. Do this before Parts A, B and C.** This was a live, public,
client-facing issue: three of the five camera-based modules were using footage that
should never appear in a professional sales demo, or that undercuts the product's
own claimed capability. An interim commit (`c7922ff`) has already swapped all three
to a neutral on-brand placeholder clip so nothing embarrassing is live. That
placeholder is not a long-term fix — replace it with real, correct footage.

Findings from a full audit of every camera module's footage (not just one example —
every module was checked frame by frame):

1. **ProMember AI** (`media/gym_wide.mp4`, `media/gym_close.mp4`) — REPLACED,
   placeholder live now. The footage was a romantic couple's-workout stock video
   (close, smiling, intimate throughout), not neutral gym-floor security footage.
   Needs: real gym footage showing ordinary members training individually, an entry/
   turnstile area, a free-weights floor, and cardio machines — three genuinely
   distinct scenes, not one clip reused across all three camera labels.

2. **ProShield AI** (`media/shop.mp4`) — REPLACED, placeholder live now. The footage
   showed a real, identifiable Costco store (branded self-checkout screen, Costco
   signage) with real bystanders' faces visible. Two separate problems: brand/
   trademark risk (looks like Prowesstics filmed inside or is affiliated with
   Costco, which is false and not ours to imply) and a privacy concern (real
   strangers captured incidentally on the internet, repurposed as "security camera"
   footage in a commercial sales tool). Needs: generic, brand-neutral retail
   self-checkout footage with no visible third-party logos/signage and no clearly
   resolvable faces (crop, blur, or pick an angle/distance where faces are not
   identifiable) — three distinct scenes for Lane 3, Lane 1, and the exit.

3. **ProSafe AI** (`media/fire.mp4`) — REPLACED, placeholder live now. The footage
   showed a fully involved structure fire with multiple fire trucks and firefighters
   already on scene. This directly contradicts the module's own pitch ("4 s smoke to
   alarm" / early detection) — a prospect watching this demo would reasonably ask why
   the detection footage shows a disaster that's already fully developed with
   trucks already there, rather than the early-stage smoke the product claims to
   catch. Needs: footage showing an early/incipient smoke or small-fire stage in an
   industrial dry-store setting, consistent with the claimed 4-second detection
   window — distinct clips for Zone D4, D4 North, and the D4 exit.

4. **ProInspect AI** (`media/asm.mp4`) and **ProWMS AI** (`media/wh.mp4`) — content
   is fine, NOT replaced. Real factory-assembly and real warehouse-aisle footage,
   matching the quality Harish called out as good on the "bolt finding" clip. Keep
   these. They still have the same structural issue as the other three though (see
   next point).

5. **Systemic issue across all five camera modules, including the two with
   acceptable content**: every module reuses exactly one video clip, looped,
   relabeled across 2-3 different "camera" names (e.g. ProInspect's `asm.mp4` plays
   identically for ST-4, ST-2 and ST-7; ProWMS's `wh.mp4` plays identically for
   Aisle A, Aisle B and Dispatch). This is not realistic — different labeled cameras
   must show genuinely different footage of genuinely different areas/angles, same
   as a real multi-camera site would. Source at least 2-3 distinct real clips per
   module so every labeled camera feed is visually different from its siblings.
   This applies to ProInspect AI and ProWMS AI too, even though their current single
   clip is otherwise fine content-wise.

6. Also check ProTrace AI (external cockpit link, no local video) and ProSPC /
   ProYield (embedded dashboard apps) for any still images, icons, or sample screens
   with the same class of problem (real identifiable people, real third-party
   brands, or a scenario that contradicts the product's claim) even though they
   don't use the `media/*.mp4` files. Report anything found.

### Sourcing standard (Harish's explicit direction)

- **Real footage only** — actually filmed or screen-recorded video. No AI-generated,
  CGI, or synthetic-looking footage of any kind.
- Free stock video sites or YouTube downloads/screen-recordings are fine as sources.
- If a licensing/IP question comes up for a specific clip, flag it in the final
  report rather than skipping the clip — Harish will handle any IP matter directly
  with the content creator, it is not a blocker for sourcing.
- No visible third-party brand names, logos, or signage in any clip (the Costco
  issue above is the reason).
- No clearly identifiable real bystanders' faces in footage used for this portal.
- Footage must plausibly support the specific capability being demonstrated — don't
  pick a clip just because it's the right general subject (gym, warehouse, fire) if
  it contradicts what that module claims to do.

### Report back
In the final report for this task, list every clip replaced, its source, and confirm
each one was checked against the standard above (real, no brand exposure, no
identifiable faces, consistent with the module's pitch). Flag anything uncertain
rather than guessing.
