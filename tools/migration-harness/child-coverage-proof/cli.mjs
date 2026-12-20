import { pathToFileURL } from 'node:url'

export function choose(value) {
  return value === 'yes' ? 'accepted' : 'rejected'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(choose(process.argv[2]))
}
