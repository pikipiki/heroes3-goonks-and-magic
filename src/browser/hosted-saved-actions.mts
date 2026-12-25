import { createHostedCodeCopy } from './hosted-code-copy.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'
import { elementIn } from './hosted-match-form.mjs'
import { createAccordion, createUIElement } from './ui/material-components.mjs'

function createSection(parent: Element, summary: string) {
  const accordion = createAccordion({
    parent,
    className: 'hosted-game-options',
    markup: `<summary>${summary}</summary>`,
  })

  return elementIn(accordion, '[data-ui-accordion-content]')
}

function createButton(label: string) {
  const button = createUIElement('button')
  button.type = 'button'
  button.textContent = label

  return button
}

function createAlerts(
  content: Element,
  alerts: HTMLButtonElement,
  translate: HostTranslate,
) {
  const label = translate('Turn alerts', 'Alertes de tour')
  alerts.textContent = label
  const status = document.createElement('p')
  status.id = 'hosted-turn-alerts-status'
  status.setAttribute('role', 'status')
  const indicator = document.createElement('strong')
  indicator.className = 'hosted-alert-indicator'
  status.append(`${label} · `, indicator)
  const help = document.createElement('p')
  help.id = 'hosted-turn-alerts-help'
  alerts.setAttribute('aria-describedby', `${status.id} ${help.id}`)
  content.append(alerts, status, help)

  return { button: alerts, status, indicator, help }
}

function createManagement(parent: Element, translate: HostTranslate) {
  const content = createSection(
    parent,
    translate('Manage this game', 'Gérer cette partie'),
  )
  const remove = createButton(
    translate('Delete game from server', 'Supprimer la partie du serveur'),
  )
  remove.dataset.nativeClick = ''
  remove.className = 'hosted-delete'
  const removeHelp = document.createElement('p')
  const forget = createButton(
    translate('Remove from this device', 'Retirer de cet appareil'),
  )
  const codeHelp = document.createElement('p')
  codeHelp.id = 'hosted-saved-code-help'
  codeHelp.textContent = translate(
    'Your personal code lets you recover this game after removing this shortcut.',
    'Ton code personnel permet de retrouver la partie après avoir retiré ce raccourci.',
  )
  forget.setAttribute('aria-describedby', codeHelp.id)
  content.append(remove, removeHelp, forget, codeHelp)

  return { remove, removeHelp, forget }
}

export function createSavedActions(
  alertsButton: HTMLButtonElement,
  french: boolean,
  translate: HostTranslate,
) {
  const panel = document.createElement('section')
  panel.id = 'hosted-saved-panel'
  panel.className = 'hosted-match-settings'
  const actions = document.createElement('div')
  actions.className = 'hosted-match-actions hosted-saved-actions'
  const personalCode = createHostedCodeCopy(french)
  const extras = createSection(
    actions,
    translate('Personal code and alerts', 'Code personnel et alertes'),
  )
  extras.append(personalCode.element)
  const management = createManagement(actions, translate)
  const resume = createButton(translate('Resume match', 'Reprendre la partie'))
  resume.className = 'primary'
  const title = document.createElement('h3')
  const occupancy = document.createElement('p')
  actions.prepend(title, occupancy, resume)
  const alerts = createAlerts(extras, alertsButton, translate)

  return {
    panel,
    actions,
    personalCode,
    resume,
    title,
    occupancy,
    alerts,
    ...management,
  }
}

export type SavedActions = ReturnType<typeof createSavedActions>
