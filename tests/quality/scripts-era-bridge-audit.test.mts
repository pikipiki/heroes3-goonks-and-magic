import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { auditTum } from '../../scripts/era-bridge/audit.mjs'
import { required } from '../../src/browser/required-value.mts'

const temporaryDirs: string[] = []

function makeTempDir(): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-audit-'))

  temporaryDirs.push(dir)

  return dir
}

function buildArchive(name: string, text: string): Buffer {
  const data = Buffer.from(text, 'latin1')
  const header = Buffer.alloc(124)

  header.write('LOD\0', 0, 'latin1')
  header.writeUInt32LE(1, 8)
  header.write(name, 92, 16, 'latin1')
  header.writeUInt32LE(124, 108)
  header.writeUInt32LE(data.length, 112)

  return Buffer.concat([header, data])
}

afterEach(() => {
  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary audit path'), {
      recursive: true,
      force: true,
    })
  }
})

it('audits a synthetic TUM directory with ready and invalid creatures, ERM scripts and banks', () => {
  const dir = makeTempDir()

  nodeFs.mkdirSync(path.join(dir, 'Data/Creatures'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Data/s'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Data/artifacts'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Lang'), { recursive: true })

  nodeFs.writeFileSync(
    path.join(dir, 'mod.json'),
    JSON.stringify({ mod_version: '1.0' }),
  )

  const traitRow = [
    'Test',
    'Tests',
    0,
    0,
    0,
    0,
    0,
    0,
    100,
    100,
    100,
    5,
    0,
    10,
    5,
    5,
    5,
    1,
    2,
    0,
    0,
    1,
    2,
  ].join('\t')

  nodeFs.writeFileSync(
    path.join(dir, 'Data/AmeCre.pac'),
    buildArchive('Crtraits.txt', `h\n${traitRow}`),
  )
  nodeFs.writeFileSync(
    path.join(dir, 'Data/Creatures/200.cfg'),
    'Town=0\nLevel=1\nStrikeAndReturn=1\n',
  )
  nodeFs.writeFileSync(
    path.join(dir, 'Data/Creatures/201.cfg'),
    'Town=-1\nUnknownFlag=99\n',
  )
  nodeFs.writeFileSync(
    path.join(dir, 'Data/s/test.erm'),
    '!!MA:U1/2;\n!!MA:U2/3;\n!!UN:T0/0/0/1;\n',
  )
  nodeFs.writeFileSync(path.join(dir, 'Data/artifacts/1.cfg'), 'Name=Test\n')
  nodeFs.writeFileSync(
    path.join(dir, 'Lang/TUM_CreatureBanks.json'),
    JSON.stringify({ RMG: { objectGeneration: { 16: { bank1: {} } } } }),
  )

  const report = auditTum(dir)

  expect(report.counts.creatureRows).toBe(1)
  expect(report.counts.creatureConfigs).toBe(2)
  expect(report.counts.artifactConfigs).toBe(1)
  expect(report.counts.creatureBanks).toBe(1)
  expect(report.counts.ermScripts).toBe(1)

  if (report.scripts[0] === undefined) {
    throw new Error('Missing audit script')
  }

  if (!('MA:U' in report.scripts[0].instructions)) {
    throw new Error('Missing audit instruction count')
  }

  expect(report.scripts[0].instructions['MA:U']).toBe(2)
})
