import typescript from 'typescript'

import { sameErasedModule } from './check-erased-module.mts'
import { trustedNamedImport } from './migration-guard-imports.mts'

import type { IfStatement, Node } from 'typescript'

export const PHONE = 'work/browser-tests/tight-phone-layouts-e2e.mts'
const PLAYWRIGHT = '../../tests/quality/node_modules/playwright/test.mjs'
const MEASUREMENTS = [
  `await expect(async () => {
      const boxes = []
      for (const amount of await amounts.all())
        boxes.push(await amount.boundingBox())
      for (const [index, box] of boxes.entries()) {
        if (box === null) { throw new Error('Missing resource bounds') }
        expect(box.y + box.height, place).toBeLessThanOrEqual(topBar.height)
        for (const other of boxes.slice(index + 1))
          expect(overlaps(box, other), place).toBe(false)
      }
    }).toPass({ timeout: 5000 })`,
  `await expect(async () => {
        const box = await action.boundingBox()
        if (box === null) { throw new Error('Missing action bounds') }
        expect(Math.min(box.width, box.height), place).toBeGreaterThanOrEqual(
          48,
        )
      }).toPass({ timeout: 5000 })`,
  `await expect(async () => {
        const text = dialog.getByText(name, { exact: true })
        const label = await text.boundingBox()
        if (label === null) { throw new Error('Missing setting bounds') }
        expect(label.height, place).toBeLessThanOrEqual(tallest)
        expect(label.x + label.width, place).toBeLessThanOrEqual(width)
      }).toPass({ timeout: 5000 })`,
]

export function checksPhoneBounds(
  guard: IfStatement,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  if (
    target !== PHONE ||
    !trustedNamedImport(guard.getSourceFile(), 'expect', PLAYWRIGHT)
  ) {
    return false
  }

  const callback = typescript.findAncestor(guard, typescript.isArrowFunction)
  if (!callback) {
    return false
  }

  const statement = typescript.findAncestor(
    callback,
    typescript.isExpressionStatement,
  )
  if (!statement || insideAssertion(statement)) {
    return false
  }

  return MEASUREMENTS.some((expected) =>
    sameErasedModule(expected, statement.getText()),
  )
}

const PRICE = `await expect
  .poll(async () => required(await price.boundingBox(), 'price bounds').height, { message: place })
  .toBeLessThanOrEqual(24)`

export function checksPhonePrice(
  call: Node,
  target: string,
  insideAssertion: (node: Node) => boolean,
): boolean {
  if (
    target !== PHONE ||
    !trustedNamedImport(call.getSourceFile(), 'expect', PLAYWRIGHT)
  ) {
    return false
  }

  const statement = typescript.findAncestor(
    call,
    typescript.isExpressionStatement,
  )
  if (!statement || insideAssertion(statement)) {
    return false
  }

  return sameErasedModule(PRICE, statement.getText())
}
