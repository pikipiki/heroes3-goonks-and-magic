import { base } from './matrix-models.mts'

import type { MatrixCase, MatrixState } from './material-screen-cases.types.mts'

export function stateFor(entry: undefined): never
export function stateFor(entry: MatrixCase | undefined): MatrixState
export function stateFor(entry: MatrixCase | undefined): MatrixState {
  if (entry === undefined) {
    throw new TypeError('Missing matrix screen')
  }

  const state = entry[1]

  return { ...base, ...state }
}

export function selectMatrixCases(
  screens: MatrixCase[],
  suites: Readonly<Record<string, readonly MatrixCase[]>>,
  format?: string,
  selection?: string,
): MatrixCase[] {
  const requested = selection?.split(',')
  let cases = screens

  if (format === 'desktop') {
    const home = { mode: 'menu', day: 0 }

    cases = [['hosted-home', home, '#game-menu-toggle']]
  } else if (requested) {
    const supplemental = Object.values(suites).flat()

    cases = [...screens, ...supplemental]
  }

  if (!selection || !requested) {
    return cases
  }

  return cases.filter(([screen]) => requested.includes(screen))
}
