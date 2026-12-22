import {useScreenComponents,useScreenControls,renderMarkup} from './ui/material-components.mjs';
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {plainGameText} from './game-text.mjs';
const esc=v=>plainGameText(String(v??'')).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const factions=['Château','Rempart','Tour','Enfer','Nécropole','Donjon','Bastion','Forteresse','Conflux'];
const resources=['Bois','Mercure','Minerai','Soufre','Cristal','Gemmes'];
const ruinWarning=(b,all=[])=>{const buildings=(b?.ruinExtensionLosses||[]).map(x=>x.name),stocks=(b?.ruinStockLosses||[]).filter(x=>x.count>0).map(x=>`${x.count} recrues du niveau ${x.tier}`),ruins=b?.building>=10&&b.building<=13&&all.filter(x=>x.building>=10&&x.building<=13).length===1;return (ruins?'Cette démolition met la ville en ruine. ':'')+(buildings.length||stocks.length?'Les extensions '+[...buildings,...stocks].join(', ')+' seront supprimées sans récupération.':'');};
export function createCaveBuilder({root,command}){
 const scene=root.querySelector('.mobile-play')||root;
 const host=document.createElement('div');host.className='cave-builder';
 let resourceNames=[...resources,'Or'],data=null,nativeExtensions=[],open=false,key='',choice=null,pending=false,timer;
 let panel,boundary,body,status,confirm,timedOut=false;
 function removePanel(){
  if(!panel)return;
  boundary.setOpen(false);
  panel.remove();
  panel=boundary=body=status=confirm=null;
 }
 function showLauncher(){
  removePanel();
  renderMarkup(host,'<button type="button" data-builder-open>Bâtisseur</button>');
 }
 function showPanel(){
  renderMarkup(host,'');
  panel=document.createElement('section');
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label','Bâtisseur');
  renderMarkup(panel,'<header><h2>Bâtisseur</h2><button type="button" data-builder-close aria-label="Fermer">✕</button></header><div class="builder-scroll"></div><footer><p role="status"></p><button type="button" data-builder-confirm disabled>Confirmer</button></footer>');
  body=panel.querySelector('.builder-scroll');
  status=panel.querySelector('[role=status]');
  confirm=panel.querySelector('[data-builder-confirm]');
  host.append(panel);
  panel.addEventListener('click',handlePanelClick);
  useScreenComponents(panel);
  boundary=useModalBoundary(panel);
 }
 function patch(){
  if(!data?.available){host.remove();return;}
  const mount=open?root:scene;if(host.parentElement!==mount)mount.append(host);
  host.classList.toggle('is-open',open);
  if(!open){if(!host.querySelector('[data-builder-open]'))showLauncher();return;}
  const firstRender=!body;
  if(firstRender)showPanel();
  const signature=JSON.stringify([data,nativeExtensions.map(b=>b.id)]);
  const changed=signature!==key;
  if(changed){key=signature;choice=null;pending=false;timedOut=false;clearTimeout(timer);}
  if(firstRender||changed){
   renderMarkup(body,`<p>${Number(data.remaining)} démolitions restantes aujourd’hui. Vérifie les coûts et les ressources récupérées avant de confirmer.</p>${data.movementCost?`<p>Combattre des occupants coûte ${Number(data.movementCost)} points de déplacement.</p>`:''}${nativeExtensions.length?`<p class="builder-ruin-warning">La mise en ruine supprimera aussi ${nativeExtensions.map(b=>esc(b.name)).join(', ')} et leurs recrues en réserve, sans récupération.</p>`:''}`+(data.ruined?
    `<p>${data.rebuildReady?'Choisis la faction de la ville reconstruite.':data.rebuildReason||'Reconstruction disponible au prochain tour indiqué : '+Number(data.rebuildReadyDay)+'.'}</p><p>Coût : ${Number(data.rebuildGold)} or.</p>${data.rebuildMinimumExperience||data.rebuildMinimumArmyHealth?`<p>Conditions : ${Number(data.rebuildMinimumExperience)} expérience ; ${Number(data.rebuildMinimumArmyHealth)} points de vie dans l’armée.</p>`:''}${data.ghosts?`<p>${Number(data.ghosts)} fantômes restent dans la ruine.</p>${data.ghostArmySpace===false?'<p>Libère une place dans ton armée pour les recruter.</p>':''}${(data.ghostRecruitment||[]).map(g=>`<button type="button" data-builder-op="4" data-selection="${g.count}" ${g.enabled?'':'disabled'}>Recruter ${Number(g.count)} fantôme${g.count>1?'s':''} (${(g.cost||[]).map((v,i)=>v?`${Number(v)} ${esc(resourceNames[i]||'ressources')}`:'').filter(Boolean).join(', ')||'gratuit'})</button>`).join('')}`:''}${[...factions.map((name,id)=>({name,id})),...(Number.isInteger(data.goonkFaction)&&data.goonkFaction>=9?[{name:'Goonks',id:data.goonkFaction}]:[])].filter(({id})=>!Array.isArray(data.rebuildFactions)||data.rebuildFactions.includes(id)).map(({name,id})=>`<button type="button" data-builder-op="2" data-selection="${id}" ${data.rebuildReady?'':'disabled'}>${name}</button>`).join('')}`:
    (data.buildings||[]).map(b=>`<article><h3>${esc(b.name)}</h3><p>Démolition : ${Number(b.gold)} or.</p>${b.minimumExperience||b.minimumArmyHealth?`<p>Conditions : ${Number(b.minimumExperience)} expérience ; ${Number(b.minimumArmyHealth)} points de vie dans l’armée.</p>`:''}<p>Matériaux récupérés : ${(b.salvage||[]).map((n,i)=>n?`${Number(n)} ${resources[i]}`:'').filter(Boolean).join(', ')||'aucune ressource'}.</p>${ruinWarning(b,data.buildings)?`<p class="builder-ruin-warning">${esc(ruinWarning(b,data.buildings))}</p>`:''}${b.reason?`<p>${esc(b.reason)}</p>`:''}${b.occupants?`<p>${Number(b.occupants)} créatures occupent ce bâtiment.</p><button type="button" data-builder-op="0" data-selection="${b.building}" data-option="1" ${b.enabled?'':'disabled'}>Évacuer (${Number(b.evacuationGold)} or en plus) et démolir</button><button type="button" data-builder-op="1" data-selection="${b.building}" ${b.fightEnabled?'':'disabled'}>Combattre les occupants puis démolir</button>`:`<button type="button" data-builder-op="0" data-selection="${b.building}" ${b.enabled?'':'disabled'}>Démolir ${esc(b.name)}</button>`}${b.recoverGrailAvailable?`<button type="button" data-builder-op="0" data-selection="26" data-option="1">Récupérer le Graal (${Number(b.recoverGrailGold)} or, aucun matériau)</button>`:''}</article>`).join('')));
   useScreenControls(body);
  }
  for(const b of body.querySelectorAll('[data-builder-op]'))b.setAttribute('aria-pressed',String(!!choice&&b===choice.button));
  status.textContent=pending?'En attente du jeu…':timedOut?'Aucun changement reçu. Vérifie les conditions avant de réessayer.':choice?choice.button.textContent+' — '+(ruinWarning(data.buildings?.find(b=>b.building===choice.selection),data.buildings)||'Confirme pour effectuer ce choix.'):'Choisis une action.';
  confirm.disabled=!data.canAct||pending||!choice;
 }
 host.addEventListener('click',event=>{
  if(!event.target.closest('[data-builder-open]'))return;
  open=true;timedOut=false;patch();panel.querySelector('[data-builder-close]').focus();
 });
 function handlePanelClick(event){
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  if(button.hasAttribute('data-builder-close')){
   open=false;
   choice=null;
   patch();
   host.querySelector('[data-builder-open]')?.focus();
   return;
  }
  if(button.dataset.builderOp!==undefined){
   if(pending)return;
   timedOut=false;
   choice={button,op:Number(button.dataset.builderOp),selection:Number(button.dataset.selection),option:Number(button.dataset.option||0)};
   patch();
   return;
  }
  if(button.hasAttribute('data-builder-confirm')&&choice&&data.canAct&&!pending){
   pending=true;
   timer=setTimeout(()=>{pending=false;timedOut=true;choice=null;patch();},5000);
   patch();
   command(103,data.hero,data.town,choice.op,choice.selection,choice.option);
  }
 }
 return{update(state){resourceNames=state.resourceTypes?.map(r=>r.name)||[...resources,'Or'];nativeExtensions=(state.buildings||[]).filter(b=>b.built&&b.id>=44);data=state.mode==='town'?state.caveBuilder:null;if(!data?.available){open=false;key='';choice=null;pending=false;timedOut=false;clearTimeout(timer);removePanel();}patch();}};
}
