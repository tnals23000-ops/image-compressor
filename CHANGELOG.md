# CHANGELOG

## 0.4.0 · 2026-12-12 · 영문 SEO·공유 미리보기 — 영문 제목·설명, JSON-LD, hreflang, og:image, ?lang=en

- 운영 `HUB-08`(영문 SEO 보강) 중 S002 몫. 지금까지 이 페이지는 한국어 제목·설명만 있어 영어권 검색 결과와 공유 카드에서 `FrameFit — 사진을 목표 용량으로 압축`이 그대로 나왔다. S005·S006과 같은 방식(영문 정적 메타 + 한/영 전환 시 갱신)으로 맞췄다.
- **정적 메타**: `<title>`을 `FrameFit — compress a photo to a target size in your browser`, `<meta name="description">`을 영어 한 문장으로 바꿨다. 크롤러·공유 봇이 자바스크립트 없이 읽는 값이다. 한국어 사용자는 페이지가 언어를 고르는 즉시 한국어 제목·설명을 다시 받는다(아래).
- **공유 미리보기**: `og:type`·`og:site_name`·`og:title`·`og:description`·`og:url`·`og:image`(+`width`/`height`/`alt`)·`og:locale`/`og:locale:alternate`, `twitter:card=summary_large_image`와 `twitter:title`/`description`/`image`를 넣었다. 이미지는 허브 `https://handyfultools.com/assets/og-image-compressor.jpg`(1200×630, "2.4 MB → 96 KB" 카드).
- **구조화 데이터**: `SoftwareApplication` JSON-LD(`applicationCategory: MultimediaApplication`, `offers` 0 USD, `inLanguage: [en, ko]`, `alternateName: FrameFit 이미지 압축기`)를 추가했다.
- **hreflang**: `en` → `?lang=en`, `ko` → 기본 URL, `x-default` → 기본 URL. 언어별로 실제로 다른 화면이 열리도록 `?lang=en`을 지원한다.
- **동작**: `setLanguage()`가 제목·설명을 언어에 맞춰 갱신하고, 주소의 `lang` 파라미터를 `history.replaceState`로 맞춘다(영어면 `?lang=en` 유지, 한국어면 제거). 첫 방문 언어는 `?lang=en`이면 영어, 아니면 지금처럼 한국어다. `qa=1` 등 다른 파라미터는 건드리지 않는다.
- **테스트**: `tests/browser/i18n-format.spec.js`에 `?lang=en` 진입·토글·title/description/hreflang·주소 파라미터 케이스를 추가했다. 이 환경에는 node가 없어 `npm test:browser`를 돌리지 못했고, `src/*.js`·스펙 구문 검사(quickjs)만 통과했다. 라이브 확인은 배포 뒤 채운다.
- 동작 변경 없음: 사진 처리·압축·저장·계측 경로는 손대지 않았다.

## 0.3.2 · 2026-12-12 · 원본보다 커지는 결과를 막고 절감률을 실제 수치로 표시

- Issue #13 / 운영 `S002` 정비 후보. 2026-12-11 허브 QA에서 "작은 PNG가 오히려 커지는데 `-245.8% 절감`으로 표시"되는 문제를 확인하고 고쳤다.
- **재현(수정 전 라이브)**: `https://handyfultools.com/image-compressor/`에서 1,200 × 1,200 PNG `7,028 bytes` → 목표 `100 KB` 압축 결과 `24,306 bytes`(원본의 3.5배)인데 상태는 "현재 목표 용량 이하예요"·표시는 **`-245.8% 절감`**·`JPEG 내려받기` 활성. 원인은 결과를 목표 용량과만 비교하고 원본 크기와는 비교하지 않은 것, 그리고 절감률이 음수여도 `절감` 문구를 붙인 표시식.
- **방어**: 다시 인코딩한 결과가 원본 이상이면 **원본 바이트를 그대로 결과로 채택**한다(`src/core.js` `pickSmaller`). 이제 어떤 입력에서도 결과 파일 크기가 원본보다 커지지 않는다. 작은·이미 최적화된 PNG/WebP가 여기에 해당하며, 기존 "이미 작은 JPEG 원본 유지"와 같은 규칙을 모든 입력 형식으로 넓힌 것이다.
- **표시**: 절감률은 `savingsPercent()`로 한 자리 소수까지 계산하고 음수를 만들지 않는다. 원본을 유지한 경우 `0.0% 절감 · 원본 유지 (다시 인코딩하면 24,306 bytes)`처럼 **왜 원본인지와 JPEG로 바꿨을 때의 크기**를 함께 보여 준다. 상태 문구는 새 `kept` 메시지로 "다시 인코딩하면 오히려 커져서 원본을 그대로 뒀습니다"를 안내한다.
- **저장**: 원본을 유지한 경우 버튼과 파일명이 실제 형식을 따른다(`원본 내려받기 ↓`, `framefit-original.png`). `File`의 MIME도 확장자에 맞춰 넘기므로 공유 시트·사진첩 저장이 PNG/WebP로 동작한다.
- **문구**: "저장은 항상 JPEG"·"저장한 JPEG"·FAQ1을 "다시 인코딩한 결과가 원본보다 커지면 원본을 그대로 둔다"로 정정(한/영). 픽셀 유지·축소는 여전히 명시적 동의 후에만 한다.
- **테스트**: `tests/core.test.mjs`에 `pickSmaller`·`savingsPercent` 케이스 2건 추가(원본보다 큰 결과·같은 크기·1바이트 작은 결과·0/NaN·소수 반올림). 이 환경에는 node가 없어 quickjs로 `core.js`를 실행해 **8/8 통과**를 확인했고, `src/*.js` 4개 구문 검사도 통과했다. 라이브 조작 확인은 아래 "배포 확인"에 적는다.
- 동작 변경 없음: 목표 용량 정책·화질 탐색(`searchQuality`)·리사이즈 제안 흐름·계측 화이트리스트·모바일 저장 경로는 손대지 않았다.
- **배포 확인(2026-12-12 11:05 KST, 이슈 #13 / PR #14 머지 `93e51de`)**: Cloudflare Pages 미러(`image-compressor-6bb.pages.dev`)·`handyfultools.com/image-compressor/`(허브 PR #30)가 0.3.2를 서빙(`src/app.js` md5 `1deea985`·`src/core.js` `211c0c3c`·`src/i18n.js` `f0b8dfc3`가 로컬 `main`과 일치). 실브라우저 조작 — 1,200 × 1,200 PNG `7,028 bytes` → 결과 `7,028 bytes`(원본 바이트 유지)·상태 "원본이 이미 충분히 작아요…"·`0.0% 절감 · 원본 유지 (다시 인코딩하면 24,306 bytes)`·버튼 `원본 내려받기 ↓`·내려받은 `framefit-original.png` md5가 원본과 동일. 1,200 × 1,200 WebP `3,724 bytes` → `framefit-original.webp`(md5 동일). 1,600 × 1,200 JPEG `91,780 bytes` → 목표 50KB에서 `47,757 bytes`·`48.0% 절감`(기존 압축 경로 무회귀). 상세는 [docs/verification.md](docs/verification.md).

## 0.3.1 · 2026-12-11 · 애드센스 준비: CSP 광고 호스트 허용 · "광고 없음" 문구 정비

- Issue #11 / 운영 `HUB-04`. 애드센스 신청 전 허브 사본(`https://handyfultools.com/image-compressor/`)에서 광고가 막히지 않게 한다.
- **CSP**: `script-src`·`img-src`·`connect-src`에 애드센스·더블클릭·광고 품질(`ep1/ep2.adtrafficquality.google`) 호스트를 덧붙이고, 기존에 없던 **`frame-src`**를 `object-src` 앞에 신설했다(광고 슬롯은 교차 출처 iframe이라 `frame-src`가 없으면 `default-src 'self'`로 막힌다). `'unsafe-inline'`은 넣지 않았고 `object-src`·`base-uri`·`form-action 'none'`은 그대로다. 애드센스 코드(`pub-...`)는 아직 없어 광고는 실제로 붙지 않는다.
- **문구**: FAQ "사진은 어디로 가나요?"의 "사진 업로드, 외부 폰트, 광고, 실서비스 분석 도구가 없습니다…"를 실제 운영과 맞게 바꿨다 — 사진 업로드·외부 폰트는 없고, 페이지 방문 수는 GA4로 집계하며, **무료 운영을 위한 호스팅 비용을 충당하려고 Google 광고를 게재할 수 있다**. 광고가 사진을 읽지 않고 탭을 닫으면 메모리에서 사라진다는 기존 보장은 유지. 영어 사전(`src/i18n.js` `faq3body`)도 같은 내용으로 수정.
- 푸터의 `No ads / 광고 없음` 표기를 `Preview · 기능 검증용 미리보기`로 줄였다(허브 사본은 이 푸터 줄을 넣지 않는다).
- 동작 변경 없음: 사진 처리·압축·저장·계측 코드는 손대지 않았다.


## 0.3.0 · 2026-11-30 · Mobile gallery save (iOS + Android): share sheet first, preview modal fallback

- Issue #7: 사용자가 아이폰에서 공개 프리뷰를 직접 써 보고 "사진첩으로 저장되지 않고 파일(다운로드) 앱으로 빠진다"고 알렸다. 같은 날 추가 지시로 **아이폰·안드로이드 모두 모바일은 사진첩(갤러리) 저장**을 기본으로 하도록 범위를 넓혔다.
- **모바일 저장 경로**: 모바일 환경(`navigator.matchMedia('(pointer: coarse)')` 또는 `iPhone|iPad|iPod|Android` UA)에서는 `#download` 클릭의 **같은 동기 call stack**에서 이미 만들어 둔 `result.blob`으로 `File`을 만들고, `navigator.canShare({files:[file]})`가 참이면 `navigator.share({files:[file]})`를 동기 호출한다. 비동기 콜백으로 넘어가면 iOS가 user activation을 만료시켜 공유 시트가 열리지 않는다(S001 `exportImage`에서 확인한 제약).
- **조용한 취소**: 사용자가 공유 시트를 닫아 `share` promise가 `AbortError`로 거절되면 오류·모달·`download_attempt` 없이 조용히 끝난다.
- **폴백 미리보기 모달**: 공유 시트를 쓸 수 없거나(`canShare` 거짓, 구형 엔진, 인앱 브라우저) `AbortError` 외 오류로 열리지 않으면 기존 `<a download>`를 그대로 실행하고 **저장 미리보기 모달**을 연다 — 압축 결과를 크게 띄우고 "길게 눌러 '사진에 저장'" 안내, `공유 시트 열기`(새 user activation으로 재시도), `파일로 다운로드`, `닫기`. Escape·배경 탭으로 닫히고 이전 포커스로 돌아간다.
- **데스크톱 무변경**: 비모바일 환경은 기존 즉시 `<a download>` 그대로이며 `navigator.share`를 호출하지 않는다(회귀 테스트로 고정).
- **계측**: `download_attempt`에 `save_method`(`share`/`preview_modal`/`download`) enum 1개만 추가했다. 한 작업의 한도 충족 저장 시도는 한 번만 세고, 공유 시트 취소는 시도로 세지 않는다. 기존 필드·화이트리스트·no-op 기본값은 그대로다.
- **문구**: 모달 제목·안내·버튼과 공유 완료 상태를 한/영 사전에 추가했다. 한국어 정적 HTML이 원본이다.
- **테스트**: 새 동작을 실패 테스트로 먼저 고정했다(`tests/browser/mobile-save.spec.js` 9건). ① 데스크톱 회귀(공유 0회·모달 없음) ② 390px `pointer: coarse`에서 클릭 핸들러 call stack 안 동기 `navigator.share`(핸들러 반환 전 호출 여부·user activation을 기록) ③ `AbortError` 조용한 종료 ④ 인앱 브라우저형 실패 → 다운로드+모달, Escape·배경 닫기 ⑤ 모달의 공유 재시도 ⑥ 공유 시트가 아예 없을 때 모달만 ⑦ **Android UA** 공유 경로 ⑧ Android UA + 공유 시트 없음 → 모달 ⑨ 원본 유지 JPEG의 공유 파일명. 기존 스펙 4개는 모바일에서 열리는 모달을 닫고 이어 가도록만 고쳤다.
- 검증 결과와 환경 한계는 [docs/verification.md](docs/verification.md)를 따른다. `navigator.share`는 Chromium에서 모킹했으므로 **실제 iPhone/Android의 공유 시트 → 사진첩 저장은 미검증**이다.
- **배포 확인(2026-11-30 16:08Z, 이슈 #9)**: PR #8 병합 `17e73b6` 뒤 두 호스트(GitHub Pages·Cloudflare Pages) 모두 HTTP 200, `index.html` md5 `47533f09`·`src/app.js` md5 `688e651c`가 `main`과 일치. 390×844 터치 환경에서 다운로드와 `사진첩에 저장` 미리보기 모달, 1440px에서는 즉시 다운로드·모달 없음. 상세와 한계는 [docs/verification.md](docs/verification.md).

## 0.2.0 · 2026-11-30 · Korean default, Helvetica, PNG/WebP/HEIC input

- Issue #5: 공개 프리뷰 실사용 피드백 반영. 브랜치 `pickle/s002-helvetica-format-ko`.
- **기본 언어 한국어**: 정적 HTML 문구를 한국어로 두고 `<html lang="ko">`·한국어 `title`·토글 버튼 `English`로 시작한다. 우측 상단 토글로 영어 전환. 두 언어 문구는 `src/i18n.js`의 평문 데이터와 한국어 정적 HTML 한 곳씩만 두어 복제·불일치를 막았다.
- **`&amp;` 노출 버그 수정**: 영어 빈 상태 문구가 `innerHTML` 직렬화 문자열(`Your before &amp; after…`)에서 `textContent`로 들어가던 경로를 제거. 상태·오류 문구는 이제 두 언어 모두 평문 메시지 사전에서만 온다.
- **입력 포맷 확장**: 매직바이트로 JPEG·PNG·WebP·HEIC/HEIF를 식별한다(MIME·확장자 신뢰 안 함). PNG는 IHDR에서 픽셀을 먼저 읽어 20MP를 캡하고, 그 외는 디코딩 후 캡한다. HEIC/HEIF는 `createImageBitmap` 뒤 Safari의 `<img>` 디코딩 폴백까지 시도하고, 실패하면 아이폰 설정(높은 호환성) 안내를 보여 준다. `accept`·드롭존·라벨·FAQ 문구도 함께 수정.
- **출력은 항상 JPEG**: 목표 KB 이하 JPEG만 다운로드. PNG/WebP는 목표 이하라도 재인코딩하며 `framefit-compressed.jpg`로 저장하고 `이미 작은 JPEG 원본`만 바이트 그대로 유지한다. 알파 채널은 흰색 배경으로 합성해 검은 배경이 되지 않게 했다. PNG/WebP 작업은 `already_small` 주 지표 제외 대상이 아니다.
- **헬베티카 타이포그래피**: `'Helvetica Neue', Helvetica, 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif`로 제목·본문·스탬프·숫자 라벨을 통일(Georgia 세리프·Courier 모노 제거). 숫자는 `tabular-nums`. 외부 폰트 요청 없음.
- **테스트**: 새 동작을 실패 테스트로 먼저 고정(단위 2건, 브라우저 4건×2 뷰포트). 기존 스펙은 기본 한국어에 맞춰 언어 전환 후 영어 문구를 검사하도록 갱신. 단위 6/6, 구문 검사 통과, Chromium 데스크톱·390px 브라우저 24/24.
- 유지: 픽셀 유지 우선, 축소는 명시적 동의 후에만, 10MB/20MP 한도, 실제 결과 바이트 확인 전 다운로드 금지, 브라우저 내 처리, 런타임 외부 의존성·실서비스 분석 없음.

## 0.1.1 · 2026-11-30 · Preview deployment preparation

- S002-E001 / issue #3: `.nojekyll` for static ES modules, visible bilingual Preview/no-ads label and `noindex,nofollow` while launch QA remains pending.
- Reuse connected GitHub Pages only for the ad-free functional preview. Advertising/commercial hosting eligibility is not established; do not call this monetized or full launch.
- Checked official host usage limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits . Reassess hosting before commercial operation.
- Parent independently verified prior core tests 4/4 and browser tests 16/16; actual public URL and core save check must be verified after deployment.

## 0.1.0 · 2026-11-30 · PR candidate (not released)

- S002-E001 / issue #1: original FrameFit interface, English/Korean, local single-JPEG target-size compression, before/after bytes and dimensions, download.
- JPEG magic/SOF/decode checks, 10MB and 20MP caps, orientation-aware Canvas quality search, explicit dimension offer/consent, unchanged-original metadata notice, re-encode EXIF omission.
- Stable task IDs and first targets on retries, inactive analytics adapter, memory-only developer QA events, duplicate-click protection and object URL cleanup.
- Automated core and real Chromium desktop/390px emulation QA, fixed synthetic fixtures, downloaded JPEG verification and screenshots.
- Error recovery replaces stale processing status. Back-forward-cache restoration reloads rather than reusing closed bitmap resources.
- General select/compress/compare/download workflow inspired by the parent-inspected imgpresso homepage. No copied brand/source/assets or proprietary/lossless claims.
- No merge, deployment, live analytics, search registration, ads or revenue verification. Real faces, target users and physical mobile browsers remain pending.
