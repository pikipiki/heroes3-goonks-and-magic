import filesystem from 'node:fs'

export function inlineBootScreen(html: string): string {
  return html
    .replace(/<body(\s[^>]*)?>/, '<body$1 data-goonk-boot>')
    .replace(
      '</head>',
      '<style id="goonk-boot-style">' +
        filesystem.readFileSync(
          new URL('../web/ui/tokens.css', import.meta.url),
          'utf8',
        ) +
        filesystem.readFileSync(
          new URL('../web/boot-screen.css', import.meta.url),
          'utf8',
        ) +
        '</style></head>',
    )
}
