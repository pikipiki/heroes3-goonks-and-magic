import { readTroopDeployment } from './engine/state-check.mjs'
import {createUIElement,renderMarkup} from './ui/material-components.mjs';
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {getLanguage} from './locale-state.mjs';
import {chooseDeploymentSlot,clampDeploymentCount,isValidDeploymentCount} from './troop-deployment-selection.mjs';
import { startWait } from './timed-wait.mjs';
const DEPLOYMENT_ACK_DEADLINE = 5000;
const ACKNOWLEDGEMENT_FAILED = [
  'Deployment not confirmed. Check the destination and try again.',
  'Dépôt non confirmé. Vérifie la destination puis réessaie.',
];
const tr=(en,fr)=>getLanguage()==='fr'?fr:en;

function mountDeploymentContent(panel) {
 renderMarkup(panel,'<header><h2 id="troop-deployment-title"></h2></header><div class="progression-scroll"><label class="progression-family"><span data-deploy-label></span><select data-deploy-troop></select></label><p data-deploy-rule></p><label class="deployment-quantity"><span data-deploy-quantity-label></span><input data-deploy-count type="number" inputmode="numeric" min="1" step="1"></label><div class="deployment-quantity-tools"><button data-deploy-delta="-1">−</button><input data-deploy-range type="range" min="1" step="1" aria-label="Quantity"><button data-deploy-delta="1">+</button><button data-deploy-max>Max</button></div><p data-deploy-target-label></p><div class="deployment-targets"></div><label class="deployment-return"><input type="checkbox" data-deploy-return><span data-deploy-return-label></span></label></div><footer><p aria-live="polite" data-deploy-summary></p><button class="primary" data-deploy-confirm></button><button data-deploy-back></button></footer>');
  const grid=panel.querySelector('.deployment-targets'),layout=[7,0,1,6,null,2,5,4,3];
  for(const direction of layout){
   if(direction===null){
    const origin=document.createElement('span');
    origin.className='deployment-origin';
    origin.textContent='◆';
    grid.append(origin);
    continue;
   }

   const button=createUIElement('button');
   button.dataset.deployDirection=String(direction);
   const label=document.createElement('span');
   label.setAttribute('data-deploy-direction-label','');
   button.append(label);
   grid.append(button);
  }
 }

function paintDirections(panel, targets, direction, waiting) {
  const names=tr(['N','NE','E','SE','S','SW','W','NW'],['N','NE','E','SE','S','SO','O','NO']);
  for(const button of panel.querySelectorAll('button[data-deploy-direction]')){
   const index=Number(button.dataset.deployDirection);
   const tile=targets.find(tile=>tile.direction === index);
   const label=button.querySelector('[data-deploy-direction-label]');
   const caption=tile?`${names[index]} · ${tile.x}, ${tile.y}`:names[index];
   if(label.textContent!==caption){
    label.textContent=caption;
   }

   button.disabled=waiting || !tile?.available;
   button.setAttribute('aria-pressed',String(direction === index));
  }
}

function paintDeploymentLabels(panel, text) {
  const title=panel.querySelector('h2'),titleText=tr('Leave troops','Laisser une troupe');if(title.textContent!==titleText)title.textContent=titleText;
  text('label',tr('Troop','Troupe'));text('rule',tr('One creature must remain with the hero. The troops left on the map become a neutral group.','Le héros doit garder au moins une créature. La troupe laissée sur la carte devient un groupe neutre.'));
  text('quantity-label',tr('Quantity','Quantité'));text('target-label',tr('Choose an adjacent empty land tile','Choisis une case de terre libre adjacente'));text('return-label',tr('Allow me to take these troops back for free','Me permettre de récupérer cette troupe gratuitement'));text('back',tr('← Back to hero','← Retour au héros'));text('confirm',tr('Leave troops here','Laisser la troupe ici'));
}

function waitForDeploymentAcknowledgement(revision, expire) {
  const wait = startWait(DEPLOYMENT_ACK_DEADLINE);
  const attempt = { revision, cancel: wait.cancel };
  void wait.finished.then(() => expire(attempt));
  return attempt;
}

export function createTroopDeployment({root,command}){
 const panel=document.createElement('section');panel.className='progression-page troop-deployment-page';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','troop-deployment-title');
 const node=name=>panel.querySelector('[data-deploy-'+name+']'),text=(name,value)=>{const n=node(name);if(n.textContent!==value)n.textContent=value;};
 let data,open=false,heroId=null,slot=0,count=1,direction=null,pending=null,message='',opener;
 const troop=()=>data?.troops?.find(t=>t.slot===slot),target=()=>data?.targets?.find(t=>t.direction===direction);
 function close(){
  if(!open)return;
  open=false;pending?.cancel();pending=null;root.removeAttribute('data-troop-deployment');
  panel.remove();useModalBoundary(panel);
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
 }
 // Keep all controls mounted while native state polls, including focused quantity inputs.
 function paint(){
  if(!open)return;const t=troop();if(!t){close();return;}root.setAttribute('data-troop-deployment','');
  paintDeploymentLabels(panel, text);
  const select=node('troop'),key=JSON.stringify(data.troops.map(u=>[u.slot,u.name,u.count,u.maximum]));if(select._key!==key){select._key=key;select.replaceChildren(...data.troops.map(u=>{const o=document.createElement('option');o.value=u.slot;o.textContent=`${u.name} × ${u.count}`;o.disabled=u.maximum<1;return o;}));}select.value=String(slot);
  count=clampDeploymentCount(count,t.maximum);
  for(const name of ['count','range']){const input=node(name);input.max=String(Math.max(1,t.maximum));if(document.activeElement!==input&&input.value!==String(count))input.value=String(count);input.disabled=!!pending||t.maximum<1;}
  paintDirections(panel, data.targets, direction, pending !== null);
  for(const n of [select,node('return'),...panel.querySelectorAll('[data-deploy-delta],[data-deploy-max]')])n.disabled=!!pending;
  const draft=Number(node('count').value),validDraft=isValidDeploymentCount(draft,t.maximum);node('confirm').disabled=!!pending||!validDraft||t.maximum<1||!target()?.available;node('back').disabled=!!pending;
  text('summary',pending?tr('Waiting for the game…','En attente du jeu…'):message||(!t.maximum?tr('This troop cannot be left here.','Cette troupe ne peut pas être laissée ici.'):target()?.available?`${t.name} × ${count} → ${target().x}, ${target().y}`:tr('Select a destination.','Sélectionne une destination.')));
 }
 panel.addEventListener('input',e=>{if(pending)return;if(e.target.matches('[data-deploy-count],[data-deploy-range]')){const value=Number(e.target.value);if(Number.isInteger(value)&&value>=1&&value<=troop().maximum)count=value;paint();}});
 panel.addEventListener('change',e=>{if(pending)return;if(e.target===node('troop')){slot=Number(e.target.value);count=1;message='';}if(e.target===node('count'))e.target.value=String(count);paint();});
 function submitDeployment(){
  const maximum = troop().maximum;
  const draft = Number(node('count').value);
  const validCount = isValidDeploymentCount(count, maximum);
  if (!target()?.available || draft !== count || !validCount) {
   return false;
  }

  pending = waitForDeploymentAcknowledgement(data.revision, (attempt) => {
   if (pending !== attempt) {
    return;
   }

   pending = null;
   message = tr(...ACKNOWLEDGEMENT_FAILED);
   paint();
  });
  const takeBack = node('return').checked ? 1 : 0;
  command(110, heroId, slot, count, direction, takeBack);
  return true;
 }

 panel.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled || pending) {
   return;
  }

  if (button === node('back')) {
   close();
   return;
  }

  if (button.dataset.deployDirection !== undefined) {
   direction = Number(button.dataset.deployDirection);
  }

  if (button.dataset.deployDelta !== undefined) {
   count = clampDeploymentCount(count + Number(button.dataset.deployDelta), troop().maximum);
  }

  if (button === node('max')) {
   count = Math.max(1, troop().maximum);
  }

  if (button === node('confirm') && !submitDeployment()) {
   return;
  }

  paint();
 });
 return{show(selectedSlot){
  const nextSlot=chooseDeploymentSlot(data?.troops,selectedSlot);
  if(nextSlot===undefined)return;
  heroId=data.heroId;slot=nextSlot;count=1;direction=null;message='';
  if (!open) {
   opener = document.activeElement;
   root.append(panel);
   mountDeploymentContent(panel);
  }
  node('return').checked=false;
  open=true;paint();useModalBoundary(panel);},update(next){const updated=next.mode==='hero'&&next.turn?readTroopDeployment(next.troopDeployment):null;if(!updated||open&&updated.heroId!==heroId){data=updated;close();return;}if(pending){if(updated.revision!==pending.revision){data=updated;close();}return;}data=updated;paint();},paint(){return open;}};
}
