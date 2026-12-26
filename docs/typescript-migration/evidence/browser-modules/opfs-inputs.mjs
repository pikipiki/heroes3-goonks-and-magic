const root = '/home/web_user/.local/share/vcmi/'
const failures = [
  () => new Error('Quota exceeded'),
  () => new Error('The device is full'),
  () => new DOMException('Refused', 'NotReadableError'),
  () => new DOMException('', 'QuotaExceededError'),
  () => new Error('unexpected boom'),
  () => new TypeError('Load failed'),
]

export const savedGames = {
  [`${root}Saves/one.vsgm1`]: { length: 4321 },
  [`${root}Saves/Autosave.vsgm1`]: { length: 1234 },
  [`${root}config/settings.json`]: { length: 12 },
}
export const gameFiles = {
  [`${root}Data`]: { isDir: true },
  [`${root}Data/H3.lod`]: { length: 4_096_000 },
  [`${root}Maps/one.h3m`]: { length: 77 },
  [`${root}Mods/wog/mod.json`]: { length: 5 },
}

export function createDisk(files, journal, { next, pick }, risk) {
  const stored = { ...files }
  const attempt = (name, action) => {
    journal.push([name])
    if (!next(risk)) throw pick(failures)()
    return action()
  }
  return {
    stored,
    list: () => attempt('list', () => structuredClone(stored)),
    write: (_root, path, offset, bytes, size) =>
      attempt(`write ${path} ${offset} ${bytes.length} ${size}`, () => {
        stored[root + path] = { length: size }
        return bytes.length
      }),
    unlink: (_root, path) =>
      attempt(`unlink ${path}`, () => delete stored[root + path]),
    flush: () => attempt('flush', () => undefined),
  }
}

export function createLocks(journal, { pick }) {
  return pick([
    undefined,
    ...Array(6).fill({
      request: async (name, options, action = options) => {
        journal.push(['lock', name, typeof options === 'object' && options])
        const exclusive = options.mode === 'exclusive'
        const lock = exclusive && pick([false, false, false, true]) ? null : {}
        const held = action(lock)
        return options.mode === 'shared' ? new Promise(() => {}) : held
      },
    }),
  ])
}
