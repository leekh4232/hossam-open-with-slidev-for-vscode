# 변경 기록

## [0.3.1] - 2026-12-23

### 변경

- 저장소 주소를 https://github.com/leekh4232/hossam-open-with-slidev-for-vscode 로 바꿈. 이전 주소는 새 주소로 이어짐

## [0.3.0] - 2026-12-23

### 변경

- 보이는 이름을 `Hossam Open with Slidev for Claude`와 `Hossam Open with Slidev for Codex`로 바꿈. 설치용 이름과 도구 이름은 그대로임

## [0.2.0] - 2026-12-13

### 추가

- Codex 플러그인 `open-with-slidev-for-codex`. Claude Code 플러그인과 같은 서버를 씀
- 내보내기 형식 `all`(HTML + PDF)

### 변경

- 저장소를 https://github.com/leekh4232/open-with-slidev 로 합침. 이전 주소로 설치했다면 지우고 `open-with-slidev-for-claude@open-with-slidev`로 다시 설치해야 함
- MCP 서버를 VS Code 확장과 함께 씀. 내보내기 도구 이름이 `slidev_export`에서 `slidev_build`로 바뀌고, 결과의 `created`가 경로 목록이 됨
- 소개 페이지 주소: https://open-with-slidev.hossam.kr

## [0.1.3] - 2026-12-13

### 변경

- 플러그인 설명을 간결하게 줄임
- 설치 안내의 명령을 GitHub 저장소 주소로 바꿈

## [0.1.2] - 2026-12-13

### 추가

- 플러그인 아이콘
- README에 내려받는 것과 저장하는 것 안내

### 변경

- 내장 테마와 PDF 비밀번호 도구를 정해진 버전으로 내려받음. 설치 중에 패키지의 스크립트를 실행하지 않음

## [0.1.1] - 2026-12-13

### 변경

- 이름을 slidev-deck에서 Open with Slidev for Claude로 바꿈. 이전 이름으로 설치했다면 지우고 `open-with-slidev-for-claude`로 다시 설치해야 함
- 명령이 `/open-with-slidev-for-claude:slidev`로 바뀜. `/slidev-panel`은 그대로임
- 소개 페이지 주소: https://open-with-slidev-for-claude.hossam.kr

## [0.1.0] - 2026-12-13

### 추가

- 덱마다 포트를 하나씩 쓰는 미리보기 서버(`slidev_open` · `slidev_list` · `slidev_stop`)
- HTML 한 파일 · PDF(비밀번호 가능) · PPTX · PNG · Markdown 내보내기(`slidev_export`)
- 내장 테마 32종 목록과 자동 내려받기(`slidev_themes`)
- `/slidev-deck:slidev` 명령
- 슬라이드 패널(`/slidev-panel`): 폴더 안의 덱마다 열기 · 보기 · 중지 · 내보내기 버튼
- 설정 2개: 시작 포트(`3130`), 기본 테마
- GitHub Pages 소개 페이지(`docs/`)
