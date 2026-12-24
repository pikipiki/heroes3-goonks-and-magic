export const keepCommands = (commands) => (buttons) =>
  buttons.filter(({ dataset }) =>
    commands.some((command) => command === dataset.ui),
  )
