// 비밀번호 PDF 를 만들다 실패하거나 멈춰도 이전 PDF 가 그대로이고 암호 없는 PDF 가 남지 않는지, 명령줄과 확장에서 시험한다.
// 가짜 Slidev · qpdf 와 임시 폴더만 쓴다: node --test test/export-safety.test.js
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const Module = require('module')
const { spawn } = require('child_process')

const CLI = path.join(__dirname, '..', 'cli.js')
const QPDF = '@neslinesli93/qpdf-wasm'
const wait = async (what, check) => { for (let i = 0; i < 100; i++) { if (check()) return; await new Promise(r => setTimeout(r, 50)) } assert.fail(`기다리다 끝남: ${what}`) }

/** 가짜 Slidev 가 설치된 덱 폴더와 홈 폴더. qpdf: 'ok' | 'broken' | 'none' */
function setup(t, qpdf) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'export safety ')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }))
  const put = (name, text) => { const f = path.join(root, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f }
  put('deck/node_modules/@slidev/cli/bin/slidev.mjs', `import fs from 'node:fs'
const out = process.argv[process.argv.indexOf('--output') + 1]
fs.writeFileSync(out, '%PDF-plain')
fs.writeFileSync(${JSON.stringify(path.join(root, 'plain-at'))}, out)
if (process.env.SLOW) setTimeout(() => {}, 20000)`)
  put('deck/node_modules/@slidev/cli/package.json', '{}')
  put('deck/node_modules/@slidev/cli/dist/index.mjs', '')
  put('deck/node_modules/playwright-chromium/package.json', '{}')
  put('deck/package.json', '{"dependencies":{"@slidev/cli":"*"}}')
  const home = path.join(root, 'home')
  const user = process.platform === 'darwin' ? 'Library/Application Support/Code/User' : process.platform === 'win32' ? 'AppData/Roaming/Code/User' : '.config/Code/User'
  const storage = path.join(home, user, 'globalStorage/leekh.open-with-slidev')
  if (qpdf !== 'none') {
    const tools = path.relative(root, path.join(storage, 'tools'))
    put(`${tools}/package.json`, JSON.stringify({ dependencies: { [QPDF]: '*' } }))
    put(`${tools}/node_modules/${QPDF}/package.json`, '{}')
    put(`${tools}/node_modules/${QPDF}/dist/qpdf.js`, qpdf === 'ok'
      ? "module.exports = async () => { const f = {}; return { FS: { writeFile: (n, b) => { f[n] = b }, readFile: n => f[n] }, callMain: () => { f['/out.pdf'] = Buffer.from('%PDF-1.7 /Encrypt') } } }"
      : "module.exports = async () => { throw new Error('깨진 도구') }")
  }
  const env = { ...process.env, HOME: home, USERPROFILE: home, APPDATA: path.join(home, 'AppData/Roaming'), XDG_CONFIG_HOME: path.join(home, '.config'), npm_config_registry: 'http://127.0.0.1:9', npm_config_fetch_retries: '0' }
  const deck = put('deck/a.md', '# a\n'), pdf = put('deck/a.pdf', '이전 PDF')
  const kept = () => {
    assert.strictEqual(fs.readFileSync(pdf, 'utf8'), '이전 PDF')
    assert.deepStrictEqual(fs.readdirSync(path.dirname(pdf)).sort(), ['a.md', 'a.pdf', 'node_modules', 'package.json'])
    const at = path.join(root, 'plain-at')
    if (fs.existsSync(at)) assert.ok(!fs.existsSync(fs.readFileSync(at, 'utf8')), '암호 없는 PDF 가 남음')
  }
  return { root, deck, pdf, env, storage, kept }
}
function cli(s, env = {}) {
  const child = spawn(process.execPath, [CLI, 'build', s.deck, '--format', 'pdf', '--password=1234'], { env: { ...s.env, ...env } })
  let log = ''
  child.stderr.on('data', d => { log += d })
  return { child, done: new Promise(resolve => child.on('close', code => resolve({ code, log }))) }
}

test('명령줄: 비밀번호를 걸면 암호화된 PDF 만 결과 자리에 씀', async t => {
  const s = setup(t, 'ok')
  const { code, log } = await cli(s).done
  assert.strictEqual(code, 0, log)
  assert.match(fs.readFileSync(s.pdf, 'utf8'), /Encrypt/)
  assert.ok(!fs.existsSync(fs.readFileSync(path.join(s.root, 'plain-at'), 'utf8')))
})
for (const [name, qpdf] of [['비밀번호를 걸지 못하면', 'broken'], ['비밀번호 도구를 받지 못하면', 'none']]) {
  test(`명령줄: ${name} 이전 PDF 가 그대로임`, async t => {
    const s = setup(t, qpdf)
    const { code, log } = await cli(s).done
    assert.strictEqual(code, 1, log)
    s.kept()
  })
}
test('명령줄: 내보내는 중에 멈춰도 이전 PDF 가 그대로임', { skip: process.platform === 'win32' && '윈도우에는 종료 신호가 없음' }, async t => {
  const s = setup(t, 'ok')
  const run = cli(s, { SLOW: '1' })
  await wait('내보내기 시작', () => fs.existsSync(path.join(s.root, 'plain-at')))
  run.child.kill('SIGTERM')
  assert.strictEqual((await run.done).code, 143)
  s.kept()
})

// ---------- 확장: vscode 를 흉내 내 명령을 실제로 부른다 ----------
let vscode
const load = Module._load
Module._load = (name, ...rest) => (name === 'vscode' ? vscode : load(name, ...rest))
function activate(t, s, settings = {}, docs = []) {
  const commands = {}, shown = [], tokens = []
  const none = () => ({ dispose() {} })
  class Uri { constructor(fsPath) { this.fsPath = fsPath; this.scheme = 'file' } static file(p) { return new Uri(p) } static parse(p) { return { toString: () => p } } }
  const message = async text => { shown.push(text) }
  vscode = {
    Uri, ProgressLocation: {}, ViewColumn: {}, ConfigurationTarget: {},
    env: { openExternal() {} }, extensions: { getExtension() {} },
    commands: { registerCommand: (id, run) => { commands[id] = run; return none() }, executeCommand: async () => {} },
    workspace: { getConfiguration: () => ({ get: (k, d) => settings[k] ?? d, update: async () => {} }), getWorkspaceFolder: () => undefined, textDocuments: docs, onDidChangeConfiguration: none },
    window: {
      onDidChangeActiveTextEditor: none, onDidCloseTerminal: none, registerUriHandler: none, tabGroups: { onDidChangeTabs: none, all: [], activeTabGroup: {} },
      createOutputChannel: () => ({ appendLine() {}, show() {}, dispose() {} }),
      showInformationMessage: message, showWarningMessage: message, showErrorMessage: message,
      withProgress: (_, run) => { const on = [], token = { isCancellationRequested: false, onCancellationRequested: f => { on.push(f); return none() } }; tokens.push(() => { token.isCancellationRequested = true; for (const f of on) f() }); return run({ report() {} }, token) },
    },
  }
  for (const k of ['HOME', 'USERPROFILE', 'npm_config_registry', 'npm_config_fetch_retries']) { const old = process.env[k]; process.env[k] = s.env[k]; t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old }) }
  const context = { subscriptions: [], globalState: { get: () => true, update() {} }, globalStorageUri: { fsPath: s.storage }, extensionPath: path.join(__dirname, '..'), extension: { packageJSON: {} }, secrets: { get: async () => undefined, onDidChange: none } }
  require('../extension.js').activate(context)
  return { run: id => commands[id](Uri.file(s.deck)), shown, cancel: () => tokens.at(-1)(), tokens }
}

test('확장: 비밀번호를 걸지 못하면 이전 PDF 가 그대로임', async t => {
  const s = setup(t, 'broken')
  const { run, shown } = activate(t, s, { pdfPassword: '1234' })
  await run('openWithSlidev.export.pdfPassword')
  assert.match(shown.join(), /비밀번호 설정에 실패/)
  s.kept()
})
test('확장: 내보내는 중에 취소해도 이전 PDF 가 그대로임', async t => {
  const s = setup(t, 'ok')
  process.env.SLOW = '1'; t.after(() => { delete process.env.SLOW })
  const { run, cancel } = activate(t, s, { pdfPassword: '1234' })
  const done = run('openWithSlidev.export.pdfPassword')
  await wait('내보내기 시작', () => fs.existsSync(path.join(s.root, 'plain-at')))
  cancel()
  await done
  s.kept()
})
test('확장: 저장하지 못한 덱은 옛 내용으로 내보내지 않음', async t => {
  const s = setup(t, 'ok')
  const { run, shown } = activate(t, s, {}, [{ uri: { fsPath: s.deck }, isDirty: true, save: async () => false }])
  await run('openWithSlidev.export.pdf')
  assert.match(shown.join(), /저장하지 못해/)
  s.kept()
})
