import { closestTarget } from './closest-target.mjs'
import { escapeUI, renderMarkup } from './ui/material-components.mjs'
const infoIcon =
  '<svg class="exchange-advice-trigger__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="7.5" r="1.4" fill="currentColor"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
export function adviceTriggerMarkup({
  unit,
  advice,
  attrs = '',
  extraClass = '',
}) {
  return `<button type="button" class="exchange-advice-trigger${extraClass ? ` ${extraClass}` : ''}" ${attrs} data-verdict="${advice.verdict}" aria-label="${escapeUI(`${unit.name} : ${advice.headline}`)}" title="${escapeUI(advice.headline)}">${infoIcon}</button>`
}
function verdictText({ verdict }, french) {
  if (verdict === 'recommended') return french ? '✓ Conseillé' : '✓ Recommended'
  if (verdict === 'neutral') return french ? '≈ Mitigé' : '≈ Mixed'
  return french ? '✕ Déconseillé' : '✕ Not recommended'
}
function targetRole({ action }, french) {
  if (action === 'merge') return french ? 'Votre pile' : 'Your stack'
  if (action === 'add') return french ? 'Votre plus faible' : 'Your weakest'
  return french ? 'À remplacer' : 'Replace'
}
function noteMarkup({ kind, text }) {
  const cautiousSymbol = kind === 'warn' ? '⚠' : '•'
  const symbol = kind === 'good' ? '✓' : cautiousSymbol
  return `<li class="exchange-advice-notes__item exchange-advice-notes__item--${kind}"><span aria-hidden="true">${symbol}</span><span>${escapeUI(text)}</span></li>`
}
function tableMarkup(unit, advice, french) {
  const { targetUnit } = advice
  const rows = (advice.comparison || []).map(
    (row) => `
  <tr class="${row.highlight ? 'exchange-advice-table__row--score' : ''}">
   <th scope="row">${escapeUI(row.label)}</th>
   <td class="exchange-advice-table__val exchange-advice-table__val--${row.diff}">${escapeUI(row.candidateDisplay)}</td>
   ${targetUnit ? `<td class="exchange-advice-table__val exchange-advice-table__val--target">${escapeUI(row.targetDisplay)}</td>` : ''}
  </tr>`,
  )
  return `<table class="exchange-advice-table">
    <thead>
     <tr>
      <th scope="col">${french ? 'Critère' : 'Stat'}</th>
      <th scope="col" class="exchange-advice-table__col--candidate"><small>${french ? 'Nouvelle' : 'Incoming'}</small><span>${escapeUI(unit.name)} × ${unit.count}</span></th>
      ${targetUnit ? `<th scope="col" class="exchange-advice-table__col--target"><small>${targetRole(advice, french)}</small><span>${escapeUI(targetUnit.name)} × ${targetUnit.count}</span></th>` : ''}
     </tr>
    </thead>
    <tbody>${rows.join('')}</tbody>
   </table>`
}
function dialogMarkup({ unit, advice, fr: french, select }) {
  const notes = (advice.teamNotes || []).map(noteMarkup).join('')
  return `
  <header class="exchange-advice-dialog__header">
   <h1 id="exchange-advice-title" class="exchange-advice-dialog__title">${escapeUI(unit.name)} × ${unit.count}</h1>
   <button type="button" class="exchange-advice-dialog__close" data-advice-close aria-label="${french ? 'Fermer' : 'Close'}" autofocus>✕</button>
  </header>
  <section class="exchange-advice-dialog__summary">
   <span class="exchange-advice-dialog__verdict exchange-advice-dialog__verdict--${advice.verdict}">${verdictText(advice, french)}</span>
   <p class="exchange-advice-dialog__headline">${escapeUI(advice.headline)}</p>
   ${advice.why ? `<p class="exchange-advice-dialog__why">${escapeUI(advice.why)}</p>` : ''}
  </section>
  <div class="exchange-advice-dialog__body">
   <p>${french ? 'Dégâts moyens sur trois tours, avant pertes et ripostes. Les effets conditionnels, le terrain et les sorts temporaires ne sont pas chiffrés.' : 'Average damage over three turns, before losses and retaliation. Conditional effects, terrain and temporary spells are not quantified.'}</p>
   ${tableMarkup(unit, advice, french)}
   ${notes ? `<section class="exchange-advice-notes"><h2 class="exchange-advice-notes__title">${french ? 'Compatibilité équipe' : 'Team synergy'}</h2><ul class="exchange-advice-notes__list">${notes}</ul></section>` : ''}
  </div>
  ${
    select
      ? `<footer class="exchange-advice-dialog__footer">
   <button type="button" class="primary" data-advice-select>${escapeUI(select.label)}</button>
  </footer>`
      : ''
  }
 `
}
function dismissOutside(dialog) {
  let pressedOutside = false
  const outside = ({ clientX, clientY }) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    return (
      clientX < left || clientX > right || clientY < top || clientY > bottom
    )
  }
  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = outside(event)
  })
  dialog.addEventListener('pointerup', (event) => {
    if (pressedOutside && outside(event)) dialog.close()
    pressedOutside = false
  })
}
export function openCreatureAdviceDialog(options) {
  const { container, select, belowTop = false } = options
  container.querySelector('dialog.exchange-advice-dialog')?.remove()
  const dialog = document.createElement('dialog')
  dialog.className = `exchange-advice-dialog${belowTop ? ' exchange-advice-dialog--below-top' : ''} MuiDialog-paper`
  dialog.setAttribute('aria-labelledby', 'exchange-advice-title')
  renderMarkup(dialog, dialogMarkup(options))
  dismissOutside(dialog)
  dialog.addEventListener('click', (event) => {
    const button = closestTarget(event, 'button')
    if (!button) return
    if (button.hasAttribute('data-advice-close')) dialog.close('close')
    else if (button.hasAttribute('data-advice-select') && select) {
      dialog.close('select')
      select.onSelect()
    }
  })
  dialog.addEventListener('close', () => {
    dialog.returnValue = ''
    dialog.remove()
  })
  container.append(dialog)
  dialog.showModal()
  return dialog
}
