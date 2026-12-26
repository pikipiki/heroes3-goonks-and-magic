const answer =
  (name) =>
  async (...request) =>
    globalThis.opfsDouble[name](...request)

export const opfsList = answer('list')
export const opfsWrite = answer('write')
export const opfsUnlink = answer('unlink')
export const opfsFlush = answer('flush')
