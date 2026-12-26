import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const names = ['one.h', 'two.hpp', 'sub/three.h', 'sub/four.cc', 'five.txt']
const lines = [
  'int value;',
  'int value; // NOLINT',
  '// NOLINTNEXTLINE(x)',
  '// NOLINTBEGIN',
  '// NOLINTEND',
  '// NOLINTED',
  'xNOLINT',
  '#include <vector>',
  '#include "one.h"',
  '  #include "two.hpp"',
  '#include "sub/three.h"',
  '#include "../one.h"',
  '#include "three.h"',
  '#include   "four.cc"',
  '#include"one.h"',
  '',
]
const compiler = `#!/bin/sh
folder=$(dirname "$0")
printf '%s\\n' "$@" | sed 's#/[^ ]*/goonk-cpp-[^/]*/#BINARY/#' >> "$folder/calls"
[ -f "$folder/broken" ] && exit 3
for last; do :; done
printf '#!/bin/sh\\necho run >> "%s/calls"\\n' "$folder" > "$last"
chmod +x "$last"
`

function inFolder(action) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'cpp-case-')))
  try {
    return action(root)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

function plant(root, plan) {
  for (const [name, text] of Object.entries(plan)) {
    const target = path.join(root, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, text)
  }
}

const relative = (root, value) =>
  JSON.stringify(value).replace(
    new RegExp(`[^" ]*?${path.basename(root)}/`, 'g'),
    'ROOT/',
  )

const calls = (root) => {
  const file = path.join(root, 'tool/calls')
  if (!fs.existsSync(file)) return null
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .map((line) =>
      line.replace(root, 'ROOT').replace(/^-I.*(?=\/work\/)/, '-I'),
    )
}

const check = (plan, argv) => (module) =>
  inFolder((root) => {
    plant(root, plan)
    const roots = [path.join(root, 'lib'), path.join(root, 'absent')]
    const events = []
    const log = {
      log: (...parts) => events.push(['log', ...parts]),
      error: (...parts) => events.push(['error', ...parts]),
    }
    const options = { roots, headerRoots: roots, testDir: roots[1] }
    return relative(root, [
      module.checkNoLintAnnotations(roots),
      module.findIncludeCycles(roots),
      module.runCppQualityGate(argv, log, options),
      events,
    ])
  })

const compile = (plan, broken) => (module) =>
  inFolder((root) => {
    plant(root, { 'tool/cc': compiler, ...plan })
    if (broken) plant(root, { 'tool/broken': '' })
    const tool = path.join(root, 'tool/cc')
    fs.chmodSync(tool, 0o755)
    const before = fs
      .readdirSync(tmpdir())
      .filter((name) => /^goonk-cpp-/.test(name)).length
    let result
    try {
      result = module.runStandaloneSanitizerTests(path.join(root, 'lib'), tool)
    } catch (error) {
      result = ['stopped', error.status]
    }
    const after = fs
      .readdirSync(tmpdir())
      .filter((name) => /^goonk-cpp-/.test(name)).length
    return [result, calls(root), after - before]
  })

export default function* cppQualityCases() {
  const random = createRandom(34)
  yield ['no source', compile({}, false)]
  yield [
    'two standalone tests',
    compile(
      {
        'lib/BStandalone.cpp': '',
        'lib/deep/AStandalone.cpp': '',
        'lib/other.cpp': '',
        'lib/CStandalone.cc': '',
      },
      false,
    ),
  ]
  yield ['failed compilation', compile({ 'lib/AStandalone.cpp': '' }, true)]
  for (let index = 0; index < 2_000; index++) {
    const plan = Object.fromEntries(
      names
        .filter(() => random.next(4))
        .map((name) => [
          `lib/${name}`,
          Array.from({ length: random.next(5) }, () =>
            random.next(4) ? random.pick(lines.slice(7)) : random.pick(lines),
          ).join(random.pick(['\n', '\r\n'])),
        ]),
    )
    const argv = random.pick([[], ['--run-standalone'], ['--other']])
    yield [JSON.stringify([plan, argv]), check(plan, argv)]
  }
}
