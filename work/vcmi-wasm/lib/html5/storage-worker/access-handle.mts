import { asErrorName } from './contracts.mts'

const RETRY_DELAY_MS = 100

function nextHandleAttempt(): Promise<void> {
	const signal = AbortSignal.timeout(RETRY_DELAY_MS)

	return new Promise((resolve) => {
		function retry(): void {
			resolve()
		}

		signal.addEventListener('abort', retry, { once: true })
	})
}

export async function openSyncAccessHandle(
	fileHandle: FileSystemFileHandle,
): Promise<FileSystemSyncAccessHandle> {
	try {
		return await fileHandle.createSyncAccessHandle()
	} catch (error) {
		if (asErrorName(error) === 'NoModificationAllowedError') {
			console.warn(
				'openSyncAccessHandleCompat NoModificationAllowedError, retrying',
			)
			await nextHandleAttempt()

			return openSyncAccessHandle(fileHandle)
		}

		console.error('openSyncAccessHandleCompat error', error)
		throw error
	}
}
