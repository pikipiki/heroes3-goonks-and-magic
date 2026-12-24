import { reportBrowserSignals } from './browser-signals.mjs'
import { reportHardCodedValues } from './hard-coded-values.mjs'
import { reportPageScripts } from './page-scripts.mjs'
import { reportTextMarkup } from './text-markup.mjs'

process.exitCode = Math.max(
  ...[
    reportBrowserSignals,
    reportPageScripts,
    reportHardCodedValues,
    reportTextMarkup,
  ].map((report) => report(process.argv, process.env.QUALITY_BASE)),
)
