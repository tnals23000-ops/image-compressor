import {expect} from '@playwright/test';

// A synthetic JPEG is generated inside the page: no real photo ever touches disk.
export async function syntheticJPEG(page,w=600,h=400,seed=19){
 return Buffer.from(await page.evaluate(async({w,h,seed})=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  const data=ctx.createImageData(w,h);let n=seed;
  for(let i=0;i<data.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0;data.data[i]=n&255;data.data[i+1]=(n>>>8)&255;data.data[i+2]=(n>>>16)&255;data.data[i+3]=255;}
  ctx.putImageData(data,0,0);ctx.fillStyle='white';ctx.font='40px sans-serif';ctx.fillText('S002 SYNTHETIC QA',30,70);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));return [...new Uint8Array(await b.arrayBuffer())];
 },{w,h,seed}));
}

export async function choosePhoto(page,buffer,name='synthetic-private-name.jpg'){
 await page.locator('#file').setInputFiles({name,mimeType:'image/jpeg',buffer});
 await expect(page.locator('#compress')).toBeEnabled();
}

// On a mobile environment the save-preview modal opens after a download. Close it so the
// next interaction is not blocked. Desktop never opens it, so this is a no-op there.
export async function dismissSaveModal(page){
 const modal=page.locator('#save-modal');
 if(await modal.isVisible().catch(()=>false)){
  await page.locator('#save-modal-close').click();
  await expect(modal).toBeHidden();
 }
}

export function baseURL(){return `http://127.0.0.1:${process.env.PORT || 4173}`;}
