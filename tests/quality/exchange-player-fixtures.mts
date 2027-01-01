import { screen, within } from 'storybook/test'
import { vi } from 'vitest'
import { playerControls } from './mobile-user-fixtures.mts'
import { required } from '../../src/browser/required-value.mts'

import type {
  ExchangePlayer,
  ExchangeSlots,
} from './exchange-player-fixtures.types.mts'

const confirmLabel =
  /^(?:Confirm(?: exchange| transfer)?|Confirmer(?: l’échange| le transfert)?|Transferring…|Transfert en cours…)$/u
const closeLabel =
  /^(?:Close(?: exchange)?|Fermer(?: l’échange)?|Finish arranging army|Terminer la répartition)$/u

function exchangeSlots(panel: HTMLElement): ExchangeSlots {
  const inventory: (side: number) => HTMLElement | undefined = (side) =>
    within(panel).getAllByRole('region', { hidden: true })[side]
  const stacks: (side: number) => HTMLButtonElement[] = (side) => {
    const area = inventory(side)

    if (area === undefined) {
      throw new Error('Missing fixture exchange inventory')
    }
    return within(area)
      .queryAllByLabelText<HTMLButtonElement>(/, /u)
      .filter(({ ariaLabel }) => {
        if (ariaLabel === null) {
          throw new Error('Missing fixture exchange creature label')
        }

        return ariaLabel.startsWith(`${area.ariaLabel}, `)
      })
  }
  return {
    stack: (side, index) => stacks(side)[index],
    slot: (hero, name) => within(panel).getByLabelText(`${hero}, ${name}`),
  }
}

export function exchangePlayer(panel: HTMLElement | null): ExchangePlayer {
  if (panel === null) {
    throw new Error('Missing fixture exchange panel')
  }

  const player = playerControls(panel)
  const { stack, slot } = exchangeSlots(panel)
  const { click } = player.user
  const footer: () => HTMLElement = () => within(panel).getByRole('contentinfo')
  const openActions: ExchangePlayer['openActions'] = async (action) => {
    await player.press('Actions')
    const menu = screen.getByRole('menu', {
      name: /^(?:Unit actions|Actions sur la troupe)$/u,
    })
    return within(menu).getByRole('menuitem', { name: action })
  }
  return {
    ...player,
    stack,
    slot,
    openActions,
    tap: (side, index) => click(required(stack(side, index), 'exchange troop')),
    pick: (hero, name) => click(slot(hero, name)),
    army: () =>
      click(within(panel).getByRole('tab', { name: /^(?:Army|Troupes)$/u })),
    summary: () => footer().textContent,
    selection: () => within(footer()).queryByRole('heading')?.textContent,
    choose: async (action) => click(await openActions(action)),
    amount: () => within(panel).queryByRole('spinbutton'),
    confirmation: () => player.findButton(confirmLabel),
    confirm: () => player.press(confirmLabel),
    close: () => player.findButton(closeLabel),
    leave: () => player.press(closeLabel),
    adviceButton: () => player.findButton(/ : /u),
    askAdvice: () =>
      click(
        required(
          within(panel).getAllByRole('button', { name: / : /u })[0],
          'exchange advice button',
        ),
      ),
  }
}

export async function answerPrompt(label: string): Promise<void> {
  const prompt = await screen.findByRole('dialog')
  await playerControls(prompt).press(label)
  await vi.advanceTimersByTimeAsync(500)
}

export const openedAdvice: () =>
  (HTMLElement & { readonly open?: unknown }) | null = () =>
  screen.queryByRole('dialog')

export const adviceSelection: () => HTMLElement | null = () =>
  within(required(openedAdvice(), 'open exchange advice')).queryByRole(
    'button',
    {
      name: /^(?:Select this swap|Sélectionner cet échange)$/u,
    },
  )

export const closeAdvice: () => Promise<void> = () =>
  playerControls(required(openedAdvice(), 'open exchange advice')).press(
    closeLabel,
  )
