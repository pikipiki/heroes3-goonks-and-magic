export function marketTradeSelection(selection, field, next) {
  return { ...selection, [field]: next }
}
