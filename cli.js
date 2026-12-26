// Hossam Open with Slidev — 명령줄 빌드. 확장의 Build with Slidev 를 VS Code 없이 돌린다 (스크립트용).
//   node cli.js build slides.md                       HTML 한 파일 + PDF
//   node cli.js build a.md b.md --format pdf --password=1234
// 확장과 같은 Slidev(프로젝트 → 전역) · 테마 캐시 · plugin/server 의 build-html.js · encrypt.js 를 쓰므로 결과 파일은 우클릭 빌드와 같다.
// 결과 경로는 표준 출력에 한 줄씩, 진행 로그는 표준 오류로 낸다. 하나라도 실패하면 1, 명령을 잘못 쓰면 2 로 끝난다.
const path = require('path')
const fs = require('fs')
const os = require('os')
const { spawn } = require('child_process')
const ext = require('./extension.js')   // vscode 는 activate 안에서만 불러서 Node 로 그대로 쓸 수 있다

const FORMATS = ['html', ...Object.keys(ext.EXPORTS), 'all']
const USAGE = `Hossam Open with Slidev 명령줄: 확장의 Build with Slidev 를 VS Code 없이 실행합니다.

사용법:
  node cli.js build <md 파일...> [옵션]

옵션:
  --format <형식>        html · pdf · pptx · png · md · all 가운데 하나. 기본값 all (HTML + PDF)
  --password[=<비밀번호>]  PDF 를 암호화. 값이 없으면 설정 openWithSlidev.pdfPassword 를 씀 (pdf · all 에서만)
  --set <이름>=<값>      설정 하나를 덮어씀. 이름은 "openWithSlidev." 을 뺀 것:
                         --set defaultTheme=seriph --set projectRoot=/path/to/project
  --no-user-settings     VS Code 의 settings.json 을 읽지 않음
  --force                Slidev 로 만들지 않은 같은 이름의 html, PNG 가 아닌 파일이 든 png 폴더도 덮어씀
  -h, --help             도움말
  -v, --version          버전

설정은 VS Code 사용자 settings.json → md 위쪽의 가장 가까운 .vscode/settings.json → --set 순서로 읽습니다.
만든 파일의 경로를 표준 출력에 한 줄씩 찍고, 진행 로그는 표준 오류로 냅니다.
Slidev(프로젝트의 node_modules 또는 npm install -g @slidev/cli @slidev/theme-default)가 필요하고,
html 이 아닌 형식은 Playwright(npm install -g playwright-chromium)도 필요합니다.`

class UsageError extends Error {}
const log = line => console.error(line)

function parseArgs(argv) {
  const [command, ...rest] = argv
  if (command !== 'build') throw new UsageError(command ? `알 수 없는 명령: ${command}` : '명령이 없습니다')
  const options = { files: [], format: 'all', overrides: {}, userSettings: true, force: false }
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]
    if (!arg.startsWith('--')) { options.files.push(path.resolve(arg)); continue }
    const eq = arg.indexOf('=')
    const name = eq < 0 ? arg : arg.slice(0, eq)
    // "--name=value" 또는 "--name value"
    const value = () => {
      const v = eq < 0 ? rest[++i] : arg.slice(eq + 1)
      if (v === undefined) throw new UsageError(`${name} 에 값이 필요합니다`)
      return v
    }
    if (name === '--format') {
      options.format = value()
      if (!FORMATS.includes(options.format)) throw new UsageError(`--format 은 ${FORMATS.join(' · ')} 가운데 하나입니다 (${options.format})`)
    } else if (name === '--password') options.password = eq < 0 ? '' : arg.slice(eq + 1)   // '': pdfPassword 설정을 쓴다
    else if (name === '--set') {
      const pair = value()
      const at = pair.indexOf('=')
      if (at < 1) throw new UsageError(`--set 은 이름=값 꼴입니다 (${pair})`)
      const raw = pair.slice(at + 1)
      // 숫자 · 불리언 · 배열은 JSON 으로, 나머지는 문자열로
      let parsed = raw
      try { parsed = JSON.parse(raw) } catch { /* 문자열 */ }
      options.overrides[`openWithSlidev.${pair.slice(0, at)}`] = parsed
    } else if (name === '--no-user-settings') options.userSettings = false
    else if (name === '--force') options.force = true
    else throw new UsageError(`알 수 없는 옵션: ${name}`)
  }
  if (!options.files.length) throw new UsageError('md 파일이 없습니다')
  const rejected = options.files.filter(f => !/\.md$/i.test(f))
  if (rejected.length) throw new UsageError(`.md 파일이 아닙니다: ${rejected.join(', ')}`)
  if (options.password !== undefined && !['pdf', 'all'].includes(options.format)) throw new UsageError('--password 는 --format pdf 또는 all 에서만 씁니다')
  return options
}

// ---------- 설정: VS Code 의 settings.json 을 그대로 읽는다 ----------
/** settings.json 은 주석과 끝 쉼표를 허용한다. */
function parseJsonc(text) {
  let out = ''
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length;) {
    const c = text[i]
    if (c === '"') {
      let j = i + 1
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1
      out += text.slice(i, j + 1)
      i = j + 1
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++
    } else if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? text.length : end + 2
    } else {
      if (c === '}' || c === ']') {
        const trimmed = out.trimEnd()
        if (trimmed.endsWith(',')) out = trimmed.slice(0, -1)
      }
      out += c
      i++
    }
  }
  const parsed = JSON.parse(out)
  return parsed && typeof parsed === 'object' ? parsed : {}
}
function readSettingsFile(file) {
  let text
  try { text = fs.readFileSync(file, 'utf8') } catch { return {} }   // 파일 없음
  try { return parseJsonc(text) } catch (e) { log(`⚠️ 설정을 읽지 못했습니다 (${file}): ${e.message}`); return {} }
}
/** VS Code 의 사용자 폴더 (settings.json 과 globalStorage 가 있는 곳). */
function userDir() {
  const home = os.homedir()
  if (process.platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'Code', 'User')
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Code', 'User')
  return path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'Code', 'User')
}
/** md 위쪽에서 가장 가까운 .vscode/settings.json 이 있는 폴더 (VS Code 의 작업 폴더로 본다). 없으면 null. */
function workspaceOf(file) {
  for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, '.vscode', 'settings.json'))) return dir
    if (dir === path.dirname(dir)) return null
  }
}

// 확장과 같은 캐시를 쓴다: 확장이 받아 둔 테마 · qpdf 를 다시 받지 않는다
const storage = path.join(userDir(), 'globalStorage', 'leekh.open-with-slidev')
const themesDir = path.join(storage, 'themes')
const toolsDir = path.join(storage, 'tools')

/** 실패한 명령의 출력에서 원인으로 보이는 줄을 고른다: 오류를 말하는 마지막 줄, 없으면 마지막 줄, 출력이 없으면 종료 코드.
 *  스택(at …)과, 정상 빌드에도 찍히는 FloatingVue 경고는 건너뛴다. */
function causeOf(lines, code) {
  const useful = lines.map(l => l.trim()).filter(l => !/^at /.test(l) && !l.includes('Failed to patch FloatingVue'))
  const hit = [...useful].reverse().find(l => /error|not found|cannot|could not|failed|invalid|enoent|eacces|없습니다|못했습니다/i.test(l))
  return hit || useful[useful.length - 1] || `종료 코드 ${code}`
}

let current = null      // 돌고 있는 자식 프로세스 (중단할 때 함께 끝낸다)
let plainPdf = null     // 암호화하기 전의 PDF 가 든 임시 폴더 (중단하면 지운다)

/** npm 설치를 중단할 때 함께 끝낼 자식으로 둔다. */
const onSpawn = child => { current = child; child.on('close', () => { if (current === child) current = null }) }

/** `node <args>` 를 cwd 에서 돌린다. 출력은 표준 오류로 흘리고 onLine(줄) 로도 준다. 성공하면 null, 실패하면 원인 한 줄(causeOf).
 *  stdin 은 닫아 둔다: Slidev 가 테마 설치 여부 등을 물으며 멈추지 않게. detached(POSIX): 중단할 때 프로세스 그룹째 끝내기 위해. */
function run(args, cwd, env, onLine) {
  return new Promise(resolve => {
    const child = current = spawn(process.execPath, args, { cwd, detached: process.platform !== 'win32', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NO_COLOR: '1', ...env } })
    const lines = []
    const take = chunk => { for (const l of chunk.toString().replace(/\x1b\[[0-9;]*m/g, '').split(/[\r\n]+/)) if (l.trim()) { lines.push(l); log(l); onLine?.(l) } }
    child.stdout.on('data', take); child.stderr.on('data', take)
    const done = r => { if (current === child) current = null; resolve(r) }
    child.on('error', e => done(`명령을 실행하지 못했습니다 (${e.message})`))
    child.on('close', code => done(code === 0 ? null : causeOf(lines, code)))
  })
}
/** run 이 실패하면 "<what>: <원인>" 으로 던진다. */
async function must(what, ...args) {
  const cause = await run(...args)
  if (cause !== null) throw new Error(`${what}: ${cause}`)
}

let globalSlidev   // 전역 Slidev 탐지는 한 번만

/** md 하나를 빌드하고 만든 경로들을 돌려준다. 실패하면 던진다. */
async function buildFile(file, options) {
  if (!fs.existsSync(file)) throw new Error('파일이 없습니다')
  const ws = options.userSettings ? workspaceOf(file) : null
  const values = {
    ...(options.userSettings ? readSettingsFile(path.join(userDir(), 'settings.json')) : {}),
    ...(ws ? readSettingsFile(path.join(ws, '.vscode', 'settings.json')) : {}),
    ...options.overrides,
  }
  const get = key => values[`openWithSlidev.${key}`]

  // 프로젝트 루트: 설정 > 자동 탐색 > 작업 폴더 > 파일 폴더 (확장과 같은 순서)
  const dir = path.dirname(file)
  const rootSetting = String(get('projectRoot') || '').trim()
  const root = rootSetting ? path.resolve(ws || dir, rootSetting) : (ext.findSlidevRoot(dir, ws) || ws || dir)

  const pkg = ext.localSlidevPkg(root) || (await (globalSlidev ??= ext.detectGlobalSlidev(get('slidevPath'))))?.dir
  if (!pkg) throw new Error(`Slidev 가 없습니다. 설치: npm install -g ${ext.GLOBAL_PKGS.join(' ')} (이미 있으면 --set slidevPath=<@slidev/cli 폴더>)`)

  const steps = options.format === 'all' ? ['html', 'pdf'] : [options.format]
  let password
  if (options.password !== undefined) {
    password = options.password || get('pdfPassword')
    if (!password) throw new Error('값 없는 --password 는 설정 openWithSlidev.pdfPassword 가 필요합니다. --password=<비밀번호> 로 넘기세요')
  }
  if (steps.some(s => s !== 'html') && !(await ext.hasPlaywright(root))) throw new Error(`Playwright 가 없습니다. 설치: npm install -g ${ext.PW_PKG}`)

  const plan = ext.themePlan(file, root, get)
  let themeArg = plan.themeArg
  if (plan.entry) {
    themeArg = ext.cachedThemePath(themesDir, plan.entry.pkg)
    if (!themeArg) {
      log(`⬇️ 테마 '${plan.entry.name}' 내려받는 중 (처음 한 번)`)
      await ext.npmInstall(themesDir, [plan.entry.pkg], { onSpawn }).catch(e => { throw new Error(`테마 '${plan.entry.name}' 를 내려받지 못했습니다: ${e.message}`) })
      themeArg = ext.cachedThemePath(themesDir, plan.entry.pkg)
      if (!themeArg) throw new Error(`테마 '${plan.entry.name}' 를 내려받지 못했습니다`)
    }
  }
  if (plan.themeMissing) log(`⚠️ 프런트매터의 theme '${plan.themeMissing}' 가 프로젝트에 설치돼 있지 않고 내장 목록에도 없습니다. 빌드가 실패할 수 있습니다`)

  const made = []
  for (const format of steps) {
    const blocked = ext.blockedOutput(format, format === 'html' ? file.replace(/\.md$/i, '.html') : ext.EXPORTS[format].out(file))
    if (blocked) throw new Error(blocked)
    if (format === 'html') {
      const outFile = file.replace(/\.md$/i, '.html')
      if (!options.force && ext.foreignHtml(outFile)) throw new Error(`${path.basename(outFile)} 가 이미 있고 Slidev 로 만든 파일이 아닙니다. 덮어쓰려면 --force`)
      log(`📝 ${file} → ${outFile}`)
      const token = Buffer.from(JSON.stringify({ entry: file, root, out: outFile, theme: themeArg, slidevPath: pkg }), 'utf8').toString('base64url')
      const skipped = []
      await must('HTML 빌드에 실패했습니다', [path.join(__dirname, 'plugin', 'server', 'build-html.js'), token], root, {}, l => { if (l.startsWith('SKIPPED ')) skipped.push(l.slice(8)) })
      if (skipped.length) log(`⚠️ public 폴더 파일 ${skipped.length}개는 넣지 못했습니다 (위의 SKIPPED)`)
      made.push(outFile)
      continue
    }
    const fmt = ext.EXPORTS[format]
    const outPath = fmt.out(file)
    if (fmt.dir && !options.force && ext.foreignPngDir(outPath)) throw new Error(`${path.basename(outPath)} 폴더에 PNG 가 아닌 파일이 있습니다. 폴더를 비우고 다시 만들려면 --force`)
    if (format === 'md') fs.mkdirSync(path.dirname(outPath), { recursive: true })
    log(`📝 ${file} → ${outPath}`)
    const make = target => ext.withExportSlot(storage, env => must(`${fmt.name} 내보내기에 실패했습니다`, ext.exportArgs(pkg, root, file, format, target, themeArg, get('extraArgs')), root, env))
    if (!password) await make(outPath)
    else {
      let qpdf = ext.qpdfDir(toolsDir)
      if (!qpdf) {
        log('⬇️ PDF 비밀번호 도구(qpdf) 내려받는 중 (처음 한 번)')
        await ext.installQpdf(toolsDir, { onSpawn }).catch(e => { throw new Error(`PDF 비밀번호 도구(qpdf)를 내려받지 못했습니다: ${e.message}`) })
        qpdf = ext.qpdfDir(toolsDir)
        if (!qpdf) throw new Error('PDF 비밀번호 도구(qpdf)를 내려받지 못했습니다')
      }
      await ext.withPlainPdf(async plain => {
        plainPdf = path.dirname(plain)
        await make(plain)
        const token = Buffer.from(JSON.stringify({ pkgDir: qpdf, input: plain, output: outPath }), 'utf8').toString('base64url')
        await must('PDF 비밀번호 설정에 실패했습니다', [path.join(__dirname, 'plugin', 'server', 'encrypt.js'), token], root, { OWS_PDF_PASSWORD: password })
      })
    }
    made.push(outPath)
  }
  return made
}

/** 암호화하지 않은 PDF 가 든 임시 폴더가 남아 있으면 지운다. */
function dropPlainPdf() {
  try { if (plainPdf) fs.rmSync(plainPdf, { recursive: true, force: true, maxRetries: 5 }) } catch { /* 윈도우: 끝나는 중인 Slidev 가 아직 쥐고 있음 */ }
}
/** Ctrl+C · 종료 신호: 자식 프로세스를 끝내고, 암호화하지 않은 PDF 를 남기지 않는다. */
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.on(signal, () => {
    if (current) ext.killTree(current)
    dropPlainPdf()
    log(`\n❌ 중단했습니다 (${signal}). 만들던 파일은 완성되지 않았을 수 있습니다`)
    process.exit(code)
  })
}
/** 어디서도 잡지 못한 오류: 스택 대신 한 줄로 알리고 1 로 끝낸다. */
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, e => {
    dropPlainPdf()
    log(`❌ 예기치 못한 오류: ${e && e.message || e}`)
    process.exit(1)
  })
}

async function main(argv) {
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) { console.log(USAGE); return 0 }
  if (argv.includes('-v') || argv.includes('--version')) { console.log(require('./package.json').version); return 0 }
  const options = parseArgs(argv)
  let failed = 0
  for (const file of options.files) {
    try {
      for (const made of await buildFile(file, options)) {
        log(`✅ ${made}${options.password !== undefined && /\.pdf$/i.test(made) ? ' (비밀번호 설정)' : ''}`)
        console.log(made)
      }
    } catch (e) {
      failed++
      log(`❌ ${path.basename(file)}: ${e.message}`)
    }
  }
  return failed ? 1 : 0
}

main(process.argv.slice(2)).then(
  code => { process.exitCode = code },
  e => {
    console.error(e instanceof UsageError ? `${e.message}\n\n${USAGE}` : `❌ ${e && e.message || e}`)
    process.exitCode = e instanceof UsageError ? 2 : 1
  })
