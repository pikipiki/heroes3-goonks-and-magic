import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs = []
const originalArgv = process.argv
const originalCwd = process.cwd()
const hookPermissions = 0o755
const permissionsMask = 0o777

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function createSyntheticTumTree(root) {
  const json5Dir = path.join(root, 'work/browser-tests/node_modules/json5')

  nodeFs.mkdirSync(json5Dir, { recursive: true })
  nodeFs.writeFileSync(
    path.join(root, 'work/browser-tests/package.json'),
    '{}\n',
  )
  nodeFs.writeFileSync(
    path.join(json5Dir, 'index.js'),
    'module.exports = { parse: JSON.parse };\n',
  )

  const writeJson = (rel, data) => {
    const file = path.join(root, rel)

    nodeFs.mkdirSync(path.dirname(file), { recursive: true })
    nodeFs.writeFileSync(file, JSON.stringify(data))
  }

  writeJson('mod/third-upgrades/mod.json', { settings: {} })
  writeJson('mod/third-upgrades/content/config/artifacts/book.json', {
    a1: { graphics: { bonus: 'b.png' }, bonuses: [{ type: 'MORALE' }] },
  })
  writeJson('mod/third-upgrades/content/config/artifacts/summoner_book.json', {
    a2: { graphics: { bonus: 's.png' }, bonuses: { keep: { type: 'LUCK' } } },
  })
  writeJson('mod/third-upgrades/content/config/spells/summons_book.json', {
    sp1: { levels: { base: { aiValue: 50, cost: 5 } } },
    sp2: {},
  })
  writeJson(
    'mod/third-upgrades/Mods/wog-comp/content/config/dwellings/sylvanStables.json',
    {},
  )
  writeJson('mod/third-upgrades/content/config/heroes/heroes_fix.json', {
    hero: 1,
  })
  writeJson('mod/tum-era/content/config/red-bones-dragon.json', {
    redBonesDragon: { abilities: { ab1: { icon: 'x.png', type: 'FLYING' } } },
  })
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  process.chdir(originalCwd)
  vi.resetModules()
  vi.doUnmock('node:child_process')
  vi.doUnmock('../../scripts/base-game.mjs')
  vi.doUnmock('../../scripts/copy-public-tree.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers check-migration-handover missing entry, missing lot, and valid pass', async () => {
  const stderrSpy = vi
    .spyOn(process.stderr, 'write')
    .mockImplementation(() => true)

  const runCheck = async (execImpl) => {
    process.exitCode = undefined
    vi.resetModules()
    vi.doMock('node:child_process', () => ({ execFileSync: execImpl }))
    await import('../../scripts/check-migration-handover.mjs')
  }

  await runCheck(() => '')

  expect(process.exitCode).toBe(1)

  await runCheck((_cmd, args) =>
    args[0] === 'diff' ? 'MIGRATION_TYPESCRIPT.md\0' : '# Migration\n',
  )

  expect(process.exitCode).toBe(1)

  await runCheck((_cmd, args) => {
    if (args[0] === 'diff') return 'MIGRATION_TYPESCRIPT.md\0'

    return '| Dernier relais | [P01-09](docs/typescript-migration/lots/P01-09.md) |\n'
  })

  expect(process.exitCode).toBe(1)

  await runCheck((_cmd, args) => {
    if (args[0] === 'diff') {
      return 'MIGRATION_TYPESCRIPT.md\0docs/typescript-migration/lots/P01-09.md\0'
    }

    return '# Migration\n\n| Dernier relais | [P01-09](docs/typescript-migration/lots/P01-09.md) |\n'
  })

  expect(process.exitCode).toBe(1)

  await runCheck((_cmd, args) => {
    if (args[0] === 'diff') {
      return 'MIGRATION_TYPESCRIPT.md\0docs/typescript-migration/lots/P01-09.md\0'
    }

    if (args[1] === ':docs/typescript-migration/lots/P01-09.md') {
      return '# P01-09\n\nTests exécutés et prochaine action.'
    }

    return '| Dernier relais | [P01-09](docs/typescript-migration/lots/P01-09.md) |\n'
  })

  expect(process.exitCode).toBeUndefined()
  expect(stderrSpy).toHaveBeenCalledTimes(4)

  for (const failure of [
    null,
    'missing object',
    {},
    { message: 'git failed' },
  ]) {
    await runCheck(() => {
      throw failure
    })

    expect(process.exitCode).toBe(1)
  }

  expect(stderrSpy).toHaveBeenLastCalledWith('git failed\n')
})

it('covers package-site and prepare-web in fresh and cached modes', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-pack-web-')

  process.chdir(tmp)

  const execZip = vi.fn()

  vi.resetModules()
  vi.doMock('node:child_process', () => ({ execFileSync: execZip }))
  await import('../../scripts/package-site.mjs')

  expect(execZip).toHaveBeenCalledWith(
    'zip',
    [
      '-q',
      '-r',
      expect.stringContaining('heroes-goonk-netlify-pages.zip'),
      '.',
    ],
    { cwd: 'dist', stdio: 'inherit' },
  )
  expect(logSpy).toHaveBeenCalled()

  nodeFs.mkdirSync(path.join(tmp, 'outputs'), { recursive: true })

  const preparer = nodeFs.readFileSync(
    path.join(repoRoot, 'scripts/prepare-web.mjs'),
    'utf8',
  )
  const archive = preparer.match(/const archive='(outputs\/[^']+)'/)?.[1]

  expect(archive).toBeDefined()

  nodeFs.writeFileSync(path.join(tmp, archive), 'tar-bytes')
  nodeFs.mkdirSync(path.join(tmp, 'game-data'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'game-data/manifest.json'), '{}')
  nodeFs.mkdirSync(path.join(tmp, 'mod/goonk'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'mod/readme.txt'), 'skip')
  nodeFs.mkdirSync(path.join(tmp, 'maps'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'maps/arena.vmap'), 'map')
  nodeFs.writeFileSync(path.join(tmp, 'maps/ignore.txt'), 'skip')

  const execTar = vi.fn(() => {
    nodeFs.mkdirSync(path.join(tmp, 'work/vcmi-wasm/emscripten/html5'), {
      recursive: true,
    })
    nodeFs.writeFileSync(
      path.join(tmp, 'work/vcmi-wasm/emscripten/html5/vcmiclient.wasm'),
      'wasm',
    )
  })
  const unpackSpy = vi.fn()
  const copySpy = vi.fn()

  const runPrepare = async () => {
    vi.resetModules()
    vi.doMock('node:child_process', () => ({ execFileSync: execTar }))
    vi.doMock('../../scripts/base-game.mjs', () => ({
      unpackBaseGame: unpackSpy,
    }))
    vi.doMock('../../scripts/copy-public-tree.mjs', () => ({
      copyPublicTree: copySpy,
    }))
    await import('../../scripts/prepare-web.mjs')
  }

  await runPrepare()

  expect(execTar).toHaveBeenCalledTimes(1)
  expect(unpackSpy).toHaveBeenCalledTimes(1)
  expect(copySpy).toHaveBeenCalledTimes(1)

  nodeFs.rmSync(path.join(tmp, 'game-data/manifest.json'))
  await runPrepare()

  expect(execTar).toHaveBeenCalledTimes(1)
  expect(unpackSpy).toHaveBeenCalledTimes(1)
})

it('covers normalize-tum library export and CLI entrypoint', async () => {
  const tmp = makeTempDir('goonk-norm-tum-')

  createSyntheticTumTree(tmp)
  process.chdir(tmp)

  vi.resetModules()
  process.argv = [originalArgv[0], 'other.mjs']

  const mod = await import('../../scripts/normalize-tum.mjs')

  mod.normalizeTum()

  const dragon = JSON.parse(
    nodeFs.readFileSync(
      path.join(tmp, 'mod/tum-era/content/config/red-bones-dragon.json'),
      'utf8',
    ),
  )

  expect(dragon.redBonesDragon.abilities.ab1.icon).toBeUndefined()

  createSyntheticTumTree(tmp)
  vi.resetModules()
  process.argv = [originalArgv[0], 'scripts/normalize-tum.mjs']
  await import('../../scripts/normalize-tum.mjs')

  vi.resetModules()
  process.argv = [originalArgv[0]]
  await import('../../scripts/normalize-tum.mjs')
})

it('covers pack-game-data and install-ui-hook fresh, backup, reinstall, and conflict paths', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

  vi.resetModules()
  vi.doMock('../../scripts/base-game.mjs', () => ({
    packBaseGame: () => ({ files: [{ size: 2097152 }, { size: 1048576 }] }),
  }))
  await import('../../scripts/pack-game-data.mjs')

  expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('2 fichiers'))

  const tmp = makeTempDir('goonk-hook-')
  const hooksDir = path.join(tmp, 'git-hooks')

  nodeFs.mkdirSync(path.join(tmp, '.githooks'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(tmp, '.githooks/pre-commit'),
    '#!/bin/sh\n# Installed by scripts/install-ui-hook.mjs;\n',
  )
  process.chdir(tmp)

  const runInstall = async () => {
    vi.resetModules()
    vi.doMock('node:child_process', () => ({ execFileSync: () => hooksDir }))
    await import('../../scripts/install-ui-hook.mjs')
  }

  await runInstall()
  await runInstall()

  nodeFs.writeFileSync(
    path.join(hooksDir, 'pre-commit'),
    '#!/bin/sh\necho old\n',
  )
  await runInstall()

  expect(nodeFs.existsSync(path.join(hooksDir, 'pre-commit.before-ui'))).toBe(
    true,
  )
  expect(
    nodeFs.statSync(path.join(hooksDir, 'pre-commit')).mode & permissionsMask,
  ).toBe(hookPermissions)
  expect(
    nodeFs.statSync(path.join(hooksDir, 'pre-commit.before-ui')).mode &
      permissionsMask,
  ).toBe(hookPermissions)

  nodeFs.writeFileSync(
    path.join(hooksDir, 'pre-commit'),
    '#!/bin/sh\necho new\n',
  )

  await expect(runInstall()).rejects.toThrow(/backup must be reviewed/)
})
