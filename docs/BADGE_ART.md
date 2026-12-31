# 교체할 계급 뱃지·트로피 그림

규칙과 연결은 끝났습니다. 아래 파일은 **임시 그림**이며, **같은 이름의 파일로 바꿔 끼우기만** 하면 적용됩니다. 코드는 고칠 필요가 없습니다.
위치: `public/achievements/` · 형식: WebP, 투명 배경, 정사각형(420×420 이상), 한 장 80KB 이하 권장

| 파일 | 이름 | 뜻 | 그림에 넣을 숫자 |
|---|---|---|---|
| `badge-phoenix2.webp` | 불사조 2연속 | 실버 | 2 |
| `badge-phoenix3.webp` | 불사조 3연속 | 골드 | 3 |
| `badge-phoenix5.webp` | 불사조 5연속 | 전설(보라) | 5 |
| `badge-phoenixes-1.webp` | 불사조 단골 브론즈 | 통산 1위 3회 | 3 |
| `badge-phoenixes-2.webp` | 불사조 단골 실버 | 통산 1위 5회 | 5 |
| `badge-phoenixes-3.webp` | 불사조 단골 골드 | 통산 1위 10회 | 10 |
| `badge-upset.webp` | 하극상 | 직전 차수 상위 계급을 가장 많이 이긴 멤버 | 없음 |
| `badge-compost1.webp` | 번데기 추락 | 처음으로 8위 | 없음 |
| `badge-compost2.webp` | 번데기 2연속 | 2경기 연속 8위 | 2 |
| `trophy-phoenix.webp` | 불사조왕 | 시즌 1위 최다 | 없음 |

- 불사조·번데기의 모습은 `public/ranks/phoenix.webp`·`compost.webp`와 같은 캐릭터로 맞춥니다.
- 2026-12-31: 7위 잡초 → 지렁이, 8위 거름 → 번데기로 이름을 바꿨습니다. 기존 연결과 획득 내역을 위해 계급 파일명 `weed.webp`·`compost.webp`, 뱃지 ID `compost1`·`compost2` 및 뱃지 파일명은 유지합니다.
- `불사조 등극`은 기존 JTFAG 불사조 메달을 쓰므로 만들지 않습니다.
- 메달 화풍은 같은 폴더의 다른 `badge-*.webp`를 따릅니다. 화면에서 50px 남짓으로 보이므로 숫자는 크게 넣습니다. `JTFAG` 글자는 넣지 않습니다.
- 이미지를 바꾼 뒤 `npm run assets:build`와 `npm test`를 실행하고 `main`에 올립니다. **이미지만 바꾸면 서버 재배포는 필요 없습니다.** 계급명처럼 서버 공용 규칙의 표시 문구까지 바꾸면 `AGENTS.md`에 따라 서버 검증·번들 생성·재배포가 필요합니다.
- `scripts/make-rank-badges.mjs`는 임시 그림을 만든 도구입니다. 다시 실행하면 교체한 그림을 덮으므로 실행하지 않습니다.
