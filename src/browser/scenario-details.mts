export interface MapSize {
  readonly width?: number | undefined
  readonly height?: number | undefined
}

export interface ScenarioSeats extends MapSize {
  readonly players?: number | undefined
  readonly castleChoices?: number | undefined
  readonly humanSeats?: number | undefined
  readonly humans?: number | undefined
}

const mapSizes = new Map([
  [36, 'S'],
  [72, 'M'],
  [108, 'L'],
  [144, 'XL'],
  [180, 'H'],
  [216, 'XH'],
  [252, 'G'],
])

export function scenarioSize({ width = NaN, height = NaN }: MapSize): string {
  if (!(width > 0 && height > 0)) return ''

  return (width === height && mapSizes.get(width)) || `${width} × ${height}`
}

export function playerBreakdown(
  humans: number,
  computers: number,
  french: boolean,
): string {
  return french
    ? `${humans} humain${humans === 1 ? '' : 's'} · ${computers} ordinateur${computers === 1 ? '' : 's'}`
    : `${humans} human${humans === 1 ? '' : 's'} · ${computers} computer${computers === 1 ? '' : 's'}`
}

function factionChoice(
  castleChoices: number | undefined,
  humanSeats: number | undefined,
  french: boolean,
): string {
  if (castleChoices === 0) return french ? 'Faction imposée' : 'Fixed faction'

  const choice = french ? 'Faction au choix' : 'Faction choice'

  return castleChoices === humanSeats
    ? choice
    : `${choice} (${castleChoices}/${humanSeats})`
}

export function scenarioDetails(
  {
    width,
    height,
    players = NaN,
    castleChoices,
    humanSeats,
    humans = NaN,
  }: ScenarioSeats,
  french: boolean,
): string {
  const details: string[] = []
  const size = scenarioSize({ width, height })
  if (size) details.push(size)

  if (players > 0) {
    const player = french ? 'joueur' : 'player'
    details.push(`${players} ${player}${players === 1 ? '' : 's'}`)
  }

  if (Number.isInteger(humans) && players >= humans)
    details.push(playerBreakdown(humans, players - humans, french))

  if (Number.isInteger(castleChoices))
    details.push(factionChoice(castleChoices, humanSeats, french))

  return details.join(' · ')
}
