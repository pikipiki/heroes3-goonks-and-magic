import { spawn, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

const browserClosed =
  /^(?:page|locator|browserContext|browserType)\.[^:]+: (?:Target page, context or browser has been closed|Target crashed)[ \t]*$/m
const screenshotFrozen =
  /^page\.screenshot: Timeout \d+ms exceeded\.\nCall log:\n(?:[ \t]+- .*\n)*[ \t]+- fonts loaded[ \t]*$/m

export function runScreenCapture(runner, { cwd, env, label, destination }) {
  const existingFiles = new Set(readdirSync(destination))
  for (const attempt of [1, 2]) {
    const result = spawnSync(process.execPath, [runner], {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'inherit', 'pipe'],
    })
    if (result.stderr) process.stderr.write(result.stderr)
    if (result.error) throw result.error
    if (result.status === 0) return
    if (
      attempt === 1 &&
      result.status === 1 &&
      (browserClosed.test(result.stderr) ||
        screenshotFrozen.test(result.stderr))
    ) {
      console.warn(
        `Browser stopped responding during ${label}. Retrying the capture once.`,
      )
      for (const file of readdirSync(destination)) {
        if (!existingFiles.has(file)) unlinkSync(join(destination, file))
      }
      continue
    }
    throw new Error(
      `Screen capture failed for ${label} in ${destination} (${result.signal ?? `exit ${result.status}`}).`,
    )
  }
}

function runMatrixBrowser(runner, kind, childPrefix) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [runner], {
      env: { ...process.env, UI_ENGINE: kind, UI_REPORT_PREFIX: childPrefix },
      stdio: 'inherit',
    })

    child.once('error', reject)
    child.once('close', (code, signal) => {
      if (code === 0) {
        resolve()

        return
      }

      reject(new Error(`Matrix capture failed in ${kind}: ${signal ?? code}`))
    })
  })
}

export async function runParallelMatrix(runner, { report, reportPrefix }) {
  const directory = mkdtempSync(`${reportPrefix}-engines-`)
  const suffix = report.before ? 'before' : 'after'
  const chromium = join(directory, 'chromium')
  const webkit = join(directory, 'webkit')

  try {
    const results = await Promise.allSettled([
      runMatrixBrowser(runner, 'chromium', chromium),
      runMatrixBrowser(runner, 'webkit', webkit),
    ])
    const failure = results.find((result) => result.status === 'rejected')

    const findings = []

    for (const prefix of [chromium, webkit]) {
      const reportFile = `${prefix}-${suffix}.json`
      const findingsFile = `${prefix}-findings-${suffix}.json`

      if (!failure || existsSync(reportFile)) {
        const browserReport = JSON.parse(readFileSync(reportFile, 'utf8'))
        report.samples.push(...browserReport.samples)
      }

      if (existsSync(findingsFile)) {
        findings.push(...JSON.parse(readFileSync(findingsFile, 'utf8')))
      }
    }

    if (!failure || report.samples.length > 0) {
      writeFileSync(
        `${reportPrefix}-${suffix}.json`,
        JSON.stringify(report, null, 2),
      )
      writeFileSync(
        `${reportPrefix}-findings-${suffix}.json`,
        JSON.stringify(findings, null, 2),
      )
    }

    if (failure) {
      throw failure.reason
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
