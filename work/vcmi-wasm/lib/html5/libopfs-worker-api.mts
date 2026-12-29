import type {
	FileEntry,
	NativeOpfs,
	SnapshotEntry,
	UploadFile,
} from './libopfs.types.mts'

declare const GOONK_OPFS_LIBRARY_WORKER_TEXT: string

export const OPFS_WORKER_API = {
	required: <Value,>(value: Value | null | undefined): Value => {
		if (value === undefined || value === null) {
			throw new Error('OPFS operation is missing a required entry')
		}

		return value
	},
	isPacket: (value): value is Record<string, unknown> => {
		return typeof value === 'object' && value !== null
	},
	fileEntry: (value) => {
		if (!OPFS.isPacket(value)) {
			throw new Error('Invalid OPFS file reply')
		}

		const { timestamp, mode, contents, blob, isDir, length, path } = value
		if (!(timestamp instanceof Date) || typeof mode !== 'number') {
			throw new Error('Invalid OPFS metadata')
		}

		return {
			timestamp,
			mode,
			...(contents instanceof Uint8Array ? { contents } : {}),
			...(blob instanceof Blob ? { blob } : {}),
			...(typeof isDir === 'boolean' ? { isDir } : {}),
			...(typeof length === 'number' ? { length } : {}),
			...(typeof path === 'string' ? { path } : {}),
		}
	},
	fileEntries: (value) => {
		if (!OPFS.isPacket(value)) {
			throw new Error('Invalid OPFS listing')
		}

		const entries: Record<string, FileEntry> = {}
		for (const [pathname, entry] of Object.entries(value)) {
			entries[pathname] = OPFS.fileEntry(entry)
		}

		return entries
	},

	syncfsQueue: new Map(),
	getWorker: () => {
		if (globalThis.opfsWorker) {
			return globalThis.opfsWorker
		}

		const opfsSyncWorkerSource = GOONK_OPFS_LIBRARY_WORKER_TEXT
		OPFS.opfsSyncWorkerUrl = URL.createObjectURL(
			new Blob([opfsSyncWorkerSource], { type: 'text/javascript' }),
		)
		const worker = Object.assign(new Worker(OPFS.opfsSyncWorkerUrl), {
			requestId: 0,
		})
		globalThis.opfsWorker = worker
		return worker
	},

	callWorker: (type, payload, callback) => {
		const worker = OPFS.getWorker()

		const selfId = worker.requestId++
		const handler = (event: MessageEvent<unknown>): void => {
			const message = event.data
			if (!OPFS.isPacket(message) || message['requestId'] !== selfId) {
				return
			}

			worker.removeEventListener('message', handler)
			if (message['ok']) {
				callback(null, message['result'])
				return
			}

			const failure = message['error']
			const detail = OPFS.isPacket(failure) ? failure['message'] : undefined
			callback(new Error(typeof detail === 'string' ? detail : undefined))
		}
		worker.addEventListener('message', handler)
		worker.postMessage({ type, payload, requestId: selfId })
	},

	opfsDirectoryCache: new Map(),
	opfsRead: (root, path, offset, length) => {
		return new Promise((resolve, reject) => {
			OPFS.callWorker('read', { root, path, offset, length }, (err, result) => {
				if (err) {
					reject(err)
				} else {
					resolve(result)
				}
			})
		})
	},

	opfsWrite: async (root, path, offset, contents, fileSize) => {
		let cache = OPFS.opfsDirectoryCache.get(root)
		if (!cache) {
			cache = new Set()
			OPFS.opfsDirectoryCache.set(root, cache)
		}

		const dirname = path.substring(0, path.lastIndexOf('/'))
		if (dirname.length > 0 && !cache.has(dirname)) {
			await new Promise((resolve, reject) => {
				OPFS.callWorker(
					'write',
					{
						root,
						path: dirname,
						offset,
						timestamp: new Date(),
						mode: 0o040755,
					},
					(err, result) => {
						if (err) {
							reject(err)
						} else {
							resolve(result)
						}
					},
				)
			})
			cache.add(dirname)
		}

		return new Promise((resolve, reject) => {
			OPFS.callWorker(
				'write',
				{
					root,
					path,
					offset,
					contents,
					fileSize,
					timestamp: new Date(),
					mode: 0o100666,
				},
				(err, result) => {
					if (err) {
						reject(err)
					} else {
						resolve(result)
					}
				},
			)
		})
	},

	opfsList: (root) => {
		return new Promise((resolve, reject) => {
			OPFS.callWorker('list', { root }, (err, result) => {
				if (err) {
					reject(err)
				} else {
					resolve(OPFS.fileEntries(result))
				}
			})
		})
	},

	opfsUnlink: (root, path) => {
		return new Promise((resolve, reject) => {
			OPFS.callWorker('unlink', { root, path }, (err, result) => {
				if (err) {
					reject(err)
				} else {
					resolve(result)
				}
			})
		})
	},

	opfsFlush: (root) => {
		return new Promise((resolve, reject) => {
			OPFS.callWorker('flush', { root }, (err, result) => {
				if (err) {
					reject(err)
				} else {
					resolve(result)
				}
			})
		})
	},
} satisfies Partial<NativeOpfs>
