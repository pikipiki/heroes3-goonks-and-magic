export const harnessScript = `
window.WASMFS = false
window.registeredAtExit = []
window.addAtExit = (entry) => window.registeredAtExit.push(entry)
window.addToLibrary = (entries) => {
  window.OPFS = entries.$OPFS
  if (entries.$OPFS__postset) entries.$OPFS__postset()
}
window.PATH = {
  join2: (left, right) => (left.endsWith('/') ? left + right : left + '/' + right),
}
const DIR_MODE = 0o040755
const FILE_MODE = 0o100666
const SYM_MODE = 0o120777
window.resetFakeFs = () => {
  const nodes = new Map([['/saves', { mode: DIR_MODE, mtime: new Date(1000), contents: null }]])
  const lazyInstalled = []
  window.lazyInstalled = lazyInstalled
  window.Module = {
    isLazyAsset: (path) => path.endsWith('.lazy'),
    installLazyAsset: (path, entry) => {
      lazyInstalled.push({ path, hasBlob: Boolean(entry.blob) })
      nodes.set(path, { mode: entry.mode, mtime: entry.timestamp, contents: new Uint8Array() })
    },
  }
  window.FS = {
    isDir: (mode) => (mode & 0o170000) === 0o040000,
    isFile: (mode) => (mode & 0o170000) === 0o100000,
    readdir: (dirPath) => {
      const prefix = dirPath.endsWith('/') ? dirPath : dirPath + '/'
      const names = new Set(['.', '..'])
      for (const candidate of nodes.keys()) {
        if (!candidate.startsWith(prefix)) continue
        const tail = candidate.slice(prefix.length)
        if (!tail.includes('/')) names.add(tail)
      }
      return [...names]
    },
    stat: (path) => {
      const node = nodes.get(path)
      if (!node) throw new Error('ENOENT ' + path)
      return { mode: node.mode, mtime: node.mtime }
    },
    lookupPath: (path) => {
      const node = nodes.get(path)
      if (!node) throw new Error('ENOENT ' + path)
      return { node }
    },
    mkdirTree: (path, mode) => nodes.set(path, { mode: mode || DIR_MODE, mtime: new Date(), contents: null }),
    writeFile: (path, contents) => nodes.set(path, { mode: FILE_MODE, mtime: new Date(), contents }),
    chmod: (path, mode) => { const node = nodes.get(path); if (node) node.mode = mode },
    utime: (path, atime, mtime) => { const node = nodes.get(path); if (node) node.mtime = new Date(mtime) },
    rmdir: (path) => nodes.delete(path),
    unlink: (path) => nodes.delete(path),
    _nodes: nodes,
  }
  window.MEMFS = {
    mount: (mount) => ({
      mount,
      node_ops: {
        mknod: (parent, name, mode) => {
          const full = parent + '/' + name
          const node = {
            path: full,
            mode,
            mtime: new Date(),
            contents: new Uint8Array(),
            stream_ops: {
              write: (stream, buffer) => { stream.node.contents = buffer; return buffer.length },
              close: () => 0,
            },
          }
          nodes.set(full, node)
          return node
        },
        rmdir: (path) => nodes.delete(path),
        symlink: (path) => nodes.set(path, { mode: SYM_MODE, mtime: new Date(), contents: null }),
        unlink: (path) => nodes.delete(path),
        rename: () => 0,
      },
    }),
    getFileDataAsTypedArray: (node) => node.contents || new Uint8Array(),
  }
}
window.resetFakeFs()
`

export async function exerciseFileImport(page) {
  return page.evaluate(async () => {
    const { click } = HTMLInputElement.prototype
    const profiles = []
    let input
    HTMLInputElement.prototype.click = function captureFileChoice() {
      input = this
      profiles.push({
        directory: input.webkitdirectory,
        multiple: input.multiple,
        accept: input.accept,
      })
    }
    const root = '/vcmi-import'
    try {
      window.OPFS.initOPFS(null, root)
      window.OPFS.initOPFS('files', null)
      window.OPFS.initOPFS('files', root)
      const sample = new File([Uint8Array.of(12, 34)], '/import-check.sav')
      Object.defineProperty(sample, 'webkitRelativePath', {
        value: root + '/import-check.sav',
      })
      await input.onchange({ target: { files: [sample] } })
      const file = await window.OPFS.opfsRead(root, '/import-check.sav', 0, 2)
      window.OPFS.initOPFS('directory', root)
      await input.onchange({ target: { files: [] } })
      window.OPFS.initOPFS('zip', root)
      let rejectedCount = false
      const report = console.error
      console.error = (...parts) => {
        rejectedCount ||= parts.some((part) =>
          part?.message?.includes('Only one file'),
        )
      }
      try {
        await input.onchange({ target: { files: [] } })
      } finally {
        console.error = report
      }
      return { profiles, file: Array.from(file.contents), rejectedCount }
    } finally {
      HTMLInputElement.prototype.click = click
    }
  })
}
