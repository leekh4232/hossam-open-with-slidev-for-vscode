// 「불편한 점 보내기」의 로그인, 갱신, 결과를 모를 때를 가짜 서버로 시험한다. GitHub 에는 연결하지 않는다: node --test test/feedback.test.js
const { test, before, beforeEach, after } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const F = require('../feedback.js')

const ABOUT = 'Hossam Open with Slidev for VSCode 0.0.0 · 시험 OS'
const DRAFT = { title: ' 제목 ', body: '내용\n', uncertain: false }
const DEVICE = { device_code: 'DEVICE-SECRET', user_code: 'ABCD-1234', verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 5 }
const CREATED = [201, { number: 7, html_url: 'https://github.com/o/r/issues/7' }]
const tokens = (name, seconds = 28800) => [200, { access_token: `access-${name}`, expires_in: seconds, refresh_token: `refresh-${name}`, refresh_token_expires_in: 15000000 }]
const error = name => [200, { error: name }]

let server, answers, requests, dir, secrets
const hang = 'hang'   // 요청을 받고 답 없이 끊는다

before(async () => {
  server = http.createServer((req, res) => {
    let body = ''
    req.on('data', c => { body += c })
    req.on('end', async () => {
      requests.push({ path: req.url, body, auth: req.headers.authorization })
      const answer = answers.shift() || [500, {}]
      if (answer === hang) return req.socket.destroy()
      const [status, data, headers] = answer
      res.writeHead(status, headers).end(JSON.stringify(data))
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  F.transport.request = (url, options, done) => http.request(`http://127.0.0.1:${server.address().port}${new URL(url).pathname}`, { ...options, agent: false }, done)
})
after(() => server.close())
beforeEach(() => {
  answers = []
  requests = []
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feedback-test-'))
  const kept = new Map()
  secrets = { kept, get: async k => kept.get(k), store: async (k, v) => { kept.set(k, v) }, delete: async k => { kept.delete(k) } }
})

/** 보내기 한 번. 기다린 시간은 waits 에 적기만 한다. */
function start(draft = DRAFT, onCode = () => {}) {
  const account = new F.Account(secrets, dir), drafts = new F.DraftFile(dir), job = new F.Job(), waits = [], codes = []
  job.wait = async seconds => { waits.push(seconds); job.check() }
  drafts.open()
  const result = F.send(account, job, drafts, draft, ABOUT, { onCode: code => { codes.push(code); onCode(job) }, onPost: () => {} })
  return { account, drafts, job, waits, codes, result }
}
/** 로그인해 둔 상태를 만든다. */
async function signIn(name, seconds) {
  answers.push([200, DEVICE], tokens(name, seconds), CREATED)
  await start().result
  requests.length = 0
}

test('기기 로그인: 기다리라는 답을 지키고 이어서 등록한다', async () => {
  answers.push([200, DEVICE], error('authorization_pending'), error('slow_down'), [503, {}], tokens('a'), CREATED)
  const { result, waits, codes, drafts } = start()
  assert.deepEqual(await result, { number: 7, url: 'https://github.com/o/r/issues/7' })
  assert.deepEqual(waits, [5, 5, 10, 15])
  assert.deepEqual(codes, [{ userCode: 'ABCD-1234', url: DEVICE.verification_uri }])   // device_code 는 넘기지 않는다
  const post = requests.at(-1)
  assert.equal(post.auth, 'Bearer access-a')
  assert.deepEqual(JSON.parse(post.body), { title: '제목', body: `내용\n\n---\n\n${ABOUT}` })
  assert.equal(drafts.read().title, '')
})

test('로그인 실패는 까닭을 알리고 비밀값을 넣지 않는다', async () => {
  for (const [name, words] of [['access_denied', /취소했습니다/], ['expired_token', /시간이 지났습니다/], ['other_error', /other_error/]]) {
    answers = [[200, DEVICE], error(name)]
    await assert.rejects(start().result, e => words.test(e.message) && !e.message.includes('DEVICE-SECRET'))
  }
  answers = [error('device_flow_disabled')]
  await assert.rejects(start().result, /꺼져 있습니다/)
})

test('취소하면 등록하지 않고 토큰도 보관하지 않는다', async () => {
  answers.push([200, DEVICE], tokens('a'))
  await assert.rejects(start(DRAFT, job => job.cancel()).result, F.Cancelled)
  assert.equal(secrets.kept.size, 0)
  assert.ok(!requests.some(r => r.path.endsWith('/issues')))
})

test('두 창이 함께 갱신해도 요청은 한 번이고 새 토큰을 같이 쓴다', async () => {
  await signIn('old', 60)
  answers.push(tokens('new'))
  const both = await Promise.all([new F.Account(secrets, dir).token(), new F.Account(secrets, dir).token()])
  assert.deepEqual(both, ['access-new', 'access-new'])
  assert.equal(requests.length, 1)
})

test('갱신 중 연결 실패는 토큰을 두고, 거절은 버린다', async () => {
  await signIn('old', 60)
  const account = new F.Account(secrets, dir)
  answers.push([503, {}])
  await assert.rejects(account.token(), F.Unreachable)
  assert.ok(await account.signedIn())
  answers.push(error('bad_refresh_token'))
  assert.equal(await account.token(), null)
  assert.equal(secrets.kept.size, 0)
})

test('401 이면 다시 로그인해 한 번만 더 보낸다', async () => {
  await signIn('old')
  answers.push([401, {}], [200, DEVICE], tokens('new'), [401, {}])
  await assert.rejects(start().result, F.Unauthorized)
  assert.deepEqual(requests.filter(r => r.path.endsWith('/issues')).map(r => r.auth), ['Bearer access-old', 'Bearer access-new'])
})

test('응답이 없거나 5xx, 번호 없는 2xx 는 「결과를 모름」으로 남기고 다시 보내지 않는다', async () => {
  await signIn('a')
  for (const answer of [hang, [502, {}], [201, {}]]) {
    requests.length = 0
    answers = [answer]
    const { result, drafts } = start()
    await assert.rejects(result, F.MaybeRegistered)
    assert.equal(requests.length, 1)
    assert.equal(drafts.read().uncertain, true)
  }
})

test('확실한 실패는 보내기 전 표시로 되돌린다', async () => {
  await signIn('a')
  for (const uncertain of [false, true]) {
    answers = [[422, { message: 'Validation Failed' }]]
    const { result, drafts } = start({ ...DRAFT, uncertain })
    await assert.rejects(result, /Validation Failed/)
    assert.equal(drafts.read().uncertain, uncertain)
  }
})
