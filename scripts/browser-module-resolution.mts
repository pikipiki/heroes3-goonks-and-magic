import { existsSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'

const PUBLIC_MODULE_PREFIX = 'web' + sep

export function findBrowserModuleFile(
  repository: string,
  logicalName: string,
): string {
  const logicalFile = resolve(repository, logicalName)
  const relativeName = relative(repository, logicalFile)
  const isPublicModule = relativeName.startsWith(PUBLIC_MODULE_PREFIX)
  const isJavaScriptModule = relativeName.endsWith('.mjs')

  if (isPublicModule && isJavaScriptModule) {
    const generatedFile = resolve(repository, 'generated', relativeName)
    const hasGeneratedFile = existsSync(generatedFile)

    if (hasGeneratedFile && !existsSync(logicalFile)) {
      return generatedFile
    }
  }

  return logicalFile
}
