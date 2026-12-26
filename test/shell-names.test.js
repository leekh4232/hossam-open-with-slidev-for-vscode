// 이름에 셸 문법이 든 파일이 실행되거나 바뀌지 않는지, Windows 의 테마 경로가 "/" 로 바뀌는지 시험한다: node --test test/shell-names.test.js
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')
const ext = require('../extension.js')

const windows = process.platform === 'win32'
const NAME = windows ? "a %PATH% ^ & ' $(x) `y` b.md" : 'a $(touch PWNED) `touch PWNED` $HOME \' " \\ %PATH% b.md'

test('실행기가 셸로 돌려도 이름이 글자 그대로 전달됨', t => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'shell $(touch PWNED) names-')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const slidev = path.join(root, 'args.js')
  fs.writeFileSync(slidev, "require('fs').writeFileSync('args.json', JSON.stringify(process.argv.slice(2)))")
  const templates = ['node "${slidev}" "${file}" "x=${theme}"', 'node ${slidev} ${file} x=${theme}', ...(windows ? [] : ["node '${slidev}' '${file}' 'x=${theme}'", 'node "${slidev}" "${file}" \\"x=${theme}\\"'])]
  for (const template of templates) {
    const info = { file: NAME, root, port: 3030, url: '', command: ext.shellCommand(template), shown: '', exitFile: path.join(root, 'none.exit'), env: ext.shellEnv({ file: NAME, root, slidev, theme: root }) }
    const env = { ...process.env, OWS_LAUNCHER: path.join(__dirname, '..', 'launch.js'), OWS_INFO: Buffer.from(JSON.stringify(info)).toString('base64url') }
    const run = spawnSync('node -e "require(process.env.OWS_LAUNCHER)"', { cwd: root, shell: true, env, encoding: 'utf8' })
    assert.strictEqual(run.status, 0, run.stderr)
    const escaped = template.includes('\\"') ? `"x=${root}"` : `x=${root}`
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(root, 'args.json'), 'utf8')), [NAME, escaped], template)
  }
  assert.ok(!fs.existsSync(path.join(root, 'PWNED')))
  assert.ok(!fs.existsSync(path.join(root, 'none.exit')))   // 기다리는 쪽이 지운 파일은 다시 만들지 않는다
})

test('Windows 명령은 cmd 의 환경 변수로 경로를 넘김', () => {
  assert.strictEqual(ext.shellCommand('node "${slidev}" ${file} --theme "${theme}"', 'win32'), 'node "%OWS_SLIDEV%" "%OWS_FILE%" --theme "%OWS_THEME%"')
})

test('내보내기는 이름을 인자 하나로 넘김', () => {
  const root = path.resolve('/deck'), file = path.join(root, NAME)
  const args = ext.exportArgs('/pkg', root, file, 'pdf', file + '.pdf', '/t [1]')
  assert.deepStrictEqual(args.slice(-10), ['export', NAME, '--format', 'pdf', '--output', file + '.pdf', '--timeout', '120000', '--theme', '/t [1]'])
  assert.strictEqual(args[0], '-r')
  for (const [extra, timeout] of [['--timeout 5000', '5000'], ['--log info --timeout=7000 --remote', '7000'], ['--log info', '120000'], [undefined, '120000']]) {
    const list = ext.exportArgs('/pkg', root, file, 'pdf', 'o.pdf', '', extra)
    assert.strictEqual(list[list.indexOf('--timeout') + 1], timeout, extra)
  }
})

test('export: 바로 아래에 숫자로 적은 timeout 만 덱의 제한으로 봄', () => {
  const has = (front) => [front, front.replace(/\n/g, '\r\n')].map(f => ext.hasTimeout(`---\n${f}\n---\n`))
  for (const front of ['export:\n  format: pdf\n  timeout: 60000', 'export: # 설명\n\n# 설명\n    timeout: 6e4 # 1분', 'export: { timeout: 60000 }', 'export: {\n  a: { b: 1 },\n  timeout: 60000, # 1분\n}', 'export: {"timeout":60000}', '"export":\n  "timeout": 0']) assert.deepStrictEqual(has(front), [true, true], front)
  for (const front of ['title: x', 'export.timeout: 5000', 'timeout: 5000', 'monaco:\n  timeout: 5000', 'export:\n  format: pdf\nmonaco: { timeout: 5000 }', 'export:\n  a:\n    timeout: 5000', 'export: { a: { timeout: 5000 } }', 'export:\n  # timeout: 5000\n  format: pdf', 'export: { load-timeout: 5000 }', 'export:\n  timeout:', 'export:\n  timeout: \'5000\'', 'info: |\n  export:\n    timeout: 5000']) assert.deepStrictEqual(has(front), [false, false], front)
})

test('내보내기 제한은 extraArgs, 덱, 기본값 순서로 정함', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'export-timeout-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const file = path.join(root, 'a.md')
  const limit = extra => { const list = ext.exportArgs('/pkg', root, file, 'pdf', 'o.pdf', '', extra); const i = list.indexOf('--timeout'); return i < 0 ? null : list[i + 1] }
  fs.writeFileSync(file, '---\nexport:\n  timeout: 300000\n---\n')
  assert.strictEqual(limit(''), null)   // 넘기지 않아야 Slidev 가 덱의 값을 쓴다
  assert.strictEqual(limit('--timeout 5000'), '5000')
  fs.writeFileSync(file, '---\nexport.timeout: 5000\n---\n')
  assert.strictEqual(limit(''), '120000')
})

test('Windows 테마 경로만 / 로 바꿈', () => {
  assert.strictEqual(ext.themePath('C:\\Users\\a\\themes\\node_modules\\@slidev\\theme-seriph', 'win32'), 'C:/Users/a/themes/node_modules/@slidev/theme-seriph')
  assert.strictEqual(ext.themePath('/a\\b', 'darwin'), '/a\\b')
})
