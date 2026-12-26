// 시험에서 vscode 를 흉내 내 확장의 명령을 실제로 부른다. 터미널은 Slidev 대신 그 포트에 빈 웹 서버를 띄운다.
const assert = require('node:assert')
const http = require('http')
const path = require('path')
const Module = require('module')

let vscode
const load = Module._load
Module._load = (name, ...rest) => (name === 'vscode' ? vscode : load(name, ...rest))

const wait = async (what, check) => { for (let i = 0; i < 100; i++) { if (check()) return; await new Promise(r => setTimeout(r, 50)) } assert.fail(`기다리다 끝남: ${what}`) }

/** s: { deck, env, storage }. settings: openWithSlidev.* 설정값. docs: 열려 있는 문서 */
function activate(t, s, settings = {}, docs = []) {
  const commands = {}, shown = [], opened = [], panels = [], terminals = [], executed = [], tabs = []
  let cancel, changeTabs
  const none = () => ({ dispose() {} })
  class Uri { constructor(fsPath) { this.fsPath = fsPath; this.scheme = 'file' } static file(p) { return new Uri(p) } static parse(p) { return { toString: () => p } } }
  const message = async text => { shown.push(text) }
  vscode = {
    Uri, ProgressLocation: {}, ViewColumn: {}, ConfigurationTarget: {},
    env: { openExternal: uri => { opened.push(String(uri)) } }, extensions: { getExtension() {} },
    commands: { registerCommand: (id, run) => { commands[id] = run; return none() }, executeCommand: async (...args) => { executed.push(args) }, getCommands: async () => [] },
    workspace: { getConfiguration: () => ({ get: (k, d) => settings[k] ?? d, update: async () => {} }), getWorkspaceFolder: () => undefined, textDocuments: docs, onDidChangeConfiguration: none },
    window: {
      onDidChangeActiveTextEditor: none, onDidCloseTerminal: none, registerUriHandler: none, tabGroups: { onDidChangeTabs: f => { changeTabs = f; return none() }, all: [{ tabs }] },
      createOutputChannel: () => ({ appendLine() {}, show() {}, dispose() {} }),
      showInformationMessage: message, showWarningMessage: message, showErrorMessage: message,
      withProgress: (_, run) => {
        const on = [], token = { isCancellationRequested: false, onCancellationRequested: f => { on.push(f); return none() } }
        cancel = () => { token.isCancellationRequested = true; for (const f of on) f() }
        return run({ report() {} }, token)
      },
      createWebviewPanel: (_, title) => { const p = { title, webview: {}, reveal() {}, onDidDispose: none }; panels.push(p); return p },
      createTerminal: ({ env }) => {
        const info = JSON.parse(Buffer.from(env.OWS_INFO, 'base64url').toString('utf8')), server = http.createServer((_, res) => res.end())
        const stop = () => { server.closeAllConnections(); server.close() }
        t.after(stop)
        terminals.push(info)
        return { show() {}, dispose: stop, sendText: () => server.listen(info.port, '127.0.0.1') }
      },
    },
  }
  for (const [k, v] of Object.entries(s.env)) {
    const old = process.env[k]
    if (old === v) continue
    process.env[k] = v
    t.after(() => { if (old === undefined) delete process.env[k]; else process.env[k] = old })
  }
  const root = path.join(__dirname, '..', '..')
  require('../../extension.js').activate({ subscriptions: [], globalState: { get: () => true, update() {} }, globalStorageUri: { fsPath: s.storage }, extensionPath: root, extension: { packageJSON: {} }, secrets: { get: async () => undefined, onDidChange: none } })
  return { run: (id, file = s.deck) => commands[id](Uri.file(file)), shown, opened, panels, terminals, executed, tabs, changeTabs: e => changeTabs(e), cancel: () => cancel() }
}

module.exports = { activate, wait }
