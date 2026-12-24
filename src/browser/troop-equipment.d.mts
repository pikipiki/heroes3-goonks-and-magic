export interface TroopEquipment {
  readonly show: (slot: number | null, trigger: HTMLElement) => void
  readonly update: (state: object) => void
  readonly paint: () => boolean
}

export declare function createTroopEquipment(options: {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}): TroopEquipment
