import type {
  SetupHeroSelectOption,
  SetupHeroPlayer,
} from '../setup-hero.types'

export type PlayerSetupProps = {
  players: SetupHeroPlayer[]
  factions: SetupHeroSelectOption[]
  teams: SetupHeroSelectOption[]
  onChange?: (
    id: string,
    patch: { faction?: string; team?: string; control?: string },
  ) => void
  readOnly?: boolean
}
