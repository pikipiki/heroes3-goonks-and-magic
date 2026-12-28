export function marketExchangeDisabled(
  hasTradeAction,
  busy,
  canTrade,
  give,
  receive,
) {
  if (!hasTradeAction || busy || !canTrade) {
    return true
  }
  const areTradeValuesEqual = give === receive
  return areTradeValuesEqual
}
