import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'
import { createWeeklyRecruits } from '../../generated/web/weekly-recruits.mjs'

const ADIBOU = { id: 190, key: 'goonk:adibou', name: 'Adibou', built: true }
const ARCHER = { id: 2, key: 'core:archer', name: 'Archer', built: true }
const GOONK = {
  id: 1,
  name: 'Goonk',
  weeklyRecruits: [{ count: 4, growth: 1, forms: [ADIBOU] }],
}
const CASTLE = {
  id: 2,
  name: 'Castle',
  weeklyRecruits: [{ count: 9, growth: 9, forms: [ARCHER] }],
}
const FORECAST = {
  weeklyRecruitsReady: true,
  day: 3,
  armyTownId: CASTLE.id,
  towns: [GOONK, CASTLE],
}

const body = document.createElement('main')
const reportError = vi.fn()

beforeEach(() => {
  vi.stubGlobal('reportError', reportError)
  reportError.mockClear()
  setLanguage('en')
  document.body.append(body)

  return () => {
    disposeMaterialRoot(body, false)
    body.remove()
    vi.unstubAllGlobals()
  }
})

it('opens on the visited town and keeps the town chosen by the player', async () => {
  const user = userEvent.setup()
  const panel = createWeeklyRecruits(body)

  panel.open(FORECAST)

  expect(await screen.findByRole('row', { name: /Archer/u })).toBeTruthy()

  await user.click(screen.getByRole('combobox', { name: 'Town' }))
  await user.click(await screen.findByRole('option', { name: 'Goonk' }))

  expect(await screen.findByRole('row', { name: /Adibou/u })).toBeTruthy()

  panel.update({ ...FORECAST, day: 4 })

  expect(await screen.findByRole('row', { name: /Adibou/u })).toBeTruthy()

  panel.open(FORECAST)

  expect(await screen.findByRole('row', { name: /Archer/u })).toBeTruthy()
})

it('keeps the last forecast when the engine sends an unreadable one', async () => {
  const panel = createWeeklyRecruits(body)

  panel.open(FORECAST)
  panel.update({ ...FORECAST, towns: 'none' })
  panel.update({ ...FORECAST, towns: 'none' })

  expect(await screen.findByRole('row', { name: /Archer/u })).toBeTruthy()
  expect(reportError).toHaveBeenCalledOnce()
})

it('counts no day before the game has a date', async () => {
  createWeeklyRecruits(body).open({ weeklyRecruitsReady: true, towns: [GOONK] })

  expect(await screen.findByRole('heading', { name: 'Goonk' })).toBeTruthy()
})
