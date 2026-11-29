# Client & partner logo sourcing — task for Claude Code

Harish confirmed: every company with a folder under his `3_Prowesstics/20-29 Clients & Partners`
tree already gave oral "yes, you can use our logo" permission at the first conversation, before
the folder was even created. That is the consent gate. So: **include every folder** in that tree
as a logo in the portal's "Trusted by" strip, with one exception below.

**Exclude: Poclain Hydraulics.** Harish's own standing rule (already in `logos/README.md`) is that
Poclain is a prospect and must never appear. That rule stands even with the "include all" instruction
above — it is a specific, written exception.

## Quality bar (do not skip this)

- Prefer the company's own official **SVG** logo from their live website (header or footer).
  If only a raster is available, use the **cleanest, highest-resolution official PNG/JPEG you can
  find on their own domain** — never a third-party logo-pack site, never Google Images search
  results, never Wikipedia.
- Do **not** upscale, AI-enhance, or "sharpen to 8K" any logo. A vector logo has no extra detail to
  reveal at higher resolution, and upscaling a raster invents pixels that were never part of the
  real trademark — that is a brand-accuracy risk, not a quality improvement. Ship the real asset at
  its real resolution, trimmed tight, transparent background preserved where the source has one.
- If a fetched logo is on a dark/colored background in its "default" export (e.g. a white wordmark
  meant for a dark header), check whether it will be legible on the **white** `--panel` background
  used in `logos/` strip. If the only official export is a light/reversed variant, flag it in your
  final report rather than silently shipping an invisible logo.
- Every logo gets saved to `logos/<shortcode>.svg` or `.png` and a matching entry added to the
  `CLIENTS` array near the top of `app.js`, per the format already documented in `logos/README.md`.
- If you cannot find a confident, official logo for a company (ambiguous name, site is unreachable,
  multiple unrelated companies share the name), **do not guess**. Skip it and list it by name in
  your final report so Harish can supply the file directly. A wrong company's logo is worse than a
  missing one.

## Already researched — use these directly

- **Sujan ContiTech** (Sujan ContiTech AVS Pvt Ltd): own distinct site at `sujancontitech.com`.
  Header logo SVG: `https://sujancontitech.com/wp-content/themes/super/template-parts/images/logo.svg`
  (orange "Sujan | Continental" wordmark with running-horse mark). Use this, not Continental's
  corporate logo — SCT markets under its own brand even though it's part of Continental's ContiTech
  division.
- **Rane** (Rane Steering Systems): official group site `ranegroup.com`. Only logo found there is a
  JPEG in the footer: `https://ranegroup.com/wp-content/uploads/2022/02/Rane_Group_Logo-pfz4h5nslhsr4e0n5cxw17aawtjx1rafgop65bobvu.jpeg`.
  Use the Rane Group mark (there is no separate Rane Steering Systems-only logo).
- **Webasto**: official site `webasto.com` (India page `webasto.com/en-in/`). Header logo:
  `webasto-logo-white-claim-pub.png` at a dynamicmedia URL on webasto.com — check this is NOT a
  white-on-transparent file before shipping; if it's white text, look for Webasto's standard
  colored/dark logo elsewhere on the site (press/newsroom pages) instead, since white-on-white
  would be invisible on the strip.
- **K-Indev** (confirmed by Harish to be **Indev Logistics**, not any unrelated "Indev Software"
  company): this is Kerry Indev Logistics, now renamed **K-Indev Logistics**. Sites:
  `kerryindev.com` (being phased out) and `k-indevlogistics.com` (current). Find their official logo
  on whichever of these actually resolves and has their mark.

## Everyone else

Go through every remaining folder name under `21 Clients` and `22 Partners & Vendors` (full list is
in that folder tree — read it directly rather than relying on this doc, in case anything changed).
For each: find the official company website (search if needed), confirm it's genuinely that company
(not a same-named unrelated business — this bit Harish once already on "K-Indev"), pull their real
logo per the quality bar above, and add it.

Known tricky names worth double-checking you have the right company (generic/ambiguous names):
APEX, CBS, GS, GRT, Frontier, M2P, MGM, dAxis, T2C, TABP, Zcodia, Espire, Elroi. If in doubt, skip
and report rather than guess.

## When done

Report: how many logos added, which ones you skipped and why, and which (if any) used a fallback
raster instead of an official SVG.
