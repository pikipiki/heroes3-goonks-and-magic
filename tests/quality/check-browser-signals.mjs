import { reportBrowserSignals } from './browser-signals.mjs'

process.exitCode = reportBrowserSignals(process.argv, process.env.QUALITY_BASE)
