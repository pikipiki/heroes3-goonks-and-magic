import {uiText} from './ui/primitives.mjs';
import {paintEnemyLosses,enemyLossDescription} from './ui/battle-losses.mjs';
import {siegeTargets,paintSiegeTargets} from './battle-siege.mjs';
import {createCanvasSizer} from './mobile-render.mjs';
import {paintBattleFloor} from './battle-floor.mjs';
import {paintBattleAction} from './battle-director.mjs';
import {fitRegion,scenePoint} from './mobile-layout.mjs';
import {localPointer,sameTouchGeometry,touchGeometry} from './touch-geometry.mjs';
import {NATIVE_BATTLE_REGION,fitNativeBattle,paintBattleGrid,paintMovementRange,BATTLE_HEX_VERTICES} from './battle-scene.mjs';
import {battleGuidance,paintActiveCreature,paintShotTargets,paintMeleeTargets,paintSpellTargets,paintSelectedTile} from './battle-guidance.mjs';

// Keep native pixel geometry: one CSS pixel per engine coordinate makes a hex
// 44 pixels wide even when the portrait detail pane is short.
export function fitBattleDetail(width,height,focus,points=[],scaleOverride=null){
 const base=Math.min(width/800,height/555),normal=Math.max(1,width/800,height/555);
 const framed=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
 const bounds=framed.length>1?{left:Math.max(0,Math.min(...framed.map(p=>p.x))-60),right:Math.min(800,Math.max(...framed.map(p=>p.x))+60),top:Math.max(0,Math.min(...framed.map(p=>p.y))-96),bottom:Math.min(555,Math.max(...framed.map(p=>p.y))+24)}:null;
 const limit=bounds?Math.min(normal,width/(bounds.right-bounds.left),height/(bounds.bottom-bounds.top)):normal;
 // Zoom out immediately when a shot starts; easing must never crop either end.
 const scale=Math.max(base,Math.min(scaleOverride??limit,limit));
 const layout={...fitRegion(width,height,NATIVE_BATTLE_REGION,scale/base,focus),scale};
 if(bounds){
  // A camera still panning from the previous action must also contain both units.
  layout.x=Math.max(Math.max(0,bounds.right-layout.w),Math.min(Math.min(800-layout.w,bounds.left),layout.x));
  layout.y=Math.max(Math.max(0,bounds.bottom-layout.h),Math.min(Math.min(555-layout.h,bounds.top),layout.y));
 }
 return layout;
}
export function battleOverviewPoint(x,y,width,height,clampToField=false){
 const layout=fitNativeBattle(width,height,null,'whole');
 if(clampToField){
  x=Math.max(layout.dx,Math.min(layout.dx+layout.w*layout.scale,x));
  y=Math.max(layout.dy,Math.min(layout.dy+layout.h*layout.scale,y));
 }
 return scenePoint(x,y,layout);
}
export function overviewCreature(point,units,scale){
 if(!point)return null;
 // Compare sprite centers, rather than the feet, to disambiguate adjacent rows.
 return (units||[]).map(unit=>({unit,distance:Math.hypot((unit.x-point.x)*scale,(unit.y-30-point.y)*scale)}))
  .filter(item=>item.distance<=Math.max(12,36*scale)).sort((a,b)=>a.distance-b.distance)[0]?.unit||null;
}
// Reserve room for the follow camera even on a wide portrait tablet.
export function portraitBattleSplit(width,height){
 if(width<=0||height<280)return null;
 const overview=Math.round(Math.min(width*555/800,height-140));
 return {overview,detail:height-overview};
}
function createProjection(scene){
 const document=scene.ownerDocument;
 const strategic=document.createElement('section');strategic.className='battle-strategic-view';strategic.setAttribute('aria-label','Vue stratégique du combat');
 const canvas=document.createElement('canvas');canvas.id='battle-strategic-scene';canvas.setAttribute('aria-label','Écran d’action. Touchez une case ou une cible pour préparer une action.');canvas.tabIndex=0;canvas.setAttribute('role','group');
 const actionTag=document.createElement('div');actionTag.className='battle-view-tag action-tag';actionTag.setAttribute('aria-hidden','true');actionTag.textContent='⚔️ Action screen';
 strategic.append(canvas,actionTag);
 const closeTag=document.createElement('div');closeTag.className='battle-view-tag close-tag';closeTag.setAttribute('aria-hidden','true');closeTag.textContent='🎥 Follow camera';
 const description=document.createElement('div');description.id='battle-detail-description';description.className='battle-detail-description';
 scene.before(strategic,closeTag,description);
 return {strategic,canvas,closeTag,description,ctx:canvas.getContext('2d')};
}
function bindProjectionInput(canvas,{getState,getLayout,getDetail,onFocus}){
 const owner=canvas.ownerDocument;
 const events=new AbortController();
 const listeners={signal:events.signal};
 let press=null;
 canvas.addEventListener('pointerdown',event=>{if(event.isPrimary===false||event.button!==0)return;event.preventDefault();canvas.setPointerCapture(event.pointerId);press={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false,geometry:touchGeometry(canvas)};},listeners);
 canvas.addEventListener('pointermove',event=>{if(press?.id!==event.pointerId)return;if(Math.hypot(event.clientX-press.x,event.clientY-press.y)>9)press.moved=true;},listeners);
 canvas.addEventListener('pointerup',event=>{
  if(press?.id!==event.pointerId)return;
  const {moved,geometry}=press;press=null;
  if(moved||!sameTouchGeometry(canvas,geometry))return;
  const local=localPointer(canvas,event);
  if(!local)return;
  const {x:pointX,y:pointY}=local,width=canvas.clientWidth,height=canvas.clientHeight;
  const inside=battleOverviewPoint(pointX,pointY,width,height);
  const point=inside||battleOverviewPoint(pointX,pointY,width,height,true);
  if(point)onFocus(point,overviewCreature(inside,getState().battleUnits,getLayout()?.scale||1));
 },listeners);
 const cancel=()=>{press=null;};
 canvas.addEventListener('pointercancel',cancel,listeners);
 canvas.addEventListener('lostpointercapture',cancel,listeners);
 owner.defaultView.addEventListener('blur',cancel,listeners);
 owner.defaultView.addEventListener('goonk-second-touch',cancel,listeners);
 owner.addEventListener('visibilitychange',cancel,listeners);
 canvas.addEventListener('keydown',event=>{const delta={ArrowLeft:[-88,0],ArrowRight:[88,0],ArrowUp:[0,-84],ArrowDown:[0,84]}[event.key];if(!delta||!getLayout())return;event.preventDefault();const view=getDetail()||{x:0,y:0,w:800,h:555};onFocus({x:Math.max(0,Math.min(800,view.x+view.w/2+delta[0])),y:Math.max(0,Math.min(555,view.y+view.h/2+delta[1]))});},listeners);
 return ()=>{
  events.abort();
  if(press&&canvas.hasPointerCapture?.(press.id))canvas.releasePointerCapture(press.id);
  cancel();
 };
}
export function createBattleDualView({root,scene,getState,getView=()=>'whole',onFocus}){
 const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=new URL('./battle-dual-view.css',import.meta.url).href;document.head.append(stylesheet);
 const surfaceSize=createCanvasSizer();
 let projection,currentLayout=null,lastDetail=null;
 function mount(){
  projection=createProjection(scene);
  projection.unbind=bindProjectionInput(projection.canvas,{getState,onFocus,getLayout:()=>currentLayout,getDetail:()=>lastDetail});
  scene.setAttribute('aria-describedby',projection.description.id);
 }
 function unmount(){
  const {strategic,canvas,closeTag,description,unbind}=projection;
  unbind();
  scene.removeAttribute('aria-describedby');
  surfaceSize.release(canvas);
  strategic.remove();closeTag.remove();description.remove();
  projection=undefined;
 }
 function sync(){
  const isPortrait=root.clientWidth<=root.clientHeight;
  const playEl=root.querySelector('.mobile-play');
  const playHeight=playEl?.clientHeight||Math.max(0,(root.clientHeight||(typeof window!=='undefined'?window.innerHeight:0)||700)-240);
  const view=getView(),split=portraitBattleSplit(root.clientWidth||390,playHeight);
  const next=getState().mode==='battle'&&isPortrait&&view==='whole'&&!!split;
  if(next&&root.style.getPropertyValue('--battle-overview-height')!==split.overview+'px')root.style.setProperty('--battle-overview-height',split.overview+'px');
  if(root.dataset.battleDualMode)delete root.dataset.battleDualMode;
  const mode=next?'dual':'native';
  if(root.dataset.battleLayout!==mode)root.dataset.battleLayout=mode;
  if(next&&!projection)mount();
  if(!next&&projection)unmount();
  return next;
 }
 function paint(original,detail,selected,view,isMove=true){
  if(!sync())return;
  const {canvas,description,ctx}=projection;
  const text=view?.label||'Vue rapprochée · Choisissez une case ou une cible';
  if(description.textContent!==text)description.textContent=text;
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const pixels=surfaceSize.fit(canvas,width,height,Math.min(devicePixelRatio||1,2));ctx.setTransform(pixels.x,0,0,pixels.y,0,0);ctx.clearRect(0,0,width,height);
  const scale=Math.min(width/800,height/555);const dy=Math.max(0,(height-555*scale)/2);currentLayout={x:0,y:0,w:800,h:555,scale,dx:(width-800*scale)/2,dy};const l=currentLayout;ctx.drawImage(original,0,0,original.width,original.height*555/600,l.dx,l.dy,800*scale,555*scale);
  const state=getState(),guidance=battleGuidance(state);paintBattleFloor(ctx,state,l);paintSiegeTargets(ctx,state,p=>({x:l.dx+(p.x-l.x)*l.scale,y:l.dy+(p.y-l.y)*l.scale}));paintShotTargets(ctx,guidance.shotTargets,l);paintMeleeTargets(ctx,guidance.meleeTargets,l);paintActiveCreature(ctx,guidance,l);
  if(!view?.preview)paintBattleAction(ctx,view,l);
  paintSpellTargets(ctx,[...new Set([...guidance.spellTargets,...(guidance.beneficialTargets||[])])],l);paintSpellTargets(ctx,guidance.invalidSpellTargets,l,true);
  if(selected){
   paintSelectedTile(ctx,selected,l,state,isMove);
  }
  paintEnemyLosses(ctx,state,l);
  canvas.setAttribute('aria-label',[uiText('Action view. Tap a hex or a target to prepare an action.','Écran d’action. Touchez une case ou une cible pour préparer une action.'),enemyLossDescription(state)].filter(Boolean).join(' '));
  if(detail){lastDetail=detail;}
 }
 return {sync,paint,get active(){return !!projection;}};
}
