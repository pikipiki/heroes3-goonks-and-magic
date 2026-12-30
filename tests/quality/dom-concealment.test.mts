import { expect, it } from 'vitest'
import { concealments, possibleValues } from './dom-concealment.mjs'

const found = (css: string): string[] =>
  concealments(css, 'web/panel.css').map(
    ({ declaration }: { declaration: string }) => declaration,
  )

it.each([
  'opacity: 0',
  'opacity: 0.0',
  'opacity: 0%',
  'opacity: -1',
  'filter: blur(2px) opacity(0)',
  'clip-path: inset(50%)',
  'clip-path: inset(0 100% 0 0)',
  'clip-path: inset(100% 0 0)',
  'clip-path: inset(50% round 4px)',
  'clip-path: circle(0)',
  'clip-path: circle(0px at 50% 50%)',
  'clip-path: ellipse(0 40%)',
  'clip-path: polygon(0 0, 0 0, 0 0)',
  'clip-path: polygon(evenodd, 0 0, 100% 0, 50% 0)',
  'clip: rect(0 0 0 0)',
  'clip: rect(1px, 1px, 1px, 1px)',
  'clip: rect(0px, 40px, 0px, 0px)',
  'text-indent: -9999px',
  'text-indent: -100em',
  'left: -100vw',
  'right: 9999px',
  'inset: 0 auto auto -200%',
  'margin-left: -2000px',
  'translate: -100vw',
  'transform: translate(-100%, 0)',
  'transform: rotate(3deg) translatex(1200px)',
  'transform: scale(0)',
  'transform: scaley(0)',
  'scale: 1 0',
])('reports %s', (declaration) => {
  expect(found(`.panel { ${declaration}; }`)).toEqual([declaration])
})

it.each([
  'opacity: 0.01',
  'opacity: var(--fade)',
  'filter: opacity(0.4)',
  'filter: drop-shadow(0 0 0)',
  'clip-path: none',
  'clip-path: inherit',
  'clip-path: inset(var(--chrome, 56px) 0 0)',
  'clip-path: inset(10% 20% 30%)',
  'clip-path: inset(50px)',
  'clip-path: circle(40%)',
  'clip-path: path("M0 0")',
  'clip-path: polygon(0 0, 100% 0, 50% 100%)',
  'clip: auto',
  'clip: rect(0, 40px, 40px, 0)',
  'clip: rect(auto, auto, auto, auto)',
  'left: 100%',
  'left: -8px',
  'top: calc(100% - 4px)',
  'margin: 0 auto',
  'margin-top: -2em',
  'line-height: 1000px',
  'width: 0',
  'translate: 50% 0',
  'transform: none',
  'transform: translate(-50%, -50%) scale(1.05)',
  'transform: rotate(0)',
  'scale: 1.1',
])('accepts %s', (declaration) => {
  expect(found(`.panel { ${declaration}; }`)).toEqual([])
})

it('describes where the concealment sits and ignores vendor prefixes and case', () => {
  const css = `@layer screen {
  @container app (orientation: landscape) {
    .panel > button,
    .hint { COLOR: red; -webkit-Clip-Path: INSET(50%); }
  }
}`

  expect(concealments(css, 'web/panel.css')).toEqual([
    {
      file: 'web/panel.css',
      scope:
        '@layer screen › @container app (orientation: landscape) › .panel > button, .hint',
      declaration: 'clip-path: inset(50%)',
      line: 4,
    },
  ])
})

it.each([
  ['opacity: var(--fade)', '--fade: 0'],
  ['opacity: var(--fade, 0)', '--fade: 1'],
  ['opacity: var(--fade)', '--fade: var(--level); --level: 0'],
  ['filter: blur(2px) opacity(var(--fade))', '--fade: 0%'],
  ['clip-path: inset(var(--top) 0 var(--bottom))', '--top: 40%; --bottom: 60%'],
  ['left: var(--away)', '--away: 0; --away: -100vw'],
])('reports %s when %s', (declaration, variables) => {
  expect(found(`.app { ${variables} } .panel { ${declaration}; }`)).toEqual([
    declaration,
  ])
})

it.each([
  ['opacity: var(--fade)', '--fade: 0.4'],
  ['opacity: var(--fade, 1)', '--other: 0'],
  ['opacity: var(--fade)', '--fade: var(--fade)'],
  ['left: var(--away)', '--away: -8px'],
])('accepts %s when %s', (declaration, variables) => {
  const css = `.app { ${variables} } .panel { ${declaration} }`

  expect(concealments(css, 'web/panel.css')).toEqual([])
})

it('tries every known value of each variable and its fallback', () => {
  const variables = new Map([
    ['--row', new Set(['1px', '2px'])],
    ['--column', new Set(['3px'])],
  ])

  expect(
    possibleValues('var(--row) var(--column, var(--row))', variables),
  ).toEqual(['1px 3px', '1px 1px', '1px 2px', '2px 3px', '2px 1px', '2px 2px'])
  expect(possibleValues('var(--row', variables)).toEqual(['var(--row'])
})
