// 덱의 theme 을 Slidev 와 같게 읽는지, 링크와 결과 자리를 바르게 보는지, 캐시를 함께 쓰는 규칙을 시험한다: node --test test/themes.test.js
const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const ext = require('../extension.js')
const claims = require('../plugin/server/claims.js')

const folder = t => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ows 시험 '))); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d }

test('프런트매터의 theme 값', () => {
  const theme = front => [front, front.replace(/\n/g, '\r\n')].map(f => ext.frontmatterTheme(`---\n${f}\n---\n`))
  for (const [front, value] of [
    ['theme: seriph', 'seriph'], ['theme: seriph # 설명', 'seriph'], ['theme: "./a #1"  # 설명', './a #1'], ["'theme': 'seriph'", 'seriph'], ['theme: none', 'none'],
    ['theme:\ntitle: x', null], ['theme: # 설명\ntitle: x', null], ['theme: ""', null], ['theme: ~', null], ['theme: null', null], ['title: x', null], ['themeConfig:\n  theme: x', null],
  ]) assert.deepStrictEqual(theme(front), [value, value], front)
  assert.strictEqual(ext.frontmatterTheme('\uFEFF---  \ntheme: seriph\n---\n'), 'seriph')
})

test('테마 폴더와 none 은 없는 테마로 보지 않음', t => {
  const root = folder(t), file = path.join(root, 'a.md')
  const plan = (value, settings = {}) => { fs.writeFileSync(file, `---\ntheme: ${value}\n---\n`); return ext.themePlan(file, root, k => settings[k]) }
  for (const value of ['none', './a', '../a', '/a', 'themes/a', '@/themes/a']) {
    const { entry, themeMissing, themeArg } = plan(value)
    assert.deepStrictEqual([entry, themeMissing, themeArg], [null, '', ''], value)
  }
  assert.strictEqual(plan('@me/slidev-theme-x').themeMissing, '@me/slidev-theme-x')
  assert.strictEqual(plan('seriph').entry.id, 'seriph')
  assert.strictEqual(plan('', { defaultTheme: 'bricks' }).entry.id, 'bricks')
  assert.strictEqual(plan('"../C# 테마"').themeArg, path.resolve(root, '..', 'C# 테마').replaceAll(path.sep, '/'))
  assert.strictEqual(plan('.\\themes\\a').themeArg, process.platform === 'win32' ? './themes/a' : '')
})

test('링크의 값은 다시 풀지 않고 아는 이름 앞에서만 나눔', () => {
  const q = ext.parseLink('file=/a b/c&d.md&file=/50% e+f.md&format=pdf&password=a&b+c%41=#')
  assert.deepStrictEqual(q.getAll('file'), ['/a b/c&d.md', '/50% e+f.md'])
  assert.deepStrictEqual([q.get('format'), q.get('password')], ['pdf', 'a&b+c%41=#'])
  assert.deepStrictEqual([ext.parseLink('file=/a.md&password').get('password'), ext.parseLink('file=/a.md').get('password')], ['', null])
})

test('결과 이름과 막힌 자리', t => {
  const root = folder(t), file = path.join(root, 'A.MD')
  assert.strictEqual(ext.EXPORTS.md.out(file), path.join(root, 'A-md', 'A.md'))
  fs.mkdirSync(path.join(root, 'A.pdf')); fs.writeFileSync(path.join(root, 'A-png'), '')
  assert.match(ext.blockedOutput('pdf', path.join(root, 'A.pdf')), /폴더가 있어/)
  assert.match(ext.blockedOutput('png', path.join(root, 'A-png')), /파일이 있어/)
  assert.strictEqual(ext.blockedOutput('html', path.join(root, 'A.html')), '')
  fs.mkdirSync(path.join(root, 'b-png'))
  for (const name of ['1.png', '.DS_Store']) fs.writeFileSync(path.join(root, 'b-png', name), '')
  assert.strictEqual(ext.foreignPngDir(path.join(root, 'b-png')), false)
  fs.writeFileSync(path.join(root, 'b-png', 'note.txt'), '')
  assert.strictEqual(ext.foreignPngDir(path.join(root, 'b-png')), true)
})

test('받다가 끊긴 테마는 설치된 것으로 보지 않음', t => {
  const dir = folder(t), pkg = path.join(dir, 'node_modules', 'theme-x')
  fs.mkdirSync(pkg, { recursive: true }); fs.writeFileSync(path.join(pkg, 'package.json'), '{}')
  ext.cacheInit(dir)
  assert.strictEqual(ext.cachedThemePath(dir, 'theme-x'), null)
  fs.writeFileSync(path.join(dir, 'package.json'), '{"dependencies":{"theme-x":"1.0.0"}}')
  assert.strictEqual(ext.cachedThemePath(dir, 'theme-x'), ext.themePath(pkg))
})

test('주인이 없는 기록은 치우고 차지함', t => {
  const { claim, claimFile, release } = claims(folder(t))
  assert.strictEqual(claim('npm'), true)
  assert.strictEqual(claim('npm'), false)
  release('npm')
  const old = (text, seconds) => { fs.writeFileSync(claimFile('npm'), text); const at = Date.now() / 1000 - seconds; fs.utimesSync(claimFile('npm'), at, at) }
  old('', 1); assert.strictEqual(claim('npm'), false, '지금 쓰는 중일 수 있음')
  old('', 60); assert.strictEqual(claim('npm'), true, '쓰다가 끊긴 빈 기록')
  old(JSON.stringify({ pid: process.pid }), os.uptime() + 60); assert.strictEqual(claim('npm'), true, '컴퓨터를 다시 켜기 전의 기록')
})

test('동시에 도는 내보내기는 서로 다른 캐시를 씀', async t => {
  const dir = folder(t)
  const names = await Promise.all([1, 2, 3].map(() => ext.withExportSlot(dir, async env => { await new Promise(r => setTimeout(r, 30)); return env.OWS_PORT })))
  assert.strictEqual(new Set(names).size, 3)
  assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'claims')), [])
})
