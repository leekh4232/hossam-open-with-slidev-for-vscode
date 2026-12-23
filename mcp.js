// Hossam Open with Slidev — AI 에이전트용 MCP 서버의 VS Code 연결부. 도구 정의와 통신은 플러그인과 같은 plugin/server/mcp-core.js 를 쓴다.
// 미리보기(open · list · stop)는 열려 있는 VS Code 창의 확장에 맡기고(접속 정보는 <확장 저장소>/windows/*.json),
// 내보내기(build)는 cli.js 를 그대로 돌린다. 확장이 <확장 저장소>/mcp.js 에 써 두는 파일이 start(저장소) 를 부른다.
const path = require('path')
const fs = require('fs')
const http = require('http')
const { spawn } = require('child_process')
const core = require('./plugin/server/mcp-core.js')
const { version } = require('./package.json')

/** 창 하나의 확장에 요청한다. 테마를 처음 받을 때 몇 분 걸릴 수 있어 시간 제한은 두지 않는다. */
function ask(win, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: win.port, method: 'POST', headers: { authorization: `Bearer ${win.token}` } }, res => {
      let text = ''
      res.setEncoding('utf8').on('data', d => { text += d }).on('end', () => (res.statusCode === 200 ? resolve(JSON.parse(text)) : reject(new Error(`HTTP ${res.statusCode}`))))
    })
    req.on('error', reject)
    req.end(JSON.stringify(body))
  })
}
/** 응답하는 VS Code 창들, 마지막에 쓴 창이 앞: [{ port, token, folders, sessions }]. 비정상 종료한 창이 남긴 파일은 지운다. */
async function windows(storage) {
  const dir = path.join(storage, 'windows')
  const found = await Promise.all((fs.existsSync(dir) ? fs.readdirSync(dir) : []).map(async name => {
    const f = path.join(dir, name)
    try {
      const win = { ...JSON.parse(fs.readFileSync(f, 'utf8')), usedAt: fs.statSync(f).mtimeMs }
      return { ...win, ...(await ask(win, { action: 'list' })) }
    } catch (e) {
      if (e.code === 'ECONNREFUSED') fs.rmSync(f, { force: true })
    }
  }))
  return found.filter(Boolean).sort((a, b) => b.usedAt - a.usedAt)
}
const contains = (dir, f) => { const rel = path.relative(dir, f); return !rel.startsWith('..') && !path.isAbsolute(rel) }

let child = null
function build(f, format, { password, overwrite }) {
  return new Promise((resolve, reject) => {
    const args = [path.join(__dirname, 'cli.js'), 'build', f, '--format', format, ...(password ? [`--password=${password}`] : []), ...(overwrite ? ['--force'] : [])]
    child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    let made = '', log = ''
    child.stdout.setEncoding('utf8').on('data', d => { made += d })
    child.stderr.setEncoding('utf8').on('data', d => { log += d })
    child.on('error', reject)
    child.on('close', code => {
      child = null
      if (code === 0) return resolve({ created: made.trim().split(/\r?\n/), warnings: log.split(/\r?\n/).filter(l => l.startsWith('⚠️')) })
      reject(new core.ToolError(log.split(/\r?\n/).filter(l => l.startsWith('❌')).join('\n').replace('--force', 'overwrite: true (사용자에게 먼저 확인)') || log.trim() || `종료 코드 ${code}`))
    })
  })
}

function start(storage) {
  const ownerOf = (wins, f) => wins.find(w => w.sessions.some(s => s.file === f))
  core.start({
    version,
    intro: 'Use these tools FIRST for any Slidev work (슬라이드, 발표 자료, 강의 덱 제작 · 미리보기 · 내보내기), instead of running "slidev", "npx slidev", "slidev build" or "slidev export" in a shell. They drive the user\'s "Hossam Open with Slidev for VSCode" VS Code extension, which already handles the Slidev install, themes, ports and settings. Previews open in VS Code; slidev_build works without VS Code.',
    // macOS 의 한글 파일 이름은 VS Code 와 같은 NFC 로 맞춰야 같은 파일로 알아본다
    resolve: value => path.resolve(process.platform === 'darwin' ? value.normalize('NFC') : value),
    list: async () => (await windows(storage)).flatMap(w => w.sessions),
    async stop(f) {
      const owner = ownerOf(await windows(storage), f)
      if (!owner) throw new core.ToolError(`띄워 둔 미리보기가 없습니다: ${f}`)
      return ask(owner, { action: 'stop', file: f })
    },
    async open(f, { restart }) {
      const wins = await windows(storage)
      // 이미 띄운 창 → 파일이 든 폴더를 연 창 → 마지막에 쓴 창
      const win = ownerOf(wins, f) || wins.find(w => w.folders.some(d => contains(d, f))) || wins[0]
      if (!win) throw new core.ToolError('열려 있는 VS Code 창이 없어 미리보기를 띄울 수 없습니다. 사용자에게 VS Code 를 열어 달라고 하거나, slidev_build 로 파일을 만드세요.')
      return ask(win, { action: 'open', file: f, restart })
    },
    build,
    close() { child?.kill('SIGTERM') },
  })
}

module.exports = { start }
