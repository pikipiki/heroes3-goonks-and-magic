import { readTroopDeployment } from './engine/state-check.mjs'
import {useModalBoundary} from './ui/modal-boundary.mjs';
import {chooseDeploymentSlot,clampDeploymentCount,isValidDeploymentCount} from './troop-deployment-selection.mjs';
import {
 deploymentMessage,
 mountDeploymentPage,
 paintDeploymentDirections,
 paintDeploymentLabels,
 setDeploymentText,
} from './troop-deployment-page.mjs';
import { startWait } from './timed-wait.mjs';
const DEPLOYMENT_ACK_DEADLINE = 5000;

function waitForDeploymentAcknowledgement(revision, expire) {
  const wait = startWait(DEPLOYMENT_ACK_DEADLINE);
  const attempt = { revision, cancel: wait.cancel };
  void wait.finished.then(() => expire(attempt));
  return attempt;
}

export function createTroopDeployment({root,command}){
 const panel=document.createElement('section');panel.className='progression-page troop-deployment-page';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','troop-deployment-title');
 let view;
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
  paintDeploymentLabels(view);
  const {controls}=view;
  const select=controls.troop,key=JSON.stringify(data.troops.map(u=>[u.slot,u.name,u.count,u.maximum]));if(select._key!==key){select._key=key;select.replaceChildren(...data.troops.map(u=>{const o=document.createElement('option');o.value=u.slot;o.textContent=`${u.name} × ${u.count}`;o.disabled=u.maximum<1;return o;}));}select.value=String(slot);
  count=clampDeploymentCount(count,t.maximum);
  for(const input of [controls.count,controls.range]){input.max=String(Math.max(1,t.maximum));if(document.activeElement!==input&&input.value!==String(count))input.value=String(count);input.disabled=!!pending||t.maximum<1;}
  paintDeploymentDirections(view, data.targets, direction, pending !== null);
  for(const n of [select,controls.takeBack,controls.decrease,controls.increase,controls.max])n.disabled=!!pending;
  const draft=Number(controls.count.value),validDraft=isValidDeploymentCount(draft,t.maximum);controls.confirm.disabled=!!pending||!validDraft||t.maximum<1||!target()?.available;controls.back.disabled=!!pending;
  setDeploymentText(controls.summary,pending?deploymentMessage('deployment.waiting'):message||(!t.maximum?deploymentMessage('deployment.unavailable'):target()?.available?`${t.name} × ${count} → ${target().x}, ${target().y}`:deploymentMessage('deployment.destination')));
 }
 panel.addEventListener('input',e=>{if(pending)return;if(e.target.matches('[data-deploy-count],[data-deploy-range]')){const value=Number(e.target.value);if(Number.isInteger(value)&&value>=1&&value<=troop().maximum)count=value;paint();}});
 panel.addEventListener('change',e=>{if(pending)return;if(e.target===view.controls.troop){slot=Number(e.target.value);count=1;message='';}if(e.target===view.controls.count)e.target.value=String(count);paint();});
 function submitDeployment(){
  const maximum = troop().maximum;
  const draft = Number(view.controls.count.value);
  const validCount = isValidDeploymentCount(count, maximum);
  if (!target()?.available || draft !== count || !validCount) {
   return false;
  }

  pending = waitForDeploymentAcknowledgement(data.revision, (attempt) => {
   if (pending !== attempt) {
    return;
   }

   pending = null;
   message = deploymentMessage('deployment.timeout');
   paint();
  });
  const takeBack = view.controls.takeBack.checked ? 1 : 0;
  command(110, heroId, slot, count, direction, takeBack);
  return true;
 }

 panel.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled || pending) {
   return;
  }

  if (button === view.controls.back) {
   close();
   return;
  }

  if (button.dataset.deployDirection !== undefined) {
   direction = Number(button.dataset.deployDirection);
  }

  if (button.dataset.deployDelta !== undefined) {
   count = clampDeploymentCount(count + Number(button.dataset.deployDelta), troop().maximum);
  }

  if (button === view.controls.max) {
   count = Math.max(1, troop().maximum);
  }

  if (button === view.controls.confirm && !submitDeployment()) {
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
   view = mountDeploymentPage(panel);
  }
  view.controls.takeBack.checked=false;
  open=true;paint();useModalBoundary(panel);},update(next){const updated=next.mode==='hero'&&next.turn?readTroopDeployment(next.troopDeployment):null;if(!updated||open&&updated.heroId!==heroId){data=updated;close();return;}if(pending){if(updated.revision!==pending.revision){data=updated;close();}return;}data=updated;paint();},paint(){return open;}};
}
