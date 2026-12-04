import React, { createElement } from 'react'
import { expect, it, vi } from 'vitest'
import {
  BattleHUD,
  BattleResult,
  BuildingProject,
  CreatureDetails,
  EvolutionPicker,
  HeroHireCard,
  RecruitmentRoster,
  SkillTree,
  SpellPicker,
  UpgradeQuote,
} from '../../src/ui/game/recruitment-battle.jsx'
import {
  clickButtonMatching,
  iconURL,
  renderInGameTheme,
  setInputValue,
} from './src-ui-fixtures.mjs'

it('renders CreatureDetails, EvolutionPicker, RecruitmentRoster and BuildingProject', async () => {
  const onSelect = vi.fn()
  const onBuild = vi.fn()
  const family = {
    id: 'f1',
    name: 'Tier 1',
    stock: 10,
    creatures: [
      { id: 1, name: 'Pikeman', available: true, cost: { gold: 60 } },
      { id: 2, name: 'Halberdier', available: false, cost: { gold: 75 } },
    ],
  }
  const building = {
    id: 'fort',
    name: 'Fort',
    subtitle: 'Walls',
    description: 'Builds walls',
    cost: { wood: 20 },
    prerequisites: [
      { id: 'hall', name: 'Town Hall', met: true },
      { name: 'Citadel', met: false },
    ],
    reason: 'Ready',
    canBuild: true,
  }
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(CreatureDetails, {
        key: 'cd',
        creature: { name: 'Angel', image: '/a.png', description: 'Flies' },
        stats: [{ label: 'ATK', value: 20 }],
        abilities: [
          { id: 'fly', name: 'Fly', description: 'Ignores obstacles' },
          { name: 'Morale', description: '+1 morale' },
        ],
        count: 3,
      }),
      createElement(EvolutionPicker, {
        key: 'ep1',
        evolutions: [{ id: 1, name: 'Angel', image: '/a.png' }],
        selected: 1,
        onSelect,
      }),
      createElement(EvolutionPicker, { key: 'ep2', evolutions: [] }),
      createElement(RecruitmentRoster, {
        key: 'rr1',
        families: [family],
        selected: 1,
        onSelect,
        iconURL,
      }),
      createElement(RecruitmentRoster, { key: 'rr2', families: [], iconURL }),
      createElement(BuildingProject, {
        key: 'bp',
        building,
        iconURL,
        onSelect,
        onBuild,
      }),
    ]),
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="evolution-grid"]'),
    'Angel',
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="roster"]'),
    'Pikeman',
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="building"]'),
    'Fort',
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="building"]'),
    'Build',
  )
  expect(onBuild).toHaveBeenCalledWith('fort')
})

it('handles HeroHireCard tabs/dialogs and SpellPicker filtering, readOnly and oneClick cast', async () => {
  const onRecruit = vi.fn()
  const onSchool = vi.fn()
  const onSelect = vi.fn()
  const onChoose = vi.fn()
  const onReuse = vi.fn()
  const spellsList = [
    {
      id: 10,
      name: 'Haste',
      school: 'air',
      mana: 6,
      enabled: true,
      description: 'Faster',
      targetLabel: 'Ally',
      reason: 'Boosted',
    },
    { id: 11, name: 'Slow', school: 'earth', mana: 6, enabled: false },
  ]
  const schools = [
    { id: 'all', name: 'All' },
    { id: 'air', name: 'Air' },
  ]
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(HeroHireCard, {
        key: 'hh',
        hero: { id: 7, name: 'Orrin', className: 'Knight', level: 1 },
        cost: { gold: 2500 },
        iconURL,
        previews: { skills: createElement('div', null, 'Archery') },
        onInspect: vi.fn(),
        onRecruit,
        reason: 'Tavern ready',
      }),
      createElement(SpellPicker, {
        key: 'sp1',
        spells: spellsList,
        schools,
        school: 'air',
        onSchool,
        selected: 10,
        onSelect,
        onChoose,
        oneClick: true,
        lastSpell: { id: 10, name: 'Haste', enabled: true },
        onReuse,
      }),
      createElement(SpellPicker, {
        key: 'sp2',
        spells: spellsList,
        schools,
        readOnly: true,
        onSelect,
      }),
    ]),
  )
  const hire = host.querySelector('[data-game-component="hire"]')
  await clickButtonMatching(hire, 'Equipment')
  await clickButtonMatching(hire, 'Hero details')
  await clickButtonMatching(hire, 'Recruit')
  await clickButtonMatching(document.querySelector('[role="dialog"]'), 'Back')
  await clickButtonMatching(hire, 'Recruit')
  await clickButtonMatching(
    document.querySelector('[role="dialog"]'),
    'Recruit',
  )
  const spellPickers = host.querySelectorAll('[data-game-component="spells"]')
  await clickButtonMatching(spellPickers[0], 'Reuse last spell')
  await clickButtonMatching(spellPickers[0], 'All')
  await clickButtonMatching(spellPickers[0], 'Haste')
  await clickButtonMatching(spellPickers[0], 'Choose target')
  await clickButtonMatching(spellPickers[1], 'Haste')
  await setInputValue(spellPickers[0].querySelector('input'), 'missing')
  expect(onRecruit).toHaveBeenCalledWith(7)
  expect(onReuse).toHaveBeenCalled()
  expect(onChoose).toHaveBeenCalled()
})

it('handles SkillTree and UpgradeQuote cancel/confirm dialogs', async () => {
  const onSelect = vi.fn()
  const onUpgrade = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(SkillTree, {
        key: 'st1',
        nodes: [
          {
            id: 'root',
            name: 'Offense',
            level: 1,
            prerequisites: ['None'],
            description: '+10%',
          },
          { id: 'child', parentId: 'root', name: 'Tactics', level: 2 },
        ],
        selected: 'root',
        onSelect,
      }),
      createElement(SkillTree, { key: 'st2', nodes: [] }),
      createElement(UpgradeQuote, {
        key: 'uq1',
        rows: [
          {
            id: 1,
            count: 5,
            from: 'Pikeman',
            to: 'Halberdier',
            cost: { gold: 75 },
            reason: 'Upgradable',
          },
        ],
        totalCost: { gold: 75 },
        iconURL,
        onConfirm: onUpgrade,
        canUpgrade: true,
        reason: 'Check gold',
      }),
      createElement(UpgradeQuote, {
        key: 'uq2',
        rows: [],
        totalCost: { gold: 0 },
        iconURL,
      }),
    ]),
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="skills"]'),
    'Offense',
  )
  const upgrade = host.querySelector('[data-game-component="upgrade"]')
  await clickButtonMatching(upgrade, 'Upgrade all')
  await clickButtonMatching(document.querySelector('[role="dialog"]'), 'Back')
  await clickButtonMatching(upgrade, 'Upgrade all')
  await clickButtonMatching(
    document.querySelector('[role="dialog"]'),
    'Confirm',
  )
  expect(onUpgrade).toHaveBeenCalledTimes(1)
})

it('renders BattleHUD actions and BattleResult win/loss panels', async () => {
  const onAction = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(BattleHUD, {
        key: 'bh',
        active: { name: 'Angel', count: 3, health: '200/200' },
        stats: [{ label: 'SPD', value: 12 }],
        effects: [{ id: 1, name: 'Bless' }],
        initiative: [
          { id: 1, name: 'Angel', active: true },
          { id: 2, name: 'Imp', active: false },
        ],
        actions: [
          { id: 'wait', label: 'Wait', enabled: true, primary: true },
          { id: 'def', label: 'Defend', enabled: false },
        ],
        onAction,
        onInspect: vi.fn(),
      }),
      createElement(BattleResult, {
        key: 'br1',
        won: true,
        description: 'Victory',
        experience: 500,
        score: 1000,
        sides: [
          { id: 1, name: 'Orrin', winner: true, losses: [] },
          {
            id: 2,
            name: 'Goblins',
            winner: false,
            losses: [{ id: 1, name: 'Goblin', count: 10 }],
          },
        ],
        onConfirm: vi.fn(),
      }),
      createElement(BattleResult, {
        key: 'br2',
        won: false,
        description: 'Defeat',
        sides: [],
        onConfirm: vi.fn(),
      }),
    ]),
  )
  await clickButtonMatching(
    host.querySelector('[data-game-component="battle-hud"]'),
    'Wait',
  )
  expect(onAction).toHaveBeenCalledWith('wait')
})
