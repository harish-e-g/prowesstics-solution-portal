# PORTAL_TASK_REV6_SAM3.md — Real SAM 3 segmentation in ProScan AI (personal-project scope)

Scope note: this is Harish's personal exploration, kept to his own fork/repo, not a Prowesstics-company commitment. Do not fake this capability — if the live API call fails for any reason (bad key, quota, network), show a clear "segmentation unavailable" state, never a canned/static mask.

## What this adds

ProScan AI's uploaded-video path currently runs the real in-browser YOLOX ensemble (documented in MODELS.md) for object detection, and explicitly does NOT run SAM 3 (SAM 3 can't run client-side — gated weights, GPU-class model). That YOLOX part is correct and must stay as-is.

This task adds a genuinely real SAM 3 segmentation option, called via a hosted API over the network — not run in-browser, not faked:

- Provider: Roboflow Serverless Inference API (`https://detect.roboflow.com` / their documented SAM3 endpoint). Reference: https://docs.roboflow.com/deploy/supported-models/sam3
- The browser calls this endpoint directly over `fetch()` with a user-supplied API key. No backend server needed for this — the static site can call it as-is.

## UI

- In ProScan AI, add a "Deep segmentation (SAM 3)" toggle, off by default, next to the existing YOLOX detection toggle.
- First time it's switched on, show a one-time settings field: "Roboflow API key" (text input) with a short note: "Get a free key at roboflow.com — stored only in this browser, never sent anywhere but Roboflow's API, never committed to the repo." Store it in `localStorage` only (key name e.g. `prowesstics_roboflow_key`). Never hardcode a key in source. Never log it to console.
- If no key is set and the toggle is on, show "Add your Roboflow API key to enable SAM 3" instead of calling the API.

## Call flow

- On a frame (or the uploaded image/video's extracted keyframe), POST to the Roboflow SAM3 endpoint with the stored API key and a text prompt built from whatever the user is inspecting (e.g. the object class YOLOX already detected, or a free-text box letting the user type a prompt like "missing bolt" / "person" / "pallet").
- Render the returned mask(s) as an overlay on top of the existing YOLOX boxes (different visual treatment — e.g. translucent fill for SAM 3 masks vs. the existing bounding-box style for YOLOX, so it's clear which engine produced which overlay).
- Label the overlay honestly in the UI: small badge reading "SAM 3 · Roboflow API" so it's never confused with the in-browser YOLOX pass.
- Handle and surface real errors: invalid key (401), quota/rate limit (429), network failure — show the actual reason in the UI, never a silent fallback to a fake mask.

## Cost/quota honesty

Add a one-line note in the settings panel: "Roboflow bills API usage beyond its free tier — check your own Roboflow dashboard for usage." Do not promise unlimited free use.

## Docs

Update MODELS.md: add a "SAM 3 (optional, personal use)" section stating it runs via the Roboflow hosted API with a user-supplied key, not client-side, not bundled, off by default. Remove the earlier "deferred to server-side, not yet built" language for SAM 3 and replace it with this actually-shipped path, while leaving the YOLOX section untouched.

## Verification before pushing

1. With no key set and toggle on: confirm the UI asks for a key, makes no network call.
2. With a real free-tier key: toggle on, run on a sample frame, confirm a real mask renders (not a placeholder shape) and the "SAM 3 · Roboflow API" badge shows.
3. Temporarily break the key (one wrong character): confirm the UI shows a real error, not a silent fake result.
4. Confirm no API key string appears anywhere in the committed source (grep the diff before pushing).
