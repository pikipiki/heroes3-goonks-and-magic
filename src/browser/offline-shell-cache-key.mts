const SHA256_PARAMETER = 'sha256'

export function offlineShellCacheKey(
  scope: URL,
  file: string,
  digest: string,
): string {
  const resolvedUrl = new URL(file, scope)
  resolvedUrl.searchParams.set(SHA256_PARAMETER, digest)

  return resolvedUrl.href
}
