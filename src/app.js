import {MAX_BYTES,MAX_PIXELS,detectFormat,jpegDimensions,pngDimensions,targetBytes,searchQuality,pickSmaller,savingsPercent} from './core.js';
import {en,messages} from './i18n.js';
import {createAnalytics} from './analytics.js';
const qa=new URLSearchParams(location.search).get('qa')==='1';
const qaEvents=[];
const track=createAnalytics(qa?event=>qaEvents.push(event):null);
if(qa)window.__framefitQA={events:qaEvents};
let targetKind='100';
const $=id=>document.getElementById(id);
const translatable=[...document.querySelectorAll('[data-i18n]')];
// index.html ships Korean text; keep it as the Korean source so copy cannot drift.
const korean=Object.fromEntries(translatable.map(el=>[el.dataset.i18n,el.innerHTML]));
// Search embed copy: index.html ships the English title/description so a crawler or a
// link preview reads the global version, and Korean returns as soon as the page picks a language.
const seoTitle={ko:'FrameFit — 사진을 목표 용량으로 압축',en:'FrameFit — compress a photo to a target size in your browser'};
const seoDescription={ko:'사진 한 장을 목표 KB 이하 JPEG로 브라우저에서 압축합니다. 실제 바이트와 픽셀을 비교하고, 원할 때만 크기를 줄입니다.',en:'Shrink a photo to 50, 100 or 200 KB — or any limit you type — in the browser. Real byte sizes are compared, the pixels stay unless you agree, and nothing is uploaded.'};
const initialLanguage=new URLSearchParams(location.search).get('lang')==='en'?'en':'ko';
let language='ko',busy=false,photo=null,result=null,offer=null,statusKey='empty',errorKey=null;
const urls=new Set();
function url(blob){const value=URL.createObjectURL(blob);urls.add(value);return value;}
function revoke(value){if(value){URL.revokeObjectURL(value);urls.delete(value);}}
function releaseResult(){revoke(result?.url);result=null;offer=null;}
function message(key){return messages[language][key]||key;}
function state(key){statusKey=key;render();}
function failure(code){errorKey=Object.hasOwn(messages.en,code)?code:'memory';statusKey='failed';render();}
function emit(name,extra={}){
 const task=photo?.task;
 track(name,{developer_test:qa,...(task?{task_id:task.id,first_target_kind:task.firstKind,current_target_kind:targetKind,target_relaxed:limit()>task.firstLimit,already_small:task.alreadySmall}:{}),...extra});
}
function limit(){return targetBytes($('target').value);}
function bytes(size){return `${size.toLocaleString(language==='ko'?'ko-KR':'en-US')} bytes · ${(size/1000).toFixed(3)} KB`;}
function stats(size,w,h){return `${bytes(size)} · ${w} × ${h} px`;}
function setBusy(value){busy=value;render();}
function render(){
 $('file').disabled=busy; $('target').disabled=busy; $('reset').disabled=busy;
 for(const b of document.querySelectorAll('[data-kb]')) {b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.kb===$('target').value));}
 $('compress').disabled=busy||!photo;
 $('accept-resize').disabled=busy; $('decline-resize').disabled=busy;
 document.querySelector('.workspace').setAttribute('aria-busy',String(busy));
 $('status').textContent=message(statusKey);
 $('error').hidden=!errorKey;$('error').textContent=errorKey?message(errorKey):'';
 $('comparison').hidden=!photo;
 if(photo) $('before-stats').textContent=stats(photo.file.size,photo.width,photo.height);
 $('result-details').hidden=!result;
 $('after').hidden=!result;$('after-placeholder').hidden=!!result;
 $('after-stats').textContent=result?stats(result.blob.size,result.width,result.height):'—';
 let valid=false;try{valid=!!result&&result.blob.size<=limit();}catch{/* Invalid target intentionally disables download. */}
 $('download').disabled=busy||!valid;
 $('resize-offer').hidden=!offer;
 if(offer) $('proposed').textContent=`${message('proposal')}: ${offer.width} × ${offer.height} px (${photo.width} × ${photo.height} px →)`;
 if(result){
  // A kept original is 0% smaller by definition; a re-encode smaller than the
  // source reports its real saving. A negative number never appears here.
  $('saving').textContent=result.kept
   ?`${savingsPercent(photo.file.size,result.blob.size).toFixed(1)}% ${message('saved')} · ${message('keptNote')} (${message('wouldGrow')} ${bytes(result.candidateBytes)})`
   :`${savingsPercent(photo.file.size,result.blob.size).toFixed(1)}% ${message('saved')}`;
  $('pixel-status').textContent=message(result.resized?'resized':'unchanged');
  $('metadata').textContent=message(result.original?'retained':'removed');
 }
 // The button names the file that is actually offered: a kept original is not a JPEG.
 $('download').textContent=result?.kept?message('downloadOriginal'):(language==='ko'?korean:en).download;
}
function setLanguage(next){
 language=next;document.documentElement.lang=next;
 for(const el of translatable)if(el.id!=='status')el.innerHTML=(next==='ko'?korean:en)[el.dataset.i18n]??korean[el.dataset.i18n];
 $('language').textContent=next==='ko'?'English':'한국어';$('language').lang=next==='ko'?'en':'ko';
 $('before').alt=next==='ko'?'원본 사진 미리보기':'Original photo preview';$('after').alt=next==='ko'?'압축 사진 미리보기':'Compressed photo preview';
 document.title=seoTitle[next];
 document.querySelector('meta[name="description"]')?.setAttribute('content',seoDescription[next]);
 // Keep ?lang=en shareable so hreflang and a shared link open in the same language.
 try{const shared=new URL(location.href);if(next==='en')shared.searchParams.set('lang','en');else shared.searchParams.delete('lang');history.replaceState(null,'',shared.pathname+(shared.search||'')+shared.hash);}catch{}
 render();
}
function reset(){
 if(busy)return;
 hideSaveModal();
 releaseResult();
 if(photo){revoke(photo.url);photo.bitmap.close();photo=null;}
 $('before').removeAttribute('src');$('after').removeAttribute('src');$('file').value='';
 errorKey=null;state('empty');
}
// createImageBitmap covers JPEG/PNG/WebP. Safari can decode HEIC in an <img>
// before it can in createImageBitmap, so that path is tried before giving up.
async function decode(file){
 try{return await createImageBitmap(file,{imageOrientation:'from-image'});}
 catch(bitmapError){
  const src=URL.createObjectURL(file),img=new Image();
  try{
   img.src=src;
   if(img.decode)await img.decode();else await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});
   if(!img.naturalWidth||!img.naturalHeight)throw bitmapError;
   const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw bitmapError;
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
   const bitmap=await createImageBitmap(canvas);canvas.width=1;canvas.height=1;return bitmap;
  }catch{throw bitmapError;}finally{URL.revokeObjectURL(src);}
 }
}
async function load(files){
 if(busy)return;
 reset();
 if(files.length!==1){failure('batch');return;}
 const file=files[0];setBusy(true);state('reading');
 let bitmap;
 try{
  if(file.size>MAX_BYTES)throw new Error('size');
  const header=new Uint8Array(await file.arrayBuffer());
  const format=detectFormat(header);
  if(format==='unknown')throw new Error('unsupported');
  if(format==='jpeg')jpegDimensions(header);
  if(format==='png')pngDimensions(header);
  try{bitmap=await decode(file);}catch{throw new Error(format==='heic'?'heic':'corrupt');}
  if(bitmap.width*bitmap.height>MAX_PIXELS)throw new Error('pixels');
  photo={file,bitmap,format,width:bitmap.width,height:bitmap.height,url:url(file),task:null};bitmap=null;
  $('before').src=photo.url;errorKey=null;state('ready');
 }catch(error){bitmap?.close();emit('compression_error',{error_code:error.message});failure(error.message);}finally{setBusy(false);}
}
function canvasAt(width,height){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('memory');
 // JPEG has no alpha: transparent PNG/WebP areas become white instead of black.
 ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(photo.bitmap,0,0,width,height);
 return canvas;
}
async function compress(accepted=null){
 if(busy||!photo)return;
 let target;try{target=limit();}catch{failure('target');return;}
 const choice=accepted;
 if(choice&&(!offer||choice!==offer||choice.limit!==target))return;
 releaseResult();$('after').removeAttribute('src');errorKey=null;setBusy(true);state('working');
 let canvas;const started=performance.now();
 try{
  // Only an unmodified JPEG keeps the original bytes; PNG/WebP are always re-encoded to JPEG.
  const original=photo.format==='jpeg'&&!choice&&photo.file.size<=target;
  // First target remains fixed through all retries for this selected photo.
  if(!photo.task){
   photo.task={id:crypto.randomUUID(),firstLimit:target,firstKind:targetKind,alreadySmall:original,downloaded:false};
   emit('task_start',{size_bucket:photo.file.size<100000?'under100KB':photo.file.size<1000000?'100KB-1MB':'1MB-10MB'});
  }
  if(choice)emit('resize_accept',{resized:true});
  const width=choice?.width||photo.width,height=choice?.height||photo.height;
  let blob,minimumBytes,candidateBytes=0;
  if(original)blob=photo.file;
  else {canvas=canvasAt(width,height);({blob,minimumBytes}=await searchQuality(canvas,target));}
  // The tool never hands back a file larger than the one that was chosen: a
  // re-encode that grows (small or already-optimised PNG/WebP) yields the source.
  const kept=!original&&!!blob&&pickSmaller(blob.size,photo.file.size)==='original';
  if(kept){candidateBytes=blob.size;blob=photo.file;}
  if(blob&&blob.size<=target){
   result={blob,width:kept?photo.width:width,height:kept?photo.height:height,original:original||kept,kept,candidateBytes,resized:!kept&&(width!==photo.width||height!==photo.height),url:url(blob)};
   $('after').src=result.url;state(original?'original':kept?'kept':'success');
   emit('compression_success',{first_limit_met:blob.size<=photo.task.firstLimit,current_limit_met:true,resized:result.resized,duration_bucket:performance.now()-started<1000?'under1s':performance.now()-started<=5000?'1-5s':'over5s'});
  }else{
   // Offer math only: do not create a reduced canvas before explicit acceptance.
   const ratio=Math.min(.85,Math.sqrt(target/minimumBytes)*.85);
   const newWidth=Math.max(1,Math.floor(width*ratio));
   const newHeight=Math.max(1,Math.round(newWidth*photo.height/photo.width));
   if(newWidth>=width||newHeight>=height)throw new Error('memory');
   offer={width:newWidth,height:newHeight,limit:target};state('offered');
   emit('resize_offer',{resized:false});
   emit('compression_error',{error_code:'limit'});
  }
 }catch(error){emit('compression_error',{error_code:error.message});failure(error.message);}finally{if(canvas){canvas.width=1;canvas.height=1;}setBusy(false);}
}
// ---------------------------------------------------------------- saving a photo
// On a phone a plain <a download> lands in Files/Downloads, not in Photos (iOS) or the
// gallery (Android). Only the share sheet — or a long-press on a shown image — reaches the
// photo library, so a mobile environment takes that route first (#7).
function isMobileEnv(){
 const coarse=!!(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches);
 const mobileUa=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||'');
 return coarse||mobileUa;
}
function canShareFile(file){
 if(!file||!isMobileEnv())return false;
 if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function')return false;
 try{return !!navigator.canShare({files:[file]});}catch{return false;}
}
// result.blob already exists: the File is built without awaiting anything so the share
// sheet opens inside the click's own call stack (iOS drops the gesture after an await).
// The type follows the name, because a kept original can still be PNG or WebP.
const MIME_BY_EXT={jpg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic'};
function createFile(blob,name){
 const ext=(name.split('.').pop()||'').toLowerCase();
 try{return new File([blob],name,{type:MIME_BY_EXT[ext]||blob.type||'image/jpeg'});}catch{return null;}
}
const EXT={jpeg:'jpg',png:'png',webp:'webp',heic:'heic'};
function saveName(){
 if(!result.original)return 'framefit-compressed.jpg';
 return `framefit-original.${EXT[result.kept?photo.format:'jpeg']||'jpg'}`;
}
function downloadFile(name){
 const link=document.createElement('a');
 link.href=result.url;link.download=name;
 document.body.append(link);link.click();link.remove();
}
// One download_attempt per task: a share sheet the user closed is not a save.
function recordSave(method){
 if(!result||!photo?.task)return;
 const firstMet=result.blob.size<=photo.task.firstLimit;
 emit('download_attempt',{save_method:method,first_limit_met:firstMet,current_limit_met:true,resized:result.resized,primary_eligible:firstMet&&!photo.task.alreadySmall,first_download_attempt:!photo.task.downloaded});
 photo.task.downloaded=true;
}
let saveModalFocus=null;
function showSaveModal(file,name){
 if(!result)return;
 saveModalFocus=document.activeElement;
 $('save-modal-img').src=result.url;
 $('save-modal-img').alt=name;
 $('save-modal-share').hidden=!canShareFile(file);
 $('save-modal').hidden=false;
 document.documentElement.classList.add('modal-open');
 try{$('save-modal-close').focus({preventScroll:true});}catch{$('save-modal-close').focus();}
}
function hideSaveModal(){
 if($('save-modal').hidden)return;
 $('save-modal').hidden=true;
 $('save-modal-img').removeAttribute('src');$('save-modal-img').alt='';
 document.documentElement.classList.remove('modal-open');
 const focus=saveModalFocus;saveModalFocus=null;
 if(focus&&document.contains(focus)){try{focus.focus({preventScroll:true});}catch{focus.focus();}}
}
// No usable share sheet (in-app browser, older engine): keep the download and open the
// long-press preview so the photo can still reach the library.
function fallbackSave(file,name){
 if(!result)return;
 downloadFile(name);recordSave('preview_modal');showSaveModal(file,name);
}
function shareOrFallback(file,name){
 const photoAtClick=photo;
 const current=()=>photo===photoAtClick&&!!result;
 let shared;
 try{shared=navigator.share({files:[file],title:'FrameFit'});}
 catch(error){
  if(error&&error.name==='AbortError')return;
  if(current())fallbackSave(file,name);return;
 }
 if(shared&&typeof shared.then==='function'){
  shared.then(()=>{
   if(!current())return;
   recordSave('share');state('shareDone');
  },error=>{
   // The user closed the share sheet: no error, no modal, no attempt recorded.
   if(error&&error.name==='AbortError')return;
   if(current())fallbackSave(file,name);
  });
 }else{
  recordSave('share');state('shareDone');
 }
}
$('file').addEventListener('change',e=>load([...e.target.files]));
$('drop').addEventListener('dragover',e=>{e.preventDefault();if(!busy)$('drop').classList.add('dragging');});
$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('dragging'));
$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('dragging');load([...e.dataTransfer.files]);});
function targetChanged(){if(busy)return;hideSaveModal();releaseResult();$('after').removeAttribute('src');errorKey=null;if(photo)state('changed');else render();}
$('target').addEventListener('input',()=>{targetKind='custom';targetChanged();});
for(const button of document.querySelectorAll('[data-kb]'))button.addEventListener('click',()=>{$('target').value=button.dataset.kb;targetKind=button.dataset.kb;targetChanged();});
$('compress').addEventListener('click',()=>compress());
$('accept-resize').addEventListener('click',()=>compress(offer));
$('decline-resize').addEventListener('click',()=>{offer=null;state('declined');});
$('reset').addEventListener('click',()=>{reset();$('file').focus();});
$('download').addEventListener('click',()=>{
 if(busy||!result||result.blob.size>limit())return;
 const name=saveName(),mobile=isMobileEnv(),file=createFile(result.blob,name);
 if(mobile&&canShareFile(file)){shareOrFallback(file,name);return;}
 downloadFile(name);
 recordSave(mobile?'preview_modal':'download');
 if(mobile)showSaveModal(file,name);
});
$('save-modal-close').addEventListener('click',()=>hideSaveModal());
$('save-modal').addEventListener('click',event=>{if(event.target===$('save-modal'))hideSaveModal();});
$('save-modal-download').addEventListener('click',()=>{if(busy||!result)return;downloadFile(saveName());});
$('save-modal-share').addEventListener('click',()=>{
 if(!result)return;
 const name=saveName(),file=createFile(result.blob,name);
 if(!canShareFile(file))return;
 // A tap inside the modal is a fresh user activation, so the sheet can open again.
 try{
  const shared=navigator.share({files:[file],title:'FrameFit'});
  if(shared&&typeof shared.then==='function')shared.then(()=>{hideSaveModal();state('shareDone');},()=>{/* sheet closed — keep the modal */});
  else{hideSaveModal();state('shareDone');}
 }catch{/* Keep the preview so saving by long-press is still possible. */}
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('save-modal').hidden)hideSaveModal();});
$('language').addEventListener('click',()=>setLanguage(language==='ko'?'en':'ko'));
// A restored bfcache document would hold a closed bitmap and revoked URLs.
// Reload discards any suspended compression callbacks and starts a new task.
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
window.addEventListener('pagehide',()=>{for(const value of urls)URL.revokeObjectURL(value);urls.clear();photo?.bitmap.close();});
setLanguage(initialLanguage);
