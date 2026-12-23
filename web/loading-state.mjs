import {renderMarkup} from './ui/material-components.mjs';
import {getLanguage} from './locale-state.mjs';
const closedSessions=new Set([0,2,7]);
const lobbySession=3;
// Keep the engine's real loading artwork and cover only its non-interactive
// status area. Generic fallback actions must never be shown over a loader.
export function createLoadingState(root){
 let waiting=false,status=null,menuWindow,loadingWindow;
 function returnedToMenu(state){
  if(state.mode!=='menu'||state.dialogKind)return false;
  if(closedSessions.has(state.sessionState))return true;
  if(state.sessionState!==lobbySession||state.windowToken===undefined)return false;
  if(state.windowToken===menuWindow)return true;
  loadingWindow??=state.windowToken;
  return state.windowToken!==loadingWindow;
 }
 return {update(state,{starting=false}={}){
  if(starting||state.sessionState===5)waiting=true;
  const ready=['map','town','battle'].includes(state.mode)||(state.mode==='dialog'&&!!state.dialogPresentation);
  if(ready||!starting&&state.mode==='lobby'&&state.sessionState!==5)waiting=false;
  const failed=waiting&&returnedToMenu(state);
  if(failed)waiting=false;
  if(!waiting){
   loadingWindow=undefined;
   if(state.mode==='menu'&&closedSessions.has(state.sessionState))menuWindow=state.windowToken;
  }
  // GAMEPLAY can precede the first interactive window. Keep hiding fallback
  // commands through that gap; a real info/turn dialog is interactive again.
  const active=state.sessionState===5||['loading','campaign-loading'].includes(state.mode)||(waiting&&['menu','dialog'].includes(state.mode)&&!state.dialogKind);
  root.dataset.uiLoading=String(active);
  if(!active){status?.remove();status=null;return failed;}
  if(!status){
   status=document.createElement('section');status.className='mobile-loading-status';
   status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
  }
  const fr=getLanguage()==='fr',message=fr?'Chargement de l’aventure…':'Loading adventure…';
  if(status.dataset.language!==(fr?'fr':'en')){status.dataset.language=fr?'fr':'en';renderMarkup(status,`<p>${message}</p><progress aria-label="${message}"></progress>`);}
  return failed;
 }};
}
