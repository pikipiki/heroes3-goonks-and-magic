import { reportBrowserSignals } from './browser-signals.mjs'
import { reportPageScripts } from './page-scripts.mjs'

process.exitCode = Math.max(
  ...[reportBrowserSignals, reportPageScripts].map((report) =>
    report(process.argv, process.env.QUALITY_BASE),
  ),
)
