# S002 local verification · 2026-11-30

## 0.2.0 변경 재검증 · 2026-11-30 (이슈 #5)

- 실행 환경: Linux 샌드박스(Debian bookworm 라이브러리 추출본), Node 22.14.0, Playwright 1.58.2, Chromium **145.0.7632.6**. 데스크톱 1440×1000, 모바일 **390×844 에뮬레이션**. 이번 실행도 실제 Android/iOS 기기는 아니다.
- `npm test` **6/6 통과**(새 포맷·PNG 픽셀 테스트 2건은 구현 전 실패 확인). `npm run check` exit 0. `npm run test:browser` **24/24 통과, 실패 0**(뷰포트당 12건, 3.7분). 로그: [unit.log](../qa/unit.log), [check.log](../qa/check.log), [browser.log](../qa/browser.log), 기계 판독 [results.json](../qa/results.json).
- 새 브라우저 스펙 [`i18n-format.spec.js`](../tests/browser/i18n-format.spec.js) 4건×2 뷰포트:
  - 첫 진입이 `lang=ko`·한국어 제목·`English` 토글·한국어 빈 상태이고, `body`·`h1`·`#proposed`의 계산된 `font-family`가 Helvetica 계열(Georgia 없음)임을 확인.
  - 영어 전환 시 빈 상태의 `textContent`가 정확히 `Your before & after will appear here.`이며 `&amp;`가 남지 않음.
  - 600×400 PNG·WebP를 100KB 목표로 압축해 내려받은 파일이 JPEG(FF D8 FF)·≤100,000바이트·600×400이고 파일명이 `.jpg`임을 디스크에서 확인.
  - 160×160 투명 PNG는 PNG 바이트가 `.jpg`로 나가지 않고 JPEG로 재인코딩되며, 투명 영역이 검정이 아닌 흰색으로 합성됨(모서리 RGB > 230). `download_attempt.primary_eligible`도 true.
  - 디코딩 불가 HEIC는 `heic`, PDF는 `unsupported` 오류 코드로 남고 각각 HEIC 안내·지원 형식 안내가 표시됨.
- 기존 20개 JPEG 매트릭스는 두 뷰포트 모두 **20/20** 유지(실제 저장 바이트·픽셀·EXIF·방향 검사). 로컬 클릭→결과 p95: 데스크톱 577.8ms, 390px 에뮬레이션 512.1ms. 이 샌드박스 실행값이며 생산·실기기 p95가 아니다.
- **미검증**: Chromium에는 HEIC 디코더가 없어 HEIC **성공** 경로는 시험하지 못했다. Safari의 `<img>` 폴백도 코드 경로만 존재하며 실제 iPhone 확인이 필요하다. 실사진 얼굴·글자 가독성, 물리 Android/iOS, 사용자 관찰도 그대로 미완료다.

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
