import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { closestTarget } from '../../web/closest-target.mjs'
import { required } from '../../web/required-value.mjs'

afterEach(() => document.body.replaceChildren())

it('returns a present value and names a missing one', () => {
  expect(required(0, 'count')).toBe(0)
  expect(required('', 'text')).toBe('')
  expect(() => required(null, 'title')).toThrow(new TypeError('Missing title'))
  expect(() => required(undefined, 'list')).toThrow('Missing list')
})

it('finds the control around a click and ignores a target outside the page', async () => {
  const panel = document.createElement('section')

  panel.innerHTML =
    '<button data-choice><span>Attack</span></button><p>Help</p>'
  document.body.append(panel)

  const found: (Element | null)[] = []

  const listen: (event: Event) => number = (event) =>
    found.push(closestTarget(event, '[data-choice]'))

  window.addEventListener('click', listen)
  await userEvent.click(screen.getByText('Attack'))
  await userEvent.click(screen.getByText('Help'))
  window.removeEventListener('click', listen)

  expect(found).toEqual([screen.getByRole('button'), null])
  expect(closestTarget({ target: window }, 'button')).toBeNull()
})
