import {createUIElement} from './ui/material-components.mjs';
import{localizedTownBuildingName}from'./town-building-names.mjs';
import{denseTownBuildings}from'./town-building-layout.mjs';
import{getLanguage,translate}from'./i18n.mjs';
function drawTownBuilding(ctx,image,b){if(b.crop){const [x,y,w,h]=b.crop;ctx.drawImage(image,x*image.naturalWidth,y*image.naturalHeight,w*image.naturalWidth,h*image.naturalHeight,b.x,b.y,b.w,b.h);}else ctx.drawImage(image,b.x,b.y,b.w,b.h);}
import {paintBuildingOutline} from './image-outline.mjs';
import{plainGameText}from'./game-text.mjs';
import{buildingSizes}from'./town-building-sizes.mjs';
import{townBuildingArt}from'./town/building-art.mjs';
import{eighthTownArt}from'./town/eighth/building-art.mjs';
// Anchors describe complete buildings, with a common baseline on each terrace.
export const TOWN_SITES=[
 ['fort',['fort','citadel','castle'],.52,.28,.40,.20],
 ['guild',['mageGuild1','mageGuild2','mageGuild3','mageGuild4','mageGuild5'],.17,.28,.21,.21],
 ['grail',['grail'],.86,.135,.20,.135],
 ['hall',['villageHall','townHall','cityHall','capitol'],.18,.44,.27,.15],
 ['market',['marketplace'],.50,.44,.24,.12],
 ['forge',['blacksmith'],.83,.44,.20,.12],
 ['dwelling1',['dwellingLvl1','dwellingUpLvl1','dwellingUp2Lvl1'],.17,.62,.25,.14],
 ['dwelling2',['dwellingLvl2','dwellingUpLvl2','dwellingUp2Lvl2'],.50,.62,.25,.14],
 ['dwelling3',['dwellingLvl3','dwellingUpLvl3','dwellingUp2Lvl3'],.83,.62,.25,.14],
 ['dwelling4',['dwellingLvl4','dwellingUpLvl4','dwellingUp2Lvl4'],.17,.92,.25,.15],
 ['dwelling5',['dwellingLvl5','dwellingUpLvl5','dwellingUp2Lvl5'],.50,.92,.25,.14],
 ['dwelling6',['dwellingLvl6','dwellingUpLvl6','dwellingUp2Lvl6'],.83,.92,.27,.13],
 ['dwelling7',['dwellingLvl7','dwellingUpLvl7','dwellingUp2Lvl7','dwellingUp3Lvl7'],.84,.315,.21,.18],
 ['dwelling8',['dwellingLvl8','dwellingUpLvl8'],.50,.12,.20,.12],
 ['tavern',['tavern','special3'],.10,.76,.18,.11],
 ['silo',['resourceSilo'],.30,.76,.12,.09],
 ['stable',['special2'],.50,.76,.16,.10],
 ['shipyard',['shipyard','ship'],.71,.76,.18,.11],
 ['lighthouse',['special1'],.91,.76,.11,.11]
];
const localKey=b=>String(b.key||'').split(':').at(-1);
export function isGoonkTown(state){return state.townFaction==='goonk:goonk'||(state.buildings||[]).some(b=>String(b.key).startsWith('goonk:'));}
export function townPortraitBuildings(width,height,buildings=[]){const result=[];for(const [site,variants,x,y,maxW,maxH]of TOWN_SITES){const building=[...variants].reverse().map(key=>buildings.find(b=>b.built&&localKey(b)===key)).find(Boolean);if(!building)continue;const key=localKey(building),artKey=buildingSizes[key]?key:buildingSizes[key.replace(/Up[23]/,'Up')]?key.replace(/Up[23]/,'Up'):key==='mageGuild5'?'mageGuild4':key,[sw,sh]=buildingSizes[artKey]||[90,100],scale=Math.min(width*maxW/sw,height*(height<480&&site==='dwelling4'?.13:maxH)/sh),w=sw*scale,h=sh*scale,left=Math.max(0,Math.min(width-w,width*x-w/2)),top=Math.max(0,Math.min(height-h,height*y-h)),hitW=Math.max(44,w),hitH=Math.max(44,h);result.push({...building,key,artKey,site,x:left,y:top,w,h,hit:{x:Math.max(0,Math.min(width-hitW,left+w/2-hitW/2)),y:Math.max(0,Math.min(height-hitH,top+h/2-hitH/2)),w:hitW,h:hitH}});}return result;}
export function portraitTownFaction(state){if(isGoonkTown(state))return 'goonk';const key=String(state.townFaction||'').split(':').at(-1);return townBuildingArt[key]?key:null;}
export const supportsTownPortrait=state=>!!portraitTownFaction(state);
const buildingSprite=(faction,key)=>new URL(/^dwelling(?:Up)?Lvl8$/.test(key)&&eighthTownArt[faction]?'./town/eighth/'+eighthTownArt[faction].file:'./town/'+faction+'/structures/'+key+'.webp',import.meta.url).href;
export function townBuildingCardImage(state,building,asset){
 const key=localKey(building),faction=portraitTownFaction(state);
 if(faction==='goonk')return asset('goonk/card-'+key+'.png')||asset('goonk/structure-'+key+'.png');
 if(townBuildingArt[faction]?.[key]||/^dwelling(?:Up)?Lvl8$/.test(key))return buildingSprite(faction,key);
 return '';
}
export function eighthTownRecruitment(state){
 if(state.mode!=='town')return null;
 const base=(state.buildings||[]).find(b=>b.id===150&&localKey(b)==='dwellingLvl8'),upgrade=(state.buildings||[]).find(b=>b.id===151&&localKey(b)==='dwellingUpLvl8');
 if(!base||!upgrade)return null;
 const unit=(state.recruits||[]).filter(u=>u.level===7).sort((a,b)=>(b.variant||0)-(a.variant||0))[0]||base.unlocksCreature||upgrade.unlocksCreature;
 if(!unit||!Number.isInteger(unit.id))return null;
 return {base,upgrade,unit,built:!!(base.built||upgrade.built),level:7};
}
export function eighthTownViewport(width,height){return {x:0,y:0,width,height,badgeWidth:0};}
export function factionPortraitBuildings(width,height,buildings,faction,{minimumRowHeight=0}={}){
 if(faction==='goonk')return townPortraitBuildings(width,height,buildings);
 const catalog={...townBuildingArt[faction]};if(buildings.some(b=>localKey(b)==='dwellingLvl8')){if(eighthTownArt[faction])catalog.dwellingLvl8=catalog.dwellingUpLvl8=eighthTownArt[faction];}const byId=new Map(buildings.map(b=>[b.id,b])),groups=new Map();
 const base=b=>byId.get(b.baseId)||b;
 const depth=b=>{let n=0;const seen=new Set();while(b&&b.upgradeId>=0&&!seen.has(b.id)){seen.add(b.id);b=byId.get(b.upgradeId);n++;}return n;};
 for(const b of buildings){const key=localKey(base(b));if(!groups.has(key))groups.set(key,[]);groups.get(key).push(b);}
 const order=['fort','mageGuild1','grail','villageHall','marketplace','blacksmith',...Array.from({length:8},(_,i)=>'dwellingLvl'+(i+1))];
 const families=[...groups.keys()].filter(key=>groups.get(key).some(b=>catalog[localKey(b)])).sort((a,b)=>{const x=order.indexOf(a),y=order.indexOf(b);return(x<0?100:x)-(y<0?100:y)||a.localeCompare(b);});
 const topHeight=Math.min(height*.25,Math.max(60,height*.21)),maxRows=minimumRowHeight?Math.max(1,Math.floor((height-topHeight-8)/minimumRowHeight)):Infinity,columns=Math.max(4,Math.ceil((families.length-3)/maxRows)),rows=Math.max(1,Math.ceil((families.length-3)/columns)),rowHeight=(height-topHeight-8)/rows,result=[];
 for(let i=0;i<families.length;i++){
  const records=groups.get(families[i]),building=records.filter(b=>b.built&&(!families[i].startsWith('dwelling')||localKey(b).startsWith('dwelling'))).sort((a,b)=>families[i]==='dwellingLvl8'?(Number(b.built)-Number(a.built)||depth(b)-depth(a)||a.id-b.id):(depth(b)-depth(a)||b.id-a.id))[0];if(!building)continue;
  const key=localKey(building),fallbacks=[key,...records.sort((a,b)=>depth(b)-depth(a)).map(localKey),key.replace('Up2','Up'),key.replace(/Up2|Up/g,'')],artKey=fallbacks.find(k=>catalog[k]);
  const meta=catalog[artKey],cell=i<3?{x:[width*.25,width*.01,width*.77][i],y:4,w:i===0?width*.5:width*.22,h:topHeight-5}:{x:(i-3)%columns*width/columns+3,y:topHeight+Math.floor((i-3)/columns)*rowHeight,w:width/columns-6,h:rowHeight-3};
  // Keep an entire native sprite within its own terrace and touch cell.
  const scale=Math.min(1.5,cell.w/meta.width,(cell.h-5)/meta.height),w=meta.width*scale,h=meta.height*scale,x=cell.x+(cell.w-w)/2,y=cell.y+cell.h-h,hitW=Math.max(44,cell.w),hitH=Math.max(44,cell.h);
  result.push({...building,key,artKey,site:families[i],x,y,w,h,hit:{x:Math.max(0,Math.min(width-hitW,cell.x+(cell.w-hitW)/2)),y:Math.max(0,Math.min(height-hitH,cell.y+(cell.h-hitH)/2)),w:hitW,h:hitH}});
 }
 return result;
}
export function createTownPortrait({root,scene,asset,command,getState,openBuildings}){
 let overlay;
 let layoutSource=null,layoutSize='',layoutLanguage='',layoutSignature='',layoutBuildings=[];const captionMeasure=document.createElement('canvas').getContext('2d');captionMeasure.font='10px Georgia';
 const images=new Map(),buttons=new Map(),decoded=new WeakSet(),failed=new WeakSet();let hovered=null,signature='',activeFaction=null,newBuilding=null;
 const clearButtons=()=>{
  for(const {listeners} of buttons.values())listeners.abort();
  buttons.clear();
  overlay?.replaceChildren();
  hovered=null;
  signature='';
 };
 const releaseOverlay=()=>{
  if(!overlay)return;
  clearButtons();
  overlay.remove();
  overlay=undefined;
 };
 const attachOverlay=()=>{
  if(overlay)return;
  overlay=document.createElement('section');
  overlay.className='town-portrait-buildings';
  overlay.setAttribute('aria-label','Bâtiments de la ville');
  root.querySelector('.mobile-play').append(overlay);
 };
 const image=url=>{if(!url)return null;if(!images.has(url)){const img=new Image();img.addEventListener('error',()=>failed.add(img),{once:true});img.addEventListener('load',()=>{if(img.decode)img.decode().then(()=>decoded.add(img),()=>failed.add(img));else decoded.add(img);},{once:true});img.src=url;images.set(url,img);}return images.get(url);};
 const ready=img=>img?.complete&&img.naturalWidth>0&&decoded.has(img);
 const settled=img=>!img||ready(img)||failed.has(img);
 const backgrounds=new Map();
 backgrounds.set('goonk',image(new URL('./town/portrait-v2.webp',import.meta.url).href));
 backgrounds.set('castle',image(new URL('./town/castle/portrait-v1.webp',import.meta.url).href));
 const assets=(state,width,height)=>{
  const faction=portraitTownFaction(state);
  if(activeFaction!==faction){activeFaction=faction;clearButtons();}
  if(!backgrounds.has(faction))backgrounds.set(faction,image(new URL('./town/'+faction+'/portrait-v1.webp',import.meta.url).href));
  const eighth=eighthTownRecruitment(state),view=eighth?eighthTownViewport(width,height):{x:0,y:0,width,height};
  const source=state.buildings||[],size=[view.width,view.height,faction].join(':'),language=getLanguage();
  if(source!==layoutSource||size!==layoutSize||language!==layoutLanguage){
   layoutSource=source;layoutSize=size;layoutLanguage=language;const key=JSON.stringify([size,language,source.map(b=>[b.id,b.key,b.name,b.built,b.baseId,b.upgradeId])]);
   if(key!==layoutSignature){layoutSignature=key;layoutBuildings=denseTownBuildings(view.width,view.height,factionPortraitBuildings(view.width,view.height,source,faction,{minimumRowHeight:eighth?44:0}).map(b=>({...b,label:localizedTownBuildingName({...b,name:plainGameText(b.name)},faction,language,translate),layoutLabels:['en','fr'].map(locale=>localizedTownBuildingName({...b,name:plainGameText(b.name)},faction,locale,translate))})),faction,language,text=>captionMeasure.measureText(text).width);}
  }
  const buildings=layoutBuildings;
  return {faction,background:backgrounds.get(faction),buildings,artwork:buildings.map(b=>({b,picture:image(faction==='goonk'?asset('goonk/structure-'+b.artKey+'.png'):buildingSprite(faction,b.artKey)),outline:faction==='goonk'?image(asset('goonk/outline-'+b.artKey+'.png')):null}))};
 };
 const prepare=(state,enabled=true)=>{
  if(!enabled||state.mode!=='town'||!portraitTownFaction(state))return true;
  const {background,artwork}=assets(state,scene.clientWidth||root.clientWidth,scene.clientHeight||root.clientHeight);
  return settled(background)&&artwork.every(({picture})=>settled(picture));
 };
 return {prepare,
highlight(id){newBuilding=id;},
  paint(ctx,width,height,state,enabled){
   const faction=portraitTownFaction(state);
   if(!enabled||state.mode!=='town'||!faction){releaseOverlay();delete root.dataset.townLayout;return false;}
   const {background,buildings,artwork}=assets(state,width,height);
   if(!settled(background)){releaseOverlay();return true;}
   attachOverlay();
   root.dataset.townLayout='portrait';overlay.dataset.faction=faction;overlay.style.width=width+'px';overlay.style.height=height+'px';
   const scale=Math.max(width/background.naturalWidth,height/background.naturalHeight),bw=width/scale,bh=height/scale;if(ready(background))ctx.drawImage(background,(background.naturalWidth-bw)/2,(background.naturalHeight-bh)/2,bw,bh,0,0,width,height);
   for(const {b,picture,outline}of artwork){if(!ready(picture))continue;drawTownBuilding(ctx,picture,b);if(newBuilding===b.id){paintBuildingOutline(ctx,picture,b.x,b.y,b.w,b.h,undefined,b.crop);}if(hovered===b.id){if(ready(outline))drawTownBuilding(ctx,outline,b);else{ctx.save();ctx.shadowColor='#ffe78a';ctx.shadowBlur=8;drawTownBuilding(ctx,picture,b);ctx.restore();}}}
   const next=JSON.stringify([faction,width,height,getLanguage(),buildings.map(b=>[b.id,b.name,b.hit])]);
   if(signature!==next){signature=next;const active=new Set(buildings.map(b=>b.id));for(const [id,{button,listeners}]of buttons)if(!active.has(id)){listeners.abort();button.remove();buttons.delete(id);if(hovered===id)hovered=null;}
    for(const b of buildings){let button=buttons.get(b.id)?.button;if(!button){const listeners=new AbortController(),options={signal:listeners.signal};button=createUIElement('button');button.className='town-building-hit';button.translate=false;button.dataset.townBuilding=b.id;const label=document.createElement('span');label.className='town-building-name';label.translate=false;button.append(label);button.addEventListener('pointerenter',()=>hovered=b.id,options);button.addEventListener('pointerleave',()=>hovered=null,options);button.addEventListener('focus',()=>hovered=b.id,options);button.addEventListener('blur',()=>hovered=null,options);button.addEventListener('click',event=>{event.stopPropagation();const current=getState();if(current.mode==='town'&&current.buildings?.some(record=>record.id===b.id&&record.built)){hovered=b.id;if(/^dwelling(?:Up)?Lvl8$/.test(b.key))command(30,7);else command(39,b.id);}},options);buttons.set(b.id,{button,listeners});overlay.append(button);}
     const name=b.label,isGrail=faction==='goonk'&&b.site==='grail';button.setAttribute('aria-label',name);button.toggleAttribute('data-town-grail',isGrail);const nameLabel=button.querySelector('span'),labelWidth=isGrail?64:Math.min(180,Math.max(70,name.length*6.5+16));button.title=name;const caption=(b.labelLines||[b.label]).join('\n');if(nameLabel.textContent!==caption)nameLabel.textContent=caption;nameLabel.style.width=b.hit.w+'px';nameLabel.style.height=(b.labelHeight||14)+'px';nameLabel.style.left='0px';Object.assign(button.style,{left:b.hit.x+'px',top:b.hit.y+'px',width:b.hit.w+'px',height:b.hit.h+'px'});
    }
   }
   return true;
  }
 };
}
