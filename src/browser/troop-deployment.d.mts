export interface TroopDeployment {
  readonly show: (slot: number) => void
  readonly update: (state: object) => void
  readonly paint: () => boolean
}

export declare function createTroopDeployment(options: {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}): TroopDeployment
