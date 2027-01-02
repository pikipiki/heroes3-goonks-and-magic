import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const skillNames = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic']
const skillDescriptions = [
  'Increases the attack of the commander.',
  'Increases the defense of the commander.',
  'Raises the health of the commander.',
  'Raises the damage of the commander.',
  '+1 Speed',
  'Improves the spells of the commander.',
]
const speedIndex = skillNames.indexOf('Speed')
const levelUp = {
  mode: 'dialog',
  dialogKind: 'commander-level-up',
  dialogPresentation: {
    title: 'Commander level up',
    unit: {
      name: 'Hierophant',
      attack: 12,
      defense: 10,
      damageMin: 5,
      damageMax: 7,
      health: 60,
      speed: 5,
    },
    choices: skillNames.map((label, index) => ({
      label,
      selectable: true,
      selected: index === speedIndex,
      description: skillDescriptions[index],
      rect: { x: 200 + index * 36, y: 430, w: 32, h: 32 },
    })),
    commanderTree: {
      level: 5,
      selectedSkill: speedIndex,
      masterRank: 4,
      maxRank: 5,
      skills: skillNames.map((name, index) => ({
        id: index,
        name,
        rank: index === speedIndex ? 2 : 1,
        selectable: true,
        description: skillDescriptions[index],
      })),
      abilities: [
        { id: 100, requires: [0, 4], learned: false, selectable: false },
      ],
    },
  },
}

export const commanderLevelScreenCases = [
  ['commander-level-skill', levelUp],
  ['commander-level-tree', levelUp, '[data-commander-tree]'],
] satisfies ScreenDefinition[]

export async function assertCommanderLevelScreen(
  page: Page,
  screen: string,
  language: string,
): Promise<void> {
  const dialog = page.locator(
    '.dialog-presentation[data-kind=commander-level-up]',
  )
  const french = language === 'fr'
  await dialog
    .getByRole('heading', {
      name: french ? 'Progression du commandant' : 'Commander level up',
      exact: true,
    })
    .waitFor()
  const confirm = dialog.locator('[data-dialog-confirm]')
  assert(await confirm.isEnabled())
  if (screen === 'commander-level-tree') {
    await dialog.locator('.commander-tree').waitFor()
    assert.match(await confirm.innerText(), french ? /Vitesse/ : /Speed/)
  } else {
    const skill = dialog.getByRole('combobox')
    assert.match(await skill.innerText(), french ? /Vitesse/ : /Speed/)
    assert.match(
      await dialog.locator('.dialog-choice-description').innerText(),
      /\+1/u,
    )
  }
  assert.equal(
    await page.evaluate(() =>
      calls.some(([command]) => command === 1 || command === 96),
    ),
    false,
  )
}
