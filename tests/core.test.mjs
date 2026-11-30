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
