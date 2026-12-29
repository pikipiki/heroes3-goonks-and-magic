import type { ResolveWorkerUrl } from './site.types.mts'

export function cacheKey(
  fileUrl: ResolveWorkerUrl,
  file: string,
  digest: string,
): string {
  const address = fileUrl(file)
  address.searchParams.set('sha256', digest)

  return address.href
}
