# S002 local verification · 2026-11-30

## 0.3.2 라이브 배포 확인 · 2026-12-12 11:05 KST (이슈 #13, PR #14 병합 `93e51de`)

원본보다 커지는 압축 결과를 막고 절감률을 실제 수치로 표시한 0.3.2가 두 호스트에 반영됐는지, 그리고 작은 PNG·WebP·큰 JPEG 세 경우를 실제 브라우저로 조작해 확인했다.

- **서빙 파일 일치**: Cloudflare Pages 미러 `image-compressor-6bb.pages.dev`와 `handyfultools.com/image-compressor/`(허브 PR #30 반영 뒤) 모두 `src/app.js` md5 `1deea9853c2612e12454c1eddb477b8b`, `src/core.js` `211c0c3c63e42cee4979217b1ad5e4f4`, `src/i18n.js` `f0b8dfc33bb6f022f09dc9369d58fa4f`가 로컬 `main`(`93e51de`)과 같다.
- **작은 PNG(수정 전 버그 재현 대상)**: 1,200 × 1,200 PNG `7,028 bytes`, 목표 `100 KB` → 결과 `7,028 bytes`. 상태 "원본이 이미 충분히 작아요. 다시 인코딩하면 오히려 커져서 원본을 바이트 그대로 뒀습니다…", 표시 `0.0% 절감 · 원본 유지 (다시 인코딩하면 24,306 bytes · 24.306 KB)`, 버튼 `원본 내려받기 ↓`, `압축 후` 통계도 `7,028 bytes · 1200 × 1200 px`. 내려받은 `framefit-original.png`은 원본과 **md5 동일**(`0edadced7bc52988322096da324f9136`). 수정 전 같은 입력은 `24,306 bytes`에 `-245.8% 절감`이었다.
- **작은 WebP**: 1,200 × 1,200 WebP `3,724 bytes` → 같은 원본 유지 경로, 파일명 `framefit-original.webp`(md5 동일 `f22e6fe9847913d1933aa753b090aacd`). 영어 UI에서도 `0.0% smaller · original kept (re-encoding would be 23,826 bytes · 23.826 KB)` / `Download original ↓`로 표시됐다.
- **큰 JPEG(회귀 없음)**: 1,600 × 1,200 JPEG `91,780 bytes`, 목표 `50 KB` → `47,757 bytes`·`48.0% 절감`·버튼 `JPEG 내려받기 ↓`. 3,000 × 2,000 노이즈 JPEG(`5,079,045 bytes`)는 목표 100KB에서 기존처럼 리사이즈 제안이 뜨고, 동의 후에도 하한(`quality 0.35`)으로 목표에 못 미치면 더 작은 크기를 다시 제안한다(수정 전과 같은 동작).
- **테스트·구문**: `tests/core.test.mjs` 8/8(이 환경에 node가 없어 `core.js`를 quickjs로 실행해 동일 소스·동일 케이스로 검증), `src/*.js` 4개 구문 검사 통과. `npm test`·`npx playwright test`는 실행하지 않았다(node·Chromium 없음).
- **알려진 배포 특성**: Pages가 `src/*`에 `Cache-Control: public, max-age=14400`을 주므로, 배포 직후 4시간 안에 이미 방문한 브라우저는 예전 모듈을 계속 실행할 수 있다. 이번 확인도 handyfultools.com 쪽 탭이 그 상태여서 www·pages.dev(새 오리진)에서 새 동작을 확인했다. 서버가 내려주는 파일 자체는 새 버전이다.


## 0.3.0 라이브 배포 확인 · 2026-11-30 16:08Z (이슈 #9, PR #8 병합 `17e73b6`)

PR #8 병합(`17e73b64319ff92ce044d230b58da19915dcbfc9`, 16:06:42Z) 뒤 두 호스트가 0.3.0을 서빙하는지 실제 요청과 브라우저로 확인했다.

- **두 호스트 HTTP 200**: [GitHub Pages](https://tnals23000-ops.github.io/image-compressor/) 8,740바이트, [Cloudflare Pages](https://image-compressor-6bb.pages.dev/) 8,740바이트(16:08Z 요청). Cloudflare는 `/index.html` 요청을 308로 `/`에 넘기므로 루트 HTML로 비교했다.
- **해시 일치**: 두 호스트의 `index.html` md5 `47533f09705b4cac22c7ed165a08d30c`, `src/app.js` md5 `688e651cc83f47157fa11954457ab917`가 로컬 `main`(`17e73b6`)과 같다. GitHub Pages 빌드 run `1418334930`이 커밋 `17e73b6`으로 `built`(16:07:05Z)이며, Cloudflare 프로덕션도 같은 커밋 내용을 서빙한다(에셋 해시 일치로 확인, 대시보드 배포 이력 화면은 보지 않았다).
- **390×844 모바일(터치) 미리보기 모달**: `isMobile`·`hasTouch`(pointer: coarse) Chromium으로 라이브 페이지를 직접 조작했다. 합성 JPEG 600×400·245,409바이트 → 100KB 목표 → **99,551바이트**, 저장 클릭 시 파일 내려받기 1건과 함께 제목 `사진첩에 저장`·`아래 이미지를 길게 눌러 '사진에 저장'을 선택하세요.`·`blob:` 이미지·`파일로 다운로드`·`닫기`가 있는 모달이 떴고 pageerror는 0이었다. [모달 화면](../qa/live/mobile-390-save-modal-gh.png)(Cloudflare도 동일 [화면](../qa/live/mobile-390-save-modal-cf.png)) · [첫 화면](../qa/live/mobile-390-initial-gh.png) · 내려받은 파일 [mobile-390-saved-gh.jpg](../qa/live/mobile-390-saved-gh.jpg)(99,551바이트, 600×400).
- **1440×1000 데스크톱**: 같은 입력에서 저장 클릭 즉시 `framefit-compressed.jpg` 다운로드(99,607바이트, 600×400), 모달 없음, 오류 없음. [결과 화면](../qa/live/desktop-1440-result.png)
- **한계**: 이 확인은 합성 이미지 1장과 Chromium 에뮬레이션이며, **실제 iPhone Safari·Android Chrome의 공유 시트 → 사진 앱/갤러리 저장은 확인하지 않았다**. Chromium에는 `navigator.share`가 없어 라이브에서는 공유 버튼이 숨겨진 모달 폴백 경로만 봤고, 공유 시트 경로의 증거는 자동 테스트의 모킹된 `navigator.share`뿐이다. 인앱 브라우저(카카오톡 등)의 길게 눌러 저장과 사진 권한·앨범 지정도 미검증이다.

## 0.3.0 모바일 사진첩 저장 재검증 · 2026-11-30 (이슈 #7)

- 요청: 아이폰에서 공개 프리뷰를 직접 써 본 사용자가 "사진첩으로 저장되지 않고 파일 앱으로 빠진다"고 알렸고, 이어 **아이폰·안드로이드 모두 모바일은 사진첩(갤러리)** 으로 저장되게 해 달라고 지시했다.
- 구현: 모바일 환경(`(pointer: coarse)` 또는 iPhone/iPad/iPod/Android UA)에서 다운로드 클릭의 동기 call stack 안에서 `File` 생성 → `navigator.canShare({files})` 참이면 `navigator.share({files})` 동기 호출. `AbortError`는 조용히 종료, 그 밖의 실패나 공유 미지원은 기존 `<a download>` + 길게 눌러 저장하는 미리보기 모달로 폴백. 데스크톱은 즉시 다운로드 그대로. `download_attempt.save_method`만 추가.
- 새 브라우저 스펙 [`mobile-save.spec.js`](../tests/browser/mobile-save.spec.js) 9건(프로젝트별 실행 6 + 3):
  - 데스크톱: 클릭 즉시 `framefit-compressed.jpg` 다운로드, `navigator.share` 호출 0회, 모달 없음, `save_method=download`.
  - 390×844 `pointer: coarse`(hasTouch): 공유 호출 1회, **핸들러가 반환되기 전**에 호출됨(윈도 버블 리스너가 본 반환 플래그가 false), `userActivation.isActive` 참, `files[0]`이 `File`·`image/jpeg`·`framefit-compressed.jpg`, 다운로드 이벤트 0건, `save_method=share`.
  - `AbortError`: 다운로드 0건·모달 없음·오류 문구 없음·`download_attempt` 0건, 다운로드 버튼은 그대로 사용 가능.
  - `NotAllowedError`(인앱 브라우저형): 다운로드 1건 + 모달 표시(제목·`길게 눌러` 안내·`blob:` 이미지·공유 버튼), `save_method=preview_modal`, Escape·배경 탭으로 닫히고 이미지 `src` 제거.
  - 모달의 공유 버튼: 두 번째 호출이 성공하면 모달이 닫히고 "공유 시트로 내보냈어요" 상태, `download_attempt`는 1건 유지.
  - 공유 미지원: 다운로드 + 모달, 공유 버튼 숨김, 모달의 파일 다운로드 버튼이 다시 다운로드.
  - Android UA(`Pixel 8`, 412×915, hasTouch): 같은 동기 공유 경로, 다운로드 0건. Android UA + 공유 미지원: 다운로드 + 모달.
  - 원본 유지 JPEG(EXIF 원본, 80×120): 공유 파일명 `framefit-original.jpg`, 바이트 수 동일.
- 기존 스펙은 모바일에서 다운로드 뒤 열리는 모달을 닫고 이어 가도록 헬퍼 한 줄만 추가했다. 검사 항목·기대값은 그대로다.
- 20개 고정 JPEG 매트릭스는 **페이지 수명 때문에 두 배치로 나눴다**(15 + 5). 같은 20개 파일·같은 목표·같은 검사이고, 파일만 `qa/<project>/tasks.json`(1배치)과 `qa/<project>/tasks-2.json`(2배치)로 나뉜다. 이유: 이 샌드박스의 고정 Chromium 145에서 19개 작업 뒤 5000×4000 이미지를 붙이면 렌더러 애니메이션 프레임이 멈춰 클릭 안정성 대기가 끝나지 않거나 렌더러가 죽었다(0.2.0 시점 실행에서도 같은 테스트가 241초 타임아웃).
- **실행 결과(2026-11-30, 이 샌드박스)**: `npm test` **6/6**, `npm run check` exit 0. `npm run test:browser` **35/35 통과**(모바일 390px 19건 + 데스크톱 16건, 1.9분) — 단, 아래 환경 한계에 적은 대로 이 실행은 샌드박스에 함께 설치된 Chrome 159 바이너리를 `launchOptions.executablePath`로 지정해 돌린 결과다(저장소 설정 파일은 바꾸지 않았다). 고정 Chromium 145로 그대로 돌리면 **34/35**, 유일한 실패가 데스크톱 20MP 배치의 렌더러 크래시(`locator.click: Target crashed`)다. 로그: `qa/browser.log`(35/35), `qa/browser-chromium145.log`(34/35).
- **미검증**: 실제 iPhone Safari·Android Chrome의 공유 시트 → 사진 앱/갤러리 저장, 인앱 브라우저(카카오톡 등)의 길게 눌러 저장, 사진 권한·앨범 지정은 확인하지 않았다. Chromium의 `navigator.share`는 모킹이며, 모바일 저장 성공은 "공유 시트에 파일을 넘겼다"까지다. 실사진 얼굴·글자 가독성, 사용자 관찰도 그대로 미완료다.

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
