const key = 'heroes-goonk.map-two-clicks'
let fallback = false

export function mapTwoClicks(
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  try {
    return (storage ?? globalThis.localStorage)?.getItem(key) === 'true'
  } catch {
    return fallback
  }
}

export function setMapTwoClicks(
  value: unknown,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  fallback = !!value
  try {
    ;(storage ?? globalThis.localStorage)?.setItem(key, String(fallback))
  } catch {}

  const target: { dispatchEvent?: (evt: Event) => boolean } = globalThis
  target.dispatchEvent?.(new Event('goonk-map-click-preference'))

  return fallback
}
