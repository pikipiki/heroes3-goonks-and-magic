import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { BrowserType } from '../../tests/quality/node_modules/playwright/test.mjs'

export async function openSavedProfile(
  engine: BrowserType,
  options: Parameters<BrowserType['launchPersistentContext']>[1],
) {
  const profile = await mkdtemp(join(tmpdir(), 'goonk-profile-'))
  const context = await engine.launchPersistentContext(profile, options)
  const close = async () => {
    await context.close()
    await rm(profile, { recursive: true, force: true })
  }
  return { context, close }
}
