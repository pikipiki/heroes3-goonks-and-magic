import { getLanguage } from './locale-state.mjs'
const cyrillicDecoder = new TextDecoder('windows-1251')
const hiddenGoonkScenarios = ['000 - Château Goonk', 'Goonks', 'Goonks Online']
export function scenarioTitle(title = '') {
  if (/[\u0400-\u04ff]/.test(title) || !/[\u00c0-\u00ff]{5}/.test(title))
    return title
  return title.replace(/[\u00c0-\u00ff]+/g, (word) =>
    cyrillicDecoder.decode(
      Uint8Array.from(word, (letter) => letter.charCodeAt(0)),
    ),
  )
}
export function isVisibleScenario(map) {
  return !hiddenGoonkScenarios.includes(map.name)
}
export function savedGameTitle(save) {
  const automatic = save?.name === 'Autosave' && getLanguage() === 'fr'
  const name = automatic ? 'Sauvegarde automatique' : save?.name
  return save?.scenario
    ? `${scenarioTitle(save.scenario)} · ${name}`
    : name || ''
}
export function selectionTitle({ mode, customMap }, item, fallback = '') {
  if (customMap) return { scenario: '', detail: fallback }
  if (mode === 'load')
    return { scenario: savedGameTitle(item ?? { name: fallback }), detail: '' }
  return { scenario: scenarioTitle(item?.name ?? fallback), detail: '' }
}
export function writeSelectionTitle(node, { scenario, detail }, suffix = '') {
  const name = document.createElement('bdi')
  name.setAttribute('translate', 'no')
  name.textContent = scenario
  node.replaceChildren(...(scenario ? [name] : []), detail + suffix)
}
