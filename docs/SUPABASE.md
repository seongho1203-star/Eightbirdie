# GitHub Pages + Supabase 구성

- 화면: `main`에 올리면 `.github/workflows/pages.yml`이 `scripts/build-pages.mjs`로 `site/`를 만들어 GitHub Pages에 배포합니다. 저장소가 공개여야 합니다.
- 서버: Supabase 프로젝트 `Eightbirdie`(`ayqgsgjpbcziwpdeufpw`)의 Edge Function `api`. 업무 규칙은 `v2/src/`를 그대로 씁니다.
  `npm run build:function`이 `supabase/functions/api/bundle.js`를 만들고, 함수는 커밋을 고정한 그 파일을 불러옵니다. **서버 코드를 고치면 다시 묶어 커밋하고 함수의 커밋 번호를 올려 재배포해야 합니다.** 화면 배포와 달리 자동이 아닙니다.
- DB: `eightbirdie` 스키마. `supabase/schema.sql`은 `supabase/generate-schema.mjs`가 만드는 파일입니다. 브라우저(anon)에는 열지 않습니다.
- 로그인: 화면과 서버의 주소가 달라 쿠키 대신 `x-eightbirdie-session` 헤더를 씁니다. 예전과 같이 이름만 고르는 입장이며 본인 확인 수단이 아닙니다.
- 검사: `npm test`(SQLite), `npm run test:postgres`(같은 서버 테스트를 Postgres 엔진에서 실행).
- 새 DB는 1차 기록이 있어야 다음 라운드를 만들 수 있습니다.
- 관리자 비밀번호: `v2/src/admin-lock.mjs`. 신성호(g3)의 관리자 작업은 비밀번호를 정한 뒤부터 서버가 잠급니다(기기마다 30분 풀림 · 5번 틀리면 5분 대기). 잊었을 때는 DB에서 `members.password_hash`를 비우면 앱에서 다시 정할 수 있습니다. 비밀번호를 저장소나 문서에 적지 않습니다.
