import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const sharp=createRequire(new URL('../work/browser-tests/package.json',import.meta.url))('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const content=path.join(root,'mod/goonk/Content');
const read=file=>JSON.parse(fs.readFileSync(file));
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
export async function buildAdibouDwelling(){
 const factionFile=path.join(content,'config/faction.json'),faction=read(factionFile);
 const frenchFile=path.join(content,'translation/french.json'),french=read(frenchFile);
 const clear={r:0,g:0,b:0,alpha:0},w=112,h=137;
 for(const [key,grade,en,fr]of[
  ['dwellingLvl8','base',"Adibou's Nest","Nid d’Adibou"],
  ['dwellingUpLvl8','royal',"Adibou's Royal Nest","Nid royal d’Adibou"]
 ]){
  const source=await sharp(path.join(root,'outputs/goonk-art/adibou-nest-'+grade+'-v1.png')).trim().png().toBuffer();
  for(const scale of[1,2]){
   const directory=path.join(content,scale===1?'Sprites/goonk':'Sprites2x/goonk');fs.mkdirSync(directory,{recursive:true});
   const width=w*scale,height=h*scale;
   const sprite=await sharp(source).resize((w-6)*scale,(h-6)*scale,{fit:'contain',background:clear}).png().toBuffer();
   const normal=await sharp({create:{width,height,channels:4,background:clear}}).composite([{input:sprite,gravity:'south'}]).png().toBuffer();
   fs.writeFileSync(path.join(directory,'structure-'+key+'.png'),normal);
   const {data}=await sharp(normal).ensureAlpha().raw().toBuffer({resolveWithObject:true}),mask=Buffer.alloc(width*height*4),outline=Buffer.alloc(width*height*4);
   const inside=(x,y)=>x>=0&&x<width&&y>=0&&y<height&&data[(y*width+x)*4+3]>=128;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const at=(y*width+x)*4;
    if(inside(x,y))mask.fill(255,at,at+4);
    else for(let dy=-2*scale;dy<=2*scale;dy++){
     let edge=false;for(let dx=-2*scale;dx<=2*scale;dx++)if(inside(x+dx,y+dy)){edge=true;break;}
     if(edge){outline.set([255,235,65,255],at);break;}
    }
   }
   for(const [stem,buffer]of[['hit',mask],['outline',outline]])await sharp(buffer,{raw:{width,height,channels:4}}).png().toFile(path.join(directory,stem+'-'+key+'.png'));
   const card=await sharp(source).resize(140*scale,66*scale,{fit:'contain',background:clear}).png().toBuffer();
   await sharp(path.join(content,'Sprites/goonk/town-v2.png')).resize(150*scale,70*scale,{fit:'cover'}).composite([{input:card,gravity:'south'}]).png().toFile(path.join(directory,'card-'+key+'.png'));
  }
  faction.goonk.town.buildings[key].name=en;
  french['building.goonk.goonk.'+key+'.name']=fr;
 }
 write(factionFile,faction);write(frenchFile,french);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildAdibouDwelling();
