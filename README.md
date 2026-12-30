# 에잇버디

8명의 승강제 골프 모임을 위한 PWA입니다. 이 비공개 저장소의 `main`을 ChatGPT와 Claude가 함께 개발하는 원본으로 사용합니다. 화면·API·DB 정의, 로컬 이미지·아이콘·글꼴·OCR 런타임을 포함합니다. 운영 DB, 회원의 실제 스코어·정산·미션 기록, 업로드 사진과 비밀값은 포함하지 않습니다.

운영 사이트 **v36 소스**를 기준으로 가져왔으며, 뱃지 그림과 프로필 원형 테두리 수정은 이 저장소에만 추가했습니다. 이번 이전으로 운영 사이트·DB·스토리지를 변경하거나 GitHub 자동 배포를 연결하지 않았습니다. 미배포 변경과 제외 항목은 [원본 상태](docs/SOURCE_STATUS.md), 전체 파일 목록은 [FILE_MANIFEST.tsv](FILE_MANIFEST.tsv)를 확인하세요.

## 로컬 실행

Node.js **22.13.0 이상**과 npm이 필요합니다. 두 잠금 파일에 맞춰 의존성을 설치합니다.

```sh
git clone https://github.com/seongho1203-star/Eightbirdie.git
cd Eightbirdie
npm run install:ci
npm --prefix v2 ci --no-audit --no-fund
npm run setup:local
npm run dev:local
```

`http://127.0.0.1:4182`를 엽니다. 이름을 선택하면 **현재 `public/` 화면과 `v2/src/` API**가 함께 실행됩니다. 신성호(`g3`)가 관리자입니다. 준비한 DB는 가상 경기·가상 금액으로 만든 **합성 데이터**이며 실제 기록을 복구한 것이 아닙니다. 멤버 이름과 관리자 지정은 앱의 고정 설정으로 유지했습니다.

`setup:local`은 `v2/.local/v2.sqlite`에만 쓰며 원격 DB를 초기화하지 않습니다. 한 번 준비한 뒤에는 `dev:local`만 실행하면 됩니다. 포트 변경은 `npm run dev:local -- --port 4183`입니다. 새 합성 상태가 필요하면 서버를 종료하고 **로컬 `v2/.local/`만** 삭제한 뒤 다시 setup을 실행합니다. 브라우저 서비스 워커·저장소는 해당 로컬 주소에서 초기화할 수 있습니다.

로컬 서버는 화면과 업무 API 확인용입니다. Sites 로그인·연결 도구·실제 Web Push 발송과 원격 Cloudflare 리소스는 이 방식에서 재현하지 않습니다. 날씨 등 외부 조회는 네트워크가 필요합니다.

## 원본 경로

| 경로 | 내용 |
| --- | --- |
| `public/` | 현재 브라우저 원본 모듈·CSS·PWA 서비스 워커 |
| `public/legacy/` | 현재 화면에서도 사용하는 미션·뱃지·스코어 공통 엔진 |
| `app/` | HTML 진입점, API 어댑터, Sites 인증·MCP 경로 |
| `v2/src/` | 현재 API, 권한, 정산, 미션·뱃지·트로피, 스코어 검토·보존 규칙 |
| `db/`, `drizzle/`, `v2/migrations/` | Drizzle 스키마, 정규화 SQL, 과거 전환·검증 마이그레이션 |
| `public/achievements/`, `public/ranks/`, `public/icons/` | 기기에 캐시하는 뱃지·트로피·계급 그림과 앱 아이콘 |
| `public/fonts/`, `public/ocr/` | Pretendard·라이선스, 오프라인 OCR JS·WASM·언어 데이터 |
| `tests/`, `v2/tests/` | 화면·캐시·충돌·권한·DB·업무 규칙 테스트 |
| `scripts/`, `v2/scripts/` | 로컬 실행, 합성 데이터, 빌드·이관·백업 도구 |
| `v2/public/`, `lib/backend.ts` | 이전 분리 테스트 화면과 레거시 서버 구현 |
| `components/`, `hooks/`, `lib/`, `vendor/`, `examples/` | 기존 UI 기반·도구 연결·의존 코드·예제와 라이선스 |

현재 `/api/*`는 `app/api/[[...path]]/route.ts`를 통해 `v2/src/worker.mjs`로 들어갑니다. 이름 로그인, 본인 금액 입력, 관리자 운영, 사진 판독 후 18홀 검토와 자동 결과 반영을 처리합니다. `v2/public/`은 이전 화면이므로 현재 UI 수정은 루트 `public/`에서 합니다. 계급에 따른 금액 정산·사진첩·여행 기능은 제공하지 않습니다.

## 테스트·빌드

```sh
npm test
npm run assets:build
npm run build
```

`npm test`는 두 테스트 폴더의 `.test.mjs`를 실행합니다. DB 테스트는 메모리 SQLite와 합성 데이터를 사용합니다. `assets:build`는 자산 캐시 목록과 내용별 브라우저 릴리스를 생성합니다. `build`는 Vinext·Vite·Cloudflare 번들을 `dist/`에 만듭니다. **빌드는 배포하지 않습니다.** Node SQLite의 실험 기능 경고가 나올 수 있습니다.

프레임워크 개발 서버가 필요하면 `npm run dev`를 사용하세요. 이 경로는 Cloudflare 바인딩과 별도 로컬 스키마 설정이 필요하므로 일반 UI·API 수정에는 `dev:local`을 사용합니다.

`v2/tests/d1-runtime.mjs`, `hosted-runtime.mjs`, `inplace-runtime.mjs`는 과거 별도 번들/전환 통합 검증 도구로, 표준 `npm test` 대상이 아닙니다. 별도 합성 입력·빌드 구성이 필요합니다. 운영 백업은 제공하지 않습니다.

## 비밀값과 설정

`.env.example`에는 변수 **이름과 빈 값만** 있습니다. 로컬 합성 서버는 운영 비밀값 없이 실행됩니다. 실제 배포 시 필요한 값은 배포 서비스의 비밀값 저장소에 설정하세요. `.env`, `.dev.vars`, 개인키·DB·업로드·백업 파일은 Git에서 제외합니다.

- `DB`/`V2_DB`, `BUCKET`, `ASSETS`, `CONNECTORS`는 Cloudflare 바인딩이며 API 키가 아닙니다.
- 현재 런타임 `MODE`, `PROJECT_TAG`, `V2_PROJECT_ID`, `V2_INSTANCE_ID`와 DB 식별자는 서로 맞아야 합니다. `v2/src/safety.mjs`에서 확인합니다.
- `V2_BOOTSTRAP_SECRET`, 승인 해시·원본 버전 변수는 전환 절차 전용입니다. 일반 사용자 API는 operator/bootstrap 경로를 차단합니다.
- 레거시 `OWNER_EMAIL`, `MEMBER_LINK_KEY`, `ADMIN_LINK_KEY`, `ACCESS_SIGNING_KEY`, `VAPID_*` 참조도 보존했습니다. 현재 이름 로그인 방식에 임의로 적용하지 마세요.
- 현재 API의 푸시 키·구독·세션은 런타임 DB에서 관리하며 운영 값은 내보내지 않았습니다. 테스트의 `test-*`/`synthetic-*` 문자열은 운영 자격 증명이 아닙니다.

## 새 환경 배포

1. **새 개발용 Sites/Cloudflare 프로젝트와 빈 D1·R2**를 준비합니다. 이 저장소에는 기존 운영 프로젝트를 가리키는 배포 설정이 없습니다.
2. `.openai/hosting.json`의 `REPLACE_WITH_NEW_SITE_PROJECT_ID`와 `v2/src/safety.mjs`의 대상 식별자를 새 환경에 맞춥니다. `DB`·`BUCKET` 바인딩과 서버 변수를 설정합니다. 비밀값은 Git 파일에 쓰지 않습니다.
3. 새 빈 DB에는 `v2/migrations/001_normalized.sql`의 정규화 스키마를 사용합니다. 테스트 DB는 `setup:local`로 준비합니다. 현재 운영은 레거시 DB에서 정규화한 이력이 있으므로, 새 서비스 초기화나 데이터 이전은 `bootstrap.mjs`·`inplace.mjs`의 대상·승인·보존 검증에 맞는 별도 절차가 필요합니다. **이 저장소만으로 실제 기록을 복구할 수 없습니다.**
4. `npm run build` 결과를 확인한 뒤 새 환경을 선택하여 배포 도구에 `dist/`를 전달합니다. Sites 인증·MCP·연결 도구는 해당 호스팅 런타임이 추가로 필요합니다. main 변경으로 배포하는 자동 워크플로는 넣지 않았습니다.
5. 원격 DB 작업은 별도 대상 확인·백업 뒤 수행합니다. `drizzle/0004_v2_remove_verified_legacy.sql`과 `v2/migrations/004_drop_v1_after_verified.sql`은 **과거 전환용 삭제 코드**입니다. 일반 초기화처럼 일괄 실행하지 않습니다.

원래 실행 환경은 Cloudflare Workers 계열의 Vinext/Vite 어댑터와 Sites 인증·연결 도구입니다. 정적 호스팅에 화면만 올리면 API·DB·푸시는 동작하지 않습니다. 구체적인 DB 버전·배포 대상별 전환 검토는 별도 작업입니다.

## 자산과 공동 개발

이미지·폰트와 Tesseract JS/WASM·언어 데이터는 로컬 파일로 포함했습니다. 외부 라이브러리는 배포용 바이너리와 라이선스를 보존했습니다. 앱의 화면·서버 코드는 편집 가능한 원본이며 `public/releases/`와 `dist/`는 명령으로 재생성합니다.

기존 Sites Git 이력은 가져오지 않고, 비밀값·실제 기록을 제외한 새 이력으로 시작했습니다. 다음 작업자는 [AGENTS.md](AGENTS.md)와 [원본 상태](docs/SOURCE_STATUS.md)를 먼저 확인하세요.
