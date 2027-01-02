import { expect, test } from 'vitest'

import {
  ExperienceCompileError,
  parseCreatureExperience,
} from '../../scripts/era-bridge/creatures/experience-table.mjs'

const VALID = ' 304\t A\t 1\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10'

test('keeps the original line, rank zero and untrimmed comments', () => {
  const text = '\uFEFFMon\tB\tMod\r\n; note\r\n\r\n' + VALID + '\t keep \t two'

  expect(parseCreatureExperience(text)).toEqual([
    {
      creature: 304,
      code: 'A',
      modifier: '1',
      values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      comment: ' keep \t two',
      source: 'crexpbon.txt',
      line: 4,
    },
  ])
})

test('reports every invalid row in file order with the source name', () => {
  const text = [
    'bad',
    VALID.replace(' A', ' AA'),
    VALID.replace('10', 'extra'),
    '1\tA\t1\t0',
    VALID.replace('304', '-9'),
    VALID.replace('10', '2147483648'),
  ].join('\n')

  function parse(): unknown {
    return parseCreatureExperience(text, { source: 'xp' })
  }

  expect(parse).toThrow(ExperienceCompileError)
  expect(parse).toThrow(
    'xp:1 malformed-row\nxp:2 malformed-row\nxp:3 malformed-row\nxp:4 malformed-row\nxp:5 integer-range\nxp:6 integer-range',
  )
})

test('rejects non-text tables before processing rows', () => {
  expect(() => parseCreatureExperience(null)).toThrow(TypeError)
})
