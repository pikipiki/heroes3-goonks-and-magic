import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function openSavedProfile(engine, options) {
  const profile = await mkdtemp(join(tmpdir(), 'goonk-profile-'))
  const context = await engine.launchPersistentContext(profile, options)
  const close = async () => {
    await context.close()
    await rm(profile, { recursive: true, force: true })
  }
  return { context, close }
}
