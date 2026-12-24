export const keepCommands =
  (commands: readonly string[]) =>
  (buttons: readonly HTMLButtonElement[]): HTMLButtonElement[] =>
    buttons.filter(({ dataset }) =>
      commands.some((command) => command === dataset.ui),
    )
