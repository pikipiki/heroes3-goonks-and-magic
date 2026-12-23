import { screen, userEvent, within } from 'storybook/test'
import { vi } from 'vitest'
import { mountExchange } from './hero-exchange-fixtures.mjs'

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

export function otherDialogs(panel) {
  return screen.queryAllByRole('dialog').filter((dialog) => dialog !== panel)
}

export function playExchange(state, language = 'fr') {
  const menu = mountExchange(state, language)
  const area = within(menu.panel)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const adviceDialog = () => area.queryByRole('dialog')
  const button = (control) => {
    const dialog = adviceDialog()
    const inAdvice = adviceControls.includes(control)
    if (inAdvice && !dialog) return null
    return (
      within(inAdvice ? dialog : menu.panel).queryAllByRole('button', {
        name: labels[control],
      })[0] ?? null
    )
  }
  const inventory = (side) => area.queryAllByRole('region')[side]
  const slots = (side) => {
    const region = inventory(side)
    if (!region) return []
    const owner = `${region.getAttribute('aria-label')}, `
    return within(region).queryAllByRole('button', {
      name: (label) => label.startsWith(owner),
    })
  }
  const slot = (side, index) => slots(side)[index]
  const action = (name) => {
    const opened = area.queryByRole('menu')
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
    press: (control) => user.click(button(control)),
    pick: (side, index) => user.click(slot(side, index)),
    openTab: (name) =>
      user.click(area.getByRole('tab', { name: labels[name] })),
    async act(name) {
      await user.click(button('actions'))
      await user.click(action(name))
    },
    quantity: () => area.queryByRole('spinbutton'),
    selection: () =>
      area.queryByRole('heading', { level: 3, name: / × \d+$/u }),
  }
}
