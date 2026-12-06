export async function exerciseRestore(page) {
  return page.evaluate(async () => {
    window.resetFakeFs()
    const syncOnce = (mount) =>
      new Promise((resolve, reject) => {
        window.OPFS.syncfs(mount, true, (error) =>
          error ? reject(error) : resolve(),
        )
      })
    const freshMount = {
      opts: {
        root: '/vcmi-test',
        folder: '/vcmi-test/saves',
        autoPersist: false,
      },
      mountpoint: '/saves',
    }
    window.OPFS.mount(freshMount)
    window.FS.mkdirTree('/saves/stale', 0o040755)
    window.FS.writeFile('/saves/stale/old.sav', new Uint8Array([7]))
    await syncOnce(freshMount)
    const removedStale =
      !window.FS._nodes.has('/saves/stale') &&
      !window.FS._nodes.has('/saves/stale/old.sav')
    const originalWrite = window.FS.writeFile
    window.FS.writeFile = (path, ...args) => {
      if (path === '/saves/auto.bin')
        throw new Error('Permission changed before restoring the save')
      return originalWrite(path, ...args)
    }
    window.FS.unlink('/saves/auto.bin')
    let reconcileError
    try {
      await syncOnce(freshMount)
    } catch (error) {
      reconcileError = error.message
    } finally {
      window.FS.writeFile = originalWrite
    }
    await syncOnce(freshMount)
    const populatedPaths = [...window.FS._nodes.keys()].sort()
    const lazyPaths = window.lazyInstalled.map((entry) => entry.path)

    const outsideError = await new Promise((resolve) => {
      window.OPFS.loadRemoteEntry(freshMount, '/elsewhere/x', (err) =>
        resolve(err ? err.message : null),
      )
    })
    return {
      removedStale,
      reconcileError,
      bytes: Array.from(window.FS._nodes.get('/saves/auto.bin').contents),
      populatedPaths,
      lazyPaths,
      outsideError,
      atExit: window.registeredAtExit,
    }
  })
}
