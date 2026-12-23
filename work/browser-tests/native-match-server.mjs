import { execFile, execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { unpackBaseGame } from '../../scripts/base-game.mjs'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const catalogueStart = 'GOONK_SCENARIOS '
const listening = 'Hosted match listening'
const gatewayKeyBytes = 32
const journalLength = 20
const longestStart = 120_000
const hiddenPacks = ['hota-comp', 'tow-comp', 'tow-hota-comp']
const activePacks = [
  'level8units',
  'creatures',
  'messengersandemissaries',
  'stackexperience',
  'mithril',
]
const every = (names, value) =>
  Object.fromEntries(names.map((name) => [name, value]))
const modSettings = {
  activePreset: 'default',
  presets: {
    default: {
      mods: [
        'core',
        'vcmi',
        'goonk',
        'wake-of-gods',
        'third-upgrades',
        'tum-era',
      ],
      settings: {
        'wake-of-gods': every(activePacks, true),
        'third-upgrades': every(hiddenPacks, false),
      },
    },
  },
}

const macFolder = 'Library/Application Support/vcmi'
const folders =
  process.platform === 'darwin'
    ? { game: macFolder, data: macFolder, config: `${macFolder}/config` }
    : { game: 'game/vcmi', data: 'data/vcmi', config: 'config/vcmi' }

function installGame(folder, scenario) {
  const game = path.join(folder, folders.game)
  const maps = path.join(game, 'Maps')
  unpackBaseGame(path.join(repository, 'game-data'), game)
  cpSync(path.join(repository, 'mod'), path.join(game, 'Mods'), {
    recursive: true,
  })
  if (scenario) {
    rmSync(maps, { recursive: true, force: true })
    mkdirSync(maps)
    writeFileSync(path.join(maps, 'Hosted-Journey.vmap'), scenario)
  } else cpSync(path.join(repository, 'maps'), maps, { recursive: true })
  execFileSync('python3', [
    path.join(repository, 'scripts/normalize-map-instances.py'),
    maps,
  ])
  mkdirSync(path.join(folder, folders.config), { recursive: true })
  writeFileSync(
    path.join(folder, folders.config, 'modSettings.json'),
    JSON.stringify(modSettings),
  )
}

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  probe.close()
  await once(probe, 'close')
  return port
}

function packet(text) {
  const header = Buffer.alloc(4)
  header.writeUInt32LE(text.length)
  return Buffer.concat([header, Buffer.from(text)])
}

async function untilListening(child, journal) {
  const lines = createInterface({ input: child.stdout })
  createInterface({ input: child.stderr }).on('line', (line) =>
    journal.push(line),
  )
  const ready = new Promise((resolve, reject) => {
    lines.on('line', (line) => {
      journal.push(line)
      if (line.includes(listening)) resolve()
    })
    child.once('exit', (code) =>
      reject(
        new Error(
          `The match server left with ${code}\n${journal.slice(-journalLength).join('\n')}`,
        ),
      ),
    )
  })
  const signal = AbortSignal.timeout(longestStart)
  await Promise.race([
    ready,
    once(signal, 'abort').then(() => {
      throw new Error('The match server never listened')
    }),
  ])
}

export function openNativeMatchServer(program, { scenario } = {}) {
  const folder = mkdtempSync(path.join(tmpdir(), 'goonk-match-server-'))
  const key = randomBytes(gatewayKeyBytes).toString('base64url')
  const checkpoint = path.join(folder, folders.data, 'Saves/Hosted-Turn.vsgm1')
  const journal = []
  const env = {
    PATH: process.env.PATH,
    HOME: folder,
    XDG_DATA_HOME: path.join(folder, 'data'),
    XDG_CONFIG_HOME: path.join(folder, 'config'),
    XDG_CACHE_HOME: path.join(folder, 'cache'),
    XDG_DATA_DIRS: path.join(folder, 'game'),
    GOONK_HOSTED_GATEWAY_KEY: key,
  }
  let running
  installGame(folder, scenario)
  return {
    journal,
    saved: () => existsSync(checkpoint),
    running: () => Boolean(running),
    async scenarios(players) {
      const { stdout } = await promisify(execFile)(
        program,
        ['--hosted-scenarios-size', String(players)],
        { env, maxBuffer: 1 << 26 },
      )
      const line = stdout
        .split('\n')
        .find((text) => text.startsWith(catalogueStart))
      return JSON.parse(line.slice(catalogueStart.length))
    },
    async start({ scenario, factions, seats }) {
      const port = await freePort()
      const source = existsSync(checkpoint)
        ? ['--hosted-restore']
        : [
            '--hosted-map',
            scenario,
            '--hosted-factions',
            JSON.stringify(factions),
          ]
      const child = spawn(
        program,
        [...source, '--hosted-seats', seats.join(''), '--port', String(port)],
        { env, stdio: ['ignore', 'pipe', 'pipe'] },
      )
      running = { child, port }
      await untilListening(child, journal)
    },
    join(seat) {
      const stream = connect(running.port, '127.0.0.1')
      stream.setNoDelay(true)
      stream.write(packet(`${seat}${key}`))
      return stream
    },
    async stop() {
      if (!running) return
      const { child } = running
      running = undefined
      if (child.exitCode !== null) return
      child.kill()
      await once(child, 'exit')
    },
    remove: () => rmSync(folder, { recursive: true, force: true }),
  }
}
