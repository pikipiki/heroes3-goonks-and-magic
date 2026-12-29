/**
 * @license
 * Copyright 2023 The Emscripten Authors
 * SPDX-License-Identifier: MIT
 */

import { OPFS_ENTRIES } from './libopfs-entries.mts'
import { OPFS_MOUNT } from './libopfs-mount.mts'
import { OPFS_RECONCILIATION } from './libopfs-reconcile.mts'
import { OPFS_UPLOAD } from './libopfs-upload.mts'
import { OPFS_WORKER_API } from './libopfs-worker-api.mts'

import type { NativeOpfs } from './libopfs.types.mts'

if (WASMFS) {
	function createBackend(_options: unknown): number {
		return _wasmfs_create_opfs_backend()
	}

	mergeInto(LibraryManager.library, {
		$OPFS__deps: ['wasmfs_create_opfs_backend'],
		$OPFS: { createBackend },
	})
} else {
	function initializeOpfs(): string {
		addAtExit('OPFS.quit();')

		return ''
	}

	const implementation = {
		...OPFS_WORKER_API,
		...OPFS_MOUNT,
		...OPFS_ENTRIES,
		...OPFS_RECONCILIATION,
		...OPFS_UPLOAD,
	} satisfies NativeOpfs

	mergeInto(LibraryManager.library, {
		$OPFS__deps: ['$FS', '$MEMFS', '$PATH'],
		$OPFS__postset: initializeOpfs,
		$OPFS: implementation,
	})
}
