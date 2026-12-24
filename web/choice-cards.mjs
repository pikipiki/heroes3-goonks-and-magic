import { createUIElement, setClickHandler } from './ui/material-components.mjs'
export function appendChoiceCards({
  body,
  choices,
  className = 'mobile-card',
  onChoose,
}) {
  for (const choice of choices) {
    const card = createUIElement('button')
    card.type = 'button'
    card.className = className
    card.textContent = choice.name
    setClickHandler(card, () => onChoose(choice))
    body.append(card)
  }
}
