import {createMaterialElement} from './mui-runtime.mjs';
import {decorateButton,uiText} from './primitives.mjs';
import {createPopupMenu} from './menu.mjs';
const records=new WeakMap();
const exits=/^(?:[←↩⬅]\s*)?(?:Back|Retour|Cancel|Annuler)$/iu;

function removeOverflow(dock, record) {
 if (!record.more) return;
 const anchor = record.more.parentElement === dock ? record.more : null;
 for (const button of record.buttons) {
  if (!record.menu.list.contains(button)) continue;
  dock.insertBefore(button, anchor);
  if (button.getAttribute('role') === 'menuitem') button.removeAttribute('role');
 }
 record.menu.dispose();
 record.more.remove();
 record.more = null;
 record.menu = null;
}

export function useActionDock(dock,{overflow=true,limit=3,keepButtons,moreLabel,surface}={}){
 if(!dock)return;
 dock.classList.add('ui-action-dock');dock.dataset.uiActions='';
 if(surface)dock.dataset.uiSurface=surface;
 for(const group of dock.querySelectorAll(':scope>.ui-action-group'))useActionDock(group,{overflow,limit});
 let record=records.get(dock);
 // A native refresh may replace the dock children while preserving its root.
 if(record?.more&&!dock.contains(record.more)){record.menu?.dispose();records.delete(dock);record=null;}
 if(!record){record={buttons:[],more:null,menu:null};records.set(dock,record);}
 const found=[...dock.children].filter(node=>node.tagName==='BUTTON'&&node!==record.more&&!node.classList.contains('ui-overflow-trigger'));
 for(const button of found)if(!record.buttons.includes(button))record.buttons.push(button);
 record.buttons=record.buttons.filter(button=>dock.contains(button)||record.menu?.list?.contains(button));
 for(const button of record.buttons)decorateButton(button);
 const shown=record.buttons.filter(button=>!button.hidden),primary=shown.find(button=>button.classList.contains('primary')||button.dataset.uiVariant==='filled'),exit=shown.find(button=>exits.test(button.textContent.trim()));
 const collapse=overflow&&shown.length>limit;
 if(!collapse){
  removeOverflow(dock,record);
  return;
 }
 if(!record.more){record.more=createMaterialElement('button');record.more.type='button';record.more.className='ui-overflow-trigger';decorateButton(record.more);dock.append(record.more);record.menu=createPopupMenu({anchor:record.more,container:dock,placement:'top-end',label:()=>uiText('More actions','Autres actions')});}
 const label=moreLabel||uiText('More','Plus');if(record.more.textContent!==label)record.more.textContent=label;record.more.setAttribute('aria-label',uiText('More actions','Autres actions'));
 const keep=new Set(keepButtons?keepButtons(shown):[primary||shown[0],exit].filter(Boolean));
 for(const button of record.buttons){const destination=keep.has(button)||button.hidden?dock:record.menu.list;if(button.parentElement!==destination){if(destination===dock)dock.insertBefore(button,record.more);else destination.append(button);}if(destination===record.menu.list)button.setAttribute('role','menuitem');else if(button.getAttribute('role')==='menuitem')button.removeAttribute('role');}
}

export function closeActionDockMenu(dock){records.get(dock)?.menu?.close(false);}

export function restoreActionDock(dock){const record=records.get(dock);if(!record)return;removeOverflow(dock,record);records.delete(dock);}
