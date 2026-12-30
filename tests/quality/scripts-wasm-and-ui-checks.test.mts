import { expect, it } from 'vitest'
import {
  importsUiLibrary,
  importantViolations,
  muiOnlyViolations,
  nativeActionViolations,
  requiresUiLibrary,
  violations,
} from '../../scripts/check-ui-components.mjs'
import { exportedI32Constant } from '../../scripts/wasm-constant.mjs'

function encodeLebUnsigned(value: number): number[] {
  const out: number[] = []
  let remaining = value

  do {
    let part = remaining & 127

    remaining >>>= 7

    if (remaining) part |= 128

    out.push(part)
  } while (remaining)

  return out
}

function section(kind: number, payload: number[]): number[] {
  return [kind, ...encodeLebUnsigned(payload.length), ...payload]
}

function wasmModule(sections: number[][]): Uint8Array {
  return Uint8Array.from([
    0x00,
    0x61,
    0x73,
    0x6d,
    0x01,
    0x00,
    0x00,
    0x00,
    ...sections.flat(),
  ])
}

function exportSection(entries: [string, number, number][]): number[] {
  const payload = [...encodeLebUnsigned(entries.length)]

  for (const [name, kind, index] of entries) {
    const encoded = Buffer.from(name, 'utf8')

    payload.push(
      ...encodeLebUnsigned(encoded.length),
      ...encoded,
      kind,
      ...encodeLebUnsigned(index),
    )
  }

  return section(7, payload)
}

function codeSection(bodies: number[][]): number[] {
  const payload = [...encodeLebUnsigned(bodies.length)]

  for (const body of bodies) {
    payload.push(...encodeLebUnsigned(body.length), ...body)
  }

  return section(10, payload)
}

it('decodes positive, negative, return-prefixed and imported-offset WASM i32 constants', () => {
  const positive = wasmModule([
    section(0, [1, 2]),
    exportSection([
      ['other', 0, 0],
      ['abi', 0, 1],
    ]),
    codeSection([
      [0x00, 0x41, 0x01, 0x0b],
      [0x00, 0x41, 0x02, 0x0f, 0x0b],
    ]),
  ])

  expect(exportedI32Constant(positive, 'abi')).toBe(2)

  const negative = wasmModule([
    exportSection([['neg', 0, 3]]),
    codeSection([[0x00, 0x41, 0x7e, 0x0b]]),
  ])

  expect(exportedI32Constant(negative, 'neg', 3)).toBe(-2)

  const maxSigned = wasmModule([
    exportSection([['big', 0, 0]]),
    codeSection([[0x00, 0x41, 0xff, 0xff, 0xff, 0xff, 0x07, 0x0b]]),
  ])

  expect(exportedI32Constant(maxSigned, 'big')).toBe(2147483647)
})

it('rejects malformed WASM headers, sections, exports, bodies and overflows', () => {
  expect(() => exportedI32Constant([1, 2, 3], 'abi')).toThrow(/header/)
  expect(() => exportedI32Constant(wasmModule([[7, 20, 1]]), 'abi')).toThrow(
    /section size/,
  )
  expect(() =>
    exportedI32Constant(wasmModule([section(1, [])]), 'abi'),
  ).toThrow(/missing exports/)
  expect(() =>
    exportedI32Constant(wasmModule([section(7, [1, 10, 0x61])]), 'abi'),
  ).toThrow(/export name/)
  expect(() =>
    exportedI32Constant(wasmModule([exportSection([['abi', 1, 0]])]), 'abi'),
  ).toThrow(/not a function/)
  expect(() =>
    exportedI32Constant(wasmModule([exportSection([['other', 0, 0]])]), 'abi'),
  ).toThrow(/missing defined function/)
  expect(() =>
    exportedI32Constant(wasmModule([exportSection([['abi', 0, 0]])]), 'abi'),
  ).toThrow(/missing code/)
  expect(() =>
    exportedI32Constant(
      wasmModule([
        exportSection([['abi', 0, 2]]),
        codeSection([[0x00, 0x41, 1, 0x0b]]),
      ]),
      'abi',
    ),
  ).toThrow(/function index/)
  expect(() =>
    exportedI32Constant(
      wasmModule([exportSection([['abi', 0, 0]]), section(10, [1, 20, 0x00])]),
      'abi',
    ),
  ).toThrow(/body size/)
})

it('rejects invalid WASM instructions, LEB128 overflows and truncated sections', () => {
  expect(() =>
    exportedI32Constant(
      wasmModule([
        exportSection([['abi', 0, 0]]),
        codeSection([[0x01, 0x41, 1, 0x0b]]),
      ]),
      'abi',
    ),
  ).toThrow(/local-free i32.const/)
  expect(() =>
    exportedI32Constant(
      wasmModule([
        exportSection([['abi', 0, 0]]),
        codeSection([[0x00, 0x41, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01, 0x0b]]),
      ]),
      'abi',
    ),
  ).toThrow(/i32 overflow/)
  expect(() =>
    exportedI32Constant(
      wasmModule([
        exportSection([['abi', 0, 0]]),
        codeSection([[0x00, 0x41, 1, 0x01, 0x0b]]),
      ]),
      'abi',
    ),
  ).toThrow(/unexpected instructions/)
  expect(() =>
    exportedI32Constant(
      wasmModule([section(7, [0x80, 0x80, 0x80, 0x80, 0x80, 0x00])]),
      'abi',
    ),
  ).toThrow(/invalid integer/)
  expect(() =>
    exportedI32Constant(
      wasmModule([section(7, [0xff, 0xff, 0xff, 0xff, 0x10])]),
      'abi',
    ),
  ).toThrow(/integer overflow/)
  expect(() =>
    exportedI32Constant(wasmModule([section(7, [])]), 'abi'),
  ).toThrow(/truncated section/)
})

it('detects UI library, MUI-only, native action and !important violations', () => {
  expect(
    requiresUiLibrary(
      'web/screen.mjs',
      'root.innerHTML = "<button>Go</button>"',
    ),
  ).toBe(true)
  expect(
    requiresUiLibrary(
      'src/components/Card.tsx',
      'export const Card = () => <Panel />',
    ),
  ).toBe(true)
  expect(
    requiresUiLibrary('web/ui/helper.mjs', 'root.innerHTML = "<button>"'),
  ).toBe(false)

  const page =
    "import { List } from '../containers/List'\nexport const Page = () => <List />"

  expect(requiresUiLibrary('src/pages/Page.tsx', page)).toBe(false)
  expect(requiresUiLibrary('src/pages/Page.tsx', `${page} <p>`)).toBe(true)
  expect(requiresUiLibrary('src/pages/Page.test.tsx', '<Page />')).toBe(false)
  expect(requiresUiLibrary('web/page.jsx', page)).toBe(false)
  expect(
    requiresUiLibrary(
      'src/components/material/Tabs/Tabs.tsx',
      "import Tabs from '@mui/material/Tabs'\nexport const tabs = <Tabs />",
    ),
  ).toBe(false)
  expect(
    requiresUiLibrary('src/providers/Scene.tsx', '<Scene.Provider />'),
  ).toBe(false)
  expect(
    importsUiLibrary(
      "import { createUIElement } from './ui/material-components.mjs'",
    ),
  ).toBe(true)

  const files = {
    'web/bad-screen.mjs': 'root.innerHTML = "<button>Hi</button>"',
    'web/good-screen.mjs':
      "import { renderMarkup } from './ui/material-components.mjs'; root.innerHTML = '<button>Hi</button>'",
    'web/native-btn.mjs': "document.createElement('button')",
    'src/ui/heroes-kit.mjs': 'export const x = () => <div />',
    'web/styles.css': '.a { color: red !important; }',
    'src/styles/theme-actions.mts':
      'export const theme = { border: "1px !important" }',
    'scripts/other.mjs': 'const ok = true',
  }

  const read: (file: keyof typeof files) => string = (file) => files[file]

  const list = Object.keys(files)

  expect(violations(list, read)).toEqual([
    'web/bad-screen.mjs',
    'web/native-btn.mjs',
  ])
  expect(muiOnlyViolations(list, read)).toEqual(['src/ui/heroes-kit.mjs'])
  expect(nativeActionViolations(list, read)).toEqual(['web/native-btn.mjs'])
  expect(importantViolations(list, read)).toEqual([
    'web/styles.css',
    'src/styles/theme-actions.mts',
  ])
})

it('recognizes the shared runtime import of the typed native renderer', () => {
  const runtime = "import { renderMaterialNodes } from './mui-runtime.mjs'"
  const source = `${runtime}\ndocument.createElement('button')`
  const nativeRenderer = 'src/browser/ui/render.mts'
  const unrelated = 'src/browser/unrelated.mts'

  expect(violations([nativeRenderer], () => source)).toEqual([])
  expect(violations([unrelated], () => source)).toEqual([unrelated])
  expect(
    violations([nativeRenderer], () => "document.createElement('button')"),
  ).toEqual([nativeRenderer])
})

it('checks native JSX in TypeScript without mistaking type parameters for markup', () => {
  const sources = {
    'src/components/game/FittedText/FittedText.tsx':
      'export const useFit = () => useState<number>(0)',
    'src/components/game/Box/Box.tsx': 'export const NativeBox = () => <div />',
    'src/components/game/Input/Input.tsx':
      'export const NativeInput = () => React.createElement("input")',
    'src/components/game/Modal/Modal.tsx':
      'export const Modal = () => <Dialog><Box value={useState<number>(0)} /></Dialog>',
  }

  const readSource: (file: keyof typeof sources) => string = (file) =>
    sources[file]

  expect(muiOnlyViolations(Object.keys(sources), readSource)).toEqual([
    'src/components/game/Box/Box.tsx',
    'src/components/game/Input/Input.tsx',
  ])
})
