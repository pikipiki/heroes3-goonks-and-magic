import { reportBrowserSignals } from './browser-signals.mjs'
import { reportHardCodedValues } from './hard-coded-values.mjs'
import { reportPageScripts } from './page-scripts.mjs'
import { reportTextMarkup } from './text-markup.mjs'
import { reportWritingRules } from './writing-rules.mjs'

process.exitCode = Math.max(
  ...[
    reportBrowserSignals,
    reportPageScripts,
    reportHardCodedValues,
    reportTextMarkup,
    reportWritingRules,
  ].map((report) => report(process.argv, process.env.QUALITY_BASE)),
)
