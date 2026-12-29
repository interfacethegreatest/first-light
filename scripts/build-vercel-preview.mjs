// Build the reviewed, isolated GitHub Pages research preview beside the
// cinematic landing. No API server or database is started by this build.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const revision = 'c5ebb58bf526429b6e8dc0acf16555e1192ea4d9'
const repository = 'https://github.com/interfacethegreatest/first-light.git'
const work = mkdtempSync(join(tmpdir(), 'first-light-vercel-preview-'))
const preview = join(work, 'preview-source')
const destination = resolve(root, 'dist/preview')
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('VITE_'))),
  VITE_API_ENABLED: 'true',
  VITE_BASE_PATH: '/preview/',
  GIT_TERMINAL_PROMPT: '0',
}
function run(command, args, cwd = work, capture = false) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit' })
  if (result.error) throw result.error
  assert.equal(result.status, 0, `${command} ${args.join(' ')} failed`)
  return result.stdout?.trim()
}

try {
  assert.ok(existsSync(resolve(root, 'dist/landing/index.html')), 'Build the cinematic entry first.')
  assert.ok(!existsSync(destination), 'Do not overwrite an existing preview.')
  mkdirSync(preview)
  run('git', ['init', '-q'], preview)
  run('git', ['fetch', '--quiet', '--depth=1', repository, revision], preview)
  run('git', ['checkout', '--quiet', '--detach', 'FETCH_HEAD'], preview)
  assert.equal(run('git', ['rev-parse', 'HEAD'], preview, true), revision)
  run(process.execPath, [resolve(root, 'scripts/prepare-pages-preview.mjs')])
  run('git', ['apply', resolve(root, 'scripts/pages-preview.patch')], preview)
  run('git', ['apply', resolve(root, 'scripts/pages-sun.patch')], preview)
  cpSync(resolve(root, 'scripts/sun-badge.glb'), join(preview, 'public/media/sun/sun-badge.glb'))

  // Share the form treatment with the main workspace only on Vercel.
  appendFileSync(join(preview, 'src/App.css'), '\n' + readFileSync(join(root, 'src/styles/workspace-frost.css'), 'utf8'))

  // The preview has its own pinned app and Vite root. Share only the new
  // card and the existing study modules it imports, preserving account logic.
  const workspace = join(preview, 'src/App.tsx')
  const source = readFileSync(workspace, 'utf8')
  const panel = '          <GlassPanelCard {...MAIN_GLASS_PROPS} />'
  assert.equal(source.split(panel).length, 2, 'Review the preview gallery before inserting the orb')
  writeFileSync(workspace, "import { FloatingOrbCard } from './components/glass-objects/FloatingOrbCard'\n" +
    source.replace(panel, panel + '\n          <FloatingOrbCard />'))
  for (const suffix of ['tsx', 'css']) {
    const path = 'src/components/glass-objects/FloatingOrbCard.' + suffix
    cpSync(join(root, path), join(preview, path))
  }
  const study = 'studies/floating-orb'
  cpSync(join(root, study), join(preview, study), { recursive: true })

  // Keep the session and demo read-only. Describe the actual Vercel fixtures
  // without changing the separate Pages build or the backend branch.
  function replaceOnce(path, before, after) {
    const original = readFileSync(path, 'utf8')
    assert.equal(original.split(before).length, 2, 'Review the integration in ' + path)
    writeFileSync(path, original.replace(before, after))
  }
  replaceOnce(join(preview, 'src/components/account/AccountResearchControls.tsx'),
    'Preview only. Refresh reloads the signed-out sample session. Your work stays in this browser.',
    'Sign-in unavailable. Sample session only. Your work stays in this browser.')
  replaceOnce(join(preview, 'src/components/backend/BackendDemo.tsx'),
    'Preview only. Show the API response saved at build time from a test MongoDB with three fictional names.',
    'Preview only. Load three fictional names from a sample response.')

  const link = (href, label) =>
    `<a href="${href}" style="color:#fff;text-underline-offset:3px;min-height:44px;display:inline-flex;align-items:center">${label}</a>`
  const entrance = link('/landing/', 'Cinematic landing')
  replaceOnce(join(preview, 'index.html'), 'View live site</a>',
    'Browser workspace</a>' + link('#workspace', 'Account &amp; backend') +
    link('#floating-crystal', 'Salvator Mundi Orb') + entrance)

  // Surface the combined workspace on Vercel without redirecting local drafts.
  replaceOnce(resolve(root, 'dist/index.html'), '<div id="root">',
    '<nav aria-label="First Light workspaces" style="position:relative;z-index:1;display:flex;flex-wrap:wrap;justify-content:center;gap:0 24px;background:#182326;padding:0 5%;font:600 13px/1.4 system-ui,sans-serif">' +
    link('/preview/#workspace', 'Account &amp; backend preview') + entrance + '</nav><div id="root">')

  run('npm', ['ci', '--no-audit', '--no-fund'], preview)
  run('npm', ['run', 'build'], preview)

  // Exact, fictional response shapes already asserted by snapshot-pages-api.mjs
  // in the Pages workflow; these are static demo fixtures, not live database data.
  const demo = join(preview, 'dist/demo')
  mkdirSync(demo, { recursive: true })
  writeFileSync(join(demo, 'session.json'), JSON.stringify({ authenticated: false, user: null }))
  writeFileSync(join(demo, 'users.json'), JSON.stringify({
    message: 'Sample users read from MongoDB.',
    database: 'sample_mflix',
    collection: 'users',
    data: ['Alex Example', 'Sam Sample', 'Taylor Test'].map(name => ({ name })),
  }))
  cpSync(join(preview, 'dist'), destination, { recursive: true })
  // Confirm each independent entry exists before deploy.
  for (const path of ['index.html', 'landing/index.html', 'preview/index.html', 'preview/demo/session.json', 'preview/demo/users.json']) {
    assert.ok(existsSync(resolve(root, 'dist', path)), `Missing output: ${path}`)
  }
  console.log(`Combined Vercel output: /landing/ and /preview/ (workspace ${revision.slice(0, 7)})`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
