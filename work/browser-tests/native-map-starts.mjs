import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  createGatewayKey,
  freePort,
  installGame,
  listScenarios,
  serverEnvironment,
  untilListening,
} from './native-match-server.mjs'

export const knownFailures = ['MAPS/S_thelandofmagic_a', 'MAPS/XL_warzone_a']
const outline = (message) => {
  const lines = message.split('\n')
  return [...new Set([lines[0], lines.at(-1)])].join(' / ')
}
const quietSettings = {
  logging: { loggers: [{ domain: 'global', level: 'info' }] },
}
const playerCounts = [2, 3, 4, 5, 6, 7, 8]

export function mapStartProblems(maps, failures, known = knownFailures) {
  const failed = new Set(failures.map((failure) => failure.id))
  const listed = new Set(maps.map((map) => map.id))
  return [
    ...failures
      .filter((failure) => !known.includes(failure.id))
      .map(
        (failure) =>
          `${failure.id} does not start: ${outline(failure.message)}`,
      ),
    ...known
      .filter((name) => listed.has(name) && !failed.has(name))
      .map((name) => `${name} starts now: remove it from the known failures`),
    ...known
      .filter((name) => !listed.has(name))
      .map(
        (name) =>
          `${name} left the catalogue: remove it from the known failures`,
      ),
  ]
}

async function startMap({ program, game, port }, map) {
  const folder = mkdtempSync(path.join(game, 'match-'))
  cpSync(path.join(game, 'config'), path.join(folder, 'config'), {
    recursive: true,
  })
  const humans = map.seats.filter(({ human }) => human)
  const child = spawn(
    program,
    [
      '--hosted-map',
      map.id,
      '--hosted-seats',
      humans.map(({ color }) => color).join(''),
      '--port',
      String(port),
    ],
    {
      env: serverEnvironment(folder, createGatewayKey(), game),
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  const left = once(child, 'exit')
  try {
    await untilListening(child, [])
  } finally {
    child.kill('SIGKILL')
    await left
    rmSync(folder, { recursive: true, force: true })
  }
}

async function startMaps(program, game, simultaneous) {
  const env = serverEnvironment(game, createGatewayKey())
  const maps = []
  for (const players of playerCounts)
    maps.push(...(await listScenarios(program, env, players)))
  const waiting = [...maps]
  const failures = []
  const ports = await Promise.all(
    Array.from({ length: simultaneous }, () => freePort()),
  )
  await Promise.all(
    ports.map(async (port) => {
      while (waiting.length > 0) {
        const map = waiting.shift()
        await startMap({ program, game, port }, map).catch(({ message }) =>
          failures.push({ id: map.id, message }),
        )
      }
    }),
  )
  return { maps, failures }
}

export async function startEveryMap(program, simultaneous) {
  const game = mkdtempSync(path.join(tmpdir(), 'goonk-map-starts-'))
  try {
    installGame(game)
    writeFileSync(
      path.join(game, 'config/vcmi/settings.json'),
      JSON.stringify(quietSettings),
    )
    return await startMaps(program, game, simultaneous)
  } finally {
    rmSync(game, { recursive: true, force: true })
  }
}
