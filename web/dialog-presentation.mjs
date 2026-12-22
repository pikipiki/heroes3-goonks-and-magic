import {createPanelMount,createUIElement} from './ui/material-components.mjs';
import {disposeMaterialRoot} from './ui/mui-runtime.mjs';
import {useScreenComponents,renderMarkup,creatureStatsMarkup,commanderChoiceMarkup} from './ui/material-components.mjs';
import {campaignDialogDraft,renderCampaignDialogForm,sendCampaignDialogReply,sendCampaignDialogDraft} from './campaign-dialog-form.mjs';
import {highScorePresentation} from './high-score-presentation.mjs';
import {plainGameText} from './game-text.mjs';
import {closeCampaignMediaViewer} from './campaign-media.mjs';
import {renderCommanderTree} from './commander-tree.mjs';
import {getLanguage} from './locale-state.mjs';
import {createProgressionChoices} from './progression-choices.mjs';
const text=value=>plainGameText(value||'');
function buildDialogChoices(data,dialogKind,picker,inspect,icons){
 const choices=document.createElement('div');choices.className='dialog-choices';
  if(picker){renderMarkup(choices,commanderChoiceMarkup(data.choices,dialogKind==='commander'?inspect:data.choices.findIndex(choice=>choice.selected)));}
  for(const [index,choice] of (picker?[]:data.choices||[]).entries()){
   const inspectable=choice.inspectable||data.artifactGrantPhase==='summary'&&!!choice.description;
   const item=createUIElement(choice.selectable||inspectable?'button':'article');item.className='dialog-choice';
   if(choice.selectable){item.type='button';item.dataset.dialogChoice=index;item.setAttribute('aria-pressed',String(!!choice.selected));}
   if(inspectable){item.type='button';item.dataset.dialogInfo=index;item.setAttribute('aria-controls','dialog-choice-description');item.title=data.artifactGrantPhase==='summary'?(getLanguage()==='fr'?'Lire les effets de cet artefact':'Read this artifact’s effects'):(getLanguage()==='fr'?'Lire la description de cette compétence':'Read this skill description');item.setAttribute('aria-pressed',String(index===inspect));}
   const icon=document.createElement('canvas');icon.width=96;icon.height=96;icon.setAttribute('aria-hidden','true');
   const label=document.createElement('strong');label.textContent=text(choice.label)||'Reward';item.append(icon,label);
   choices.append(item);icons.push({canvas:icon,rect:choice.rect});
  }
 return choices;
}
// Keep all decisions native. The DOM is a responsive presentation of the live
// components and sends clicks to their current logical coordinates.
export function createDialogPresentation({root,command,pointer,refresh=()=>{},scriptReply=sendCampaignDialogReply,scriptDraft=sendCampaignDialogDraft}){
 const progression=createProgressionChoices({root,command});
 const panel=document.createElement('section');panel.className='dialog-presentation';useScreenComponents(panel);panel.setAttribute('aria-labelledby','dialog-presentation-title');
 const mount=createPanelMount(panel,root);
 let state,key,dirty=false,icons=[],classic=false,inspect=0,lastMode='',captureAfter=0,hasSnapshot=false,snapshotGeometry='',treeOpen=false,treeFilter=null,replyingTo=null,campaignExit=null,campaignDraft=null;
 function holdCampaign(){panel.dataset.waiting='true';for(const button of panel.querySelectorAll('button,input'))button.disabled=true;}
 window.addEventListener('goonk-language',()=>{key=undefined;if(state)update(state);});
 panel.addEventListener('change',event=>{
  if(!event.target.matches('[data-commander-choice]'))return;
  const index=Number(event.target.value),choice=state?.dialogPresentation?.choices?.[index];if(!choice)return;
  if(choice.inspectable){inspect=index;key=undefined;queueMicrotask(()=>update(state));}
  else if(choice.selectable&&choice.rect){const r=choice.rect;pointer({x:Math.round(r.x+r.w/2),y:Math.round(r.y+r.h/2)},1);}
 });
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  if(['source-campaign','high-score','henchman-offer','henchman-choice','henchman-resurrection'].includes(state?.dialogKind)&&(button.hasAttribute('data-dialog-confirm')||button.hasAttribute('data-dialog-cancel'))){replyingTo=state.dialogPresentation.queryId;holdCampaign();}
  if(state?.dialogPresentation?.scriptDialog&&(button.hasAttribute('data-dialog-confirm')||button.hasAttribute('data-dialog-cancel'))){
   const model=state.dialogPresentation.scriptDialog;
   const selection=button.hasAttribute('data-dialog-cancel')?(model.kind==='extended'?-1:0):campaignDraft.selection;
   if(!scriptReply({queryId:model.queryId,selection,text:campaignDraft.text})){replyingTo=null;delete panel.dataset.waiting;for(const control of panel.querySelectorAll('button,input'))control.disabled=false;}
   return;
  }
  if(button.hasAttribute('data-commander-tree')){treeOpen=!treeOpen;key=undefined;update(state);}
  else if(button.hasAttribute('data-dialog-classic')){classic=true;update(state);refresh();}
  else if(button.dataset.dialogInfo!==undefined){inspect=Number(button.dataset.dialogInfo);key=undefined;update(state);}
  else if(button.hasAttribute('data-dialog-confirm'))command(state.dialogKind==='commander'?43:1);
  else if(button.hasAttribute('data-dialog-cancel'))command(0);
  else if(button.dataset.dialogChoice!==undefined){const choice=state.dialogPresentation.choices[Number(button.dataset.dialogChoice)];const r=choice.rect;pointer({x:Math.round(r.x+r.w/2),y:Math.round(r.y+r.h/2)},1);}
 });
 function update(next,settled=false){
  if(['henchman-offer','henchman-choice','henchman-resurrection'].includes(state?.dialogKind)&&replyingTo!==null&&
   (next.mode==='map'||(next.mode==='dialog'&&next.dialogPresentation?.queryId===replyingTo))){holdCampaign();return;}
  if(campaignExit&&(next.mode!=='map'||next.campaignPending)){clearTimeout(campaignExit);campaignExit=null;}
  // The final native reward window follows the last script-state packet. Wait
  // briefly for it before revealing the adventure map between those packets.
  if(!settled&&state?.dialogKind==='source-campaign'&&next.mode==='map'&&!next.campaignPending){
   if(!campaignExit)campaignExit=setTimeout(()=>{campaignExit=null;update(next,true);},120);holdCampaign();return;
  }
  // Keep the current text and scroll position while the native reply travels
  // to the server. A transient adventure frame must not flash behind a quest.
  if(['source-campaign','high-score'].includes(state?.dialogKind)&&next.campaignPending&&
     (next.mode==='map'||(next.mode==='dialog'&&!next.dialogPresentation)||(replyingTo!==null&&next.mode==='dialog'&&next.dialogPresentation?.queryId===replyingTo))){holdCampaign();return;}
  replyingTo=null;if(panel.dataset.waiting){delete panel.dataset.waiting;for(const button of panel.querySelectorAll('button,input'))button.disabled=false;}
  if(progression.update(next)){state=next;mount.hide();key=undefined;icons=[];root.setAttribute('data-dialog-presentation','');return;}
  if(!['commander','commander-level-up'].includes(next.dialogKind)){treeOpen=false;treeFilter=null;}
  const keepInspection=next.mode===lastMode&&(next.dialogKind==='commander'||next.dialogPresentation?.artifactGrantPhase==='summary')&&next.windowToken===state?.windowToken&&next.dialogPresentation?.queryId===state?.dialogPresentation?.queryId;
  state=next;if(next.mode!==lastMode||next.dialogKind!=='commander')classic=false;if(!keepInspection)inspect=0;lastMode=next.mode;const data=next.mode==='dialog'&&!classic&&(next.dialogKind==='high-score'?highScorePresentation(next.highScore,getLanguage()):next.dialogPresentation);
  mount.toggle(data);root.toggleAttribute('data-dialog-presentation',!!data);
  if(!data){closeCampaignMediaViewer();key=undefined;icons=[];hasSnapshot=false;campaignDraft=null;return;}
  const nextKey=JSON.stringify(data);if(nextKey===key)return;closeCampaignMediaViewer();key=nextKey;
  const oldTree=panel.querySelector('.commander-tree'),treeExpanded=oldTree?[...oldTree.querySelectorAll('[data-tree-ability][data-expanded=true]')].map(node=>Number(node.dataset.treeAbility)):null,masteryOpen=oldTree?.querySelector('.tree-mastery')?.open??false;
  const previousChoices=panel.querySelector('.dialog-choices');
  const scroll=oldTree?.scrollTop||0,choiceScroll=keepInspection?(previousChoices?.scrollTop||0):0;
  const previous=panel.querySelector('[data-dialog-choice]:focus')?.dataset.dialogChoice;
  if(previousChoices)disposeMaterialRoot(previousChoices,false);
  panel.replaceChildren();panel.dataset.kind=next.dialogKind||'message';panel.dataset.commanderPicker=String(['commander','commander-level-up'].includes(next.dialogKind)&&!!data.choices?.length&&!treeOpen);panel.dataset.nativeRewards=String(['summary','assembly'].includes(data.artifactGrantPhase));panel.dataset.tree=String(treeOpen&&!!data.commanderTree);panel.dataset.selectable=String((data.choices||[]).some(c=>c.selectable||c.inspectable));panel.dataset.choices=String((data.choices||[]).length);panel.dataset.detailed=String((data.choices||[]).some(c=>c.selectable&&c.label?.length>35));
  const header=document.createElement('header'),title=document.createElement('h2');title.id='dialog-presentation-title';const heading=data.title==='Game message'?(data.lines||[]).map(line=>String(line).match(/^\{([^{}]+)\}\s*\n/)).find(Boolean)?.[1]:null;
  title.textContent=['commander','commander-level-up'].includes(next.dialogKind)?(getLanguage()==='fr'?(next.dialogKind==='commander-level-up'?'Progression du commandant':'Commandant'):(next.dialogKind==='commander-level-up'?'Commander level up':'Commander')):data.artifactGrantPhase==='summary'?(getLanguage()==='fr'?'Artefacts reçus':'Artifacts received'):['henchman-offer','henchman-choice','henchman-resurrection'].includes(next.dialogKind)?(getLanguage()==='fr'?'Compagnon':'Henchman'):heading||data.title;header.append(title);
  if(data.commanderTree){const toggle=createUIElement('button');toggle.type='button';toggle.dataset.commanderTree='';toggle.textContent=getLanguage()==='fr'?(treeOpen?'Retour':'Arbre de spécialisation'):(treeOpen?'Back':'Specialization tree');toggle.classList.add(treeOpen?'back-button':'primary');toggle.setAttribute('aria-pressed',String(treeOpen));header.append(toggle);}
  const content=document.createElement('div');content.className='dialog-copy';
  if(data.visitedObject&&data.scriptDialog?.kind!=='bitmap'){const image=document.createElement('canvas');image.className='visited-object-art';image.width=192;image.height=160;image.setAttribute('aria-label',data.visitedObject);content.append(image);}
  const lines=next.dialogKind==='commander'?[]:next.dialogKind==='commander-level-up'?[getLanguage()==='fr'?'Choisis une compétence à améliorer.':'Choose a skill to upgrade.']:[...new Set((data.lines||[]).map(line=>text(heading?String(line).replace(/^\{[^{}]+\}\s*\n/, ''):line)).filter(line=>line&&line!=='or'))];
  for(const line of lines){const p=document.createElement('p');p.textContent=line;content.append(p);}
  if(data.unit){const preview=document.createElement('canvas');preview.className='commander-preview';preview.width=192;preview.height=240;preview.setAttribute('aria-label',data.unit.name);const summary=document.createElement('section');summary.className='commander-summary';summary.append(preview);const name=document.createElement('h3');name.textContent=text(data.unit.name);const speed=document.createElement('small');speed.className='commander-speed';speed.textContent='➟ '+data.unit.speed;speed.setAttribute('aria-label','Speed: '+data.unit.speed);name.append(speed);summary.append(name);const statsHost=document.createElement('div');renderMarkup(statsHost,creatureStatsMarkup(data.unit,{fields:['attack','defense','damage','health'],compact:true,className:'commander-facts'}));statsHost.style.display='contents';summary.append(statsHost);content.prepend(summary);}
  const selected=next.dialogKind==='commander'||data.artifactGrantPhase==='summary'?data.choices?.[inspect]:(data.choices||[]).find(choice=>choice.selected);
  if(selected?.description||panel.dataset.commanderPicker==='true'){const description=document.createElement('p');description.className='dialog-choice-description';description.id='dialog-choice-description';description.setAttribute('aria-live','polite');description.textContent=text(selected?.description)||(getLanguage()==='fr'?'Choisis une compétence pour lire ses effets.':'Choose a skill to read its effects.');content.append(description);}
  icons=[];
  const showTree=treeOpen&&!!data.commanderTree;
  const choices=showTree?null:buildDialogChoices(data,next.dialogKind,panel.dataset.commanderPicker==='true',inspect,icons);
  if(data.scriptDialog){
   if(campaignDraft?.queryId!==data.scriptDialog.queryId)campaignDraft=campaignDialogDraft(data.scriptDialog);
   content.append(renderCampaignDialogForm(data.scriptDialog,campaignDraft,{icons,onDraft:scriptDraft,confirm:()=>panel.querySelector('[data-dialog-confirm]')?.click()}));
  }else campaignDraft=null;
  const actions=document.createElement('footer'),confirm=createUIElement('button');confirm.type='button';confirm.className='primary';confirm.dataset.dialogConfirm='';confirm.textContent=next.dialogKind==='high-score'?(getLanguage()==='fr'?(next.highScore.won?'✓ Enregistrer le score':'✓ Continuer'):(next.highScore.won?'✓ Save score':'✓ Continue')):next.dialogKind==='source-campaign'?(getLanguage()==='fr'?(data.scriptDialog?'✓ Valider':data.cancel?'✓ Oui':'✓ Continuer'):(data.scriptDialog?'✓ Confirm':data.cancel?'✓ Yes':'✓ Continue')):next.dialogKind==='commander'?'← Back':next.dialogKind==='commander-level-up'?(getLanguage()==='fr'?'Valider la compétence':'Confirm skill'):'✓ Confirm';actions.append(confirm);
  if(next.dialogKind==='shipyard'){confirm.textContent=getLanguage()==='fr'?'Construire le bateau':'Build boat';confirm.disabled=!!data.confirmDisabled;if(data.confirmDisabled){const reason=document.createElement('p');reason.textContent=getLanguage()==='fr'?'Ressources insuffisantes.':'Not enough resources.';content.append(reason);}}
  if(next.dialogKind==='commander'&&!treeOpen){const classicButton=createUIElement('button');classicButton.type='button';classicButton.dataset.dialogClassic='';classicButton.textContent='Classic view';actions.append(classicButton);}
  if((data.scriptDialog?data.scriptDialog.canCancel:data.cancel)&&next.dialogKind!=='commander'){const cancel=createUIElement('button');cancel.type='button';cancel.dataset.dialogCancel='';cancel.textContent=next.dialogKind==='high-score'?(getLanguage()==='fr'?'Continuer sans enregistrer':'Continue without saving'):next.dialogKind==='source-campaign'?(getLanguage()==='fr'?(data.scriptDialog?'← Annuler':'← Non'):(data.scriptDialog?'← Cancel':'← No')):'← Back';actions.append(cancel);}
  panel.append(header,content);if(choices)panel.append(choices);panel.append(actions);
  if(showTree){const pending=(data.choices||[]).find(c=>c.selected);if(next.dialogKind==='commander-level-up'&&pending){confirm.textContent='✓ '+text(pending.label);}const tree=renderCommanderTree(data.commanderTree,data.choices||[],{filter:treeFilter,expanded:treeExpanded,masteryOpen,onFilter:id=>{treeFilter=id;key=undefined;update(state);},onSelect:id=>command(96,id)});if(!data.unit)content.remove();panel.insertBefore(tree,actions);const toolbar=tree.querySelector('.tree-toolbar');if(toolbar)panel.insertBefore(toolbar,actions);}
  dirty=true;captureAfter=performance.now()+80;panel.setAttribute('aria-busy','true');
  const geometry=JSON.stringify([data.title,next.dialogKind,state.rect,(data.choices||[]).map(c=>c.rect)]);
  if(hasSnapshot&&geometry===snapshotGeometry)drawIcons();else hasSnapshot=false;snapshotGeometry=geometry;
  if(previous!==undefined)panel.querySelector(`[data-dialog-choice="${previous}"]`)?.focus({preventScroll:true});
  if(next.dialogKind==='henchman-offer'){
   confirm.textContent=getLanguage()==='fr'?'Choisir un compagnon':'Choose a henchman';
   const cancel=panel.querySelector('[data-dialog-cancel]');if(cancel)cancel.textContent=getLanguage()==='fr'?'Combattre sans compagnon':'Fight without a henchman';
  }else if(next.dialogKind==='henchman-resurrection'){
   confirm.textContent=getLanguage()==='fr'?'Ressusciter le compagnon':'Resurrect henchman';
   const cancel=panel.querySelector('[data-dialog-cancel]');if(cancel)cancel.textContent=getLanguage()==='fr'?'Entrer sans ressusciter':'Enter without resurrecting';
  }else if(next.dialogKind==='henchman-choice'){
   confirm.textContent=getLanguage()==='fr'?'Choisir cette créature':'Choose this creature';
   const cancel=panel.querySelector('[data-dialog-cancel]');if(cancel)cancel.textContent=getLanguage()==='fr'?'Passer ce choix':'Skip this choice';
  }
  // Material UI owns the controls; the snapshot painter keeps the live canvas refs.
  renderMarkup(header,header.innerHTML);renderMarkup(actions,actions.innerHTML);
  if(choices){const rects=icons.map(icon=>icon.rect);renderMarkup(choices,choices.innerHTML);icons=[...choices.querySelectorAll('canvas')].map((canvas,index)=>({canvas,rect:rects[index]}));choices.scrollTop=choiceScroll;}
  // Restore only after the real MUI header/actions have their final geometry.
  // Earlier restoration lets browser scroll anchoring shift the content again.
  const currentTree=panel.querySelector('.commander-tree');if(currentTree)currentTree.scrollTop=scroll;
  if(hasSnapshot)drawIcons();
 }
 let trimmedObject=null,objectCrop=null;
 const snapshot=document.createElement('canvas');snapshot.width=800;snapshot.height=600;const context=snapshot.getContext('2d');
 function drawIcons(){for(const {canvas,rect:r}of icons)if(r?.w>0&&r.h>0){const ctx=canvas.getContext('2d');ctx.clearRect(0,0,96,96);const scale=Math.min(96/r.w,96/r.h);ctx.drawImage(snapshot,r.x,r.y,r.w,r.h,(96-r.w*scale)/2,(96-r.h*scale)/2,r.w*scale,r.h*scale);}}
 return{update,get classic(){return classic;},show(){classic=false;key=undefined;update(state);refresh();},paint(source){if(progression.paint())return true;if(!mount.mounted)return false;if(panel.dataset.waiting)return true;const preview=panel.querySelector('.commander-preview'),u=state.previewUnits?.[0],r=u&&window.goonkCreaturePreviewRects?.get(u.previewKey);if(preview&&r&&window.goonkCreaturePreviewAtlas){const c=preview.getContext('2d'),z=Math.min(preview.width/r.w,preview.height/r.h);c.clearRect(0,0,preview.width,preview.height);c.drawImage(window.goonkCreaturePreviewAtlas,r.x,r.y,r.w,r.h,(preview.width-r.w*z)/2,(preview.height-r.h*z)/2,r.w*z,r.h*z);}const art=panel.querySelector('.visited-object-art'),object=window.goonkVisitedObjectAtlas;if(art&&object){const c=art.getContext('2d');c.clearRect(0,0,art.width,art.height);if(trimmedObject!==object){trimmedObject=object;const d=object.getContext('2d').getImageData(0,0,object.width,object.height).data;let left=object.width,top=object.height,right=0,bottom=0;for(let y=0;y<object.height;y++)for(let x=0;x<object.width;x++)if(d[(y*object.width+x)*4+3]>32){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}objectCrop=right>=left?{x:left,y:top,w:right-left+1,h:bottom-top+1}:{x:0,y:0,w:object.width,h:object.height};}const r=objectCrop,z=Math.min((art.width-16)/r.w,(art.height-16)/r.h);c.drawImage(object,r.x,r.y,r.w,r.h,(art.width-r.w*z)/2,(art.height-r.h*z)/2,r.w*z,r.h*z);}
if(dirty&&performance.now()>=captureAfter){context.drawImage(source,0,0,800,600);drawIcons();hasSnapshot=true;dirty=false;panel.setAttribute('aria-busy','false');}return true;}};
}
