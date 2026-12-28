export function marketExchangeDisabled(
  hasTradeAction: boolean,
  busy: boolean,
  canTrade: boolean | undefined,
  give: string | number,
  receive: string | number,
): boolean {
  if (!hasTradeAction || busy || !canTrade) {
    return true
  }

  const areTradeValuesEqual = give === receive

  return areTradeValuesEqual
}
