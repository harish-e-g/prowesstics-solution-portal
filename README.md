# Prowesstics Solution Portal

Harish E G's sales tool for ProVision AI, shown to manufacturers and other buyers. It is built to feel
like a working industrial AI application, not a web page with a marketing video. Light "Sunrise Ops"
theme, UX 4 layout, Avenir only.

> This repo is the **Prowesstics Solution Portal** only (ProInspect AI, ProWMS AI, ProTrace AI,
> ProSPC AI, ProYield AI, ProMember AI, ProShield AI, ProSafe AI, ProFlow AI, ProScan AI). It is **not**
> SalesDay / PERCH / PIP+ and shares no code, data or scope with that separate product.

**Live site:** https://harish-e-g.github.io/prowesstics-solution-portal/

## The ten solutions

Each solution is designed from its end user's seat: the top blocks are that user's pains, the register
is what that user manages, and the picture answers that user's main planning question.

| Solution | End user | What it shows | Where it runs |
|---|---|---|---|
| ProInspect AI | Line supervisor | Child-part verification at assembly: units held, missing part and position, repeat station, rework | This repo (camera) |
| ProWMS AI | Stores manager | Warehouse by vision: picks against task, pallets held, bay occupancy, people in aisles | This repo (camera) |
| ProMember AI | Gym owner | Membership and access: fees due inside, renewals to chase, floor and staffing, misuse | This repo (camera) |
| ProShield AI | Loss prevention | Suspected miss-scans at the self-checkout, flagged for staff review. Flags the item, never the person | This repo (camera) |
| ProSafe AI | Safety officer | Fire and smoke: active alarm, time to detect, people in zone, responders, site zone map | This repo (camera) |
| ProFlow AI | Operations head | Service and movement analytics from one camera: a service counter (service time, waiting, staff idle) and a loading dock (forklift movements, bays, pallets moved). Flags the process, never the person. Two feeds, one module: select the small feed to swap it onto the large screen | This repo (camera, sample clips) |
| ProTrace AI | Quality head | Station verification cockpit | External app (Railway), opens from a panel |
| ProSPC AI | Operator, quality engineer | Statistical process control dashboard | Embedded from `apps/prospc/`, Sunrise theme |
| ProYield AI | Plant head, finance | Live line and yield / scrap dashboard | Embedded from `apps/proyield/`, Sunrise theme |
| ProScan AI | Any team | Upload a spreadsheet, Word doc or short video and get analytics in the browser | This repo (upload tool) |

Every camera solution has four views: **Live** (the UX 4 screen), **Records** (the register and a
per-record page), **Reports** (the periodic note) and **Actions** (a log of every action taken). No
alert or row is a dead end: each carries real action buttons (WhatsApp `wa.me`, Email `mailto`, Call
`tel`) that open a ready, polite draft. The demo says "draft opened", never "sent": a named manager
decides and sends.

## Live demo (real models, in the browser)

The **Live demo** button runs two open-source detectors on an uploaded image or video, or a sample,
entirely in the browser with onnxruntime-web. Nothing is scripted and nothing leaves the machine. The
two models ensemble and show agreement, with an IoU tracker for unique counts and a zone you can draw.
See `MODELS.md` for the models, versions, licences and sources, and `SERVER_PLAN.md` for the GPU
service (SAM 3) that would add text-prompted detection later.

## Footage

Every live feed (except the two ProFlow AI sample clips, see below) is a smooth H.264 MP4 (960x540, 25 fps, muted, looping) under an overlay canvas, with
overlays keyed to `video.currentTime`. Overlays flag the item or the event and box people neutrally;
faces are not blurred and no one is accused. Footage is free-licence stock from Pexels only, with the one exception of the two ProFlow AI sample clips below.

| Feed | Pexels video id | Scene |
|---|---|---|
| ProInspect AI | 30288954 | Motor / child-part engine assembly |
| ProWMS AI | 4292300 | Warehouse aisle, picker at a bay |
| ProMember AI | 4945129, 4945128 | Training at the gym (two camera angles) |
| ProShield AI | 7457422 | Self-checkout (third-party screen masked on canvas) |
| ProSafe AI | 11584957 | Drone footage of a building fire and smoke |
| Live demo samples | 39238831 | Supermarket frame and a short aisle clip |
| ProFlow AI, counter | not Pexels | `media/flow_counter.mp4`, 1138x640, 59.5 s, no audio. Kirana-style grocery service counter, one staff member serving one customer. Carries its own baked-in analytics panel |
| ProFlow AI, dock | not Pexels | `media/flow_dock.mp4`, 640x800 (portrait), 42 s, no audio. Warehouse loading dock with a forklift and pallet. Carries its own Keypoints and 3D Reconstruction panels and explainer cards |

### Source and permission (ProFlow AI clips)

The two ProFlow AI clips are third-party sample demonstrations, not free-licence stock.

- `flow_counter.mp4` is from a vendor demonstration video of AI service-counter analytics. The vendor name and phone number were removed from the cut and the vendor end cards were cut. No vendor name is shown on screen.
- `flow_dock.mp4` is a Rerun demonstration video. Its file metadata says "Camera footage from D-Link Business Canada. Analysis and visualization in Rerun."

**Permission to show them publicly is NOT YET CONFIRMED.** Do not push the site with these two files until Harish confirms rights. Until then they are listed in `.gitignore` (delete those two lines once rights are confirmed). Because both clips already carry their own overlays, ProFlow AI draws nothing on its canvas and keeps its labels under the picture.

## Honest notes

- All people, members and figures are fictional samples and the footer says so. Blood group is health
  information: sample people only, never real names.
- Detections, counts and dashboard figures in the modules are a scripted illustration of the workflow.
  The Live demo, in contrast, runs real models on the client's own file.
- No SMS, WhatsApp message or email is actually sent anywhere in the modules.

## Structure

```
index.html      portal shell
app.js          the engine and every module's data, dashboard and actions
livedemo.js     in-browser detection (onnxruntime-web + YOLOX)
proscan.js      ProScan AI: upload & analyze (video reuses the YOLOX pipeline; Excel via SheetJS, Word via mammoth.js)
fonts.css       Avenir, embedded
img/            logo
media/          MP4 feeds and Live demo sample files
lib/ort/        onnxruntime-web runtime (shipped, no CDN at run time)
models/         YOLOX ONNX models (Apache-2.0)
logos/          confirmed client logos (empty until Harish supplies them)
apps/prospc/    ProSPC AI dashboard, embedded, Sunrise theme, Chart.js bundled locally
apps/proyield/  ProYield AI dashboard, embedded, Sunrise theme
footage/        raw source clips from Pexels (gitignored; only media/ ships)
```

## Run locally

```
python3 -m http.server 8090
```

Then open http://localhost:8090. The Live demo loads its models from `models/` and runs on WebGPU where
available, falling back to WASM.

## Hosting

Static files served by GitHub Pages from the `main` branch root. The runtime and model files ship in
the repo, so the Live demo works offline. No database or server is needed for this version.
