// Interface copy. Every string is plain text (no HTML entities) for text nodes;
// the few heading strings use <br> and are applied with innerHTML by app.js.
// Korean is also the static default in index.html so the first paint is Korean.
export const en={
 eyebrow:'ONE PHOTO. YOUR SIZE LIMIT.',
 heading:'A photo that<br>fits the form.',
 lede:'Aim for 100KB, not another upload error. Keep your pixel dimensions first. Resize only when you choose.',
 stamp:'LOCAL PROCESSING',
 stampSub:'Your photo stays here.',
 chooseTitle:'Choose your photo',
 choose:'Choose a photo',
 dropHint:'or drop one here · up to 10MB / 20MP',
 supported:'JPEG, PNG and WebP supported. HEIC when your browser can read it. Saved as JPEG — the original stays when a re-encode would be bigger.',
 targetTitle:'Set the size limit',
 custom:'Or enter a limit',
 unit:'10–1000, whole numbers. 1KB = 1,000 bytes. Output at or below your limit.',
 compress:'Compress to JPEG ↘',
 local:'No photo uploads. No account. No server processing.',
 resultTitle:'Compare & download',
 before:'Before',
 after:'After',
 notYet:'Not compressed yet',
 lossy:'JPEG compression is lossy. Inspect faces, text and fine detail before using the file. Pixel dimensions alone do not guarantee quality or acceptance.',
 resizeTitle:'Need a smaller pixel size?',
 resizeBody:'Quality adjustment alone didn’t meet your limit. Nothing has been resized for this offer. Check your form’s minimum dimensions before accepting.',
 acceptResize:'Accept this size & compress',
 declineResize:'Keep pixels — change limit instead',
 download:'Download JPEG ↓',
 saveModalTitle:'Save to Photos',
 saveModalBody:'Touch and hold the image below, then choose Save to Photos.',
 saveModalHint:'If holding does not save it, open the share sheet or download the file instead.',
 saveModalShare:'Open share sheet',
 saveModalDownload:'Download as file',
 saveModalClose:'Close',
 reset:'Start a new photo',
 saveHelp:'Download starts a file save. Open the saved file and check your form’s requirements.',
 guideLabel:'BEFORE YOU SUBMIT',
 guideTitle:'Small file.<br>Clear expectations.',
 faq1:'KB is file size. Pixels are dimensions.',
 faq1body:'A 600 × 800 photo can have many different file sizes. PNG and WebP sources are re-encoded to JPEG when saved, unless that re-encode would be larger than the original — then the original is kept. We first adjust JPEG quality at its displayed, correctly oriented dimensions. If that isn’t enough, we offer a smaller size — never an automatic resize.',
 faq2:'What happens to metadata?',
 faq2body:'Re-encoded JPEGs do not copy the original EXIF metadata, including location. An already-small JPEG original can be downloaded unchanged: its original metadata stays. Orientation is applied before compression.',
 faq3:'Where does my photo go?',
 faq3body:'This version processes photos in this browser tab. JPEG, PNG and WebP stay local, and HEIC is read only when your browser can decode it. There are no photo uploads and no third-party fonts. Page views are counted with Google Analytics 4, and Google ads may be shown to cover the hosting cost of the free service. Ads never read your photo, and closing the tab clears the in-memory photo.',
 faq4:'Why can’t every photo fit?',
 faq4body:'Detailed images need more bytes. We stop lowering quality at a conservative floor rather than promise a readable result. Choose a larger limit or explicitly accept smaller dimensions. This tool does not crop, validate ID requirements or guarantee a successful submission.',
 contact:'Report a problem (don’t attach private photos)'
};
export const messages={
 // Validation and processing errors always replace the working status.
 en:{failed:'Not completed. Check the message below and try again.',ready:'Photo ready. Choose a limit, then compress.',working:'Compressing locally… please keep this tab open.',reading:'Checking your photo…',empty:'Your before & after will appear here.',success:'Within your current limit. Inspect the preview before saving.',original:'Already below the limit. Original JPEG is available unchanged.',kept:'This file is already small. Re-encoding would only make it bigger, so the original is kept byte for byte. Save the original file below.',offered:'Limit not reached at these dimensions. Resize is optional.',declined:'Pixel size kept. Try a larger size limit, or choose a different photo.',changed:'Limit changed. Compress again to verify the result.',shareDone:'Sent through the share sheet. Look for it in Photos.',unchanged:'Pixel dimensions unchanged',resized:'Pixel dimensions changed with your consent',retained:'Original unchanged — original metadata retained.',removed:'Re-encoded JPEG — original EXIF metadata not copied.',saved:'smaller',keptNote:'original kept',wouldGrow:'re-encoding would be',downloadOriginal:'Download original ↓',proposal:'Proposed size',first:'First target',target:'Enter a whole number from 10 to 1000KB.',unsupported:'Only JPEG, PNG and WebP photos are supported. Choose another photo.',heic:'This browser can’t read HEIC/HEIF photos. On iPhone, set Settings → Camera → Formats → Most Compatible, or export the photo as JPEG, then try again.',corrupt:'This photo cannot be decoded. Choose a valid, undamaged photo.',size:'This file is over 10MB. Choose a smaller photo.',pixels:'This photo exceeds 20 megapixels. Choose a smaller photo.',memory:'The browser could not process this photo. Try a smaller photo or close other tabs.',batch:'Choose just one photo at a time.'},
 ko:{failed:'완료하지 못했어요. 아래 안내를 확인하고 다시 시도하세요.',ready:'사진을 확인했어요. 목표 용량을 정하고 압축하세요.',working:'브라우저에서 압축 중이에요… 탭을 유지해 주세요.',reading:'사진 확인 중…',empty:'선택한 사진의 압축 전후를 여기서 확인하세요.',success:'현재 목표 용량 이하예요. 저장 전에 미리보기를 확인하세요.',original:'이미 목표 용량 이하예요. JPEG 원본 그대로 저장할 수 있어요.',kept:'원본이 이미 충분히 작아요. 다시 인코딩하면 오히려 커져서 원본을 바이트 그대로 뒀습니다. 아래에서 원본 파일을 저장하세요.',offered:'이 픽셀 크기로는 목표에 도달하지 못했어요. 축소는 선택입니다.',declined:'픽셀 크기를 유지했어요. 목표 용량을 높이거나 다른 사진을 골라보세요.',changed:'목표가 바뀌었어요. 다시 압축해 결과를 확인하세요.',shareDone:'공유 시트로 내보냈어요. 사진 앱(갤러리)에서 확인하세요.',unchanged:'픽셀 크기 유지',resized:'동의한 크기로 픽셀 변경',retained:'원본 그대로 — 원본 메타데이터도 유지됩니다.',removed:'재인코딩 JPEG — 원본 EXIF 메타데이터를 복사하지 않습니다.',saved:'절감',keptNote:'원본 유지',wouldGrow:'다시 인코딩하면',downloadOriginal:'원본 내려받기 ↓',proposal:'제안 크기',first:'최초 목표',target:'10~1000KB 사이의 정수를 입력하세요.',unsupported:'JPEG·PNG·WebP 사진만 지원해요. 다른 사진을 골라주세요.',heic:'이 브라우저에서는 HEIC/HEIF 사진을 읽을 수 없어요. 아이폰은 설정 → 카메라 → 포맷 → 높은 호환성을 켜거나, 사진을 JPEG로 내보낸 뒤 다시 시도해 주세요.',corrupt:'사진을 읽을 수 없어요. 손상되지 않은 사진을 골라주세요.',size:'10MB를 초과했어요. 더 작은 사진을 골라주세요.',pixels:'20메가픽셀을 초과했어요. 더 작은 사진을 골라주세요.',memory:'브라우저가 처리하지 못했어요. 작은 사진을 쓰거나 다른 탭을 닫아보세요.',batch:'사진 한 장만 골라주세요.'}
};
