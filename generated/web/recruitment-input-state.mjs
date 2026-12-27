const FALLBACK_NUMBER = 0
export function recruitmentInputState(maximum, amount) {
  const resolvedMaximum = maximum || FALLBACK_NUMBER
  const resolvedAmount = amount || FALLBACK_NUMBER
  const isEnabled = maximum !== undefined && maximum > FALLBACK_NUMBER
  const disabled = !isEnabled
  return { maximum: resolvedMaximum, disabled, value: resolvedAmount }
}
