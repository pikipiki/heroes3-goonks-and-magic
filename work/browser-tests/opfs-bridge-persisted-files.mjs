import assert from 'node:assert/strict'

const expectedState = {
  skippedUntracked: true,
  emptyAfterRemoval: true,
  recoveredFile: { length: 1, mode: 0o100755, isDir: false },
  recreatedParent: true,
  savedBytes: [57],
}

export async function verifyStoragePersistedFiles(page) {
  const result = await page.evaluate(async () => {
    const root = '/persisted-files'
    const path = '/Saves/test.sav'
    const metaName = '.emscripten-opfs-stats'
    const disk = await navigator.storage.getDirectory()
    const directory = await disk.getDirectoryHandle(root.slice(1), {
      create: true,
    })
    const saves = await directory.getDirectoryHandle('Saves', { create: true })
    const handle = await saves.getFileHandle('test.sav', { create: true })
    const writable = await handle.createWritable()
    await writable.write(Uint8Array.of(57))
    await writable.close()
    await directory.getFileHandle(metaName, { create: true })

    const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
    const empty = await bridge.opfsList(root)
    await bridge.opfsFlush(root)
    const emptyAfterRemoval = await directory.getFileHandle(metaName).then(
      () => false,
      (error) => error.name === 'NotFoundError',
    )
    const metadata = await directory.getFileHandle(metaName, { create: true })
    const persisted = await metadata.createWritable()
    await persisted.write(
      JSON.stringify({
        nodes: {
          [path.slice(1)]: { t: 5000, m: 0o040755, d: true },
        },
      }),
    )
    await persisted.close()
    const repaired = await bridge.opfsList(root)
    const saved = await bridge.opfsRead(root, path, 0)
    const entry = repaired[root + path]
    return {
      skippedUntracked: !Object.hasOwn(empty, root + path),
      emptyAfterRemoval,
      recoveredFile: {
        length: entry.length,
        mode: entry.mode,
        isDir: entry.isDir,
      },
      recreatedParent: repaired[root + '/Saves'].isDir,
      savedBytes: [...saved.contents],
    }
  })

  assert.deepEqual(result, expectedState)
}
