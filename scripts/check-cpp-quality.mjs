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

function collectCppFiles(directory) {
  if (!nodeFs.existsSync(directory)) return []
  const files = []
  for (const entry of nodeFs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...collectCppFiles(full))
    else if (/\.(?:h|hpp|cpp|cc)$/.test(entry.name)) files.push(full)
  }
  return files.sort()
}

export function checkNoLintAnnotations(roots = eraRoots) {
  const violations = []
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

export function findIncludeCycles(roots = eraRoots.slice(0, 2)) {
  const allFiles = roots.flatMap(collectCppFiles)
  const known = new Set(allFiles)
  const graph = new Map()
  for (const file of allFiles) {
    const text = nodeFs.readFileSync(file, 'utf8')
    const edges = []
    for (const match of text.matchAll(/^\s*#include\s+"([^"]+)"/gm)) {
      const target = path.resolve(path.dirname(file), match[1])
      if (known.has(target)) edges.push(target)
    }
    graph.set(file, edges)
  }
  const state = new Map()
  const stack = []
  const cycles = []
  const visit = (node) => {
    state.set(node, 1)
    stack.push(node)
    for (const next of graph.get(node) || []) {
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
  testDir = path.join(repoRoot, 'work/vcmi-wasm/test/era'),
  compiler = process.env.CXX || 'clang++',
) {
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

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const nolints = checkNoLintAnnotations()
  if (nolints.length) {
    console.error(`Forbidden NOLINT annotations:\n${nolints.join('\n')}`)
    process.exit(1)
  }
  const cycles = findIncludeCycles()
  if (cycles.length) {
    console.error(
      `Header include cycles detected:\n${cycles.map((chain) => chain.join(' -> ')).join('\n')}`,
    )
    process.exit(1)
  }
  let standaloneCount = 0
  if (process.argv.includes('--run-standalone')) {
    standaloneCount = runStandaloneSanitizerTests()
  }
  console.log(
    `PASS C++ quality gate: 0 NOLINT, 0 include cycles, ${standaloneCount} standalone ASan/UBSan test(s) executed.`,
  )
}
