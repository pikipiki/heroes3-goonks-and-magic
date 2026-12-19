import assert from 'node:assert/strict'
import { expectDialog, mapTile, waitForMap } from './wog-four-lots-turns.mjs'
import { warehouseH3mSites } from './wog-four-lots-warehouse-h3m.mjs'

async function remoteVisit(page, language, targetX, targetY, reward) {
  await mapTile(page, targetX, targetY, 2)
  const notice = await expectDialog(
    page,
    language === 'fr' ? /Sorcellerie experte/ : /Expert Sorcery/,
  )
  await notice.locator('[data-dialog-confirm]').tap()
  await expectDialog(page, reward)
  await notice.locator('[data-dialog-confirm]').tap()
  await waitForMap(page)
}

export async function verifyWarehouseImport(page, command) {
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  const { name, skills } = await page.evaluate(
    () => goonkMobileState.heroWindow,
  )
  assert.ok(
    skills.some(
      (skill) => /sorcery/i.test(skill.name) && skill.mastery === 'Expert',
    ),
    `${name} needs Expert Sorcery: ${JSON.stringify(skills)}`,
  )
  await command(page, 63)
  await waitForMap(page)
  await command(page, 6)
  const movement = () => page.evaluate(() => goonkMobileState.movement)
  const initialMovement = await movement()
  assert.ok(initialMovement > 0)
  for (const { x: targetX, y: targetY, resource, count } of warehouseH3mSites) {
    const balance = () =>
      page.evaluate((name) => {
        const index = goonkMobileState.resourceTypes.findIndex(
          ({ key }) => key === name || key.endsWith(`:${name}`),
        )
        return goonkMobileState.resources[index]
      }, resource)
    const previous = await balance()
    assert.ok(Number.isInteger(previous))
    await remoteVisit(page, 'en', targetX, targetY, /The supplies are ready/)
    assert.equal(await balance(), previous + count)
    assert.equal(await movement(), initialMovement)
  }
}

export async function verifyRemoteVisit(
  page,
  command,
  language,
  experienceBefore,
) {
  await command(page, 6)
  const movementBefore = await page.evaluate(
    () => goonkMobileState.heroes[0].movement,
  )
  const visit = (targetX, targetY, reward) =>
    remoteVisit(page, language, targetX, targetY, reward)
  await visit(13, 12, /1[ ,\u00a0\u202f]?000/)
  const mithril = () =>
    page.evaluate(
      () =>
        goonkMobileState.resources[
          goonkMobileState.resourceTypes.findIndex(
            (resource) =>
              resource.key === 'mithril' ||
              resource.key === 'wake-of-gods.mithril:mithril',
          )
        ],
    )
  const storedBefore = await mithril()
  assert.ok(Number.isInteger(storedBefore))
  await visit(
    14,
    11,
    language === 'fr'
      ? /sites de production voisins/
      : /nearby production points/,
  )
  assert.equal(await mithril(), storedBefore + 6)
  const wood = () => page.evaluate(() => goonkMobileState.resources[0])
  const previousWood = await wood()
  await visit(
    16,
    11,
    language === 'fr' ? /Les ressources sont prêtes/ : /The supplies are ready/,
  )
  assert.equal(await wood(), previousWood + 10)
  assert.equal(
    await page.evaluate(() => goonkMobileState.heroes[0].movement),
    movementBefore,
  )
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  assert.equal(
    await page.evaluate(() => goonkMobileState.heroWindow.experience),
    experienceBefore + 1000,
  )
  await command(page, 63)
  await waitForMap(page)
}
