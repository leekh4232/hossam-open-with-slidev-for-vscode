# 변경 이력

이 프로젝트의 주요 변경 사항을 기록합니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를, 버전은 [유의적 버전](https://semver.org/lang/ko/)을 따릅니다.

## [0.20.0] - 2026-12-31

### 제거
- 별도 제품이던 AI 버전 안내와 AI 작업 지침 샘플을 README와 확장 설명에서 지웠습니다.
- 0.17 이하가 Claude Code · Codex에 넣은 MCP 등록을 자동으로 치우던 기능을 지웠습니다. 0.17 이하에서 바로 올라와 등록이 남았으면 터미널에서 `claude mcp remove --scope user hossam-open-with-slidev`와 `codex mcp remove hossam-open-with-slidev`로 직접 지웁니다(0.15 이하에서 등록했으면 이름이 `open-with-slidev`).

### 변경
- VS Code를 켤 때마다 확장이 함께 켜지지 않습니다. 마크다운 파일을 열거나 명령 · 링크를 실행할 때 켜집니다.

## [0.19.6] - 2026-12-26

### 수정
- 비밀번호 PDF를 만들다 실패하거나 취소하면 이전에 만든 PDF까지 지워지던 문제를 고쳤습니다. 이제 암호화를 마친 뒤에만 결과 자리에 씁니다.
- 여러 덱을 동시에 내보내면 일부가 시간 초과로 실패하던 문제를 고쳤습니다. 창을 여러 개 열거나 명령줄(`cli.js`)을 함께 써도 됩니다.
- `sudo npm install -g`처럼 관리자 권한으로 설치한 Slidev에서 슬라이드가 빈 화면으로 나오던 문제를 고쳤습니다.
- 자동화 링크(`vscode://`)의 비밀번호와 경로에 `&` · `+` · `%`가 있으면 그 자리에서 잘리거나 바뀌던 문제를 고쳤습니다. 이름이 `..`로 시작하는 파일도 링크로 엽니다.
- 프런트매터의 `theme`를 Slidev와 같게 읽습니다. 값이 빈 `theme:`, `theme: none`, 뒤에 주석이 붙은 `theme: seriph # 설명`, 경로 `themes/x` · `@/themes/x`, Windows의 `.\테마` 경로에서 경고가 잘못 뜨거나 열리지 않던 문제를 고쳤습니다.
- `src:`나 `theme:`에 적은 경로에 `%`가 있으면 그 쪽이 비고 내보내기가 멈추던 문제를 고쳤습니다.
- `C# 수업`처럼 폴더 이름에 `#`이 있거나, 덱 이름에 `#` · `'` · `?`가 있으면 슬라이드가 빈 화면으로 나오고 내보내기가 실패하던 문제를 고쳤습니다. 테마 폴더와 명령줄(`cli.js`)도 같습니다.
- 이름이 `-`로 시작하는 덱(`-a.md`)이 열리지 않고 내보내지지 않던 문제를 고쳤습니다.
- 확장자가 대문자인 덱(`A.MD`)을 Markdown으로 내보내면 결과가 `A.MD.md`로 생기던 문제를 고쳤습니다.
- 덱의 내보내기 시간 제한을 `config:` 아래에 적으면 무시되던 문제를 고쳤습니다. 이제 어떤 꼴로 적어도 Slidev가 읽은 값을 씁니다.
- 테마나 비밀번호 도구를 받다가 끊기면 다음에도 받지 않고 실패하던 문제를 고쳤습니다. 창 두 개가 같은 테마를 동시에 받아도 서로 기다립니다.
- 결과 자리에 이름이 같은 폴더나 파일이 있으면 무엇을 옮겨야 하는지 알립니다.
- 컴퓨터가 바쁠 때 빈 PDF · PPTX나 빈 PNG 폴더를 만들고도 다 됐다고 하던 문제를 고쳤습니다. 이제 모든 슬라이드가 그려진 뒤에 찍습니다.
- 슬라이드를 띄운 뒤 탐색기에서 그 덱을 한 번 눌러 보고 다른 파일을 누르면 서버가 꺼지던 문제를 고쳤습니다.
- 덱을 저장하지 못했으면 옛 내용으로 열거나 내보내지 않고 멈춥니다.
- 이미 띄운 덱을 다시 열 때도 설정 `openWithSlidev.openPresenter`를 따릅니다.
- 태블릿 발표 패널이 좁으면 QR 코드가 옆으로 잘리던 문제, 탭 제목이 이전 파일 이름으로 남던 문제, PNG 폴더에 `.DS_Store`만 있어도 덮어쓸지 묻던 문제, 명령줄을 `Ctrl+C`로 멈춰도 내려받기가 계속되던 문제를 고쳤습니다.
- 「불편한 점 보내기」의 내용은 GitHub가 받는 길이(60000자)까지만 적힙니다.

## [0.19.5] - 2026-12-26

### 수정
- 덱의 프런트매터에 적은 내보내기 시간 제한(`export:` 아래의 `timeout`)이 무시되고 늘 120초가 쓰이던 문제를 고쳤습니다. 이제 설정 `openWithSlidev.extraArgs`의 `--timeout`, 덱의 값, 120초 순서로 정합니다. 명령줄(`cli.js`)도 같습니다.

## [0.19.4] - 2026-12-26

### 수정
- `50% 할인.md`처럼 파일이나 폴더 이름에 `%`가 든 덱이 미리보기에서 빈 화면으로 나오고 PDF 등의 내보내기가 실패하던 문제를 고쳤습니다. 명령줄(`cli.js`)도 같습니다.
- 느린 컴퓨터에서 PDF · PPTX · PNG · Markdown 내보내기가 30초 시간 초과로 실패하던 문제를 고쳤습니다. 이제 120초까지 기다리고, 설정 `openWithSlidev.extraArgs`에 `--timeout <밀리초>`를 적으면 그 값을 씁니다.

## [0.19.3] - 2026-12-26

### 수정
- Windows에서 내장 테마나 `defaultThemePath`의 테마 폴더를 쓰는 덱이 `Invalid theme name "C:\…"` 오류로 열리지 않고 내보내지지 않던 문제를 고쳤습니다. 명령줄(`cli.js`)도 같습니다.
- 파일이나 폴더 이름에 `$(…)`, 백틱 같은 글자가 있으면 미리보기와 내보내기에서 그 부분이 셸 명령으로 실행되던 문제를 고쳤습니다. 설정 `openWithSlidev.command`의 `${file}`, `${root}`, `${slidev}`도 같습니다.
- 테마 오류 등으로 Slidev가 서버를 띄우지 못하고 끝났을 때, 셸 통합이 없는 터미널에서는 알림이 5분 뒤에야 뜨던 문제를 고쳤습니다. 이제 바로 알립니다.

## [0.19.2] - 2026-12-26

### 변경
- 소개 페이지와 사용법 매뉴얼을 https://hossam.kr/apps/hossam-open-with-slidev-for-vscode/ 로 옮겼습니다. 도움말 메뉴, 확장 홈페이지, AI 버전 안내가 새 주소를 엽니다.

## [0.19.1] - 2026-12-26

### 수정
- `openWithSlidev.previewIn`을 `vscode`로 둔 때, 새 VS Code에서 슬라이드가 편집기 옆이 아니라 같은 칸의 새 탭으로 열리던 문제를 고쳤습니다. 이제 편집기 옆 칸에 열립니다.

## [0.19.0] - 2026-12-26

### 추가
- **도움말 (사용법 웹 페이지)** 메뉴를 더했습니다. `Build with Slidev` 하위 메뉴 맨 아래, 명령 팔레트, 확장 목록의 우클릭 메뉴에서 누르면 사용법 매뉴얼이 기본 브라우저에 열립니다.
- 소개 페이지에 그림으로 따라 하는 [사용법 매뉴얼](https://open-with-slidev.hossam.kr/manual.html)과 실습 파일을 더했습니다.

## [0.18.1] - 2026-12-25

### 수정
- 덱 옆 `public` 폴더의 그림을 `/art/a.svg`처럼 `/`로 시작하는 경로로 쓴 덱을 HTML로 내보낼 때, 그림을 직접 읽는 테마에서 `ENOENT` 오류로 멈추던 문제를 고쳤습니다. 다른 테마에서 그림이 HTML에 들어가지 않던 문제도 함께 고쳤습니다.
- `<img>`, 마크다운 그림, CSS `url()`, 프런트매터의 그림을 `public`에서 찾아 HTML에 넣습니다. 파일이 없거나 `public` 폴더 밖을 가리키면 그 경로를 알리는 오류로 멈춥니다.

## [0.18.0] - 2026-12-24

### 제거
- **AI 에이전트 연결(MCP 서버)을 뺐습니다.** AI에게 말로 시켜 슬라이드를 만들려면 별도 제품 [Hossam Open with Slidev for AI](https://leekh4232.github.io/hossam-open-with-slidev-for-ai/)를 따로 설치해야 합니다. Claude 데스크톱 앱, ChatGPT 데스크톱 앱, Claude Code, Codex 가운데 하나가 있어야 하고, GitHub Copilot은 지원하지 않습니다. 이제 AI로 작업할 때 이 확장 때문에 VS Code가 뜨지 않습니다.
- 명령 `Hossam Open with Slidev for VSCode: AI 에이전트 연결 (Claude Code · Codex)`과 처음 켤 때 뜨던 연결 알림, GitHub Copilot 자동 연결이 없어졌습니다. 우클릭 메뉴, 미리보기, 태블릿 발표, 내보내기, 명령줄(`cli.js`), 빌드 링크는 그대로입니다.
- VS Code 없이 쓰는 Claude Code 플러그인(`open-with-slidev-for-claude`)과 Codex 플러그인(`open-with-slidev-for-codex`)을 이 저장소에서 뺐습니다. 옛 플러그인은 더 업데이트되지 않으며, 위의 AI 버전으로 옮겼습니다. 새 설치 명령을 실행하면 옛 플러그인을 끌지 물어봅니다.

### 변경
- 이 확장이 Claude Code와 Codex에 넣었던 등록 `hossam-open-with-slidev`(0.15 이하는 `open-with-slidev`)를 업데이트한 뒤 VS Code를 켤 때 스스로 지우고, 지웠으면 한 번만 알립니다. 이름이 같아도 이 확장의 것이 아니면 그대로 둡니다. 다른 AI 프로그램에 `mcp.js`를 직접 등록했다면 그 등록은 직접 지워야 합니다.

### 수정
- **불편한 점 보내기**에서 전송 중에 탭을 닫은 뒤 GitHub 로그인이 거절되면, 입력할 코드 없이 브라우저만 열리던 문제를 고쳤습니다. 이제 브라우저를 열지 않고 보내지 못했다고 알립니다. 쓴 글은 그대로 남습니다.

## [0.17.0] - 2026-12-23

### 추가
- **불편한 점 보내기**: 명령 팔레트의 `Hossam Open with Slidev for VSCode: 불편한 점 보내기`나 확장 목록에서 이 확장의 우클릭 메뉴로 엽니다. 제목과 내용을 적어 보내면 이 저장소에 공개 GitHub 이슈로 등록됩니다. 처음 한 번 브라우저에서 GitHub에 로그인하며, 함께 보내는 정보는 확장 이름과 버전, 운영체제뿐입니다. 보내지 못했거나 창을 닫아도 쓴 글은 남습니다.

## [0.16.3] - 2026-12-23

### 변경
- GitHub 저장소 이름이 바뀌어 주소가 https://github.com/leekh4232/hossam-open-with-slidev-for-vscode 가 되었습니다. 이전 주소는 새 주소로 이어집니다.

## [0.16.2] - 2026-12-23

### 변경
- 확장 이름이 **Hossam Open with Slidev for VSCode**로 바뀌었습니다(이전 이름: Hossam Open with Slidev). Marketplace, 확장 목록, 설정 화면에 새 이름이 보입니다. 우클릭 메뉴와 열기 명령은 짧은 이름 `Hossam Open with Slidev` 그대로이고, 확장 ID(`leekh.open-with-slidev`), 설정 이름, 명령 ID도 그대로라 지정해 둔 설정 · 단축키는 이어집니다.
- 명령 팔레트의 나머지 명령이 `Hossam Open with Slidev:` 대신 `Hossam Open with Slidev for VSCode:`로 시작합니다.

## [0.16.1] - 2026-12-23

### 수정
- 명령 팔레트의 열기 명령에 이름이 두 번 보이던 문제를 고쳤습니다. `Hossam Open with Slidev: Hossam Open with Slidev`가 우클릭 메뉴와 같은 `Hossam Open with Slidev`로 보입니다. 명령 ID(`openWithSlidev.open`)와 지정해 둔 단축키는 그대로입니다.

## [0.16.0] - 2026-12-23

### 변경
- 확장 이름이 **Hossam Open with Slidev**로 바뀌었습니다. 우클릭 메뉴, 알림, 출력 창, 설정 화면에 새 이름이 보입니다. 확장 ID(`leekh.open-with-slidev`), 설정 이름, 명령 ID는 그대로라 업데이트와 지정해 둔 설정 · 단축키는 이어집니다.
- 명령 팔레트의 명령이 `Slidev:` 대신 `Hossam Open with Slidev:`로 시작합니다.
- AI 에이전트가 쓰는 MCP 서버 이름이 `open-with-slidev`에서 `hossam-open-with-slidev`로 바뀌었습니다. GitHub Copilot에는 자동으로 적용됩니다. Claude Code와 Codex를 이미 연결했다면 명령 `Hossam Open with Slidev: AI 에이전트 연결 (Claude Code · Codex)`을 한 번 실행하세요. 새 이름으로 등록한 뒤 이 확장이 넣은 이전 등록을 지웁니다. 실행하기 전에도 이전 등록은 그대로 동작합니다. 권한 설정 등에 도구 이름 `mcp__open-with-slidev__*`를 적어 두었다면 `mcp__hossam-open-with-slidev__*`로 고쳐야 합니다.

## [0.15.0] - 2026-12-13

### 추가
- AI 에이전트의 `slidev_list`에 `folder`를 주면 그 폴더의 md 파일도 찾습니다. `slidev_build`에는 사용자에게 확인한 뒤 덮어쓰는 `overwrite`가 생겼습니다.
- VS Code 없이 쓰는 Claude Code 플러그인과 Codex 플러그인이 이 저장소에 들어왔습니다. 설치 방법은 [플러그인 안내](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/blob/v0.17.0/plugin/README.md)에 있습니다.

### 변경
- 확장의 MCP 서버가 두 플러그인과 같은 코드를 씁니다. 도구 이름과 등록해 둔 연결은 그대로입니다.
- 소개 페이지가 VS Code 확장, Claude Code 플러그인, Codex 플러그인을 함께 안내합니다.

## [0.14.2] - 2026-12-13

### 수정
- macOS에서 이름의 자모가 분리되어 저장된(NFD) 한글 폴더 안의 md도 HTML로 빌드됩니다. 전에는 `RolldownError: The "fileName" or "name" properties …` 오류로 실패했습니다. 우클릭 빌드, 명령줄(`cli.js`), AI 에이전트의 `slidev_build`에 모두 해당합니다.

## [0.14.1] - 2026-12-12

### 변경
- 명령 팔레트의 명령이 모두 `Slidev:`로 시작합니다. 빌드 명령은 `Build with Slidev: PDF (.pdf)`에서 `Slidev: PDF (.pdf)`로 바뀌었습니다. 우클릭 메뉴의 **Build with Slidev** 하위 메뉴와 명령 ID는 그대로라, 지정해 둔 단축키도 그대로 동작합니다.

## [0.14.0] - 2026-12-12

### 추가
- **AI 에이전트가 이 확장을 도구로 씁니다.** Claude Code · GitHub Copilot · Codex에 Slidev 슬라이드를 만들어 달라고 하면, 에이전트가 셸에서 `npx slidev`를 실행하는 대신 확장의 도구로 미리보기를 띄우고(`slidev_open`), 쪽마다 이미지로 확인하고, 파일로 내보냅니다(`slidev_build`). 그 밖에 `slidev_list` · `slidev_stop` · `slidev_themes`가 있습니다. Copilot은 VS Code 1.101 이상에서 자동으로 연결됩니다. Claude Code와 Codex는 처음 한 번 뜨는 알림이나 새 명령 `Slidev: AI 에이전트 연결 (Claude Code · Codex)`으로 연결합니다.
- README와 소개 페이지에 AI 에이전트용 작업 지침 샘플을 넣었습니다. 빈 폴더에 `CLAUDE.md`나 `AGENTS.md`로 저장하면, 에이전트가 slidev-themes 저장소의 테마를 고르게 하고(새로 만들기 포함) 로그인 없이 `themes/`에 설치한 뒤 슬라이드를 만듭니다.

### 변경
- **여러 덱을 동시에 띄울 수 있습니다.** md 파일마다 포트를 하나씩 씁니다. 다른 md를 열어도 먼저 띄운 서버가 꺼지지 않고, `openWithSlidev.port`(기본 3030)부터 다음 빈 포트에 새로 뜹니다. 포트를 찾는 횟수 제한(3회)도 없앴습니다. 같은 파일을 다시 띄우면 쓰던 포트를 이어받습니다. 터미널 이름에 포트가 함께 보입니다(`Slidev: slides.md :3030`).
- **md 편집기 탭을 닫으면 그 파일의 서버가 꺼집니다.** `openWithSlidev.stopOnClose`의 기본값을 `false`에서 `true`로 바꿨습니다. 편집기를 닫고 브라우저만 보며 발표하려면 이 설정을 끕니다. 탐색기에서 한 번 클릭해 연 임시 탭은 다른 파일을 클릭할 때 교체되면서 서버까지 꺼지지 않도록, 서버를 띄운 md의 탭을 고정합니다.
- `openWithSlidev.stopOnClose`는 md의 편집기 탭을 닫을 때만 서버를 끕니다. 에이전트나 다른 확장이 탭 없이 문서를 열었다 닫을 때는 꺼지지 않습니다.
- 확장이 VS Code를 켤 때 함께 시작합니다. md 파일을 열기 전에도 에이전트가 미리보기를 띄울 수 있게 하기 위해서입니다.

### 수정
- 태블릿 발표(Present to Tablets) 서버가 쓰는 포트를 macOS에서 빈 포트로 잘못 보던 문제를 고쳤습니다.
- **덱 폴더 밖의 테마가 대괄호(`[ ]`)가 든 폴더에 있어도 HTML에 테마가 제대로 들어갑니다.** 프런트매터에 `theme: ../[01] 테마/hossam`처럼 덱 폴더 밖의 테마를 대괄호가 든 경로로 적으면, Build with Slidev로 만든 HTML 한 파일에서 테마의 스타일(`styles/`)과 전역 레이어(`global-top.vue` 등) · `setup/` 파일이 빠졌습니다. 미리보기와 PDF 등 다른 형식은 영향이 없었습니다. 명령줄(`node cli.js build …`)에도 적용됩니다.

## [0.13.1] - 2026-12-09

### 수정
- **경로에 대괄호(`[ ]`)가 있어도 컴포넌트가 제대로 나옵니다.** `[01] 강의/slides.md`처럼 폴더나 파일 이름에 대괄호가 있으면 Build with Slidev로 만든 HTML · PDF · PPTX · PNG와 미리보기에서 프로젝트와 테마의 컴포넌트(`<Callout>` 등)가 그려지지 않고 빠졌습니다. Slidev가 컴포넌트를 찾을 때 대괄호를 문자 그대로 읽지 않는 것이 원인이며, 덱이나 테마 경로에 대괄호가 있을 때 확장이 이를 바로잡아 실행합니다. 명령줄(`node cli.js build …`)에도 적용됩니다. Node.js 20.6 이상에서 동작합니다.

## [0.13.0] - 2026-12-07

### 추가
- **태블릿으로 발표할 수 있습니다.** md 파일을 우클릭 → **Present to Tablets**(명령 `Slidev: Present to Tablets`)로 띄우면 Slidev를 `--remote <비밀번호>`로 실행해 같은 Wi-Fi의 기기가 접속할 수 있게 하고, VS Code 안에 청중용 · 발표자용 접속 주소를 QR 코드로 보여 주는 패널을 엽니다. 발표자가 발표자 화면에서 쪽을 넘기면 청중의 모든 화면이 같은 쪽 · 같은 클릭 단계로 넘어갑니다. 청중 화면은 쪽을 받기만 하므로 청중이 자기 태블릿에서 넘겨도 다른 화면은 움직이지 않습니다. 발표자 화면(`/presenter`)은 비밀번호가 있어야 열리며, 발표자용 QR 코드에 비밀번호가 들어 있습니다.
- 설정 `openWithSlidev.presenterPassword`(기본 빈 값): 태블릿 발표의 발표자 화면 비밀번호. 비우면 실행할 때마다 6자를 새로 만듭니다. 영문 · 숫자 · `-` · `_`만 쓸 수 있습니다.

## [0.12.0] - 2026-11-30

### 추가
- **<mark>VS Code를 띄우지 않고 명령줄에서 빌드</mark>할 수 있습니다.** 확장 폴더의 `cli.js`를 Node.js로 실행합니다. `node cli.js build <md 파일…>`은 Build with Slidev 메뉴와 같은 파일을 md 옆에 만듭니다. `--format html` · `pdf` · `pptx` · `png` · `md` · `all`(기본값, HTML + PDF)로 형식을 고르고, `--password=<비밀번호>`를 붙이면 PDF를 그 비밀번호로 암호화합니다. 값 없이 `--password`만 쓰면 `openWithSlidev.pdfPassword`를 쓰고, 비어 있으면 오류로 끝납니다. 설정은 VS Code 사용자 `settings.json`과 md 위쪽의 가장 가까운 `.vscode/settings.json`에서 `openWithSlidev.*`를 읽고, `--set <이름>=<값>`으로 덮어씁니다. `--no-user-settings`는 설정 파일을 읽지 않습니다. Slidev로 만들지 않은 같은 이름의 `.html`이나 PNG가 아닌 파일이 든 `-png` 폴더는 덮어쓰지 않고 오류로 끝나며, `--force`를 붙이면 덮어씁니다. Slidev · 테마 캐시 · Playwright는 확장이 쓰는 것을 그대로 씁니다. 만든 파일의 경로를 <mark style="background-color:#b9f0c2">표준 출력에 한 줄씩 찍고,</mark> 하나라도 실패하면 종료 코드 1로 끝납니다. 실패한 파일은 `❌ 파일 이름: 무엇이 실패했는지: 원인` 한 줄로 알립니다. 원인은 Slidev · npm이 낸 오류 줄에서 가져옵니다(예: `The theme "…" was not found`). Slidev나 Playwright가 없으면 설치 명령을 알립니다. `Ctrl+C`로 중단하면 돌던 Slidev를 함께 끝내고, 비밀번호를 걸기 전의 PDF는 지웁니다. 스크립트나 AI 에이전트가 VS Code 없이 빌드할 때 씁니다.

## [0.11.0] - 2026-11-26

### 추가
- **링크로 빌드를 시작할 수 있습니다.** `vscode://leekh.open-with-slidev/build?file=<md 절대 경로>`를 열면(터미널에서 macOS `open`, Windows `start`) 그 md를 빌드합니다. `&format=html` · `pdf` · `all`(기본값, HTML + PDF 일괄 빌드)로 형식을 고르고, `&password=<비밀번호>`를 붙이면 PDF를 그 비밀번호로 암호화합니다. 값 없이 `&password`만 붙이면 비밀번호 설정 메뉴처럼 `openWithSlidev.pdfPassword`(비어 있으면 입력 창)를 씁니다. `file`을 여러 번 쓰면 차례로 빌드합니다. 스크립트나 AI 에이전트가 VS Code 밖에서 빌드를 맡길 때 씁니다. 외부 웹 페이지도 이 링크를 열 수 있으므로, VS Code에 열린 작업 폴더 안의 `.md`만 빌드합니다.

## [0.10.0] - 2026-11-11

### 추가
- **Build with Slidev 하위 메뉴 끝에 `HTML + PDF 일괄 빌드`와 `HTML + PDF(비밀번호 설정) 일괄 빌드`가 생겼습니다.** 메뉴 하나로 `slides.html`과 `slides.pdf`를 차례로 만듭니다. 비밀번호 설정 메뉴는 설정 `openWithSlidev.pdfPassword`의 값(비어 있으면 입력 창으로 받은 값)으로 PDF만 암호화합니다. HTML 빌드가 실패하거나 취소되면 PDF는 만들지 않습니다. md를 여러 개 선택하면 차례로 모두 처리합니다.

### 제거
- **Teacher Mode를 없앴습니다.** 설정 `openWithSlidev.teacherMode`와 하위 메뉴의 `hossam build`·`jussam build`(강사명 치환 빌드, `slides.hossam.*`·`slides.jussam.*`)가 없어졌습니다. HTML과 비밀번호 PDF를 함께 만들려면 `HTML + PDF(비밀번호 설정) 일괄 빌드`를 씁니다. `settings.json`에 남은 `openWithSlidev.teacherMode`는 지워도 됩니다.

## [0.9.0] - 2026-11-11

### 추가
- **Build with Slidev 하위 메뉴에 `PDF (.pdf, 비밀번호 설정)`이 생겼습니다.** 일반 PDF와 같은 `slides.pdf`를 만들되, 열 때 비밀번호를 물어보도록 AES-256으로 암호화합니다. md를 여러 개 선택하면 비밀번호는 한 번만 정해 모두에 씁니다.
- **설정 `openWithSlidev.pdfPassword`(기본 빈 값).** 값이 있으면 비밀번호 PDF를 만들 때 묻지 않고 그 값을 씁니다. 비어 있으면 실행할 때마다 입력 창으로 받습니다. 일반 `PDF (.pdf)` 메뉴에는 적용하지 않습니다. 설정에 평문으로 저장됩니다.

### 변경
- **Teacher Mode의 `hossam build`·`jussam build`가 PDF 비밀번호를 고정값으로 쓰지 않습니다.** 설정 `openWithSlidev.pdfPassword`에 값이 있으면 그 값을, 없으면 실행할 때 입력 창으로 받은 값을 씁니다. 입력 창을 닫으면 빌드하지 않습니다.

## [0.8.10] - 2026-11-04

### 변경
- **PDF · PPTX · PNG · Markdown 내보내기에 필요한 Playwright도 자동으로 설치하지 않고, 터미널에서 직접 설치하라고 알립니다.** Slidev 설치 알림과 같은 방식입니다. 알림에는 설치 명령(`npm install -g playwright-chromium`)과 **터미널 열기** · **명령 복사** · **설치 확인** 버튼이 있고, 권한 오류가 나면 Windows는 관리자 권한 터미널, macOS · Linux는 `sudo`로 실행하라고 안내합니다.

## [0.8.9] - 2026-11-04

### 변경
- **전역 Slidev가 없을 때 자동으로 설치하지 않고, 터미널에서 직접 설치하라고 알립니다.** Windows 등에서 자동 전역 설치가 권한 오류로 실패하는 경우가 있었습니다. 알림에는 설치 명령(`npm install -g @slidev/cli @slidev/theme-default`)과 버튼 세 개가 있습니다. **터미널 열기**는 새 터미널에 명령을 입력만 해 두고(Enter로 실행), **명령 복사**는 클립보드에 복사하고, **설치 확인**은 다시 찾아 바로 띄웁니다. 권한 오류가 나면 Windows는 관리자 권한 터미널, macOS · Linux는 `sudo`로 실행하라고 안내합니다.
- README와 소개 페이지에 확장 설치 뒤 터미널에서 Slidev를 직접 설치하라는 안내를 넣었습니다.

## [0.8.8] - 2026-11-01

### 변경
- 확장 패키지에서 개발용 설정 폴더(`.claude/`)를 뺐습니다. 확장의 기능과 설정은 0.8.7과 같습니다.

## [0.8.7] - 2026-11-01

### 변경
- Marketplace 배포 방식만 바꿨습니다. 확장의 기능과 설정은 0.8.6과 같습니다.

## [0.8.6] - 2026-10-29

### 수정
- **HTML 빌드(Build with Slidev)가 `hossam` 테마 덱에서 `Cannot find module '@shikijs/langs/python'`으로 실패하던 문제를 고쳤습니다.** 테마는 프롬프트 상자의 python 코드를 칠하려고 Slidev에 든 문법 파일을 찾는데, 확장의 빌더(`build.js`)로 띄우면 확장 폴더에서 찾다가 실패했습니다. 이제 빌더가 쓰는 `@slidev/cli` 패키지 폴더를 환경 변수 `SLIDEV_CLI_PATH`로 넘기고, 테마는 그 경로에서 먼저 찾습니다(테마 쪽 수정은 slidev-themes 저장소. 테마를 `git pull`해야 적용됩니다).

## [0.8.5] - 2026-10-29

### 변경
- **서버가 이미 떠 있는 md 파일에서 다시 Open with Slidev를 실행하면 브라우저에 슬라이드를 새로 띄웁니다.** `openWithSlidev.previewIn`이 `browser`(기본)일 때 해당합니다. 전에는 터미널만 보여 줘서 브라우저 탭을 닫은 뒤에는 아무 일도 일어나지 않는 것처럼 보였습니다. `vscode`일 때는 지금처럼 Simple Browser를 다시 엽니다. `openWithSlidev.onRerun`이 `focus`(기본)일 때의 동작이며, `restart`는 그대로입니다.

### 수정
- **업데이트 직후 처음 실행할 때 "openWithSlidev.slidevPath은(는) 등록된 구성이 아니므로 사용자 설정에 쓸 수 없습니다" 오류로 Slidev가 뜨지 않던 문제를 고쳤습니다.** 창을 다시 불러오기 전에는 새 설정이 아직 등록되지 않아 경로 기록이 실패할 수 있습니다. 이제 기록에 실패해도 찾은 전역 Slidev로 그대로 실행하고, 출력 창에 한 줄만 남깁니다. 경로는 다음 실행 때 다시 찾아 기록합니다.

## [0.8.4] - 2026-10-28

### 추가
- **md 파일 여러 개를 한 번에 빌드·내보내기합니다.** 탐색기에서 md를 여러 개 선택해 **Build with Slidev** 하위 메뉴(HTML · PDF · PPTX · PNG · Markdown · Teacher Mode)를 실행하면 선택한 파일을 차례로 처리합니다. 진행 알림에 `(2/5)`처럼 순서가 보이고, 끝나면 완료·실패 개수를 한 번에 알립니다. 하나를 취소하면 남은 파일은 하지 않습니다.

## [0.8.3] - 2026-10-28

### 변경
- **서버를 한 번에 하나만 띄웁니다.** 다른 md 파일에서 **Open with Slidev**를 실행하면 이전에 띄운 서버(터미널)를 끄고 새 파일로 다시 띄웁니다. 포트가 비기를 잠깐 기다려 같은 번호를 이어받습니다. 같은 파일을 다시 열 때는 지금처럼 `openWithSlidev.onRerun`(`focus` · `restart`)을 따릅니다. Slidev나 테마를 내려받는 동안 다른 파일을 열면 마지막에 연 파일만 뜹니다.
- 서버가 뜨기를 기다리는 동안 그 터미널이 닫히면(직접 닫거나 다른 파일을 열어 꺼짐) 알림이 5분을 기다리지 않고 바로 끝납니다.

## [0.8.2] - 2026-10-28

### 변경
- **Slidev를 저장소마다 설치하지 않고 전역 Slidev를 씁니다.** 프로젝트에 `node_modules/@slidev/cli`가 있으면 지금처럼 그것을 쓰고, 없으면 전역(`npm install -g`)에 설치된 Slidev로 실행·빌드합니다. 전역에도 없으면 처음 한 번 VS Code 터미널에서 `npm install -g @slidev/cli @slidev/theme-default`를 실행합니다(환경에 따라 sudo 비밀번호를 물을 수 있어 터미널에서 돌립니다). 저장소에 `package.json`·`node_modules`를 만들거나 `.gitignore`를 고치지 않습니다.
- 새 설정 **`openWithSlidev.slidevPath`**(기본 `""`, 사용자 설정·기기별): 전역 Slidev의 `@slidev/cli` 패키지 폴더. 처음 실행 때 자동으로 찾아(`npm root -g` → PATH의 `slidev`) 기록하고, 설치했을 때도 기록합니다. 미리 적어 둘 수 있습니다.
- **`openWithSlidev.command` 기본값이 `npx slidev "${file}"`에서 `node "${slidev}" "${file}"`로 바뀌었습니다.** `${slidev}`는 쓸 Slidev 실행 파일(프로젝트 또는 전역의 `bin/slidev.mjs`)로 바뀌어 PATH에 기대지 않습니다. 설정에 옛 기본값이 그대로 적혀 있으면 기본값으로 봅니다. 직접 바꾼 명령(`pnpm exec slidev "${file}"` 등)은 지금처럼 그대로 씁니다.
- **Build with Slidev**(HTML · PDF · PPTX · PNG · Markdown · Teacher Mode)도 같은 Slidev로 빌드합니다. 내보내기에 필요한 `playwright-chromium`은 프로젝트에 없으면 전역에서 찾고, 그것도 없으면 터미널에서 `npm install -g playwright-chromium`으로 전역에 설치합니다(전에는 프로젝트 `devDependencies`에 설치했습니다). 전역 하나로 모든 프로젝트에서 씁니다.

## [0.8.1] - 2026-10-28

### 변경
- **빌드·내보내기(HTML·PDF·PPTX·PNG·Markdown·Teacher Mode)를 할 때 출력 창 Open with Slidev가 자동으로 열리지 않습니다.** 상태는 전부터 있던 우측 하단 진행 알림(경과 시간·취소)으로 보여 줍니다. 빌드 로그는 출력 창에 그대로 쌓이고, **빌드가 실패했을 때만** 출력 창이 자동으로 열려 원인을 보여 줍니다. (처음 한 번 Slidev·Playwright·qpdf를 내려받는 설치 과정은 그대로 출력 창에 진행 상황이 보입니다.)

## [0.8.0] - 2026-10-28

### 추가
- **Teacher Mode (설정 `openWithSlidev.teacherMode`, 기본 꺼짐).** 켜면 **Build with Slidev** 하위 메뉴 끝에 구분선과 함께 **hossam build**·**jussam build**가 생깁니다(편집기 본문·편집기 탭·탐색기 메뉴 모두). 두 메뉴는 원본 md를 그대로 두고, 강사명 자리(`{teacher}` 또는 상대 강사 이름)를 해당 강사 이름으로 바꾼 복사본으로 빌드해 HTML 한 파일과 **비밀번호가 걸린 PDF**를 만듭니다. 결과는 `slides.hossam.html`·`slides.hossam.pdf`(jussam은 `slides.jussam.*`)처럼 선생님별로 따로 나와 서로 덮지 않습니다. hossam은 **이광호**, jussam은 **주영아**로 치환합니다.
- PDF 비밀번호는 Slidev가 직접 걸지 못해, 내보낸 PDF를 qpdf로 AES-256 암호화합니다. 처음 한 번 `@neslinesli93/qpdf-wasm`를 익스텐션 전역 저장소(`globalStorage/leekh.open-with-slidev/tools`)에 내려받습니다(시스템에 qpdf를 따로 깔 필요 없음). 비밀번호를 거는 데 실패하면 암호화되지 않은 PDF를 남기지 않습니다.

## [0.7.0] - 2026-10-27

### 추가
- **Build with Slidev가 하위 메뉴가 되어 여러 형식으로 내보냅니다.** HTML(기존과 같은 한 파일) · PDF(`slides.pdf`) · PowerPoint(`slides.pptx`) · PNG(`slides-png/` 폴더) · Markdown(`slides-md/slides.md`와 슬라이드 PNG) 중에서 고릅니다. 편집기 본문 · 편집기 탭 · 탐색기 메뉴에 있고, 명령 팔레트에서는 `Build with Slidev: PDF (.pdf)`처럼 형식마다 명령이 있습니다.
- PDF · PPTX · PNG · Markdown은 Slidev의 `slidev export`로 만듭니다. 프로젝트에 `playwright-chromium`이 없으면 처음 한 번 루트에 `devDependencies`로 설치하고 Chromium도 받습니다. 진행 상황은 알림과 출력 창 **Open with Slidev**에 보이고 취소할 수 있습니다.

### 변경
- HTML 빌드 명령의 팔레트 이름이 `Slidev: Build with Slidev`에서 `Build with Slidev: HTML (.html, 서버 없이 열리는 한 파일)`로 바뀌었습니다.

## [0.6.1] - 2026-10-27

### 수정
- **Build with Slidev**로 만든 HTML을 열 때 브라우저 콘솔에 뜨던 `Failed to patch FloatingVue` 경고가 나오지 않습니다. Slidev 53이 쓰는 코드 타입 힌트 플러그인이 floating-vue 5.4와 맞지 않아 모든 페이지에서 내던 경고로, 슬라이드 동작에는 영향이 없었습니다.

## [0.6.0] - 2026-10-27

### 추가
- **우클릭 메뉴 Build with Slidev**: md 파일 옆에 같은 이름의 HTML 파일 하나(`slides.md` → `slides.html`)를 만듭니다. JS · CSS · 테마 · md 기준 상대 경로 이미지가 모두 들어가 서버 없이 더블클릭으로 열리고, 클릭 애니메이션과 발표자 모드(`#/presenter/1`)도 됩니다. 편집기 본문 · 편집기 탭 · 탐색기 메뉴와 명령 팔레트(`Slidev: Build with Slidev`)에 있습니다. 빌드 중에는 알림에 경과 시간이, 출력 창 **Open with Slidev**에 빌드 출력이 보이고 취소할 수 있습니다. `public/` 폴더의 파일은 들어가지 않아 끝난 뒤 알려 줍니다. 같은 이름의 HTML이 Slidev로 만든 파일이 아니면 덮어쓰기 전에 묻습니다.

## [0.5.3] - 2026-10-26

### 변경
- **터미널 출력을 정리했습니다.** 긴 `echo …; npx …` 명령줄과 한글 안내 대신, 확장에 든 실행기(`launch.js`)가 파일 · 루트 · 포트 · 테마 · 미리보기 위치 · 실행 명령을 색이 입혀진 영어 배너로 보여 주고 같은 터미널에서 Slidev를 띄웁니다. Slidev의 출력과 단축키는 그대로이고, 종료 코드도 그대로 전달됩니다. `NO_COLOR`가 설정돼 있거나 터미널이 아니면 색을 쓰지 않습니다.

## [0.5.2] - 2026-10-26

### 변경
- **프로젝트에 Slidev가 없으면 처음 한 번 그 프로젝트 폴더에 설치하고, 그 안의 Slidev로 띄웁니다.** 0.5.1의 전역 `slidev` 탐색과 설치 안내는 뺐습니다(전역 설치는 시작이 느렸습니다). 루트(워크스페이스 폴더, 없으면 md 파일 폴더)에 `@slidev/cli`와 기본 테마를 `devDependencies`로 넣고, `package.json`이 없으면 만들며, git 저장소인데 `.gitignore`에 `node_modules`가 없으면 한 줄 보탭니다. `package.json`에 `@slidev/cli`만 적혀 있고 `node_modules`가 없으면 `npm install`로 채웁니다. 설치 중에는 알림에 경과 시간과 받은 패키지 수가, 출력 창 **Open with Slidev**에 npm 출력이 보이고, 취소와 **다시 시도**가 됩니다. 다음부터는 바로 뜹니다.

## [0.5.1] - 2026-10-26

### 변경
- **프로젝트에 Slidev가 없으면 전역 설치된 `slidev`로 실행합니다.** PATH에서 자동으로 찾으며 설정이 필요 없습니다. 전역에 기본 테마가 없으면 한 번 안내합니다.
- **확장이 Slidev를 대신 내려받지 않습니다.** 전에는 터미널에서 `npx -p @slidev/cli …`로 매번 임시 설치했는데, 윈도우에서 너무 오래 걸리고 중간에 깨져 끝내 뜨지 않는 일이 있었습니다. 이제 프로젝트에도 전역에도 Slidev가 없으면 설치 명령 `npm install -g @slidev/cli @slidev/theme-default`를 안내하고 멈춥니다. 알림의 **터미널에서 설치**는 그 명령을 터미널에 넣어 주고, **명령 복사**는 클립보드에 복사합니다. 한 번 설치하면 이후 실행은 바로 뜹니다.
- 내장 테마를 내려받을 때 알림에 경과 시간과 받은 패키지 수가, 출력 창 **Open with Slidev**에 npm 출력이 보이고, 알림에서 취소할 수 있습니다. 테마 캐시의 npm 설정에 재시도(`fetch-retries=5`)와 넉넉한 시간(`fetch-timeout=600000`)을 두어 느린 회선에서 덜 끊깁니다.
- 확장 자동 업데이트(VS Code 설정 `extensions.autoUpdate`)가 꺼져 있으면 확장이 처음 켜질 때 한 번만 켜기를 권하는 알림을 띄웁니다. **켜기**를 누르면 설정이 켜집니다.

### 수정
- 같은 파일의 서버가 아직 시작 중일 때 다시 열면 터미널을 닫고 처음부터 시작하지 않고, 그 터미널을 보여 줍니다.
- 서버 응답 대기 시간을 3분에서 5분으로 늘렸습니다.

## [0.5.0] - 2026-10-26

### 변경
- **프런트매터의 `theme`가 경로면(`theme: ./slidev-themes/hossam`) 그 폴더를 그대로 씁니다.** 강의 · 발표용 hossam 테마는 [slidev-themes](https://github.com/leekh4232/slidev-themes) 저장소를 받아 이렇게 적습니다. 테마 폴더를 고치면 다시 열 때 바로 반영됩니다.
- `openWithSlidev.defaultTheme` 기본값이 `jussam`에서 `""`(지정 안 함, Slidev 기본 동작)으로 바뀌었습니다.
- 프런트매터에 `theme: hossam`이나 `theme: jussam`처럼 이름만 적으면, 저장소를 받아 경로로 적으라는 안내를 띄웁니다.

### 제거
- 내장 목록에서 jussam · hossam을 뺐습니다(34종 → 32종). 확장이 GitHub 테마 저장소를 내려받아 캐시(`themes/repo`)에 두던 동작도 없앴습니다.

## [0.4.0] - 2026-10-26

### 변경
- **전용 테마 jussam · hossam을 테마 저장소 [slidev-themes](https://github.com/leekh4232/slidev-themes)에서 받습니다.** 처음 쓸 때 저장소를 내려받아 캐시(`globalStorage/…/themes/repo`)에 두고, VS Code를 켠 뒤 처음 실행할 때 새 커밋이 있으면 갱신합니다. 인터넷에 연결되지 않으면 받아 둔 것을 씁니다. 테마를 고쳐도 확장을 다시 배포할 필요가 없습니다.
- **Slidev: 내장 테마 미리 내려받기** 명령에 jussam · hossam도 나옵니다. 고르면 저장소의 최신 테마로 다시 받습니다.
- 소개 페이지 https://open-with-slidev.hossam.kr 를 열었습니다(다크 테마). 테마 매뉴얼과 예제 덱은 테마 사이트 https://slidev-themes.hossam.kr 로 옮겼습니다.
- 확장 패키지가 테마 파일만큼 작아졌습니다.

## 0.3.2
- 같은 파일을 다시 열 때 서버가 실제로 응답하는지 확인: 이전 실행이 실패해 터미널만 남아 있으면 그 터미널을 닫고 새로 띄운다 (재가동이 막히던 문제)
- 내장 테마(hossam·jussam) 준비에 실패하면 실행을 멈추고 안내한다 (전에는 그대로 띄워 Slidev 가 npm 에서 테마를 못 찾아 404 로 죽었다)
- 패키지에서 *.nb.md 제외

## 0.3.1
- 테마 매뉴얼(jussam·hossam 사용법, 컴포넌트 프롭, 예제 코드, 화면)을 docs/ 에 추가하고 GitHub Pages 로 게시. README 에 URL 정리
- 예제 덱 docs/examples/jussam-example.md(가상 수치)·hossam-example.md. 강의 덱 샘플은 저장소에서 제거
- VSIX 에서 docs/ 제외

## 0.3.0
- 동봉 테마 jussam 추가(특강·발표용 다크 테마: 메시 그라디언트 표지, 파트별 시그니처 색, 카드·스탯·차트 상자)하고 기본 테마로 지정. 내장 테마 34종
- jussam 컴포넌트 22종(Grid·Card·Stat·Kicker·Agenda/NumList·BeforeAfter·Timeline·Gauge·Slope·Funnel·Branch·HBar·Meter·Bars·Mul·Formula 등): md 에 HTML 없이 태그만으로 구성
- 샘플 덱 samples/itwill-lecture.md (2026-07-27 아이티윌 특강, jussam 테마·컴포넌트 사용 예)
- 탐색기 우클릭 메뉴를 마크다운 언어로도 판정(resourceLangId), 명령 팔레트에서 md 편집기 없이 실행하면 워크스페이스의 md 파일을 골라 연다
- 서버가 뜨기 전에 Slidev 명령이 끝나면 3분을 기다리지 않고 종료 코드와 원인 힌트를 바로 알림(셸 통합 터미널). 프런트매터 테마가 프로젝트에도 내장 목록에도 없으면 실행 전에 경고
- 마켓플레이스 아이콘(icon.png)과 검정 배너 추가
- 빈 포트 검사가 IPv6(::1)도 보도록 수정: Slidev 가 [::1] 에 묶여 있어도 다음 포트로 넘어간다 (전에는 두 번째 덱이 같은 포트를 받아 첫 덱 서버를 자기 것으로 착각)

## 0.2.1
- 포트가 사용 중이면 1씩 올려 최대 3회 재시도, 모두 막혀 있으면 안내
- 터미널에 진행 과정(파일·루트·포트·테마) 출력, 서버가 뜰 때까지 경과 시간이 보이는 로딩 알림(취소 가능), 대기 한도 3분

## 0.2.0
- 설정 10개 추가: previewIn(VS Code Simple Browser 미리보기), command, extraArgs, onRerun(restart), port(빈 포트 자동 탐색), projectRoot, defaultTheme(프런트매터에 theme 가 없을 때 기본 테마), openPresenter, filePatterns, stopOnClose
- 서버가 응답할 때까지 기다린 뒤 미리보기·발표자 모드를 연다
- 프로젝트에 Slidev 가 없어도 동작: npx 가 @slidev/cli 와 기본 테마를 내려받아 실행
- 동봉 테마 hossam(파이썬 기초 과정 테마)을 드롭다운 첫 항목이자 기본값으로 추가
- 내장 테마 32종(공식 갤러리 28 + 추천 4): 프런트매터 `theme: 이름` 또는 defaultTheme 드롭다운으로 사용, 처음 쓸 때 캐시에 내려받음. defaultThemePath(직접 지정)와 '내장 테마 미리 내려받기' 명령 추가

## 0.1.0
- 첫 공개: 마크다운 편집기·편집기 탭·탐색기 우클릭 메뉴 'Open with Slidev' 로 현재 md 파일을 Slidev 개발 서버로 띄운다.
