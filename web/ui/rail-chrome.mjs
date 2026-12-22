import {disposeRecruitCalendar,renderAvailableResources,renderRecruitCalendar} from './purchase-context.mjs';
import {createMaterialElement} from './mui-runtime.mjs';
import {decorateButton,uiText} from './primitives.mjs';
const records=new WeakMap();
function createRailClose(record){
 const close=createMaterialElement('button');close.type='button';close.textContent='✕';close.dataset.uiRailClose='';decorateButton(close,{icon:true});
 close.addEventListener('click',()=>{if(close.isConnected&&record.source?.isConnected&&!record.source.disabled)record.source.click();});return close;
}
// A single exit beside the kingdom resources. The original native handler is
// retained on its screen, so rebuilding a panel never leaves a stale callback.
export function useRailChrome(app){
 let record=records.get(app);
 const chrome=app.querySelector(':scope>.mobile-top');
 if(!chrome){
  if(record)record.calendar=disposeRecruitCalendar(record.calendar);
  return;
 }
 const landscape=app.clientWidth>app.clientHeight,visible=node=>node&&!node.closest('[hidden]')&&!node.closest('.MuiDialog-root[aria-hidden="true"]')&&node.getBoundingClientRect().height>0;
 const portraitHeader=null;
 const header=portraitHeader|| (landscape&&visible(chrome)&&!app.dataset.sheet&&!["map","battle"].includes(app.dataset.mode)?[...app.querySelectorAll('.ui-rail-header,.hero-card-head')].filter(visible).at(-1):null);
 const source=header?.querySelector('.ui-header-close-control,[data-ui-header-close],[data-hero-close]');
 if(!record){record={source:null,header:null};records.set(app,record);}
 if(record.source!==source){
  if(record.source){record.source.removeAttribute('data-ui-rail-exit');if(record.sourceTabIndex===null)record.source.removeAttribute('tabindex');else record.source.setAttribute('tabindex',record.sourceTabIndex);}
  record.source=source||null;record.sourceTabIndex=source?.getAttribute('tabindex')??null;
 }
 if(record.header!==header){record.header?.classList.remove('ui-rail-title');record.header=header||null;}
 const active=landscape&&!!source;
 app.dataset.uiRailChrome=String(active);
 if(active){
  if(!record.close?.isConnected)record.close=createRailClose(record);
 }else if(record.close){
  record.close.remove();
  record.close=undefined;
 }
 const paper=header?.closest('.MuiDialog-paper');
 if(paper){
  if(!record.modalChrome?.isConnected||!record.modalChrome.contains(record.resources)){
   record.resourceObserver?.disconnect();
   record.calendar=disposeRecruitCalendar(record.calendar);
   const bar=createMaterialElement('div');bar.classList.add('ui-modal-rail-chrome');
   const menu=createMaterialElement('button');menu.type='button';menu.textContent='≡';menu.dataset.uiModalMenu='';decorateButton(menu,{icon:true});menu.setAttribute('aria-label',uiText('Menu','Menu'));menu.addEventListener('click',()=>{if(menu.isConnected)chrome.querySelector('#game-menu-toggle')?.click();});
   const resources=createMaterialElement('div');resources.classList.add('ui-purchase-resources');
   bar.append(menu,resources);record.modalChrome=bar;record.resources=resources;
   record.watchedResources=null;
  }
  record.modalChrome.dataset.uiPortrait=String(!!portraitHeader);
  for(const bar of paper.querySelectorAll(':scope>.ui-modal-rail-chrome'))if(bar!==record.modalChrome)bar.remove();
  if(record.modalChrome.parentElement!==paper)paper.append(record.modalChrome);
  if(record.close&&record.close.parentElement!==record.modalChrome)record.modalChrome.append(record.close);
  const nativeResources=chrome.querySelector('.mobile-resources');
  if(record.watchedResources!==nativeResources){
   record.resourceObserver?.disconnect();record.watchedResources=nativeResources;
   if(nativeResources){const resources=record.resources;record.resourceObserver=new MutationObserver(()=>renderAvailableResources(resources,nativeResources));record.resourceObserver.observe(nativeResources,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});}
  }
  if(nativeResources)renderAvailableResources(record.resources,nativeResources);
  const days=active?NaN:Number(chrome.querySelector('.mobile-calendar')?.dataset.recruitDays);
  record.calendar=renderRecruitCalendar(record.modalChrome,record.calendar,days);
  if(record.calendar)record.calendar.dataset.uiRailCalendar='';
 }else{
  if(record.close&&record.close.parentElement!==chrome)chrome.append(record.close);
  if(record.modalChrome){
   record.resourceObserver?.disconnect();
   record.calendar=disposeRecruitCalendar(record.calendar);
   record.modalChrome.remove();
   record.modalChrome=record.resourceObserver=record.resources=undefined;
  }
 }
 if(active){source.setAttribute('data-ui-rail-exit','');source.tabIndex=-1;header.classList.add('ui-rail-title');if(record.close.disabled!==source.disabled)record.close.disabled=source.disabled;record.close.setAttribute('aria-label',uiText('Close','Fermer'));}
}
