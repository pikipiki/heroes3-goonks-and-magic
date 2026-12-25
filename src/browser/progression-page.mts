import {
  careerEffectsMarkup,
  type CareerEffects,
} from './advanced-classes-details.mjs'
import {
  careerChoiceName,
  commanderCareerCopy,
} from './advanced-classes-locales.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage, translate } from './i18n.mjs'
import { required } from './required-value.mjs'
import {
  escapeUI,
  renderMarkup,
  screenHeaderMarkup,
  uiText,
  useScreenComponents,
} from './ui/material-components.mjs'

interface ProgressionChoice {
  readonly label: string
  readonly familyId?: number | null
  readonly familyName?: string
  readonly icon?: number | null
  readonly career?: CareerEffects
  readonly selected?: boolean
  readonly selectable?: boolean
}

export interface ProgressionData {
  readonly queryId: number
  readonly progression: string
  readonly title?: string
  readonly visitedObject?: string
  readonly lines?: readonly string[]
  readonly choices: readonly ProgressionChoice[]
}

interface ProgressionView {
  readonly data: ProgressionData
  readonly family: number | null
  readonly requested: number | null
}

export const careerKind = 'commander-career'

const isFrench = () => getLanguage() === 'fr'

const isFamily = (family: number | null | undefined): family is number =>
  Number.isInteger(family)

export const selectedIndex = ({ choices }: ProgressionData) =>
  choices.findIndex((choice) => choice.selected)

const elementIn = <Kind extends HTMLElement>(
  panel: Element,
  selector: string,
) => required(panel.querySelector<Kind>(selector), `progression ${selector}`)

function familyMarkup(choices: readonly ProgressionChoice[]) {
  const families = new Map<number, string | undefined>()
  for (const { familyId, familyName } of choices)
    if (isFamily(familyId)) families.set(familyId, familyName)

  if (!families.size) return ''

  const options = [...families].map(
    ([familyId, name]) =>
      `<option value="${familyId}">${escapeUI(name)}</option>`,
  )

  return `<label class="progression-family">${uiText('Goonk family', 'Famille de Goonks')}<select data-progression-family>${options.join('')}</select></label>`
}

function shellTexts(data: ProgressionData) {
  if (data.progression === careerKind) {
    const copy = commanderCareerCopy(isFrench())

    return {
      title: copy.title,
      introduction: `<p>${escapeUI(copy.prompt)}</p>`,
      confirm: uiText('Confirm specialization', 'Valider la spécialisation'),
      cancel: '',
      closeAttributes: 'data-progression-cancel',
    }
  }

  const lines = (data.lines || []).filter((line) => line !== 'or')
  const rules = plainGameText(lines.join('\n'))

  return {
    title: data.visitedObject || data.title,
    introduction: `<details class="progression-rules"><summary>${uiText('Rules and price', 'Règles et coût')}</summary><p>${escapeUI(rules)}</p></details>`,
    confirm: uiText('Confirm purchase', 'Confirmer l’achat'),
    cancel: `<button type="button" data-progression-cancel>${uiText('Leave without paying', 'Repartir sans payer')}</button>`,
    closeAttributes: '',
  }
}

export function buildShell(panel: HTMLElement, data: ProgressionData) {
  const { title, introduction, confirm, cancel, closeAttributes } =
    shellTexts(data)
  const header = screenHeaderMarkup({
    title,
    titleId: 'progression-title',
    closeAttributes,
  })
  panel.dataset['progressionKind'] = data.progression
  renderMarkup(
    panel,
    `${header}<div class="progression-scroll">${introduction}${familyMarkup(data.choices)}<div class="progression-offers"></div></div><footer><p class="progression-summary" aria-live="polite"></p><button type="button" class="primary" data-progression-confirm>${confirm}</button>${cancel}</footer>`,
  )
  if (data.progression === careerKind) panel.setAttribute('translate', 'no')
  else panel.removeAttribute('translate')
}

function offerMarkup(
  choice: ProgressionChoice,
  index: number,
  family: number | null,
) {
  const { familyId, icon, career } = choice
  const inFamily = isFamily(familyId)
  if (inFamily && familyId !== family) return ''

  const label = inFamily
    ? choice.label.split('\n').slice(1).join('\n')
    : careerChoiceName(choice, isFrench())
  const canvas = Number.isInteger(icon)
    ? `<canvas width="64" height="64" data-progression-icon="${icon}" aria-hidden="true"></canvas>`
    : ''

  return `<button type="button" data-progression-choice="${index}" class="progression-offer">${canvas}<span>${escapeUI(label)}</span>${careerEffectsMarkup(career, isFrench())}<strong class="progression-choice-status"></strong></button>`
}

export function renderOffers(
  panel: Element,
  choices: readonly ProgressionChoice[],
  family: number | null,
) {
  const offers = choices.map((choice, index) =>
    offerMarkup(choice, index, family),
  )
  renderMarkup(elementIn(panel, '.progression-offers'), offers.join(''))
}

function writeText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text
}

function patchOffers(panel: Element, choices: readonly ProgressionChoice[]) {
  for (const button of panel.querySelectorAll<HTMLButtonElement>(
    '[data-progression-choice]',
  )) {
    const index = Number(button.dataset['progressionChoice'])
    const option = required(choices[index], 'progression choice')
    button.disabled = !option.selectable
    button.setAttribute('aria-pressed', String(Boolean(option.selected)))
    writeText(
      elementIn(button, '.progression-choice-status'),
      option.selected
        ? uiText('✓ Selected', '✓ Sélectionnée')
        : uiText('Choose', 'Choisir'),
    )
  }
}

function summaryText(
  { data, requested }: ProgressionView,
  choice: ProgressionChoice | undefined,
) {
  if (requested !== null) return uiText('Selecting…', 'Sélection…')

  const name =
    choice &&
    (data.progression === careerKind
      ? careerChoiceName(choice, isFrench())
      : translate(choice.label))

  return name || uiText('Choose an improvement.', 'Choisis une amélioration.')
}

export function patchPanel(panel: Element, view: ProgressionView) {
  const { data, family, requested } = view
  const choice = data.choices[selectedIndex(data)]
  const field = panel.querySelector<HTMLSelectElement>(
    '[data-progression-family]',
  )
  if (field && document.activeElement !== field) field.value = String(family)

  patchOffers(panel, data.choices)
  writeText(elementIn(panel, '.progression-summary'), summaryText(view, choice))
  elementIn<HTMLButtonElement>(panel, '[data-progression-confirm]').disabled =
    requested !== null ||
    !choice ||
    (isFamily(choice.familyId) && choice.familyId !== family)
}

export function mountPanel(
  root: Element,
  handleChange: (event: Event) => void,
  handleClick: (event: Event) => void,
) {
  const panel = document.createElement('section')
  panel.className = 'progression-page progression-choices'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'progression-title')
  panel.addEventListener('change', handleChange)
  panel.addEventListener('click', handleClick)
  root.append(panel)
  useScreenComponents(panel)

  return panel
}

export function structureOf({ progression, choices }: ProgressionData) {
  const offers = choices.map(
    ({ label, familyId, familyName, icon, career }) => [
      label,
      familyId,
      familyName,
      icon,
      career,
    ],
  )

  return JSON.stringify([getLanguage(), progression, offers])
}
