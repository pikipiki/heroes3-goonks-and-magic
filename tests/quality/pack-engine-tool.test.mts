import filesystem from 'node:fs'
import system from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { required as requiredValue } from '../../src/browser/required-value.mts'

import type { Mock } from 'vitest'

const originalArgv = process.argv
const originalCwd = process.cwd()
const temporaryDirs: string[] = []
const required = [
  'vcmiclient.js',
  'vcmiclient.wasm',
  'vcmiclient.data',
  'vcmiclient.data.js',
]
const payload = Buffer.from('synthetic archive bytes')

function fixture(): string {
  const root = filesystem.mkdtempSync(path.join(system.tmpdir(), 'pack-tool-'))

  temporaryDirs.push(root)
  process.chdir(root)

  const source = 'work/vcmi-wasm/emscripten/html5'

  filesystem.mkdirSync(source, { recursive: true })
  filesystem.mkdirSync('outputs')

  for (const name of required)
    filesystem.writeFileSync(path.join(source, name), 'fixture')

  return source
}

function mockTar(): Mock<(command: string, args: string[]) => void> {
  const exec = vi.fn((command: string, args: string[]) => {
    if (command !== 'tar') throw new Error(`Unexpected process: ${command}`)

    filesystem.writeFileSync(
      requiredValue(args[args.indexOf('-czf') + 1], 'archive path'),
      payload,
    )
  })

  vi.resetModules()
  vi.doMock('node:child_process', () => ({ execFileSync: exec }))

  return exec
}

afterEach(() => {
  process.argv = originalArgv
  process.chdir(originalCwd)
  vi.doUnmock('node:child_process')
  vi.restoreAllMocks()
  vi.resetModules()

  while (temporaryDirs.length)
    filesystem.rmSync(
      requiredValue(temporaryDirs.pop(), 'temporary engine directory'),
      { recursive: true, force: true },
    )
})

it('fails before invoking tar if any required output is absent', async () => {
  const source = fixture()

  for (const name of required) {
    filesystem.rmSync(path.join(source, name))

    const exec = mockTar()

    await expect(
      import('../../scripts/wasm-native/pack-engine.mts'),
    ).rejects.toThrow(`Missing engine output: html5/${name}`)
    expect(exec).not.toHaveBeenCalled()

    filesystem.writeFileSync(path.join(source, name), 'fixture')
  }
})

it('refuses to pack an output that names a folder of the build computer', async () => {
  const source = fixture()

  for (const folder of [system.homedir(), process.cwd()]) {
    const exec = mockTar()

    filesystem.writeFileSync(
      path.join(source, 'vcmiclient.wasm'),
      `fixture ${folder}/source.cpp`,
    )

    await expect(
      import('../../scripts/wasm-native/pack-engine.mts'),
    ).rejects.toThrow('Local path in engine output: html5/vcmiclient.wasm')
    expect(exec).not.toHaveBeenCalled()
  }
})

it('requests deterministic ownership and metadata, then hashes the produced archive', async () => {
  fixture()

  const archive = 'outputs/generic-fixture.tar.gz'

  process.argv = [process.execPath, 'pack-command', archive]

  const exec = mockTar()
  const output = vi.spyOn(console, 'log').mockImplementation(() => {})

  await import('../../scripts/wasm-native/pack-engine.mts')

  expect(exec).toHaveBeenCalledWith(
    'tar',
    [
      '--uid',
      '0',
      '--gid',
      '0',
      '--uname',
      'root',
      '--gname',
      'root',
      '--no-xattrs',
      '--no-mac-metadata',
      '-czf',
      archive,
      '-C',
      'work/vcmi-wasm/emscripten',
      'html5',
    ],
    { env: { ...process.env, COPYFILE_DISABLE: '1' }, stdio: 'inherit' },
  )
  expect(filesystem.readFileSync(archive)).toEqual(payload)

  const digest = createHash('sha256').update(payload).digest('hex')

  expect(output).toHaveBeenCalledWith(`${archive} ${digest}`)
})

it('uses the pinned default output path when no argument is supplied', async () => {
  fixture()
  process.argv = [process.execPath, 'pack-command']

  const exec = mockTar()
  const output = vi.spyOn(console, 'log').mockImplementation(() => {})

  await import('../../scripts/wasm-native/pack-engine.mts')

  const args = requiredValue(exec.mock.calls[0], 'tar invocation')[1]
  const archive = requiredValue(args[args.indexOf('-czf') + 1], 'archive path')

  expect(archive).toMatch(/^outputs\/.+\.tar\.gz$/)
  expect(filesystem.readFileSync(archive)).toEqual(payload)
  expect(output).toHaveBeenCalledWith(
    `${archive} ${createHash('sha256').update(payload).digest('hex')}`,
  )
})
