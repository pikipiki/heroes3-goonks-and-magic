export interface Troop {
  readonly id: number
  readonly name?: string
  readonly count: number
  readonly canDismiss?: boolean | null
}

export interface Army {
  readonly id: number
  readonly name?: string
  readonly needsLastStack?: boolean
  readonly slots?: readonly (Troop | null | undefined)[]
}

export interface TroopActionState {
  readonly mode?: string
  readonly turn?: boolean
  readonly heroWindow?: { readonly owned?: boolean } | null
  readonly armies?: readonly Army[]
  readonly troopDeployment?: {
    readonly heroId: number
    readonly troops: readonly {
      readonly slot: number
      readonly maximum: number
    }[]
    readonly targets: readonly { readonly available?: boolean }[]
  } | null
}

export interface TroopActionOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
  readonly onLeave: (slot: number) => void
}

export interface Selection {
  readonly army: number
  readonly slot: number
  readonly id: number
  readonly count: number
  readonly mode: string | undefined
}

export interface Progress {
  readonly confirming: boolean
  readonly pending: boolean
  readonly message: string
}

export interface TroopView extends Progress {
  readonly army: Army
  readonly unit: Troop
  readonly dismiss: boolean
  readonly leave: boolean
  readonly inTown: boolean
}
