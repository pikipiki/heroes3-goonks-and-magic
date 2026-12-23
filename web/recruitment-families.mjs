import {fortPreviewSources} from './creature-preview-source.mjs';
import {buttonMarkup,useScreenComponents,renderMarkup,restoreMovedActions,createUIElement} from './ui/material-components.mjs';
import{plainGameText}from'./game-text.mjs';
import{bindPress}from'./mobile-press.mjs';
import{getLanguage}from'./locale-state.mjs';
export function recruitmentFamilies(state){return state.fortFamilies?.length?state.fortFamilies:(state.fortRows||[]).map(row=>({level:row.level,count:row.count,variants:(state.recruits||[]).filter(u=>u.level===row.level).map((u,rank)=>({...u,rank,built:true})).concat([])})).map(f=>({...f,variants:f.variants.length?f.variants:[state.fortRows.find(u=>u.level===f.level)]}));}
export function recruitMaximum(unit,resources=[]){if(!unit?.built)return 0;let count=Math.max(0,Math.floor(unit.count||0));for(const[i,cost]of(unit.cost||[]).entries())if(cost>0)count=Math.min(count,Math.floor((resources[i]||0)/cost));return count;}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stableText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
const rankName=n=>['I','II','III','IV','V','VI'][n]||String(n+1);
function restoreRecruitmentHeader(panel,command){
 if(!panel.querySelector('.hall-return-dock'))return;
 const title=panel.querySelector('.creature-view-head h2').textContent;
 const recruitLabel=panel.querySelector('[data-recruit-all]').textContent;
 const recruit=buttonMarkup({label:recruitLabel,attributes:'data-recruit-all',variant:'filled'});
 const close=buttonMarkup({label:'← Back',attributes:'data-presentation-close aria-label="Back to previous screen"',variant:'filled'});
 renderMarkup(panel,`<header class="creature-view-head"><h2>${esc(title)}</h2>${recruit}${close}</header>`);
 panel.querySelector('[data-recruit-all]').classList.add('primary');
 bindPress(panel.querySelector('[data-presentation-close]'),()=>command(43));
}
// Remember the same point in the roster if rotation changes the row height.
const rowStep=list=>(list.firstElementChild?.getBoundingClientRect().height||0)+(parseFloat(getComputedStyle(list).rowGap)||0);
const readScroll=list=>({top:list.scrollTop,step:rowStep(list)});
function resizeHallRows(panel){
  const list=panel.querySelector('.hall-families');if(!list)return;
  const style=getComputedStyle(list),gap=parseFloat(style.rowGap)||0;
  const space=list.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  const viewport=panel.closest('#mobile-app')?.getBoundingClientRect();
  if(space<=gap)return;
  // Portrait always shows two complete families, whatever the faction or
  // browser toolbar height. The portrait scales within the remaining space.
  const rows=viewport?.height>viewport?.width?2:1;
  list.dataset.visibleRows=String(rows);
  const height=Math.max(rows===2?0:132,Math.floor((space-gap*(rows-1))/rows))+'px';
  if(list.style.getPropertyValue('--hall-row-height')!==height){
   const scroll=readScroll(list);list.style.setProperty('--hall-row-height',height);
   const step=rowStep(list);if(scroll.step&&step)list.scrollTop=scroll.top*step/scroll.step;
  }
 }
function purchaseAction(detail,canUnlock,french,activate){
  const dock=detail.querySelector('.hall-actions');
  const current=dock.querySelector('[data-hall-buy],[data-hall-build]');
  const action=canUnlock?'hallBuild':'hallBuy';
  if(current&&Object.hasOwn(current.dataset,action))return current;
  current?.remove();
  const control=createUIElement('button');
  control.classList.add('primary');
  control.dataset[action]='';
  if(canUnlock){
   const arrow=document.createElement('span');
   arrow.setAttribute('aria-hidden','true');
   arrow.textContent=' ›';
   control.prepend(french?'Comment débloquer':'How to unlock',arrow);
  }else control.prepend('');
  dock.prepend(control);
  bindPress(control,()=>{if(control.isConnected)activate(canUnlock);});
  return control;
 }
export function createRecruitmentHall({panel,command,prices,stats,openBuildings}){
 useScreenComponents(panel);
 const unlockBuilding=unit=>(state.buildings||[]).find(building=>building.id===unit.requiredBuildingId);
 const resizeRows=()=>resizeHallRows(panel);
 const rowObserver=new ResizeObserver(resizeRows);
 let lastTap=null;
 let state={},families=[],selectedId=null,amount=1,signature='',pending=null,savedScroll=null,previewTimer=null;
 const unit=()=>families.flatMap(f=>f.variants).find(u=>u.id===selectedId);
 const schedulePreview=u=>{
  clearTimeout(previewTimer);
  previewTimer=setTimeout(()=>{
   command(60,u.level,u.id);
  },320);
 };
 const select=id=>{
  if(selectedId===id)return;
  selectedId=id;
  amount=1;
  schedulePreview(unit());
  renderSelection();
 };
 const activatePurchase=canUnlock=>{
   const latest=unit();
   if(canUnlock){openBuildings(unlockBuilding(latest).id,latest.name,latest.id);return;}
   clearTimeout(previewTimer);
   command(60,latest.level,latest.id);
   pending={id:latest.id,count:latest.count,armies:JSON.stringify(state.armies),started:Date.now()};
   renderSelection();
   command(61,latest.level,latest.id,amount);
 };
 const renderSelection=()=>{
  const u=unit();
  const fr=getLanguage()==='fr';
  for(const b of panel.querySelectorAll('[data-family-select]')){const active=Number(b.dataset.familySelect)===selectedId;if(b.getAttribute('aria-pressed')!==String(active))b.setAttribute('aria-pressed',String(active));const canvas=b.querySelector('canvas');if(canvas.dataset.hallActive!==String(active))canvas.dataset.hallActive=String(active);}
  const slots=state.armies?.[0]?.slots,hasRoom=!slots?.length||slots.some(slot=>!slot||slot.id===u.id);
  const detail=panel.querySelector('.hall-detail'),maximum=recruitMaximum(u,state.resources);amount=Math.min(maximum,Math.max(1,amount));
  if(detail.dataset.unit!==String(u.id)){
   detail.dataset.unit=u.id;renderMarkup(detail,`<div class="hall-feature"><div><div class="hall-feature-title"><h3 title="${esc(u.name)}">${esc(u.name)}</h3><span class="hall-unit-price"></span></div>${stats(u).replace(/<span class="ui-stat-full">[^<]*<\/span>/g,'').replace(/<dt>(Attack|Defense|Damage|Health|Speed|Attaque|Défense|Dégâts|Points de vie|Vitesse)<\/dt>/g,(_,name)=>'<dt aria-label="'+name+'">'+({Attack:'ATK',Defense:'DEF',Damage:'DMG',Health:'HP',Speed:'SPD',Attaque:'ATQ','Défense':'DÉF','Dégâts':'DGT','Points de vie':'PV',Vitesse:'VIT'}[name])+'</dt>')}</div></div><div class="hall-quantity"><button data-hall-less aria-label="Decrease quantity">−</button><label class="hall-number"><input type="number" min="0" inputmode="numeric" aria-label="Recruit quantity"></label><button data-hall-more aria-label="Increase quantity">+</button><button data-hall-max>Max</button></div><div class="hall-actions"><button data-type-info="${u.id}">Details</button></div>`);
   const context=createUIElement('div');context.classList.add('hall-purchase-context');context.append(detail.querySelector('.hall-feature'),detail.querySelector('.hall-quantity'));detail.prepend(context);
   const press=(sel,fn)=>bindPress(detail.querySelector(sel),fn);
   press('[data-hall-less]',()=>{amount=Math.max(0,amount-1);renderSelection();});press('[data-hall-more]',()=>{amount=Math.min(recruitMaximum(unit(),state.resources),amount+1);renderSelection();});press('[data-hall-max]',()=>{amount=recruitMaximum(unit(),state.resources);renderSelection();});
   detail.querySelector('input').addEventListener('input',event=>{amount=Math.max(0,Math.min(recruitMaximum(unit(),state.resources),Math.floor(Number(event.target.value)||0)));renderSelection();});
  }
  const building=unlockBuilding(u),canViewBuildings=!u.built&&building&&openBuildings;
  const price=detail.querySelector('.hall-unit-price'),totalMode=u.built&&amount>0,priceMarkup='<span>'+(totalMode?'Total':(fr?'Coût':'Cost'))+'</span>'+prices(u,totalMode?amount:1,state.resourceTypes);
  if(price._sourceMarkup!==priceMarkup){price._sourceMarkup=priceMarkup;renderMarkup(price,priceMarkup);}price.setAttribute('aria-label',totalMode?(fr?'Coût total':'Total cost'):(fr?'Coût unitaire':'Unit cost'));
  detail.dataset.locked=String(!u.built);const input=detail.querySelector('input');input.max=maximum;if(document.activeElement!==input)input.value=amount;
  const buy=purchaseAction(detail,canViewBuildings,fr,activatePurchase);
  if(!canViewBuildings){
   stableText(buy.firstChild,pending?(fr?'Recrutement…':'Recruiting…'):!state.turn?(fr?'Disponible à ton tour':'Available on your turn'):!u.built?(fr?'Bâtiment requis':'Dwelling required'):!hasRoom?(fr?'Garnison pleine':'Garrison full'):!u.count?(fr?'Stock épuisé':'Sold out'):!maximum?(fr?'Ressources insuffisantes':'Not enough resources'):`${fr?'Recruter':'Recruit'} ${amount}`);buy.disabled=!!pending||!state.turn||!maximum||!amount||!hasRoom;buy.toggleAttribute('aria-busy',!!pending);
  }
  for(const sel of ['[data-hall-less]','[data-hall-more]','[data-hall-max]','input'])detail.querySelector(sel).disabled=!!pending||!maximum;
 };
 return{update(next){restoreRecruitmentHeader(panel,command);state=next;state.previewUnits=fortPreviewSources(state.previewUnits,window.goonkCreaturePreviewRects);families=recruitmentFamilies(state);if(pending){const u=families.flatMap(f=>f.variants).find(u=>u.id===pending.id);if(u?.count!==pending.count||JSON.stringify(state.armies)!==pending.armies||Date.now()-pending.started>5000)pending=null;}
  const key=JSON.stringify(families.map(f=>[f.level,f.label,f.variants.map(u=>[u.id,u.built,u.name]) ]));
  let scroll;
  if(key!==signature||!panel.querySelector('.hall-layout')){signature=key;const old=panel.querySelector('.hall-layout');
   scroll=old?readScroll(old.querySelector('.hall-families')):savedScroll;
   if(!old)savedScroll=null;if(old){restoreMovedActions(old);for(const canvas of old.querySelectorAll('canvas')){canvas.width=0;canvas.height=0;}old.remove();}const layout=createUIElement('div');layout.classList.add('hall-layout');panel.append(layout);renderMarkup(layout,'<div class="hall-families" aria-label="Creature evolution families">'+families.map(f=>`<section class="hall-family"><div class="hall-family-label"><h3>${f.label?esc(plainGameText(f.label)):`Tier ${f.level+1}`}</h3><span data-family-stock="${f.level}"></span></div><div class="hall-forms" style="--forms:${f.variants.length}">`+f.variants.map(u=>`<button class="hall-form" data-family-select="${u.id}" ${u.built?'':'data-locked'} aria-pressed="false" aria-label="${esc(u.name)}, form ${rankName(u.rank)}${u.built?', unlocked':', locked'}"><span class="hall-rank" aria-hidden="true">${rankName(u.rank)}</span><span class="hall-art"><canvas data-hall-icon="${u.id}" aria-hidden="true"></canvas></span><span class="hall-form-name">${esc(u.name)}</span><span class="hall-quick-info">${u.built?'<span class="hall-form-price">'+prices(u,1,state.resourceTypes)+'</span>':'<span class="hall-lock-mark"><span aria-hidden="true">🔒</span> Locked</span>'}</span></button>`).join('')+'</div></section>').join('')+'</div><section class="hall-detail" aria-label="Selected creature recruitment"></section>');
   for(const b of panel.querySelectorAll('[data-family-select]')){bindPress(b,()=>{const id=Number(b.dataset.familySelect),time=performance.now();if(lastTap?.id===id&&time-lastTap.time<450&&selectedId===id){lastTap=null;savedScroll=readScroll(panel.querySelector('.hall-families'));clearTimeout(previewTimer);command(42,id);}else{lastTap={id,time};select(id);}});b.addEventListener('focus',()=>select(Number(b.dataset.familySelect)));}const list=panel.querySelector('.hall-families');list.addEventListener('scroll',()=>{if(panel.closest('#mobile-app')?.dataset.mode==='fort')savedScroll=readScroll(list);},{passive:true});rowObserver.disconnect();rowObserver.observe(list);
  }
  for(const f of families){const line=panel.querySelector(`[data-family-stock="${f.level}"]`);const text=f.count+(getLanguage()==='fr'?(f.count===1?' disponible':' disponibles'):' available');if(line&&line.textContent!==text)line.textContent=text;}
  if(!unit()){const first=families.find(f=>f.variants.some(u=>u.built))||families[0];const u=first?.variants.filter(u=>u.built).at(-1)||first?.variants[0];if(u)select(u.id);}
  else renderSelection();resizeRows();
  if(scroll){
   const list=panel.querySelector('.hall-families'),step=rowStep(list);
   list.scrollTop=scroll.step&&step?scroll.top*step/scroll.step:scroll.top;
  }
 },focusUnit(id){
  const button=panel.querySelector(`[data-family-select="${id}"]`);
  if(button){select(id);button.focus({preventScroll:true});}
 },rememberScroll(){const list=panel.querySelector('.hall-families');if(list)savedScroll=readScroll(list);},reset(){lastTap=null;clearTimeout(previewTimer);previewTimer=null;rowObserver.disconnect();signature='';pending=null;selectedId=null;savedScroll=null;},get canvases(){return[...panel.querySelectorAll('[data-hall-preview],[data-hall-icon]')];}};
}
