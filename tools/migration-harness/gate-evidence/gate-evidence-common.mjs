import { createHash } from 'node:crypto'

export const MAX_REPORT_BYTES = 2 * 1024 * 1024
const MAX_ROWS = 10000
export const fail = (message) => {
  throw new Error(message)
}
export const ensure = (condition, message) => {
  if (!condition) fail(message)
}
export const record = (value) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype
export const keys = (value, names, label) =>
  ensure(
    record(value) &&
      Object.keys(value).length === names.length &&
      names.every((name) => Object.hasOwn(value, name)),
    `${label}: invalid fields`,
  )
export const token = (value, label) =>
  ensure(
    typeof value === 'string' &&
      /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/u.test(value),
    `${label}: invalid identifier`,
  )
export const revision = (value, label) =>
  ensure(
    typeof value === 'string' && /^[a-f0-9]{40}$/u.test(value),
    `${label}: invalid revision`,
  )
export const digest = (value, label) =>
  ensure(
    typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value),
    `${label}: invalid digest`,
  )
export const natural = (value, label, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  ensure(
    Number.isSafeInteger(value) && value >= min && value <= max,
    `${label}: invalid integer`,
  )
export const text = (value, label) =>
  ensure(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= 2048,
    `${label}: invalid text`,
  )
export function list(value, label, min = 0) {
  ensure(
    Array.isArray(value) && value.length >= min && value.length <= MAX_ROWS,
    `${label}: invalid list`,
  )
  return value
}
export function uniqueTokens(value, label, min = 1) {
  for (const identifier of list(value, label, min)) token(identifier, label)
  ensure(new Set(value).size === value.length, `${label}: duplicate`)
  return new Set(value)
}
export function indexed(values, label, min = 0) {
  const result = new Map()
  for (const item of list(values, label, min)) {
    ensure(record(item), `${label}: invalid row`)
    token(item.id, label)
    ensure(!result.has(item.id), `${label}: duplicate ID`)
    result.set(item.id, item)
  }
  return result
}
export function sameKeys(left, right, label) {
  ensure(
    left.size === right.size &&
      [...left].every((identifier) => right.has(identifier)),
    `${label}: scope mismatch`,
  )
}
export function canonicalJson(value) {
  if (value === null || typeof value === 'boolean' || typeof value === 'string')
    return JSON.stringify(value)
  if (typeof value === 'number') {
    natural(value, 'canonical number')
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  ensure(record(value), 'canonical object expected')
  return `{${Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(',')}}`
}
export const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const policyDigest = (policy) => hash(canonicalJson(policy))
export const encodeReport = (report) =>
  Buffer.from(`${canonicalJson(report)}\n`, 'utf8')
export function decodeReport(bytes) {
  ensure(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      bytes.length <= MAX_REPORT_BYTES,
    'invalid report bytes',
  )
  const report = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes),
  )
  ensure(
    bytes.equals(encodeReport(report)),
    'noncanonical report bytes (ambiguous encoding or duplicate fields)',
  )
  return report
}
