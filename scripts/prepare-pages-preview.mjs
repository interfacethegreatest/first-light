// Only modify the disposable secondary checkout in the Pages workflow.
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const revision = execFileSync('git', ['-C', 'preview-source', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
assert.match(revision, /^[0-9a-f]{40}$/)
console.log('Preparing First Light preview for', revision)

const workspace = 'preview-source/src/workspace.ts'
const source = readFileSync(workspace, 'utf8')
const storage = "export const STORAGE_KEY = 'first-light.workspace.v1'"
assert.ok(source.includes(storage), 'Review the new storage format before publishing a preview')
writeFileSync(workspace, source.replace(storage,
  "export const STORAGE_KEY = 'first-light-preview.workspace.v1'"))

// Keep visual experiments in the secondary build, away from both live apps.
const styles = readFileSync(new URL('./pages-workspace.css', import.meta.url), 'utf8')
appendFileSync('preview-source/src/App.css', '\n' + styles)

const index = 'preview-source/index.html'
const html = readFileSync(index, 'utf8')
assert.ok(html.includes('<body>') && html.includes('<title>'))
const banner = `
    <aside aria-label="Site preview" style="position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#182326;color:#fff;padding:0 5%;font:600 13px/1.4 system-ui,sans-serif">
      <span>Preview <code style="color:#ffbb85;margin-left:6px">${revision.slice(0,7)}</code></span>
      <a style="display:inline-flex;align-items:center;min-height:44px;color:#fff;text-underline-offset:3px" href="../">View live site</a>
    </aside>`
writeFileSync(index, html
  .replace('<title>', '<meta name="robots" content="noindex,nofollow" />\n    <title>Preview · ')
  .replace('<body>', '<body>' + banner))
