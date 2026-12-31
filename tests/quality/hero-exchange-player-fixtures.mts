import { screen, userEvent, within } from 'storybook/test'
import { vi } from 'vitest'
import { mountExchange } from './hero-exchange-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'
import type { ExchangePlayer } from './hero-exchange-player-fixtures.types.mts'

const labels = {
  troops: /^(?:Army|Troupes)$/u,
  equipment: /^(?:Equipment|Équipement)$/u,
  confirm:
    /^(?:Confirm|Confirmer|Confirm transfer|Confirmer le transfert|Confirm exchange|Confirmer l’échange|Transferring…|Transfert en cours…)$/u,
  reset: /^(?:Deselect|Désélection|No split|Sans scinder)$/u,
  actions: 'Actions',
  close:
    /^(?:Close|Fermer|Close exchange|Fermer l’échange|Finish arranging army|Terminer la répartition)$/u,
  skip: /^(?:Transfer nothing|Ne rien transférer)$/u,
  joined: /^(?:Confirm exchange|Confirmer l’échange)$/u,
  more: /^(?:Increase quantity|Augmenter la quantité)$/u,
  less: /^(?:Decrease quantity|Diminuer la quantité)$/u,
  split: /^(?:Split|Scinder)$/u,
  details: /^(?:Details|Fiche)$/u,
  dismiss: /^(?:Dismiss|Faire partir)$/u,
  advice: / : (?:Conseill|Recommended|Mixed|Mitig|Déconseill|Not recommended)/u,
  preselect: /^(?:Select this swap|Sélectionner cet échange)$/u,
  closeAdvice: /^(?:Close|Fermer)$/u,
}

const adviceControls = ['preselect', 'closeAdvice']

export function otherDialogs(panel: HTMLElement | null): HTMLElement[] {
  return screen.queryAllByRole('dialog').filter((dialog) => dialog !== panel)
}

export function playExchange(
  state: Parameters<typeof mountExchange>[0],
  language: Parameters<typeof mountExchange>[1] = 'fr',
): ExchangePlayer<keyof typeof labels> {
  const menu = mountExchange(state, language)
  const area = menu.panel === null ? null : within(menu.panel)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const adviceDialog = (): HTMLElement | null =>
    required(area, 'exchange panel').queryByRole('dialog')
  const button = (control: keyof typeof labels): HTMLElement | null => {
    const dialog = adviceDialog()
    const inAdvice = adviceControls.includes(control)
    if (inAdvice && !dialog) return null
    return (
      within(
        required(inAdvice ? dialog : menu.panel, 'action panel'),
      ).queryAllByRole('button', {
        name: labels[control],
      })[0] ?? null
    )
  }
  const inventory = (side: number): HTMLElement | undefined =>
    required(area, 'exchange panel').queryAllByRole('region')[side]
  const slots = (side: number): HTMLElement[] => {
    const region = inventory(side)
    if (!region) return []
    const owner = `${region.getAttribute('aria-label')}, `
    return within(region).queryAllByRole('button', {
      name: (label) => label.startsWith(owner),
    })
  }
  const slot = (side: number, index: number): HTMLElement | undefined =>
    slots(side)[index]
  const action = (name: keyof typeof labels): HTMLElement | null => {
    const opened = required(area, 'exchange panel').queryByRole('menu')
    return (
      opened && within(opened).queryByRole('menuitem', { name: labels[name] })
    )
  }
  return {
    ...menu,
    user,
    button,
    inventory,
    slot,
    action,
    adviceDialog,
    press: (control) =>
      user.click(required(button(control), 'exchange control')),
    pick: (side: number, index: number) =>
      user.click(required(slot(side, index), 'exchange control')),
    openTab: (name) =>
      user.click(
        required(area, 'exchange panel').getByRole('tab', {
          name: labels[name],
        }),
      ),
    async act(name) {
      await user.click(required(button('actions'), 'exchange control'))
      await user.click(required(action(name), 'exchange control'))
    },
    quantity: () => required(area, 'exchange panel').queryByRole('spinbutton'),
    selection: () =>
      required(area, 'exchange panel').queryByRole('heading', {
        level: 3,
        name: / × \d+$/u,
      }),
  }
}
