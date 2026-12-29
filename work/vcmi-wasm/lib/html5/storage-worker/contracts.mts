export function isDocument(value: unknown): value is Record<string, unknown> {
	const validObject = typeof value === 'object' && value !== null

	return validObject && !Array.isArray(value)
}

export function asErrorName(error: unknown): string {
	const name = isDocument(error) ? error['name'] : undefined

	return typeof name === 'string' && name ? name : 'Error'
}

export function asErrorMessage(error: unknown): string {
	const message = isDocument(error) ? error['message'] : undefined

	return typeof message === 'string' && message ? message : String(error)
}

export function storagePathParts(pathname: string): string[] {
	return pathname ? pathname.split('/').filter((part) => part.length > 0) : []
}
