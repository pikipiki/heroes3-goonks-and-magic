import {createUIElement,renderMarkup} from './ui/material-components.mjs';
import {getLanguage,translate} from './i18n.mjs';
import {plainGameText} from './game-text.mjs';
import {paintProgressionArtifacts} from './progression-choices.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(a,b)=>getLanguage()==='fr'?b:a;
function equipmentStatus({pending, remove, choice, equipped, canAct, items}) {
 if (pending) return tr('Waiting for the game…', 'En attente du jeu…');
 if (!canAct) return tr('You can change equipment during your turn.', 'Tu peux changer l’équipement pendant ton tour.');
 if (remove) return tr('The item returns to your backpack.', 'L’objet retourne dans ton sac.');
 if (choice?.allowed) return (equipped ? tr('Replace ', 'Remplacer ') + equipped.name + tr(' with ', ' par ') : tr('Equip ', 'Équiper ')) + choice.name;
 if (!items.length) return tr(
  'There are no troop items in this hero’s backpack. Ordinary hero artifacts go in hero equipment. Find a WoG troop item or buy a banner from the banner outfitter.',
  'Ce héros n’a aucun objet de troupe dans son sac. Les artefacts de héros s’équipent sur le héros. Trouve un objet de troupe WoG ou achète une bannière au marchand.',
 );
 if (!items.some(item => item.allowed)) return tr(
  'None of these items can be equipped on this troop. Select another troop to check its equipment.',
  'Aucun de ces objets ne peut être équipé sur cette troupe. Choisis une autre troupe pour vérifier son équipement.',
 );
 return tr('Select an available item, then confirm.', 'Choisis un objet disponible, puis confirme.');
}
if(typeof document!=='undefined'){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./ui/troop-equipment-layout.css',import.meta.url).href;document.head.append(link);}
export function createTroopEquipment({root,command}){
 let panel,data,heroId=null,slot=0,picked=null,pending=null,timer=null;
 let opener;
 const troop=()=>data?.troops?.find(t=>t.slot===slot);
 function close(){
  if(!panel)return;
  clearTimeout(timer);
  pending=null;
  root.removeAttribute('data-troop-equipment');
  panel.remove();
  panel=null;
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
 }
 const set=(node,value)=>{const text=translate(value);if(node.textContent!==text)node.textContent=text;};
 const stats=t=>`ATK ${t.attack} · DEF ${t.defense} · ${tr('HP','PV')} ${t.health} · ${tr('SPD','VIT')} ${t.speed}`+[(t.magicDamageReduction?tr('Magic damage −','Dégâts magiques −')+t.magicDamageReduction+'%':''),(t.physicalDamageBonus?tr('Physical bonus +','Bonus physique +')+t.physicalDamageBonus+'%':''),(t.shooter&&t.rangedDamageBonus?tr('Ranged bonus +','Bonus aux tirs +')+t.rangedDamageBonus+'%':'')].filter(Boolean).map(v=>'\n'+v).join('');
 function patch(){
  const t=troop();if(!t){close();return;}root.setAttribute('data-troop-equipment','');
  set(panel.querySelector('h2'),tr('Troop equipment','Équipement des troupes'));set(panel.querySelector('[data-troop-label]'),tr('Troop','Troupe'));set(panel.querySelector('[data-inventory-title]'),tr('Troop items in your backpack','Objets de troupe dans ton sac'));set(panel.querySelector('[data-troop-back]'),tr('← Back to hero','← Retour au héros'));
  const selector=panel.querySelector('[data-troop-select]'),troopKey=JSON.stringify(data.troops.map(t=>[t.slot,t.name]));if(selector._key!==troopKey){selector._key=troopKey;selector.replaceChildren(...data.troops.map(t=>{const o=document.createElement('option');o.value=t.slot;o.textContent=t.name;return o;}));}if(document.activeElement!==selector)selector.value=String(slot);
  const current=panel.querySelector('.troop-current'),key=JSON.stringify([slot,t.equipped,getLanguage()]);if(current._key!==key){current._key=key;renderMarkup(current,`<h3>${esc(t.name)}</h3><p class="troop-effective">${esc(stats(t))}</p>${t.equipped?`<canvas width="64" height="64" data-progression-icon="${t.equipped.icon}" aria-hidden="true"></canvas><strong>${esc(t.equipped.name)}</strong><p>${esc(plainGameText(t.equipped.description))}</p><button data-troop-remove>${tr('Return to backpack','Remettre dans le sac')}</button>`:`<p>${tr('No item equipped. One item per troop.','Aucun objet équipé. Un objet par troupe.')}</p>`}`);}else set(current.querySelector('.troop-effective'),stats(t));
  const inventory=panel.querySelector('.troop-inventory'),items=t.inventory||[],valid=new Set(items.map(a=>String(a.id)));
  for(const b of inventory.querySelectorAll('[data-troop-item]'))if(!valid.has(b.dataset.troopItem))b.remove();
  for(const item of items){let b=inventory.querySelector(`[data-troop-item="${item.id}"]`);if(!b){b=createUIElement('button');b.className='progression-offer';b.dataset.troopItem=item.id;renderMarkup(b,`<canvas width="64" height="64" data-progression-icon="${item.icon}" aria-hidden="true"></canvas><strong>${esc(item.name)}</strong><span>${esc(plainGameText(item.description))}</span>`);inventory.append(b);}b.disabled=!!pending||!item.allowed;b.setAttribute('aria-pressed',String(picked===item.id));}
  const choice=items.find(a=>a.id===picked),remove=picked==='remove',canAct=data.canAct&&!pending;const button=panel.querySelector('[data-troop-confirm]');button.disabled=!canAct||!(remove?t.equipped&&t.canRemove:choice?.allowed);set(button,remove?tr('Confirm removal','Confirmer le retrait'):t.equipped?tr('Confirm replacement','Confirmer le remplacement'):tr('Confirm equipment','Confirmer l’équipement'));
  set(panel.querySelector('.progression-summary'),equipmentStatus({pending,remove,choice,equipped:t.equipped,canAct:data.canAct,items}));
  const removeButton=panel.querySelector('[data-troop-remove]');if(removeButton)removeButton.disabled=!canAct||!t.canRemove;paintProgressionArtifacts(panel);
 }
 function changeTroop(event){
  if(event.currentTarget!==panel||!event.target.matches('[data-troop-select]'))return;
  slot=Number(event.target.value);
  picked=null;
  patch();
 }
 function clickEquipment(event){
  const button=event.target.closest('button');
  if(event.currentTarget!==panel||!button||button.disabled)return;
  if(button.hasAttribute('data-troop-back')){close();return;}
  if(button.dataset.troopItem!==undefined){picked=Number(button.dataset.troopItem);patch();return;}
  if(button.hasAttribute('data-troop-remove')){picked='remove';patch();return;}
  if(!button.hasAttribute('data-troop-confirm'))return;
  const selectedTroop=troop();
  if(!selectedTroop||!data.canAct||pending)return;
  const item=selectedTroop.inventory?.find(entry=>entry.id===picked);
  const remove=picked==='remove',equipped=selectedTroop.equipped;
  if(!(remove?equipped&&selectedTroop.canRemove:item?.allowed))return;
  pending={slot,old:equipped?.id??null,expected:remove?null:item.id};
  clearTimeout(timer);
  timer=setTimeout(()=>{pending=null;patch();},5000);
  command(101,data.heroId,slot,remove?-1:item.backpackSlot,remove?equipped.id:item.id,equipped?.id??-1);
  if(panel===event.currentTarget)patch();
 }

 function mountPanel(trigger){
  opener=trigger||document.activeElement;
  panel=document.createElement('section');
  panel.className='progression-page troop-equipment-page';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-labelledby','troop-equipment-title');
  root.append(panel);
  renderMarkup(panel,'<header><h2 id="troop-equipment-title"></h2></header><div class="progression-scroll"><label class="progression-family"><span data-troop-label></span><select data-troop-select></select></label><section class="troop-current"></section><h3 data-inventory-title></h3><div class="troop-inventory"></div><p id="troop-equipment-status" class="progression-summary" aria-live="polite"></p></div><footer><button class="primary" data-troop-confirm aria-describedby="troop-equipment-status"></button><button data-troop-back></button></footer>');
  panel.addEventListener('change',changeTroop);
  panel.addEventListener('click',clickEquipment);
 }

 return{show(selectedSlot,trigger){
  if(!data?.troops?.length)return;
  if(!panel)mountPanel(trigger);
  heroId=data.heroId;
  slot=data.troops.some(t=>t.slot===selectedSlot)?selectedSlot:data.troops[0].slot;
  picked=null;
  patch();
 },update(next){data=next.mode==='hero'?next.troopEquipment:null;if(!data||data.heroId!==heroId&&panel){close();return;}if(!panel)return;if(pending){const t=data.troops.find(t=>t.slot===pending.slot);if(!t||(t.equipped?.id??null)===pending.expected){pending=null;picked=null;clearTimeout(timer);}}patch();},paint(){if(!panel)return false;paintProgressionArtifacts(panel);return true;}};
}
