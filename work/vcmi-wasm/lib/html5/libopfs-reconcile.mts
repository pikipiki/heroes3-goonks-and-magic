import type { NativeOpfs } from './libopfs.types.mts'

export const OPFS_RECONCILIATION = {
	changeSet: (source, destination) => {
		const create: string[] = []
		const remove: string[] = []
		for (const [pathname, entry] of Object.entries(source.entries)) {
			const current = destination.entries[pathname]
			if (
				!current ||
				entry.timestamp.getTime() !== current.timestamp.getTime()
			) {
				create.push(pathname)
			}
		}

		for (const pathname of Object.keys(destination.entries)) {
			if (!source.entries[pathname]) {
				remove.push(pathname)
			}
		}

		return { create, remove }
	},

	createEntry: (mount, source, destination, pathname) =>
		new Promise<void>((resolve, reject) => {
			function finish(error: unknown): void {
				if (error) {
					reject(error)
				} else {
					resolve()
				}
			}

			if (destination === 'local') {
				const entry = OPFS.required(source.entries[pathname])
				if (entry.isDir) {
					OPFS.storeLocalEntry(pathname, OPFS.fileEntry(entry), finish)
				} else {
					OPFS.loadRemoteEntry(
						mount,
						OPFS.required(entry.path),
						(error, remote) => {
							if (error) {
								reject(error)
							} else {
								OPFS.storeLocalEntry(pathname, OPFS.required(remote), finish)
							}
						},
					)
				}

				return
			}

			const root = mount.opts.root
			const target = pathname.startsWith(root) ? pathname : root + pathname
			OPFS.loadLocalEntry(pathname, (error, local) => {
				if (error) {
					reject(error)
				} else {
					OPFS.storeRemoteEntry(mount, target, OPFS.required(local), finish)
				}
			})
		}),

	removeEntry: (mount, destination, pathname) =>
		new Promise<void>((resolve, reject) => {
			function finish(error: unknown): void {
				if (error) {
					reject(error)
				} else {
					resolve()
				}
			}

			if (destination === 'local') {
				OPFS.removeLocalEntry(pathname, finish)
				return
			}

			const { root, folder } = mount.opts
			if (root + pathname === folder) {
				resolve()
				return
			}

			const target = pathname.startsWith(root) ? pathname : root + pathname
			OPFS.removeRemoteEntry(mount, target, finish)
		}),

	runReconciliation: async (mount, source, destination, changes) => {
		const { create, remove } = changes
		const { type } = destination
		let reportedProgress = 0
		let created = 0
		let delayed: Promise<void>[] = []
		create.sort()
		OPFS.syncFsOnProgress?.(0, type, null)

		function updateProgress(pathname: string): void {
			created += 1
			const progress = Math.round((created * 100) / create.length)
			if (progress > reportedProgress) {
				reportedProgress = progress
				OPFS.syncFsOnProgress?.(reportedProgress, type, pathname)
			}
		}

		function flushDelayed(): Promise<void[]> {
			const pending = Promise.all(delayed)
			delayed = []

			return pending
		}

		for (const pathname of create) {
			const directory =
				source.entries[pathname]?.isDir || destination.entries[pathname]?.isDir
			if (!directory && OPFS.syncFsIgnore?.(type, 'create', pathname)) {
				continue
			}

			const task = OPFS.createEntry(mount, source, type, pathname)
			delayed.push(task.then(() => updateProgress(pathname)))
			if (delayed.length > 64) {
				await flushDelayed()
			}
		}

		await flushDelayed()
		for (const pathname of remove.sort().reverse()) {
			if (!OPFS.syncFsIgnore?.(type, 'remove', pathname)) {
				delayed.push(OPFS.removeEntry(mount, type, pathname))
			}
		}

		await flushDelayed()
		if (type === 'remote') {
			await new Promise<void>((resolve, reject) => {
				OPFS.callWorker('flush', { root: mount.opts.root }, (error) => {
					if (error) {
						reject(error)
					} else {
						resolve()
					}
				})
			})
		}
	},

	reconcile: (mount, source, destination, callback) => {
		const changes = OPFS.changeSet(source, destination)
		if (changes.create.length === 0 && changes.remove.length === 0) {
			callback(null)
			return
		}

		void OPFS.runReconciliation(mount, source, destination, changes).then(
			() => callback(null),
			(error: unknown) => {
				console.error('reconcile error', error)
				callback(error)
			},
		)
	},
} satisfies Partial<NativeOpfs>
