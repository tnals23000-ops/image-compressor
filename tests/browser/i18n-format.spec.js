import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {dismissSaveModal} from './helpers.mjs';

// Synthetic sources generated in the page: no real photos, no fixtures on disk.
async function source(page,type='image/jpeg',w=600,h=400,seed=19){
 return Buffer.from(await page.evaluate(async({type,w,h,seed})=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');const data=ctx.createImageData(w,h);let n=seed;
  for(let i=0;i<data.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0;data.data[i]=n&255;data.data[i+1]=(n>>>8)&255;data.data[i+2]=(n>>>16)&255;data.data[i+3]=255;}
  ctx.putImageData(data,0,0);ctx.fillStyle='white';ctx.font='40px sans-serif';ctx.fillText('S002 FORMAT QA',30,70);
  const blob=await new Promise(r=>canvas.toBlob(r,type,.95));
  if(!blob||blob.type!==type)throw new Error(`could not encode ${type}`);
  return [...new Uint8Array(await blob.arrayBuffer())];
 },{type,w,h,seed}));
}
async function transparentPng(page,w=160,h=160){
 return Buffer.from(await page.evaluate(async({w,h})=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#c81e1e';ctx.fillRect(w*.3,h*.3,w*.4,h*.4);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
  return [...new Uint8Array(await blob.arrayBuffer())];
 },{w,h}));
}
async function select(page,buffer,name,type){
 await page.locator('#file').setInputFiles({name,mimeType:type,buffer});
}
async function save(page){
 const waiting=page.waitForEvent('download');await page.locator('#download').click();
 const download=await waiting;const result={name:download.suggestedFilename(),bytes:await readFile(await download.path())};
 await dismissSaveModal(page);
 return result;
}
async function decoded(page,bytes){
 return page.evaluate(async data=>{
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/jpeg'}));
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
  const corner=[...ctx.getImageData(2,2,1,1).data];const info={width:bitmap.width,height:bitmap.height,corner};
  bitmap.close();canvas.width=1;return info;
 },[...bytes]);
}

test('first visit is Korean and Helvetica; English toggle shows a plain & with no entity text',async({page})=>{
 await page.goto('/');
 await expect(page.locator('html')).toHaveAttribute('lang','ko');
 await expect(page.locator('h1')).toContainText('제출할 사진을');
 await expect(page.locator('#language')).toHaveText('English');
 await expect(page.locator('#status')).toContainText('선택한 사진의');
 await expect(page).toHaveTitle(/사진/);
 const fonts=await page.evaluate(()=>({body:getComputedStyle(document.body).fontFamily,h1:getComputedStyle(document.querySelector('h1')).fontFamily,stats:getComputedStyle(document.querySelector('#proposed')).fontFamily}));
 expect(fonts.body).toContain('Helvetica');
 expect(fonts.h1).toContain('Helvetica');
 expect(fonts.stats).toContain('Helvetica');
 expect(fonts.body).not.toContain('Georgia');
 await page.locator('#language').click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('#language')).toHaveText('한국어');
 const status=await page.locator('#status').evaluate(el=>({text:el.textContent,html:el.innerHTML}));
 expect(status.text).toBe('Your before & after will appear here.');
 expect(status.text).not.toContain('&amp;');
 expect(status.html).not.toContain('&amp;amp;');
 await page.locator('#language').click();
 await expect(page.locator('#status')).toHaveText('선택한 사진의 압축 전후를 여기서 확인하세요.');
});

test('PNG and WebP sources compress to a JPEG at or below the limit with pixels kept',async({page})=>{
 await page.goto('/?qa=1');
 for(const [type,label] of [['image/png','PNG'],['image/webp','WebP']]){
  await page.locator('#file').setInputFiles({name:`source-${label}`,mimeType:type,buffer:await source(page,type)});
  await expect(page.locator('#compress')).toBeEnabled();
  await expect(page.locator('#before-stats')).toContainText('600 × 400');
  await page.locator('#compress').click();
  await expect(page.locator('#download')).toBeEnabled();
  const saved=await save(page);
  expect(saved.name).toMatch(/\.jpg$/);
  expect(saved.bytes[0]).toBe(255);expect(saved.bytes[1]).toBe(216);expect(saved.bytes[2]).toBe(255);
  expect(saved.bytes.length).toBeLessThanOrEqual(100000);
  const info=await decoded(page,saved.bytes);
  expect({width:info.width,height:info.height}).toEqual({width:600,height:400});
  await expect(page.locator('#pixel-status')).toHaveText('픽셀 크기 유지');
  await page.locator('#reset').click();
 }
});

test('a small PNG is re-encoded to JPEG instead of being served as .jpg with PNG bytes',async({page})=>{
 await page.goto('/?qa=1');
 await page.locator('#file').setInputFiles({name:'small-transparent.png',mimeType:'image/png',buffer:await transparentPng(page)});
 await expect(page.locator('#compress')).toBeEnabled();
 await page.locator('#compress').click();
 await expect(page.locator('#download')).toBeEnabled();
 const saved=await save(page);
 expect(saved.name).toMatch(/\.jpg$/);
 expect(saved.bytes[0]).toBe(255);expect(saved.bytes[1]).toBe(216);expect(saved.bytes[2]).toBe(255);
 await expect(page.locator('#metadata')).toContainText('재인코딩');
 const info=await decoded(page,saved.bytes);
 expect({width:info.width,height:info.height}).toEqual({width:160,height:160});
 // Transparent PNG area becomes white, not black, in the JPEG.
 expect(info.corner[0]).toBeGreaterThan(230);expect(info.corner[1]).toBeGreaterThan(230);expect(info.corner[2]).toBeGreaterThan(230);
 const events=await page.evaluate(()=>window.__framefitQA.events);
 const attempt=events.filter(event=>event.name==='download_attempt').at(-1);
 expect(attempt.primary_eligible).toBe(true);
});

test('undecodable HEIC and unsupported files get specific guidance, never a silent failure',async({page})=>{
 await page.goto('/?qa=1');
 const heic=Buffer.from([0,0,0,24,0x66,0x74,0x79,0x70,0x68,0x65,0x69,0x63,0,0,0,0,0,0,0,0,0,0,0,0]);
 await select(page,heic,'IMG_0001.HEIC','image/heic');
 await expect(page.locator('#error')).toContainText('HEIC');
 await expect(page.locator('#error')).toContainText('높은 호환성');
 await expect(page.locator('#compress')).toBeDisabled();
 const pdf=Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
 await select(page,pdf,'document.pdf','application/pdf');
 await expect(page.locator('#error')).toContainText('JPEG·PNG·WebP');
 await expect(page.locator('#compress')).toBeDisabled();
 await expect(page.locator('#download')).toBeDisabled();
 const errors=await page.evaluate(()=>window.__framefitQA.events.filter(event=>event.name==='compression_error').map(event=>event.error_code));
 expect(errors).toEqual(['heic','unsupported']);
});

test('?lang=en opens in English, keeps the URL shareable and swaps title, description and hreflang',async({page})=>{
 await page.goto('/?lang=en');
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('h1')).toContainText('fits the form');
 await expect(page).toHaveTitle(/compress a photo to a target size/);
 expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('nothing is uploaded');
 expect(new URL(page.url()).searchParams.get('lang')).toBe('en');
 await page.locator('#language').click();
 await expect(page.locator('html')).toHaveAttribute('lang','ko');
 await expect(page).toHaveTitle(/사진을 목표 용량으로/);
 expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('목표 KB');
 expect(new URL(page.url()).searchParams.get('lang')).toBeNull();
 await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href','https://handyfultools.com/image-compressor/?lang=en');
});
