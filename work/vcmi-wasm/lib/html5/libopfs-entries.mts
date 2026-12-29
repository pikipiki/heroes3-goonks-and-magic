import type {
	FileEntry,
	NativeOpfs,
	SnapshotEntry,
	UploadFile,
} from './libopfs.types.mts'

export const OPFS_ENTRIES = {
	getLocalSet: (mount, callback) => {
		var entries: Record<string, SnapshotEntry> = {}

		function isRealDir(p: string) {
			return p !== '.' && p !== '..'
		}
		function toAbsolute(root: string) {
			return (p: string) => PATH.join2(root, p)
		}

		var check = FS.readdir(mount.mountpoint)
			.filter(isRealDir)
			.map(toAbsolute(mount.mountpoint))

		while (check.length) {
			const path = OPFS.required(check.pop())
			var stat

			try {
				stat = FS.stat(path)
			} catch (e) {
				return callback(e)
			}

			if (FS.isDir(stat.mode)) {
				check.push(...FS.readdir(path).filter(isRealDir).map(toAbsolute(path)))
			}

			entries[path] = { timestamp: stat.mtime }
		}

		return callback(null, { type: 'local', entries: entries })
	},
	getRemoteSet: (mount, callback) => {
		OPFS.callWorker('list', { root: mount.opts.root }, (err, entries) => {
			if (err) return callback(err)
			const normalized: Record<string, SnapshotEntry> = {}
			for (const [path, entry] of Object.entries(OPFS.fileEntries(entries))) {
				if (mount.opts.folder) {
					if (path.startsWith(mount.opts.folder)) {
						normalized[
							mount.mountpoint + path.substring(mount.opts.folder.length)
						] = { ...entry, path }
					}
				} else {
					normalized[
						mount.mountpoint + path.substring(mount.opts.root.length)
					] = { ...entry, path }
				}
			}
			callback(err, { type: 'remote', entries: normalized })
		})
	},
	loadLocalEntry: (path, callback) => {
		var stat, node

		try {
			var lookup = FS.lookupPath(path)
			node = lookup.node
			stat = FS.stat(path)
		} catch (e) {
			return callback(e)
		}

		if (FS.isDir(stat.mode)) {
			return callback(null, { timestamp: stat.mtime, mode: stat.mode })
		} else if (FS.isFile(stat.mode)) {
			node.goonkMaterialize?.()
			node.contents = MEMFS.getFileDataAsTypedArray(node)
			return callback(null, {
				timestamp: stat.mtime,
				mode: stat.mode,
				contents: node.contents,
			})
		} else {
			return callback(new Error('node type not supported'))
		}
	},
	storeLocalEntry: (path, entry, callback) => {
		try {
			if (FS.isDir(entry['mode'])) {
				FS.mkdirTree(path, entry['mode'])
			} else if (FS.isFile(entry['mode'])) {
				if (entry.blob) Module.installLazyAsset(path, entry)
				else
					FS.writeFile(path, OPFS.required(entry.contents), {
						canOwn: true,
					})
			} else {
				return callback(new Error('node type not supported'))
			}

			FS.chmod(path, entry['mode'])
			FS.utime(path, entry['timestamp'], entry['timestamp'])
		} catch (e) {
			return callback(e)
		}

		callback(null)
	},
	removeLocalEntry: (path, callback) => {
		try {
			var stat = FS.stat(path)

			if (FS.isDir(stat.mode)) {
				FS.rmdir(path)
			} else if (FS.isFile(stat.mode)) {
				FS.unlink(path)
			}
		} catch (e) {
			return callback(e)
		}

		callback(null)
	},
	loadRemoteEntry: (mount, path, callback) => {
		if (path.startsWith(mount.opts.root)) {
			OPFS.callWorker(
				Module.isLazyAsset?.(path) ? 'file' : 'read',
				{
					root: mount.opts.root,
					path: path.substring(mount.opts.root.length),
				},
				(error, result) => {
					if (error) return callback(error)
					callback(null, OPFS.fileEntry(result))
				},
			)
		} else {
			callback(new Error('path is not in the mount point'))
		}
	},
	storeRemoteEntry: (mount, path, entry, callback) => {
		if (path.startsWith(mount.opts.root)) {
			OPFS.callWorker(
				'write',
				{
					root: mount.opts.root,
					path: path.substring(mount.opts.root.length),
					contents: entry.contents,
					timestamp: entry.timestamp,
					mode: entry.mode,
					offset: 0,
					fileSize: entry.contents ? entry.contents.length : undefined,
				},
				callback,
			)
		} else {
			callback(new Error('path is not in the mount point'))
		}
	},
	removeRemoteEntry: (mount, path, callback) => {
		if (path.startsWith(mount.opts.root)) {
			OPFS.callWorker(
				'unlink',
				{
					root: mount.opts.root,
					path: path.substring(mount.opts.root.length),
				},
				callback,
			)
		} else {
			callback(new Error('path is not in the mount point'))
		}
	},
} satisfies Partial<NativeOpfs>
