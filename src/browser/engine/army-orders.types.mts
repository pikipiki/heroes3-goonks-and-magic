export interface DeployTroopOrder {
  readonly heroId: number
  readonly slot: number
  readonly count: number
  readonly direction: number
  readonly takeBack: boolean
}
