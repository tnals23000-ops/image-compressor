import {test,expect} from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {jpegDimensions} from '../../src/core.js';
import {dismissSaveModal} from './helpers.mjs';
function events(page){return page.evaluate(()=>window.__framefitQA?.events||[]);}
test('retries retain first target and duplicate clicks do not duplicate task starts',async({page})=>{
 await page.goto('/?qa=1'); await select(page,await image(page));
 await page.locator('[data-kb="50"]').click();
 await page.locator('#compress').evaluate(button=>{button.click();button.click();});
 await expect(page.locator('#resize-offer')).toBeVisible();
 await expect(page.locator('#download')).toBeDisabled();
 await page.locator('[data-kb="200"]').click();await page.locator('#compress').click();
 await expect(page.locator('#download')).toBeEnabled();
 const bytes=await download(page);expect(bytes.length).toBeGreaterThan(50000);
 const all=await events(page);expect(all.filter(e=>e.name==='task_start')).toHaveLength(1);
 const attempt=all.find(e=>e.name==='download_attempt');
 expect(attempt).toBeDefined();expect(attempt.first_limit_met).toBe(false);expect(attempt.primary_eligible).toBe(false);expect(attempt.target_relaxed).toBe(true);
 await download(page);const attempts=(await events(page)).filter(e=>e.name==='download_attempt');
 expect(attempts.map(e=>e.first_download_attempt)).toEqual([true,false]);
 await select(page,await image(page,550,420,37));await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();
 const starts=(await events(page)).filter(e=>e.name==='task_start');expect(starts).toHaveLength(2);expect(starts[0].task_id).not.toBe(starts[1].task_id);
});
async function image(page,w=600,h=400,seed=19) {
 return Buffer.from(await page.evaluate(async({w,h,seed})=>{
  const c=document.createElement('canvas'); c.width=w;c.height=h;const ctx=c.getContext('2d');
  const data=ctx.createImageData(w,h);let n=seed;
  for(let i=0;i<data.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0; data.data[i]=n&255;data.data[i+1]=(n>>>8)&255;data.data[i+2]=(n>>>16)&255;data.data[i+3]=255;}
  ctx.putImageData(data,0,0);ctx.fillStyle='white';ctx.font='40px sans-serif';ctx.fillText('S002 SYNTHETIC QA',30,70);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));return [...new Uint8Array(await b.arrayBuffer())];
 },{w,h,seed}));
}
async function select(page,buffer,name='synthetic-private-name.jpg') {await page.locator('#file').setInputFiles({name,mimeType:'image/jpeg',buffer});await expect(page.locator('#compress')).toBeEnabled();}
// A mobile environment also opens the save-preview modal (#7); close it before the next step.
async function download(page) {const wait=page.waitForEvent('download');await page.locator('#download').click();const d=await wait;const bytes=await readFile(await d.path());await dismissSaveModal(page);return bytes;}
test('valid JPEG compresses at unchanged resolution and downloaded bytes really meet limit',async({page})=>{
 await page.goto('/?qa=1');await page.locator('#language').click();
 await expect(page.locator('#file')).toHaveCount(1);
 const input=await image(page);
 await select(page,input);await page.locator('#compress').click();
 await expect(page.locator('#download')).toBeEnabled();
 const bytes=await download(page); expect(bytes.length).toBeLessThanOrEqual(100000);
 expect(bytes[0]).toBe(255);expect(bytes[1]).toBe(216);
 const dims=await page.evaluate(async arr=>{const b=await createImageBitmap(new Blob([new Uint8Array(arr)],{type:'image/jpeg'}));const result=[b.width,b.height];b.close();return result;},[...bytes]);
 expect(dims).toEqual([600,400]);
 await expect(page.locator('#pixel-status')).toHaveText(/unchanged/i);
});
test('back-forward cache restore clears released photo resources safely',async({page})=>{
 await page.goto('/?qa=1');await select(page,await image(page));await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();
 await page.evaluate(()=>{dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await expect(page.locator('#compress')).toBeDisabled();await expect(page.locator('#download')).toBeDisabled();await expect(page.locator('#comparison')).toBeHidden();
 await select(page,await image(page));await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();
});
test('resize decline never produces a smaller canvas, target edits clear stale downloads, encode failure recovers',async({page})=>{
 await page.addInitScript(()=>{window.__reducedDraws=0;const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.width<600||this.canvas.height<400)window.__reducedDraws++;return draw.apply(this,args);};});
 await page.goto('/?qa=1');await page.locator('#language').click();await select(page,await image(page));await page.locator('[data-kb="50"]').click();await page.locator('#compress').click();await expect(page.locator('#resize-offer')).toBeVisible();
 await page.locator('#decline-resize').click();await expect(page.locator('#resize-offer')).toBeHidden();await expect(page.locator('#download')).toBeDisabled();expect(await page.evaluate(()=>window.__reducedDraws)).toBe(0);
 await page.locator('[data-kb="100"]').click();
 await page.evaluate(()=>{const encode=HTMLCanvasElement.prototype.toBlob;let first=true;HTMLCanvasElement.prototype.toBlob=function(callback,...args){if(first){first=false;callback(null);return;}return encode.call(this,callback,...args);};});
 await page.locator('#compress').click();await expect(page.locator('#error')).toContainText('could not process');await expect(page.locator('#status')).not.toContainText('Compressing locally');await expect(page.locator('#compress')).toBeEnabled();await expect(page.locator('#download')).toBeDisabled();
 await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();
 await page.locator('#target').fill('10');await expect(page.locator('#download')).toBeDisabled();await expect(page.locator('#result-details')).toBeHidden();
 const all=await events(page);expect(all.filter(e=>e.name==='task_start')).toHaveLength(1);expect(all.filter(e=>e.name==='compression_error').map(e=>e.error_code)).toContain('memory');expect(all.filter(e=>e.name==='resize_accept')).toHaveLength(0);
});
export {image,select,download};
