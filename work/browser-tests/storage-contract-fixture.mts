import { randomUUID } from 'node:crypto'

import type { Page } from 'playwright'

export async function runStorageContractFixture(
  page: Page,
  exercise: () => unknown,
): Promise<unknown> {
  const name = 'OPFS contract ' + randomUUID()
  const source = `(async () => {
    const result = await (${exercise.toString()})();
    const report = document.createElement('output');
    report.setAttribute('aria-label', ${JSON.stringify(name)});
    report.textContent = JSON.stringify(result);
    document.body.append(report);
  })().catch((error) => {
    const report = document.createElement('output');
    report.setAttribute('aria-label', ${JSON.stringify(name)});
    report.textContent = JSON.stringify({ fixtureFailure: String(error) });
    document.body.append(report);
  });`
  await page.addScriptTag({ content: source })
  const report = page.getByRole('status', { name })
  await report.waitFor({ state: 'attached' })
  const text = await report.textContent()
  if (!text) {
    throw new Error('OPFS contract fixture did not report a result')
  }

  const result: unknown = JSON.parse(text)
  const hasObject = result && typeof result === 'object'
  if (hasObject && 'fixtureFailure' in result) {
    throw new Error(String(result.fixtureFailure))
  }

  return result
}
