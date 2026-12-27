import { createRandom, inEachLanguage } from '../inputs.mjs'
import { drawBattle } from '../battle-inputs.mjs'

const LEGACY_HELP = /<p class="battle-inspection-help">(.*?)<\/p>/su
const LEGACY_GROUP =
  /<section class="battle-inspection-group"><h3>(.*?)<\/h3><div class="battle-inspection-roster">(.*?)<\/div><\/section>/gsu
const LEGACY_ENTRY =
  /<button type="button" data-inspect-stack="([^"]*)" (disabled)?>(.*?)<strong>(.*?)<\/strong><span>(.*?)<\/span><small>(.*?)<\/small><\/button>/gsu
const LEGACY_PORTRAIT = /<img data-unit="([^"]*)">/u
const LEGACY_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
}

function decodeLegacyText(text) {
  return text.replace(
    /&(amp|lt|gt|quot|#39);/gu,
    (entity) => LEGACY_ENTITIES[entity],
  )
}

function describeLegacyEntry(match) {
  const [, stackId, disabled, portrait, escapedName, summary, inspectLabel] =
    match
  const portraitSource = portrait.match(LEGACY_PORTRAIT)?.[1]
  const name = decodeLegacyText(escapedName)

  return {
    stackId,
    disabled: Boolean(disabled),
    portraitSource,
    name,
    summary,
    inspectLabel,
  }
}

function describeLegacyGroup(match) {
  const [, title, roster] = match
  const entries = Array.from(roster.matchAll(LEGACY_ENTRY), describeLegacyEntry)

  return { title, entries }
}

function describeLegacySheet(markup) {
  const helpText = markup.match(LEGACY_HELP)?.[1]
  const groups = Array.from(markup.matchAll(LEGACY_GROUP), describeLegacyGroup)

  return { helpText, groups }
}

function describeCurrentSheet(view) {
  const { helpText, canInspect, inspectLabel } = view
  const disabled = !canInspect
  const groups = view.groups.map(({ title, entries }) => ({
    title,
    entries: entries.map(({ stackId, name, summary, artwork }) => ({
      stackId: String(stackId),
      disabled,
      portraitSource: artwork.kind === 'image' ? artwork.source : undefined,
      name,
      summary,
      inspectLabel,
    })),
  }))

  return { helpText, groups }
}

function portraitSource({ stackId }) {
  return String(stackId)
}

function legacyPortrait({ stackId }) {
  return '<img data-unit="' + stackId + '">'
}

export function projectModule(module) {
  const {
    canInspectBattle,
    inspectionUnits,
    battleInspectionMarkup,
    describeBattleInspection,
    ...otherExports
  } = module

  function inspectionView(state, withPortrait) {
    if (describeBattleInspection) {
      const source = withPortrait ? portraitSource : undefined
      return describeCurrentSheet(describeBattleInspection(state, source))
    }

    const portrait = withPortrait ? legacyPortrait : undefined
    return describeLegacySheet(battleInspectionMarkup(state, portrait))
  }

  return { ...otherExports, canInspectBattle, inspectionUnits, inspectionView }
}

export default function* battleInspectionCases() {
  const random = createRandom(33)
  for (let index = 0; index < 10000; index++) {
    const state = drawBattle(random)
    const withPortrait = random.pick([false, true])
    yield [
      `inspection ${index}`,
      inEachLanguage((module) => [
        module.canInspectBattle(state),
        module
          .inspectionUnits(state)
          .map((unit) => state.battleUnits.indexOf(unit)),
        module.inspectionView(state, withPortrait),
      ]),
    ]
  }
}
