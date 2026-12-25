export interface MarketTile {
  readonly id: number
  readonly name: string
  readonly label: string
  readonly exactLabel: string
  readonly picture: string
  readonly stock: string
  readonly chosen: boolean
  readonly blocked: boolean
}

export interface TradePart {
  readonly name: string
  readonly picture: string
  readonly amount: string
}

export interface TradeSummary {
  readonly give: TradePart
  readonly receive: TradePart
}

export interface LotChoice {
  readonly shown: string
  readonly lots: number
  readonly max: number
  readonly blocked: boolean
}
