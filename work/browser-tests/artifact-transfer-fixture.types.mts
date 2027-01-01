export type ArtifactOutcome = 'confirmed' | 'refused'

export interface ExchangeBridge {
  readonly requests: readonly unknown[]
  readonly errors: readonly string[]
  acknowledge(result: ArtifactOutcome): void
}

interface ArtifactSlot {
  slot: number
  backpack: boolean
  id?: number
  icon?: number
  name?: string
  destinations?: number[]
}

export interface ExchangeHero {
  id: number
  name: string
  owned: boolean
  army: {
    needsLastStack: boolean
    slots: { id?: number; name?: string; count: number }[]
  }
  slots: ArtifactSlot[]
}

export interface ExchangeState {
  mode: 'hero-exchange'
  turn: boolean
  heroExchange: { heroes: ExchangeHero[] }
}

export type ExchangeSnapshots = Record<
  'initial' | ArtifactOutcome,
  ExchangeState
>
