import { execFileSync } from 'node:child_process'
import nodeFs from 'node:fs'
import path from 'node:path'
import {
  cppCommentBaselinePath,
  inventoryCppComments,
  runCppCommentRatchet,
} from './cpp-comment-ratchet.mjs'

const args = process.argv.slice(2)

const git = (gitArgs: readonly string[]): string =>
  execFileSync('git', gitArgs, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

const root = git(['rev-parse', '--show-toplevel']).trim()
const target = path.join(root, cppCommentBaselinePath)
const baseIndex = args.indexOf('--base')
const base = baseIndex < 0 ? undefined : args[baseIndex + 1]

function previousBaseline(): string | null | undefined {
  if (base === undefined) return undefined

  if (!/^[a-f0-9]{40}$/.test(base)) throw Error('Base must be a full Git SHA.')

  try {
    return git(['show', `${base}:${cppCommentBaselinePath}`])
  } catch {
    return null
  }
}

try {
  const names = git(['-C', root, 'ls-files', '-z']).split('\0')
  runCppCommentRatchet({
    mode: args[0],
    report: inventoryCppComments(names, (name: string): string =>
      nodeFs.readFileSync(path.join(root, name), 'utf8'),
    ),
    baselineText: nodeFs.existsSync(target)
      ? nodeFs.readFileSync(target, 'utf8')
      : null,
    previousText: previousBaseline(),
    writeBaseline: (report: unknown): void =>
      nodeFs.writeFileSync(target, `${JSON.stringify(report, null, 2)}\n`),
    log: (message: string): void => console.log(message),
  })
} catch (error) {
  if (!(error instanceof Error)) {
    throw new Error('Invalid C++ comment report')
  }

  console.error(error.message)
  process.exitCode = 1
}
