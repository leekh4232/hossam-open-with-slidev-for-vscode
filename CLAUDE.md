# Hossam Open with Slidev for VSCode 작업 지침

마크다운 덱을 Slidev로 띄우고 내보내는 VS Code 확장 「Hossam Open with Slidev for VSCode」(`leekh.open-with-slidev`)의 저장소입니다. 빌드 도구 없이 순수 JavaScript로 동작합니다. Marketplace 배포는 `main`에 push한 커밋 메시지의 `build`로 시작합니다.

| 위치 | 내용 |
|:--|:--|
| `extension.js` · `launch.js` | 확장의 동작, 터미널 실행기 |
| `cli.js` | 명령줄 빌드 |
| `mcp-cleanup.js` | 0.17 이하가 Claude Code · Codex에 넣은 MCP 등록을 치움. 없앨 때는 `package.json`의 `onStartupFinished`와 `feedback.js`의 `withLock` 내보내기도 함께 지움 |
| `feedback.js` · `feedback-panel.js` | 불편한 점 보내기 |
| `plugin/server/` | 확장과 `cli.js`가 함께 쓰는 코드. HTML 빌더 `build-html.js`, PDF 비밀번호 `encrypt.js`, Slidev 보정 `glob-fix.js` · `percent-fix.js` · `hash-fix.js` · `export-timeout.js` · `vite-cache.js`, 여러 프로세스가 자원을 나누는 기록 `claims.js`, 테마 목록 `themes.json` |

이 확장에는 AI 연결(MCP) 기능을 넣지 않습니다. AI로 쓰려면 사용자가 AI 버전을 따로 설치합니다(2026-12-24 주인 결정). AI 버전은 별도 저장소 **hossam-open-with-slidev-for-ai**(https://github.com/leekh4232/hossam-open-with-slidev-for-ai)에 있습니다.

- **`plugin/server/`의 사본이 그 저장소의 `plugin/server/`에도 있습니다. 한쪽을 고치면 다른 쪽도 확인합니다.** MCP 서버 파일(`mcp-core.js` · `decks.js` · `slidev.js` 등)은 그 저장소에만 있습니다. 주석에 나오는 `export.js` · `slidev.js`도 그 저장소의 파일입니다.
- `extension.js`의 프로젝트 · Slidev · 테마를 찾는 규칙은 그 저장소의 `plugin/server/slidev.js`에도 있습니다. 한쪽을 고치면 다른 쪽도 확인합니다.
- 빌더에 넘기는 macOS의 한글 경로는 NFC로 바꾸지 않습니다. 디스크 이름이 NFD인 폴더에서 HTML 내보내기가 실패합니다.

코딩 강의용 테마 `hossam`은 이 저장소에 없습니다. 별도 저장소 **slidev-themes**(`/Users/leekh/slidev-themes`, `git@github.com:leekh4232/slidev-themes.git`, 소개 페이지 https://hossam.kr/slidev-themes/ 의 원본은 `leekh4232/hossam-main` 저장소의 `slidev-themes/`)에 있습니다. 확장은 이 테마를 내려받지 않습니다. 사용자는 저장소를 받아 프런트매터에 `theme: ./slidev-themes/hossam`처럼 경로로 적고, 확장은 경로로 적힌 테마를 그대로 Slidev에 넘깁니다. 내장 목록(`plugin/server/themes.json`)의 테마는 모두 npm에서 받습니다.

응답과 문서는 한글로 씁니다. 코드, 커밋 메시지, 설정 이름은 원래 언어를 유지합니다.

## 코드를 고친 뒤에는 항상 아래 1~4를 이 순서로 합니다

### 1. CHANGELOG에 반영

- 파일: `CHANGELOG.md` (저장소 루트)
- 맨 위 `## [미배포]` 섹션에 적습니다. 없으면 버전 섹션들 위에 새로 만듭니다.
- 하위 제목은 `### 추가` · `### 변경` · `### 수정` · `### 제거` 중 해당하는 것만 씁니다.
- 한글로, 사용자가 체감하는 결과 위주로 씁니다. 바뀐 설정 이름과 기본값은 정확히 적습니다.
- **배포할 때** `## [미배포]`를 `## [x.y.z] - YYYY-MM-DD`로 바꿉니다. 버전은 현재 `package.json` 버전에 커밋 메시지의 올림 단위(`patch` · `minor` · `major`)를 적용한 값입니다.
- 테마만 바뀐 경우(slidev-themes 저장소)는 이 CHANGELOG가 아니라 그 저장소의 커밋으로 남습니다. 확장 배포도 필요 없습니다.

### 2. README와 소개 페이지 갱신

기능이나 설정이 바뀌면 아래 파일을 모두 맞춥니다. `apps/`로 시작하는 파일은 [hossam-main](https://github.com/leekh4232/hossam-main) 저장소에 있고, 그 저장소의 `main`에 push하면 공개됩니다.

| 파일 | 내용 |
|:--|:--|
| `README.md` | Marketplace와 GitHub에 보이는 설명. 배지, 할 수 있는 것, 사용법, 테마 목록, 설정 표, 동작 순서, 개발 |
| `apps/hossam-open-with-slidev-for-vscode/index.html` | 확장 소개 페이지 https://hossam.kr/apps/hossam-open-with-slidev-for-vscode/. 한 페이지, 사이드바 없음 |
| `apps/hossam-open-with-slidev-for-vscode/manual.html` · `apps/hossam-open-with-slidev-for-vscode/manual.css` | 그림으로 따라 하는 사용법 https://hossam.kr/apps/hossam-open-with-slidev-for-vscode/manual.html. 그림은 `apps/hossam-open-with-slidev-for-vscode/img/manual/`(실제 화면만), 실습 파일은 `apps/hossam-open-with-slidev-for-vscode/files/slidev-practice.zip`. 메뉴 · 알림 · 설정 이름이 바뀌면 글과 그림을 함께 고칩니다 |
| `apps/hossam-open-with-slidev-for-vscode/llms.txt` | AI · 크롤러용. `llms.txt`는 사이트 요약(마크다운)과 문서 링크. 각 html `<head>`에는 JSON-LD 구조화 데이터와 `llms.txt` 링크가 있습니다 |
| `apps/hossam-open-with-slidev-for-vscode/style.css` · `base.css` · `tokens.css` | 소개 페이지 스타일. 색과 크기는 `tokens.css` |
| `package.json` | 확장 설명(`description`, Marketplace 목록에 보임) · 설정 설명 · 드롭다운 설명(`enumDescriptions`) · 명령 이름 |
| `plugin/server/themes.json` | 테마 목록. 드롭다운(`defaultTheme`의 `enum`)과 같은 순서 · 같은 항목을 유지 |

- **제거된 기능은 "제거됨"이라고 쓰지 않고 아예 언급하지 않습니다.** 문서에서 그 기능에 대한 문장, 표 행, 그림 설명을 지웁니다. 제거 기록은 CHANGELOG에만 남깁니다.
- 기능 · 명령 · 메뉴 · 요구 버전이 바뀌면 `apps/hossam-open-with-slidev-for-vscode/llms.txt`의 요약과 html `<head>`의 JSON-LD(`description` · `softwareRequirements`)도 맞춥니다. 페이지를 더하거나 빼면 hossam-main의 `sitemap.xml`도 고칩니다.
- 소개 페이지(`index.html`)는 **확장이 무슨 일을 하는지만** 짧게 씁니다. 설정 이름 · 기본값 · 내부 동작은 README에 둡니다. 비교 수치는 직접 실행해 확인한 값만 씁니다. AI로 쓰려면 AI 버전을 따로 설치해야 한다는 안내와 필요한 프로그램은 README · `apps/hossam-open-with-slidev-for-vscode/llms.txt`와 같게 둡니다. 공식 제품이 아니라는 안내도 빼지 않습니다.
- **테마 매뉴얼 · 화면 캡처 · 예제 덱은 이 저장소에 두지 않습니다.** 매뉴얼과 캡처는 hossam-main 저장소의 `slidev-themes/`(https://hossam.kr/slidev-themes/)에, 예제 덱은 slidev-themes 저장소의 `docs/examples/`에 있습니다. 소개 페이지의 슬라이드 그림(`apps/hossam-open-with-slidev-for-vscode/img/`)은 이 저장소의 도구로 뽑은 실제 결과만 씁니다.
- 새 기능은 한 곳에만 적지 않습니다. `README.md`는 맨 위 소개 문단 · 할 수 있는 것 · 사용법 · 동작 순서 · 개발 절을, `apps/hossam-open-with-slidev-for-vscode/llms.txt`는 맨 위 요약(한글 · 영문)과 목록을, `apps/hossam-open-with-slidev-for-vscode/index.html`은 `<meta name="description">` · `og:description` · JSON-LD · 제품 소개와 설치를, `package.json`은 `description`을 모두 확인합니다.
- AI 작업 지침 샘플은 `README.md` 「빈 폴더에서 시작하기」와 `apps/hossam-open-with-slidev-for-vscode/index.html`의 `#guide` 두 곳에 같은 글로 있습니다. 도구 이름은 AI 버전의 것이고, AI 버전이 없을 때는 `cli.js`로 대신하게 합니다. 한쪽을 고치면 다른 쪽도 똑같이 고칩니다.
- 바꾼 뒤 예전 표현이 남았는지 검색합니다 (예: 제거한 설정 이름, 옛 주소).
- `docs/**`, `*.html`, `CLAUDE.md`, `.claude/`는 `.vscodeignore`로 VSIX에서 빠집니다.

### 3. 로컬에 설치해서 테스트

```sh
node --check extension.js
npx vsce package --no-dependencies -o open-with-slidev-local.vsix
unzip -l open-with-slidev-local.vsix        # plugin/server 만 들어가고 docs · CLAUDE.md · 시험 파일은 빠졌는지
code --install-extension open-with-slidev-local.vsix --force
```

- 설치 뒤 VS Code에서 **Developer: Reload Window**를 실행해야 새 버전이 적용됩니다.
- `.vsix`는 `.gitignore`에 있어 커밋되지 않습니다.
- 바뀐 기능을 실제로 돌려 봅니다. 최소한 아래를 확인합니다.
  - slidev-themes 저장소의 `docs/examples/lecture-example.md`(프런트매터에 `theme: ../../hossam` 경로)를 우클릭 → **Hossam Open with Slidev**로 열면 서버가 뜨고 테마가 맞게 나온다.
  - 테마를 처음 받는 상황(캐시가 빈 상태)에서도 된다. 캐시는 `~/Library/Application Support/Code/User/globalStorage/leekh.open-with-slidev/themes`입니다.
  - 프런트매터에 npm 테마(예: `theme: seriph`)를 적은 덱도 열린다 (테마 처리를 건드렸다면 필수).
- 명령줄: `node cli.js build <md>`가 VS Code에서 만든 것과 같은 `.html` · `.pdf`를 내는지 확인합니다 (`cli.js` · `plugin/server/build-html.js` · `encrypt.js`나 `extension.js`의 빌드 · 테마 함수를 건드렸다면 필수). `cli.js`는 `extension.js`의 순수 함수(`themePlan` · `EXPORTS` · `exportCommand` 등)를 불러 쓰므로, 빌드 규칙은 그 함수에서 고칩니다. HTML 크기는 VS Code 안에서 빌드한 것보다 30KB쯤 큽니다. 환경 변수 `VSCODE_*`가 있으면 Slidev 빌드에 아이콘 일부가 빠지기 때문이며, 슬라이드 내용은 같습니다.
- 여러 덱: `vite-cache.js`나 포트 선택을 건드렸다면, 덱 3개를 이어서 열어 포트가 모두 다르고 브라우저에서 모두 그려지는지 확인합니다.
- `extension.js`의 순수 함수는 `vscode` 없이 Node로 바로 시험할 수 있습니다. 예: `node -e "const e=require('./extension.js'); e.ensureRepoTheme('/tmp/c', e.CATALOG[0], {}).then(console.log)"`
- 직접 클릭할 수 없을 때는 `@vscode/test-electron`으로 별도 VS Code를 내려받아, VSIX를 푼 `extension/` 폴더를 `extensionDevelopmentPath`로 띄우고 `openWithSlidev.open` 명령을 파일 URI로 실행합니다. 서버 포트(3030부터)에 HTTP 200이 오는지 확인합니다. 외부 브라우저가 열리지 않게 `openWithSlidev.previewIn`을 `vscode`로 둡니다. 이때 함정이 세 가지 있습니다.
  - VS Code 터미널에서 실행하면 `ELECTRON_RUN_AS_NODE`가 설정돼 있어 Node로 뜹니다. `env -u ELECTRON_RUN_AS_NODE`로 실행합니다.
  - 최신 VS Code는 실행 파일이 `Contents/MacOS/Code`라서 `vscodeExecutablePath`를 직접 지정해야 합니다.
  - `--user-data-dir` 경로가 길면 소켓 경로 제한(macOS 104자)에 걸립니다. 짧은 경로를 씁니다.
- 테스트가 끝나면 Slidev 서버가 남아 있지 않은지 확인합니다 (`lsof -iTCP:3030 -sTCP:LISTEN`).
- 테스트에 실패하면 고치고 1~3을 다시 합니다. 실패한 상태로 push하지 않습니다.

### 4. 테스트에 성공하면 push

```sh
git add -A && git commit -m "<type>: <요약>" && git push origin main
```

- 커밋 메시지는 영어 Conventional Commits 형식(`feat:` · `fix:` · `docs:` · `chore:`)을 씁니다.
- **`main`에 push한 커밋 메시지에 `build`가 들어가면 Marketplace 배포가 시작됩니다** (`.github/workflows/build-and-publish.yml`). `rebuild` 같은 단어에도 걸리니, 배포하지 않을 때는 이 글자를 넣지 않습니다.
- 배포 인증은 Marketplace Trusted Publishing(`vsce publish --oidc`)입니다. PAT 시크릿은 쓰지 않습니다. 워크플로 파일 이름을 바꾸면 Marketplace 게시자 페이지의 정책도 고쳐야 합니다.
- 배포는 사용자가 요청할 때만 합니다. 그때 메시지에 `build`와 올림 단위를 함께 씁니다. 예: `feat: themes from slidev-themes (minor build)`. 단위가 없으면 `patch`입니다.
- 확장이 slidev-themes의 새 테마 구조에 기대는 변경이면, **slidev-themes를 먼저 push**한 뒤 확장을 배포합니다.
- 워크플로가 버전을 올려 `chore: release vX.Y.Z [skip ci]` 커밋과 태그를 push합니다. 다음 작업 전에 `git pull`합니다.
- 배포 후 Marketplace에 새 버전이 보이는지 확인합니다. 반영까지 몇 분 걸립니다.
- 저장소 루트에 사용자의 작업 파일(예: `*.nb.md`)이 있을 수 있습니다. 내가 만들지 않은 파일은 커밋하지 않습니다.

## 수정사항 문서 반영

> 앱 수정사항은 README.md와 앱 소개 웹 페이지까지만 반영함. HossamApps 카드와 블로그 글은 고치지 않고 총괄 팀장 똘똘이에게 넘김(2026-12-18 주인 결정)

고칠 두 곳과 똘똘이에게 넘길 한 곳은 아래와 같음

- README.md: 저장소 맨 위의 `README.md`
- 앱 소개 웹 페이지: https://hossam.kr/apps/hossam-open-with-slidev-for-vscode/ , 원본은 [hossam-main](https://github.com/leekh4232/hossam-main) 저장소의 `apps/hossam-open-with-slidev-for-vscode/` 폴더(2026-12-26에 이 저장소의 `docs/`에서 옮김)
- 블로그의 HossamApps 페이지: https://blog.hossam.kr/apps/ , 원본은 [hossam-main](https://github.com/leekh4232/hossam-main) 저장소의 `apps.json`에 있는 「Hossam Open with Slidev for VSCode」 카드와 카드 그림 `assets/apps/open-with-slidev.jpg` (고치지 않고 똘똘이에게 넘김)
