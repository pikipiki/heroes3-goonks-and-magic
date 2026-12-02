import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {referenceScale} from '../scripts/audit/creature-preview-focus.mjs';
const source=JSON.parse(fs.readFileSync('work/vcmi-wasm/config/mobile-creature-focus.json'));
const overlay=JSON.parse(fs.readFileSync('mod/goonk/Content/config/mobile-creature-focus.json'));
test('Adibou gets a measured focus while other creatures keep their original resting zoom',()=>{
 for(const [key,value]of Object.entries(source)){
  if(!key.startsWith('GOONK/'))assert.deepEqual(overlay[key],value,key);
  else{assert.deepEqual(overlay[key].reference,value.reference,key);assert.deepEqual(overlay[key].origin,value.origin,key);}
 }
 for(const key of['GOONK/ADIBOU','GOONK/ADIBOU-EVO']){
  const entry=overlay[key];assert(entry);
  assert(entry.reference[2]<150&&entry.reference[3]<150,'Focus the measured body, not the 450×400 combat canvas');
  const scale=referenceScale(entry),w=entry.reference[2]*scale/100,h=entry.reference[3]*scale/130;
  assert(w<=.951&&h<=.801);assert(Math.max(w,h)>=.799,'Use the same 80%-height/95%-width fit as other native Goonks');
  assert(entry.centers['2'].length>=4);assert(entry.centers['12'].length>=4);
 }
});
