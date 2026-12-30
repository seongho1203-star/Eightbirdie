# 에잇버디 개발 지침

- 원본 저장소는 `seongho1203-star/Eightbirdie`의 `main`입니다. ChatGPT와 Claude 모두 이 저장소의 최신 코드를 기준으로 작업합니다.
- 최신 `main`을 읽고 가능한 경우 작업 브랜치와 검토 가능한 커밋을 사용합니다. 다른 작업자의 변경을 덮어쓰거나 강제 푸시하지 않습니다.
- 현재 화면 원본은 `public/`과 `app/`, 현재 API·업무 규칙은 `v2/src/`입니다. `v2/public/`과 `lib/backend.ts`에는 이전 구현이 남아 있습니다. 자세한 구분은 README를 확인합니다.
- 개발·검증에는 `npm run setup:local`, `npm run dev:local`과 합성 데이터를 사용합니다. 실제 회원 기록, 비밀번호, 키, 구독 토큰, 운영 백업을 커밋하지 않습니다.
- 테스트는 `npm test`로 실행합니다. 화면 자산 변경 뒤에는 `npm run assets:build`를 실행합니다. 잠금 파일과 라이선스를 유지합니다.
- GitHub 반영과 운영 배포는 별개입니다. 운영 사이트 배포, 원격 DB 마이그레이션, 운영 데이터 변경은 해당 작업에 대한 사용자의 별도 지시 없이 실행하지 않습니다.
- `drizzle/0004_*`와 `v2/migrations/004_*`는 과거 전환용 삭제 마이그레이션입니다. 새 환경이나 운영 환경에 일괄 적용하지 않습니다.
- 미배포 변경과 알려진 제약은 `docs/SOURCE_STATUS.md`에 기록합니다. `public/releases/`, `dist/`, 캐시와 로컬 DB는 커밋하지 않습니다.
