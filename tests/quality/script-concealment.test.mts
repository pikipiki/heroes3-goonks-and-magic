import { expect, it } from 'vitest'
import {
  collectScriptVariables,
  scriptConcealments,
} from './script-concealment.mjs'

const found: (source: string, file?: string) => string[] = (
  source,
  file = 'web/panel.jsx',
) => scriptConcealments(source, file).map(({ declaration }) => declaration)

it.each([
  ["const panel = { opacity: '0' }", 'opacity: 0'],
  ['const panel = { opacity: 0 }', 'opacity: 0'],
  ['const panel = { opacity: open ? 1 : (0) }', 'opacity: 0'],
  [
    "const panel = { '-webkit-clip-path': 'INSET(50%)' }",
    'clip-path: inset(50%)',
  ],
  ["const panel = { WebkitClipPath: 'inset(50%)' }", 'clip-path: inset(50%)'],
  ["const panel = { ['transform']: `scale(0)` }", 'transform: scale(0)'],
  ['const panel = { scale: 0 }', 'scale: 0'],
  ['const panel = { left: -9999 }', 'left: -9999px'],
  ["const panel = { textIndent: '-9999px' }", 'text-indent: -9999px'],
  ['const panel = <p style={{ opacity: 0 }} />', 'opacity: 0'],
  ["button.style.opacity = '0'", 'opacity: 0'],
  ["button.style['clipPath'] = 'circle(0)'", 'clip-path: circle(0)'],
  ["style.opacity = '0'", 'opacity: 0'],
  ["button.style.setProperty('opacity', '0')", 'opacity: 0'],
  [`host.innerHTML = '<p style="color:red;opacity:0">Gold</p>'`, 'opacity: 0'],
  [
    'const row = `<p style="width:${width}px;opacity:0">${name}</p>`',
    'opacity: 0',
  ],
])('reports %s', (source, declaration) => {
  expect(found(source)).toEqual([declaration])
})

it.each([
  'const panel = { opacity: 0.4 }',
  'const panel = { opacity: level }',
  'const panel = { opacity: open ? 1 : level }',
  'const point = { left: 0, top: -8, margin: 0 }',
  "const panel = { clipPath: `url(#${clip})`, transform: 'none' }",
  'const { opacity = 0 } = panel',
  "const panel = { ['opa' + 'city']: 0 }",
  "button.opacity = '0'",
  "button.dataset['opacity'] = '0'",
  "button.style.opacity += '0'",
  "getStyle().opacity = '0'",
  "button.style.setProperty('opacity')",
  "setProperty('opacity', '0')",
  'const row = `<p style="opacity:${level}">Gold</p>`',
  "const text = 'opacity: 0'",
])('accepts %s', (source) => {
  expect(found(source)).toEqual([])
})

it('names the owner of a hidden style and reads TypeScript sources', () => {
  const source = `const theme: Theme = {
  input: { opacity: 0 },
}
function hide(button: HTMLElement) {
  button.style.opacity = '0'
}
export default function () {
  button.style.opacity = '0'
}
button.style.opacity = '0'
`
  const finding = { file: 'src/theme.mts', declaration: 'opacity: 0' }

  expect(scriptConcealments(source, 'src/theme.mts')).toEqual([
    { ...finding, scope: 'theme › input', line: 2 },
    { ...finding, scope: 'hide', line: 5 },
    { ...finding, scope: 'default', line: 8 },
    { ...finding, scope: 'module', line: 10 },
  ])
})

it('collects the literal variables set by a script', () => {
  const source = `panel.style.setProperty('--fade', '0')
panel.style.setProperty('--width', width + 'px')
const row = <p style={{ '--fade': 1, color: 'red' }} />
const note = '<p style="opacity:var(--fade)">Gold</p>'`
  const variables = collectScriptVariables(source, 'web/panel.jsx', new Map())

  expect(variables).toEqual(new Map([['--fade', new Set(['0', '1'])]]))
  expect(
    scriptConcealments(source, 'web/panel.jsx', variables).map(
      ({ declaration }) => declaration,
    ),
  ).toEqual(['opacity: var(--fade)'])
})
