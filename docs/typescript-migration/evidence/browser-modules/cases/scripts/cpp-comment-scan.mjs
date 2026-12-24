import { createRandom } from '../../inputs.mjs'

const pieces = [
  '//',
  '/*',
  '*/',
  '\\',
  '\n',
  '"',
  "'",
  'R"(',
  'u8R"x(',
  ')x"',
  ')"',
  'LR"',
  'xR"(',
  "1'000",
  "0x.f'",
  'a',
  ' ',
  '\t',
  'int value;',
  ' NOLINT',
  'clang-format off',
  'Copyright',
  'é',
  '😀',
  '(',
]
const names = [
  'work/vcmi-wasm/lib/era/x.cpp',
  'work/vcmi-wasm/server/era/a/b.h',
  'work/vcmi-wasm/test/era/x.txt',
  'work/vcmi-wasm/lib/other/x.cc',
  'x/work/vcmi-wasm/lib/era/x.cc',
]

export default function* cppCommentScanCases() {
  const random = createRandom(25)
  for (const name of names)
    yield [name, (module) => module.cppCommentScope.test(name)]
  yield [
    'pattern',
    (module) => [module.cppCommentScope.source, module.cppCommentScope.flags],
  ]
  for (let index = 0; index < 40_000; index++) {
    const source = Array.from({ length: random.next(24) }, () =>
      random.pick(pieces),
    ).join('')
    yield [
      JSON.stringify(source),
      index % 2
        ? (module) => module.scanCppComments(source)
        : (module) => module.analyzeCppComments(source),
    ]
  }
}
