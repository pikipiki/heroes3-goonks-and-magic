import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

const actions = {
  fr: {
    multiplayer: 'Multijoueur',
    host: 'Appareil de l’hôte',
    hosted: 'Serveur dédié',
    login: 'Connexion',
    camera: 'Changer la vue du combat',
    recruit: 'Tout recruter',
    confirm: 'Recruter toutes les créatures',
    pending: 'Recrutement…',
    recruited: 'Créatures recrutées',
    infantry: 'Piquier',
    archer: 'Archer',
    dragon: 'Dragon vert',
    firstResult: '2 recrutées · 1 disponible',
    secondResult: '1 recrutée · 2 disponibles',
  },
  en: {
    multiplayer: 'Multiplayer',
    host: 'Host device',
    hosted: 'Dedicated server',
    login: 'Sign in',
    camera: 'Change battle view',
    recruit: 'Recruit all',
    confirm: 'Recruit all creatures',
    pending: 'Recruiting…',
    recruited: 'Recruited creatures',
    infantry: 'Pikeman',
    archer: 'Archer',
    dragon: 'Green Dragon',
    firstResult: '2 recruited · 1 available',
    secondResult: '1 recruited · 2 available',
  },
}

const cameraBattle = {
  mode: 'battle',
  round: 1,
  turn: false,
  battleReady: true,
  battleUnits: [
    {
      id: 2,
      stackId: 12,
      name: 'Archer',
      count: 15,
      x: 230,
      y: 240,
      health: 10,
    },
    {
      id: 54,
      stackId: 21,
      name: 'Goblin',
      count: 8,
      x: 450,
      y: 366,
      health: 5,
      enemy: true,
    },
  ],
  battleCells: [],
}

function recruitmentState(names, counts) {
  const creature = (identifier, name, level, count, built) => ({
    id: identifier,
    key: '',
    icon: '',
    name,
    level,
    count,
    built,
    rank: 0,
    cost: [0, 0, 0, 0, 0, 0, 70, 0],
    attack: 4,
    defense: 5,
    damageMin: 1,
    damageMax: 3,
    health: 10,
    speed: 4,
  })
  const variants = [
    creature(0, names.infantry, 0, counts[0], true),
    creature(2, names.archer, 1, counts[1], true),
    creature(26, names.dragon, 6, 0, false),
  ]
  return {
    mode: 'fort',
    turn: true,
    day: 1,
    armies: [],
    buildings: [],
    resources: [20, 20, 20, 20, 20, 20, 5000, 0],
    fortRows: variants,
    fortFamilies: variants.map((item) => ({
      level: item.level,
      count: item.count,
      variants: [item],
    })),
  }
}

export function snapshots(kind, locale) {
  if (kind === 'multiplayer')
    return {
      initial: { mode: 'menu' },
      acknowledged: {
        mode: 'online-login',
        onlineHasAccount: true,
        onlinePending: false,
      },
    }
  if (kind === 'strategic-battle') return { initial: cameraBattle }
  return {
    initial: recruitmentState(actions[locale], [3, 3]),
    acknowledged: recruitmentState(actions[locale], [1, 2]),
  }
}

async function multiplayer(page, names, bridge, capture) {
  const entry = page.getByRole('button', {
    name: names.multiplayer,
    exact: true,
  })
  await entry.tap()
  const heading = page.getByRole('heading', {
    name: names.multiplayer,
    exact: true,
  })
  await expect(heading).toBeVisible()
  await expect(
    page.getByRole('button', { name: names.hosted, exact: true }),
  ).toBeVisible()
  const host = page.getByRole('button', { name: names.host, exact: true })
  await expect(host).toBeEnabled()
  assert.deepEqual(bridge.calls, [])
  const menu = await capture()
  await host.tap()
  await expect.poll(() => bridge.calls).toEqual([[75, 0, 0, 0, 0, 0]])
  bridge.acknowledge()
  await expect(
    page.getByRole('heading', { name: names.login, exact: true }),
  ).toBeVisible()
  await expect(heading).toBeHidden()
  return { menu }
}

async function strategicBattle(page, names, bridge, capture) {
  const camera = page.getByRole('button', { name: names.camera, exact: true })
  const strategy = page.getByRole('region', {
    name: /strategic battle view|vue stratégique du combat/i,
  })
  await expect(strategy).toBeVisible()
  await camera.press('Enter')
  await expect(camera).toHaveAttribute('aria-pressed', 'true')
  await expect(strategy).toBeHidden()
  await expect.poll(() => bridge.calls).toEqual([[95, 1, 0, 0, 0, 0]])
  await camera.press('Enter')
  await expect(camera).toHaveAttribute('aria-pressed', 'false')
  await expect(strategy).toBeVisible()
  const action = strategy.getByRole('group', {
    name: /action view|écran d’action/i,
  })
  await expect(action).toBeVisible()
  const description = await action.getAttribute('aria-label')
  assert.match(description, /hex|case/i)
  await expect
    .poll(() => bridge.calls)
    .toEqual([
      [95, 1, 0, 0, 0, 0],
      [95, 0, 0, 0, 0, 0],
    ])
  await expect(camera).toBeFocused()
  await expect(camera).toHaveCSS('outline-style', 'solid')
  await camera.blur()
  await expect(camera).not.toBeFocused()
  return { dual: await capture() }
}

async function batchRecruitment(page, names, bridge, capture) {
  const recruit = page.getByRole('button', { name: names.recruit, exact: true })
  const dialog = page.getByRole('dialog', { name: names.confirm, exact: true })
  await recruit.tap()
  await expect(
    dialog.getByRole('heading', { name: names.infantry, exact: true }),
  ).toBeVisible()
  await expect(
    dialog.getByRole('heading', { name: names.dragon, exact: true }),
  ).toHaveCount(0)
  assert.deepEqual(bridge.calls, [])
  const review = await capture()
  await dialog.getByRole('button', { name: names.recruit, exact: true }).tap()
  await expect.poll(() => bridge.calls).toEqual([[53, 0, 0, 0, 0, 0]])
  await expect(
    dialog.getByRole('button', { name: names.pending, exact: true }),
  ).toBeDisabled()
  bridge.acknowledge()
  const summary = page.getByRole('dialog', {
    name: names.recruited,
    exact: true,
  })
  await expect(
    summary.getByText(names.firstResult, { exact: true }),
  ).toBeVisible()
  await expect(
    summary.getByText(names.secondResult, { exact: true }),
  ).toBeVisible()
  await expect(
    summary.getByRole('heading', { name: names.dragon, exact: true }),
  ).toHaveCount(0)
  return { review, summary: await capture() }
}

const cases = {
  multiplayer,
  'strategic-battle': strategicBattle,
  'recruit-all': batchRecruitment,
}

export async function playCase(kind, page, locale, bridge, capture) {
  return cases[kind](page, actions[locale], bridge, capture)
}
