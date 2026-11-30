# CHANGELOG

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
