import { createUIElement, setClickHandler } from './ui/material-components.mjs'

export interface NamedChoice {
  readonly name: string
}

export interface ChoiceCardsOptions<Choice extends NamedChoice> {
  readonly body: Element
  readonly choices: readonly Choice[]
  readonly className?: string
  readonly onChoose: (choice: Choice) => void
}

export function appendChoiceCards<Choice extends NamedChoice>({
  body,
  choices,
  className = 'mobile-card',
  onChoose,
}: ChoiceCardsOptions<Choice>): void {
  for (const choice of choices) {
    const card = createUIElement('button')
    card.type = 'button'
    card.className = className
    card.textContent = choice.name
    setClickHandler(card, () => onChoose(choice))
    body.append(card)
  }
}
