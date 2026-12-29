import type {
	FileEntry,
	NativeOpfs,
	SnapshotEntry,
	UploadFile,
} from './libopfs.types.mts'

export const OPFS_MOUNT = {
	queuePersist: (mount) => {
		function onPersistComplete() {
			if (mount.opfsPersistState === 'again')
				startPersist() // If a new sync request has appeared in between, kick off a new sync
			else mount.opfsPersistState = 0 // Otherwise reset sync state back to idle to wait for a new sync later
		}
		function startPersist() {
			mount.opfsPersistState = 'opfs' // Mark that we are currently running a sync operation
			OPFS.syncfs(mount, /*populate:*/ false, onPersistComplete)
		}

		if (!mount.opfsPersistState) {
			// Programs typically write/copy/move multiple files in the in-memory
			// filesystem within a single app frame, so when a filesystem sync
			// command is triggered, do not start it immediately, but only after
			// the current frame is finished. This way all the modified files
			// inside the main loop tick will be batched up to the same sync.
			mount.opfsPersistState = 'queued'
			const channel = new MessageChannel()
			channel.port1.onmessage = () => {
				channel.port1.close()
				channel.port2.close()
				startPersist()
			}
			channel.port2.postMessage(null)
		} else if (mount.opfsPersistState === 'opfs') {
			// There is an active OPFS sync operation in-flight, but we now
			// have accumulated more files to sync. We should therefore queue up
			// a new sync after the current one finishes so that all writes
			// will be properly persisted.
			mount.opfsPersistState = 'again'
		}
	},

	mount: (mount) => {
		if (!mount.opts?.root) {
			console.error(
				'No root provided, root should be the path to the root of OPFS directory (with .emscripten-opfs-stats file)',
			)
			console.error(
				'Uset it like this: FS.mount(OPFS, { root: "..." }, "' +
					mount.mountpoint +
					'")',
			)
			throw new Error('No root provided')
		}
		// reuse core MEMFS functionality
		var mnt = MEMFS.mount(mount)
		// If the automatic OPFS persistence option has been selected, then automatically persist
		// all modifications to the filesystem as they occur.
		if (mount?.opts?.autoPersist) {
			mount.opfsPersistState = 0 // IndexedDB sync starts in idle state
			var memfs_node_ops = mnt.node_ops
			mnt.node_ops = { ...mnt.node_ops } // Clone node_ops to inject write tracking
			mnt.node_ops.mknod = (parent, name, mode, dev) => {
				var node = memfs_node_ops.mknod(parent, name, mode, dev)
				const previousStreamOps = node.stream_ops
				// Propagate injected node_ops to the newly created child node
				node.node_ops = mnt.node_ops
				// Remember for each OPFS node which OPFS mount point they came from so we know which mount to persist on modification.
				node.opfs_mount = mnt.mount
				// Remember original MEMFS stream_ops for this node
				node.memfs_stream_ops = node.stream_ops
				// Clone stream_ops to inject write tracking
				node.stream_ops = { ...node.stream_ops }

				// Track all file writes
				node.stream_ops.write = (
					stream,
					buffer,
					offset,
					length,
					position,
					canOwn,
				) => {
					// This file has been modified, we must persist IndexedDB when this file closes
					stream.node.isModified = true
					return previousStreamOps.write(
						stream,
						buffer,
						offset,
						length,
						position,
						canOwn,
					)
				}

				// Persist OPFS on file close
				node.stream_ops.close = (stream) => {
					var n = stream.node
					if (n.isModified) {
						OPFS.queuePersist(OPFS.required(n.opfs_mount))
						n.isModified = false
					}
					return n.memfs_stream_ops?.close?.(stream)
				}

				// Persist the node we just created to OPFS
				OPFS.queuePersist(mnt.mount)

				return node
			}
			// Also kick off persisting the filesystem on other operations that modify the filesystem.
			mnt.node_ops.rmdir = (...args) => (
				OPFS.queuePersist(mnt.mount),
				memfs_node_ops.rmdir(...args)
			)
			mnt.node_ops.symlink = (...args) => (
				OPFS.queuePersist(mnt.mount),
				memfs_node_ops.symlink(...args)
			)
			mnt.node_ops.unlink = (...args) => (
				OPFS.queuePersist(mnt.mount),
				memfs_node_ops.unlink(...args)
			)
			mnt.node_ops.rename = (...args) => (
				OPFS.queuePersist(mnt.mount),
				memfs_node_ops.rename(...args)
			)
		}

		OPFS.syncfsQueue.set(mount.mountpoint, { active: false, delayed: [] })
		return mnt
	},

	syncFsIgnore: null,
	syncFsOnProgress: null,
	syncfs: (mount, populate, callback) => {
		const queue = OPFS.required(OPFS.syncfsQueue.get(mount.mountpoint))
		if (queue.active) {
			queue.delayed.push({ populate, callback })
			return
		}

		const finish = (error: unknown): void => {
			queue.active = false
			callback(error)
			if (!queue.active && queue.delayed.length > 0) {
				const { populate, callback } = OPFS.required(queue.delayed.shift())
				OPFS.syncfs(mount, populate, callback)
			}
		}
		queue.active = true
		OPFS.getLocalSet(mount, (error, local) => {
			if (error) return finish(error)

			OPFS.getRemoteSet(mount, (error, remote) => {
				if (error) return finish(error)

				const src = OPFS.required(populate ? remote : local)
				const dst = OPFS.required(populate ? local : remote)
				OPFS.reconcile(mount, src, dst, finish)
			})
		})
	},
	quit: () => {},
} satisfies Partial<NativeOpfs>
