import { writeFileSync } from 'node:fs'

import type { Reporter } from 'vitest/node'
import type { QualificationModule } from './qualify-coverage-files.types.mts'

export default class QualificationFilesReporter implements Reporter {
  onTestRunEnd(testModules: ReadonlyArray<QualificationModule>): void {
    const destination = process.env.QUALIFICATION_FILES

    if (!destination) {
      throw new Error('The qualification needs a test file manifest')
    }

    const files = testModules.map(({ moduleId, project }) => {
      const projectName = project.name || undefined

      return { file: moduleId, projectName }
    })

    writeFileSync(destination, JSON.stringify(files))
  }
}
