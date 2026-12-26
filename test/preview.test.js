// 미리보기와 태블릿 발표의 다시 열기, npm 을 하나씩 돌리는지를 시험한다. 가짜 vscode 와 가짜 npm 을 쓴다: node --test test/preview.test.js
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const { activate } = require('./support/vscode.js')
const ext = require('../extension.js')

function setup(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'preview ')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }))
  const put = (name, text) => { const f = path.join(root, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f }
  for (const f of ['bin/slidev.mjs', 'dist/index.mjs']) put(`deck/node_modules/@slidev/cli/${f}`, '')
  put('deck/node_modules/@slidev/cli/package.json', '{}')
  put('deck/package.json', '{"dependencies":{"@slidev/cli":"*"}}')
  put('deck/node_modules/uqr/package.json', '{"name":"uqr","main":"i.js"}'); put('deck/node_modules/uqr/i.js', 'exports.renderSVG = () => "<svg></svg>"')
  return { root, put, deck: put('deck/-a.md', '# a\n'), storage: path.join(root, 'storage'), env: {} }
}

test('이미 띄운 덱을 다시 열어도 발표자 화면을 함께 엶', async t => {
  const s = setup(t)
  const { run, opened, terminals } = activate(t, s, { port: 3960, openPresenter: true })
  await run('openWithSlidev.open')
  assert.strictEqual(terminals[0].file, './-a.md')
  opened.length = 0
  await run('openWithSlidev.open')
  assert.strictEqual(terminals.length, 1)
  assert.deepStrictEqual(opened, [terminals[0].url, `${terminals[0].url}presenter/`])
})

test('슬라이드를 보던 중에 누른 덱의 임시 탭을 그 자리에 고정해, 다른 파일을 눌러도 서버가 꺼지지 않음', async t => {
  const s = setup(t)
  const { run, executed, tabs, changeTabs } = activate(t, s, { port: 3965 })
  await run('openWithSlidev.open')
  const uri = { fsPath: s.deck }, tab = { isPreview: true, input: { uri }, group: { viewColumn: 1 } }
  tabs.push(tab, { ...tab, input: { uri: { fsPath: s.put('deck/b.md', '') } } })
  executed.length = 0
  changeTabs({ closed: [] })
  tab.input.viewType = 'md'
  changeTabs({ closed: [] })
  const options = { viewColumn: 1, preview: false, preserveFocus: true }
  assert.deepStrictEqual(executed, [['vscode.open', uri, options], ['vscode.openWith', uri, 'md', options]])
})

test('태블릿 발표 패널의 제목은 지금 띄운 파일임', { skip: !ext.lanAddresses().length && '네트워크 주소가 없음' }, async t => {
  const s = setup(t), other = s.put('deck/b.md', '# b\n')
  const { run, panels } = activate(t, s, { port: 3970 })
  await run('openWithSlidev.present')
  await run('openWithSlidev.present', other)
  assert.deepStrictEqual(panels.map(p => p.title), ['태블릿 발표: b.md'])
})

test('여러 프로세스가 같은 테마를 받아도 npm 은 하나씩만 돌고 한 번만 받음', { skip: process.platform === 'win32' && '가짜 npm 을 셸 스크립트로 둠' }, async t => {
  const s = setup(t), log = path.join(s.root, 'log'), themes = path.join(s.storage, 'themes')
  s.put('bin/npm', `#!/bin/sh\nexec "${process.execPath}" "${s.put('bin/npm.js', `const fs = require('fs')
fs.appendFileSync(${JSON.stringify(log)}, 'start ')
setTimeout(() => {
  for (const p of ['theme-x', 'vite']) { fs.mkdirSync('node_modules/' + p, { recursive: true }); fs.writeFileSync('node_modules/' + p + '/package.json', '{}') }
  fs.writeFileSync('package.json', '{"dependencies":{"theme-x":"1","vite":"1"}}')
  fs.appendFileSync(${JSON.stringify(log)}, 'end ')
}, 700)`)}"\n`)
  fs.chmodSync(path.join(s.root, 'bin/npm'), 0o755)
  const script = `require(${JSON.stringify(path.join(__dirname, '..', 'extension.js'))}).npmInstall(${JSON.stringify(themes)}, ['theme-x']).catch(e => { console.error(e); process.exit(1) })`
  const env = { ...process.env, PATH: `${path.join(s.root, 'bin')}:${process.env.PATH}` }
  const run = spawnSync('/bin/sh', ['-c', '"$0" -e "$1" & "$0" -e "$1" & wait', process.execPath, script], { env, encoding: 'utf8' })
  assert.strictEqual(run.stderr, '')
  assert.strictEqual(fs.readFileSync(log, 'utf8'), 'start end ')
  assert.ok(ext.cachedThemePath(themes, 'theme-x'))
})

test('불편한 점의 내용은 GitHub 가 받는 길이까지만 적힘', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'feedback-panel.js'), 'utf8'), /<textarea id="body" maxlength="60000"/)
})
