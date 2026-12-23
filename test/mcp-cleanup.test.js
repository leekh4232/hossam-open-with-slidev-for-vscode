// 이전 MCP 등록 정리를 임시 폴더의 가짜 설정으로 시험한다. 이 컴퓨터의 Claude Code · Codex 설정과 명령은 쓰지 않는다: node --test test/mcp-cleanup.test.js
const { test, beforeEach } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { removeOldMcp } = require('../mcp-cleanup.js')

const NEW = 'hossam-open-with-slidev', OLD = 'open-with-slidev'
let home, dir, entry, claudeFile, codexFile, commands

beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-cleanup-test-'))
  process.env.HOME = process.env.USERPROFILE = home
  delete process.env.CLAUDE_CONFIG_DIR
  process.env.CODEX_HOME = path.join(home, 'other-codex')   // 터미널에서 켠 창처럼 다른 폴더를 가리켜도 ~/.codex 를 정리해야 한다
  dir = path.join(home, 'storage')
  entry = path.join(dir, 'mcp.js')
  claudeFile = path.join(home, '.claude.json')
  codexFile = path.join(home, '.codex', 'config.toml')
  commands = []
  fs.mkdirSync(path.join(dir, 'windows'), { recursive: true })
  fs.mkdirSync(path.dirname(codexFile))
  fs.writeFileSync(entry, '')
})

const claude = servers => fs.writeFileSync(claudeFile, JSON.stringify({ mcpServers: Object.fromEntries(Object.entries(servers).map(([name, file]) => [name, { command: 'node', args: [file] }])) }))
const codex = servers => fs.writeFileSync(codexFile, Object.entries(servers).map(([name, file]) => `[mcp_servers.${name}]\ncommand = "node"\nargs = [${JSON.stringify(file)}]\n`).join('\n'))
/** claude · codex 의 mcp remove 를 흉내 낸다. */
async function fakeRun(command, env) {
  commands.push(command)
  const name = command.split(' ').pop()
  if (command.includes('claude')) {
    const config = JSON.parse(fs.readFileSync(claudeFile, 'utf8'))
    delete config.mcpServers[name]
    fs.writeFileSync(claudeFile, JSON.stringify(config))
  } else if (!env.CODEX_HOME) {
    fs.writeFileSync(codexFile, fs.readFileSync(codexFile, 'utf8').split(/^(?=\[)/m).filter(t => !t.startsWith(`[mcp_servers.${name}]`)).join(''))
  }
}

test('이 확장이 넣은 등록만 지우고 파일도 지운다', async () => {
  claude({ [NEW]: entry, [OLD]: '/other/mcp.js' })
  codex({ [OLD]: entry, [NEW]: '/other/mcp.js', 'slidev-for-ai': entry })
  assert.equal(await removeOldMcp(dir, undefined, fakeRun), true)
  assert.deepEqual(commands, [`"claude" mcp remove --scope user ${NEW}`, `"codex" mcp remove ${OLD}`])
  assert.deepEqual(fs.readdirSync(dir), [])
  assert.equal(await removeOldMcp(dir, undefined, fakeRun), false)   // 다음 실행 때는 할 일이 없다
  assert.equal(commands.length, 2)
})

test('지우지 못하면 알리지 않고 다음 실행 때 다시 한다', async () => {
  claude({ [NEW]: entry })
  assert.equal(await removeOldMcp(dir, undefined, async () => {}), false)
  assert.equal(await removeOldMcp(dir, undefined, fakeRun), true)
})

test('창 두 개가 함께 켜져도 한 창만 지웠다고 답한다', async () => {
  claude({ [NEW]: entry })
  const both = await Promise.all([removeOldMcp(dir, undefined, fakeRun), removeOldMcp(dir, undefined, fakeRun)])
  assert.deepEqual(both.sort(), [false, true])
  assert.equal(commands.length, 1)
})
