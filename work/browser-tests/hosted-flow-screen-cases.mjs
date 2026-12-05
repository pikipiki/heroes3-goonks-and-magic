import assert from 'node:assert/strict'

const catalogueRoute = 'http://localhost/hosted/matches?*'
const scenario = {
  id: 'Maps/Dragon Pass',
  name: 'Dragon Pass',
  width: 36,
  height: 36,
  seats: [
    { color: 0, human: true, computer: false },
    { color: 1, human: true, computer: true },
  ],
  castles: [
    [0, 1],
    [0, 1],
  ],
}

export const hostedFlowScreenCases = [
  'hosted-create-loading',
  'hosted-create-empty',
  'hosted-create-ready',
  'hosted-join-invitation',
].map((screen) => [screen, { mode: 'menu' }])

export function installHostedFlowFixture(page) {
  return page.addInitScript(() => {
    window.goonkHostedAlerts = {
      endpoint: '/relay',
      poolEndpoint: 'http://localhost/relay',
      publicKey: 'AA',
    }
  })
}

export async function assertHostedFlowScreen(page, screen, language) {
  const french = language === 'fr'
  const queries = []
  await page.unroute(catalogueRoute)
  await page.route(catalogueRoute, (route) => {
    assert.equal(route.request().method(), 'GET')
    const parameters = new URL(route.request().url()).searchParams
    queries.push([parameters.get('players'), parameters.get('mixed')])
    if (screen === 'hosted-create-loading') return
    const scenarios = screen === 'hosted-create-ready' ? [scenario] : []
    return route.fulfill({ json: { scenarios, turnMinutes: [0, 1, 2] } })
  })

  await page.locator('[data-open-multiplayer]').press('Enter')
  await page.locator('[data-open-hosted-match]').press('Enter')
  const menu = page.locator('#game-menu')

  if (screen === 'hosted-join-invitation') {
    await menu
      .getByRole('button', {
        name: french ? 'Rejoindre avec un code' : 'Join with a code',
        exact: true,
      })
      .press('Enter')
    const panel = menu.locator('#hosted-join-panel')
    const input = panel.locator('[data-hosted-seat-code]')
    await input.waitFor()
    assert.equal(await input.getAttribute('placeholder'), 'XXXX')
    await panel
      .getByText(french ? 'Code d’invitation' : 'Invitation code', {
        exact: true,
      })
      .waitFor()
    assert.deepEqual(queries, [])
    return
  }

  await menu
    .getByRole('button', {
      name: french ? 'Créer une partie' : 'Create new game',
      exact: true,
    })
    .press('Enter')
  const panel = menu.locator('#hosted-create-panel')
  const submit = panel.locator('[data-create-match=submit]')

  if (screen === 'hosted-create-loading') {
    await panel
      .locator('[data-create-loading]')
      .getByText(french ? 'Chargement des scénarios…' : 'Loading scenarios…', {
        exact: true,
      })
      .waitFor()
    assert(await submit.isDisabled())
  } else {
    await panel.locator('[data-create-loading]').waitFor({ state: 'detached' })
    if (screen === 'hosted-create-empty') {
      await panel
        .getByText(
          french
            ? 'Aucune carte compatible avec ce nombre de joueurs.'
            : 'No compatible scenario for this player count.',
          { exact: true },
        )
        .waitFor()
      assert(await submit.isDisabled())
    } else {
      await panel.getByText(scenario.name, { exact: true }).waitFor()
      const roster = panel.locator('[data-create-roster]')
      await roster.waitFor()
      const human = roster.getByRole('button', {
        name: french ? 'Humain' : 'Human',
        exact: true,
      })
      await human.scrollIntoViewIfNeeded()
      assert.equal(await human.getAttribute('aria-pressed'), 'true')
      assert(await submit.isEnabled())
    }
  }
  assert.deepEqual(queries, [['2', '1']])
}
