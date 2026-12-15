# Prowesstics Solution Portal

Harish E G's sales tool for ProVision AI, shown to manufacturers and other buyers. It is built to feel
like a working industrial AI application, not a web page with a marketing video. Light "Sunrise Ops"
theme, UX 4 layout, Avenir only.

> This repo is the **Prowesstics Solution Portal** only (ProInspect AI, ProWMS AI, ProTrace AI,
> ProSPC AI, ProYield AI, ProMember AI, ProShield AI, ProSafe AI, ProFlow AI, ProDock AI, ProScan AI). It is **not**
> SalesDay / PERCH / PIP+ and shares no code, data or scope with that separate product.

**Live site:** https://harish-e-g.github.io/prowesstics-solution-portal/

## The eleven solutions

Each solution is designed from its end user's seat: the top blocks are that user's pains, the register
is what that user manages, and the picture answers that user's main planning question.

| Solution | End user | What it shows | Where it runs |
|---|---|---|---|
| ProInspect AI | Line supervisor | Child-part verification at assembly: units held, missing part and position, repeat station, rework | This repo (camera) |
| ProWMS AI | Stores manager | Warehouse by vision: picks against task, pallets held, bay occupancy, people in aisles | This repo (camera) |
| ProMember AI | Gym owner | Membership and access: fees due inside, renewals to chase, floor and staffing, misuse | This repo (camera) |
| ProShield AI | Loss prevention | Suspected miss-scans at the self-checkout, flagged for staff review. Flags the item, never the person | This repo (camera) |
| ProSafe AI | Safety officer | Fire and smoke: active alarm, time to detect, people in zone, responders, site zone map | This repo (camera) |
| ProFlow AI | Operations head | Service analytics from one camera on a service counter: service time, waiting, staff idle, customers served. Flags the process, never the person | This repo (camera, sample clip) |
| ProDock AI | Dock supervisor | Loading dock and forklift movement from one camera: bays open, forklift movements, pallets moved, time a bay stands idle | This repo (camera, sample clip) |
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

Every live feed (except the ProFlow AI and ProDock AI sample clips, see below) is a smooth H.264 MP4 (960x540, 25 fps, muted, looping) under an overlay canvas, with
overlays keyed to `video.currentTime`. Overlays flag the item or the event and box people neutrally;
faces are not blurred and no one is accused. Footage is free-licence stock from Pexels only, with the exception of the ProFlow AI and ProDock AI sample clips below.

| Feed | Pexels video id | Scene |
|---|---|---|
| ProInspect AI | 30288954 | Motor / child-part engine assembly |
| ProWMS AI | 4292300 | Warehouse aisle, picker at a bay |
| ProMember AI | 4945129, 4945128 | Training at the gym (two camera angles) |
| ProShield AI | 7457422 | Self-checkout (third-party screen masked on canvas) |
| ProSafe AI | 11584957 | Drone footage of a building fire and smoke |
| Live demo samples | 39238831 | Supermarket frame and a short aisle clip |
| ProWMS AI, CAM-13 staging floor | 32243651 | Forklift and workers on a staging floor, fixed camera, same plant as CAM-14 |
| ProWMS AI, CAM-14 dispatch | 32268407 | Forklift loading reels, high fixed camera |
| ProShield AI, CAM-07 till | 39221979 | Staffed supermarket till and queue, fixed camera; store logo and a phone advert blurred |
| ProShield AI, CAM-09 checkout row | 39221981 | Busy row of supermarket checkouts, fixed camera; store logo blurred |
| ProFlow AI | not Pexels | `media/flow_counter.mp4`, 1138x640, 59.5 s, no audio. Kirana-style grocery service counter, one staff member serving one customer. Carries its own baked-in analytics panel |
| ProDock AI | not Pexels | `media/dock_forklift.mp4`, 554x308, 15.9 s, no audio. Warehouse loading dock with a forklift and pallets, raw camera picture only. The bay labels and keypoints are part of the picture and cannot be removed, so the portal draws nothing over it |

### Source and permission (ProFlow AI and ProDock AI clips)

The two clips are third-party sample demonstrations, not free-licence stock.

- `flow_counter.mp4` is from a vendor demonstration video of AI service-counter analytics. The vendor name and phone number were removed from the cut and the vendor end cards were cut. No vendor name is shown on screen.
- `dock_forklift.mp4` is the raw camera part of a Rerun demonstration video; its file metadata said "Camera footage from D-Link Business Canada. Analysis and visualization in Rerun." The 3D reconstruction panel, the explainer cards and the title were cut. No vendor name is shown on screen.

**Permission:** Harish confirmed on 15-12-2026 that the rights to show both clips publicly are in place. Both clips already carry their own graphics, so ProFlow AI and ProDock AI draw nothing on their canvas and keep their labels under the picture.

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
