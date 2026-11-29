# ProVision inference service: server plan

The Live demo in this repo runs small detectors (YOLOX) fully in the browser, offline. Some models are
too large for the browser and need a GPU. This note describes a small service the Live demo page could
call later, so the page can offer text-prompted detection ("find every bolt") without faking it today.

## Why a server

- **SAM 3** (Meta, SAM License, commercial use allowed, weights gated): a GPU-class, promptable
  segmentation and detection model with a 1008 px input. It cannot run in a browser. It enables
  text-prompted detection: a client types "find every bolt" or "count the pallets" and the model
  returns masks and boxes.
- Larger, more accurate detectors (RF-DETR Large, YOLOX-X) and tracking over long video also run better
  on a GPU than in WASM.

## Shape of the service

- A small FastAPI (or Node) service behind the portal, on a GPU host (for example a Railway or a cloud
  GPU instance), holding SAM 3 plus the detectors in memory.
- Endpoints:
  - `POST /detect` (image or frame, optional text prompt) -> boxes, masks, labels, scores.
  - `POST /track` (short clip) -> tracks, counts, dwell, line crossings.
- The browser Live demo keeps running the small models with no upload. When a client opts in and
  accepts that their frame is sent to the service, the page can call `/detect` for the heavier,
  prompt-driven result. The opt-in and "leaves your machine" notice must be explicit.
- Weights stay on the server; the SAM License and each model's licence are recorded alongside, mirroring
  `MODELS.md`.

## What to build first

1. `/detect` with one detector, no prompt, to prove the round trip and the opt-in flow.
2. Add SAM 3 behind a text prompt.
3. Add `/track` for clips.

Nothing in this plan changes the in-browser demo, which stays offline and private by default.
