import { createRequire } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import { henchmanSheetSource } from '../web/henchman-sheet.mjs'
import { setLanguage } from '../web/i18n.mjs'
import type { LoadJsdom } from './quality/hero-mana.test.types.mts'
import type {
  Henchman,
  HenchmanSheetOptions,
  SheetUnit,
} from '../src/browser/henchman-sheet.types.mts'

setLanguage('fr')

const hero: {
  henchman: Henchman<SheetUnit> & { alive: boolean; canEquipBanner?: boolean }
  picked?: { name: string }
} = {
  henchman: {
    revision: 1,
    unit: {
      name: '<Peasant>',
      attack: 1,
      defense: 1,
      damageMin: 2,
      damageMax: 3,
      health: 51,
      speed: 3,
    },
    alive: false,
    level: 1,
    experience: 0,
    nextLevel: 10,
    resurrectionCost: 20,
    canResurrect: true,
    candidates: [
      { slot: 0, name: 'Paysan', available: true },
      { slot: 1, name: 'Émissaire', available: false },
    ],
  },
}

const require: LoadJsdom = createRequire(
  new URL('./quality/package.json', import.meta.url),
)
const { JSDOM } = require('jsdom')
const dom = new JSDOM()

globalThis.document = dom.window.document

function readHenchmanMarkup(
  hero: { henchman?: Henchman<SheetUnit>; picked?: unknown },
  options?: HenchmanSheetOptions<SheetUnit>,
): string {
  return henchmanSheetSource(hero, options)?.outerHTML ?? ''
}

test('Henchman sheet exposes native resurrection cost, progression, candidates and escaped names', () => {
  const markup = readHenchmanMarkup(hero, { canAct: true })

  assert(markup.includes('&lt;Peasant&gt;'))
  assert(!markup.includes('<Peasant>'))
  assert(markup.includes('20 or'))
  assert(markup.includes('10 XP avant'))
  assert.match(markup, /<button data-henchman-action="2">/)
  assert.match(
    markup,
    /<button disabled="" data-henchman-action="0" data-henchman-slot="1"/,
  )
})
test('Henchman requests disable mutations while pending and cannot expose resurrection for living units', () => {
  assert.match(
    readHenchmanMarkup(hero, { canAct: true, pending: true }),
    /<button disabled="" data-henchman-action="2"/,
  )
  assert.match(
    readHenchmanMarkup(hero, { canAct: false }),
    /<button disabled="" data-henchman-action="1"/,
  )

  const living = structuredClone(hero)

  living.henchman.alive = true
  assert(
    !readHenchmanMarkup(living, { canAct: true }).includes(
      'data-henchman-action="2"',
    ),
  )
  assert.equal(readHenchmanMarkup({}), '')
})
test('Banner ownership and all nine styles use native availability and existing revisioned actions', () => {
  const equipped = structuredClone(hero)

  Object.assign(equipped.henchman, {
    bannerEnabled: true,
    bannerStyle: 7,
    canReturnBanner: true,
  })

  const markup = readHenchmanMarkup(equipped, { canAct: true })

  assert.equal((markup.match(/data-henchman-action="4"/g) || []).length, 9)
  assert.match(
    markup,
    /<button disabled="" data-henchman-action="4" data-henchman-slot="7" aria-pressed="true"/,
  )
  assert.match(markup, /<button data-henchman-action="5">/)
  assert.match(
    readHenchmanMarkup(equipped, { canAct: true, pending: true }),
    /<button disabled="" data-henchman-action="5"/,
  )
  Object.assign(equipped.henchman, { bannerStyle: -1, canEquipBanner: false })
  assert.match(
    readHenchmanMarkup(equipped, { canAct: true }),
    /<button disabled="" data-henchman-action="3"/,
  )
  equipped.henchman.canEquipBanner = true
  assert.match(
    readHenchmanMarkup(equipped, { canAct: true }),
    /<button data-henchman-action="3">/,
  )
})
test('Held banner allows only its direct transfer while other companion mutations stay disabled', () => {
  const held = structuredClone(hero)

  held.picked = { name: 'Banner' }
  Object.assign(held.henchman, {
    bannerEnabled: true,
    bannerStyle: -1,
    canEquipHeldBanner: true,
    canEquipBanner: true,
  })

  const markup = readHenchmanMarkup(held, { canAct: true })

  assert.match(markup, /<button data-henchman-action="6">/)
  assert.match(markup, /<button disabled="" data-henchman-action="3"/)
  assert.match(markup, /<button disabled="" data-henchman-action="1"/)
  assert.match(
    readHenchmanMarkup(held, { canAct: true, pending: true }),
    /<button disabled="" data-henchman-action="6"/,
  )
})
