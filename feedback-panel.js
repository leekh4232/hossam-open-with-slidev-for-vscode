// 「불편한 점 보내기」 화면: 웹뷰에서 제목과 내용을 받아 feedback.js 로 GitHub 이슈를 등록한다.
// 웹뷰에는 화면에 보일 글만 넘긴다. 토큰과 device_code 는 확장 쪽에만 둔다.
const crypto = require('crypto')
const F = require('./feedback.js')

const NAME = '불편한 점 보내기'
const MAYBE = ['이미 등록됐을 수 있습니다. 다시 보내면 같은 이슈가 두 개 생길 수 있으니 먼저 ', { text: '이슈 목록', url: F.ISSUES_PAGE }, '을 확인하세요.']

function pageHtml(about) {
  const nonce = crypto.randomBytes(16).toString('base64')
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<title>${NAME}</title>
<style nonce="${nonce}">
*{box-sizing:border-box} [hidden]{display:none!important}
body{font-family:var(--vscode-font-family);font-size:var(--vscode-font-size);color:var(--vscode-foreground);line-height:1.5;margin:0;padding:16px 24px}
main{display:flex;flex-direction:column;gap:10px;max-width:680px;min-height:calc(100vh - 32px);max-height:760px}
h1{font-size:1.3em;margin:0} p{margin:0} label{font-weight:600}
.notice{border-left:3px solid var(--vscode-editorWarning-foreground);padding-left:10px}
.muted{color:var(--vscode-descriptionForeground)}
input,textarea{width:100%;font:inherit;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,var(--vscode-panel-border));padding:6px 8px}
textarea{flex:1;min-height:140px;resize:none}
input:focus,textarea:focus,button:focus-visible{outline:1px solid var(--vscode-focusBorder);outline-offset:-1px}
button{font:inherit;color:var(--vscode-button-secondaryForeground);background:var(--vscode-button-secondaryBackground);border:1px solid var(--vscode-button-border,transparent);padding:4px 14px;cursor:pointer}
button.primary{color:var(--vscode-button-foreground);background:var(--vscode-button-background)}
button:disabled{opacity:.5;cursor:default}
a{color:var(--vscode-textLink-foreground)}
#login{border:1px solid var(--vscode-panel-border);padding:12px 14px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px} .space{flex:1}
#code{font-family:var(--vscode-editor-font-family);font-size:1.5em;font-weight:600;letter-spacing:.08em;user-select:text}
#status{white-space:pre-wrap}
</style></head><body><main>
<h1>${NAME}</h1>
<p class="notice">이 앱의 GitHub 저장소에 공개 이슈로 등록됩니다. 제목과 내용, 보낸 GitHub 계정은 누구나 볼 수 있으니 비밀번호나 개인 정보는 적지 마세요.</p>
<label for="title">제목</label>
<input id="title" maxlength="${F.TITLE_MAX}" placeholder="한 줄로 줄인 제목" required>
<label for="body">내용</label>
<textarea id="body" maxlength="60000" placeholder="무엇을 하다가 어떤 점이 불편했는지 적어 주세요."></textarea>
<p class="muted">함께 보내는 정보(이것뿐입니다): ${esc(about)}</p>
<section id="login" hidden>
<p>GitHub 로그인이 필요합니다. 브라우저에서 열린 페이지에 이 코드를 입력하고 허용하면 이어서 보냅니다.</p>
<div class="row"><span id="code"></span><span class="space"></span><button id="copy">코드 복사</button><button id="browser">브라우저 다시 열기</button></div>
</section>
<p id="status" role="status"></p>
<div class="row"><span id="who" class="muted"></span><button id="signOut" hidden>로그아웃</button><span class="space"></span><button id="close">닫기</button><button id="send" class="primary" disabled>전송</button></div>
</main>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi()
const $ = id => document.getElementById(id)
const title = $('title'), body = $('body')
let busy = false
const syncSend = () => { $('send').disabled = busy || !title.value.trim() }
const post = type => vscode.postMessage({ type, title: title.value, body: body.value })
for (const field of [title, body]) field.addEventListener('input', () => { syncSend(); post('edit') })
for (const id of ['copy', 'browser', 'signOut', 'close', 'send']) $(id).addEventListener('click', () => post(id))
window.addEventListener('message', ({ data }) => {
  if (data.draft) { title.value = data.draft.title; body.value = data.draft.body }
  busy = data.busy
  title.readOnly = body.readOnly = $('signOut').disabled = busy
  $('close').textContent = busy ? '취소' : '닫기'
  $('close').disabled = data.posting
  $('login').hidden = !data.code
  $('code').textContent = data.code
  $('who').textContent = data.who.text
  $('who').title = data.who.hint
  $('signOut').hidden = !data.who.signedIn
  $('status').replaceChildren(...data.status.map(part => {
    if (typeof part === 'string') return part
    const link = document.createElement('a')
    link.href = part.url
    link.textContent = part.text
    return link
  }))
  syncSend()
})
post('ready')
title.focus()
</script></body></html>`
}

function registerFeedback(vscode, context) {
  const dir = context.globalStorageUri.fsPath
  const account = new F.Account(context.secrets, dir)
  const drafts = new F.DraftFile(dir)
  let about = ''        // 함께 보내는 정보. 화면에 보인 글을 그대로 보낸다
  let panel = null
  let draft = F.emptyDraft()
  let job = null        // 진행 중인 보내기
  let code = null       // 로그인 코드 { userCode, url }
  let status = []       // 상태 글. 문자열이나 링크 { text, url } 의 목록
  let who = { text: '', hint: '', signedIn: false }
  let saveTimer

  const openUrl = url => vscode.env.openExternal(vscode.Uri.parse(url))
  /** 화면을 지금 상태로 맞춘다. 쓰는 중인 글을 덮어쓰지 않게 제목과 내용은 withDraft 일 때만 보낸다. */
  const render = (withDraft = false) => {
    panel?.webview.postMessage({ busy: Boolean(job), posting: Boolean(job?.posting), code: code?.userCode || '', status, who, draft: withDraft ? { title: draft.title, body: draft.body } : null })
  }
  const say = (...parts) => { status = parts; render() }
  const showAccount = async () => {
    const signedIn = await account.signedIn()
    if (!signedIn) who = { text: 'GitHub 로그인 안 됨 (전송할 때 로그인)', hint: '', signedIn }
    else if (account.saved) who = { text: 'GitHub 로그인됨', hint: '', signedIn }
    else who = { text: 'GitHub 로그인됨 (앱을 끄면 로그아웃)', hint: '이 컴퓨터의 자격 증명 저장소를 쓸 수 없어 로그인 정보를 저장하지 않았습니다.', signedIn }
    render()
  }

  /** 쓰던 글을 저장한다. 다른 창이 이어 쓰고 있으면 이 창을 닫고 false. */
  const persist = () => {
    clearTimeout(saveTimer)
    if (drafts.save(draft)) return true
    panel?.dispose()
    vscode.window.showInformationMessage(`${NAME}: 쓰던 글을 다른 VS Code 창에서 이어 쓰고 있어 이 창에서는 닫았습니다.`)
    return false
  }
  const setText = ({ title, body }) => { draft = { ...draft, title: String(title).slice(0, F.TITLE_MAX), body: String(body) } }

  /** 앞서 보낸 글이 등록됐는지 모를 때, 그래도 다시 보낼지 묻는다. */
  const confirmAgain = async () => {
    const pick = await vscode.window.showWarningMessage('앞서 보낸 글이 이미 등록됐을 수 있습니다.', { modal: true, detail: '다시 보내면 같은 이슈가 두 개 생길 수 있습니다. 이슈 목록에서 먼저 확인하세요.' }, '이슈 목록 보기', '다시 보내기', '등록됐으니 글 지우기')
    if (pick === '이슈 목록 보기') openUrl(F.ISSUES_PAGE)
    else if (pick === '등록됐으니 글 지우기') {
      draft = F.emptyDraft()
      status = []
      if (persist()) render(true)
    }
    return pick === '다시 보내기'
  }

  const send = async () => {
    if (!draft.title.trim() || (draft.uncertain && !(await confirmAgain()))) return
    if (job || !panel || !persist()) return   // 묻는 동안 닫았거나 이미 보내기 시작했다
    const current = job = new F.Job()
    say('GitHub 로그인을 확인하는 중…')
    const progress = {
      onCode: device => {
        // 보내는 중에 화면을 닫았고 GitHub 이 로그인을 거절했다. 코드를 보여 줄 곳이 없으므로 브라우저를 열지 않는다
        if (!panel) throw new F.FeedbackError('GitHub 로그인이 풀려 보내지 못했습니다. 화면을 다시 열어 전송하면 로그인부터 이어집니다.')
        code = device
        say('브라우저에서 로그인을 마치기를 기다리는 중…')
        openUrl(device.url)
      },
      onPost: () => {
        code = null
        say('GitHub 에 보내는 중…')
      }
    }
    let issue, error
    try {
      issue = await F.send(account, current, drafts, draft, about, progress)
    } catch (e) {
      // 예상하지 못한 오류의 글에는 토큰이 섞일 수 있어 내용은 보여 주지 않는다
      if (e instanceof F.FeedbackError) error = e
      else if (current.posting) error = new F.MaybeRegistered('보내는 중에 예상하지 못한 오류가 났습니다.')
      else error = new F.FeedbackError('예상하지 못한 오류로 보내지 못했습니다.')
    }
    if (job !== current) return   // 취소한 뒤에 늦게 끝났다
    job = code = null
    if (issue) {
      draft = F.emptyDraft()
      status = ['보냈습니다. ', { text: `이슈 #${issue.number} 보기`, url: issue.url }]
    } else if (error instanceof F.MaybeRegistered) {
      draft.uncertain = true
      status = [`${error.message} `, ...MAYBE]
    } else status = [`${error.message}\n쓴 글은 그대로 있습니다.`]
    if (panel) {
      render(Boolean(issue))
      showAccount()
    } else {
      drafts.save(draft, true)
      notifyResult(issue)
    }
  }
  /** 보내는 중에 화면을 닫았으면 결과를 알림으로 보여 준다. */
  const notifyResult = async issue => {
    const text = `${NAME}: ${status.map(part => part.text || part).join('')}`
    const link = status.find(part => part.url)
    const show = issue ? vscode.window.showInformationMessage : vscode.window.showWarningMessage
    if (await show(text, ...(link ? [link.text] : []))) openUrl(link.url)
  }

  const signOut = async () => {
    let done = '이 컴퓨터의 로그인 정보를 지웠습니다. '
    try { await account.signOut() } catch { done = '이 컴퓨터의 자격 증명 저장소에서 로그인 정보를 지우지 못했습니다. ' }
    if (!job) say(done, '앱에 준 허용까지 거두려면 ', { text: 'GitHub 설정', url: F.REVOKE_PAGE }, '에서 해제하세요.')
    showAccount()
  }

  /** 보내기를 취소한다. 이미 보내기 시작했으면 아무것도 바꾸지 않고 false. */
  const stop = () => {
    if (job && !job.cancel()) return false
    job = code = null
    return true
  }
  const handlers = {
    ready: () => { render(true); showAccount() },
    edit: message => {
      if (job) return
      setText(message)
      clearTimeout(saveTimer)
      saveTimer = setTimeout(persist, 500)
    },
    send: message => {
      if (job) return
      setText(message)
      return send()
    },
    close: () => {
      if (!job) panel.dispose()
      else if (stop()) {
        say('취소했습니다. 쓴 글은 그대로 있습니다.')
        showAccount()
      }
    },
    copy: async () => {
      if (!code) return
      await vscode.env.clipboard.writeText(code.userCode)
      if (code) say('코드를 복사했습니다. 브라우저에서 로그인을 마치기를 기다리는 중…')
    },
    browser: () => { if (code) openUrl(code.url) },
    signOut: () => { if (!job) return signOut() }
  }

  /** 화면이 닫혔거나 VS Code 가 꺼진다. 보내는 중이면 결과를 받은 뒤에 정리하고, 글은 보내기 직전에 「결과를 모름」으로 적어 두었다. */
  const closed = () => {
    panel = null
    clearTimeout(saveTimer)
    if (stop()) drafts.save(draft, true)
  }
  const open = async () => {
    if (!panel && !job && drafts.heldElsewhere()) {
      const pick = await vscode.window.showWarningMessage(`다른 VS Code 창에서 「${NAME}」가 열려 있습니다.`, { modal: true, detail: '여기서 열면 쓰던 글을 이 창에서 이어 쓰고, 그 창에서는 더 쓰거나 보낼 수 없습니다.' }, '여기서 열기')
      if (!pick) return
    }
    if (panel) { panel.reveal(); return }
    if (!job) {
      draft = drafts.open()
      status = draft.uncertain ? ['지난번에 보낸 글의 결과를 받지 못했습니다. ', ...MAYBE] : []
    }
    about = about || F.aboutText(context.extension.packageJSON)
    panel = vscode.window.createWebviewPanel('openWithSlidev.feedback', NAME, vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [] })
    panel.onDidDispose(closed)
    panel.webview.onDidReceiveMessage(message => handlers[message.type]?.(message))
    panel.webview.html = pageHtml(about)
  }
  context.subscriptions.push(vscode.commands.registerCommand('openWithSlidev.feedback', open), { dispose: () => panel?.dispose() })
}

module.exports = { registerFeedback }
