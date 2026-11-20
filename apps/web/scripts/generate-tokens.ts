import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateTokensCss, generateTokensTs } from '../src/lib/design-tokens/generate'

const check = process.argv.includes('--check')
const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const appDirectory = resolve(scriptDirectory, '..')
const repositoryDirectory = resolve(appDirectory, '..', '..')
const sourcePath = resolve(repositoryDirectory, '.specs/fase-0/T0.3-identidad/tokens.json')
const cssPath = resolve(appDirectory, 'src/styles/tokens.generated.css')
const tsPath = resolve(appDirectory, 'src/lib/design-tokens/tokens.generated.ts')

const source: unknown = JSON.parse(await readFile(sourcePath, 'utf8'))
const css = generateTokensCss(source)
const ts = generateTokensTs(source)

if (check) {
  const [currentCss, currentTs] = await Promise.all([
    readFile(cssPath, 'utf8').catch(() => ''),
    readFile(tsPath, 'utf8').catch(() => ''),
  ])

  const differences: string[] = []
  if (currentCss !== css) differences.push(cssPath)
  if (currentTs !== ts) differences.push(tsPath)

  if (differences.length > 0) {
    console.error('Tokens desactualizados. Ejecuta pnpm tokens:generate.')
    for (const difference of differences) {
      console.error(`- ${difference}`)
    }
    process.exitCode = 1
  } else {
    console.log('Tokens sincronizados.')
  }
} else {
  await mkdir(dirname(cssPath), { recursive: true })
  await mkdir(dirname(tsPath), { recursive: true })
  await writeFile(cssPath, css, 'utf8')
  await writeFile(tsPath, ts, 'utf8')
  console.log(`Tokens generados: ${cssPath}`)
  console.log(`Tokens generados: ${tsPath}`)
}
