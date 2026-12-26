export interface UpgradeUnit {
  readonly id?: number
  readonly key?: string
  readonly name?: string
  readonly fromName?: string
  readonly icon?: string
  readonly count: number
}

export interface UpgradeQuote {
  readonly armyId?: number
  readonly hash: number
  readonly status?: string
  readonly error?: unknown
  readonly unavailableReason?: string
  readonly units?: readonly UpgradeUnit[]
  readonly cost?: readonly number[]
}

export interface UpgradeOperation {
  readonly armyId: number
  readonly hash: number
  readonly status: string
}

export interface UpgradeState {
  readonly turn?: boolean
  readonly heroWindow?: { readonly owned?: boolean } | null
  readonly resources?: readonly number[]
  readonly resourceTypes?: readonly unknown[]
  readonly armyUpgradeOperation?: UpgradeOperation | null
  readonly armyUpgradeQuote?: UpgradeQuote | null
}

export type UpgradePortraitSource = (unit: UpgradeUnit) => string | undefined

export interface UpgradeRequest {
  quote: UpgradeQuote | null
  message: string
  pending: boolean
  running: boolean
  failed: boolean
}

export interface ArmyUpgradePagePort {
  readonly panel: HTMLElement
  readonly mount: () => void
  readonly unmount: () => void
  readonly paint: (state: UpgradeState, request: UpgradeRequest) => void
}
