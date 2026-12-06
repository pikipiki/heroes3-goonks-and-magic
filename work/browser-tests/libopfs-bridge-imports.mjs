import assert from 'node:assert/strict'

async function exerciseFiles(page) {
  return page.evaluate(async () => {
    const root = '/import-names'
    const bridge = window.OPFS
    const originalClick = HTMLInputElement.prototype.click
    let input
    HTMLInputElement.prototype.click = function captureFileChoice() {
      input = this
    }

    try {
      await bridge.opfsList(root)
      await bridge.opfsWrite(root, '/existing.dat', 0, Uint8Array.of(1), 1)
      await bridge.opfsFlush(root)
      bridge.initOPFS('files', root)
      await input.onchange({ target: {} })
      const sample = new File([Uint8Array.of(47)], '/fallback.sav')
      const empty = new File([], '/empty.sav')
      await input.onchange({ target: { files: [sample, empty] } })
      await input.onchange({ target: { files: [] } })
      const fallback = await bridge.opfsRead(root, '/fallback.sav', 0, 1)
      const entries = await bridge.opfsList(root)
      await bridge.opfsWrite(
        root,
        '/existing.dat',
        0,
        Uint8Array.of(81, 19, 20),
        2,
      )
      const truncated = await bridge.opfsRead(root, '/existing.dat', 0)
      return {
        fallback: [...fallback.contents],
        emptyLength: entries[root + '/empty.sav'].length,
        existingLength: entries[root + '/existing.dat'].length,
        truncated: [...truncated.contents],
      }
    } finally {
      HTMLInputElement.prototype.click = originalClick
    }
  })
}

async function exerciseArchiveEntries(page) {
  return page.evaluate(async () => {
    const root = '/archive-entries'
    const bridge = window.OPFS
    const originalClick = HTMLInputElement.prototype.click
    const expected = new File([Uint8Array.of(83)], 'fixture.zip')
    let input
    HTMLInputElement.prototype.click = function captureFileChoice() {
      input = this
    }
    window.BufferedBlobReader = class FixtureBlobReader {
      constructor(blob) {
        this.blob = blob
      }
    }
    let correctArchive = false
    let reads = 0
    window.unzipRaw = async ({ blob }) => {
      correctArchive = blob === expected
      return {
        entries: [
          { isDirectory: true, name: '/ignored-directory/' },
          {
            isDirectory: false,
            name: '/imported.sav',
            size: 2,
            arrayBuffer: async () => {
              reads++
              return Uint8Array.of(17, 7).buffer
            },
          },
        ],
      }
    }

    try {
      bridge.initOPFS('zip', root)
      await input.onchange({ target: { files: [expected] } })
      const stored = await bridge.opfsRead(root, '/imported.sav', 0, 2)
      const entries = await bridge.opfsList(root)
      return {
        correctArchive,
        reads,
        stored: [...stored.contents],
        keys: Object.keys(entries),
      }
    } finally {
      delete window.unzipRaw
      delete window.BufferedBlobReader
      HTMLInputElement.prototype.click = originalClick
    }
  })
}

export async function verifyStorageImports(page) {
  assert.deepEqual(await exerciseFiles(page), {
    fallback: [47],
    emptyLength: 0,
    existingLength: 1,
    truncated: [81, 19],
  })
  assert.deepEqual(await exerciseArchiveEntries(page), {
    correctArchive: true,
    reads: 1,
    stored: [17, 7],
    keys: ['/archive-entries/imported.sav'],
  })
}
