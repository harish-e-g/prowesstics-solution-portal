# Models in the Live demo

The Live demo runs real open-source object detectors **in the browser**. Nothing is scripted and
nothing leaves the client's machine. The runtime and the model files are shipped inside this repo, so
no network call is made at inference time.

## Runtime

| Component | Version | Licence | Source |
|---|---|---|---|
| onnxruntime-web | 1.20.1 | MIT | https://www.npmjs.com/package/onnxruntime-web (files in `lib/ort/`) |

Backend: WebGPU where available, falling back to WASM. The WASM binaries ship in `lib/ort/`.

## Detectors (ensemble)

Two detectors run and their boxes are fused (IoU matching). Agreement is shown on screen:
"2 of 2 models agree" is drawn in full colour; a single-model detection is drawn thinner and marked
lower confidence.

| Role | Model | Version | Licence | Source | File |
|---|---|---|---|---|---|
| Detector A | YOLOX-Tiny | 0.1.1rc0 | Apache-2.0 | https://github.com/Megvii-BaseDetection/YOLOX | `models/yolox_tiny.onnx` |
| Detector B | YOLOX-Nano | 0.1.1rc0 | Apache-2.0 | https://github.com/Megvii-BaseDetection/YOLOX | `models/yolox_nano.onnx` |

Both are Apache-2.0 and distributable. **Ultralytics YOLO (v5/v8/11/26) is deliberately not used**: it
is AGPL-3.0 and a commercial sales tool would need an Ultralytics enterprise licence. Do not swap it in
without asking Harish.

The brief names RF-DETR (Nano/Small, Apache-2.0) as the intended Detector A. YOLOX-Tiny is used here as
a drop-in Apache-2.0 detector that is confirmed to load and run offline; RF-DETR can replace Detector A
once its ONNX export and licence file are confirmed and added to `models/` with an entry in this table.

Both detectors use COCO 80-class labels, 416x416 input, grid/stride decode, per-class NMS. General
models find people, vehicles and common objects in any video. Finding faults on a customer's own parts
needs a model trained on those parts, which is what Prowesstics builds.

## Not a browser model

SAM 3 (Meta, SAM License, commercial use allowed, weights gated) is a GPU-class model with a 1008 px
input. It is **not** a browser model and is not faked here. It is described in `SERVER_PLAN.md` as part
of a future ProVision inference service, with a panel on the Live demo page.
