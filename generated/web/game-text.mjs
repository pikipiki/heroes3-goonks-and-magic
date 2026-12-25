export const plainGameText = (text) =>
  String(text ?? '').replace(/\{([^{}]+)\}/g, '$1')
