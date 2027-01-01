export function requireFixture(
  response: { path: string; contentType: string | undefined },
  schema: 'file',
): { path: string; contentType?: string } {
  if (schema !== 'file') {
    throw new TypeError('Expected a file response')
  }

  const { path, contentType } = response
  if (contentType === undefined) {
    return { path }
  }

  return { path, contentType }
}
