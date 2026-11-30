// Deterministic, non-sensitive generated imagery. Not people or target-user tests.
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await mkdir('tests/fixtures',{recursive:true});
const browser=await chromium.launch();const page=await browser.newPage();
const specs=[
 ...Array.from({length:6},(_,i)=>({id:`landscape-${i+1}`,width:600,height:400,seed:19+i,targetKB:[50,100,200][i%3],kind:'detail'})),
 ...Array.from({length:5},(_,i)=>({id:`portrait-${i+1}`,width:400,height:600,seed:37+i,targetKB:[50,100,200][i%3],kind:'detail'})),
 ...Array.from({length:4},(_,i)=>({id:`high-detail-${i+1}`,width:960,height:640,seed:61+i,targetKB:[50,100,200][i%3],kind:'detail'})),
 {id:'tiny',width:120,height:80,seed:91,targetKB:50,kind:'detail'},
 {id:'small-original',width:200,height:150,seed:92,targetKB:100,kind:'smooth'},
 {id:'exif-rotated',width:600,height:400,seed:94,targetKB:100,kind:'detail',orientation:6},
 {id:'exif-original',width:120,height:80,seed:96,targetKB:50,kind:'detail',orientation:6},
 {id:'20mp-boundary',width:5000,height:4000,seed:97,targetKB:200,kind:'smooth'}
];
for(const spec of specs){
 const arr=await page.evaluate(async s=>{
  const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const ctx=c.getContext('2d');
  if(s.kind==='detail'){
   const data=ctx.createImageData(s.width,s.height);let n=s.seed;
   for(let i=0;i<data.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0;data.data[i]=n&255;data.data[i+1]=(n>>>8)&255;data.data[i+2]=(n>>>16)&255;data.data[i+3]=255;}
   ctx.putImageData(data,0,0);
  }else{const g=ctx.createLinearGradient(0,0,s.width,s.height);g.addColorStop(0,'#244e3b');g.addColorStop(1,'#d7ec95');ctx.fillStyle=g;ctx.fillRect(0,0,s.width,s.height);}
  // Asymmetric color corners verify EXIF orientation, not just swapped dimensions.
  ctx.fillStyle='#fe100b';ctx.fillRect(0,0,Math.ceil(s.width/6),Math.ceil(s.height/6));
  ctx.fillStyle='#0818ef';ctx.fillRect(s.width-Math.ceil(s.width/6),s.height-Math.ceil(s.height/6),Math.ceil(s.width/6),Math.ceil(s.height/6));
  if(s.width>300){ctx.fillStyle='white';ctx.font='28px sans-serif';ctx.fillText('S002 SYNTHETIC QA',30,s.height/2);}
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));return [...new Uint8Array(await b.arrayBuffer())];
 },spec);
 let buffer=Buffer.from(arr);
 if(spec.orientation){
  // APP1 Exif, little-endian TIFF, one IFD0 Orientation SHORT tag.
  const payload=Buffer.from([69,120,105,102,0,0,73,73,42,0,8,0,0,0,1,0,18,1,3,0,1,0,0,0,spec.orientation,0,0,0,0,0,0,0]);
  const marker=Buffer.from([255,225,0,payload.length+2]);buffer=Buffer.concat([buffer.subarray(0,2),marker,payload,buffer.subarray(2)]);
 }
 spec.file=`tests/fixtures/${spec.id}.jpg`;spec.bytes=buffer.length;spec.sha256=createHash('sha256').update(buffer).digest('hex');
 spec.displayWidth=spec.orientation===6?spec.height:spec.width;spec.displayHeight=spec.orientation===6?spec.width:spec.height;
 await writeFile(spec.file,buffer);
}
await browser.close();
if(specs.length!==20)throw new Error('Expected exactly20 tasks');
await writeFile('tests/fixtures/manifest.json',JSON.stringify({generatedBy:'scripts/generate-fixtures.mjs',kind:'synthetic fixed fixtures, not real faces',tasks:specs},null,2)+'\n');
console.log(JSON.stringify({tasks:specs.length,totalBytes:specs.reduce((n,s)=>n+s.bytes,0),targets:specs.reduce((a,s)=>(a[s.targetKB]=(a[s.targetKB]||0)+1,a),{})}));
