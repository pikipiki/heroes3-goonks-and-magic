export const plainGameText = (text: unknown): string =>
  String(text ?? '').replace(/\{([^{}]+)\}/g, '$1')
