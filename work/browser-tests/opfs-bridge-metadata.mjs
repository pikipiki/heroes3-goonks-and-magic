import assert from 'node:assert/strict'

export async function verifyStorageMetadata(page) {
  const result = await page.evaluate(async () => {
    const root = '/metadata-recovery'
    const path = '/Saves/recovered.vsgm1'
    const disk = await navigator.storage.getDirectory()
    const directory = await disk.getDirectoryHandle(root.slice(1), {
      create: true,
    })
    const saves = await directory.getDirectoryHandle('Saves', { create: true })
    const writeFile = async (parent, name, contents) => {
      const handle = await parent.getFileHandle(name, { create: true })
      const writable = await handle.createWritable()
      await writable.write(contents)
      await writable.close()
    }

    await writeFile(saves, 'recovered.vsgm1', Uint8Array.of(91, 92))
    await writeFile(directory, '.emscripten-opfs-stats', '{')

    const worker = globalThis.opfsWorker
    const request = (type, payload) =>
      new Promise((resolve, reject) => {
        const requestId = worker.requestId++
        const onReply = ({ data }) => {
          if (data.requestId !== requestId) return
          worker.removeEventListener('message', onReply)
          if (data.ok) resolve(data.result)
          else reject(Error(data.error.message))
        }
        worker.addEventListener('message', onReply)
        worker.postMessage({ type, payload, requestId })
      })

    const unusable = await request('list', { root })
    await writeFile(
      directory,
      '.emscripten-opfs-stats',
      JSON.stringify({
        nodes: {
          [path.slice(1)]: { t: 1000, m: 0o040755, d: true, l: 100 },
        },
      }),
    )
    const repaired = await request('list', { root })
    const saved = await request('file', { root, path })
    const flush = await request('flush', { root })
    const metadata = await directory.getFileHandle('.emscripten-opfs-stats')
    return {
      unusable,
      saved: [...new Uint8Array(await saved.blob.arrayBuffer())],
      size: repaired[root + path].length,
      isDirectory: repaired[root + path].isDir,
      mode: repaired[root + path].mode & 0o170000,
      timestamp: repaired[root + path].timestamp.getTime(),
      parent: repaired[root + '/Saves'].isDir,
      flush,
      metadata: JSON.parse(await (await metadata.getFile()).text()).nodes[
        path.slice(1)
      ],
    }
  })

  assert.deepEqual(result, {
    unusable: {},
    saved: [91, 92],
    size: 2,
    isDirectory: false,
    mode: 0o100000,
    timestamp: 1000,
    parent: true,
    flush: { flushed: true },
    metadata: { t: 1000, m: 0o100755, d: false, l: 2 },
  })
}
