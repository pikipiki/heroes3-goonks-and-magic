export interface ExchangeRouteLineProps {
  readonly sourceName: string
  readonly destinationName: string
  readonly direction: 'swap' | 'transfer'
  readonly placeLabel: string | undefined
}
