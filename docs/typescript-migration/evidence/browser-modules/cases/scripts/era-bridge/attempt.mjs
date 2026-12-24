export function attempt(action) {
  try {
    return action()
  } catch (error) {
    const { name, message, code, location } = error
    return { failed: [name, message, code, location] }
  }
}
