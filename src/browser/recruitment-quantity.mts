export function validRecruitmentQuantity(
  rawValue: string,
  maximum?: number,
): number | undefined {
  const quantity = Number(rawValue)
  const isWholeNumber = Number.isInteger(quantity)
  const isNonnegative = quantity >= 0
  const isWithinMaximum = maximum !== undefined && quantity <= maximum
  const isValidQuantity = isWholeNumber && isNonnegative && isWithinMaximum

  if (isValidQuantity) {
    return quantity
  }

  return undefined
}
