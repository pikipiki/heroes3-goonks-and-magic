import { getLanguage } from './locale-state.mjs'

interface NamedItem {
  readonly name?: string
}

interface SavedGame extends NamedItem {
  readonly scenario?: string
}

interface SelectionKind {
  readonly mode?: string
  readonly customMap?: boolean
}

interface SelectionTitle {
  readonly scenario: string
  readonly detail: string
}

const cyrillicDecoder = new TextDecoder('windows-1251')
const hiddenGoonkScenarios: readonly unknown[] = [
  '000 - Château Goonk',
  'Goonks',
  'Goonks Online',
]

export function scenarioTitle(title = '') {
  if (/[\u0400-\u04ff]/.test(title) || !/[\u00c0-\u00ff]{5}/.test(title))
    return title

  return title.replace(/[\u00c0-\u00ff]+/g, (word) =>
    cyrillicDecoder.decode(
      Uint8Array.from(word, (letter) => letter.charCodeAt(0)),
    ),
  )
}

export function isVisibleScenario(map: NamedItem) {
  return !hiddenGoonkScenarios.includes(map.name)
}

export function savedGameTitle(save?: SavedGame | null) {
  const automatic = save?.name === 'Autosave' && getLanguage() === 'fr'
  const name = automatic ? 'Sauvegarde automatique' : save?.name

  return save?.scenario
    ? `${scenarioTitle(save.scenario)} · ${name}`
    : name || ''
}

export function selectionTitle(
  { mode, customMap }: SelectionKind,
  item?: SavedGame | null,
  fallback = '',
): SelectionTitle {
  if (customMap) return { scenario: '', detail: fallback }

  if (mode === 'load')
    return { scenario: savedGameTitle(item ?? { name: fallback }), detail: '' }

  return { scenario: scenarioTitle(item?.name ?? fallback), detail: '' }
}

export function writeSelectionTitle(
  node: Element,
  { scenario, detail }: SelectionTitle,
  suffix = '',
) {
  const name = document.createElement('bdi')
  name.setAttribute('translate', 'no')
  name.textContent = scenario
  node.replaceChildren(...(scenario ? [name] : []), detail + suffix)
}
