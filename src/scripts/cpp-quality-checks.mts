import { execFileSync } from 'node:child_process'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
)
const eraRoots = [
  path.join(repoRoot, 'work/vcmi-wasm/lib/era'),
  path.join(repoRoot, 'work/vcmi-wasm/server/era'),
  path.join(repoRoot, 'work/vcmi-wasm/test/era'),
]

function collectCppFiles(directory: string): string[] {
  if (!nodeFs.existsSync(directory)) return []

  const files: string[] = []
  for (const entry of nodeFs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...collectCppFiles(full))
    else if (/\.(?:h|hpp|cpp|cc)$/.test(entry.name)) files.push(full)
  }

  return files.sort()
}

export function checkNoLintAnnotations(
  roots: readonly string[] = eraRoots,
): string[] {
  const violations: string[] = []
  for (const root of roots) {
    for (const file of collectCppFiles(root)) {
      const lines = nodeFs.readFileSync(file, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (/\bNOLINT(?:NEXTLINE|BEGIN|END)?\b/.test(line)) {
          violations.push(`${path.relative(repoRoot, file)}:${idx + 1}`)
        }
      })
    }
  }

  return violations
}

function includesOf(file: string, known: ReadonlySet<string>): string[] {
  const text = nodeFs.readFileSync(file, 'utf8')
  const pattern = /^\s*#include\s+"([^"]+)"/gm

  return Array.from(text.matchAll(pattern), ([, ...groups]) =>
    path.resolve(path.dirname(file), groups.join('')),
  ).filter((target) => known.has(target))
}

export function findIncludeCycles(
  roots: readonly string[] = eraRoots.slice(0, 2),
): string[][] {
  const allFiles = roots.flatMap(collectCppFiles)
  const known = new Set(allFiles)
  const state = new Map<string, number>()
  const stack: string[] = []
  const cycles: string[][] = []

  const visit = (node: string): void => {
    state.set(node, 1)
    stack.push(node)
    for (const next of includesOf(node, known)) {
      const status = state.get(next) || 0
      if (status === 1) {
        const start = stack.indexOf(next)
        cycles.push(
          [...stack.slice(start), next].map((item) =>
            path.relative(repoRoot, item),
          ),
        )
      } else if (status === 0) {
        visit(next)
      }
    }

    stack.pop()
    state.set(node, 2)
  }

  for (const file of allFiles) {
    if (!state.get(file)) visit(file)
  }

  return cycles
}

export function runStandaloneSanitizerTests(
  testDir: string = path.join(repoRoot, 'work/vcmi-wasm/test/era'),
  compiler: string = process.env['CXX'] || 'clang++',
): number {
  const sources = collectCppFiles(testDir).filter((file) =>
    file.endsWith('Standalone.cpp'),
  )
  const outDir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-cpp-'))
  try {
    for (const source of sources) {
      const binary = path.join(outDir, path.basename(source, '.cpp'))
      execFileSync(
        compiler,
        [
          '-std=c++20',
          '-Wall',
          '-Wextra',
          '-Wpedantic',
          '-Werror',
          '-fsanitize=address,undefined',
          '-fno-omit-frame-pointer',
          `-I${path.join(repoRoot, 'work/vcmi-wasm/lib')}`,
          source,
          '-o',
          binary,
        ],
        { stdio: 'inherit' },
      )
      execFileSync(binary, [], { stdio: 'inherit' })
    }

    return sources.length
  } finally {
    nodeFs.rmSync(outDir, { recursive: true, force: true })
  }
}

export interface QualityOptions {
  readonly roots?: readonly string[]
  readonly headerRoots?: readonly string[]
  readonly testDir?: string
}

export function runCppQualityGate(
  argv: readonly string[],
  log: Pick<Console, 'log' | 'error'>,
  options: QualityOptions = {},
): number {
  const nolints = checkNoLintAnnotations(options.roots)
  if (nolints.length) {
    log.error(`Forbidden NOLINT annotations:\n${nolints.join('\n')}`)

    return 1
  }

  const cycles = findIncludeCycles(options.headerRoots)
  if (cycles.length) {
    log.error(
      `Header include cycles detected:\n${cycles.map((chain) => chain.join(' -> ')).join('\n')}`,
    )

    return 1
  }

  const standaloneCount = argv.includes('--run-standalone')
    ? runStandaloneSanitizerTests(options.testDir)
    : 0
  log.log(
    `PASS C++ quality gate: 0 NOLINT, 0 include cycles, ${standaloneCount} standalone ASan/UBSan test(s) executed.`,
  )

  return 0
}
