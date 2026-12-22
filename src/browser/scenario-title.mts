export interface NamedScenario {
  readonly name?: string | undefined
}

export interface SavedGame {
  readonly name?: string
  readonly scenario?: string
}

const cyrillicDecoder = new TextDecoder('windows-1251')

export function scenarioTitle(title = ''): string {
  if (/[\u0400-\u04ff]/.test(title) || !/[\u00c0-\u00ff]{5}/.test(title))
    return title
  return title.replace(/[\u00c0-\u00ff]+/g, (word) =>
    cyrillicDecoder.decode(
      Uint8Array.from(word, (letter) => letter.charCodeAt(0)),
    ),
  )
}

const hiddenGoonkScenarios = new Set<string | undefined>([
  '000 - Château Goonk',
  'Goonks',
  'Goonks Online',
])

export function isVisibleScenario(map: NamedScenario): boolean {
  return !hiddenGoonkScenarios.has(map.name)
}

export function savedGameTitle(save: SavedGame | null | undefined): string {
  return save?.scenario
    ? `${scenarioTitle(save.scenario)} · ${save.name}`
    : save?.name || ''
}
