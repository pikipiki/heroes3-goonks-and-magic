import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findBrowserModuleFile } from './browser-module-resolution.mts'

import type { LoadHookSync, ResolveHookSync } from 'node:module'

const REPOSITORY = resolve(import.meta.dirname, '..')
const FILE_SPECIFIER = /^(?:file:|\/|\.{1,2}\/)/u

function logicalUrl(
  specifier: string,
  parent: string | undefined,
): URL | undefined {
  if (specifier.startsWith('file:')) {
    return new URL(specifier)
  }

  if (parent?.startsWith('file:') && FILE_SPECIFIER.test(specifier)) {
    return new URL(specifier, parent)
  }

  return undefined
}

export function createBrowserModuleHooks(repository: string): {
  resolve: ResolveHookSync
  load: LoadHookSync
} {
  const resolveBrowserImport: ResolveHookSync = (specifier, context, next) => {
    const logical = logicalUrl(specifier, context.parentURL)

    if (logical) {
      const pathname = fileURLToPath(logical)
      const moduleFile = findBrowserModuleFile(repository, pathname)

      if (moduleFile !== pathname) {
        const address = logical.href

        return { url: address, shortCircuit: true }
      }
    }

    return next(specifier, context)
  }

  const loadBrowserImport: LoadHookSync = (address, context, next) => {
    if (address.startsWith('file:')) {
      const pathname = fileURLToPath(address)
      const moduleFile = findBrowserModuleFile(repository, pathname)

      if (moduleFile !== pathname) {
        const source = readFileSync(moduleFile, 'utf8')

        return { format: 'module', source, shortCircuit: true }
      }
    }

    return next(address, context)
  }

  const hooks = { resolve: resolveBrowserImport, load: loadBrowserImport }

  return hooks
}

registerHooks(createBrowserModuleHooks(REPOSITORY))
