import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {syntheticJPEG,choosePhoto,dismissSaveModal,baseURL} from './helpers.mjs';

const events=page=>page.evaluate(()=>window.__framefitQA?.events||[]);

// tnals23000-ops/image-compressor#7 — on a phone the save button must reach Photos/Gallery,
// not the Files/downloads folder. iOS Safari and Android Chrome both go through the share
// sheet; anything that cannot open it gets the long-press preview modal.
async function ready(page){
 await page.goto('/?qa=1');
 await choosePhoto(page,await syntheticJPEG(page));
 await page.locator('#compress').click();
 await expect(page.locator('#download')).toBeEnabled();
}

// Records share calls, proves the call happened inside the click task (before any
// microtask drained: no `await`/async callback between the click and navigator.share),
// and returns a resolved promise like a completed share.
async function stubShare(page,{canShare=true,behavior='resolve'}={}){
 await page.addInitScript(({canShare,behavior})=>{
  window.__save={calls:0,microtaskDrained:null,activation:null,files:[]};
  document.addEventListener('click',()=>{
   window.__save.microtaskDrained=false;
   queueMicrotask(()=>{window.__save.microtaskDrained=true;});
  },true);
  Object.defineProperty(navigator,'canShare',{configurable:true,value:data=>canShare&&!!(data&&Array.isArray(data.files)&&data.files.length===1)});
  Object.defineProperty(navigator,'share',{configurable:true,value:data=>{
   const file=data&&data.files&&data.files[0];
   window.__save.calls+=1;
   window.__save.microtaskDrained=!!window.__save.microtaskDrained;
   window.__save.activation=!!(navigator.userActivation&&navigator.userActivation.isActive);
   window.__save.files.push(file?{name:file.name,type:file.type,size:file.size,isFile:file instanceof File}:null);
   if(behavior==='abort')return Promise.reject(Object.assign(new Error('share canceled'),{name:'AbortError'}));
   if(behavior==='denied')return Promise.reject(Object.assign(new Error('share not allowed'),{name:'NotAllowedError'}));
   return Promise.resolve();
  }});
 },{canShare,behavior});
}

async function noDownload(page,ms=1200){
 return page.waitForEvent('download',{timeout:ms}).then(()=>'downloaded').catch(()=>'none');
}

test('desktop click downloads at once: no share call, no preview modal',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='desktop-chromium','desktop-only regression');
 await stubShare(page,{canShare:true});
 await ready(page);
 const waiting=page.waitForEvent('download');
 await page.locator('#download').click();
 const download=await waiting;
 expect(download.suggestedFilename()).toBe('framefit-compressed.jpg');
 expect(await page.evaluate(()=>window.__save.calls)).toBe(0);
 await expect(page.locator('#save-modal')).toBeHidden();
 const attempt=(await events(page)).filter(event=>event.name==='download_attempt').at(-1);
 expect(attempt.save_method).toBe('download');
});

test('phone (pointer: coarse) calls the share sheet synchronously so the image lands in Photos',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='mobile-390-chromium','mobile 390px project');
 await stubShare(page,{canShare:true});
 await ready(page);
 const noFile=noDownload(page);
 await page.locator('#download').click();
 const save=await page.evaluate(()=>window.__save);
 expect(save.calls).toBe(1);
 // Same synchronous call stack as the click: no microtask drained before navigator.share.
 expect(save.microtaskDrained).toBe(false);
 expect(save.activation).toBe(true);
 expect(save.files[0]).toMatchObject({name:'framefit-compressed.jpg',type:'image/jpeg',isFile:true});
 expect(save.files[0].size).toBeGreaterThan(0);
 await expect(page.locator('#status')).toContainText('공유 시트');
 await expect(page.locator('#save-modal')).toBeHidden();
 expect(await noFile).toBe('none');
 const attempt=(await events(page)).filter(event=>event.name==='download_attempt').at(-1);
 expect(attempt.save_method).toBe('share');
 expect(attempt.first_download_attempt).toBe(true);
});

test('closing the share sheet is silent: no error, no modal, no download attempt',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='mobile-390-chromium','mobile 390px project');
 await stubShare(page,{canShare:true,behavior:'abort'});
 await ready(page);
 const noFile=noDownload(page);
 await page.locator('#download').click();
 expect(await noFile).toBe('none');
 await page.waitForTimeout(150);
 await expect(page.locator('#save-modal')).toBeHidden();
 await expect(page.locator('#error')).toBeHidden();
 await expect(page.locator('#status')).toContainText('현재 목표 용량 이하');
 expect((await events(page)).filter(event=>event.name==='download_attempt')).toHaveLength(0);
 expect(await page.evaluate(()=>document.querySelector('#download').disabled)).toBe(false);
});

test('a share sheet that cannot open falls back to download plus long-press preview modal',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='mobile-390-chromium','mobile 390px project');
 await stubShare(page,{canShare:true,behavior:'denied'});
 await ready(page);
 const waiting=page.waitForEvent('download');
 await page.locator('#download').click();
 expect((await waiting).suggestedFilename()).toBe('framefit-compressed.jpg');
 const modal=page.locator('#save-modal');
 await expect(modal).toBeVisible();
 await expect(page.locator('#save-modal-title')).toContainText('사진첩');
 await expect(page.locator('#save-modal-body')).toContainText('길게 눌러');
 const src=await page.locator('#save-modal-img').getAttribute('src');
 expect(src).toMatch(/^blob:/);
 await expect(page.locator('#save-modal-share')).toBeVisible();
 const attempt=(await events(page)).filter(event=>event.name==='download_attempt').at(-1);
 expect(attempt.save_method).toBe('preview_modal');

 // Escape closes and restores focus; the backdrop click closes too.
 await page.keyboard.press('Escape');
 await expect(modal).toBeHidden();
 expect(await page.locator('#save-modal-img').getAttribute('src')).toBeNull();
 await page.locator('#download').click();
 await expect(modal).toBeVisible();
 await page.locator('#save-modal').click({position:{x:6,y:6}});
 await expect(modal).toBeHidden();

 // The modal's own share button gets a fresh user activation and retries the share sheet.
 await page.locator('#download').click();
 await expect(modal).toBeVisible();
 await page.locator('#save-modal-share').click();
 await expect(modal).toBeHidden();
 await expect(page.locator('#status')).toContainText('공유 시트');
 expect(await page.evaluate(()=>window.__save.calls)).toBe(2);
});

test('without a share sheet the modal offers long-press, file download and close',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='mobile-390-chromium','mobile 390px project');
 await ready(page);
 const waiting=page.waitForEvent('download');
 await page.locator('#download').click();
 expect((await waiting).suggestedFilename()).toBe('framefit-compressed.jpg');
 const modal=page.locator('#save-modal');
 await expect(modal).toBeVisible();
 await expect(page.locator('#save-modal-share')).toBeHidden();
 const saved=page.waitForEvent('download');
 await page.locator('#save-modal-download').click();
 expect((await saved).suggestedFilename()).toBe('framefit-compressed.jpg');
 await expect(modal).toBeVisible();
 await page.locator('#save-modal-close').click();
 await expect(modal).toBeHidden();
 expect((await events(page)).filter(event=>event.name==='download_attempt')).toHaveLength(1);
});

test('Android UA uses the same share path to the gallery',async({browser},testInfo)=>{
 test.skip(testInfo.project.name!=='desktop-chromium','run once');
 const context=await browser.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,deviceScaleFactor:2.625,
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36'});
 const page=await context.newPage();
 try{
  await stubShare(page,{canShare:true});
  await page.goto(`${baseURL()}/?qa=1`);
  await choosePhoto(page,await syntheticJPEG(page));
  await page.locator('#compress').click();
  await expect(page.locator('#download')).toBeEnabled();
  const noFile=noDownload(page);
  await page.locator('#download').click();
  const save=await page.evaluate(()=>window.__save);
  expect(save.calls).toBe(1);
  expect(save.microtaskDrained).toBe(false);
  expect(save.files[0]).toMatchObject({name:'framefit-compressed.jpg',type:'image/jpeg',isFile:true});
  expect(await noFile).toBe('none');
  await expect(page.locator('#save-modal')).toBeHidden();
  const attempt=(await events(page)).filter(event=>event.name==='download_attempt').at(-1);
  expect(attempt.save_method).toBe('share');
 }finally{await context.close();}
});

test('Android UA without a share sheet still reaches the gallery through the modal',async({browser},testInfo)=>{
 test.skip(testInfo.project.name!=='desktop-chromium','run once');
 const context=await browser.newContext({viewport:{width:412,height:915},isMobile:true,hasTouch:true,
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36'});
 const page=await context.newPage();
 try{
  await page.goto(`${baseURL()}/?qa=1`);
  await choosePhoto(page,await syntheticJPEG(page));
  await page.locator('#compress').click();
  await expect(page.locator('#download')).toBeEnabled();
  const waiting=page.waitForEvent('download');
  await page.locator('#download').click();
  await waiting;
  await expect(page.locator('#save-modal')).toBeVisible();
  await expect(page.locator('#save-modal-share')).toBeHidden();
  await expect(page.locator('#save-modal-img')).toHaveAttribute('src',/^blob:/);
  await dismissSaveModal(page);
 }finally{await context.close();}
});

test('an already-small JPEG keeps its original file name in the share sheet',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='mobile-390-chromium','mobile 390px project');
 const fixture=await readFile('tests/fixtures/exif-original.jpg');
 await stubShare(page,{canShare:true});
 await page.goto('/?qa=1');
 await choosePhoto(page,fixture,'private-original-name.jpg');
 await page.locator('[data-kb="200"]').click();
 await page.locator('#compress').click();
 await expect(page.locator('#download')).toBeEnabled();
 const noFile=noDownload(page);
 await page.locator('#download').click();
 const save=await page.evaluate(()=>window.__save);
 expect(save.files[0]).toMatchObject({name:'framefit-original.jpg',type:'image/jpeg'});
 expect(save.files[0].size).toBe(fixture.length);
 expect(await noFile).toBe('none');
});
