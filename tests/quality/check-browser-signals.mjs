import { reportBrowserSignals } from './browser-signals.mjs'
import { reportCodeStructure } from './code-structure.mts'
import { reportHandwrittenJavascript } from './handwritten-javascript.mts'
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
    reportCodeStructure,
    reportHandwrittenJavascript,
  ].map((report) => report(process.argv, process.env.QUALITY_BASE)),
)
