import test from 'node:test';
import {createAnalytics} from '../src/analytics.js';
import assert from 'node:assert/strict';
// Dynamic import lets the missing feature fail as an assertion, not loader syntax.
let core; try { core = await import('../src/core.js'); } catch { core = {}; }
test('target is decimal KB and bounded integer, not KiB or free text', () => {
 assert.equal(typeof core.targetBytes, 'function', 'targetBytes feature is missing');
 assert.equal(core.targetBytes('100'), 100000);
 for (const value of ['', '9', '1001', '12.5', '1e2', 'foo']) assert.throws(() => core.targetBytes(value));
 assert.equal(core.targetBytes('10'),10000); assert.equal(core.targetBytes('1000'),1000000);
});
test('JPEG header validates real markers and caps pixels before decode', () => {
 assert.equal(typeof core.jpegDimensions,'function','JPEG validation missing');
 const jpeg = Uint8Array.from([255,216,255,192,0,17,8,0,100,0,200,3,1,17,0,2,17,0,3,17,0,255,217]);
 assert.deepEqual(core.jpegDimensions(jpeg),{width:200,height:100});
 assert.throws(()=>core.jpegDimensions(Uint8Array.from([137,80,78,71])), /unsupported/);
 assert.throws(()=>core.jpegDimensions(Uint8Array.from([255,216,255,0])), /corrupt/);
 const huge=jpeg.slice(); huge[7]=19; huge[8]=136; huge[9]=19; huge[10]=136;
 assert.throws(()=>core.jpegDimensions(huge),/pixels/);
});
test('format detection accepts JPEG, PNG, WebP and HEIC by magic bytes, not file extension', () => {
 assert.equal(typeof core.detectFormat,'function','format detection feature is missing');
 const ascii=text=>Uint8Array.from(text,character=>character.charCodeAt(0));
 const jpeg=Uint8Array.from([255,216,255,192,0,17,8,0,100,0,200,3,1,17,0,2,17,0,3,17,0,255,217]);
 assert.equal(core.detectFormat(jpeg),'jpeg');
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,1,44,0,0,0,200]);
 assert.equal(core.detectFormat(png),'png');
 const webp=Uint8Array.from([...ascii('RIFF'),12,0,0,0,...ascii('WEBPVP8 ')]);
 assert.equal(core.detectFormat(webp),'webp');
 const heic=Uint8Array.from([0,0,0,24,...ascii('ftypheic'),0,0,0,0]);
 assert.equal(core.detectFormat(heic),'heic');
 const heif=Uint8Array.from([0,0,0,24,...ascii('ftypmif1'),0,0,0,0]);
 assert.equal(core.detectFormat(heif),'heic');
 assert.equal(core.detectFormat(ascii('%PDF-1.7')),'unknown');
 assert.equal(core.detectFormat(Uint8Array.from([71,73,70,56,57,97,1,0,0,0,0,0])),'unknown');
 assert.equal(core.detectFormat(new Uint8Array(0)),'unknown');
});
test('PNG dimensions are read from IHDR before decode and the pixel cap applies', () => {
 assert.equal(typeof core.pngDimensions,'function','PNG dimension check is missing');
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,1,44,0,0,0,200]);
 assert.deepEqual(core.pngDimensions(png),{width:300,height:200});
 const huge=png.slice();huge[16]=1;huge[17]=0x40;huge[18]=0;huge[19]=1;
 assert.throws(()=>core.pngDimensions(huge),/pixels/);
 assert.throws(()=>core.pngDimensions(png.slice(0,20)),/corrupt/);
});
test('analytics no-op and a failing adapter cannot break the task',()=>{
 assert.doesNotThrow(()=>createAnalytics()('task_start',{filename:'must not collect'}));
 assert.doesNotThrow(()=>createAnalytics(()=>{throw new Error('blocked');})('task_start'));
});
test('analytics permits only known events and bounded fields, no filenames or EXIF',()=>{
 const events=[];const track=createAnalytics(event=>events.push(event));
 track('unknown',{filename:'private.jpg'});
 track('download_attempt',{task_id:'00000000-0000-4000-8000-000000000000',developer_test:true,filename:'private.jpg',image:'bytes',exif:'GPS',custom_target:'free text',first_target_kind:'custom',current_target_kind:'100',error_code:'arbitrary text',first_limit_met:true,current_limit_met:true,target_relaxed:false,primary_eligible:true});
 assert.equal(events.length,1);assert.equal(Object.isFrozen(events[0]),true);
 assert.deepEqual(events[0],{name:'download_attempt',task_id:'00000000-0000-4000-8000-000000000000',developer_test:true,first_target_kind:'custom',current_target_kind:'100',first_limit_met:true,current_limit_met:true,target_relaxed:false,primary_eligible:true});
});
test('a re-encode larger than the source is replaced by the untouched original', () => {
 assert.equal(typeof core.pickSmaller,'function','grow guard missing');
 assert.equal(core.pickSmaller(24306,7028),'original');
 assert.equal(core.pickSmaller(7028,7028),'original');
 assert.equal(core.pickSmaller(6857,7028),'candidate');
 assert.equal(core.pickSmaller(0,7028),'original');
 assert.equal(core.pickSmaller(NaN,7028),'original');
});
test('savings percentage keeps one decimal and is 0 for the kept original', () => {
 assert.equal(typeof core.savingsPercent,'function','savings helper missing');
 assert.equal(core.savingsPercent(7028,7028),0);
 assert.equal(core.savingsPercent(100000,99663),0.3);
 assert.equal(core.savingsPercent(1000,1),99.9);
 assert.equal(core.savingsPercent(0,0),0);
});
