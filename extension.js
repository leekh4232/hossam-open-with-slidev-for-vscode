// Hossam Open with Slidev — 우클릭한 md 파일을 Slidev 개발 서버로 띄운다.
// 동작: md 파일 폴더에서 위로 올라가며 Slidev 가 설치된 프로젝트(node_modules/.bin/slidev 또는 package.json 의 @slidev/cli)를 찾고
//       (projectRoot 설정이 있으면 그 폴더), 빈 포트를 골라 그 폴더의 터미널에서 `node <slidev.mjs> <상대경로> --port N …` 을 실행한다.
//       쓰는 Slidev: 프로젝트(루트 위쪽 node_modules/@slidev/cli)에 있으면 그것(버전을 고정한 저장소 존중), 없으면 전역 설치(npm -g).
//       전역도 없으면 `npm install -g @slidev/cli @slidev/theme-default` 를 터미널에서 직접 실행하라고 알림으로 안내한다(자동 설치는 권한 오류가 날 수 있어 하지 않는다).
//       찾은 패키지 폴더를 설정 openWithSlidev.slidevPath 에 기록해 그 뒤로는 실행·빌드에 바로 쓴다. 저장소마다 node_modules 를 만들지 않는다.
//       내장 테마(plugin/server/themes.json): 프런트매터 theme 이름이나 defaultTheme 설정이 목록에 있으면 캐시 폴더에 npm 으로 내려받아 --theme 절대 경로로 넘긴다.
//       프런트매터 theme 가 경로(./hossam 등)면 손대지 않고 Slidev 가 그대로 읽는다.
//       서버가 응답하면 설정에 따라 외부 브라우저(--open) 또는 VS Code Simple Browser 에 띄우고, 발표자 모드도 열 수 있다.
//       md 파일 하나가 서버 하나, 포트 하나를 쓴다: 다른 파일을 열면 다음 빈 포트에 따로 띄우고, 같은 파일은 띄워 둔 서버를 다시 쓴다 (onRerun 설정대로).
//       AI 에이전트는 MCP 서버(mcp.js)로 같은 기능을 쓴다: mcp.js 가 창마다 띄운 로컬 HTTP(아래 「AI 에이전트」)로 미리보기를 맡긴다. 설정 목록은 package.json 의 contributes.configuration.
const path = require('path')
const fs = require('fs')
const net = require('net')
const http = require('http')
const os = require('os')
const crypto = require('crypto')
const { exec, spawn } = require('child_process')
const { registerFeedback } = require('./feedback-panel.js')

// 내장 테마 카탈로그 (plugin/server/themes.json): 공식 갤러리 + 추천. 이름만으로 쓸 수 있고, 처음 쓸 때 캐시 폴더에 npm 으로 내려받는다.
const SHARED = path.join(__dirname, 'plugin', 'server')   // 별도 저장소 hossam-open-with-slidev-for-ai 에도 사본이 있는 코드
const CATALOG = require('./plugin/server/themes.json')
const BY_ID = new Map(CATALOG.map(t => [t.id, t]))
const BY_PKG = new Map(CATALOG.map(t => [t.pkg, t]))

// ---------- vscode 없이도 쓰는 순수 함수 (node 로 테스트 가능) ----------
function hasSlidevDep(dir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    return Boolean((pkg.dependencies || {})['@slidev/cli'] || (pkg.devDependencies || {})['@slidev/cli'])
  } catch { return false }
}
function isSlidevRoot(dir) { return fs.existsSync(path.join(dir, 'node_modules', '.bin', 'slidev')) || hasSlidevDep(dir) }

/** md 파일 폴더에서 위로 올라가며 Slidev 프로젝트 루트를 찾는다. stopDir(워크스페이스 루트)를 지나면 null. */
function findSlidevRoot(startDir, stopDir) {
  let dir = startDir
  for (;;) {
    if (isSlidevRoot(dir)) return dir
    const parent = path.dirname(dir)
    if (parent === dir || dir === stopDir) return null
    dir = parent
  }
}

/** 간단한 glob → 정규식. `**` 는 폴더 여러 단계, `*` 는 한 이름 안, `?` 는 한 글자. */
function globToRegExp(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2 } else { re += '.*'; i += 1 }
      } else re += '[^/]*'
    } else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp('^' + re + '$')
}
/** 워크스페이스 기준 상대 경로가 패턴 중 하나와 맞는가. 폴더가 없는 패턴(*.nb.md)은 파일 이름만 비교. */
function matchesPatterns(relPath, patterns) {
  const p = relPath.split(path.sep).join('/')
  const base = p.slice(p.lastIndexOf('/') + 1)
  return (patterns || []).some(g => globToRegExp(g).test(g.includes('/') ? p : base))
}

/** md 맨 앞 프런트매터에 theme 키가 있는가. */
function frontmatterHasTheme(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  return Boolean(m && /^theme\s*:/m.test(m[1]))
}
/** md 프런트매터의 theme 값 (없으면 null). */
function frontmatterTheme(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return null
  const t = m[1].match(/^theme\s*:\s*(.+?)\s*$/m)
  return t ? t[1].replace(/^['"]|['"]$/g, '') : null
}
/** 경로처럼 보이는 테마 값인가 (./, ../, /, C:\, ~). */
function isPathLike(v) { return /^(\.{1,2}[\\/]|[\\/]|[A-Za-z]:[\\/]|~)/.test(v) }
/** Slidev 규칙대로 테마 이름 → 패키지 이름 후보. */
function themeCandidates(name) {
  if (name.startsWith('@') || name.startsWith('slidev-theme-')) return [name]
  return [`@slidev/theme-${name}`, `slidev-theme-${name}`]
}
/** 이름(짧은 id, 패키지 이름)으로 카탈로그 항목 찾기. 없으면 null. */
function catalogEntry(name) {
  if (BY_ID.has(name)) return BY_ID.get(name)
  for (const c of themeCandidates(name)) if (BY_PKG.has(c)) return BY_PKG.get(c)
  return null
}
/** startDir 에서 위로 올라가며 node_modules/<pkg> 가 있는지. */
function findLocalPackage(startDir, pkg) {
  let dir = startDir
  for (;;) {
    if (fs.existsSync(path.join(dir, 'node_modules', pkg, 'package.json'))) return path.join(dir, 'node_modules', pkg)
    const parent = path.dirname(dir)
    if (parent === dir) return null
    dir = parent
  }
}

// ---------- 테마 캐시 (globalStorage/themes): npm 으로 내려받아 두고 --theme 절대 경로로 넘긴다 ----------
function cacheInit(cacheDir) {
  fs.mkdirSync(cacheDir, { recursive: true })
  const pkg = path.join(cacheDir, 'package.json')
  if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, JSON.stringify({ name: 'open-with-slidev-themes', private: true, description: 'Hossam Open with Slidev 익스텐션이 내려받은 Slidev 테마 캐시' }, null, 2))
  // legacy-peer-deps: 테마의 peer(@slidev/cli 등)를 끌어오지 않게. fetch-*: 느린 회선·큰 tarball 에서 끊기지 않게 재시도와 시간을 넉넉히
  fs.writeFileSync(path.join(cacheDir, '.npmrc'), 'legacy-peer-deps=true\naudit=false\nfund=false\nprogress=false\nfetch-retries=5\nfetch-timeout=600000\n')
}
function cachedThemePath(cacheDir, pkg) {
  const p = path.join(cacheDir, 'node_modules', pkg)
  return fs.existsSync(path.join(p, 'package.json')) ? p : null
}
/** 자식 프로세스와 그 아래(npm → node …)를 모두 끝낸다. */
function killTree(child) {
  if (process.platform === 'win32') exec(`taskkill /pid ${child.pid} /T /F`)
  else { try { process.kill(-child.pid, 'SIGTERM') } catch { child.kill('SIGTERM') } }
}
/** dir 에서 `npm <args>` 를 돌린다. 한 번에 하나씩만(npm 둘이 겹치지 않게). opts.onOutput(line) 으로 출력을 받고, opts.token 이 취소되면 중단한다('cancelled' 로 reject).
 *  시간 제한은 없다: 윈도우 첫 설치는 수 분이 걸릴 수 있다. 실패하면 npm 의 마지막 오류 줄들을 담은 Error 로 reject. */
let installQueue = Promise.resolve()
function runNpm(dir, args, opts = {}) {
  const run = () => new Promise((resolve, reject) => {
    // shell: 윈도우의 npm.cmd 를 찾기 위해. detached(POSIX): 취소할 때 프로세스 그룹째 끝내기 위해
    const child = spawn(`npm ${args}`, { cwd: dir, shell: true, detached: process.platform !== 'win32', windowsHide: true })
    const lines = []
    const take = chunk => { for (const l of chunk.toString().split(/\r?\n/)) if (l.trim()) { lines.push(l); opts.onOutput?.(l) } }
    child.stdout.on('data', take); child.stderr.on('data', take)
    const sub = opts.token?.onCancellationRequested(() => killTree(child))
    child.on('error', e => { sub?.dispose(); reject(new Error(e.message)) })
    child.on('close', code => {
      sub?.dispose()
      if (opts.token?.isCancellationRequested) return reject(new Error('cancelled'))
      if (code === 0) return resolve(lines.join('\n'))
      const errs = lines.filter(l => !/^npm (http|warn|notice)/i.test(l)).slice(-8)
      reject(new Error(errs.join('\n') || `npm 종료 코드 ${code}`))
    })
  })
  const p = installQueue.then(run, run)
  installQueue = p.catch(() => {})
  return p
}
/** 테마 캐시 폴더에 패키지를 설치한다. vite 는 vite.config 를 가진 테마(neversink 등)가 필요로 해 함께 둔다. */
function npmInstall(cacheDir, pkgs, opts = {}) {
  cacheInit(cacheDir)
  const list = [...new Set([...pkgs, 'vite'])].map(p => `"${p}"`).join(' ')
  return runNpm(cacheDir, `install --save --loglevel=http ${list}`, opts)
}

// ---------- 쓸 Slidev 찾기: 프로젝트 로컬(node_modules/@slidev/cli) 우선, 없으면 전역(npm -g) ----------
/** 전역 Slidev 가 없을 때 터미널에서 설치하는 패키지. 기본 테마는 theme 가 없는 덱에 Slidev 가 쓴다 (전역 cli 옆에 있어야 찾는다). */
const GLOBAL_PKGS = ['@slidev/cli', '@slidev/theme-default']
/** 윈도우 PowerShell 은 npm.ps1 을 먼저 잡아 실행 정책에 막힐 수 있어 npm.cmd 로 부른다 */
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm'
/** dir 가 실행·빌드에 쓸 수 있는 @slidev/cli 패키지 폴더인가 (bin/slidev.mjs 로 띄우고 dist/ 로 빌드한다) */
function slidevPkgOk(dir) {
  return Boolean(dir) && fs.existsSync(path.join(dir, 'bin', 'slidev.mjs')) && fs.existsSync(path.join(dir, 'dist', 'index.mjs'))
}
/** 패키지 폴더 → 터미널에서 `node <이 파일>` 로 띄울 실행 파일. PATH 의 slidev 셸 스크립트 대신 절대 경로를 써서 PATH 에 기대지 않는다. */
function slidevBin(pkgDir) { return path.join(pkgDir, 'bin', 'slidev.mjs') }
/** root 위쪽 node_modules 에 설치된 @slidev/cli (로컬 우선: 버전을 고정한 저장소를 존중). 없으면 null. */
function localSlidevPkg(root) { const p = findLocalPackage(root, '@slidev/cli'); return slidevPkgOk(p) ? p : null }
/** 셸 명령의 stdout (실패·시간 초과는 ''). exec 는 셸을 거쳐서 윈도우의 npm.cmd 도 찾는다. */
function shellOut(command) {
  return new Promise(resolve => exec(command, { windowsHide: true, timeout: 30000 }, (err, stdout) => resolve(err ? '' : String(stdout))))
}
/** `npm root -g` = 전역 node_modules 폴더. npm 을 못 찾으면 null. */
async function npmGlobalRoot() {
  const dir = (await shellOut(`${NPM} root -g`)).trim().split(/\r?\n/).pop() || ''
  return dir && fs.existsSync(dir) ? dir : null
}
/** PATH 의 slidev(which/where)에서 @slidev/cli 패키지 폴더를 찾는다. POSIX 는 심볼릭 링크를 풀면 …/@slidev/cli/bin/slidev.mjs 이고,
 *  윈도우는 npm 폴더의 slidev.cmd 옆 node_modules/@slidev/cli 에 있다. 없으면 null. */
async function slidevPkgFromPath() {
  const out = await shellOut(process.platform === 'win32' ? 'where slidev' : 'which slidev')
  for (const line of out.split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    let real
    try { real = fs.realpathSync(line) } catch { continue }
    for (const c of [path.dirname(path.dirname(real)), path.join(path.dirname(line), 'node_modules', '@slidev', 'cli')]) if (slidevPkgOk(c)) return c
  }
  return null
}
/** 전역 Slidev 패키지 폴더를 찾는다. ① 설정(slidevPath)에 기록된 경로가 유효하면 그것 ② npm root -g 의 @slidev/cli ③ PATH 의 slidev.
 *  { dir, recorded: ① 로 찾았는가 } 또는 null. */
async function detectGlobalSlidev(settingPath) {
  const s = (settingPath || '').trim()
  if (slidevPkgOk(s)) return { dir: s, recorded: true }
  const g = await npmGlobalRoot()
  const fromNpm = g && path.join(g, '@slidev', 'cli')
  if (slidevPkgOk(fromNpm)) return { dir: fromNpm, recorded: false }
  const fromPath = await slidevPkgFromPath()
  return fromPath ? { dir: fromPath, recorded: false } : null
}

/** defaultTheme 설정값 → 폴더가 실제로 있으면 절대 경로, 아니면 테마 이름 그대로. */
function resolveTheme(value, root) {
  const v = (value || '').trim()
  if (!v) return ''
  const abs = path.isAbsolute(v) ? v : path.resolve(root, v)
  return fs.existsSync(abs) ? abs : v
}

/** 쓸 테마를 정한다 (확장과 명령줄 cli.js 공통). get(이름) 은 openWithSlidev.* 설정값.
 *  ① 프런트매터에 이름이 있고 프로젝트에 그 패키지가 없는데 내장 목록에 있으면 캐시에서 ② 프런트매터에 없으면 defaultThemePath > defaultTheme(내장).
 *  { fm: 프런트매터 theme, themeArg: --theme 로 넘길 값, entry: 캐시에 준비해 그 경로를 --theme 로 넘길 내장 테마, themeMissing: 프로젝트에도 내장 목록에도 없는 프런트매터 테마 이름 } */
function themePlan(file, root, get) {
  let text = ''
  try { text = fs.readFileSync(file, 'utf8') } catch { /* 읽기 실패: 테마 처리 생략 */ }
  const fm = frontmatterTheme(text)
  let themeArg = '', entry = null
  let themeMissing = ''   // Slidev 가 npm 설치를 묻고, 패키지가 없으면 실패한다
  if (fm) {
    if (!isPathLike(fm) && !themeCandidates(fm).some(cand => findLocalPackage(path.dirname(file), cand) || findLocalPackage(root, cand))) {
      entry = catalogEntry(fm)
      if (!entry) themeMissing = fm
    }
  } else {
    const custom = (get('defaultThemePath') || '').trim()
    const sel = get('defaultTheme') || ''
    if (custom) themeArg = resolveTheme(custom, root)
    else if (sel && BY_ID.has(sel)) entry = BY_ID.get(sel)
  }
  return { fm, themeArg, entry, themeMissing }
}

// ---------- 빌드·내보내기 (확장과 명령줄 cli.js 공통) ----------
/** 내보내기 형식. out(md 경로) → 결과 경로. png 는 폴더(Slidev 가 비우고 다시 만든다), md 는 PNG 를 md 와 같은 폴더에 쓰므로 원본을 덮지 않게 하위 폴더로 보낸다. */
const EXPORTS = {
  pdf: { name: 'PDF', out: f => f.replace(/\.md$/i, '.pdf') },
  pptx: { name: 'PPTX', out: f => f.replace(/\.md$/i, '.pptx') },
  png: { name: 'PNG', out: f => f.replace(/\.md$/i, '-png'), dir: true },
  md: { name: 'Markdown', out: f => path.join(f.replace(/\.md$/i, '-md'), path.basename(f)) },
}
/** root 에서 돌릴 `slidev export` 명령. 덱이나 테마 경로에 대괄호가 있으면 glob-fix.js 를 먼저 읽혀 컴포넌트를 찾게 한다. */
function exportCommand(pkg, root, file, format, outPath, themeArg) {
  const fix = /[[\]]/.test(file + (themeArg || '')) ? `-r "${path.join(SHARED, 'glob-fix.js')}" ` : ''
  return `node ${fix}"${slidevBin(pkg)}" export "${path.relative(root, file)}" --format ${format} --output "${outPath}"${themeArg ? ` --theme "${themeArg}"` : ''}`
}
/** 같은 이름의 html 이 이미 있고 Slidev 로 만든 것이 아닌가 (덮어쓰기 전에 확인할 대상). */
function foreignHtml(outFile) {
  return fs.existsSync(outFile) && !fs.readFileSync(outFile, 'utf8').slice(0, 4000).includes('property="slidev:version"')
}
/** png 폴더에 PNG 가 아닌 파일이 들어 있는가 (Slidev 가 폴더를 통째로 지우므로 확인할 대상). */
function foreignPngDir(dir) {
  return fs.existsSync(dir) && fs.readdirSync(dir).some(n => !/\.png$/i.test(n))
}
/** slidev export 가 슬라이드를 찍는 데 쓰는 Playwright. 프로젝트(root 위쪽 node_modules)나 전역(npm -g)에 있는가. */
const PW_PKG = 'playwright-chromium'
async function globalPlaywright() { const g = await npmGlobalRoot(); const d = g && path.join(g, PW_PKG); return d && fs.existsSync(path.join(d, 'package.json')) ? d : null }
async function hasPlaywright(root) { return Boolean(findLocalPackage(root, PW_PKG) || await globalPlaywright()) }
/** PDF 비밀번호용 qpdf-wasm. 도구 캐시(toolsDir)에 한 번만 받아 모든 프로젝트에서 쓴다. */
const QPDF_PKG = '@neslinesli93/qpdf-wasm'
function qpdfDir(toolsDir) { const p = path.join(toolsDir, 'node_modules', QPDF_PKG); return fs.existsSync(path.join(p, 'dist', 'qpdf.js')) ? p : null }
function installQpdf(toolsDir, opts = {}) {
  fs.mkdirSync(toolsDir, { recursive: true })
  const pkg = path.join(toolsDir, 'package.json')
  if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, JSON.stringify({ name: 'open-with-slidev-tools', private: true, description: 'Hossam Open with Slidev 익스텐션이 내려받은 도구 캐시' }, null, 2))
  if (!fs.existsSync(path.join(toolsDir, '.npmrc'))) fs.writeFileSync(path.join(toolsDir, '.npmrc'), 'audit=false\nfund=false\nprogress=false\nfetch-retries=5\nfetch-timeout=600000\n')
  return runNpm(toolsDir, `install --loglevel=http "${QPDF_PKG}"`, opts)
}

/** host 의 port 에 응답하는 서버가 있는가. 모든 주소(0.0.0.0)에 묶은 서버(태블릿 발표의 --remote)는 macOS 에서 아래 listen 검사에 걸리지 않아 접속해 본다. */
function portAnswers(port, host) {
  return new Promise(resolve => {
    const s = net.connect({ port, host })
    const done = r => { s.destroy(); resolve(r) }
    s.once('connect', () => done(true)); s.once('error', () => done(false))
    s.setTimeout(500, () => done(false))
  })
}
/** host 에서 port 를 열 수 있는가. 이미 쓰는 중(EADDRINUSE)일 때만 false — IPv6 가 없는 환경의 ::1 오류 등은 비어 있는 것으로 본다. */
async function portFree(port, host) {
  if (await portAnswers(port, host)) return false
  return new Promise(resolve => {
    const s = net.createServer()
    s.once('error', e => resolve(e.code !== 'EADDRINUSE'))
    s.once('listening', () => s.close(() => resolve(true)))
    s.listen(port, host)
  })
}
/** start 부터 1씩 올리며 비어 있는 포트를 찾는다. { port, busy: [사용 중이던 포트…] }, 65535 까지 다 막혀 있으면 port 는 null.
 *  Slidev(Vite) 는 localhost 를 IPv6 [::1] 에 묶는 일이 많아(macOS·Node 17+), 127.0.0.1 과 ::1 둘 다 비어 있어야 빈 포트로 친다.
 *  claim(p): 비어 있는 포트를 써도 되면 true. 아직 서버가 뜨지 않아 비어 보이지만 다른 파일이 쓰기로 한 포트를 거른다. */
async function findFreePort(start, claim = () => true) {
  const busy = []
  for (let p = start; p <= 65535; p++) {
    // claim 은 검사가 끝난 뒤에 부른다: 검사하는 사이 다른 파일이 같은 포트를 골랐을 수 있다
    if (await portFree(p, '127.0.0.1') && await portFree(p, '::1') && claim(p)) return { port: p, busy }
    busy.push(p)
  }
  return { port: null, busy }
}
/** 서버가 HTTP 응답을 줄 때까지 기다린다 (0.5초 간격, timeoutMs 까지). isCancelled() 가 true 가 되면 'cancelled'. */
function waitForServer(url, timeoutMs = 300000, isCancelled = () => false) {
  return new Promise(resolve => {
    const t0 = Date.now()
    const tick = () => {
      if (isCancelled()) return resolve('cancelled')
      const req = http.get(url, res => { res.resume(); resolve(true) })
      req.on('error', () => (Date.now() - t0 > timeoutMs ? resolve(false) : setTimeout(tick, 500)))
      req.setTimeout(2000, () => req.destroy())
    }
    tick()
  })
}

// ---------- 태블릿 발표 (Slidev --remote) ----------
// Slidev 개발 서버는 접속한 모든 화면의 쪽 번호를 서버로 공유한다. --remote <비밀번호> 로 띄우면 같은 네트워크의 기기가 접속할 수 있고,
// /presenter 는 비밀번호를 아는 사람만 연다. 다른 기기(localhost 가 아닌 주소)의 일반 화면은 쪽을 받기만 하고 보내지 않으므로
// 청중이 자기 태블릿에서 넘겨도 발표자·다른 청중의 화면은 움직이지 않는다.

/** 같은 네트워크의 다른 기기가 이 컴퓨터에 접속할 IPv4 주소 목록. 사설망 주소(192.168 · 10 · 172.16~31)를 앞에 둔다. */
function lanAddresses(ifaces = os.networkInterfaces()) {
  const all = []
  for (const list of Object.values(ifaces)) for (const d of list || []) {
    if (String(d.family).endsWith('4') && !d.internal && !d.address.startsWith('169.254.')) all.push(d.address)
  }
  const isPrivate = a => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)
  return [...all.filter(isPrivate), ...all.filter(a => !isPrivate(a))]
}
/** 청중 주소(슬라이드)와 발표자 주소(/presenter, 비밀번호 포함) */
function presentUrls(host, port, password) {
  const base = `http://${host}:${port}/`
  return { audience: base, presenter: `${base}presenter/?password=${encodeURIComponent(password)}` }
}
/** 발표자 비밀번호로 쓸 수 있는 글자인가 (명령줄에 따옴표 없이 넘기므로 영문·숫자·-·_ 만) */
function validPassword(pw) { return /^[A-Za-z0-9_-]{1,64}$/.test(pw) }
/** 매번 새로 만드는 발표자 비밀번호 (영문 소문자·숫자 6자) */
function randomPassword() { return Array.from(crypto.randomBytes(6), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('') }
/** text 의 QR 코드 SVG. Slidev 가 함께 설치하는 uqr 를 그 패키지 폴더 기준으로 찾아 쓴다. 못 찾으면 '' */
function qrSvg(text, pkgDirs) {
  for (const dir of pkgDirs.filter(Boolean)) {
    try { return require(require.resolve('uqr', { paths: [dir] })).renderSVG(text, { border: 2 }) } catch { /* 다음 후보 */ }
  }
  return ''
}

// ---------- 익스텐션 ----------
const sessions = new Map()   // 파일 경로 → { terminal, port, url }
const starting = new Map()   // 아직 시작하는 중인 파일 경로 → launch 의 Promise (Slidev 내려받기 ~ 서버 응답 전). 그동안 같은 파일을 다시 열면 새로 띄우지 않는다
const reserved = new Map()   // 시작하는 중인 파일 경로 → 쓰기로 한 포트 (서버가 떠서 실제로 쓰기 전까지 다른 파일이 고르지 않게)
const notified = new Set()   // 프런트매터 테마 경고를 띄운 이름 ("theme:<이름>")
const DEFAULT_COMMAND = 'node "${slidev}" "${file}"'
const LEGACY_COMMAND = 'npx slidev "${file}"'   // 0.8 까지의 기본값. 설정에 그대로 적혀 있으면 기본값으로 본다

function activate(context) {
  const vscode = require('vscode')
  const cfg = () => vscode.workspace.getConfiguration('openWithSlidev')

  // 편집기 우클릭 메뉴 표시 여부: 현재 파일이 filePatterns 에 맞는가 (컨텍스트 키)
  const updateContext = () => {
    const ed = vscode.window.activeTextEditor
    let ok = false
    if (ed && ed.document.uri.scheme === 'file') {
      const ws = vscode.workspace.getWorkspaceFolder(ed.document.uri)?.uri.fsPath
      const rel = ws ? path.relative(ws, ed.document.uri.fsPath) : path.basename(ed.document.uri.fsPath)
      ok = matchesPatterns(rel, cfg().get('filePatterns', ['**/*.md']))
    }
    vscode.commands.executeCommand('setContext', 'openWithSlidev.matches', ok)
  }
  updateContext()
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(updateContext))

  // 확장 자동 업데이트(VS Code 설정 extensions.autoUpdate, 기본 켜짐)가 꺼져 있으면 처음 한 번만 켜기를 권한다.
  // 확장이 매니페스트로 정할 수 있는 값이 아니라 사용자가 버튼을 눌렀을 때만 설정을 바꾼다. 'onlyEnabledExtensions' 는 이 확장이 켜져 있으면 갱신되므로 그대로 둔다.
  const askedKey = 'autoUpdateAsked'
  const autoUpdate = vscode.workspace.getConfiguration('extensions').get('autoUpdate')
  if (!context.globalState.get(askedKey) && (autoUpdate === false || autoUpdate === 'onlySelectedExtensions')) {
    context.globalState.update(askedKey, true)
    vscode.window.showInformationMessage('Hossam Open with Slidev: 확장 자동 업데이트가 꺼져 있습니다. 켜면 새 버전이 나올 때 자동으로 설치됩니다.', '켜기', '그대로 두기').then(pick => {
      if (pick === '켜기') vscode.workspace.getConfiguration('extensions').update('autoUpdate', true, vscode.ConfigurationTarget.Global)
    })
  }

  const cacheDir = path.join(context.globalStorageUri.fsPath, 'themes')    // 내장 테마 캐시
  const toolsDir = path.join(context.globalStorageUri.fsPath, 'tools')     // 확장 전용 도구 캐시 (qpdf-wasm 등)
  const launcher = path.join(context.extensionPath, 'launch.js')            // 터미널 실행기 (배너 출력 + Slidev 실행)
  const out = vscode.window.createOutputChannel('Hossam Open with Slidev')   // npm 설치 출력
  context.subscriptions.push(out)
  registerFeedback(vscode, context)
  /** npm 설치를 돌리며 경과 시간과 받은 패키지 수를 알림에, npm 출력을 출력 창에 보여 준다. run(opts) 가 실제 설치. 취소하면 'cancelled' 로 던진다. */
  const withInstallProgress = (what, manual, run) => {
    out.show(true)
    out.appendLine(`[Hossam Open with Slidev] ${what} 내려받기 (직접 하려면: ${manual})`)
    return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Hossam Open with Slidev', cancellable: true }, (progress, token) => {
      const t0 = Date.now(); let fetched = 0
      const tick = () => progress.report({ message: `${what} 내려받는 중 (처음 한 번, 수 분 걸릴 수 있음) · ${Math.round((Date.now() - t0) / 1000)}초 · 패키지 ${fetched}개` })
      tick(); const timer = setInterval(tick, 1000)
      const onOutput = l => { out.appendLine(l); if (/^npm http (fetch|cache) .*\.tgz/.test(l)) fetched++ }   // tarball 하나 = 패키지 하나 (내려받음·캐시 모두)
      return run({ token, onOutput }).finally(() => clearInterval(timer))
    })
  }
  const installWithProgress = (what, pkgs) => withInstallProgress(what, `cd "${cacheDir}" && npm install --save ${pkgs.join(' ')}`, opts => npmInstall(cacheDir, pkgs, opts))
  /** 전역 설치가 필요할 때 자동으로 설치하지 않고(윈도우 등에서 권한 오류로 실패할 수 있다) 터미널에서 직접 실행하라고 알린다.
   *  '터미널 열기'는 명령을 입력만 해 두고(Enter 로 실행), '명령 복사'는 클립보드에 복사한 뒤 알림을 다시 띄운다.
   *  '설치 확인'을 누르면 true, 알림을 닫으면 false. note 는 알림 끝에 덧붙일 문장. */
  const askManualInstall = async (title, what, command, note = '') => {
    for (;;) {
      const pick = await vscode.window.showWarningMessage(`${title}: ${what} 가 설치돼 있지 않습니다. 터미널에서 ${command} 를 직접 실행해 설치한 뒤 '설치 확인'을 누르세요. '터미널 열기'를 누르면 명령을 입력해 두니 Enter 만 누르면 됩니다. 권한 오류가 나면 Windows 는 관리자 권한으로 연 터미널에서, macOS·Linux 는 앞에 sudo 를 붙여 실행하세요.${note}`, '터미널 열기', '명령 복사', '설치 확인')
      if (pick === '터미널 열기') {
        const t = vscode.window.createTerminal({ name: `${what} 설치` })
        t.show()
        t.sendText(command, false)   // 실행하지 않고 입력만 해 둔다
      } else if (pick === '명령 복사') await vscode.env.clipboard.writeText(command)
      else return pick === '설치 확인'
    }
  }
  /** 전역 Slidev 의 @slidev/cli 패키지 폴더를 돌려준다. 설정 slidevPath → npm root -g → PATH 순으로 찾고, 찾은 경로는 설정(사용자 전역)에 기록한다.
   *  없으면 터미널에서 `npm install -g` 로 직접 설치하라고 알리고, 사용자가 '설치 확인'을 누르면 다시 찾는다. 알림을 닫으면 null.
   *  파일 여럿을 연달아 열어도 탐지·설치는 한 번만 돌고 모두 그 결과를 기다린다. */
  const installCmd = `${NPM} install -g ${GLOBAL_PKGS.join(' ')}`
  let globalSlidev = null   // 진행 중인 탐지·설치 Promise
  /** 찾은 경로를 설정에 기록한다. 업데이트 직후 창을 다시 불러오기 전에는 설정이 아직 등록되지 않아 쓰기가 실패할 수 있다.
   *  기록은 캐시일 뿐이라 실패해도 실행은 계속한다 (다음에 다시 찾는다). */
  const recordSlidevPath = async dir => {
    try {
      await cfg().update('slidevPath', dir, vscode.ConfigurationTarget.Global)
      return true
    } catch (e) {
      out.appendLine(`[Hossam Open with Slidev] 설정 openWithSlidev.slidevPath 에 기록하지 못했습니다 (${e.message}). 이번에는 ${dir} 로 실행합니다.`)
      return false
    }
  }
  const ensureSlidevGlobal = () => {
    if (globalSlidev) return globalSlidev
    globalSlidev = (async () => {
      for (;;) {
        const found = await detectGlobalSlidev(cfg().get('slidevPath'))
        if (found) {
          if (!found.recorded && await recordSlidevPath(found.dir)) {
            out.appendLine(`[Hossam Open with Slidev] 전역 Slidev: ${found.dir} → 설정 openWithSlidev.slidevPath 에 기록`)
          }
          return found.dir
        }
        if (!(await askManualInstall('Hossam Open with Slidev', 'Slidev', installCmd, ' 이미 설치돼 있으면 설정 openWithSlidev.slidevPath 에 @slidev/cli 폴더 경로를 적으세요.'))) return null
      }
    })().finally(() => { globalSlidev = null })
    return globalSlidev
  }
  /** root 에서 쓸 @slidev/cli 패키지 폴더: 프로젝트 로컬이 있으면 로컬, 없으면 전역(없으면 설치 안내). 찾지 못하면 null. */
  const ensureSlidev = async root => localSlidevPkg(root) || ensureSlidevGlobal()
  /** 카탈로그 테마를 캐시에 준비하고 그 경로를 돌려준다. 실패·취소하면 null (안내 메시지 표시). */
  const ensureTheme = async (entry) => {
    const have = cachedThemePath(cacheDir, entry.pkg)
    if (have) return have
    try {
      await installWithProgress(`테마 '${entry.name}'`, [entry.pkg])
      return cachedThemePath(cacheDir, entry.pkg)
    } catch (e) {
      if (e.message === 'cancelled') return null
      out.appendLine(`[Hossam Open with Slidev] 설치 실패: ${e.message}`)
      vscode.window.showErrorMessage(`Hossam Open with Slidev: 테마 '${entry.name}' 설치 실패. 출력 창을 확인하세요. 터미널에서 직접: cd "${cacheDir}" && npm install --save ${entry.pkg}`)
      return null
    }
  }
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.downloadThemes', async () => {
    const picks = await vscode.window.showQuickPick(
      CATALOG.map(t => ({ label: t.name, description: t.id, detail: t.description, picked: Boolean(cachedThemePath(cacheDir, t.pkg)), entry: t })),
      { canPickMany: true, title: '미리 내려받을 Slidev 테마 (이미 받은 것은 체크됨)', placeHolder: '여러 개 선택 가능' })
    if (!picks) return
    // 아직 받지 않은 것만 받는다.
    const todo = picks.map(p => p.entry).filter(t => !cachedThemePath(cacheDir, t.pkg))
    if (!todo.length) { vscode.window.showInformationMessage('선택한 테마는 모두 이미 내려받았습니다.'); return }
    try {
      await installWithProgress(`테마 ${todo.length}개`, todo.map(t => t.pkg))
      vscode.window.showInformationMessage(`테마 ${todo.map(t => t.name).join(', ')} 준비 완료 (${cacheDir})`)
    } catch (e) {
      if (e.message === 'cancelled') return
      out.appendLine(`[Hossam Open with Slidev] 설치 실패: ${e.message}`)
      vscode.window.showErrorMessage(`테마 설치 실패. 출력 창을 확인하세요. 터미널에서 직접: cd "${cacheDir}" && npm install --save ${todo.map(t => t.pkg).join(' ')}`)
    }
  }))
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e => { if (e.affectsConfiguration('openWithSlidev')) updateContext() }))

  /** 명령 팔레트에서 md 편집기 없이 실행했을 때: 워크스페이스의 md 파일(filePatterns 에 맞는 것) 중에서 고른다. 없거나 취소하면 null. */
  const pickMarkdown = async () => {
    const patterns = cfg().get('filePatterns', ['**/*.md'])
    const found = await vscode.workspace.findFiles('**/*.md', '**/node_modules/**', 2000)
    const items = found
      .map(u => { const ws = vscode.workspace.getWorkspaceFolder(u)?.uri.fsPath; return { uri: u, rel: ws ? path.relative(ws, u.fsPath) : path.basename(u.fsPath) } })
      .filter(i => matchesPatterns(i.rel, patterns))
      .sort((a, b) => a.rel.localeCompare(b.rel))
      .map(i => ({ label: path.basename(i.rel), description: path.dirname(i.rel) === '.' ? '' : path.dirname(i.rel), uri: i.uri }))
    if (!items.length) {
      vscode.window.showWarningMessage(found.length
        ? `Hossam Open with Slidev: filePatterns 설정(${patterns.join(', ')})에 맞는 md 파일이 워크스페이스에 없습니다.`
        : 'Hossam Open with Slidev: 마크다운(.md) 파일을 열고 실행하거나, md 파일이 있는 폴더를 여세요.')
      return null
    }
    const pick = await vscode.window.showQuickPick(items, { title: 'Slidev 로 열 마크다운 파일', placeHolder: '파일 이름이나 폴더로 검색', matchOnDescription: true })
    return pick ? pick.uri : null
  }

  /** 실행 대상 md 파일과 프로젝트 루트를 정한다 (Open · Build 공통). 대상이 아니거나 취소하면 null. */
  const prepare = async (uri) => {
    const c = cfg()
    const isMd = u => u && u.scheme === 'file' && /\.md$/i.test(u.fsPath)
    let target = uri instanceof vscode.Uri ? uri : vscode.window.activeTextEditor?.document.uri
    if (!isMd(target)) {
      if (uri instanceof vscode.Uri) { vscode.window.showWarningMessage('Hossam Open with Slidev: 마크다운(.md) 파일에서 실행하세요.'); return }
      target = await pickMarkdown()
      if (!target) return
    }
    const file = target.fsPath
    const ws = vscode.workspace.getWorkspaceFolder(target)?.uri.fsPath
    const relWs = ws ? path.relative(ws, file) : path.basename(file)
    if (!matchesPatterns(relWs, c.get('filePatterns', ['**/*.md']))) {
      vscode.window.showWarningMessage(`Hossam Open with Slidev: 이 파일은 filePatterns 설정(${c.get('filePatterns').join(', ')})에 맞지 않습니다.`)
      return
    }
    const doc = vscode.workspace.textDocuments.find(d => d.uri.fsPath === file)
    if (doc && doc.isDirty) await doc.save()

    // 프로젝트 루트: 설정 > 자동 탐색 > 워크스페이스 > 파일 폴더
    const rootSetting = (c.get('projectRoot') || '').trim()
    const root = rootSetting
      ? path.resolve(ws || path.dirname(file), rootSetting)
      : (findSlidevRoot(path.dirname(file), ws) || ws || path.dirname(file))
    // command 를 직접 바꾼 사용자는 그 명령을 그대로 쓴다 (예: pnpm exec slidev). 비어 있거나 기본값(옛 기본값 포함)이면 확장이 찾은 Slidev 로 띄운다.
    const cmd = (c.get('command') || '').trim()
    const customCommand = Boolean(cmd) && cmd !== DEFAULT_COMMAND && cmd !== LEGACY_COMMAND
    return { file, root, customCommand }
  }

  /** 오류를 알림으로 보여 주고 { error } 를 돌려준다 (AI 에이전트에게도 같은 문장이 간다) */
  const fail = error => { vscode.window.showErrorMessage(`Hossam Open with Slidev: ${error}`); return { error } }
  /** opts.present: 태블릿 발표로 띄울 때 true (--remote 로 띄우고 접속 주소·QR 패널을 연다).
   *  opts.agent: AI 에이전트가 부를 때 true. 떠 있는 서버는 화면을 건드리지 않고 주소만 돌려주고, 사용자에게 묻고 기다리는 대신 오류로 끝낸다.
   *  opts.restart: 떠 있어도 다시 띄운다. 돌려주는 값: { url, port } · { error } · undefined(취소했거나 대상이 아님) */
  const open = async (uri, opts = {}) => {
    const t = await prepare(uri)
    if (!t) return
    const { file, root, customCommand } = t
    // 같은 파일을 아직 시작하는 중이면(Slidev 내려받기, 서버 대기) 새로 띄우지 않고 터미널만 보여 준다 — 다시 클릭할 때마다 처음부터 시작하거나 둘이 겹치지 않게.
    if (starting.has(file)) {
      if (opts.agent) return starting.get(file)
      sessions.get(file)?.terminal.show(cfg().get('previewIn') === 'vscode')
      vscode.window.showInformationMessage(`Hossam Open with Slidev: ${path.basename(file)} 를 아직 시작하는 중입니다. 기다리거나 알림에서 취소하세요.`)
      return
    }
    // 에이전트가 다시 띄우면 태블릿 발표는 태블릿 발표로 이어 간다
    const running = opts.agent ? sessions.get(file) : null
    let remote = running?.remote || null
    if (opts.present) {
      remote = (cfg().get('presenterPassword') || '').trim() || randomPassword()
      if (!validPassword(remote)) return fail('openWithSlidev.presenterPassword 에는 영문·숫자·-·_ 만 쓸 수 있습니다 (64자 이하).')
    }
    // 에이전트가 다시 띄울 때는 열려 있는 브라우저 탭이 같은 포트로 다시 이어지므로 새로 열지 않는다
    const previewIn = remote || running ? 'none' : cfg().get('previewIn', 'browser')
    const job = launch(file, root, previewIn, customCommand, remote, opts)
    starting.set(file, job)
    try { return await job } finally { starting.delete(file); reserved.delete(file) }
  }

  /** 태블릿 발표 접속 안내 패널: 청중 주소와 발표자 주소를 QR 코드와 함께 보여 준다. 다시 부르면 같은 패널을 새 내용으로 바꾼다. */
  let presentPanel = null
  const showPresentPanel = (file, port, password, pkgDirs) => {
    const hosts = lanAddresses()
    if (!hosts.length) {
      vscode.window.showWarningMessage('Hossam Open with Slidev: 이 컴퓨터의 네트워크 주소를 찾지 못했습니다. Wi-Fi 에 연결돼 있는지 확인하세요.')
      return
    }
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const card = (title, desc, url, extra = '') => `<section><h2>${title}</h2><p>${desc}</p><div class="qr">${qrSvg(url, pkgDirs)}</div><a href="${esc(url)}">${esc(url)}</a>${extra}</section>`
    const { audience, presenter } = presentUrls(hosts[0], port, password)
    const others = hosts.slice(1).map(h => `<code>${esc(presentUrls(h, port, password).audience)}</code>`).join(' ')
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<style>
body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);background:var(--vscode-editor-background);padding:16px 24px;line-height:1.5}
h1{font-size:1.3em;margin:0 0 4px} .sub{opacity:.75;margin:0 0 20px}
.cards{display:flex;flex-wrap:wrap;gap:20px}
section{flex:1 1 280px;max-width:380px;border:1px solid var(--vscode-panel-border);border-radius:10px;padding:16px}
h2{font-size:1.1em;margin:0 0 4px} section p{margin:0 0 12px;opacity:.85}
.qr{background:#fff;border-radius:8px;padding:8px;width:220px;height:220px} .qr svg{width:100%;height:100%}
a{display:block;margin-top:10px;word-break:break-all;color:var(--vscode-textLink-foreground)}
.pw{margin-top:8px} .pw b{font-family:var(--vscode-editor-font-family);font-size:1.2em;letter-spacing:.1em}
ul{padding-left:20px;opacity:.85} code{font-family:var(--vscode-editor-font-family)}
</style></head><body>
<h1>태블릿 발표 · ${esc(path.basename(file))}</h1>
<p class="sub">발표자가 쪽을 넘기면 청중 화면도 같은 쪽으로 넘어갑니다.</p>
<div class="cards">
${card('청중용', '청중 태블릿의 카메라로 찍어 접속합니다.', audience)}
${card('발표자용', '발표자 태블릿으로 찍어 발표자 화면(노트·다음 쪽·타이머)을 엽니다. 청중에게 보여 주지 마세요.', presenter, `<div class="pw">비밀번호 <b>${esc(password)}</b></div>`)}
</div>
<ul>
<li>태블릿과 이 컴퓨터가 같은 Wi-Fi 에 있어야 합니다. 처음 실행할 때 운영체제가 node 의 들어오는 연결을 허용할지 물으면 허용하세요.</li>
<li>청중 화면은 쪽을 받기만 합니다. 청중이 자기 화면을 넘겨도 다른 사람 화면은 움직이지 않습니다.</li>
${others ? `<li>접속이 안 되면 다른 주소를 시도하세요: ${others}</li>` : ''}
<li>발표를 끝내려면 Slidev 터미널을 닫으세요.</li>
</ul></body></html>`
    if (presentPanel) { presentPanel.webview.html = html; presentPanel.reveal(vscode.ViewColumn.Beside); return }
    presentPanel = vscode.window.createWebviewPanel('openWithSlidev.present', `태블릿 발표: ${path.basename(file)}`, vscode.ViewColumn.Beside, { enableScripts: false })
    presentPanel.onDidDispose(() => { presentPanel = null })
    presentPanel.webview.html = html
  }

  /** 테마: ① 프런트매터에 이름이 있고 프로젝트에 그 패키지가 없는데 내장 목록에 있으면 캐시에서 ② 프런트매터에 없으면 defaultThemePath > defaultTheme(내장).
   *  { fm: 프런트매터 theme, themeArg: --theme 로 넘길 값, themeMissing: 프로젝트에도 내장 목록에도 없는 프런트매터 테마 이름 } */
  const themeFor = async (file, root) => {
    const c = cfg()
    const { fm, themeArg, entry, themeMissing } = themePlan(file, root, k => c.get(k))
    return { fm, themeArg: entry ? (await ensureTheme(entry)) || '' : themeArg, themeMissing }
  }

  const tabFile = t => t?.input?.uri?.fsPath
  /** 보고 있는 탭이 서버를 띄운 md 의 임시 탭(탐색기에서 한 번 클릭해 연 것)이면 고정한다. 임시 탭은 다른 파일을 클릭하면 교체돼 stopOnClose 가 서버를 끄기 때문이다. */
  const keepTab = () => {
    const tab = vscode.window.tabGroups.activeTabGroup.activeTab
    if (tab?.isPreview && sessions.has(tabFile(tab))) vscode.commands.executeCommand('workbench.action.keepEditor')
  }

  /** 파일 하나를 Slidev 로 띄운다 (open 에서 검사가 끝난 뒤). */
  const launch = async (file, root, previewIn, customCommand, remote, { agent = false, restart = false } = {}) => {
    const c = cfg()
    const existing = sessions.get(file)
    if (existing && existing.terminal.exitStatus === undefined) {
      // 서버가 실제로 응답하는지 먼저 확인한다. 응답하면(살아 있음) 그 터미널·탭을 보여 주고,
      // 죽어 있으면(이전 실행이 실패해 셸만 남은 경우) 그 터미널을 닫고 아래에서 새로 띄운다 — 재실행이 막히지 않게.
      const alive = (await waitForServer(existing.url, 1500)) === true
      // 태블릿 발표와 일반 열기는 서버 옵션(--remote)이 달라 이어 쓰지 않고 다시 띄운다
      const running = { url: existing.url, port: existing.port }
      if (alive && agent && !restart) return running
      if (alive && !restart && c.get('onRerun', 'focus') !== 'restart' && Boolean(existing.remote) === Boolean(remote)) {
        existing.terminal.show(previewIn === 'vscode')
        if (remote) { showPresentPanel(file, existing.port, existing.remote, existing.pkgDirs); return running }
        if (previewIn === 'vscode') await vscode.commands.executeCommand('simpleBrowser.show', existing.url, { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false })
        else vscode.env.openExternal(vscode.Uri.parse(existing.url))   // 브라우저 탭을 닫았어도 다시 볼 수 있게
        return running
      }
      existing.terminal.dispose(); sessions.delete(file)
    }
    // 같은 파일을 다시 띄우면(restart, 일반 열기 ↔ 태블릿 발표) 쓰던 포트를 이어받게 포트가 비기를 잠깐(최대 3초) 기다린다. 다른 파일의 서버는 그대로 둔다.
    if (existing) for (let i = 0; i < 10 && !(await portFree(existing.port, '127.0.0.1') && await portFree(existing.port, '::1')); i++) await new Promise(r => setTimeout(r, 300))

    // 쓸 Slidev: 로컬 → 전역(없으면 직접 설치하라고 안내). command 를 직접 바꾼 사용자는 ${slidev} 를 썼을 때만 찾는다.
    const template = customCommand ? c.get('command').trim() : DEFAULT_COMMAND
    let bin = '', pkg = null
    if (!customCommand || template.includes('${slidev}')) {
      if (agent && !localSlidevPkg(root) && !(await detectGlobalSlidev(c.get('slidevPath')))) return fail(`Slidev 가 설치돼 있지 않습니다. 설치: ${installCmd}`)
      pkg = await ensureSlidev(root)
      if (!pkg) return
      bin = slidevBin(pkg)
    }
    const pkgDirs = [pkg, localSlidevPkg(root), (c.get('slidevPath') || '').trim()]   // QR 코드용 uqr 를 찾을 곳
    const startPort = Number(c.get('port', 3030)) || 3030
    // 파일마다 포트 하나: 다시 띄우면 쓰던 포트부터, 처음이면 설정한 시작 포트부터 빈 포트를 찾는다
    const claim = p => ![...reserved.values()].includes(p) && Boolean(reserved.set(file, p))
    const { port, busy } = await findFreePort(existing ? existing.port : startPort, claim)
    if (!port) return fail(`포트 ${startPort} 부터 빈 포트가 없습니다. openWithSlidev.port 를 바꾸세요.`)
    const url = `http://localhost:${port}/`
    const rel = path.relative(root, file)
    const command = template.replace(/\$\{file\}/g, rel).replace(/\$\{root\}/g, root).replace(/\$\{slidev\}/g, bin)
    const flags = [`--port ${port}`]
    if (previewIn === 'browser') flags.push('--open')
    if (remote) flags.push(`--remote ${remote}`)   // 같은 네트워크에서 접속 허용 + /presenter 비밀번호
    const { fm, themeArg, themeMissing } = await themeFor(file, root)
    if (themeArg) flags.push(`--theme "${themeArg}"`)
    // 터미널 배너에 보여 줄 테마 설명
    const themeLabel = fm
      ? (themeArg ? `${fm}  ${'(built-in, cached)'}` : isPathLike(fm) ? `${fm}  (folder, from frontmatter)` : `${fm}  (from frontmatter)`)
      : themeArg ? `${themeArg}  (from settings)` : 'default'
    const extra = (c.get('extraArgs') || '').trim()
    if (extra) flags.push(extra)
    // hossam(옛 jussam 포함)은 npm 에 없는 테마라 저장소를 받아 경로로 적어야 한다
    const pathHint = /^(hossam|jussam)$/.test(themeMissing)
      ? ` hossam 테마는 github.com/leekh4232/slidev-themes 를 받은 뒤 theme: ./slidev-themes/hossam 처럼 경로로 적으세요.`
      : ' 내장 테마 이름(seriph, terminal …)을 쓰면 바로 됩니다.'
    // Slidev 가 터미널에서 설치 여부를 묻고 기다리므로 에이전트에게는 바로 알린다
    if (agent && themeMissing) return fail(`프런트매터의 theme '${themeMissing}' 가 프로젝트에 설치돼 있지 않고 내장 목록에도 없습니다.${pathHint}`)
    if (themeMissing && !notified.has(`theme:${themeMissing}`)) {
      notified.add(`theme:${themeMissing}`)
      vscode.window.showWarningMessage(`Hossam Open with Slidev: 프런트매터의 theme '${themeMissing}' 가 프로젝트에 설치돼 있지 않고 내장 목록에도 없습니다. Slidev 가 터미널에서 npm 설치 여부를 묻고, npm 에 그 패키지가 없으면 실패합니다.${pathHint}`)
    }

    const terminal = vscode.window.createTerminal({ name: `Slidev: ${path.basename(file)} :${port}`, cwd: root })
    sessions.set(file, { terminal, port, url, remote, pkgDirs })
    if (c.get('stopOnClose', true)) keepTab()
    terminal.show(agent || previewIn === 'vscode')   // 에이전트가 띄울 때는 포커스를 빼앗지 않는다
    // 터미널에는 실행기(launch.js) 한 줄만 보낸다. 실행기가 색이 입혀진 영어 배너(파일·루트·포트·테마·명령)를 찍고 같은 터미널에서 Slidev 명령을 돌린다.
    // 인자는 base64url JSON 이라 셸(bash·zsh·PowerShell·cmd)마다 다른 따옴표 규칙을 타지 않는다. 서버가 뜬 뒤에는 아무것도 보내지 않는다 (Slidev 가 키 입력을 단축키로 받는다).
    const full = `${command} ${flags.join(' ')}`
    const info = { file: rel, root, port, busy, url, theme: themeLabel, preview: remote ? 'tablets (--remote)' : previewIn === 'browser' ? 'browser (--open)' : previewIn === 'vscode' ? 'VS Code Simple Browser' : 'tab already open', command: full }
    const host = remote && lanAddresses()[0]
    if (host) info.present = presentUrls(host, port, remote)
    const token = Buffer.from(JSON.stringify(info), 'utf8').toString('base64url')
    // 서버가 뜨기 전에 명령이 끝나면(테마 설치 실패, 문법 오류 …) 5분을 기다리지 않고 바로 알린다. 실행기는 Slidev 의 종료 코드를 그대로 돌려준다.
    // 셸 통합이 켜진 터미널에서만 감지되고(VS Code 1.93+), 아니면 아래 대기 시간 초과로 넘어간다.
    let ended = null   // { exitCode }
    const endSub = vscode.window.onDidEndTerminalShellExecution?.(e => { if (e.terminal === terminal && !ended) ended = { exitCode: e.exitCode } })
    terminal.sendText(`node "${launcher}" ${token}`)

    // 로딩 알림: 경과 시간을 1초마다 갱신하고, 취소하면 터미널을 닫는다
    const up = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'Hossam Open with Slidev', cancellable: true },
      (progress, token) => {
        const t0 = Date.now()
        const tickMsg = () => progress.report({ message: `Slidev 서버 시작 중 · 포트 ${port} · ${Math.round((Date.now() - t0) / 1000)}초` })
        tickMsg(); const timer = setInterval(tickMsg, 1000)
        // 터미널이 닫히면(직접 닫음, stopOnClose) 더 기다리지 않는다
        return waitForServer(url, 300000, () => token.isCancellationRequested || ended !== null || sessions.get(file)?.terminal !== terminal).finally(() => clearInterval(timer))
      })
    endSub?.dispose()
    if (ended) {   // 터미널은 오류 출력을 볼 수 있게 남겨 둔다
      sessions.delete(file)
      const hint = themeMissing
        ? ` 프런트매터의 theme '${themeMissing}' 를 npm 에서 찾지 못해 실패했을 수 있습니다.${pathHint}`
        : ''
      return fail(`Slidev 가 서버를 띄우지 못하고 종료됐습니다(종료 코드 ${ended.exitCode ?? '알 수 없음'}). 터미널 출력을 확인하세요.${hint}`)
    }
    if (up === 'cancelled') { terminal.dispose(); if (sessions.get(file)?.terminal === terminal) sessions.delete(file); return }
    if (!up) return fail(`${url} 이 5분 안에 응답하지 않습니다. 터미널 출력을 확인하세요.`)
    if (remote) { showPresentPanel(file, port, remote, pkgDirs); return { url, port } }
    if (previewIn === 'vscode') await vscode.commands.executeCommand('simpleBrowser.show', url, { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false })
    if (c.get('openPresenter', false) && previewIn !== 'none') vscode.env.openExternal(vscode.Uri.parse(url + 'presenter/'))
    return { url, port }
  }

  /** 자식 프로세스로 command 를 돌린다. 출력은 출력 창에, 경과 시간은 알림에 보여 주고 취소할 수 있다 (터미널과 달리 끝난 것을 안다).
   *  onLine(줄) 로 출력 줄을 받는다. env 는 자식 프로세스에 더할 환경 변수. 돌려주는 값: true(성공) · false(실패) · 'cancelled' */
  const runWithProgress = (label, command, cwd, onLine, env) => vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Build with Slidev', cancellable: true }, (progress, ctoken) => new Promise(resolve => {
    const t0 = Date.now()
    const tick = () => progress.report({ message: `${label} · ${Math.round((Date.now() - t0) / 1000)}초` })
    tick(); const timer = setInterval(tick, 1000)
    // shell: 윈도우에서도 PATH 의 node·npx 를 찾기 위해. detached(POSIX): 취소할 때 프로세스 그룹째 끝내기 위해
    const child = spawn(command, { cwd, shell: true, detached: process.platform !== 'win32', windowsHide: true, env: { ...process.env, NO_COLOR: '1', ...env } })
    const take = chunk => { for (const l of chunk.toString().replace(/\x1b\[[0-9;]*m/g, '').split(/[\r\n]+/)) if (l.trim()) { out.appendLine(l); onLine?.(l) } }
    child.stdout.on('data', take); child.stderr.on('data', take)
    const sub = ctoken.onCancellationRequested(() => killTree(child))
    const done = r => { clearInterval(timer); sub.dispose(); if (r === false) out.show(true); resolve(r) }   // 실패했을 때만 출력 창을 띄운다 (정상 빌드는 우측 하단 알림만)
    child.on('error', e => { out.appendLine(e.message); done(false) })
    child.on('close', code => done(ctoken.isCancellationRequested ? 'cancelled' : code === 0))
  }))

  /** md 옆에 같은 이름의 .html 한 파일로 빌드한다 (build-html.js: JS·CSS·이미지를 모두 넣고 해시 라우팅이라 더블클릭으로 열린다). */
  const builder = path.join(SHARED, 'build-html.js')
  const encrypter = path.join(SHARED, 'encrypt.js')   // PDF 비밀번호 설정기
  const building = new Set()   // 빌드·내보내기 중인 "파일 경로|형식"
  /** 빌드·내보내기 함수의 공통 반환값: 결과 파일 경로(성공) · false(실패) · 'cancelled'(취소, 여러 파일 처리를 멈춘다) · undefined(건너뜀).
   *  opts.quiet 면 성공 알림을 생략한다 (일괄 빌드가 끝에 한 번 알린다). opts.batch 가 있으면("2/5") 여러 파일 중 하나로 돌고 있는 것: 알림 제목에 번호를 붙이고, 파일마다 뜨던 결과·실패 알림은 생략한다 (끝에 한 번 알린다). */
  const tag = opts => opts.batch ? `(${opts.batch}) ` : ''
  const buildHtml = async (uri, opts = {}) => {
    const t = await prepare(uri)
    if (!t) return
    const { file, root } = t
    const key = `${file}|html`
    if (building.has(key)) { vscode.window.showInformationMessage(`Build with Slidev: ${path.basename(file)} 를 아직 빌드하는 중입니다.`); return }
    const outFile = file.replace(/\.md$/i, '.html')
    // 같은 이름의 html 이 Slidev 로 만든 것이 아니면 덮어쓰기 전에 묻는다
    if (foreignHtml(outFile)) {
      const pick = await vscode.window.showWarningMessage(`${path.basename(outFile)} 가 이미 있습니다. Slidev 로 만든 파일이 아닌데 덮어쓸까요?`, { modal: true }, '덮어쓰기')
      if (pick !== '덮어쓰기') return
    }
    building.add(key)
    try {
      const pkg = await ensureSlidev(root)
      if (!pkg) return 'cancelled'
      const { themeArg } = await themeFor(file, root)
      const token = Buffer.from(JSON.stringify({ entry: file, root, out: outFile, theme: themeArg, slidevPath: pkg }), 'utf8').toString('base64url')
      out.appendLine(`[Build with Slidev] ${file} → ${outFile}`)
      const skipped = []
      const result = await runWithProgress(`${tag(opts)}${path.basename(file)} 빌드 중`, `node "${builder}" ${token}`, root, l => { if (l.startsWith('SKIPPED ')) skipped.push(l.slice(8)) })
      if (result === 'cancelled') return 'cancelled'
      if (!result) { if (!opts.batch) vscode.window.showErrorMessage('Build with Slidev: 빌드에 실패했습니다. 출력 창 Hossam Open with Slidev 를 확인하세요.'); return false }
      if (opts.batch || opts.quiet) return outFile
      const note = skipped.length ? ` public 폴더 파일 ${skipped.length}개는 넣지 못했습니다(출력 창의 SKIPPED).` : ''
      const pick = await vscode.window.showInformationMessage(`Build with Slidev: ${path.basename(outFile)} 를 만들었습니다. 이 파일 하나만 있으면 더블클릭으로 열립니다.${note}`, '브라우저로 열기', '폴더에서 보기')
      if (pick === '브라우저로 열기') vscode.env.openExternal(vscode.Uri.file(outFile))
      else if (pick === '폴더에서 보기') vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(outFile))
      return outFile
    } finally { building.delete(key) }
  }

  /** slidev export 는 Playwright(playwright-chromium)로 슬라이드를 찍는다. 프로젝트에 있으면 그것, 없으면 전역(npm -g)에서 찾고, 그것도 없으면
   *  터미널에서 직접 전역 설치하라고 알린다 (postinstall 이 Chromium 을 사용자 캐시에 받는다). Slidev 는 프로젝트 → 전역(resolve-global) 순으로 찾으므로 전역 하나로 모든 프로젝트에서 쓴다. */
  const pwInstallCmd = `${NPM} install -g ${PW_PKG}`
  let pwAsk = null   // 진행 중인 설치 안내 Promise (여러 파일을 내보내도 알림은 하나)
  const ensurePlaywright = async (root) => {
    if (await hasPlaywright(root)) return true
    if (pwAsk) return pwAsk
    pwAsk = (async () => {
      for (;;) {
        if (!(await askManualInstall('Build with Slidev', 'Playwright', pwInstallCmd, ' PDF·PPTX·PNG·Markdown 내보내기에 필요하며, Chromium 을 함께 받아 수백 MB, 수 분 걸릴 수 있습니다.'))) return false
        if (await globalPlaywright()) return true
      }
    })().finally(() => { pwAsk = null })
    return pwAsk
  }
  /** PDF 비밀번호용 qpdf-wasm 을 도구 캐시에 준비하고 그 패키지 폴더를 돌려준다. 실패·취소하면 null (안내 표시).
   *  Slidev export 는 PDF 암호를 못 걸어서, 내보낸 PDF 를 qpdf 로 AES-256 암호화한다. 테마처럼 캐시에 한 번만 받아 모든 프로젝트에서 쓴다. */
  const qpdfPkgDir = () => qpdfDir(toolsDir)
  const ensureQpdf = async () => {
    const have = qpdfPkgDir()
    if (have) return have
    const manual = `cd "${toolsDir}" && npm install "${QPDF_PKG}"`
    try {
      await withInstallProgress('PDF 비밀번호 도구 (qpdf)', manual, opts => installQpdf(toolsDir, opts))
    } catch (e) {
      if (e.message === 'cancelled') return null
      out.appendLine(`[Build with Slidev] 설치 실패: ${e.message}`)
      vscode.window.showErrorMessage(`Build with Slidev: PDF 비밀번호 도구(qpdf) 설치 실패. 출력 창을 확인하세요. 터미널에서 직접: ${manual}`)
      return null
    }
    return qpdfPkgDir()
  }
  /** PDF 에 걸 비밀번호. 설정 pdfPassword 가 있으면 그 값을 쓰고, 비어 있으면 입력 창으로 받는다. 입력 창을 닫으면 undefined. */
  const resolvePassword = async () => {
    const configured = cfg().get('pdfPassword', '')
    if (configured) return configured
    return vscode.window.showInputBox({
      title: 'PDF 비밀번호',
      prompt: '기본 비밀번호(openWithSlidev.pdfPassword)가 설정돼 있지 않습니다. 이 PDF 에 걸 비밀번호를 입력하세요.',
      password: true,
      ignoreFocusOut: true,
      validateInput: v => (v ? undefined : '비밀번호를 입력하세요'),
    })
  }
  /** pdf 파일을 그 자리에서 password 로 암호화한다 (qpdf-wasm, 별도 프로세스). true · false · 'cancelled'. 성공하지 못하면 암호 안 걸린 PDF 를 남기지 않고 지운다.
   *  비밀번호는 프로세스 목록에 보이지 않게 명령 인자가 아니라 환경 변수로 넘긴다. */
  const encryptPdf = async (pdf, password, label, root) => {
    const drop = () => { try { fs.rmSync(pdf, { force: true }) } catch { /* 없으면 그만 */ } }
    const pkgDir = await ensureQpdf()
    if (!pkgDir) { drop(); return 'cancelled' }
    const token = Buffer.from(JSON.stringify({ pkgDir, input: pdf, output: pdf }), 'utf8').toString('base64url')
    const res = await runWithProgress(label, `node "${encrypter}" ${token}`, root, undefined, { OWS_PDF_PASSWORD: password })
    if (res !== true) drop()
    return res
  }
  /** slidev export 로 md 옆에 내보낸다. opts.password 가 있으면(PDF) 내보낸 PDF 를 그 비밀번호로 암호화한다. */
  const exportAs = async (uri, format, opts = {}) => {
    const fmt = EXPORTS[format]
    const t = await prepare(uri)
    if (!t) return
    const { file, root } = t
    const key = `${file}|${format}`
    if (building.has(key)) { vscode.window.showInformationMessage(`Build with Slidev: ${path.basename(file)} 를 아직 ${fmt.name} 로 내보내는 중입니다.`); return }
    const outPath = fmt.out(file)
    // png 폴더는 Slidev 가 통째로 지우고 다시 만든다. PNG 말고 다른 것이 들어 있으면 먼저 묻는다
    if (fmt.dir && foreignPngDir(outPath)) {
      const pick = await vscode.window.showWarningMessage(`${path.basename(outPath)} 폴더를 비우고 다시 만듭니다. PNG 가 아닌 파일도 들어 있는데 계속할까요?`, { modal: true }, '계속')
      if (pick !== '계속') return
    }
    building.add(key)
    try {
      const pkg = await ensureSlidev(root)
      if (!pkg) return 'cancelled'
      if (!(await ensurePlaywright(root))) return 'cancelled'
      const { themeArg } = await themeFor(file, root)
      if (format === 'md') fs.mkdirSync(path.dirname(outPath), { recursive: true })
      const command = exportCommand(pkg, root, file, format, outPath, themeArg)
      out.appendLine(`[Build with Slidev] ${file} → ${outPath}`)
      out.appendLine(`$ ${command}`)
      const result = await runWithProgress(`${tag(opts)}${path.basename(file)} → ${fmt.name} 내보내는 중`, command, root)
      if (result === 'cancelled') return 'cancelled'
      if (!result) { if (!opts.batch) vscode.window.showErrorMessage(`Build with Slidev: ${fmt.name} 내보내기에 실패했습니다. 출력 창 Hossam Open with Slidev 를 확인하세요.`); return false }
      if (opts.password) {
        const encRes = await encryptPdf(outPath, opts.password, `${tag(opts)}${path.basename(outPath)} 비밀번호 설정 중`, root)
        if (encRes === 'cancelled') return 'cancelled'
        if (!encRes) { if (!opts.batch) vscode.window.showErrorMessage('Build with Slidev: PDF 비밀번호 설정에 실패해 암호화되지 않은 PDF 를 지웠습니다. 출력 창 Hossam Open with Slidev 를 확인하세요.'); return false }
      }
      if (opts.batch || opts.quiet) return outPath
      const shown = fmt.dir ? `${path.basename(outPath)} 폴더` : format === 'md' ? `${path.basename(path.dirname(outPath))} 폴더(md 와 슬라이드 PNG)` : path.basename(outPath)
      const pick = await vscode.window.showInformationMessage(`Build with Slidev: ${shown}${opts.password ? '(비밀번호 설정)' : ''} 를 만들었습니다.`, '열기', '폴더에서 보기')
      if (pick === '열기') {
        if (format === 'md') vscode.window.showTextDocument(vscode.Uri.file(outPath))
        else vscode.env.openExternal(vscode.Uri.file(outPath))
      } else if (pick === '폴더에서 보기') vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(outPath))
      return outPath
    } finally { building.delete(key) }
  }

  /** HTML 한 파일과 PDF 를 차례로 만든다 (일괄 빌드). opts.password 가 있으면 PDF 를 그 비밀번호로 암호화한다. HTML 이 안 되면 PDF 는 하지 않는다. */
  const buildBoth = async (uri, opts = {}) => {
    const html = await buildHtml(uri, { ...opts, quiet: true })
    if (typeof html !== 'string' || html === 'cancelled') return html
    const pdf = await exportAs(uri, 'pdf', { ...opts, quiet: true })
    if (typeof pdf !== 'string' || pdf === 'cancelled' || opts.batch) return pdf
    const pick = await vscode.window.showInformationMessage(`Build with Slidev: ${path.basename(html)} 와 ${path.basename(pdf)}${opts.password ? '(비밀번호 설정)' : ''} 를 만들었습니다.`, '폴더에서 보기')
    if (pick === '폴더에서 보기') vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(pdf))
    return pdf
  }

  /** 탐색기에서 md 를 여러 개 선택해 실행하면 VS Code 가 두 번째 인자로 선택 목록(uris)을 준다. 둘 이상이면 차례로 하나씩 돌리고(동시에 돌리면 Vite·Chromium 이 메모리를 많이 쓴다)
   *  끝에 한 번만 결과를 알린다. 하나를 취소하면 남은 파일은 하지 않는다. 편집기·명령 팔레트에서는 지금처럼 파일 하나. */
  const forEachSelected = fn => async (uri, uris) => {
    const list = Array.isArray(uris) ? uris.filter(u => u instanceof vscode.Uri && u.scheme === 'file' && /\.md$/i.test(u.fsPath)) : []
    if (list.length <= 1) return fn(uri, {})
    const results = []
    for (let i = 0; i < list.length; i++) {
      const r = await fn(list[i], { batch: `${i + 1}/${list.length}` })
      results.push({ file: list[i].fsPath, r })
      if (r === 'cancelled') break
    }
    const done = results.filter(x => typeof x.r === 'string')
    const failed = results.filter(x => x.r === false)
    const stopped = results.length < list.length
    const msg = `Build with Slidev: ${list.length}개 중 ${done.length}개 완료` +
      (failed.length ? `, 실패 ${failed.length}개 (${failed.map(x => path.basename(x.file)).join(', ')}). 출력 창 Hossam Open with Slidev 를 확인하세요.` : '') +
      (stopped ? ` 취소해서 나머지 ${list.length - results.length}개는 하지 않았습니다.` : '')
    const show = failed.length ? vscode.window.showWarningMessage : vscode.window.showInformationMessage
    const pick = await show(msg, ...(done.length ? ['폴더에서 보기'] : []))
    if (pick === '폴더에서 보기') vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(done[0].r))
  }
  /** 비밀번호가 필요한 명령: 시작할 때 비밀번호를 한 번 정해(설정값 또는 입력 창) 선택한 파일 모두에 쓴다. 입력 창을 닫으면 아무것도 하지 않는다. */
  const withPassword = fn => async (uri, uris) => {
    const password = await resolvePassword()
    if (password === undefined) return
    return forEachSelected((u, opts) => fn(u, { ...opts, password }))(uri, uris)
  }
  /** vscode://leekh.open-with-slidev/build?file=<절대 경로>[&file=…][&format=html|pdf|all][&password[=…]]
   *  스크립트·AI 에이전트가 VS Code 밖에서 빌드를 맡길 때 쓴다. format 기본값은 all(HTML + PDF). password=<값>은 그 비밀번호로,
   *  값 없는 password 는 (비밀번호 설정) 명령처럼 pdfPassword 설정 또는 입력 창으로 PDF 를 암호화한다.
   *  외부 웹 페이지도 이 링크를 열 수 있으므로 VS Code 에 열린 작업 폴더 안의 .md 만 받는다. 여러 파일은 차례로 빌드한다. */
  const LINK_BUILDS = { html: buildHtml, pdf: (u, o) => exportAs(u, 'pdf', o), all: buildBoth }
  context.subscriptions.push(vscode.window.registerUriHandler({
    handleUri: async uri => {
      if (uri.path !== '/build') { vscode.window.showErrorMessage(`Build with Slidev: 알 수 없는 링크입니다 (${uri.path}).`); return }
      const q = new URLSearchParams(uri.query)
      const format = q.get('format') || 'all'
      const fn = LINK_BUILDS[format]
      if (!fn) { vscode.window.showErrorMessage(`Build with Slidev: format 은 html · pdf · all 가운데 하나입니다 (${format}).`); return }
      const roots = (vscode.workspace.workspaceFolders || []).map(f => f.uri.fsPath)
      const inWorkspace = p => roots.some(r => { const rel = path.relative(r, p); return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel) })
      const files = q.getAll('file').map(p => path.resolve(p))
      const rejected = files.filter(p => !/\.md$/i.test(p) || !inWorkspace(p) || !fs.existsSync(p))
      if (!files.length || rejected.length) {
        vscode.window.showErrorMessage(files.length ? `Build with Slidev: 열린 작업 폴더 안의 .md 파일이 아닙니다: ${rejected.join(', ')}` : 'Build with Slidev: 링크에 file 이 없습니다.')
        return
      }
      const pw = q.get('password')
      const password = pw === null ? undefined : (pw || await resolvePassword())
      if (pw !== null && password === undefined) return   // 입력 창을 닫음
      const run = (u, opts) => fn(u, password && format !== 'html' ? { ...opts, password } : opts)
      const uris = files.map(f => vscode.Uri.file(f))
      return forEachSelected(run)(uris[0], uris)
    },
  }))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.open', uri => open(uri)))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.present', uri => open(uri, { present: true })))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.build', forEachSelected(buildHtml)))
  for (const format of Object.keys(EXPORTS)) context.subscriptions.push(vscode.commands.registerCommand(`openWithSlidev.export.${format}`, forEachSelected((uri, opts) => exportAs(uri, format, opts))))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.buildAll', forEachSelected(buildBoth)))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.buildAllPassword', withPassword(buildBoth)))
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.export.pdfPassword', withPassword((uri, opts) => exportAs(uri, 'pdf', opts))))
  context.subscriptions.push(vscode.window.onDidCloseTerminal(t => {
    for (const [k, v] of sessions) if (v.terminal === t) sessions.delete(k)
  }))
  // 문서(onDidCloseTextDocument)가 아니라 편집기 탭을 본다: AI 에이전트가 탭 없이 문서를 열고 닫을 때 서버가 꺼지지 않게
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs(e => {
    if (!cfg().get('stopOnClose', true)) return
    keepTab()
    const open = new Set(vscode.window.tabGroups.all.flatMap(g => g.tabs).map(tabFile))
    for (const file of e.closed.map(tabFile)) {
      const s = sessions.get(file)
      if (s && !open.has(file)) { s.terminal.dispose(); sessions.delete(file) }
    }
  }))

  // ---------- AI 에이전트 (Claude Code · Copilot · Codex …) ----------
  // 에이전트가 실행하는 MCP 서버(mcp.js)는 VS Code 밖의 프로세스라, 창마다 로컬 HTTP 를 하나 띄워 미리보기(open · list · stop)를 맡긴다.
  // 접속 정보는 확장 저장소의 windows/<pid>.json 에 두고(소유자만 읽기), 그 안의 token 을 아는 요청만 받는다.
  const storageDir = context.globalStorageUri.fsPath
  const agentActions = {
    list: () => ({ sessions: [...sessions].map(([file, s]) => ({ file, url: s.url, port: s.port, ready: !starting.has(file), tablets: Boolean(s.remote) })) }),
    stop: ({ file }) => {
      const s = sessions.get(file)
      if (!s) return { error: `띄워 둔 미리보기가 없습니다: ${file}` }
      s.terminal.dispose(); sessions.delete(file)
      return { stopped: file, port: s.port }
    },
    open: async ({ file, restart }) => (await open(vscode.Uri.file(file), { agent: true, restart })) || { error: '미리보기를 띄우지 않았습니다. 사용자가 취소했거나, 파일이 openWithSlidev.filePatterns 설정에 맞지 않습니다.' },
  }
  const token = crypto.randomBytes(24).toString('hex')
  const windowFile = path.join(storageDir, 'windows', `${process.pid}.json`)
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.headers.authorization !== `Bearer ${token}`) { res.writeHead(403).end(); return }
    let body = ''
    req.setEncoding('utf8').on('data', d => { body += d }).on('end', async () => {
      let result
      try {
        const q = JSON.parse(body)
        if (q.file) q.file = vscode.Uri.file(q.file).fsPath   // 세션의 키와 같은 꼴로 (윈도우의 드라이브 글자)
        result = await agentActions[q.action](q)
      } catch (e) { result = { error: e.message } }
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result))
    })
  })
  /** 이 창의 접속 정보를 쓴다. 창에 포커스가 올 때마다 다시 써서, 수정 시각이 가장 늦은 파일이 마지막에 쓴 창이 된다. */
  const writeWindow = () => {
    const folders = (vscode.workspace.workspaceFolders || []).map(f => f.uri.fsPath)
    fs.writeFileSync(windowFile, JSON.stringify({ port: server.address().port, token, folders }), { mode: 0o600 })
  }
  // 에이전트 설정에는 버전이 바뀌어도 그대로인 경로를 적어야 해서, 확장 저장소에 지금 버전의 mcp.js 를 부르는 파일을 둔다
  const mcpEntry = path.join(storageDir, 'mcp.js')
  fs.mkdirSync(path.dirname(windowFile), { recursive: true })
  fs.writeFileSync(mcpEntry, `// Hossam Open with Slidev 확장이 켜질 때마다 다시 쓴다\nrequire(${JSON.stringify(path.join(context.extensionPath, 'mcp.js'))}).start(__dirname)\n`)
  server.on('error', e => out.appendLine(`[Hossam Open with Slidev] AI 에이전트 연결을 열지 못했습니다: ${e.message}`))
  server.listen(0, '127.0.0.1', () => {
    writeWindow()
    context.subscriptions.push(
      vscode.window.onDidChangeWindowState(w => { if (w.focused) writeWindow() }),
      vscode.workspace.onDidChangeWorkspaceFolders(writeWindow),
    )
  })
  context.subscriptions.push({ dispose: () => { server.close(); fs.rmSync(windowFile, { force: true }) } })

  const MCP_NAME = 'hossam-open-with-slidev'
  const OLD_MCP_NAME = 'open-with-slidev'   // 0.15 까지 등록하던 이름
  // Copilot 등 VS Code 안의 에이전트: MCP 서버를 확장이 직접 알려 준다 (VS Code 1.101+)
  if (vscode.lm?.registerMcpServerDefinitionProvider) {
    context.subscriptions.push(vscode.lm.registerMcpServerDefinitionProvider('openWithSlidev.mcp', {
      provideMcpServerDefinitions: () => [new vscode.McpStdioServerDefinition(MCP_NAME, 'node', [mcpEntry], {}, context.extension.packageJSON.version)],
    }))
  }
  // 자기 설정 파일을 쓰는 에이전트: 그 명령줄로 사용자 전역에 등록한다. Claude Code 는 PATH 에 없어도 그 확장에 든 실행 파일을 쓴다.
  const claudeExt = vscode.extensions.getExtension('anthropic.claude-code')
  const AGENTS = [
    { name: 'Claude Code', scope: '--scope user', bins: ['claude', claudeExt && path.join(claudeExt.extensionPath, 'resources', 'native-binary', process.platform === 'win32' ? 'claude.exe' : 'claude')] },
    { name: 'Codex', scope: '', bins: ['codex'] },
  ]
  /** 그 이름의 등록이 이 확장이 넣은 것인지 (mcpEntry 를 실행하는지) */
  const isOurs = async (bin, name) => (await shellOut(`"${bin}" mcp get ${name}`)).includes(mcpEntry)
  /** 이 컴퓨터에 있는 에이전트와 연결 여부: [{ name, bin, scope, connected }] */
  const findAgents = async () => (await Promise.all(AGENTS.map(async a => {
    for (const bin of a.bins.filter(Boolean)) {
      if (!(await shellOut(`"${bin}" --version`))) continue
      return { ...a, bin, connected: await isOurs(bin, MCP_NAME) }
    }
  }))).filter(Boolean)
  const connectAgents = async agents => {
    const done = [], failed = []
    for (const a of agents) {
      await shellOut(`"${a.bin}" mcp remove ${a.scope} ${MCP_NAME}`)   // 다른 경로로 등록된 것이 있으면 바꾼다
      await shellOut(`"${a.bin}" mcp add ${a.scope} ${MCP_NAME} -- node "${mcpEntry}"`)
      const ok = await isOurs(a.bin, MCP_NAME)
      if (ok && await isOurs(a.bin, OLD_MCP_NAME)) await shellOut(`"${a.bin}" mcp remove ${a.scope} ${OLD_MCP_NAME}`)
      ;(ok ? done : failed).push(a.name)
    }
    if (done.length) vscode.window.showInformationMessage(`Hossam Open with Slidev: ${done.join(' · ')} 에 연결했습니다. 새로 시작하는 대화부터 슬라이드 작업에 이 확장을 씁니다.`)
    if (failed.length) vscode.window.showErrorMessage(`Hossam Open with Slidev: ${failed.join(' · ')} 에 연결하지 못했습니다. MCP 서버를 직접 등록하세요: node "${mcpEntry}"`)
  }
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.connectAgents', async () => {
    const agents = await findAgents()
    if (!agents.length) { vscode.window.showInformationMessage(`Hossam Open with Slidev: Claude Code 와 Codex 를 찾지 못했습니다. Copilot 은 따로 연결하지 않아도 됩니다. 다른 에이전트에는 이 명령을 MCP 서버로 등록하세요: node "${mcpEntry}"`); return }
    return connectAgents(agents)
  }))
  // 다른 프로그램의 설정을 바꾸는 일이라 처음 한 번만 묻고, 고른 때에만 등록한다
  if (!context.globalState.get('agentsAsked')) {
    findAgents().then(async found => {
      const agents = found.filter(a => !a.connected)
      if (!agents.length) return
      context.globalState.update('agentsAsked', true)
      const pick = await vscode.window.showInformationMessage(`Hossam Open with Slidev: ${agents.map(a => a.name).join(' · ')} 가 Slidev 슬라이드를 만들 때 이 확장으로 미리보기와 빌드를 하게 연결할까요?`, '연결', '나중에')
      if (pick === '연결') return connectAgents(agents)
    })
  }
}

function deactivate() { for (const s of sessions.values()) s.terminal.dispose(); sessions.clear() }

module.exports = { activate, deactivate, lanAddresses, presentUrls, validPassword, randomPassword, qrSvg, findSlidevRoot, globToRegExp, matchesPatterns, frontmatterHasTheme, frontmatterTheme, isPathLike, themeCandidates, catalogEntry, findLocalPackage, resolveTheme, findFreePort, waitForServer, cacheInit, cachedThemePath, runNpm, npmInstall, slidevPkgOk, slidevBin, localSlidevPkg, npmGlobalRoot, slidevPkgFromPath, detectGlobalSlidev, GLOBAL_PKGS, CATALOG, themePlan, EXPORTS, exportCommand, killTree, foreignHtml, foreignPngDir, PW_PKG, hasPlaywright, QPDF_PKG, qpdfDir, installQpdf }
