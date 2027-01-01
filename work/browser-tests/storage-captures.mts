import type { Shots, StorageImages } from './comparison-shots.types.mts'

export function describeCaptures({
  helpImage,
  confirmationImage,
  progressImage,
  unavailableImage,
}: StorageImages): Shots {
  return [
    {
      state: 'help',
      image: helpImage,
      checks: ['opens', 'unmounts', 'focus', 'single-reopen'],
    },
    {
      state: 'confirmation',
      image: confirmationImage,
      checks: [
        'confirm-focus',
        'cancel-unmounts',
        'focus-restored',
        'cancel-no-request',
      ],
    },
    {
      state: 'progress',
      image: progressImage,
      checks: [
        'both-actions-disabled',
        'one-fixture-deletion',
        'confirmation-unmounted',
      ],
    },
    {
      state: 'unavailable',
      image: unavailableImage,
      checks: ['failure-announced', 'delete-disabled', 'no-page-error'],
    },
  ]
}
