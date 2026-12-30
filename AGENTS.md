# 에잇버디 개발 지침

- 원본 저장소는 `seongho1203-star/Eightbirdie`의 `main`입니다. ChatGPT와 Claude 모두 이 저장소의 최신 코드를 기준으로 작업합니다.
- 최신 `main`을 읽고 가능한 경우 작업 브랜치와 검토 가능한 커밋을 사용합니다. 다른 작업자의 변경을 덮어쓰거나 강제 푸시하지 않습니다.
- 현재 화면 원본은 `public/`과 `app/`, 현재 API·업무 규칙은 `v2/src/`입니다. `v2/public/`과 `lib/backend.ts`에는 이전 구현이 남아 있습니다. 자세한 구분은 README를 확인합니다.
- 개발·검증에는 `npm run setup:local`, `npm run dev:local`과 합성 데이터를 사용합니다. 실제 회원 기록, 비밀번호, 키, 구독 토큰, 운영 백업을 커밋하지 않습니다.
- 테스트는 `npm test`로 실행합니다. 화면 자산 변경 뒤에는 `npm run assets:build`를 실행합니다. 잠금 파일과 라이선스를 유지합니다.
- **`main`에 올리면 화면이 곧바로 운영 사이트(https://seongho1203-star.github.io/Eightbirdie/)에 배포됩니다.** 올리기 전에 테스트와 화면 확인을 마칩니다. 구성은 `docs/SUPABASE.md`에 있습니다.
- **서버 코드(`v2/src/`, `supabase/functions/`, 서버가 함께 쓰는 `public/`의 규칙 파일)는 자동 배포되지 않습니다.** 고쳤으면 `npm run test:postgres`와 `npm run build:function`을 실행해 `bundle.js`까지 커밋하고, Supabase 함수 `api`를 새 커밋 번호로 재배포해야 합니다. 재배포 권한이 없으면 소유자에게 '서버 재배포 필요'라고 알립니다.
- 운영 DB의 구조나 기록 변경은 사용자의 별도 지시 없이 하지 않습니다. 저장소가 공개이므로 비밀값과 실제 기록을 절대 커밋하지 않습니다.
- `drizzle/0004_*`와 `v2/migrations/004_*`는 과거 전환용 삭제 마이그레이션입니다. 새 환경이나 운영 환경에 일괄 적용하지 않습니다.
- 미배포 변경과 알려진 제약은 `docs/SOURCE_STATUS.md`에 기록합니다. `public/releases/`, `dist/`, 캐시와 로컬 DB는 커밋하지 않습니다.

## ChatGPT와 Claude의 교대 작업

- 저장소 소유자는 개발자가 아니며 폰으로 일합니다. 한국어 존댓말로 쉽고 짧게 설명합니다.
- 작업을 시작할 때 반드시 GitHub의 최신 `main`을 받습니다. 대화에 남아 있는 예전 코드나 파일을 기준으로 고치지 않습니다.
- 두 도구가 같은 기능을 동시에 고치지 않습니다. 한쪽 작업이 GitHub에 올라간 뒤 다른 쪽이 이어서 합니다.
- 올리기 전에 `npm test`를 통과시키고, 화면을 고쳤으면 `npm run dev:local`로 눈으로 확인합니다.
- 끝난 작업은 바로 GitHub에 올립니다. 아직 운영 사이트에 배포하지 않은 변경은 `docs/SOURCE_STATUS.md`의 미배포 변경 목록에 적고, 배포한 뒤 정리합니다.
- 규칙은 이 파일에만 적습니다. `CLAUDE.md`는 이 파일을 불러오기만 합니다.
