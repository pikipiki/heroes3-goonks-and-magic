import { reportBrowserSignals } from './browser-signals.mjs'
import { reportCodeStructure } from './code-structure.mts'
import { reportHandwrittenJavascript } from './handwritten-javascript.mts'
import { reportHardCodedValues } from './hard-coded-values.mts'
import { reportPageScripts } from './page-scripts.mts'
import { reportReadability } from './readability.mts'
import { reportTextMarkup } from './text-markup.mts'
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
    reportReadability,
  ].map((report) => report(process.argv, process.env.QUALITY_BASE)),
)
