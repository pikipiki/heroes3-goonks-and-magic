import {useScreenComponents,screenHeaderMarkup,resourceCostMarkup,renderMarkup} from './ui/material-components.mjs';
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {paintCreaturePortraits} from './creature-portraits.mjs';
import {getLanguage} from './locale-state.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(en,fr)=>getLanguage()==='fr'?fr:en;
if(typeof Image!=='undefined'){const icon=new Image();icon.src=new URL('./h3-theme/troops.svg',import.meta.url).href;icon.decode?.().catch(()=>{});}
export function armyUpgradeAffordable(quote,resources=[]){return !!quote?.units?.length&&(quote.cost||[]).every((cost,i)=>cost>=0&&cost<=(resources[i]||0));}
export function armyUpgradeUnavailableMessage(quote,language=getLanguage()){
 const messages={
  noTown:['This hero is not in a town. Enter a town that can upgrade these creatures.','Ce héros ne se trouve dans aucun château. Entre dans un château permettant d’améliorer ces créatures.'],
  wrongTown:['This town cannot upgrade these creatures. Visit a town of their faction with the required upgraded dwellings.','Ce château ne peut pas améliorer ces créatures. Rejoins un château de leur faction disposant des bâtiments d’amélioration nécessaires.'],
  requiredBuilding:['The required upgraded dwellings are not built in this town.','Les bâtiments nécessaires à l’amélioration de ces créatures ne sont pas construits dans ce château.'],
  noEvolution:['These creatures have no further available evolution.','Ces créatures n’ont plus d’évolution disponible.']
 };
 return (messages[quote?.unavailableReason]||['No upgrades are available here.','Aucune amélioration disponible ici.'])[language==='fr'?1:0];
}
export function createArmyUpgrades({root,command,portrait=()=>''}){
 const panel=document.createElement('section');panel.className='progression-page army-upgrades-page';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','army-upgrades-title');
 let state={},army=null,quote=null,pending=false,message='',opener,signature='',timer,failed=false,runningSeen=false;
 const close=()=>{
  if(pending||army===null)return;
  clearTimeout(timer);army=null;signature='';
  panel.remove();useModalBoundary(panel);
  if(opener?.isConnected)opener.focus({preventScroll:true});
 };
 function render(){
  if(army===null)return;const affordable=armyUpgradeAffordable(quote,state.resources),allowed=state.turn&&state.heroWindow?.owned!==false,unavailable=!!quote&&!quote.error&&!quote.units?.length;
  const key=JSON.stringify([quote,pending?null:state.resources,state.resourceTypes,allowed,pending,message,getLanguage()]);if(key===signature)return;signature=key;
  const prices=resourceCostMarkup({values:quote?.cost||[],resourceTypes:state.resourceTypes});
  const status=pending?tr('Upgrading…','Amélioration en cours…'):message||(!quote?tr('Calculating the maximum available evolutions…','Calcul des évolutions maximales disponibles…'):quote.error?tr('The total cost exceeds the game limit.','Le coût total dépasse la limite du jeu.'):!quote.units?.length?armyUpgradeUnavailableMessage(quote):!affordable?tr('Not enough resources for all evolutions.','Ressources insuffisantes pour toutes les évolutions.'):tr('Confirm the total cost for all intermediate evolutions.','Confirme le coût total de toutes les évolutions intermédiaires.'));
  const confirmation=unavailable?'':`<button class="primary" data-army-upgrade-confirm ${!quote||!affordable||!allowed||pending?'disabled':''}>${tr('Confirm upgrades','Confirmer les améliorations')}</button>`;
  renderMarkup(panel,`${screenHeaderMarkup({title:tr('Upgrade all','Tout améliorer'),titleId:'army-upgrades-title'})}<div class="progression-scroll">${unavailable?`<p role="status">${esc(status)}</p>`:`<p>${tr('Maximum evolution available here, for each stack.','Évolution maximale disponible ici, pour chaque troupe.')}</p>${(quote?.units||[]).map(u=>`<article class="army-upgrade-unit">${portrait(u)}<div><span>${esc(u.fromName)} × ${u.count}</span><strong>→ ${esc(u.name)} × ${u.count}</strong></div></article>`).join('')}<div class="army-upgrade-cost"><strong>${tr('Total cost','Coût total')}</strong>${prices||'—'}</div>`}</div><footer>${unavailable?'':`<p role="status">${esc(status)}</p>`}${confirmation}<button data-army-upgrade-cancel ${pending?'disabled':''}>${unavailable?tr('Back','Retour'):tr('Cancel','Annuler')}</button></footer>`);
  paintCreaturePortraits(panel);
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-army-upgrade-cancel'))close();else if(b.hasAttribute('data-army-upgrade-confirm')&&armyUpgradeAffordable(quote,state.resources)&&state.turn){pending=true;runningSeen=false;message='';clearTimeout(timer);timer=setTimeout(()=>{if(pending&&!runningSeen){pending=false;message=tr('Upgrade not accepted. Close and request a new quote.','Amélioration non acceptée. Ferme et demande un nouveau devis.');render();}},5000);command(122,army,quote.hash);render();}});
 return{show(id){if(army!==null||!state.turn)return;army=id;quote=null;pending=false;failed=false;message='';opener=document.activeElement;root.append(panel);render();useScreenComponents(panel);panel.querySelector('[data-army-upgrade-cancel]').focus();timer=setTimeout(()=>{if(!quote){message=tr('No quote received. Close and try again.','Devis non reçu. Ferme puis réessaie.');render();}},5000);command(121,id);},update(next){state=next;if(army===null)return;const operation=state.armyUpgradeOperation,q=state.armyUpgradeQuote;if(pending&&operation?.armyId===army&&operation.hash===quote?.hash){if(operation.status==='running')runningSeen=true;if(operation.status==='done'&&runningSeen){pending=false;close();return;}if(operation.status==='failed'){pending=false;failed=true;quote=null;message=tr('Upgrade interrupted. Already completed evolutions are retained. Close and check the army.','Amélioration interrompue. Les évolutions déjà effectuées sont conservées. Ferme et vérifie l’armée.');}}
   if(q?.armyId===army){if(pending&&q.status!=='ready'&&q.hash!==quote?.hash){pending=false;message=tr('The army or cost changed. Review and confirm again.','L’armée ou le coût a changé. Vérifie puis confirme à nouveau.');}if(!pending&&!failed)quote=q;if(q.status==='unavailable'&&pending){pending=false;message=tr('Upgrade unavailable. Check the army and resources.','Amélioration indisponible. Vérifie l’armée et les ressources.');}}
   if(!state.turn&&!pending){close();return;}render();},close};
}
