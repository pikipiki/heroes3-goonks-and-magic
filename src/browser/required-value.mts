export function required<Value>(
  value: Value | null | undefined,
  name: string,
): Value {
  if (value === null || value === undefined)
    throw new TypeError(`Missing ${name}`)

  return value
}
