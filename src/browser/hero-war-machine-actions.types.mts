import type { HeroSession } from './hero-sheet-data.mjs'

export interface HeroWarMachineActionOptions {
  readonly session: HeroSession
  readonly command: (action: number, ...values: number[]) => void
}

export interface HeroWarMachineActions {
  readonly changeParticipation: (artifact: number, active: boolean) => void
  readonly requestDestruction: (artifact: number) => void
}
