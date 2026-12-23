// 「불편한 점 보내기」의 핵심: GitHub 기기 로그인, 토큰 갱신과 보관, 이슈 등록, 쓰던 글 보존. vscode 없이 node 로 시험할 수 있다.
// 모든 Hossam 앱이 같은 규격을 쓴다: https://github.com/leekh4232/hossam-repo-sync/blob/main/docs/feedback-spec.md
// 토큰과 device_code 는 오류 문구에도 넣지 않는다. 화면에 보이는 글은 여기서 만든 것과 GitHub 의 message 뿐이다.
const crypto = require('crypto')
const fs = require('fs')
const https = require('https')
const os = require('os')
const path = require('path')

const CLIENT_ID = 'Iv23li9tblDqvQfLGF2q'   // 모든 Hossam 앱이 함께 쓰는 GitHub App 의 Client ID (공개해도 되는 값)
const REPO = 'leekh4232/hossam-open-with-slidev-for-vscode'
const ISSUES_PAGE = `https://github.com/${REPO}/issues`
const REVOKE_PAGE = 'https://github.com/settings/apps/authorizations'
const ISSUES_URL = `https://api.github.com/repos/${REPO}/issues`
const DEVICE_URL = 'https://github.com/login/device/code'
const TOKEN_URL = 'https://github.com/login/oauth/access_token'
const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code'

const TITLE_MAX = 256
const TIMEOUT = 30000
const REFRESH_EARLY = 300000   // 만료되기 5분 전부터 갱신한다
const POLL = 100               // 잠금과 보관한 값을 다시 확인하는 간격
const LOCK_POLLS = 600         // 같은 잠금을 60초 동안 보면 버려진 것으로 본다 (갱신 요청은 30초 안에 끝난다)
const SECRET_POLLS = 30        // 다른 창이 바꾼 토큰이 이 창에 보일 때까지 3초 기다린다

/** 등록되지 않은 것이 확실한 실패. */
class FeedbackError extends Error {}
/** 보냈지만 응답을 받지 못해 등록됐는지 모른다. 자동으로 다시 보내면 안 된다. */
class MaybeRegistered extends FeedbackError {}
class Cancelled extends FeedbackError {}
/** 로그인 서버에 닿지 못했거나 서버가 잠시 답하지 못한다. */
class Unreachable extends FeedbackError {}
/** 토큰이 더는 통하지 않는다 (HTTP 401). */
class Unauthorized extends FeedbackError {}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// ---------- 함께 보내는 정보 ----------
/** 운영체제 이름과 버전. */
function osName() {
  try {
    if (process.platform === 'darwin') {
      const plist = fs.readFileSync('/System/Library/CoreServices/SystemVersion.plist', 'utf8')
      return `macOS ${plist.match(/<key>ProductVersion<\/key>\s*<string>([\d.]+)</)[1]}`
    }
    if (process.platform === 'linux') return fs.readFileSync('/etc/os-release', 'utf8').match(/^PRETTY_NAME="?([^"\n]+)/m)[1]
  } catch { /* 아래의 커널 이름과 버전을 쓴다 */ }
  return process.platform === 'win32' ? `${os.version()} (${os.release()})` : `${os.type()} ${os.release()}`
}
function aboutText(pkg) { return `${pkg.displayName} ${pkg.version} · ${osName()}` }
/** 이슈의 본문. about(앱 버전과 운영체제) 말고는 아무것도 붙이지 않는다. */
function issueBody(body, about) { return `${body.trim()}\n\n---\n\n${about}`.trimStart() }

// ---------- 파일 ----------
function readText(file) { try { return fs.readFileSync(file, 'utf8') } catch { return null } }
/** 쓰는 도중에 꺼져도 반쯤 쓴 파일이 남지 않게 옆에 쓴 뒤 바꿔 넣는다. */
function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}`
  fs.writeFileSync(tmp, text)
  fs.renameSync(tmp, file)
}
function parseObject(text) {
  try {
    const data = JSON.parse(text)
    return data && typeof data === 'object' ? data : {}
  } catch { return {} }
}

// VS Code 창은 저마다 다른 프로세스에서 확장을 돌리므로, 창을 `<pid> <임의 값>` 으로 구별한다.
function newOwner() { return `${process.pid} ${crypto.randomUUID()}` }
function ownerAlive(owner) {
  const pid = parseInt(owner, 10)
  if (!pid) return true   // 아직 쓰는 중이라 읽지 못했을 수 있다
  try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' }
}

/** 창이 여러 개여도 fn 을 한 번에 하나만 실행한다. 잠근 창이 꺼졌으면 그 잠금을 치우고 이어 간다. */
async function withLock(file, fn) {
  const mine = newOwner()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  let seen, polls = 0
  for (;;) {
    try { fs.writeFileSync(file, mine, { flag: 'wx' }); break } catch (e) {
      // Windows 는 지워지는 중인 파일에 EPERM 을 낸다
      if (e.code !== 'EEXIST' && !(e.code === 'EPERM' && polls < LOCK_POLLS)) throw e
    }
    const held = readText(file)
    polls = held === seen ? polls + 1 : 0
    seen = held
    // 시각이 아니라 확인한 횟수로 센다. 컴퓨터가 잠들었다 깨어나도 진행 중인 잠금을 버려진 것으로 보지 않는다
    if (held !== null && (!ownerAlive(held) || polls >= LOCK_POLLS) && readText(file) === held) fs.rmSync(file, { force: true })
    await sleep(POLL)
  }
  try { return await fn() } finally {
    if (readText(file) === mine) fs.rmSync(file, { force: true })
  }
}

// ---------- 쓰던 글 ----------
const emptyDraft = () => ({ title: '', body: '', uncertain: false })   // uncertain: 보냈지만 등록됐는지 모르는 글

/** 쓰던 글을 파일 하나에 남긴다. 창 하나만 이어 쓰게 해, 다른 창이 「결과를 모름」 표시를 지우거나 같은 글을 또 보내지 못하게 한다. */
class DraftFile {
  constructor(dir) {
    this.file = path.join(dir, 'feedback-draft.json')
    this.owner = newOwner()
  }
  read() { return parseObject(readText(this.file)) }
  /** 살아 있는 다른 창이 이 글을 쓰고 있는가. */
  heldElsewhere() {
    const { owner } = this.read()
    return Boolean(owner) && owner !== this.owner && ownerAlive(owner)
  }
  /** 남은 글을 읽고 이 창이 이어 쓴다. */
  open() {
    const { title, body, uncertain } = this.read()
    const draft = { title: String(title || ''), body: String(body || ''), uncertain: Boolean(uncertain) }
    this.write(draft, this.owner)
    return draft
  }
  /** 다른 창이 이어 쓰고 있으면 저장하지 않고 false. release 면 저장한 뒤 다른 창이 쓸 수 있게 놓는다. */
  save(draft, release = false) {
    const { owner } = this.read()
    if (owner !== undefined && owner !== this.owner) return false
    this.write(draft, release ? '' : this.owner)
    return true
  }
  write({ title, body, uncertain }, owner) {
    try { writeText(this.file, JSON.stringify({ title, body, uncertain, owner })) } catch { /* 저장하지 못해도 글은 화면에 남아 있으므로 막지 않는다 */ }
  }
}

// ---------- 통신 ----------
const transport = { request: https.request }   // 시험에서 가짜 서버로 바꾼다. VS Code 가 프록시와 인증서를 맞춰 주도록 agent 는 정하지 않는다

/** { status, headers, text }. 리디렉션은 따라가지 않는다(토큰이 다른 주소로 가지 않게).
 *  응답을 받지 못하면 던지며, 서버에 연결하기 전이었으면 notConnected 가 참이다. */
function httpPost(url, body, headers) {
  return new Promise((resolve, reject) => {
    let connected = false
    const fail = () => reject(Object.assign(new Error('no response'), { notConnected: !connected }))
    const req = transport.request(url, { method: 'POST', headers: { 'User-Agent': 'hossam-open-with-slidev', 'Content-Length': Buffer.byteLength(body), ...headers } }, res => {
      const chunks = []
      const done = () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString('utf8') })
      res.on('data', c => chunks.push(c))
      res.on('error', () => {})   // 아래 close 에서 함께 다룬다
      res.on('close', () => {
        if (res.complete || res.statusCode >= 300) done()   // 실패는 본문이 잘려도 상태 코드로 까닭을 안다
        else fail()
      })
    })
    const timer = setTimeout(() => req.destroy(new Error('timeout')), TIMEOUT)
    req.on('socket', socket => {
      if (socket.connecting) socket.once(socket.encrypted ? 'secureConnect' : 'connect', () => { connected = true })
      else connected = true   // 이미 이어진 연결
    })
    req.on('error', fail)
    req.on('close', () => clearTimeout(timer))
    req.end(body)
  })
}

/** 로그인 서버에 묻는다. GitHub 은 실패도 { error: … } 로 답하므로 그대로 돌려준다. */
async function loginPost(url, fields = {}) {
  let answer
  try {
    answer = await httpPost(url, new URLSearchParams({ client_id: CLIENT_ID, ...fields }).toString(), { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' })
  } catch {
    throw new Unreachable('GitHub 에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 보내세요.')
  }
  const { status, text } = answer
  if (status === 429 || status >= 500) throw new Unreachable(`GitHub 로그인이 잠시 되지 않습니다 (HTTP ${status}). 조금 뒤에 다시 보내세요.`)
  const data = parseObject(text)
  if (status !== 200 && !data.error) throw new FeedbackError(`GitHub 로그인을 시작하지 못했습니다 (HTTP ${status}).`)
  return data
}

const LOGIN_ERRORS = {
  expired_token: '로그인 코드의 시간이 지났습니다. 다시 보내면 새 코드를 받습니다.',
  access_denied: 'GitHub 에서 로그인을 취소했습니다. 다시 보내면 새 코드를 받습니다.',
  device_flow_disabled: '이 앱의 GitHub 로그인이 꺼져 있습니다. 앱을 만든 사람이 설정을 고쳐야 합니다.',
  incorrect_client_credentials: '이 앱의 GitHub 로그인 설정이 맞지 않습니다. 앱을 만든 사람이 고쳐야 합니다.'
}
function loginError(error) {
  return new FeedbackError(LOGIN_ERRORS[error] || `GitHub 로그인에 실패했습니다${error ? ` (${error})` : ''}.`)
}

// ---------- 보내기 한 번 ----------
/** 보내기 한 번의 취소와 전송. 취소와 전송 시작 중 하나만 일어난다 (둘 다 중간에 끊기지 않는 함수라 따로 잠그지 않는다). */
class Job {
  constructor() {
    this.cancelled = false
    this.posting = false   // 이슈 등록 요청을 보내기 시작했다. 이때부터는 취소할 수 없다
    this.wake = () => {}
  }
  /** 취소했으면 true. 이미 보내기 시작했으면 false. */
  cancel() {
    if (this.posting) return false
    this.cancelled = true
    this.wake()
    return true
  }
  startPost() { this.check(); this.posting = true }
  check() { if (this.cancelled) throw new Cancelled('취소했습니다.') }
  async wait(seconds) {
    this.check()
    await new Promise(resolve => {
      const timer = setTimeout(resolve, seconds * 1000)
      this.wake = () => { clearTimeout(timer); resolve() }
    })
    this.check()
  }
}

// ---------- 로그인 ----------
/** 토큰 응답을 읽는다. 토큰이 없으면(오류 응답) null. 만료 시각이 0 이면 만료 없음. */
function parseTokens(data) {
  if (!data.access_token) return null
  const until = seconds => seconds ? Date.now() + Number(seconds) * 1000 : 0
  return { access: String(data.access_token), accessUntil: until(data.expires_in), refresh: String(data.refresh_token || ''), refreshUntil: until(data.refresh_token_expires_in) }
}
function alive(until, early = 0) { return !until || Date.now() < until - early }

/** 이 확장의 GitHub 로그인. 토큰은 SecretStorage 에만 보관하고, 쓸 수 없으면 VS Code 가 켜져 있는 동안만 기억한다.
 *  다른 창이 토큰을 갱신하면 옛 토큰은 바로 무효가 되는데, 새 값이 이 창의 SecretStorage 에 늦게 보일 수 있다.
 *  그래서 비밀이 아닌 표(login.json 의 rev)를 파일에 함께 적어, 읽은 토큰이 마지막에 보관한 것인지 확인한다. */
class Account {
  constructor(secrets, dir) {
    this.secrets = secrets
    this.markFile = path.join(dir, 'feedback-login.json')
    this.lockFile = path.join(dir, 'feedback-login.lock')
    this.memory = null   // 보관하지 못한 토큰
  }
  /** 거짓이면 보관하지 못해 VS Code 를 끄면 로그아웃된다. */
  get saved() { return !this.memory }

  async signedIn() { return Boolean(this.memory || await this.load()) }

  /** 쓸 수 있는 토큰. 만료됐으면 갱신한다. 로그인해야 하면 null. */
  token() {
    return withLock(this.lockFile, async () => {
      const tokens = this.memory || await this.load()
      if (!tokens) return null
      if (alive(tokens.accessUntil, REFRESH_EARLY)) return tokens.access
      let fresh = null
      if (tokens.refresh && alive(tokens.refreshUntil)) {
        const answer = await loginPost(TOKEN_URL, { grant_type: 'refresh_token', refresh_token: tokens.refresh })
        fresh = parseTokens(answer)
        if (!fresh && !answer.error) throw loginError()   // 거절한 것이 아니므로 토큰을 버리지 않는다
      }
      await this.keep(fresh)
      return fresh && fresh.access
    })
  }

  /** 기기 로그인. 코드를 onCode 로 넘기고, 사용자가 브라우저에서 마칠 때까지 기다려 토큰을 돌려준다. */
  async signIn(job, onCode) {
    const device = await loginPost(DEVICE_URL)
    job.check()
    const url = String(device.verification_uri || '')
    if (!device.device_code || !device.user_code || !url.startsWith('https://github.com/')) throw loginError(device.error)
    const deadline = performance.now() + (Number(device.expires_in) || 900) * 1000
    let interval = Number(device.interval) || 5
    onCode({ userCode: String(device.user_code), url })   // device_code 는 화면으로 넘기지 않는다
    for (;;) {
      await job.wait(interval)
      if (performance.now() >= deadline) throw loginError('expired_token')
      let answer
      try {
        answer = await loginPost(TOKEN_URL, { device_code: String(device.device_code), grant_type: DEVICE_GRANT })
      } catch (e) {
        if (!(e instanceof Unreachable)) throw e
        interval += 5   // 잠깐 끊긴 것일 수 있어, 코드가 만료될 때까지 천천히 다시 묻는다
        continue
      }
      const tokens = parseTokens(answer)
      if (tokens) {
        await withLock(this.lockFile, () => {
          job.check()   // 취소한 뒤에 도착한 토큰은 보관하지 않는다
          return this.keep(tokens)
        })
        return tokens.access
      }
      if (answer.error === 'slow_down') interval = Math.max(interval + 5, Number(answer.interval) || 0)
      else if (answer.error !== 'authorization_pending') throw loginError(answer.error)
    }
  }

  /** 이 컴퓨터의 로그인 정보를 지운다. 지우지 못하면 던진다. */
  signOut() {
    return withLock(this.lockFile, () => { this.memory = null; return this.forget() })
  }

  /** 서버가 받지 않은 토큰을 버린다. 그사이 다른 창이 갱신한 새 토큰은 남긴다. */
  expire(access) {
    return withLock(this.lockFile, async () => {
      const tokens = this.memory || await this.load()
      if (tokens && tokens.access === access) await this.keep(null)
    })
  }

  // SecretStorage 는 원격(SSH · WSL) 창과도 함께 쓰지만 표와 잠금은 컴퓨터마다 따로라, 이름에 컴퓨터별 값(id)을 넣어 나눈다
  key(id) { return `feedback.github.${id}` }
  mark() { return parseObject(readText(this.markFile)) }

  async load() {
    for (let i = 0; i < SECRET_POLLS; i++) {
      const { id, rev } = this.mark()
      if (!rev) return null
      let text
      try { text = await this.secrets.get(this.key(id)) } catch { return null }   // 읽을 수 없으면 다시 로그인한다
      const { rev: found, tokens } = parseObject(text)
      if (found === rev && tokens) return tokens
      await sleep(POLL)
    }
    return null
  }

  /** 새 토큰으로 바로 바꿔 둔다. null 이면 버린다. 보관하지 못하면 메모리에만 둔다. */
  async keep(tokens) {
    this.memory = tokens
    if (tokens) {
      try {
        const id = this.mark().id || crypto.randomUUID(), rev = crypto.randomUUID()
        writeText(this.markFile, JSON.stringify({ id, rev }))   // 표를 먼저 바꾼다. 여기서 꺼져도 무효가 된 옛 토큰을 쓰지 않는다
        await this.secrets.store(this.key(id), JSON.stringify({ rev, tokens }))
        this.memory = null
        return
      } catch { /* 아래에서 옛 토큰을 지운다 */ }
    }
    try { await this.forget() } catch { /* 무효가 된 토큰이라 남아도 쓸 수 없다 */ }
  }

  async forget() {
    const { id } = this.mark()
    if (!id) return
    writeText(this.markFile, JSON.stringify({ id }))
    await this.secrets.delete(this.key(id))
  }
}

// ---------- 이슈 등록 ----------
const REASONS = {
  403: '이 계정으로는 이슈를 등록할 수 없다고 GitHub 이 답했습니다. 앱의 권한이나 저장소·계정의 제한 때문일 수 있습니다',
  404: '저장소를 찾지 못했거나, 이 로그인으로는 그 저장소에 이슈를 등록할 수 없습니다',
  410: '이 저장소는 지금 이슈를 받지 않습니다',
  422: 'GitHub 이 제목이나 내용을 받지 않았습니다'
}

async function createIssue(token, title, body) {
  const unknown = () => new MaybeRegistered('GitHub 의 응답을 받지 못해 등록됐는지 알 수 없습니다.')
  let answer
  try {
    answer = await httpPost(ISSUES_URL, JSON.stringify({ title, body }), {
      Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2026-03-10', Authorization: `Bearer ${token}`
    })
  } catch (e) {
    if (e.notConnected) throw new FeedbackError('GitHub 에 연결하지 못해 보내지 못했습니다. 인터넷 연결을 확인한 뒤 다시 보내세요.')
    throw unknown()
  }
  const { status, headers, text } = answer
  const data = parseObject(text)
  if (status < 300) {
    const url = String(data.html_url || '')
    if (!Number.isInteger(data.number) || !url.startsWith('https://github.com/')) throw unknown()
    return { number: data.number, url }
  }
  if (status >= 500) throw unknown()   // 등록한 뒤에 응답만 실패했을 수 있다
  if (status === 401) throw new Unauthorized('GitHub 이 로그인을 받지 않았습니다. 로그아웃한 뒤 다시 보내세요.')
  const limited = status === 429 || (status === 403 && ('retry-after' in headers || headers['x-ratelimit-remaining'] === '0'))
  const reason = limited ? '짧은 시간에 요청이 많아 GitHub 이 잠시 막았습니다. 조금 뒤에 다시 보내세요' : REASONS[status] || 'GitHub 이 요청을 받지 않았습니다'
  const message = String(data.message || '').slice(0, 300)
  throw new FeedbackError(`${reason} (HTTP ${status}).${message ? `\nGitHub 의 답: ${message}` : ''}`)
}

/** 로그인이 필요하면 이어서 하고 이슈를 등록해 { number, url } 을 돌려준다.
 *  onCode: 로그인 코드를 보여 줄 때, onPost: 등록 요청을 보내기 시작할 때 부른다. */
async function send(account, job, drafts, draft, about, { onCode, onPost }) {
  let token = await account.token()
  let lastTry = !token   // 방금 로그인한 토큰까지 거절당하면 다시 하지 않는다
  for (;;) {
    if (!token) token = await account.signIn(job, onCode)
    job.startPost()
    // 응답을 받기 전에 꺼져도 다음에 열 때 「이미 등록됐을 수 있음」으로 알 수 있게 먼저 적어 둔다
    if (!drafts.save({ ...draft, uncertain: true })) {
      job.posting = false
      throw new FeedbackError('다른 VS Code 창에서 이 글을 이어 쓰고 있어 보내지 않았습니다.')
    }
    onPost()
    try {
      const issue = await createIssue(token, draft.title.trim(), issueBody(draft.body, about))
      drafts.save(emptyDraft())
      return issue
    } catch (e) {
      if (!(e instanceof FeedbackError) || e instanceof MaybeRegistered) throw e
      drafts.save(draft)   // 등록되지 않은 것이 확실하므로 보내기 전 상태로 되돌린다
      job.posting = false
      if (!(e instanceof Unauthorized) || lastTry) throw e
    }
    lastTry = true
    await account.expire(token)
    token = await account.token()
  }
}

module.exports = { ISSUES_PAGE, REVOKE_PAGE, TITLE_MAX, FeedbackError, MaybeRegistered, Cancelled, Unreachable, Unauthorized, Job, Account, DraftFile, emptyDraft, aboutText, transport, send, withLock }
