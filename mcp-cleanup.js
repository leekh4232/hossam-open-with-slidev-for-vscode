// 0.17 까지 이 확장이 Claude Code 와 Codex 에 등록하던 MCP 서버를 치운다. AI 기능은 별도 제품 hossam-open-with-slidev-for-ai 로 옮겼다.
// 이 확장이 넣은 등록(확장 저장소의 mcp.js 를 실행하는 것)만 지우고, 이름이 같아도 다른 것을 가리키면 그대로 둔다.
// package.json 의 onStartupFinished 는 md 를 열지 않아도 이 정리가 되게 하려고 남겨 둔 것이다.
const { exec } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { withLock } = require('./feedback.js')

const NAMES = ['hossam-open-with-slidev', 'open-with-slidev']   // 뒤의 것은 0.15 까지 쓰던 이름

function readText(file) { try { return fs.readFileSync(file, 'utf8') } catch { return '' } }

/** Claude Code 의 설정(JSON)에서 entry 를 실행하는 등록의 이름들. */
function inClaude(text, entry) {
  let servers
  try { servers = JSON.parse(text).mcpServers || {} } catch { return [] }
  return NAMES.filter(name => servers[name]?.args?.includes(entry))
}
/** Codex 의 설정(TOML)에서 entry 를 실행하는 등록의 이름들. */
function inCodex(text, entry) {
  const tables = text.split(/^(?=\[)/m)
  return NAMES.filter(name => {
    const table = tables.find(t => t.startsWith(`[mcp_servers.${name}]`) || t.startsWith(`[mcp_servers."${name}"]`)) || ''
    const body = table.replace(/^\s*#.*$/gm, '')
    return body.includes(JSON.stringify(entry)) || body.includes(`'${entry}'`)   // 윈도우 경로는 작은따옴표로 적히기도 한다
  })
}

/** 등록이 있을 수 있는 설정 파일들. 환경 변수가 다른 폴더를 가리켜도(터미널에서 code 로 켠 창) 기본 위치를 함께 본다. */
function places(claudeBin) {
  const dirs = variable => [...new Set([process.env[variable] || undefined, undefined])]   // undefined: 기본 위치
  return [
    ...dirs('CLAUDE_CONFIG_DIR').map(dir => ({
      file: path.join(dir || os.homedir(), '.claude.json'),
      find: inClaude,
      env: { CLAUDE_CONFIG_DIR: dir },
      commands: ['claude', claudeBin].filter(Boolean).map(bin => `"${bin}" mcp remove --scope user`)
    })),
    ...dirs('CODEX_HOME').map(dir => ({
      file: path.join(dir || path.join(os.homedir(), '.codex'), 'config.toml'),
      find: inCodex,
      env: { CODEX_HOME: dir },
      commands: ['"codex" mcp remove']
    }))
  ]
}

/** 명령이 끝나기를 기다린다. 성공했는지는 설정 파일을 다시 읽어 확인한다. */
function run(command, env) {
  return new Promise(resolve => exec(command, { windowsHide: true, timeout: 30000, env: { ...process.env, ...env } }, () => resolve()))
}

/** dir(확장 저장소)의 mcp.js 를 가리키는 등록과 그 파일들을 지운다. 등록을 하나라도 지웠으면 true.
 *  지우지 못한 등록은 설정에 남아 있으므로 다음에 부를 때 다시 지운다. claudeBin: PATH 에 claude 가 없을 때 쓸 실행 파일. */
async function removeOldMcp(dir, claudeBin, runCommand = run) {
  const entry = path.join(dir, 'mcp.js')
  const registered = place => place.find(readText(place.file), entry)
  const all = places(claudeBin)
  let removed = false
  if (all.some(place => registered(place).length)) {
    // 창 여러 개가 함께 켜져도 한 창만 지우고 알리게 한다
    removed = await withLock(path.join(dir, 'mcp-cleanup.lock'), async () => {
      const count = () => all.flatMap(registered).length
      const before = count()
      for (const place of all) for (const command of place.commands) {
        for (const name of registered(place)) await runCommand(`${command} ${name}`, place.env)
      }
      return count() < before
    })
  }
  try {
    for (const name of ['mcp.js', 'windows']) fs.rmSync(path.join(dir, name), { recursive: true, force: true })
  } catch { /* 다른 프로그램이 쓰는 중이면 다음 실행 때 지운다 */ }
  return removed
}

module.exports = { removeOldMcp }
