import {renderMarkup} from './ui/material-components.mjs';

// Shared "i" trigger and comparison dialog for the creature advisor. Used by
// the hero exchange and by recruitment screens (town, dwelling, conquered
// creature bank) so both compositions stay identical.

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

const infoIcon='<svg class="exchange-advice-trigger__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="7.5" r="1.4" fill="currentColor"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

export function adviceTriggerMarkup({unit,advice,attrs='',extraClass=''}){
 return `<button type="button" class="exchange-advice-trigger${extraClass?` ${extraClass}`:''}" ${attrs} data-verdict="${advice.verdict}" aria-label="${escape(`${unit.name} : ${advice.headline}`)}" title="${escape(advice.headline)}">${infoIcon}</button>`;
}

// select: optional {label,onSelect} footer action (exchange preselection).
// belowTop keeps the screen's top bar (.mobile-top) uncovered.
export function openCreatureAdviceDialog({container,unit,advice,fr,select=null,belowTop=false}){
 container.querySelector('dialog.exchange-advice-dialog')?.remove();
 const dialog=document.createElement('dialog');
 dialog.className=`exchange-advice-dialog${belowTop?' exchange-advice-dialog--below-top':''} MuiDialog-paper`;
 dialog.setAttribute('aria-labelledby','exchange-advice-title');
 const verdictLabel=advice.verdict==='recommended'?(fr?'✓ Conseillé':'✓ Recommended'):advice.verdict==='neutral'?(fr?'≈ Mitigé':'≈ Mixed'):(fr?'✕ Déconseillé':'✕ Not recommended');
 const hasTarget=Boolean(advice.targetUnit);
 const targetRole=advice.action==='merge'?(fr?'Votre pile':'Your stack'):advice.action==='add'?(fr?'Votre plus faible':'Your weakest'):(fr?'À remplacer':'Replace');
 const tableRows=(advice.comparison||[]).map(row=>`
  <tr class="${row.highlight?'exchange-advice-table__row--score':''}">
   <th scope="row">${escape(row.label)}</th>
   <td class="exchange-advice-table__val exchange-advice-table__val--${row.diff}">${escape(row.candidateDisplay)}</td>
   ${hasTarget?`<td class="exchange-advice-table__val exchange-advice-table__val--target">${escape(row.targetDisplay)}</td>`:''}
  </tr>`).join('');
 const teamNotes=(advice.teamNotes||[]).map(note=>`<li class="exchange-advice-notes__item exchange-advice-notes__item--${note.kind}"><span aria-hidden="true">${note.kind==='good'?'✓':note.kind==='warn'?'⚠':'•'}</span><span>${escape(note.text)}</span></li>`).join('');
 renderMarkup(dialog,`
  <header class="exchange-advice-dialog__header">
   <h1 id="exchange-advice-title" class="exchange-advice-dialog__title">${escape(unit.name)} × ${unit.count}</h1>
   <button type="button" class="exchange-advice-dialog__close" data-advice-close aria-label="${fr?'Fermer':'Close'}" autofocus>✕</button>
  </header>
  <section class="exchange-advice-dialog__summary">
   <span class="exchange-advice-dialog__verdict exchange-advice-dialog__verdict--${advice.verdict}">${verdictLabel}</span>
   <p class="exchange-advice-dialog__headline">${escape(advice.headline)}</p>
   ${advice.why?`<p class="exchange-advice-dialog__why">${escape(advice.why)}</p>`:''}
  </section>
  <div class="exchange-advice-dialog__body">
   <p>${fr?'Dégâts moyens sur trois tours, avant pertes et ripostes. Les effets conditionnels, le terrain et les sorts temporaires ne sont pas chiffrés.':'Average damage over three turns, before losses and retaliation. Conditional effects, terrain and temporary spells are not quantified.'}</p>
   <table class="exchange-advice-table">
    <thead>
     <tr>
      <th scope="col">${fr?'Critère':'Stat'}</th>
      <th scope="col" class="exchange-advice-table__col--candidate"><small>${fr?'Nouvelle':'Incoming'}</small><span>${escape(unit.name)} × ${unit.count}</span></th>
      ${hasTarget?`<th scope="col" class="exchange-advice-table__col--target"><small>${targetRole}</small><span>${escape(advice.targetUnit.name)} × ${advice.targetUnit.count}</span></th>`:''}
     </tr>
    </thead>
    <tbody>${tableRows}</tbody>
   </table>
   ${teamNotes?`<section class="exchange-advice-notes"><h2 class="exchange-advice-notes__title">${fr?'Compatibilité équipe':'Team synergy'}</h2><ul class="exchange-advice-notes__list">${teamNotes}</ul></section>`:''}
  </div>
  <footer class="exchange-advice-dialog__footer">
   ${select?`<button type="button" class="primary" data-advice-select>${escape(select.label)}</button>`:''}
   <button type="button" class="back-button" data-advice-close>${fr?'Fermer':'Close'}</button>
  </footer>
 `);
 // Light dismiss only for a gesture that starts once the dialog is open: the
 // native closedby="any" would also dismiss on the touch that opened it.
 let pressedOutside=false;
 const outside=event=>{const rect=dialog.getBoundingClientRect();return event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom;};
 dialog.addEventListener('pointerdown',event=>{pressedOutside=outside(event);});
 dialog.addEventListener('pointerup',event=>{if(pressedOutside&&outside(event))dialog.close();pressedOutside=false;});
 dialog.addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn)return;
  if(btn.hasAttribute('data-advice-close')){dialog.close('close');return;}
  if(btn.hasAttribute('data-advice-select')&&select){dialog.close('select');select.onSelect();}
 });
 dialog.addEventListener('close',()=>{dialog.returnValue='';dialog.remove();});
 container.append(dialog);
 dialog.showModal();
 return dialog;
}
