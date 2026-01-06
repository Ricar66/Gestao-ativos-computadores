import * as esbuild from 'esbuild'
import { builtinModules } from 'module'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const external = [
  'electron',
  ...builtinModules,
  ...builtinModules.map(m => `node:${m}`),
  'sql.js'
]

// Build main process
await esbuild.build({
  entryPoints: [path.join(__dirname, '../electron/main.ts')],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: path.join(__dirname, '../dist-electron/main.js'),
  external,
  format: 'cjs',
  sourcemap: false,
  minify: false
})

// Build preload script
await esbuild.build({
  entryPoints: [path.join(__dirname, '../electron/preload.ts')],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: path.join(__dirname, '../dist-electron/preload.js'),
  external: ['electron'],
  format: 'cjs',
  sourcemap: false,
  minify: false
})

console.log('Electron build complete!')
