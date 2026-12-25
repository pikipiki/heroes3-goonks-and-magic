import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const FILE = 'src/components/town/TownNote/TownNote.tsx'

it.each([
  ['a marker', '<Box data-ready="" />'],
  ['a class', '<Box className="" />'],
  ['an expression', "<Portrait picture={''} />"],
  ['a choice', "<Box className={open ? 'open' : ''} />"],
  ['a fallback', "<Portrait creatureKey={creature.key ?? ''} />"],
  ['a marker in an object', "<Panel attributes={{ 'data-close': '' }} />"],
])('refuses an empty text in %s', (_name, code) => {
  expect(readabilityProblems(code, FILE)).toEqual(['goonk/filledProps'])
})

it.each([
  ['a marker written alone', '<Box data-ready />'],
  ['a decorative picture', '<img src="map.svg" alt="" />'],
  ['an empty field', "<Field value={typed ?? ''} />"],
  ['a filled prop', '<Box className="town" data-kind="note" />'],
  ['a missing prop', '<Box className={open ? OPEN : undefined} />'],
  ['an ordinary object', "<Form start={{ name: '' }} />"],
])('accepts %s', (_name, code) => {
  expect(readabilityProblems(code, FILE)).toEqual([])
})
