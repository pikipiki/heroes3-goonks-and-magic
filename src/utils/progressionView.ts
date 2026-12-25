import { plainGameText } from '../browser/game-text.mjs'
import type { ProgressionChoice } from '../browser/engine/progression-schema.mjs'
import type {
  CareerDescription,
  ProgressionServices,
} from '../browser/progression-choices.mjs'
import type { ProgressionScreenState } from '../browser/progression-session.mjs'
import type { Wording } from './gameText.types'
import type {
  FamilyView,
  OfferView,
  ProgressionView,
} from './progressionView.types'

const CAREER = 'commander-career'
const LINE = '\n'
const SEPARATOR = ' · '
const PRICE_SEPARATOR = 'or'

type Describe = ProgressionServices['describe']

function effectLines(
  { effects }: CareerDescription,
  { translate }: Wording,
): readonly string[] {
  if (!effects) {
    return []
  }

  const { modifiers, growing, unique } = effects

  return [
    translate('progression.profile') + SEPARATOR + modifiers,
    growing && translate('progression.improves') + SEPARATOR + growing,
    unique,
  ].filter((line) => line !== '')
}

function familiesOf(choices: readonly ProgressionChoice[]): FamilyView[] {
  const namesById = new Map<number, string>()

  for (const { familyId, familyName = '' } of choices) {
    if (familyId !== undefined) {
      namesById.set(familyId, familyName)
    }
  }

  const families = [...namesById]

  return families.map(([familyId, label]) => ({
    value: String(familyId),
    label,
  }))
}

function withoutFamily(label: string): string {
  return label.split(LINE).slice(1).join(LINE)
}

function offersOf(
  { dialog, family }: ProgressionScreenState,
  wording: Wording,
  describe: Describe,
): OfferView[] {
  const { language, translate } = wording

  return dialog.choices.flatMap((choice, index) => {
    const { familyId, label, icon = null, selected, selectable } = choice
    const career = describe(choice, language)

    if (familyId !== undefined && familyId !== family) {
      return []
    }

    return [
      {
        index,
        label: familyId === undefined ? career.name : withoutFamily(label),
        icon,
        effects: effectLines(career, wording),
        selected,
        disabled: !selectable,
        status: translate(
          selected ? 'progression.selected' : 'progression.choose',
        ),
      },
    ]
  })
}

function rulesOf(lines: readonly string[]): string {
  return plainGameText(
    lines.filter((line) => line !== PRICE_SEPARATOR).join(LINE),
  )
}

export function progressionView(
  screen: ProgressionScreenState,
  wording: Wording,
  describe: Describe,
): ProgressionView {
  const { dialog, family, requested, confirming } = screen
  const { progression, title, visitedObject, lines, choices } = dialog
  const { language, translate } = wording
  const isCareer = progression === CAREER
  const chosen = choices.find(({ selected }) => selected)
  const chosenName = chosen
    ? describe(chosen, language).name
    : translate('progression.none')

  const prompt = isCareer ? translate('progression.careerPrompt') : null
  const rules = rulesOf(lines)
  const offers = offersOf(screen, wording, describe)
  const summary =
    requested === null ? chosenName : translate('progression.waiting')
  const confirmLabel = translate(
    isCareer ? 'progression.confirmCareer' : 'progression.buy',
  )
  const confirmDisabled =
    requested !== null ||
    confirming ||
    !chosen ||
    (chosen.familyId !== undefined && chosen.familyId !== family)
  const leaveLabel = isCareer ? null : translate('progression.leave')

  const shownTitle = isCareer
    ? translate('progression.career')
    : visitedObject || title
  const familyChoices = familiesOf(choices)
  const chosenFamily = String(family ?? '')

  return {
    title: shownTitle,
    prompt,
    rules,
    families: familyChoices,
    family: chosenFamily,
    offers,
    summary,
    confirmLabel,
    confirmDisabled,
    leaveLabel,
  }
}
