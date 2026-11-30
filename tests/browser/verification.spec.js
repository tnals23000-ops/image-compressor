import {test,expect} from '@playwright/test';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {jpegDimensions} from '../../src/core.js';
import {dismissSaveModal} from './helpers.mjs';
const manifest=JSON.parse(await readFile(new URL('../fixtures/manifest.json',import.meta.url),'utf8'));
async function takeDownload(page){const waiting=page.waitForEvent('download');await page.locator('#download').click();const d=await waiting;const bytes=await readFile(await d.path());await dismissSaveModal(page);return bytes;}
async function inspectJPEG(page,bytes){
 return page.evaluate(async data=>{
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/jpeg'}));
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);const topRight=[...ctx.getImageData(bitmap.width-5,5,1,1).data];
  const info={width:bitmap.width,height:bitmap.height,topRight};bitmap.close();canvas.width=1;return info;
 },[...bytes]);
}
// The 20 fixed fixtures are checked in two batches with a fresh document each. A single
// 20-task page in this sandbox stalled the renderer's animation frames (Playwright waits for
// click stability) once a 5000×4000 image was attached after 19 earlier tasks; the checked
// files, targets and assertions are unchanged, only the page lifetime is shorter.
async function openMatrix(page,dir){
 const requests=[],errors=[];
 page.on('request',r=>{if(!r.url().startsWith('blob:'))requests.push({url:r.url(),method:r.method(),body:r.postData()});});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const oldDraw=CanvasRenderingContext2D.prototype.drawImage;
  window.__qaDraws=[];
  CanvasRenderingContext2D.prototype.drawImage=function(...args){window.__qaDraws.push({width:this.canvas.width,height:this.canvas.height});return oldDraw.apply(this,args);};
  const create=URL.createObjectURL,revoke=URL.revokeObjectURL;window.__qaURLs=[];
  URL.createObjectURL=function(blob){const value=create.call(URL,blob);window.__qaURLs.push(value);return value;};
  URL.revokeObjectURL=function(value){window.__qaURLs=window.__qaURLs.filter(u=>u!==value);return revoke.call(URL,value);};
 });
 await page.goto('/?qa=1');await page.locator('#language').click();
 await mkdir(`${dir}/downloads`,{recursive:true});
 return {requests,errors};
}
async function runTasks(page,dir,specs){
 const rows=[];
 for(const spec of manifest.tasks.filter(task=>specs.includes(task.id))){
  const input=await readFile(spec.file);expect(createHash('sha256').update(input).digest('hex')).toBe(spec.sha256);
  await page.locator('#file').setInputFiles({name:`private-${spec.id}.jpg`,mimeType:'image/jpeg',buffer:input});
  await expect(page.locator('#compress')).toBeEnabled();
  await expect(page.locator('#before-stats')).toContainText(`${spec.displayWidth} × ${spec.displayHeight}`);
  await page.locator(`[data-kb="${spec.targetKB}"]`).click();
  const drawStart=await page.evaluate(()=>window.__qaDraws.length);
  const started=performance.now();await page.locator('#compress').click();
  await expect.poll(async()=>await page.locator('#download').isEnabled()||await page.locator('#resize-offer').isVisible()).toBe(true);
  const initialDraws=await page.evaluate(start=>window.__qaDraws.slice(start),drawStart);
  expect(initialDraws.every(d=>d.width===spec.displayWidth&&d.height===spec.displayHeight)).toBe(true);
  const accepted=[];
  for(let retry=0;await page.locator('#resize-offer').isVisible()&&retry<5;retry++){
   await expect(page.locator('#download')).toBeDisabled();
   const proposal=await page.locator('#proposed').innerText();const match=proposal.match(/size: (\d+) × (\d+)/);
   expect(match).not.toBeNull();accepted.push({width:Number(match[1]),height:Number(match[2])});
   await page.locator('#accept-resize').click();
   await expect.poll(async()=>await page.locator('#download').isEnabled()||await page.locator('#resize-offer').isVisible()).toBe(true);
  }
  await expect(page.locator('#download')).toBeEnabled();const elapsedMs=performance.now()-started;
  const output=await takeDownload(page);expect(output.length).toBeLessThanOrEqual(spec.targetKB*1000);
  const expected=accepted.at(-1)||{width:spec.displayWidth,height:spec.displayHeight};
  const decoded=await inspectJPEG(page,output);
  expect({width:decoded.width,height:decoded.height}).toEqual(expected);
  // Rounding to integer pixels is allowed; aspect ratio error <=1 output pixel.
  expect(Math.abs(expected.height-expected.width*spec.displayHeight/spec.displayWidth)).toBeLessThanOrEqual(1);
  const taskEvents=await page.evaluate(()=>window.__framefitQA.events);
  const attempt=taskEvents.filter(e=>e.name==='download_attempt').at(-1);
  expect(attempt.first_limit_met).toBe(true);expect(attempt.developer_test).toBe(true);
  const original=input.length<=spec.targetKB*1000;
  expect(attempt.primary_eligible).toBe(!original);
  if(original){expect(output.equals(input)).toBe(true);await expect(page.locator('#metadata')).toContainText('metadata retained');}
  else {expect(output.includes(Buffer.from('Exif\0\0'))).toBe(false);await expect(page.locator('#metadata')).toContainText('not copied');}
  if(spec.orientation===6){expect(decoded.topRight[0]).toBeGreaterThan(180);expect(decoded.topRight[2]).toBeLessThan(80);}
  await writeFile(`${dir}/downloads/${spec.id}.jpg`,output);
  rows.push({id:spec.id,targetKB:spec.targetKB,inputBytes:input.length,outputBytes:output.length,width:decoded.width,height:decoded.height,accepted,originalUnchanged:original,elapsedMs,verified:true,visualQuality:'synthetic only; human face/readability review pending'});
  if(spec.id==='exif-rotated')await page.screenshot({path:`${dir}/result.png`,fullPage:true});
  // Selecting a new photo releases all prior image URLs (only current two remain).
  expect(await page.evaluate(()=>window.__qaURLs.length)).toBeLessThanOrEqual(2);
 }
 return rows;
}
async function closeMatrix(page,dir,part,rows,{requests,errors},testInfo,browser){
 await page.locator('#reset').click();expect(await page.evaluate(()=>window.__qaURLs)).toEqual([]);
 expect(errors).toEqual([]);
 const allowedPaths=new Set(['/','/src/style.css','/src/app.js','/src/core.js','/src/i18n.js','/src/analytics.js','/favicon.ico']);
 for(const request of requests){const u=new URL(request.url);expect(u.origin).toBe(`http://127.0.0.1:${process.env.PORT || 4173}`);expect(allowedPaths.has(u.pathname)).toBe(true);expect(request.method).toBe('GET');expect(request.body).toBeNull();expect(request.url).not.toContain('private-');}
 const sorted=rows.map(r=>r.elapsedMs).sort((a,b)=>a-b);const p95Ms=sorted[Math.ceil(sorted.length*.95)-1];
 const report={project:testInfo.project.name,part,browserVersion:browser.version(),viewport:page.viewportSize(),fixtureKind:'synthetic; no real faces or target users',tasks:rows.length,verified:rows.filter(r=>r.verified).length,primaryEligibleTasks:rows.filter(r=>!r.originalUnchanged).length,p95Ms,timingDefinition:'click Compress to verified result UI, including automated explicit resize accepts; local QA only, not production p95',requests,errors,rows};
 await writeFile(`${dir}/tasks${part===1?'':`-${part}`}.json`,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({project:report.project,part,tasks:report.tasks,verified:report.verified,p95Ms}));
}
test('15 fixed valid JPEG tasks (landscape, portrait, high detail): real saved bytes, consented resolution, EXIF, network and measured timings',async({page,browser},testInfo)=>{
 test.setTimeout(180000);
 const dir=`qa/${testInfo.project.name}`;const state=await openMatrix(page,dir);
 await page.screenshot({path:`${dir}/empty.png`,fullPage:true});
 const rows=await runTasks(page,dir,['landscape-1','landscape-2','landscape-3','landscape-4','landscape-5','landscape-6','portrait-1','portrait-2','portrait-3','portrait-4','portrait-5','high-detail-1','high-detail-2','high-detail-3','high-detail-4']);
 await closeMatrix(page,dir,1,rows,state,testInfo,browser);
});
test('5 fixed valid JPEG tasks (tiny, original, EXIF orientation, 20MP boundary): real saved bytes, consented resolution, EXIF, network and measured timings',async({page,browser},testInfo)=>{
 test.setTimeout(180000);
 const dir=`qa/${testInfo.project.name}`;const state=await openMatrix(page,dir);
 const rows=await runTasks(page,dir,['tiny','small-original','exif-rotated','exif-original','20mp-boundary']);
 await closeMatrix(page,dir,2,rows,state,testInfo,browser);
});

test('errors, target boundaries, language, original metadata and keyboard recovery',async({page})=>{
 await page.goto('/?qa=1');
 await expect(page.locator('html')).toHaveAttribute('lang','ko');await expect(page.locator('#compress')).toContainText('압축하기');
 await page.locator('#language').click();await expect(page.locator('html')).toHaveAttribute('lang','en');
 const pdf=Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
 const png=Buffer.from([137,80,78,71,13,10,26,10]);
 const corrupt=Buffer.from([255,216,255,192,0,17,8,0,100,0,200,3,1,17,0,2,17,0,3,17,0,255,217]);
 const pixels=Buffer.from(corrupt);pixels[7]=15;pixels[8]=160;pixels[9]=19;pixels[10]=137;
 const cases=[{buffer:pdf,error:'Only JPEG'}, {buffer:png,error:'cannot be decoded'}, {buffer:corrupt,error:'cannot be decoded'}, {buffer:pixels,error:'20 megapixels'}, {buffer:Buffer.alloc(10000001),error:'over 10MB'}];
 for(const {buffer,error} of cases){
  await page.locator('#file').setInputFiles({name:'sensitive-name.jpg',mimeType:'image/jpeg',buffer});
  await expect(page.locator('#error')).toContainText(error);await expect(page.locator('#compress')).toBeDisabled();await expect(page.locator('#download')).toBeDisabled();
 }
 await page.locator('#file').setInputFiles('tests/fixtures/exif-original.jpg');await expect(page.locator('#compress')).toBeEnabled();
 for(const target of ['9','1001','12.5','']){await page.locator('#target').fill(target);await page.locator('#compress').click();await expect(page.locator('#error')).toContainText('whole number');await expect(page.locator('#download')).toBeDisabled();}
 await page.locator('#target').fill('50');await page.locator('#compress').focus();await page.keyboard.press('Enter');await expect(page.locator('#download')).toBeEnabled();
 const original=await takeDownload(page);expect(original.equals(await readFile('tests/fixtures/exif-original.jpg'))).toBe(true);expect(original.includes(Buffer.from('Exif\0\0'))).toBe(true);
 await page.locator('#language').click();await expect(page.locator('html')).toHaveAttribute('lang','ko');await expect(page.locator('#compress')).toContainText('압축하기');await expect(page.locator('#metadata')).toContainText('유지');
 await page.locator('#language').click();await expect(page.locator('html')).toHaveAttribute('lang','en');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const all=await page.evaluate(()=>window.__framefitQA.events);expect(JSON.stringify(all)).not.toContain('sensitive-name');expect(JSON.stringify(all)).not.toContain('Exif');
 await page.locator('#reset').click();await expect(page.locator('#compress')).toBeDisabled();await expect(page.locator('#file')).toBeFocused();
});

test('exact 10MB byte boundary is accepted and recompressed, not rejected as oversize',async({page})=>{
 await page.goto('/?qa=1');const source=await readFile('tests/fixtures/landscape-2.jpg');const buffer=Buffer.alloc(10000000);source.copy(buffer);
 await page.locator('#file').setInputFiles({name:'byte-boundary.jpg',mimeType:'image/jpeg',buffer});await expect(page.locator('#compress')).toBeEnabled();await expect(page.locator('#before-stats')).toContainText('10,000,000 bytes');
 await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();const output=await takeDownload(page);expect(output.length).toBeLessThanOrEqual(100000);expect(jpegDimensions(output)).toEqual({width:600,height:400});
});

test('normal mode has no QA event store or external network requests',async({page})=>{
 const requests=[];page.on('request',r=>requests.push(r.url()));await page.goto('/');
 await page.locator('#file').setInputFiles('tests/fixtures/landscape-2.jpg');await expect(page.locator('#compress')).toBeEnabled();await page.locator('#compress').click();await expect(page.locator('#download')).toBeEnabled();await takeDownload(page);
 expect(await page.evaluate(()=>typeof window.__framefitQA)).toBe('undefined');
 expect(requests.every(u=>u.startsWith(`http://127.0.0.1:${process.env.PORT || 4173}/`)||u.startsWith('blob:'))).toBe(true);
});
