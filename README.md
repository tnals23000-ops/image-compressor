# FrameFit · S002 target-size photo compressor

An original, local-first tool for making one photo fit a file-size limit, saved as JPEG. Korean by default, with an English toggle. **Ad-free functional preview; not fully launch-validated.**

## Run locally

Requires Node.js 22+ (exercised with Node 24.19.0). No backend, API keys, account or production runtime dependencies.

```bash
npm ci
npm start
```

Open `http://127.0.0.1:4173`. Stop with Ctrl+C. The bundled server binds loopback only and is a local development server, not a production host. Do not deploy the entire repository: the runtime needs only `index.html` and `src/`.

## What it does

- One JPEG/JPG, PNG or WebP up to **10,000,000 bytes and 20,000,000 pixels**; format is sniffed from header bytes (not the extension) and then really decoded. HEIC/HEIF is attempted only when the browser can decode it; otherwise the user gets iPhone format guidance.
- 50 / 100 / 200KB presets, default 100KB; custom whole-number 10–1000KB. **1KB = 1,000 bytes**. Aim at or below the limit, not exact padding.
- Apply orientation, then search JPEG quality at the same displayed dimensions. Quality floor 0.35, ceiling 0.95, eight bounded search steps. Browser encoders may differ.
- If quality alone cannot fit, display a proposed aspect-ratio-preserving size. A smaller Canvas is created **only after explicit acceptance**. Further reduction, if necessary, requires another acceptance.
- Exact before/after bytes, KB, dimensions, savings and pixel-dimension-change notice; only validated output can be downloaded.
- **Phone saves to Photos/Gallery, not the downloads folder**: on iPhone/iPad/iPod/Android (or any coarse-pointer device) the save button opens the share sheet synchronously with the compressed file; if the sheet cannot open, the page keeps the file download and shows the result large in a preview modal to long-press and save. Desktop keeps the instant file download. (`navigator.share` is stubbed in the automated tests; physical-device gallery saving is still unverified.)
- An already-small **JPEG** original is saved unchanged **with its metadata retained**. PNG/WebP are always re-encoded to JPEG (transparent areas become white); re-encoded output does not copy original EXIF. Compression is lossy; inspect faces/text and the destination’s requirements yourself.
- No PDF/GIF or other formats, batching, ZIP, cropping, AI, server uploads, ads or live analytics. Output is always JPEG at or below the target bytes.

## Verify

```bash
npx playwright install chromium
npm test
npm run check
npm run test:browser
```

The suite uses actual downloaded JPEG bytes, opens those JPEGs again, checks dimensions/orientation/EXIF, and records local timings and HTTP requests. It runs desktop Chromium and 390px Chromium mobile emulation. It is **not** Android Chrome or iOS Safari device evidence.

- Fixed fixtures: [`tests/fixtures/manifest.json`](tests/fixtures/manifest.json); generated using `node scripts/generate-fixtures.mjs`. Regeneration intentionally replaces fixtures and requires fresh verification.
- Machine results: [`qa/results.json`](qa/results.json), `qa/*/tasks.json` and `qa/*/tasks-2.json` (the 20 fixtures are checked in two page lifetimes), saved output JPEGs under `qa/*/downloads/`, screenshots under `qa/*/`.
- Scope, evidence, TDD observations and remaining checks: [`docs/verification.md`](docs/verification.md).

## Privacy and measurement

Photos stay in this browser tab. No photo/filename/EXIF/free-text telemetry. No third-party fonts or runtime scripts. A restrictive CSP disallows network connections. Closing or replacing a photo releases its object URLs; restoring a back-forward-cached document reloads to avoid closed bitmap reuse.

`src/analytics.js` exports a safe allowlisted **no-op-by-default adapter**, not a live analytics integration. `?qa=1` enables a memory-only developer event list (`window.__framefitQA.events`); every such event has `developer_test: true`, and closing/reloading clears it. It never sends aggregate metrics. S001 GA4 identifiers are not reused. Any live analytics adapter requires a separate privacy/configuration decision.

Task IDs and first byte targets persist through retries for the selected photo. New photos/new explicit tasks get new IDs. A larger retry target cannot retroactively qualify an output above the first target. Already-small originals are excluded from the primary metric. A future aggregator must count **distinct task_id with primary_eligible download_attempt**, not count repeated clicks or assume the first attempt is the only qualifying attempt. Download attempts do not prove actual user disk save or form acceptance.

## Project records

- [Plan / 기획](docs/기획.md) · [Operations / 운영체크](docs/운영체크.md) · [Changelog](CHANGELOG.md) · [Issue #1](https://github.com/tnals23000-ops/image-compressor/issues/1)
- General select → compress → compare → download inspiration: the parent-inspected imgpresso homepage, 2026-11-30. No competitor file compression was tested and no logos, source, testimonials, text or assets were copied.
- Implementation: Hermes (`tnals23000-ops`), branch `hermes/s002-mvp`. Parent agent owns independent review, merge/deploy and the private ops records. No deploy workflow is installed. Hosting terms, final URL, sitemap/robots/canonical, live measurement, physical mobile devices, real-face readability, target-user tests, search and monetization remain pending.

Report issues through this repository’s Issues tab. **Do not attach private photos or metadata.**
