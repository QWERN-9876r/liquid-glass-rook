import { readdir, readFile, writeFile } from 'node:fs/promises'
import { URL } from 'node:url'

const chunks = new URL(
  './dist/manager/sb-manager-chunks/',
  import.meta.resolve('storybook/package.json'),
)

// Storybook 11.0.7 probes this property in the manager. The keyword rename is irrelevant to
// the probe because it already checks anchor-name separately.
for (const name of await readdir(chunks)) {
  if (!/^runtime-.+\.js$/.test(name)) continue

  const file = new URL(name, chunks)
  const original = await readFile(file, 'utf8')
  const patched = original.replaceAll(
    'position-visibility: anchors-visible',
    'position-visibility: always',
  )

  if (patched !== original) await writeFile(file, patched)
}
