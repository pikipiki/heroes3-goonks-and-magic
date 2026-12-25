import { afterEach, expect, it } from 'vitest'
import {
  MAP_SIZES,
  readMapDraft,
  withPlayers,
} from '../../generated/web/random-map-draft.mjs'

const DRAFT_KEY = 'heroes-goonk.lobby-draft'
const FIRST_DRAFT = {
  players: 2,
  humans: 1,
  size: MAP_SIZES.extraLarge,
  underground: false,
}

afterEach(() => {
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

it('starts from the first draft when nothing was saved', () => {
  expect(readMapDraft()).toEqual(FIRST_DRAFT)
})

it.each(['', 'null', '[2,1]', '{broken'])(
  'starts from the first draft with « %s »',
  (saved) => {
    sessionStorage.setItem(DRAFT_KEY, saved)

    expect(readMapDraft()).toEqual(FIRST_DRAFT)
  },
)

it.each([
  ['[4,2,72,1,3]', { players: 4, humans: 2, size: 72, underground: true }],
  ['[12,9,50,0]', { ...FIRST_DRAFT, players: 8, humans: 8 }],
  ['["many",null,36,0]', { ...FIRST_DRAFT, size: 36 }],
])('reads the saved draft %s', (saved, expected) => {
  sessionStorage.setItem(DRAFT_KEY, saved)

  expect(readMapDraft()).toEqual(expected)
})

it('prefers the draft of the address', () => {
  sessionStorage.setItem(DRAFT_KEY, '[4,2,72,1]')
  history.replaceState(null, '', '/?custom-game=[3,1,36,0]')

  expect(readMapDraft()).toEqual({
    players: 3,
    humans: 1,
    size: 36,
    underground: false,
  })
})

it('returns to one human when the players no longer hold them all', () => {
  const draft = { ...FIRST_DRAFT, players: 6, humans: 5 }

  expect(withPlayers(draft, 5)).toEqual({ ...draft, players: 5 })
  expect(withPlayers(draft, 4)).toEqual({ ...draft, players: 4, humans: 1 })
})
