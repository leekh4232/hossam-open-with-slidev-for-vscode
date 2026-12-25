// cli.js 로 HTML 한 파일 빌드를 시험한다. 전역 Slidev(@slidev/cli · @slidev/theme-default)가 필요하고, 임시 폴더에만 쓴다: node --test test/build-html.test.js
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')

const CLI = path.join(__dirname, '..', 'cli.js')
const build = file => spawnSync(process.execPath, [CLI, 'build', file, '--format', 'html', '--no-user-settings'], { encoding: 'utf8' })

test('public 폴더의 그림을 / 경로로 쓴 덱도 HTML 한 파일로 만듦', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'build-html-test-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const write = (name, text) => {
    const file = path.join(tmp, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, text)
    return file
  }
  // 테마가 그림을 직접 읽는 경우: / 로 시작하는 경로를 디스크의 절대 경로로 읽음
  write('pub/theme/package.json', '{"name":"slidev-theme-t","version":"1.0.0"}')
  write('pub/theme/vite.config.mjs', `import { readFileSync } from 'node:fs'
export default { plugins: [{ name: 't', apply: 'build', enforce: 'pre', load(id) { if (id.endsWith('.svg')) return 'export default ' + JSON.stringify('data:image/svg+xml;base64,' + readFileSync(id, 'base64')) } }] }`)
  const svg = name => `<svg xmlns="http://www.w3.org/2000/svg"><title>${name}</title></svg>`
  const names = ['img', 'md', 'css', 'cover', 'icon']
  for (const name of names) write(`pub/public/art/${name}.svg`, svg(name))
  const deck = write('pub/p.md', `---
theme: ./theme
favicon: /art/icon.svg
background: /art/cover.svg
---

<img src="/art/img.svg" />

![](/art/md.svg)

<style>
h1 { background: url(/art/css.svg) }
</style>
`)
  const ok = build(deck)
  assert.strictEqual(ok.status, 0, ok.stderr)
  assert.doesNotMatch(ok.stderr, /SKIPPED .*art/)
  const html = fs.readFileSync(deck.replace(/\.md$/, '.html'), 'utf8')
  for (const name of names) assert.ok(html.includes(Buffer.from(svg(name)).toString('base64')), name)

  write('secret.svg', svg('secret'))
  for (const src of ['/art/none.svg', '/../../secret.svg']) {
    const bad = build(write('pub/q.md', `# q\n\n<img src="${src}" />\n`))
    assert.strictEqual(bad.status, 1, bad.stderr)
    assert.ok(bad.stderr.includes(`파일을 찾지 못했습니다: ${src}`), bad.stderr)
  }
})
