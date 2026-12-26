import type {
  BuilderProgress,
  BuilderProgressEvent,
} from './cave-builder-session.types.mjs'

export const EMPTY_BUILDER_PROGRESS: BuilderProgress<never> = {
  choice: null,
  pending: false,
  timedOut: false,
}

export function advanceBuilderProgress<Selection>(
  current: BuilderProgress<Selection>,
  event: BuilderProgressEvent<Selection>,
): BuilderProgress<Selection> {
  switch (event.kind) {
    case 'choose': {
      const { choice } = event

      return { ...EMPTY_BUILDER_PROGRESS, choice }
    }
    case 'close':
      return { ...current, choice: null }
    case 'open':
      return { ...current, timedOut: false }
    case 'confirm':
      return { ...current, pending: true }
    case 'timeout':
      return { ...EMPTY_BUILDER_PROGRESS, timedOut: true }
    case 'reset':
      return EMPTY_BUILDER_PROGRESS
  }
}
