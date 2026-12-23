import { screen, within } from 'storybook/test'
import { vi } from 'vitest'
import { playerControls } from './mobile-user-fixtures.mjs'

const confirmLabel =
  /^(?:Confirm(?: exchange| transfer)?|Confirmer(?: l’échange| le transfert)?|Transferring…|Transfert en cours…)$/u
const closeLabel =
  /^(?:Close(?: exchange)?|Fermer(?: l’échange)?|Finish arranging army|Terminer la répartition)$/u

function exchangeSlots(panel) {
  const inventory = (side) =>
    within(panel).getAllByRole('region', { hidden: true })[side]
  const stacks = (side) => {
    const area = inventory(side)
    return within(area)
      .queryAllByLabelText(/, /u)
      .filter(({ ariaLabel }) => ariaLabel.startsWith(`${area.ariaLabel}, `))
  }
  return {
    stack: (side, index) => stacks(side)[index],
    slot: (hero, name) => within(panel).getByLabelText(`${hero}, ${name}`),
  }
}

export function exchangePlayer(panel) {
  const player = playerControls(panel)
  const { stack, slot } = exchangeSlots(panel)
  const { click } = player.user
  const footer = () => within(panel).getByRole('contentinfo')
  const openActions = async (action) => {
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
    tap: (side, index) => click(stack(side, index)),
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
      click(within(panel).getAllByRole('button', { name: / : /u })[0]),
  }
}

export async function answerPrompt(label) {
  const prompt = await screen.findByRole('dialog')
  await playerControls(prompt).press(label)
  await vi.advanceTimersByTimeAsync(500)
}

export const openedAdvice = () => screen.queryByRole('dialog')

export const adviceSelection = () =>
  within(openedAdvice()).queryByRole('button', {
    name: /^(?:Select this swap|Sélectionner cet échange)$/u,
  })

export const closeAdvice = () =>
  playerControls(openedAdvice()).press(closeLabel)
