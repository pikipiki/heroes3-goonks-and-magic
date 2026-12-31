import 'node:vm'

declare module 'node:vm' {
  function runInNewContext(code: 'gc'): typeof globalThis.gc
}
