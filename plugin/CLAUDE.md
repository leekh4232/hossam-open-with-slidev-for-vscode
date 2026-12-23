# Hossam Open with Slidev 플러그인 작업 지침

Claude Code와 Codex 플러그인 폴더. 두 플러그인이 이 폴더를 함께 씀. npm 의존성 없이 순수 Node로 동작함. 저장소 전체 지침은 루트의 `CLAUDE.md`를 따름

## 구조

| 경로 | 쓰는 곳 | 내용 |
|:--|:--|:--|
| `server/mcp-core.js` | 셋 다 | MCP 통신과 도구 정의 |
| `server/build-html.js` · `encrypt.js` · `glob-fix.js` · `vite-cache.js` · `themes.json` · `decks.js` | 셋 다 | HTML 빌더, PDF 비밀번호, Slidev 보정, 테마 목록, 덱 찾기 |
| `server/mcp.js` · `preview.js` · `export.js` · `slidev.js` | 플러그인 | 미리보기 서버를 직접 띄우는 연결부 |
| `.claude-plugin/` · `hooks/` · `skills/` · `types/` | Claude Code | 매니페스트, `/slidev-panel` 패널, 명령 |
| `.codex-plugin/` · `codex/` | Codex | 매니페스트, MCP 설정, 스킬 |

## 작업 순서

1. `CHANGELOG.md`의 `## [미배포]`에 사용자가 체감하는 변화를 적음
2. 기능이나 설정이 바뀌면 `README.md`, 두 `SKILL.md`, 루트의 `docs/index.html` · `docs/llms.txt`를 함께 맞춤
3. 이 폴더에서 검사와 시험을 실행함. 시험은 전역 Slidev와 Playwright가 필요함

   ```sh
   claude plugin validate .
   node --test
   claude plugin test .
   ```

4. 실제로 설치해 확인함. 사용자 설정을 건드리지 않게 임시 폴더를 `CLAUDE_CONFIG_DIR`과 `CODEX_HOME`에 넣고 실행함
5. 배포할 때 `.claude-plugin/plugin.json`과 `.codex-plugin/plugin.json`의 `version`을 같은 값으로 올리고 `## [미배포]`를 버전과 날짜로 바꿈

## 주의할 점

- macOS의 한글 경로를 NFC로 바꾸지 않음. 디스크 이름이 NFD인 폴더에서 HTML 내보내기가 실패함. `diskPath`로 디스크에 적힌 이름을 씀. VS Code 연결부만 창의 파일 이름과 맞추려고 NFC를 씀
- `server/slidev.js`의 프로젝트 · Slidev · 테마를 찾는 규칙은 루트의 `extension.js`에도 있음. 한쪽을 고치면 다른 쪽도 확인함
- 이 폴더에 `.mcp.json`을 두지 않음. Claude Code가 자동으로 읽어 서버가 두 벌 뜸. MCP 설정은 Claude Code는 `plugin.json`, Codex는 `codex/mcp.json`에 둠
- `.codex-plugin/plugin.json`의 `hooks`를 빼지 않음. 빼면 Codex가 Claude 패널용 `hooks/hooks.json`을 읽어 경고를 냄
- 패널 코드에서 `on`과 `$`를 다른 변수 이름으로 쓰지 않음. 검사에서 거부됨
- `register.tsx`가 기억하는 값의 모양을 바꾸면 `shape` 이름도 바꿈

## 문서 규칙

- `README.md`와 소개 페이지는 높임말, 나머지 문서는 개조식으로 씀
- 플러그인 이름에 `claude`가 있어 공식 제품으로 읽힌다는 검사 경고가 나오며, 알고 정한 이름이므로 그대로 둠. 공식 제품이 아니라는 안내를 README와 소개 페이지에서 빼지 않음
