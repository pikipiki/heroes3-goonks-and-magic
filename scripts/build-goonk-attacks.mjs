// Keep native timing and one whole body per pose; never crossfade limbs.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {actionTimeline} from '../work/browser-tests/goonk-animation-profiles.mjs';
const sharp=createRequire(new URL('../work/browser-tests/package.json',import.meta.url))('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const art=path.join(root,'outputs/goonk-art'),content=path.join(root,'mod/goonk/Content');
const clear={r:0,g:0,b:0,alpha:0},keys=['pink','lancer','archer','fart','vomit','blue','fire'];
const creatures=JSON.parse(fs.readFileSync(path.join(content,'config/creatures.json')));
async function grid(file,rows,cols){
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const countRow=y=>{let n=0;for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>64)n++;return n;};
 const cuts=[0];
 for(let row=1;row<rows;row++){
  const nominal=info.height*row/rows,radius=Math.floor(info.height/rows*.2);let best=Infinity,cut=Math.round(nominal);
  for(let y=cut-radius;y<=nominal+radius;y++){const score=countRow(y)*1000+Math.abs(y-nominal);if(score<best){best=score;cut=y;}}
  cuts.push(cut);
 }
 cuts.push(info.height);
 const columns=[];
 for(let row=0;row<rows;row++){
  const xs=[0];for(let col=1;col<cols;col++){
   const nominal=info.width*col/cols,radius=Math.floor(info.width/cols*.18);let best=Infinity,cut=Math.round(nominal);
   for(let x=cut-radius;x<=nominal+radius;x++){let n=0;for(let y=cuts[row];y<cuts[row+1];y++)if(data[(y*info.width+x)*4+3]>64)n++;const score=n*1000+Math.abs(x-nominal);if(score<best){best=score;cut=x;}}
   xs.push(cut);
  }xs.push(info.width);columns.push(xs);
 }
 return {file,width:info.width,height:info.height,cuts,columns,cleanBodies:rows===7&&cols===8};
}
async function tile(sheet,row,col){
 const left=sheet.columns[row][col],top=sheet.cuts[row];
 const width=sheet.columns[row][col+1]-left,height=sheet.cuts[row+1]-top;
 let bytes=await sharp(sheet.file).extract({left,top,width,height}).png().toBuffer();
 const {data}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(sheet.cleanBodies){
  // Keep the connected whole body and its fuzzy edge, excluding detached islands from neighbouring cells.
  const seen=new Uint8Array(width*height);let largest=[];
  for(let start=0;start<seen.length;start++){
   if(seen[start]||data[start*4+3]<96)continue;
   const queue=[start];seen[start]=1;
   for(let p=0;p<queue.length;p++){
    const index=queue[p],x=index%width;
    for(const n of[index-1,index+1,index-width,index+width]){
     if(n<0||n>=seen.length||Math.abs(n%width-x)>1||seen[n]||data[n*4+3]<96)continue;
     seen[n]=1;queue.push(n);
    }
   }
   if(queue.length>largest.length)largest=queue;
  }
  const keep=new Uint8Array(seen.length);
  for(const index of largest){const x=index%width,y=Math.floor(index/width);for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<width&&yy>=0&&yy<height)keep[yy*width+xx]=1;}}
  for(let i=0;i<keep.length;i++)if(!keep[i])data[i*4+3]=0;
  bytes=await sharp(data,{raw:{width,height,channels:4}}).png().toBuffer();
 }
 let x0=width,y0=height,x1=0,y1=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>64){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 if(x1<=x0||y1<=y0)throw Error('Empty attack pose '+sheet.file+' '+row+':'+col);
 return {bytes,left,top,width,height,bounds:{x0,y0,x1,y1}};
}
async function render(stem,sheet,positions){
 const first=await tile(sheet,...positions[0]);
 const scale=94/(first.bounds.y1-first.bounds.y0+1);
 const baseline=first.top+first.bounds.y1;
 const frames=[];
 for(let i=0;i<positions.length;i++){
  const [row,col]=positions[i],pose=await tile(sheet,row,col);
  const center=(sheet.columns[row][0]+sheet.columns[row].at(-1))*(col+.5)/(sheet.columns[row].length-1);
  const sourceBaseline=baseline+(pose.top-first.top);
  const name=stem+'-v3-attack-'+i+'.png';
  for(const [factor,dir]of[[1,'Sprites'],[2,'Sprites2x']]){
   const w=Math.round(pose.width*scale*factor),h=Math.round(pose.height*scale*factor);
   const input=await sharp(pose.bytes).resize(w,h).png().toBuffer();
   const left=Math.round(204*factor+(pose.left-center)*scale*factor);
   const top=Math.round(256*factor+(pose.top-sourceBaseline)*scale*factor);
   const destination=path.join(content,dir,'goonk');fs.mkdirSync(destination,{recursive:true});
   await sharp({create:{width:450*factor,height:400*factor,channels:4,background:clear}}).composite([{input,left,top}]).png().toFile(path.join(destination,name));
  }
  frames.push('goonk/'+name);
 }
 if(stem!=='fire-solar')return; // Existing profiles already reference the canonical v3 attack names.
 const file=path.join(content,'Sprites/goonk',stem+'.json'),config=JSON.parse(fs.readFileSync(file));
 const creature=Object.values(creatures).find(c=>c.graphics.animation==='goonk/'+stem);
 for(const sequence of config.sequences){
  if(sequence.group<11||sequence.group>19)continue;
  const climax=sequence.group>=14&&sequence.group<=16?creature.graphics.missile?.attackClimaxFrame:undefined;
  sequence.frames=actionTimeline(frames,sequence.frames.length,climax?climax-1:Math.floor(sequence.frames.length/2));
 }
 fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n');
}
for(const [grade,suffix]of[['base',''],['royal','-evo'],['exalted','-exalted']]){
 const sheet=await grid(path.join(art,grade+'-attack-v8.png'),7,8);
 for(let row=0;row<keys.length;row++){
  const columns=[0,1,1,2,2,3,4,5,5,6,6,7];
  await render(keys[row]+suffix,sheet,columns.map(col=>[row,col]));
 }
}
const solar=await grid(path.join(art,'solar-attack-v6.png'),3,4);
await render('fire-solar',solar,Array.from({length:12},(_,i)=>[Math.floor(i/4),i%4]));
const owl=await grid(path.join(art,'adibou-attack-v7.png'),4,6);
for(const [rank,stem]of['adibou','adibou-evo'].entries())await render(stem,owl,Array.from({length:12},(_,i)=>[rank*2+Math.floor(i/6),i%6]));
console.log('Rebuilt full-body attacks for all 24 Goonk forms.');
