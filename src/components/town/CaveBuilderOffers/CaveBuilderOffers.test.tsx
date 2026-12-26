import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { useLanguage } from '../../../hooks/useLanguage'
import { CaveBuilderOffers } from './CaveBuilderOffers'

import type { CaveBuilderOffersView } from '../../../browser/cave-builder-view.types.mjs'
import type { Choice } from '../../../browser/cave-builder-page.types.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

vi.mock('../../../hooks/useLanguage')

const DEMOLITION: Choice = {
  offerIndex: 0,
  operation: 0,
  selection: 30,
  option: 0,
}

const EVACUATION: Choice = {
  offerIndex: 1,
  operation: 0,
  selection: 30,
  option: 1,
}

const VIEW = {
  intro: [{ text: { key: 'caveBuilder.remaining', values: { remaining: 2 } } }],
  buildings: [
    {
      name: 'Watchtower',
      lines: [
        { text: { key: 'caveBuilder.demolitionCost', values: { gold: 500 } } },
        { text: { key: 'caveBuilder.salvageNone' } },
        { text: 'Native warning', warning: true },
      ],
      actions: [
        {
          label: {
            key: 'caveBuilder.demolish',
            values: { name: 'Watchtower' },
          },
          choice: DEMOLITION,
          enabled: true,
        },
        {
          label: {
            key: 'caveBuilder.evacuate',
            values: { evacuationGold: 300 },
          },
          choice: EVACUATION,
          enabled: false,
        },
      ],
    },
    { name: '', lines: [{ text: '<unknown>' }], actions: [] },
  ],
  actions: [],
} satisfies CaveBuilderOffersView

const RECRUIT_GHOSTS: Choice = {
  offerIndex: 0,
  operation: 4,
  selection: 2,
  option: 0,
}

const REBUILD_CASTLE: Choice = {
  offerIndex: 1,
  operation: 2,
  selection: 0,
  option: 0,
}

const RECRUIT_CAPTION = 'Recruit 2 ghosts (2 Wood, 1 resources)'

const RUINS = {
  intro: [{ text: 'Choose an action for the ruined town.' }],
  buildings: [],
  actions: [
    {
      choice: RECRUIT_GHOSTS,
      enabled: true,
      label: {
        key: 'caveBuilder.ghostRecruitMany',
        values: {
          count: 2,
          price: {
            parts: [
              {
                key: 'caveBuilder.resourceAmount',
                values: { amount: 2, resource: 'Wood' },
              },
              {
                key: 'caveBuilder.resourceAmount',
                values: {
                  amount: 1,
                  resource: { key: 'caveBuilder.resourceFallback' },
                },
              },
            ],
          },
        },
      },
    },
    { choice: REBUILD_CASTLE, enabled: true, label: 'Rebuild Castle' },
  ],
} satisfies CaveBuilderOffersView

const LOCALES: readonly {
  readonly language: Language
  readonly heading: string
  readonly choice: string
  readonly blocked: string
  readonly warning: string
  readonly cost: string
  readonly salvage: string
  readonly remaining: RegExp
}[] = [
  {
    language: 'fr',
    heading: 'Tour de guet',
    choice: 'Démolir Tour de guet',
    blocked: 'Évacuer (300 or en plus) et démolir',
    warning: 'Avertissement natif',
    cost: 'Démolition : 500 or.',
    salvage: 'Matériaux récupérés : aucune ressource.',
    remaining: /^2 démolitions restantes aujourd’hui\./u,
  },
  {
    language: 'en',
    heading: 'Watchtower',
    choice: 'Demolish Watchtower',
    blocked: 'Evacuate (300 extra gold) and demolish',
    warning: 'Native warning',
    cost: 'Demolition: 500 gold.',
    salvage: 'Recovered materials: no resources.',
    remaining: /^2 demolitions remaining today\./u,
  },
]

const NATIVE_FRENCH: Readonly<Record<string, string>> = {
  Watchtower: 'Tour de guet',
  'Native warning': 'Avertissement natif',
}

function translateNative(value: string, language: Language): string {
  return language === 'fr' ? (NATIVE_FRENCH[value] ?? value) : value
}

it.each(LOCALES)(
  'presents and selects an intact offer in $language',
  async ({
    language,
    heading,
    choice,
    blocked,
    warning,
    cost,
    salvage,
    remaining,
  }) => {
    const user = userEvent.setup()
    const onChoose = vi.fn()

    vi.mocked(useLanguage).mockReturnValue(language)
    render(
      <CaveBuilderOffers
        view={VIEW}
        selectedIndex={DEMOLITION.offerIndex}
        translateNative={translateNative}
        onChoose={onChoose}
      />,
    )

    const article = screen.getByRole('article', { name: heading })
    const unknownArticle = screen.getByRole('article', { name: '' })
    const active = within(article).getByRole('button', { name: choice })
    const disabled = within(article).getByRole('button', { name: blocked })

    await user.tab()

    expect(active).toHaveFocus()
    expect(onChoose).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')

    expect(
      within(article).getByRole('heading', { name: heading }),
    ).toBeVisible()
    expect(
      within(unknownArticle).queryByRole('heading'),
    ).not.toBeInTheDocument()
    expect(within(unknownArticle).getByText('<unknown>')).toBeVisible()
    expect(screen.getByText(remaining)).toBeVisible()
    expect(within(article).getByText(cost)).toBeVisible()
    expect(within(article).getByText(salvage)).toBeVisible()
    expect(within(article).getByText(warning)).toHaveClass(
      'builder-ruin-warning',
    )
    expect(active).toHaveAttribute('aria-pressed', 'true')
    expect(active).toHaveAttribute('data-builder-op', '0')
    expect(active).toHaveAttribute('data-selection', '30')
    expect(active).not.toHaveAttribute('data-option')
    expect(disabled).toHaveAttribute('aria-pressed', 'false')
    expect(disabled).toHaveAttribute('data-option', '1')
    expect(disabled).toBeDisabled()
    expect(onChoose).toHaveBeenCalledOnce()
    expect(onChoose).toHaveBeenCalledWith(DEMOLITION, choice)
  },
)

it('keeps ghost recruitment and rebuilding as direct keyboard actions', async () => {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  vi.mocked(useLanguage).mockReturnValue('en')
  render(
    <CaveBuilderOffers
      view={RUINS}
      selectedIndex={RECRUIT_GHOSTS.offerIndex}
      translateNative={translateNative}
      onChoose={onChoose}
    />,
  )

  const recruit = screen.getByRole('button', { name: RECRUIT_CAPTION })
  const rebuild = screen.getByRole('button', { name: 'Rebuild Castle' })

  await user.tab()

  expect(recruit).toHaveFocus()

  await user.keyboard('{Enter}')
  await user.tab()

  expect(rebuild).toHaveFocus()

  await user.keyboard('{Enter}')

  expect(screen.queryByRole('article')).not.toBeInTheDocument()
  expect(recruit).toHaveAttribute('aria-pressed', 'true')
  expect(rebuild).toHaveAttribute('aria-pressed', 'false')
  expect(recruit).toHaveAttribute('data-builder-op', '4')
  expect(rebuild).toHaveAttribute('data-builder-op', '2')
  expect(onChoose.mock.calls).toEqual([
    [RECRUIT_GHOSTS, RECRUIT_CAPTION],
    [REBUILD_CASTLE, 'Rebuild Castle'],
  ])
})
