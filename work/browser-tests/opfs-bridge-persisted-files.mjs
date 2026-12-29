import assert from 'node:assert/strict'

const expectedState = {
  skippedUntracked: true,
  rejectedInvalidRootMetadata: true,
  rejectedInvalidFileMetadata: true,
  invalidFileError: 'OPFS file metadata is missing: /Saves/test.sav',
  rejectedEmptyName: true,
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
    await bridge.opfsFlush(root)
    const metadata = await directory.getFileHandle(metaName, { create: true })
    async function writeMetadata(value) {
      const persisted = await metadata.createWritable()
      await persisted.write(JSON.stringify(value))
      await persisted.close()
    }

    await writeMetadata([])
    const invalidRoot = await bridge.opfsList(root)
    await writeMetadata({ nodes: { [path.slice(1)]: { t: 'invalid' } } })
    const invalidFile = await bridge.opfsList(root)
    const readError = await bridge.opfsRead(root, path, 0).then(
      () => null,
      (error) => error.message,
    )
    const rejectedEmptyName = await bridge.opfsRead(root, '', 0).then(
      () => false,
      () => true,
    )
    await writeMetadata({
      nodes: { [path.slice(1)]: { t: 5000, m: 0o040755, d: true } },
    })
    const repaired = await bridge.opfsList(root)
    const saved = await bridge.opfsRead(root, path, 0)
    const entry = repaired[root + path]
    const rejectedInvalidRootMetadata = !Object.hasOwn(invalidRoot, root + path)
    const rejectedInvalidFileMetadata = !Object.hasOwn(invalidFile, root + path)
    return {
      skippedUntracked: !Object.hasOwn(empty, root + path),
      rejectedInvalidRootMetadata,
      rejectedInvalidFileMetadata,
      invalidFileError: readError,
      rejectedEmptyName,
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
