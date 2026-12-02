import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {previewFocus} from './audit/creature-preview-focus.mjs';
const sharp=createRequire(new URL('../work/browser-tests/package.json',import.meta.url))('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function bodyBounds(data,width,height){
 const seen=new Uint8Array(width*height);let largest=[];
 for(let start=0;start<seen.length;start++){
  if(seen[start]||data[start*4+3]<64)continue;
  const queue=[start];seen[start]=1;
  for(let i=0;i<queue.length;i++){
   const at=queue[i],x=at%width;
   for(const next of[at-1,at+1,at-width,at+width]){
    if(next<0||next>=seen.length||Math.abs(next%width-x)>1||seen[next]||data[next*4+3]<64)continue;
    seen[next]=1;queue.push(next);
   }
  }
  if(queue.length>largest.length)largest=queue;
 }
 if(!largest.length)throw Error('Missing creature body');
 let left=width,top=height,right=0,bottom=0;
 for(const at of largest){const x=at%width,y=Math.floor(at/width);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
 const w=right-left+1,h=bottom-top+1;
 return[left,top,w,h,Math.round(left+w/2),Math.round(top+h/2)];
}
export async function buildGoonkPreviewFocus(){
 const baseline=JSON.parse(fs.readFileSync(path.join(root,'work/vcmi-wasm/config/mobile-creature-focus.json'))),records=[];
 const creatures=JSON.parse(fs.readFileSync(path.join(root,'mod/goonk/Content/config/creatures.json')));
 const cache=new Map();
 for(const [key,creature]of Object.entries(creatures)){
  const animation=creature.graphics.animation;if(!animation.startsWith('goonk/'))continue;
  const config=JSON.parse(fs.readFileSync(path.join(root,'mod/goonk/Content/Sprites',animation+'.json')));
  const record={key,animation,nativeCrops:[],frameHashes:{}};
  for(const sequence of config.sequences){
   const hashes=[];
   for(const [index,file]of sequence.frames.entries()){
    if(!cache.has(file)){
     const {data,info}=await sharp(path.join(root,'mod/goonk/Content/Sprites',file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
     cache.set(file,{bounds:bodyBounds(data,info.width,info.height),hash:createHash('sha256').update(data).digest().readUInt32LE(0)});
    }
    const pose=cache.get(file);record.nativeCrops.push([sequence.group,index,...pose.bounds]);hashes.push(pose.hash);
   }
   record.frameHashes[sequence.group]=hashes;
  }
  records.push(record);
 }
 const measured=previewFocus(records),focus={...baseline};
 for(const [key,entry]of Object.entries(measured)){
  const previous=baseline[key];
  if(previous){
   // Existing creatures keep their exact resting zoom; only follow the newly
   // generated pose centers and deduplicate the current, rather than old, frames.
   const dx=previous.origin[0]-entry.origin[0],dy=previous.origin[1]-entry.origin[1];
   for(const centers of Object.values(entry.centers))for(const point of centers)if(point){point[0]+=dx;point[1]+=dy;}
   entry.reference=previous.reference;entry.origin=previous.origin;
  }
  focus[key]=entry;
 }
 const destination=path.join(root,'mod/goonk/Content/config/mobile-creature-focus.json');
 fs.writeFileSync(destination,'{\n'+Object.entries(focus).map(([key,value])=>JSON.stringify(key)+':'+JSON.stringify(value)).join(',\n')+'\n}\n');
 return focus;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await buildGoonkPreviewFocus();console.log('Measured Goonk pose centers and Adibou native 80%-height body focus.');
}
