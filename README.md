# Hossam Open with Slidev for VSCode

[![Marketplace](https://vsmarketplacebadges.dev/version-short/leekh.open-with-slidev.svg?label=Marketplace&color=0066b8)](https://marketplace.visualstudio.com/items?itemName=leekh.open-with-slidev)
[![Installs](https://vsmarketplacebadges.dev/installs-short/leekh.open-with-slidev.svg?color=0066b8)](https://marketplace.visualstudio.com/items?itemName=leekh.open-with-slidev)
[![Release](https://img.shields.io/github/v/release/leekh4232/hossam-open-with-slidev-for-vscode?label=release&color=7c5cff)](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/releases)
![VS Code ^1.80](https://img.shields.io/badge/VS%20Code-%5E1.80-007ACC)
![Node.js ≥ 18](https://img.shields.io/badge/Node.js-%E2%89%A5%2018-339933)
[![Slidev themes 32](https://img.shields.io/badge/Slidev-themes%2032-2b90b6)](https://sli.dev)
[![License MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)

🌐 **소개 페이지 · [open-with-slidev.hossam.kr](https://open-with-slidev.hossam.kr/)**

| 쓰는 프로그램 | 설치할 것 | 안내 |
|:--|:--|:--|
| VS Code | 확장 `leekh.open-with-slidev` | 이 문서 |
| Claude Code | 플러그인 `open-with-slidev-for-claude` | [플러그인 안내](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/blob/main/plugin/README.md) |
| Codex | 플러그인 `open-with-slidev-for-codex` | [플러그인 안내](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/blob/main/plugin/README.md) |

아래는 VS Code 확장 설명입니다. 두 플러그인은 VS Code 없이 동작합니다. 확장의 AI 에이전트 연결과 플러그인을 함께 켜면 같은 도구가 두 벌 보이므로 한쪽만 쓰세요.

마크다운 파일을 우클릭하고 **Hossam Open with Slidev** 를 누르면 그 파일이 [Slidev](https://sli.dev) 슬라이드로 열립니다. 터미널을 열고, 프로젝트 폴더로 이동하고, 명령을 입력하는 과정이 메뉴 하나로 줄어듭니다. **Present to Tablets** 를 누르면 청중과 발표자가 같은 Wi-Fi의 태블릿으로 접속하고, 발표자가 쪽을 넘기면 청중 화면도 함께 넘어갑니다. **Build with Slidev** 하위 메뉴에서는 슬라이드를 HTML 파일 하나, PDF, PPTX, PNG, Markdown으로 내보냅니다. 같은 빌드를 VS Code 없이 터미널에서 실행하는 명령줄(`cli.js`)도 들어 있습니다. Claude Code · GitHub Copilot · Codex 같은 **AI 에이전트**는 이 기능들을 도구로 불러 슬라이드를 만들고 미리보기까지 띄웁니다.

## AI로 쓰기

Claude Code, GitHub Copilot, Codex에 말로 요청하면 AI가 슬라이드를 쓰고, 미리보기를 띄우고, 파일로 내보냅니다. 실행 명령을 찾고 오류를 읽는 일을 Hossam Open with Slidev for VSCode가 대신해 AI 사용량도 줄어듭니다.

- "이 내용으로 슬라이드를 만들어서 열어 줘"
- "쪽마다 이미지로 뽑아서 잘린 곳을 고쳐 줘"
- "lecture.md를 PDF로 내보내 줘. 비밀번호는 1234로"

### AI와 소통하는 방식

- **MCP**: AI 프로그램에 도구를 알려 주는 표준 방식입니다. AI가 도구 다섯 개(열기, 목록, 중지, 내보내기, 테마) 가운데 필요한 것을 부르면, Hossam Open with Slidev for VSCode가 Slidev를 실행하고 미리보기 주소나 파일 경로를 돌려줍니다.
- **명령줄**: 터미널 명령을 실행할 수 있는 AI는 확장에 든 `cli.js`로 파일을 내보낼 수도 있습니다. 미리보기는 MCP로만 띄웁니다.

| AI 프로그램 | 연결 |
|:--|:--|
| GitHub Copilot | VS Code 확장을 설치하면 자동으로 연결됨 (VS Code 1.101 이상) |
| Claude Code · Codex | VS Code 확장에서 한 번 연결하거나, VS Code 없이 [플러그인](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/blob/main/plugin/README.md)을 설치함 |

자세한 방법은 [AI 에이전트](#ai-에이전트)와 [명령줄로 빌드](#명령줄로-빌드)에 있습니다.

### AI 사용량 비교

**실제로 측정한 값이 아니라 Claude Code가 추정한 값입니다. 작업과 모델, 대화 길이에 따라 달라집니다.**

| 작업 | AI에게 직접 시킬 때 | Hossam Open with Slidev를 쓰게 할 때 | 예상 감소율 |
|:--|:--|:--|:--|
| 열기 · 내보내기 · 중지 | 실행 명령을 여러 번 시도하고 오류 로그를 읽으며 고침 | 도구를 두세 번 부르고 결과만 확인함 | 60~80% |
| 내용 작성까지 포함한 전체 작업 | 내용을 쓰고 실행과 오류 해결까지 맡음 | 내용은 똑같이 쓰고 실행과 내보내기만 도구에 맡김 | 10~25% |
| Claude Code 패널 버튼으로 직접 조작 | 열기 · 중지 · 내보내기를 AI에게 부탁함 | 사용자가 버튼을 누르고 AI는 쓰지 않음 | 100% |
| 기본 테마로 한 번 열기만 할 때 | 명령 한 번으로 열림 | 도구 한 번으로 열림 | 거의 줄지 않음 |

감소율은 그 작업을 하며 AI가 새로 읽고 쓰는 토큰(AI가 글을 나눠 세는 단위)을 기준으로 합니다. 요금이나 구독 한도가 같은 비율로 줄어든다는 뜻은 아닙니다.

## 할 수 있는 것

- **우클릭 한 번으로 실행**: 편집기 본문, 편집기 탭, 탐색기의 `.md` 파일 어디서든 메뉴가 보입니다.
- **Slidev 자동 탐색**: Slidev가 설치된 프로젝트가 md 파일 위쪽에 있으면 그 Slidev로, 없으면 전역(`npm -g`) Slidev로 실행하고 그 경로를 설정에 기록합니다. 전역에도 없으면 터미널에서 직접 설치할 명령을 알림으로 안내합니다. 저장소마다 `node_modules`를 만들지 않습니다.
- **여러 덱을 동시에**: md 파일마다 포트를 하나씩 써서(3030, 3031, 3032 …) 여러 슬라이드를 함께 띄워 놓고 만듭니다. 같은 파일을 다시 열면 이미 띄운 서버를 보여 줍니다. 다른 프로그램이 쓰는 포트는 건너뜁니다.
- **진행 상황 표시**: 터미널에 파일·루트·포트·테마·실행 명령을 색이 입혀진 영어 배너로 보여 주고, 서버가 뜰 때까지 경과 시간이 보이는 알림을 띄웁니다(취소 가능).
- **미리보기 위치 선택**: 외부 브라우저 또는 VS Code 안 Simple Browser 탭(편집기 옆) 중 고를 수 있습니다.
- **내장 테마 32종**: 공식 갤러리 테마 28종과 추천 테마 4종을 이름만으로 씁니다. 프로젝트에 설치돼 있지 않아도 처음 쓸 때 npm에서 내려받아 캐시에 두고, 프런트매터에 `theme`가 없는 파일에는 설정에서 고른 기본 테마를 적용합니다.
- **폴더 테마**: 프런트매터에 `theme: ./slidev-themes/hossam`처럼 경로를 적으면 그 폴더를 그대로 씁니다. 테마를 고치면 다시 열 때 바로 반영됩니다.
- **발표자 모드**: 원하면 `/presenter` 화면도 함께 엽니다.
- **태블릿 발표**: 같은 Wi-Fi의 태블릿으로 청중은 슬라이드를, 발표자는 발표자 화면을 엽니다. 발표자가 쪽을 넘기면 청중 화면도 같은 쪽으로 넘어갑니다. 접속 주소는 QR 코드로 보여 주고, 발표자 화면에는 비밀번호가 걸립니다.
- **HTML 파일 하나로 빌드**: md 옆에 같은 이름의 `.html` 하나를 만듭니다. 서버 없이 더블클릭으로 열리고, 메일이나 메신저로 그 파일만 보내면 됩니다. 탐색기에서 md를 여러 개 선택하면 차례로 모두 만듭니다.
- **PDF · PPTX · PNG · Markdown으로 내보내기**: 같은 하위 메뉴에서 고릅니다. Playwright(Chromium)가 필요하며, 없으면 직접 설치할 명령을 알림으로 안내합니다.
- **비밀번호가 걸린 PDF**: 하위 메뉴의 `PDF (.pdf, 비밀번호 설정)`을 고르면 비밀번호를 입력받아 PDF를 암호화합니다. 설정에 기본 비밀번호를 적어 두면 묻지 않고 그 값을 씁니다.
- **HTML과 PDF 일괄 빌드**: 메뉴 하나로 HTML 한 파일과 PDF를 함께 만듭니다. PDF에 비밀번호를 거는 메뉴도 따로 있습니다.
- **명령줄 빌드**: VS Code를 띄우지 않고 터미널에서 같은 빌드를 실행합니다. 스크립트나 AI 에이전트에게 맡길 때 씁니다.
- **터미널에서 실행**: 서버는 `Slidev: 파일명` 터미널에서 돌고, 같은 파일을 다시 열면 그 터미널을 보여 주고 슬라이드를 브라우저(또는 Simple Browser)에 다시 띄우거나(기본) 서버를 다시 띄웁니다.

## 준비물

Node.js 18 이상(최신 Slidev는 22.12 이상)과 전역 Slidev가 필요합니다. **확장을 설치한 뒤 터미널에서 Slidev를 직접 한 번 설치하세요.**

```sh
npm install -g @slidev/cli @slidev/theme-default
```

- 권한 오류(`EACCES`, `EPERM`)가 나면 Windows는 관리자 권한으로 연 터미널에서, macOS · Linux는 앞에 `sudo`를 붙여 실행합니다.
- Slidev가 설치된 프로젝트에서만 쓴다면 전역 설치는 필요 없습니다.
- PDF · PPTX · PNG · Markdown으로 내보내려면 `npm install -g playwright-chromium`도 한 번 실행합니다(Chromium을 함께 받아 수백 MB). HTML 빌드와 슬라이드 실행에는 필요 없습니다.

Slidev는 이렇게 찾습니다.


- Slidev가 설치된 프로젝트(`node_modules/@slidev/cli`)가 md 파일 위쪽에 있으면 그 Slidev로 실행합니다. 버전을 고정한 저장소를 그대로 존중합니다.
- 없으면 전역 Slidev(`npm install -g`로 설치한 `@slidev/cli`)로 실행합니다. 설정 `openWithSlidev.slidevPath`에 적힌 경로 → `npm root -g` → PATH의 `slidev` 순으로 찾고, 찾은 `@slidev/cli` 패키지 폴더를 그 설정에 기록해 다음부터는 바로 씁니다. 미리 적어 둘 수도 있습니다.
- 전역에도 없으면 확장은 설치하지 않고, 위 명령을 터미널에서 직접 실행하라는 알림을 띄웁니다. 알림의 **터미널 열기**는 새 터미널에 명령을 입력만 해 두고(Enter로 실행), **명령 복사**는 클립보드에 복사합니다. 설치가 끝나면 **설치 확인**을 누르면 다시 찾아 경로를 기록하고 바로 띄웁니다. 확장이 저장소에 `package.json`이나 패키지를 설치하지는 않습니다.
- 프런트매터의 `theme: ./내테마`처럼 폴더로 가리키는 테마는 그대로 되고, npm 테마 패키지는 Slidev가 터미널에서 설치 여부를 묻습니다.
- `openWithSlidev.command`를 바꾸면(예: `pnpm exec slidev "${file}"`) 그 명령을 그대로 씁니다.

## 사용법

1. 슬라이드 md 파일을 엽니다.
2. 편집기 안에서 우클릭 → **Hossam Open with Slidev**. 탐색기에서 파일을 우클릭해도 됩니다.
3. 저장하지 않은 내용이 있으면 먼저 저장하고, 터미널에서 서버가 뜬 뒤 브라우저(또는 Simple Browser 탭)에 슬라이드가 열립니다.

명령 팔레트(`Cmd/Ctrl+Shift+P`)에서 `Hossam Open with Slidev`로도 실행할 수 있습니다. md 편집기가 열려 있지 않으면 워크스페이스의 md 파일 목록이 떠서 고를 수 있습니다.

다른 md를 열면 다음 빈 포트에 서버가 하나 더 뜨고, 먼저 띄운 슬라이드는 그대로 남습니다. 터미널 이름에 파일 이름과 포트가 보입니다(`Slidev: slides.md :3030`). 서버를 끄려면 해당 터미널에서 `Ctrl+C`를 누르거나 터미널을 닫습니다. md 편집기 탭을 닫으면 그 파일의 서버도 함께 꺼집니다. 편집기를 닫고 브라우저만 보며 발표하려면 `openWithSlidev.stopOnClose`를 끕니다.

### 태블릿 발표

청중과 발표자가 각자 태블릿으로 슬라이드를 보고, 발표자가 넘기는 대로 청중 화면이 따라가게 합니다.

1. md 파일을 우클릭 → **Present to Tablets**. 명령 팔레트의 `Hossam Open with Slidev for VSCode: Present to Tablets`도 같습니다.
2. 서버가 뜨면 VS Code 안에 **태블릿 발표** 패널이 열리고, 청중용과 발표자용 접속 주소를 QR 코드로 보여 줍니다.
3. 청중은 청중용 QR 코드로 슬라이드를 엽니다. 발표자는 발표자용 QR 코드로 발표자 화면(노트 · 다음 쪽 · 타이머)을 엽니다.
4. 발표자가 발표자 화면에서 쪽을 넘기면 청중의 모든 화면이 같은 쪽 · 같은 클릭 단계로 넘어갑니다.

- 태블릿과 이 컴퓨터가 같은 Wi-Fi에 있어야 합니다. 처음 실행할 때 운영체제가 `node`의 들어오는 연결을 허용할지 물으면 허용합니다.
- 청중 화면은 쪽을 받기만 합니다. 청중이 자기 태블릿에서 넘겨도 발표자와 다른 청중의 화면은 움직이지 않습니다.
- 발표자 화면은 비밀번호를 아는 사람만 엽니다. 발표자용 QR 코드에 비밀번호가 들어 있어 따로 입력하지 않아도 됩니다. 비밀번호는 실행할 때마다 새로 만들고, `openWithSlidev.presenterPassword`에 적어 두면 그 값을 씁니다. 발표자용 QR 코드는 청중에게 보여 주지 않습니다.
- 서버는 Slidev의 `--remote <비밀번호>`로 띄웁니다. 일반 **Hossam Open with Slidev**로 띄운 서버가 돌고 있으면 끄고 다시 띄웁니다.
- 발표를 끝내려면 `Slidev: 파일명` 터미널을 닫습니다.

### 빌드 · 내보내기

우클릭 → **Build with Slidev** 하위 메뉴에서 형식을 고릅니다. 명령 팔레트에서 `Hossam Open with Slidev for VSCode: PDF (.pdf)`처럼 `Hossam Open with Slidev for VSCode:`로 시작하는 명령으로도 실행합니다.

탐색기에서 md 파일을 여러 개 선택하고 실행하면 선택한 파일을 차례로 처리합니다. 진행 알림에 `(2/5)`처럼 순서가 보이고, 끝나면 완료·실패 개수를 한 번에 알립니다. 하나를 취소하면 남은 파일은 하지 않습니다.

| 메뉴 | 결과 (`slides.md` 기준) |
|:--|:--|
| HTML | `slides.html` 한 파일. 서버 없이 더블클릭으로 열림 |
| PDF | `slides.pdf` |
| PDF (비밀번호 설정) | `slides.pdf`. 열 때 비밀번호를 물어보는 암호화된 PDF |
| PowerPoint | `slides.pptx`. 슬라이드마다 이미지 한 장(클릭 단계별로 나뉨), 발표자 노트 포함 |
| PNG | `slides-png/` 폴더에 슬라이드별 PNG |
| Markdown | `slides-md/slides.md`와 같은 폴더의 슬라이드별 PNG. 발표자 노트는 본문으로 들어감 |
| HTML + PDF 일괄 빌드 | `slides.html`과 `slides.pdf` |
| HTML + PDF(비밀번호 설정) 일괄 빌드 | `slides.html`과 암호화된 `slides.pdf` |

#### HTML

- **파일 하나에 모두 들어갑니다.** JS · CSS · 테마 · md 기준 상대 경로로 넣은 이미지(`![](./img/a.png)`)가 HTML 안에 들어가, 그 파일만 있으면 더블클릭으로 열립니다. 클릭 애니메이션과 발표자 모드(주소 끝 `#/presenter/1`)도 됩니다.
- **`public/` 폴더의 파일은 들어가지 않습니다.** `/pic.png`처럼 `public/`을 가리킨 이미지는 깨지므로, 빌드 뒤 알림으로 알려 주고 어떤 파일인지는 출력 창 **Hossam Open with Slidev**의 로그(`SKIPPED …`)에 남습니다. 이미지는 md 기준 상대 경로로 적으세요.
- 글꼴은 Slidev 기본 설정대로 Google Fonts에서 받으므로, 인터넷이 없으면 대체 글꼴로 보입니다.
- 같은 이름의 HTML이 이미 있는데 Slidev로 만든 파일이 아니면 덮어쓰기 전에 묻습니다.
- 빌드하는 동안 우측 하단 알림에 경과 시간이 보이고 거기서 취소할 수 있습니다. 출력 창 **Hossam Open with Slidev**은 자동으로 열리지 않고(빌드 출력은 거기에 쌓이며, 실패했을 때만 자동으로 열립니다) 끝나면 **브라우저로 열기** · **폴더에서 보기** 버튼이 나옵니다.
- **Hossam Open with Slidev**와 같은 Slidev(프로젝트의 `@slidev/cli`, 없으면 전역)로 빌드하고, 테마도 같은 규칙으로 정합니다.

#### PDF · PPTX · PNG · Markdown

- **Hossam Open with Slidev**와 같은 Slidev(프로젝트의 `@slidev/cli`, 없으면 전역)로 `slidev export --format <형식> --output <결과>`를 실행합니다. 테마도 같은 규칙으로 정합니다. 프런트매터의 `exportFilename`보다 위 표의 이름이 우선합니다.
- **Playwright가 필요합니다.** Slidev는 브라우저로 슬라이드를 찍어 내보내므로 `playwright-chromium`이 필요합니다. 프로젝트에 있으면 그것을, 없으면 전역(`npm -g`)에서 찾습니다. 그것도 없으면 확장은 설치하지 않고, 터미널에서 `npm install -g playwright-chromium`을 직접 실행하라는 알림을 띄웁니다(Chromium도 함께 받아 수백 MB, 수 분 걸릴 수 있음). 알림의 **터미널 열기** · **명령 복사** · **설치 확인**은 Slidev 설치 알림과 같습니다. 전역 하나로 모든 프로젝트에서 씁니다.
- `slides-png/` 폴더는 내보낼 때마다 비우고 다시 만듭니다. PNG가 아닌 파일이 들어 있으면 먼저 묻습니다. PDF · PPTX는 같은 이름 파일을 덮어씁니다.
- 내보내는 동안 우측 하단 알림에 경과 시간이 보이고 거기서 취소할 수 있습니다. 출력 창 **Hossam Open with Slidev**은 자동으로 열리지 않고(Slidev 출력은 거기에 쌓이며, 실패했을 때만 자동으로 열립니다) 끝나면 **열기** · **폴더에서 보기** 버튼이 나옵니다. HTML · PDF 등 서로 다른 형식은 동시에 내보낼 수 있습니다.

#### PDF 비밀번호

**PDF (.pdf, 비밀번호 설정)** 메뉴와 **HTML + PDF(비밀번호 설정) 일괄 빌드** 메뉴는 PDF에 비밀번호를 겁니다.

- **비밀번호 정하기**: 설정 `openWithSlidev.pdfPassword`에 값이 있으면 그 값을 씁니다. 비어 있으면 실행할 때 입력 창이 떠서 비밀번호를 받습니다. 입력 창을 닫으면 아무것도 만들지 않습니다.
- **여러 파일**: md를 여러 개 선택해 실행하면 비밀번호는 처음에 한 번만 정하고 선택한 파일 모두에 씁니다.
- **일반 PDF 메뉴**: `PDF (.pdf)`와 `HTML + PDF 일괄 빌드` 메뉴는 설정에 비밀번호가 있어도 암호화하지 않습니다.
- **암호화 방식**: Slidev는 PDF에 비밀번호를 걸지 못해, 내보낸 PDF를 [qpdf](https://github.com/qpdf/qpdf)로 AES-256 암호화합니다. 처음 한 번 `@neslinesli93/qpdf-wasm`를 전역 저장소(`globalStorage/leekh.open-with-slidev/tools`)에 내려받습니다(시스템에 qpdf를 깔 필요 없음). 비밀번호를 거는 데 실패하면 암호화되지 않은 PDF를 남기지 않습니다.
- 설정에 적은 비밀번호는 `settings.json`에 평문으로 저장됩니다.

#### 일괄 빌드

하위 메뉴 끝의 **HTML + PDF 일괄 빌드**와 **HTML + PDF(비밀번호 설정) 일괄 빌드**는 HTML 한 파일과 PDF를 차례로 만듭니다.

- **결과**: 위 [HTML](#html) · PDF 메뉴를 따로 실행한 것과 같은 `slides.html`과 `slides.pdf`입니다. 같은 이름 파일은 덮어씁니다.
- **순서**: HTML을 먼저 만들고 PDF를 만듭니다. HTML 빌드가 실패하거나 취소되면 PDF는 만들지 않습니다.
- **비밀번호**: 비밀번호 설정 메뉴는 위 [PDF 비밀번호](#pdf-비밀번호)와 같은 방식으로 비밀번호를 정해 PDF만 암호화합니다. HTML에는 비밀번호가 걸리지 않습니다.
- 끝나면 알림이 한 번 뜨고 **폴더에서 보기** 버튼이 나옵니다.

#### 링크로 빌드

스크립트나 AI 에이전트처럼 VS Code 밖에서 빌드를 시작할 때는 링크를 엽니다. VS Code 창이 열려 있어야 합니다.

```sh
open "vscode://leekh.open-with-slidev/build?file=/절대/경로/slides.md&password=1234"           # macOS
start "" "vscode://leekh.open-with-slidev/build?file=C:/절대/경로/slides.md&password=1234"      # Windows
```

| 쿼리 | 하는 일 |
|:--|:--|
| `file` | 빌드할 md의 절대 경로. 여러 번 쓰면 차례로 빌드. 경로의 한글 · 공백은 URL 인코딩 |
| `format` | `html` · `pdf` · `all`. 기본값 `all`(일괄 빌드와 같음) |
| `password` | `password=<비밀번호>`는 PDF를 그 비밀번호로 암호화. 값 없이 `password`만 쓰면 [PDF 비밀번호](#pdf-비밀번호)와 같이 정함. 특수문자는 URL 인코딩 |

외부 웹 페이지도 이 링크를 열 수 있으므로, VS Code에 열린 작업 폴더 안의 `.md`만 빌드하고 그 밖의 경로는 오류 알림을 띄웁니다.

#### 명령줄로 빌드

VS Code를 띄우지 않고 터미널에서 빌드합니다. 스크립트나 AI 에이전트에게 맡길 때 씁니다. 확장을 설치하면 확장 폴더에 `cli.js`가 함께 들어 있고, Node.js로 실행합니다.

```sh
# macOS · Linux
CLI="$(ls -d ~/.vscode/extensions/leekh.open-with-slidev-*/cli.js | tail -1)"
node "$CLI" build slides.md                            # slides.html + slides.pdf
node "$CLI" build a.md b.md --format pdf --password=1234
```

```powershell
# Windows PowerShell
$cli = (Get-ChildItem "$env:USERPROFILE\.vscode\extensions\leekh.open-with-slidev-*\cli.js" | Select-Object -Last 1).FullName
node $cli build slides.md
```

| 옵션 | 하는 일 |
|:--|:--|
| `--format <형식>` | `html` · `pdf` · `pptx` · `png` · `md` · `all`. 기본값 `all`(일괄 빌드와 같음) |
| `--password=<비밀번호>` | PDF를 그 비밀번호로 암호화. 값 없이 `--password`만 쓰면 `pdfPassword` 설정을 쓰고, 비어 있으면 오류. `--format pdf` · `all`에서만 |
| `--set <이름>=<값>` | 설정 하나를 덮어씀. 이름은 `openWithSlidev.`을 뺀 것. 예: `--set defaultTheme=seriph` |
| `--no-user-settings` | VS Code의 `settings.json`을 읽지 않고 기본값에서 시작 |
| `--force` | Slidev로 만들지 않은 같은 이름의 `.html`, PNG가 아닌 파일이 든 `-png` 폴더도 덮어씀. 없으면 오류로 끝남 |

- 결과 파일의 이름과 위치는 Build with Slidev 메뉴와 같습니다. Slidev(프로젝트 → 전역), 내장 테마 캐시, Playwright도 확장이 쓰는 것을 그대로 씁니다. Slidev나 Playwright가 없으면 설치 명령을 알리고 끝납니다.
- 설정은 VS Code 사용자 `settings.json` → md 위쪽의 가장 가까운 `.vscode/settings.json` → `--set` 순서로 읽고, 뒤의 것이 앞의 것을 덮어씁니다. 그 `.vscode` 폴더가 있는 곳을 작업 폴더로 봅니다.
- 만든 파일의 경로를 표준 출력에 한 줄씩 찍고, 진행 로그는 표준 오류로 냅니다. 하나라도 실패하면 종료 코드 1, 명령을 잘못 쓰면 2로 끝납니다.
- 실패한 파일은 `❌ 파일 이름: 무엇이 실패했는지: 원인` 한 줄로 알리고 다음 파일로 넘어갑니다. 원인은 Slidev · npm이 낸 오류 줄에서 가져오며, 전체 출력은 그 위에 그대로 남습니다. 예: `❌ slides.md: HTML 빌드에 실패했습니다: The theme "slidev-theme-xyz" was not found and cannot prompt for installation`
- `Ctrl+C`로 중단하면 돌던 Slidev를 함께 끝내고 종료 코드 130으로 끝납니다. 비밀번호를 걸기 전의 PDF는 지워서, 암호화되지 않은 PDF가 남지 않습니다.

### AI 에이전트

쓰는 에이전트에 확장의 MCP 서버를 연결합니다. 할 수 있는 일과 사용량 비교는 위 [AI로 쓰기](#ai로-쓰기)에 있습니다.

| 에이전트 | 연결 방법 |
|:--|:--|
| GitHub Copilot (에이전트 모드) | 자동. VS Code 1.101 이상에서 확장을 설치하면 도구 목록에 나타납니다. |
| Claude Code · Codex | 처음 한 번 뜨는 알림에서 **연결**을 누르거나, 명령 팔레트에서 `Hossam Open with Slidev for VSCode: AI 에이전트 연결 (Claude Code · Codex)`을 실행합니다. 각 프로그램의 사용자 설정에 등록되며, 새로 시작하는 대화부터 적용됩니다. |
| 그 밖의 MCP 지원 에이전트 | 명령 `node "<확장 저장소>/mcp.js"`를 MCP 서버로 등록합니다. 확장 저장소는 macOS에서 `~/Library/Application Support/Code/User/globalStorage/leekh.open-with-slidev`, Windows에서 `%APPDATA%\Code\User\globalStorage\leekh.open-with-slidev`입니다. |

에이전트가 쓰는 도구는 다섯 가지입니다.

| 도구 | 하는 일 |
|:--|:--|
| `slidev_open` | md를 미리보기로 띄우고 주소를 돌려줍니다. 이미 떠 있으면 그 주소를 돌려줍니다. 프런트매터의 `theme`를 바꾼 뒤에는 `restart`로 다시 띄웁니다. |
| `slidev_list` | 지금 떠 있는 미리보기의 파일 · 주소 · 포트를 보여 줍니다. `folder`를 주면 그 폴더의 md 파일도 찾습니다. |
| `slidev_stop` | 미리보기 하나를 끕니다. |
| `slidev_build` | HTML · PDF · PPTX · PNG · Markdown으로 내보냅니다. 에이전트는 PNG로 쪽마다 넘침이나 깨짐을 확인합니다. Slidev로 만들지 않은 결과물은 사용자에게 확인한 뒤 `overwrite`로 덮어씁니다. |
| `slidev_themes` | 이름만으로 쓸 수 있는 내장 테마를 보여 줍니다. |

- 미리보기 도구는 VS Code 창이 열려 있어야 합니다. 창이 여럿이면 그 파일이 든 폴더를 연 창에 띄웁니다. `slidev_build`와 `slidev_themes`는 VS Code 없이도 됩니다.
- 확장과 에이전트는 이 컴퓨터 안(`127.0.0.1`)에서만 통신하고, 창마다 새로 만드는 토큰을 아는 요청만 받습니다.
- MCP 서버 이름은 `hossam-open-with-slidev`입니다. 0.15 이하에서 Claude Code나 Codex를 연결했다면 `Hossam Open with Slidev for VSCode: AI 에이전트 연결 (Claude Code · Codex)`을 한 번 실행합니다. 새 이름으로 등록한 뒤 이 확장이 넣은 이전 등록 `open-with-slidev`를 지웁니다. 실행하기 전에도 이전 등록은 그대로 동작합니다.
- 연결을 끊으려면 `claude mcp remove --scope user hossam-open-with-slidev` 또는 `codex mcp remove hossam-open-with-slidev`를 실행합니다.

### 불편한 점 보내기

명령 팔레트에서 `Hossam Open with Slidev for VSCode: 불편한 점 보내기`를 실행하거나, 확장 목록에서 이 확장을 우클릭해 **불편한 점 보내기**를 누릅니다. 제목과 내용을 적어 **전송**을 누르면 [이 저장소의 이슈](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/issues)로 등록됩니다.

- **공개 이슈입니다.** 제목과 내용, 보낸 GitHub 계정은 누구나 볼 수 있으니 비밀번호나 개인 정보는 적지 마세요.
- 처음 보낼 때 브라우저에서 GitHub에 로그인합니다. 화면에 보이는 코드를 입력하고 허용하면 이어서 보냅니다. VS Code에 로그인해 둔 GitHub 계정은 쓰지 않습니다.
- 함께 보내는 정보는 확장 이름과 버전, 운영체제 이름과 버전뿐이며 보내기 전에 화면에 그대로 보입니다.
- 로그인 정보는 VS Code의 비밀 저장소(SecretStorage)에만 보관합니다. **로그아웃**을 누르면 지우고, 앱에 준 허용은 [GitHub 설정](https://github.com/settings/apps/authorizations)에서 해제합니다.
- 보내지 못했거나 화면을 닫아도 쓴 글은 남습니다. 등록됐는지 알 수 없을 때는 자동으로 다시 보내지 않고 이슈 목록을 먼저 확인하도록 안내합니다.

### 빈 폴더에서 시작하기

빈 폴더에 아래 작업 지침을 넣어 두면, AI 에이전트가 테마 고르기부터 설치, 작성, 미리보기, 검수까지 차례로 진행합니다. 테마는 공개 저장소 [slidev-themes](https://github.com/leekh4232/slidev-themes)에서 고르고, 마음에 드는 것이 없으면 새로 만듭니다.

1. 빈 폴더를 만들어 VS Code나 쓰는 에이전트로 엽니다.
2. 아래 내용을 폴더에 저장합니다. 파일 이름은 Claude Code면 `CLAUDE.md`, GitHub Copilot이나 Codex면 `AGENTS.md`입니다.
3. 에이전트에게 "파이썬 딕셔너리를 소개하는 슬라이드를 만들어 줘"처럼 요청합니다.

````md
# 슬라이드 프로젝트 작업 지침

이 폴더에서는 Slidev 슬라이드를 만듭니다. 미리보기와 내보내기는 Hossam Open with Slidev의 도구(`slidev_open`, `slidev_build`)로 하고, 셸에서 `npx slidev`를 실행하지 않습니다.

도구가 보이지 않으면 사용자에게 알립니다. https://open-with-slidev.hossam.kr/#install 을 보고 쓰는 프로그램에 맞게 설치한 뒤 새 대화를 시작하면 됩니다.

## 1. 내용 확인

요청에 주제나 원고가 없으면 먼저 묻습니다. 원고가 있으면 원고에 없는 사실을 지어내지 않습니다.

## 2. 테마 선택

1. `themes/` 안에 `package.json`이 든 테마 폴더가 있으면, 그 테마를 계속 쓸지 먼저 묻습니다.
2. 없으면 https://raw.githubusercontent.com/leekh4232/slidev-themes/main/README.md 를 읽고, 표에 있는 테마를 모두 보여 줍니다. 테마마다 이름, 어울리는 덱, 미리보기 주소를 적습니다.
3. 주제에 어울리는 테마 하나를 추천하고 사용자가 고르게 합니다. 선택지에는 항상 **새로 만들기**를 넣습니다.

사용자가 고르기 전에는 설치하거나 슬라이드를 쓰지 않습니다.

## 3. 테마 설치

저장소가 공개되어 있어 GitHub 로그인이나 SSH 키가 필요 없습니다. 압축 파일을 받아 고른 테마만 `themes/`에 풉니다. `<테마>`를 고른 이름으로 바꿔 프로젝트 폴더에서 한 줄씩 실행합니다. Windows PowerShell에서는 `curl` 대신 `curl.exe`를 씁니다.

```sh
curl -fL -o slidev-themes.tar.gz https://codeload.github.com/leekh4232/slidev-themes/tar.gz/refs/heads/main
mkdir themes
tar -xzf slidev-themes.tar.gz -C themes --strip-components=1 slidev-themes-main/<테마> slidev-themes-main/LICENSE
```

`themes/<테마>/package.json`이 있는지 확인하고 `slidev-themes.tar.gz`를 지웁니다.

### 새로 만들기를 고른 경우

1. 용도, 분위기, 주요 색, 밝은 바탕인지 어두운 바탕인지, 새 테마 이름(영문 소문자)을 묻습니다.
2. 원하는 모습에 가장 가까운 테마를 위 방법으로 받고, 폴더 이름을 `themes/<새 이름>`으로 바꿉니다. `package.json`의 `name`도 `slidev-theme-<새 이름>`으로 고칩니다.
3. `styles/`의 색과 글꼴, `layouts/`의 표지와 본문 모양을 바꿉니다.
4. 표지, 본문, 코드, 표가 한 쪽씩 든 `theme-sample.md`를 만들어 미리보기로 보여 주고, 사용자가 좋다고 할 때까지 고칩니다.

## 4. 슬라이드 작성

1. 먼저 테마의 사용법을 읽습니다. 저장소 테마는 `https://slidev-themes.hossam.kr/<테마>.html`에 있고, 새로 만든 테마는 바탕으로 삼은 테마의 사용법을 봅니다.
2. 프로젝트 폴더에 `slides.md`를 만듭니다. 덱이 여럿이면 덱마다 파일 이름을 다르게 짓습니다.
3. 쪽은 `---`로 나누고, 한 쪽에는 메시지 하나만 담습니다. 내용이 넘치면 글자를 줄이지 않고 쪽을 나눕니다.

```md
---
theme: ./themes/<테마>
title: 발표 제목
layout: cover
---

# 발표 제목

한 줄 소개

---

## 첫 번째 내용
```

## 5. 미리보기와 검수

1. `slidev_open`으로 미리보기를 띄우고 주소를 알려 줍니다. 이후 수정은 화면에 바로 반영됩니다. 프런트매터의 `theme`를 바꿨을 때만 `restart`로 다시 띄웁니다.
2. `slidev_build`를 `png` 형식으로 실행해 모든 쪽의 이미지를 봅니다. 넘치거나 잘린 쪽, 그려지지 않은 요소가 있으면 고치고 다시 확인합니다.
3. 확인이 끝나면 이미지 폴더(`slides-png/`처럼 덱 이름 뒤에 `-png`가 붙은 폴더)를 지웁니다.

## 6. 내보내기

사용자가 파일을 원할 때만 `slidev_build`로 만듭니다. 서버 없이 열리는 한 파일은 `html`, 인쇄나 배포용은 `pdf`, PowerPoint는 `pptx`입니다.
````

## 내장 테마

아래 이름을 md 프런트매터에 쓰거나(`theme: terminal`), 설정 `openWithSlidev.defaultTheme` 드롭다운에서 고르면 됩니다. 프로젝트에 해당 패키지가 이미 설치돼 있으면 그것을 쓰고, 없으면 처음 한 번 내려받아 캐시에 둔 뒤 `--theme` 절대 경로로 넘깁니다.

- 폴더 테마: 프런트매터의 `theme`가 경로(`./`, `../`, `/`로 시작)면 내장 목록을 보지 않고 Slidev에 그대로 넘깁니다. 코딩 강의용 [hossam 테마](https://slidev-themes.hossam.kr/)는 [slidev-themes](https://github.com/leekh4232/slidev-themes) 저장소를 받은 뒤 `theme: ./slidev-themes/hossam`으로 씁니다. 사용법은 아래 [테마 매뉴얼](#테마-매뉴얼).
- 공식: `default`, `seriph`, `apple-basic`, `bricks`, `shibainu`
- 갤러리: `geist`, `light-icons`, `eloc`, `purplin`, `unicorn`, `zhozhoba`, `penguin`, `vuetiful`, `takahashi`, `academic`, `mokkapps`, `the-unnamed`, `dracula`, `frankfurt`, `hep`, `excali-slide`, `mint`, `neversink`, `nord`, `scholarly`, `field-manual`, `touying`, `tahta`
- 추천: `terminal`, `bestony2026`, `zhibai`, `legible`

- 캐시 위치는 VS Code의 익스텐션 전역 저장소(`globalStorage/leekh.open-with-slidev/themes`)이며, 명령 팔레트의 **Hossam Open with Slidev for VSCode: 내장 테마 미리 내려받기**로 여러 개를 한 번에 받아 둘 수 있습니다(오프라인 강의 전에 유용). 내려받는 동안 알림에 경과 시간과 받은 패키지 수가, 출력 창 **Hossam Open with Slidev**에 npm 출력이 보이고, 알림에서 취소할 수 있습니다.
- 일부 테마(purplin, light-icons, unicorn, zhozhoba)는 Slidev 전체를 의존성으로 끌어와 캐시가 수백 MB가 됩니다. 처음 내려받을 때 수 분 걸릴 수 있습니다.
- 목록에 없는 테마는 Slidev가 터미널에서 설치 여부를 묻는 기존 방식대로 동작하고, `openWithSlidev.defaultThemePath`로 경로나 npm 이름을 직접 지정할 수도 있습니다. 프런트매터의 테마가 프로젝트에도 내장 목록에도 없으면 실행 전에 경고를 띄웁니다(npm에 없는 이름이면 Slidev 설치가 404로 실패합니다).

## 테마 매뉴얼

폴더 테마 `hossam`의 사용법과 예제 덱은 테마 사이트에 있습니다. 흰 바탕 코딩 강의용 테마이고, 덱 헤더의 `sidebar: true | false`로 목차 사이드바를 켜고 끕니다.

```md
---
theme: ./slidev-themes/hossam
sidebar: true      # 생략하면 켬
---
```

| 문서 | URL |
|---|---|
| Slidev Themes (테마 사이트) | https://slidev-themes.hossam.kr/ |
| hossam 테마 (설정 · 사이드바 · 컴포넌트) | https://slidev-themes.hossam.kr/hossam.html |
| 예제 덱 | [lecture-example.md](https://github.com/leekh4232/slidev-themes/blob/main/docs/examples/lecture-example.md) |

## 설정

설정 화면에서 "Hossam Open with Slidev for VSCode"로 검색하거나 `settings.json`에 적습니다.

| 설정 | 기본값 | 설명 |
|---|---|---|
| `openWithSlidev.previewIn` | `browser` | `browser`: 외부 브라우저에서 엽니다. `vscode`: VS Code 안 Simple Browser 탭을 편집기 옆에 엽니다. |
| `openWithSlidev.command` | `node "${slidev}" "${file}"` | 실행 명령. `${slidev}`는 쓸 Slidev 실행 파일(프로젝트의 `node_modules/@slidev/cli`가 있으면 그것, 없으면 전역 설치의 `bin/slidev.mjs`), `${file}`은 프로젝트 루트 기준 md 상대 경로, `${root}`는 프로젝트 루트로 바뀝니다. 포트, `--open`, 테마, 추가 인자는 뒤에 자동으로 붙습니다. 직접 바꾸면 그 명령을 그대로 씁니다. 예: `pnpm exec slidev "${file}"` |
| `openWithSlidev.slidevPath` | (자동) | 전역 Slidev의 `@slidev/cli` 패키지 폴더(예: `/opt/homebrew/lib/node_modules/@slidev/cli`). 비우면 처음 실행 때 자동으로 찾아 기록하고, 없으면 직접 설치하라고 안내합니다. 미리 적어 둘 수 있습니다. 사용자 설정에 기기별로 저장됩니다. |
| `openWithSlidev.extraArgs` | (없음) | 명령 끝에 덧붙일 인자. 예: `--remote`(다른 기기에서 접속), `--log info` |
| `openWithSlidev.onRerun` | `focus` | 같은 파일을 다시 열 때 `focus`는 기존 터미널을 보여 주고 슬라이드를 `previewIn`에 맞춰 다시 엽니다(`browser`면 브라우저 새 탭, `vscode`면 Simple Browser). `restart`는 서버를 끄고 다시 띄웁니다. |
| `openWithSlidev.port` | `3030` | 시작 포트. md 파일마다 이 번호부터 빈 포트를 하나씩 씁니다. 다른 프로그램이 쓰는 번호는 건너뜁니다. |
| `openWithSlidev.projectRoot` | (자동) | 프로젝트 루트. md 상대 경로와 테마 경로의 기준이고, 여기(또는 위쪽)에 `node_modules/@slidev/cli`가 있으면 그것으로 실행합니다. 비우면 md 파일 위쪽에서 Slidev가 설치된 폴더를 찾고, 없으면 워크스페이스 폴더입니다. 절대 경로 또는 워크스페이스 기준 상대 경로. |
| `openWithSlidev.defaultTheme` | `""` (지정 안 함) | 프런트매터에 `theme`가 없을 때 쓸 내장 테마(드롭다운). 처음 쓸 때 npm에서 내려받습니다. "지정 안 함"이면 Slidev 기본 동작입니다. 프런트매터의 `theme`가 우선합니다. |
| `openWithSlidev.defaultThemePath` | (없음) | 내장 목록에 없는 기본 테마: 폴더 경로(절대 또는 프로젝트 루트 기준) 또는 npm 테마 이름. 값이 있으면 드롭다운보다 우선합니다. |
| `openWithSlidev.openPresenter` | `false` | 발표자 모드(`/presenter`)도 외부 브라우저로 함께 엽니다. |
| `openWithSlidev.presenterPassword` | (없음) | **Present to Tablets**로 띄울 때 발표자 화면의 비밀번호. 영문 · 숫자 · `-` · `_`만 씁니다. 비우면 실행할 때마다 6자를 새로 만듭니다. 설정에 평문으로 저장됩니다. |
| `openWithSlidev.filePatterns` | `["**/*.md"]` | 편집기 우클릭 메뉴를 보일 파일(glob, 워크스페이스 기준). 폴더 없이 쓰면 파일 이름만 비교합니다. 탐색기 메뉴는 `.md` 전체에 보이고 실행 시 검사합니다. |
| `openWithSlidev.stopOnClose` | `true` | md 편집기 탭을 닫으면 그 파일의 서버(터미널)도 끕니다. |
| `openWithSlidev.pdfPassword` | (없음) | `PDF (.pdf, 비밀번호 설정)`과 `HTML + PDF(비밀번호 설정) 일괄 빌드`가 PDF에 거는 기본 비밀번호. 비우면 실행할 때마다 입력 창으로 받습니다. 비밀번호 설정이 붙지 않은 메뉴에는 적용하지 않습니다. 설정에 평문으로 저장됩니다. |

설정 예시:

```jsonc
{
  "openWithSlidev.previewIn": "vscode",
  "openWithSlidev.projectRoot": "slides",
  "openWithSlidev.defaultTheme": "terminal",
  "openWithSlidev.filePatterns": ["slides/**/*.md"],
  "openWithSlidev.onRerun": "restart"
}
```

## 동작 순서

1. 파일이 `filePatterns`에 맞는지 확인하고, 수정 중이면 저장합니다.
2. 프로젝트 루트를 정합니다. `projectRoot` 설정 → 자동 탐색 → 워크스페이스 폴더 → 파일 폴더 순입니다. 같은 파일의 서버가 아직 시작 중이면 새로 띄우지 않고 그 터미널을 보여 줍니다. 다른 파일의 서버는 그대로 둡니다.
3. 쓸 Slidev를 정합니다. 루트(또는 위쪽)의 `node_modules/@slidev/cli`가 있으면 그것, 없으면 전역 Slidev입니다. 전역은 `slidevPath` 설정 → `npm root -g` → PATH 순으로 찾아 설정에 기록하고, 없으면 터미널에서 `npm install -g`로 직접 설치하라고 알립니다(설치 확인을 누르면 다시 찾습니다).
4. `port`부터 1씩 올리며 비어 있는 포트를 찾습니다. 같은 파일을 다시 띄울 때는 쓰던 포트를 이어받습니다. Slidev가 쓰는 Vite 캐시도 포트별 폴더(`@slidev/cli/node_modules/.vite/port-<포트>`)로 나눠, 동시에 띄운 덱끼리 캐시를 덮어쓰지 않게 합니다.
5. 테마를 정합니다. 프런트매터의 테마 이름이 프로젝트에 없고 내장 목록에 있으면 캐시에서, 프런트매터에 테마가 없으면 `defaultThemePath` 또는 `defaultTheme`에서 가져와 `--theme`로 넘깁니다.
6. 루트에서 `command`(`${slidev}`는 3번의 실행 파일, `${file}`은 상대 경로)에 `--port`, `--open`(브라우저 모드), `--remote <비밀번호>`(태블릿 발표), `--theme`(필요할 때), `extraArgs`를 붙여 터미널에서 실행합니다. 터미널에는 확장에 든 실행기(`node launch.js …`) 한 줄만 보내고, 실행기가 배너를 찍은 뒤 그 명령을 같은 터미널에서 돌립니다.
7. 서버가 HTTP 응답을 줄 때까지(최대 5분) 경과 시간 알림을 보여 준 뒤 미리보기와 발표자 모드를 엽니다. 태블릿 발표는 미리보기 대신 청중용 · 발표자용 접속 주소와 QR 코드를 보여 주는 패널을 엽니다. 서버가 뜨기 전에 Slidev 명령이 끝나면(테마 설치 실패, 문법 오류 등) 기다리지 않고 종료 코드와 함께 바로 알립니다(터미널 셸 통합이 켜진 경우).

**Build with Slidev**는 1 ~ 3, 5번까지 같고, 그 뒤 확장에 든 빌더(`node plugin/server/build-html.js …`)를 루트에서 실행합니다. 빌더는 3번에서 정한 Slidev로 해시 라우팅(`#/2`)과 코드 분할 없이 빌드하면서 이미지 등 자원을 모두 data URI로 넣고, JS와 CSS를 `index.html` 안으로 옮긴 뒤 md 옆 `<이름>.html`로 복사합니다. 그 Slidev의 `@slidev/cli` 패키지 폴더는 환경 변수 `SLIDEV_CLI_PATH`로 넘기므로, 테마가 Slidev에 든 패키지(예: 코드 문법 파일)를 찾을 때 이 경로를 쓸 수 있습니다. PDF · PPTX · PNG · Markdown은 3번 뒤 `playwright-chromium`을 준비하고(프로젝트 → 전역 순으로 찾고, 없으면 직접 설치하라고 안내), 5번으로 정한 테마를 `--theme`로 넘겨 루트에서 `node <slidev.mjs> export …`를 실행합니다.

**명령줄**(`node cli.js build …`)은 같은 순서를 VS Code 없이 밟습니다. 1번의 `filePatterns` 검사와 저장은 하지 않고, 워크스페이스 폴더 대신 md 위쪽의 가장 가까운 `.vscode/settings.json`이 있는 폴더를 씁니다. 설정은 `settings.json` 파일에서 직접 읽으며, 찾은 Slidev 경로를 설정에 기록하지 않습니다. Slidev나 Playwright가 없으면 설치 명령을 표준 오류에 찍고 끝납니다. 테마 캐시와 qpdf는 확장과 같은 폴더를 쓰고, 빌더(`build-html.js`) · `slidev export` · 암호화(`encrypt.js`)도 확장과 같은 것을 실행합니다.

## 설치

Marketplace에서 "Hossam Open with Slidev for VSCode"를 검색해 설치하거나, [Releases](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode/releases)에서 `.vsix`를 받아 설치합니다.

새 버전은 VS Code의 확장 자동 업데이트(설정 `extensions.autoUpdate`, 기본 켜짐)로 설치됩니다. 이 설정이 꺼져 있으면 확장이 처음 켜질 때 한 번만 켜기를 권하는 알림을 띄웁니다.

```bash
code --install-extension open-with-slidev-<버전>.vsix
```

## 개발

빌드 도구 없이 순수 JavaScript로 되어 있습니다. 파일은 `package.json`(메뉴·설정 정의), `extension.js`(동작), `cli.js`(명령줄 빌드, `extension.js`의 함수를 불러 씁니다), `feedback.js`(불편한 점 보내기의 로그인과 이슈 등록)와 `feedback-panel.js`(그 화면), `mcp.js`(AI 에이전트용 MCP 서버의 VS Code 연결부, 미리보기는 VS Code 창의 확장에 맡기고 빌드는 `cli.js`로 합니다), `plugin/`(Claude Code · Codex 플러그인), `docs/`(소개 페이지, GitHub Pages로 게시)입니다. `hossam` 테마는 별도 저장소 [slidev-themes](https://github.com/leekh4232/slidev-themes)에 있습니다.

확장과 두 플러그인은 `plugin/server/`의 코드를 함께 씁니다. `mcp-core.js`(MCP 통신과 도구 정의), `build-html.js`(HTML 한 파일 빌더, 다른 형식은 `slidev export`를 그대로 씁니다), `encrypt.js`(PDF 비밀번호), `vite-cache.js`(동시에 띄운 덱의 Vite 캐시를 나누는 보정), `glob-fix.js`(경로에 대괄호가 있을 때 Slidev가 컴포넌트를 찾게 하는 보정), `themes.json`(내장 테마 목록)입니다.

```bash
npm install                                   # 패키징 도구(@vscode/vsce) 설치
node -e "require('./extension.js')"            # 문법 확인
node --test test/                             # 불편한 점 보내기 시험 (가짜 서버, GitHub 에 연결하지 않음)
npx vsce package --no-dependencies            # .vsix 만들기
```

`main` 브랜치에 push한 커밋 메시지에 `build`가 들어 있으면 GitHub Actions가 버전을 올리고(`major`/`minor`가 있으면 그 단위, 없으면 patch) VSIX를 만들어 Marketplace에 게시한 뒤, 버전 태그와 Release를 만듭니다.

## 라이선스

MIT
