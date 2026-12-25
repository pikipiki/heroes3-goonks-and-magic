import type { HostTranslate } from './hosted-match-answer.mjs'
import { elementIn } from './hosted-match-form.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'

export type CodeKind = 'invite' | 'personal'

const fieldMarkup =
  '<label><span></span><input type="password" data-hosted-seat-code autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"></label><div class="hosted-match-actions"><button type="button"></button><button type="button"></button></div><p role="status"></p>'
const kindsMarkup =
  '<button type="button" data-code-kind="invite"></button><button type="button" data-code-kind="personal"></button>'

function createCodeKinds(translate: HostTranslate) {
  const kinds = document.createElement('div')
  kinds.className = 'hosted-match-actions hosted-code-kinds'
  kinds.setAttribute('role', 'group')
  kinds.setAttribute('aria-label', translate('Code type', 'Type de code'))
  renderMarkup(kinds, kindsMarkup)
  const buttons = [...kinds.querySelectorAll('button')]
  for (const button of buttons) button.dataset.nativeClick = ''

  elementIn(kinds, '[data-code-kind=invite]').textContent = 'Invitation'
  elementIn(kinds, '[data-code-kind=personal]').textContent = translate(
    'My personal code',
    'Mon code personnel',
  )

  return { kinds, buttons }
}

export function createJoinField(translate: HostTranslate) {
  const field = document.createElement('section')
  field.id = 'hosted-join-panel'
  field.className = 'hosted-match-settings'
  renderMarkup(field, fieldMarkup)
  const input = elementIn<HTMLInputElement>(field, 'input')
  const [first, second] = field.querySelectorAll('button')
  const join = required(first, 'hosted join button')
  const alerts = required(second, 'hosted alerts button')
  join.dataset.nativeClick = alerts.dataset.nativeClick = ''
  join.dataset.hostedPlay = ''
  const status = elementIn(field, '[role=status]')
  const { kinds, buttons } = createCodeKinds(translate)
  const help = document.createElement('p')
  field.prepend(kinds)
  elementIn(field, 'label').after(help)
  const label = elementIn(field, 'label span')
  input.placeholder = translate(
    'Paste or enter your code',
    'Colle ou saisis ton code',
  )
  label.textContent = translate(
    'Invitation or personal code',
    'Code d’invitation ou code personnel',
  )
  join.textContent = translate('Join match', 'Rejoindre la partie')

  function describe(kind: CodeKind) {
    const invited = kind === 'invite'
    label.textContent = invited
      ? translate('Invitation code', 'Code d’invitation')
      : translate('Personal resume code', 'Code personnel de reprise')
    const type = invited ? 'text' : 'password'
    if (input.type !== type) input.type = type

    input.placeholder = invited
      ? 'XXXX'
      : translate('Paste your personal code', 'Colle ton code personnel')
    help.textContent = invited
      ? translate(
          'The four letters from the host give you a free seat.',
          'Les quatre lettres fournies par l’hôte te donnent une place libre.',
        )
      : translate(
          'Resume your seat on another device using the code you copied.',
          'Retrouve ta place depuis un autre appareil avec le code que tu as copié.',
        )
    join.textContent = invited
      ? translate('Join game', 'Rejoindre la partie')
      : translate('Resume my seat', 'Reprendre ma place')
  }

  return { field, input, join, alerts, status, kinds: buttons, describe }
}

export type JoinField = ReturnType<typeof createJoinField>
