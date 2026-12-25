export type CheatName =
  | 'resources'
  | 'movement'
  | 'reveal'
  | 'spells'
  | 'build'
  | 'level'
  | 'luck'
  | 'morale'

export type CheatObstacle = 'notReady' | 'disabled' | 'needsHero' | 'needsTown'

export interface CheatCode {
  readonly id: number
  readonly name: CheatName
  readonly title: string
  readonly code: string
  readonly description: string
  readonly target: 'player' | 'hero' | 'town'
}

export interface CheatState {
  readonly cheatReady?: boolean
  readonly cheatsAllowed?: boolean
  readonly heroName?: string
  readonly townName?: string
  readonly selectedTownName?: string
}

export const cheatCodes: readonly CheatCode[] = [
  {
    id: 0,
    name: 'resources',
    title: 'Or et ressources',
    code: 'vcmiresources 100',
    description: 'Ajoute 100 000 pièces d’or et 100 de chaque ressource.',
    target: 'player',
  },
  {
    id: 1,
    name: 'movement',
    title: 'Déplacements illimités',
    code: 'vcmimove',
    description: 'Le héros sélectionné peut se déplacer sans limite.',
    target: 'hero',
  },
  {
    id: 2,
    name: 'reveal',
    title: 'Révéler la carte',
    code: 'vcmimap',
    description: 'Dévoile la carte pour ton joueur.',
    target: 'player',
  },
  {
    id: 3,
    name: 'spells',
    title: 'Tous les sorts',
    code: 'vcmispells',
    description:
      'Donne au héros le livre de sorts, tous les sorts et 999 points de magie.',
    target: 'hero',
  },
  {
    id: 4,
    name: 'build',
    title: 'Tout construire dans la ville',
    code: 'vcmibuild',
    description: 'Construit les bâtiments de la ville ouverte ou sélectionnée.',
    target: 'town',
  },
  {
    id: 5,
    name: 'level',
    title: 'Gagner un niveau',
    code: 'vcmilevel 1',
    description: 'Fait monter le héros sélectionné d’un niveau.',
    target: 'hero',
  },
  {
    id: 6,
    name: 'luck',
    title: 'Chance maximale',
    code: 'vcmiluck',
    description: 'Augmente la chance du héros sélectionné.',
    target: 'hero',
  },
  {
    id: 7,
    name: 'morale',
    title: 'Moral maximal',
    code: 'vcmimorale',
    description: 'Augmente le moral du héros sélectionné.',
    target: 'hero',
  },
]

export function unavailableReason(
  cheat: Pick<CheatCode, 'target'>,
  state: CheatState = {},
): string {
  if (!state.cheatReady)
    return 'Disponible pendant ton tour, sur la carte ou dans une ville.'

  if (!state.cheatsAllowed)
    return 'Les codes sont désactivés dans cette partie.'

  if (cheat.target === 'hero' && !state.heroName) return 'Sélectionne un héros.'

  if (cheat.target === 'town' && !state.townName && !state.selectedTownName)
    return 'Ouvre ou sélectionne une ville.'

  return ''
}

export function cheatObstacle(
  { target }: Pick<CheatCode, 'target'>,
  state: CheatState,
): CheatObstacle | null {
  if (!state.cheatReady) {
    return 'notReady'
  }

  if (!state.cheatsAllowed) {
    return 'disabled'
  }

  if (target === 'hero' && !state.heroName) {
    return 'needsHero'
  }

  if (target === 'town' && !state.townName && !state.selectedTownName) {
    return 'needsTown'
  }

  return null
}
