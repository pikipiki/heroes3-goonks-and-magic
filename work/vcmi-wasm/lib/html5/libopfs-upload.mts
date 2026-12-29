import type {
	FileEntry,
	NativeOpfs,
	SnapshotEntry,
	UploadFile,
} from './libopfs.types.mts'

export const OPFS_UPLOAD = {
	initOPFS: (mode, root) => {
		if (!mode) {
			console.log(
				'No mode (directory, files, zip) provided, skipping OPFS initialization',
			)
			return
		}
		if (!root) {
			console.log('No root provided, skipping OPFS initialization')
			return
		}
		const input = document.createElement('input')
		input.type = 'file'
		input.webkitdirectory = mode === 'directory'
		input.multiple = mode !== 'zip'
		if (mode === 'zip') {
			input.accept = '.zip'
		}

		input.onchange = async function (event) {
			try {
				const directory = root
				const list = await OPFS.opfsList(directory)

				console.log('== Directory list', root)
				for (const [path, entry] of Object.entries(list)) {
					console.log(
						'== Path',
						path,
						'size',
						entry.length
							? (entry.length / 1024 / 1024).toFixed(2) + ' MB'
							: '??? MB',
					)
				}

				const target = event.target
				const selected = target && 'files' in target ? target.files : null
				let picked: unknown[] = []
				if (selected instanceof FileList) {
					picked = Array.from(selected)
				} else if (Array.isArray(selected)) {
					picked = selected
				}

				const inFiles = picked.filter((file) => file instanceof File)
				const matched: UploadFile[] = []

				if (mode === 'zip') {
					if (inFiles.length != 1) {
						throw new Error('Only one file is allowed when uploading a ZIP')
					}
					const entries = (
						await unzipRaw(new BufferedBlobReader(OPFS.required(inFiles[0])))
					).entries
					for (const entry of entries) {
						if (!entry.isDirectory) {
							matched.push({
								arrayBuffer: () => {
									return entry.arrayBuffer()
								},
								targetPath: entry.name,
								size: entry.size,
							})
						}
					}
				} else {
					for (const file of inFiles) {
						const path =
							file.webkitRelativePath.length > 0
								? file.webkitRelativePath
								: file.name
						matched.push({
							arrayBuffer: file.arrayBuffer.bind(file),
							targetPath: path.startsWith(directory)
								? path.substring(directory.length)
								: path,
							size: file.size,
						})
					}
				}

				let reportedProgress = 0
				const total = matched.length
				if (total > 0) {
					console.log('Uploading files')
					let size = 0
					const totalSize = matched.reduce((sum, file) => sum + file.size, 0)
					const totalSizeStr = (totalSize / 1024 / 1024).toFixed(2) + ' MB'
					for (let i = 0; i < total; i++) {
						const { arrayBuffer, targetPath } = OPFS.required(matched[i])
						const data = new Uint8Array(await arrayBuffer())
						await OPFS.opfsWrite(directory, targetPath, 0, data, data.length)
						size += data.length
						const sizeStr = (size / 1024 / 1024).toFixed(2) + ' MB'
						let progress = Math.round((size * 100) / totalSize)
						if (progress > reportedProgress) {
							reportedProgress = progress
							console.log(
								'Uploading file',
								targetPath,
								'size',
								sizeStr,
								'total size',
								totalSizeStr,
								'progress',
								reportedProgress + '%',
							)
						}
					}
				}

				await OPFS.opfsFlush(directory)

				console.log('Well done...')
			} catch (error) {
				console.error('Error uploading files', error)
			}
		}

		input.click()
	},
} satisfies Partial<NativeOpfs>
