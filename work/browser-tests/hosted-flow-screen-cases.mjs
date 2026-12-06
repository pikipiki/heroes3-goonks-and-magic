import assert from 'node:assert/strict'

const catalogueRoute = 'http://localhost/hosted/matches?*'
const readinessRoute = 'http://localhost/relay?attempt=*'
const recoveryRoute = 'http://localhost/relay'
const seatCode = '0000-0000-0000'
const recoverySeatCode = 'A'.repeat(43)
const factions = [
  { id: 0, key: 'core:castle', name: 'Castle' },
  { id: 1, key: 'core:rampart', name: 'Rampart' },
]
const scenario = {
  id: 'Maps/Dragon Pass',
  name: 'Dragon Pass',
  width: 36,
  height: 36,
  seats: [
    { color: 0, human: true, computer: false },
    { color: 1, human: true, computer: true },
  ],
  castles: [factions, factions],
}

export const hostedFlowScreenCases = [
  'hosted-create-loading',
  'hosted-create-empty',
  'hosted-create-ready',
  'hosted-join-invitation',
  'hosted-join-checking',
  'hosted-recovery-menu',
  'hosted-recovery-personal-code',
  'hosted-recovery-scenario-choice',
  'hosted-recovery-scenario-started',
].map((screen) => [screen, { mode: 'menu' }])

export function installHostedFlowFixture(page, canCreate) {
  return page.addInitScript((creationEnabled) => {
    window.goonkHostedAlerts = {
      endpoint: '/relay',
      ...(creationEnabled ? { poolEndpoint: 'http://localhost/relay' } : {}),
      publicKey: 'AA',
    }
  }, canCreate)
}

async function assertHostedRecovery(menu, screen, french) {
  assert.equal(await menu.locator('#hosted-create-panel').isVisible(), false)
  assert.equal(
    await menu.locator('[aria-controls="hosted-create-panel"]').isVisible(),
    false,
  )
  await menu
    .getByRole('button', {
      name: french ? 'Mes parties' : 'My games',
      exact: true,
    })
    .waitFor()
  const join = menu.getByRole('button', {
    name: french ? 'Rejoindre avec un code' : 'Join with a code',
    exact: true,
  })
  await join.waitFor()
  if (screen === 'hosted-recovery-menu') return
  await join.press('Enter')
  await menu.locator('[data-code-kind=personal]').press('Enter')
  const input = menu.locator('[data-hosted-seat-code]')
  await input.waitFor()
  assert.equal(await input.getAttribute('type'), 'password')
  if (screen === 'hosted-recovery-personal-code') return
  await assertHostedScenario(menu, screen, french, input)
}

async function assertHostedScenario(menu, screen, french, input) {
  const page = menu.page()
  const requests = []
  await page.unroute(recoveryRoute)
  await page.route(recoveryRoute, (route) => {
    const request = route.request()
    requests.push([request.method(), request.postDataJSON()])
    if (request.method() === 'POST') return route.fulfill({ json: {} })
    return route.fulfill({
      json: {
        matchId: '11111111-2222-3333-4444-555555555555',
        playable: false,
        scenarioStatus: 'choose',
        scenarios: [
          { id: 'scenario-one', name: 'The King and Queen' },
          { id: 'scenario-two', name: 'Dragon Pass' },
        ],
      },
    })
  })
  await page.evaluate(() => {
    Module._vcmiJoinHostedMatch = () => window.calls.push(['connect'])
  })
  await input.fill(recoverySeatCode)
  await menu.locator('[data-hosted-play]').press('Enter')
  const chooser = menu.locator('label').filter({
    hasText: french ? 'Scénario de la partie dédiée' : 'Hosted match scenario',
  })
  const start = menu.getByRole('button', {
    name: french ? 'Lancer avec ce scénario' : 'Start with this scenario',
  })
  await start.waitFor()
  await chooser.getByRole('combobox').press('Enter')
  await page.getByRole('option', { name: 'Dragon Pass', exact: true }).click()
  assert.equal(await chooser.locator('select').inputValue(), 'scenario-two')
  if (screen === 'hosted-recovery-scenario-started') {
    await start.press('Enter')
    const message = french
      ? 'Le serveur démarre le scénario.'
      : 'The server is starting the scenario.'
    const receipt = menu.getByText(message)
    await receipt.waitFor()
    assert.equal(await chooser.isVisible(), false)
    if ((await chooser.count()) === 0) {
      assert(
        await receipt.evaluate(async (element) => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          )
          const bounds = element.getBoundingClientRect()
          const visible = element
            .closest('.game-menu-body')
            .getBoundingClientRect()
          return (
            bounds.top >= Math.max(0, visible.top) - 1 &&
            bounds.bottom <= Math.min(innerHeight, visible.bottom) + 1
          )
        }),
        'The scenario receipt remains visible after the controls are removed',
      )
    }
    assert.deepEqual(requests, [
      ['GET', null],
      ['POST', { scenario: 'scenario-two' }],
    ])
  } else {
    assert(await start.isEnabled())
    assert.deepEqual(requests, [['GET', null]])
  }
  assert.deepEqual(await page.evaluate(() => window.calls), [])
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
  await menu.locator('.game-menu-body').evaluate(async (body) => {
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    )
    body.scrollTop = body.scrollHeight
  })
}

async function assertHostedJoin(page, menu, screen, french) {
  await menu
    .getByRole('button', {
      name: french ? 'Rejoindre avec un code' : 'Join with a code',
      exact: true,
    })
    .press('Enter')
  const panel = menu.locator('#hosted-join-panel')
  const input = panel.locator('[data-hosted-seat-code]')
  await input.waitFor()

  if (screen === 'hosted-join-invitation') {
    assert.equal(await input.getAttribute('placeholder'), 'XXXX')
    await panel
      .getByText(french ? 'Code d’invitation' : 'Invitation code', {
        exact: true,
      })
      .waitFor()
    return
  }

  await page.unroute(readinessRoute)
  await page.route(readinessRoute, () => {})
  await page.evaluate(() => {
    Module._vcmiJoinHostedMatch = () => window.calls.push(['hosted-join'])
  })
  await panel.locator('[data-code-kind=personal]').press('Enter')
  assert.equal(await input.getAttribute('type'), 'password')
  await input.fill(seatCode)
  const join = panel.locator('[data-hosted-play]')
  const [request] = await Promise.all([
    page.waitForRequest(readinessRoute),
    join.press('Enter'),
  ])
  await menu
    .getByText(french ? 'Vérification de l’accès…' : 'Checking access…', {
      exact: true,
    })
    .waitFor()
  assert.equal(request.method(), 'GET')
  assert(await join.isDisabled())
  assert.deepEqual(await page.evaluate(() => window.calls), [])
  await input.evaluate((field) =>
    field.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: 'instant',
    }),
  )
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

  if (screen.startsWith('hosted-recovery-')) {
    await assertHostedRecovery(menu, screen, french)
    assert.deepEqual(queries, [])
    return
  }

  if (screen.startsWith('hosted-join-')) {
    await assertHostedJoin(page, menu, screen, french)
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
