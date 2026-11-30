# S002 local verification · 2026-11-30

## Observed final execution

- Windows 11, Node 24.19.0, Playwright 1.58.2, Chromium 145.0.7632.6. Desktop viewport 1440×1000; mobile emulation 390×844. Neither physical Android nor iOS Safari was tested.
- `npm test`: **4 passed, 0 failed**. `npm run check`: exit0. `npm run test:browser`: **16 passed, 0 failed** (1.3m reported by runner). `git diff --check`: exit0. `npm audit --omit=dev`: 0 vulnerabilities.
- Actual command output: [unit.log](../qa/unit.log), [check.log](../qa/check.log), [browser.log](../qa/browser.log). Machine report: [results.json](../qa/results.json).
- Fixed synthetic JPEG matrix: **20 distinct files**, target distribution50KB×8 /100KB×7 /200KB×5, reused across two viewports. This is not40 distinct representative user photos or40 people.
- Desktop: **20/20 byte/dimension/opening checks passed**. [tasks.json](../qa/desktop-chromium/tasks.json); [saved JPEGs](../qa/desktop-chromium/downloads/); [empty screen](../qa/desktop-chromium/empty.png); [result screen](../qa/desktop-chromium/result.png).
- Mobile emulation: **20/20 byte/dimension/opening checks passed**. [tasks.json](../qa/mobile-390-chromium/tasks.json); [saved JPEGs](../qa/mobile-390-chromium/downloads/); [empty screen](../qa/mobile-390-chromium/empty.png); [result screen](../qa/mobile-390-chromium/result.png).
- Per-project raw timing samples in tasks.json. Local click-to-result p95: desktop349.2654ms, mobile emulation377.636ms. This includes automated explicit resize accepts, excludes download/open checks, and is **not production/device p95 or a speed guarantee**.

## What the browser actually checked

Every matrix output was downloaded, read from disk, byte-counted, reopened through the browser JPEG decoder and checked against original/accepted oriented dimensions. The test observed Canvas draw dimensions to catch resizing before consent. Integer rounding allows at most1 output pixel of aspect-ratio error. Matrix includes portrait/landscape, high-detail noise, tiny/already-small originals, EXIF orientation6 and a valid20MP boundary. Red/blue asymmetric corners verify rotated direction, not just swapped dimensions. Re-encoded files lack the original EXIF marker; original path is byte-identical and retains EXIF.

Separate error/behavior checks cover unsupported magic, corrupt JPEG decode, >10MB, >20MP, exact10MB acceptance, invalid custom targets, duplicate execution, first target retention after raising the limit, stable task ID across retries, new ID on a new photo, repeated download flags, resize decline, stale download clearing, simulated Canvas encoding failure/retry, keyboard Enter/focus, English/Korean toggle, viewport overflow and object URL revocation. Back-forward-cache restoration uses a simulated persisted lifecycle event to verify a fresh reload; this is not physical-device browser-history evidence.

All matrix HTTP requests were same-origin GETs to expected app assets, no request bodies or image/filename HTTP paths, no external requests or page exceptions. Production mode exposes no QA event store. QA telemetry is memory-only, developer_test:true; no live analytics was configured. Adapter unit tests verify event/field allowlists, removal of filenames/EXIF/free text, and exception-safe no-op behavior.

## Test-first observations

Actual RED→GREEN runs were observed for decimal target parsing (missing function), JPEG header validation (missing function), initial browser upload/compress/download path (missing #file), first-target telemetry (no task_start), back-forward-cache cleanup (Compress incorrectly enabled after resources released), and error status recovery (stale 'Compressing locally' after encode failure). Each was fixed and rerun. Additional matrix/boundary/privacy tests broadened coverage afterward; not every assertion was authored in a separate red/green slice. Final combined run above passed all checks.

## Visual self-check

Desktop result and390px initial screenshots were inspected. Original cream/green split workspace, direct file selection and verb-labelled actions are visible, with no horizontal overflow detected by the test. Visible warnings distinguish lossy compression, dimensions and metadata. Design audit: system body font remains a deliberate local/no-external-font fallback; no cloned branding, gradients, feature-tile grid, glass panels or fake testimonials. Human face/text readability was **not** validated by synthetic noise imagery.

## Not completed / release gates

- Independent reviewer approval: **pending parent**. Implementer self-check/tests are not independent review. Codex and Claude CLIs were absent; no paid install or invented reviewer verdict.
- Real licensed face photographs and subjective readability: pending. These20 synthetic tasks do not satisfy the plan’s full representative-face release gate.
- Target-user5 interviews /10-user observed save-and-open / competitor2-tool file comparison: unperformed. Parent inspected only imgpresso homepage, not compression performance.
- Branded desktop Chrome/Edge and physical Android Chrome/iOS Safari, memory pressure on actual devices: untested. The Canvas-null failure is injected, not observed OS memory exhaustion.
- Hosting terms/final URL, merge/deploy, sitemap/robots/canonical, live analytics/consent/retention, search registration/indexing, first traffic, ads and revenue: not performed. Parent owns these gates.
- Private ops plan-link migration and experiment/status/changelog updates: parent handoff; no ops files changed.

The app is a tested local PR candidate, **not full launch acceptance or measured user success**. Proposed8h/20h budgets are not actual labor totals; active implementation time was not independently timed. No paid service, API, domain or billing action was used.
