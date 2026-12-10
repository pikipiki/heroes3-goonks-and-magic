// Rebuild Adibou; native compatibility identifiers preserve the former eighth-tier IDs.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {applyMotionProfile,applyCreatureTiming} from '../work/browser-tests/goonk-animation-profiles.mjs';
import {addGoonkExperienceProfiles} from './goonk-experience-profiles.mjs';
const sharp=createRequire(new URL('../work/browser-tests/package.json',import.meta.url))('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const content=path.join(root,'mod/goonk/Content'),art=path.join(root,'outputs/goonk-art');
const clear={r:0,g:0,b:0,alpha:0};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const creaturesFile=path.join(content,'config/creatures.json'),creatures=read(creaturesFile);
const frenchFile=path.join(content,'translation/french.json'),french=read(frenchFile);
for(const [id,legacy,stem,grade,name]of[
 ['adibou','planeswalker','adibou','base','Adibou'],
 ['adibouRoyal','elementalist','adibou-evo','royal','Royal Adibou']
]){
 const sheet=path.join(art,'adibou-'+grade+'-v2.png');
 const {width,height}=await sharp(sheet).metadata(),tiles=[];
 for(let row=0;row<4;row++)for(let col=0;col<6;col++){
  const left=Math.round(col*width/6),top=Math.round(row*height/4);
  const tile=await sharp(sheet).extract({left,top,width:Math.round((col+1)*width/6)-left,height:Math.round((row+1)*height/4)-top}).png().toBuffer();
  tiles.push(await sharp(tile).trim().png().toBuffer());
 }
 // One scale per form retains the relative size of every pose, including fallen poses.
 const standing=await sharp(tiles[0]).metadata(),scale=88/standing.width;
 const native=path.join(content,'Sprites/goonk'),double=path.join(content,'Sprites2x/goonk');
 fs.mkdirSync(double,{recursive:true});
 async function pose(index,suffix){
  const tile=tiles[index],meta=await sharp(tile).metadata();
  for(const [factor,dir]of[[1,native],[2,double]]){
   const w=Math.round(meta.width*scale*factor),h=Math.round(meta.height*scale*factor);
   const input=await sharp(tile).resize(w,h).png().toBuffer();
   await sharp({create:{width:450*factor,height:400*factor,channels:4,background:clear}})
    .composite([{input,left:Math.round(204*factor-w/2),top:256*factor-h}]).png().toFile(path.join(dir,stem+'-'+suffix+'.png'));
  }
  return 'goonk/'+stem+'-'+suffix+'.png';
 }
 for(let i=0;i<12;i++){
  await pose(Math.floor(i/2),'v3-walk-'+i);
  await pose(6+Math.floor(i/2),'v3-attack-'+i);
 }
 for(let i=0;i<32;i++)await pose(12+Math.floor(i*6/32),'v3-idle-'+i);
 const hurt=await pose(18,'hurt'),fallen=await pose(23,'fallen');
 const stumble=await pose(20,'stumble'),collapse=await pose(22,'collapse');
 const sequence=(group,frames)=>({group,frames,generateShadow:1,generateOverlay:1});
 const config=applyMotionProfile({sequences:[
  sequence(3,['goonk/'+stem+'-v3-idle-0.png',hurt,hurt,'goonk/'+stem+'-v3-idle-0.png']),
  sequence(4,[hurt,hurt,'goonk/'+stem+'-v3-idle-0.png']),
  sequence(5,[hurt,stumble,collapse,fallen,fallen]),
  sequence(6,[hurt,stumble,collapse,fallen,fallen])
 ]},stem,'adibou',grade==='royal');
 write(path.join(native,stem+'.json'),config);
 for(const [factor,dir]of[[1,native],[2,double]]){
  for(const [suffix,w,h]of[['small',32,32],['large',58,64],['map',64,64]]){
   await sharp(tiles[12]).resize(w*factor,h*factor,{fit:'contain',background:clear}).png().toFile(path.join(dir,stem+'-'+suffix+'.png'));
  }
 }
 write(path.join(native,stem+'-map.json'),{sequences:[sequence(0,['goonk/'+stem+'-map.png'])]});
 const creature=creatures[id]||creatures[legacy];delete creatures[legacy];creatures[id]=creature;
 creature.compatibilityIdentifiers=[legacy];
 if(grade==='base')creature.upgrades=['adibouRoyal'];
 creature.name={singular:name,plural:name};
 creature.abilities=grade==='royal'?{
  royalHoot:{type:'SPELL_AFTER_ATTACK',subtype:'spell.magicArrow',val:100,addInfo:[1,0]},
  hootPower:{type:'CREATURE_SPELL_POWER',val:100}
 }:{};
 creature.description=grade==='royal'?'Strikes with a leaping carrot-nose headbutt, then releases a magical Royal Hoot against its target.':'Strikes in melee with a powerful leaping carrot-nose headbutt.';
 french['creatures.goonk.'+id+'.description']=grade==='royal'?'Bondit et frappe avec son petit nez en carotte, puis déclenche un Hou-hou royal magique sur sa cible.':'Bondit et frappe sa cible au corps à corps avec son petit nez en carotte.';
 Object.assign(creature.graphics,{animation:'goonk/'+stem,map:'goonk/'+stem+'-map',iconSmall:'goonk/'+stem+'-small.png',iconLarge:'goonk/'+stem+'-large.png'});
 applyCreatureTiming(creature,'adibou',grade==='royal');
 for(const field of['singular','plural'])french['creatures.goonk.'+id+'.name.'+field]=grade==='royal'?'Adibou royal':'Adibou';
 for(const field of['name.singular','name.plural','description'])delete french['creatures.goonk.'+legacy+'.'+field];
}
write(creaturesFile,creatures);write(frenchFile,french);
const factionFile=path.join(content,'config/faction.json'),faction=read(factionFile);
faction.goonk.town.creatures[7]=['adibou','adibouRoyal'];
for(const [key,name,frenchName]of[['dwellingLvl8','Adibou','Adibou'],['dwellingUpLvl8','Royal Adibou','Adibou royal']]){
 faction.goonk.town.buildings[key].description='Allows recruitment of '+name+'.';
 french['building.goonk.goonk.'+key+'.description']='Permet de recruter '+frenchName+'.';
}
write(factionFile,faction);write(frenchFile,french);
for(const config of['era-bridge-experience','era-bridge-skeleton-transformations']){
 const file=path.join(root,'mod/tum-era/content/config',config+'.json'),data=read(file);
 for(const [oldKey,newKey]of[['planeswalker','adibou'],['elementalist','adibouRoyal']]){
  data.creatures['goonk:'+newKey]=structuredClone(data.creatures['goonk:'+oldKey]);
 }
 if(config==='era-bridge-experience')addGoonkExperienceProfiles(data.creatures,creatures);
 // Goonk depends on TUM, so its resource overlay extends the complete source
 // registry without editing the audited TUM files or dropping other creatures.
 write(path.join(content,'config',config+'.json'),data);
}
console.log('Adibou base and royal native animations, icons, map sprites and portrait atlas rebuilt.');
await import('./build-goonk-attacks.mjs');
await import('./pack-goonk-hd-portraits.mjs');
await (await import('./build-goonk-preview-focus.mjs')).buildGoonkPreviewFocus();
await (await import('./build-adibou-dwelling.mjs')).buildAdibouDwelling();
