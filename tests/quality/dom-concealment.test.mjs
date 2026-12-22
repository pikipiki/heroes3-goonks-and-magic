import { expect, it } from 'vitest'
import { concealments } from './dom-concealment.mjs'

const found = (css) =>
  concealments(css, 'web/panel.css').map(({ declaration }) => declaration)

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
