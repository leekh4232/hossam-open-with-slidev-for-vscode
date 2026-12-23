# Hossam Open with Slidev 플러그인 (Claude Code · Codex)

Claude Code와 Codex에서 마크다운 파일을 [Slidev](https://sli.dev) 슬라이드로 띄우고 HTML · PDF · PPTX · PNG로 내보내는 플러그인입니다. VS Code 없이 동작합니다. VS Code 확장은 [저장소 첫 화면](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode)에서 안내합니다.

## AI로 쓰기

Claude Code와 Codex에 말로 요청하면 AI가 슬라이드를 쓰고, 미리보기를 띄우고, 파일로 내보냅니다. 실행 명령을 찾고 오류를 읽는 일을 플러그인이 대신해 AI 사용량도 줄어듭니다.

- "lecture.md 슬라이드로 열어 줘"
- "띄워 둔 슬라이드 목록 보여 줘"
- "이 덱을 PDF로 내보내 줘. 비밀번호는 1234로"
- "미리보기 꺼 줘"

### AI와 소통하는 방식

플러그인은 MCP(AI 프로그램에 도구를 알려 주는 표준 방식)로 이어집니다. AI가 [도구](#도구) 다섯 개 가운데 필요한 것을 부르면, 플러그인이 Slidev를 실행하고 미리보기 주소나 파일 경로를 돌려줍니다. 플러그인을 [설치](#설치)하면 Claude Code와 Codex에 바로 연결됩니다. GitHub Copilot에서는 [VS Code 확장](https://github.com/leekh4232/hossam-open-with-slidev-for-vscode#ai-에이전트)을 씁니다.

### AI 사용량 비교

**실제로 측정한 값이 아니라 Claude Code가 추정한 값입니다. 작업과 모델, 대화 길이에 따라 달라집니다.**

| 작업 | AI에게 직접 시킬 때 | 플러그인을 쓰게 할 때 | 예상 감소율 |
|:--|:--|:--|:--|
| 열기 · 내보내기 · 중지 | 실행 명령을 여러 번 시도하고 오류 로그를 읽으며 고침 | 도구를 두세 번 부르고 결과만 확인함 | 60~80% |
| 내용 작성까지 포함한 전체 작업 | 내용을 쓰고 실행과 오류 해결까지 맡음 | 내용은 똑같이 쓰고 실행과 내보내기만 도구에 맡김 | 10~25% |
| Claude Code 패널 버튼으로 직접 조작 | 열기 · 중지 · 내보내기를 AI에게 부탁함 | 사용자가 버튼을 누르고 AI는 쓰지 않음 | 100% |
| 기본 테마로 한 번 열기만 할 때 | 명령 한 번으로 열림 | 도구 한 번으로 열림 | 거의 줄지 않음 |

감소율은 그 작업을 하며 AI가 새로 읽고 쓰는 토큰(AI가 글을 나눠 세는 단위)을 기준으로 합니다. 요금이나 구독 한도가 같은 비율로 줄어든다는 뜻은 아닙니다.

## 설치

먼저 Node.js 22.12 이상과 Slidev를 설치합니다.

```sh
npm install -g @slidev/cli @slidev/theme-default
```

PDF · PPTX · PNG · Markdown으로 내보내려면 Playwright도 설치합니다.

```sh
npm install -g playwright-chromium
```

### Claude Code

데스크톱 앱과 CLI에서 쓸 수 있습니다. 대화창에 아래 두 줄을 차례로 입력하면 GitHub 저장소에서 받아 설치합니다.

```
/plugin marketplace add https://github.com/leekh4232/hossam-open-with-slidev-for-vscode
/plugin install open-with-slidev-for-claude@open-with-slidev
```

### Codex

터미널에서 아래 두 줄을 차례로 실행하고 Codex를 새로 시작합니다.

```sh
codex plugin marketplace add https://github.com/leekh4232/hossam-open-with-slidev-for-vscode
codex plugin add open-with-slidev-for-codex@open-with-slidev
```

## 사용법

위 [AI로 쓰기](#ai로-쓰기)의 예처럼 말로 요청합니다. Claude Code에서는 `/open-with-slidev-for-claude:slidev` 명령도 쓸 수 있습니다.

앱 안에 브라우저가 있으면 그 브라우저에, 없으면 기본 브라우저에 미리보기가 열립니다. md 파일을 고치면 화면에 바로 반영됩니다.

### 슬라이드 패널 (Claude Code)

`/slidev-panel`을 입력하면 세션 폴더 안의 슬라이드가 옆 패널에 나옵니다. 파일마다 있는 버튼은 Claude를 거치지 않고 바로 동작합니다.

- 「열기」로 띄우고, 떠 있는 슬라이드는 「보기」와 「중지」로 다룹니다.
- 「내보내기」에서 HTML · PDF · PPTX · PNG · MD를 고르면 덱 옆에 저장합니다. PDF 비밀번호는 Claude에게 말로 요청합니다.
- 프런트매터에 `theme`이 있거나 쪽 구분선이 있는 md만 나옵니다. 다른 md는 위쪽 칸에서 이름으로 찾습니다.

## 도구

| 도구 | 하는 일 |
|:--|:--|
| `slidev_open` | 덱을 띄우고 주소를 돌려줍니다. 덱마다 포트를 하나씩 씁니다 |
| `slidev_list` | 같은 프로그램의 모든 세션에서 띄운 덱을 보여 줍니다. 폴더를 주면 그 안의 덱도 찾습니다 |
| `slidev_stop` | 덱 하나의 서버를 끕니다 |
| `slidev_build` | 덱 옆에 `html` · `pdf` · `pptx` · `png` · `md`로 저장합니다. `all`은 HTML과 PDF를 함께 만듭니다 |
| `slidev_themes` | 내장 테마 32종의 이름을 보여 줍니다 |

## 플러그인 없이 쓸 때와의 차이

| 이럴 때 | 플러그인 없이 | Hossam Open with Slidev |
|:--|:--|:--|
| 월간 보고서를 메일로 보낼 때 | 파일 38개가 든 폴더가 생기고, 웹 서버가 있어야 열립니다 | HTML 파일 1개만 첨부하면 더블클릭으로 열립니다 |
| 발표 직전에 디자인을 바꿀 때 | 새 테마를 따로 설치해야 슬라이드가 열립니다 | 내장 테마 32종은 이름만 바꾸면 알아서 받습니다 |
| 조별 과제 자료를 여러 개 열 때 | 어느 주소가 어느 자료인지 직접 찾아야 합니다 | 열어 둔 자료와 주소를 목록으로 보여 줍니다 |
| 대외비 자료를 PDF로 보낼 때 | 다른 프로그램으로 암호를 걸어야 합니다 | PDF로 저장하면서 비밀번호까지 설정합니다 |
| `[영업팀] 회의` 폴더에서 만들 때 | 직접 만든 컴포넌트가 빠진 채 저장됩니다 | 컴포넌트까지 빠짐없이 저장됩니다 |

Slidev 53.0.0을 macOS에서 실행해 비교했습니다. 파일 수는 한 쪽짜리 슬라이드 기준입니다.

## 설정

Claude Code는 플러그인 설정에서, Codex는 환경 변수로 바꿉니다.

| Claude Code 설정 | Codex 환경 변수 | 기본값 | 설명 |
|:--|:--|:--|:--|
| 시작 포트 | `SLIDEV_PORT` | `3130` | 쓰는 중이면 다음 빈 포트를 씁니다 |
| 기본 테마 | `SLIDEV_DEFAULT_THEME` | 비어 있음 | 프런트매터에 `theme`이 없는 덱에 씁니다. 내장 테마 이름이나 테마 폴더의 절대 경로를 적습니다 |

## 알아 둘 점

- 미리보기 서버는 띄운 세션이 끝나면 함께 꺼집니다. 다른 세션에서 같은 덱을 보고 있어도 꺼집니다.
- 내장 테마와 PDF 비밀번호 도구는 처음 쓸 때 npm에서 내려받으므로 인터넷이 필요합니다.
- 이미 있는 PDF · PPTX · Markdown 결과물은 묻지 않고 새로 만듭니다. Slidev로 만들지 않은 HTML과 다른 파일이 섞인 PNG 폴더는 덮어쓰기 전에 확인합니다.
- VS Code 확장의 AI 에이전트 연결과 함께 켜면 같은 도구가 두 벌 보입니다. 한쪽만 쓰세요.
- 웹(claude.ai/code)의 클라우드 세션에서는 미리보기를 볼 수 없습니다.

## 내려받는 것과 저장하는 것

- 플러그인은 개인 정보를 모으거나 슬라이드 내용을 외부로 보내지 않습니다.
- 내장 테마와 PDF 비밀번호 도구(`@neslinesli93/qpdf-wasm`)는 처음 쓸 때 npm에서 정해진 버전으로 받습니다. 테마를 받을 때는 `vite`도 함께 받습니다. 설치 중에 패키지의 스크립트는 실행하지 않습니다.
- 받은 파일과 실행 기록은 Claude Code에서는 플러그인 데이터 폴더에, Codex에서는 `~/.open-with-slidev`에 저장합니다.
- 미리보기는 이 컴퓨터의 `localhost`에서 Slidev를 실행해 보여 줍니다. 테마나 슬라이드가 웹 글꼴이나 외부 이미지를 쓰면 브라우저가 해당 사이트에서 받습니다.

개인이 만든 MIT 라이선스 플러그인이며 Anthropic, OpenAI, Slidev의 공식 제품이 아닙니다.
