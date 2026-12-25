import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import {
  guildKingdoms,
  guildRankings,
  kingdomProfile,
} from './thievesGuildView'
import type { ThievesGuildState } from '../browser/engine/thieves-guild-schema.mjs'
import type { MessageKey } from '../i18n/messages'

const GUILD: ThievesGuildState = {
  primaryIcons: [40, 41, 42, 43],
  players: [
    { color: 0, hero: 'Orrin', creature: '{Angel}', personality: 'Warrior' },
    { color: 3, primarySkills: [2, 0], personality: 'CustomAI' },
    { color: 99 },
  ],
  rows: [
    { label: 'Towns', ranks: { 0: 1, 3: 2, 99: 3 } },
    { label: 'Gold', ranks: { 0: 3, 3: 1 } },
    { label: 'Heroes', ranks: { 0: 2, 3: 3 } },
    { label: 'Custom Metric' },
  ],
}

function french(messageKey: MessageKey): string {
  return readMessage(messageKey, 'fr')
}

function english(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

it('names the kingdoms in the chosen language', () => {
  expect(guildKingdoms(GUILD, french)).toEqual([
    { color: 0, name: 'Rouge', code: 'Rg' },
    { color: 3, name: 'Vert', code: 'Vt' },
    { color: 99, name: 'Royaume', code: '?' },
  ])
  expect(guildKingdoms({}, english)).toEqual([])
})

it('lists the known ranks and keeps the unknown words of the engine', () => {
  const { kingdoms, lines } = guildRankings(GUILD, french)

  expect(kingdoms).toHaveLength(3)
  expect(lines).toEqual([
    { label: 'Villes', ranks: [1, 2, 3] },
    { label: 'Or', ranks: [3, 1, null] },
    { label: 'Héros', ranks: [2, 3, null] },
    { label: 'Custom Metric', ranks: [null, null, null] },
  ])
  expect(guildRankings({}, french)).toEqual({ kingdoms: [], lines: [] })
})

it('describes the inspected kingdom', () => {
  expect(kingdomProfile({ guild: GUILD, color: 0 }, french)).toMatchObject({
    hero: 'Orrin',
    creature: 'Angel',
    personality: 'Guerrier',
  })
  expect(kingdomProfile({ guild: GUILD, color: 3 }, english)).toMatchObject({
    hero: '?',
    creature: '?',
    personality: 'CustomAI',
    skills: [
      { name: 'Attack', code: 'ATK', value: '2', icon: 40 },
      { name: 'Defense', code: 'DEF', value: '0', icon: 41 },
      { name: 'Power', code: 'PWR', value: '?', icon: 42 },
      { name: 'Knowledge', code: 'KNW', value: '?', icon: 43 },
    ],
  })
  expect(kingdomProfile({ guild: GUILD, color: 99 }, french)).toMatchObject({
    personality: '?',
  })
  expect(kingdomProfile({ guild: GUILD, color: null }, french)).toBeNull()
  expect(kingdomProfile({ guild: {}, color: null }, french)).toBeNull()
})
