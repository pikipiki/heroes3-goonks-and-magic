export function marketExchangeDisabled(
  hasTradeAction: boolean,
  busy: boolean,
  canTrade: boolean | undefined,
  give: string | number,
  receive: string | number,
): boolean {
  const canRequestTrade = hasTradeAction && !busy
  if (!canRequestTrade || !canTrade) {
    return true
  }

  const areTradeValuesEqual = give === receive

  return areTradeValuesEqual
}
