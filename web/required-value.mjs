export function required(value, name) {
  if (value === null || value === undefined)
    throw new TypeError(`Missing ${name}`)
  return value
}
