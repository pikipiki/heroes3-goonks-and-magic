export function marketExchangeDisabled(
  hasTradeAction,
  busy,
  canTrade,
  give,
  receive,
) {
  const canRequestTrade = hasTradeAction && !busy
  if (!canRequestTrade || !canTrade) {
    return true
  }
  const areTradeValuesEqual = give === receive
  return areTradeValuesEqual
}
