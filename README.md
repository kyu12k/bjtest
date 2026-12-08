# 천국 인 (bjtest)
요한계시록 1~22장(개역한글)을 단계별 빈칸·초성 학습과 모의고사로 외우는 암송 사이트. 장별 학습 페이지와 시험 대비 페이지가 모여 있습니다.

> **자세한 설명서는 `CLAUDE.md`** 입니다(구조, 채점 규칙, 방문자 수·신고 기능, 일괄 수정 방법). 이 README는 처음 열었을 때 길잡이만 합니다.

**상태**: 운영중 — 마지막 커밋 2026-12-06(22차 시험 카드 내림), 커밋 190개, 시험 일정에 맞춰 계속 페이지가 추가됨. 이 저장소는 **공개**.

## 어디서 돌아가나
- Cloudflare Pages 프로젝트 `bjtest` → https://bjtest.pages.dev
- 배포: `git push` 하면 GitHub(kyu12k/bjtest)과 연동된 Cloudflare Pages가 자동 배포(빌드 없음, 폴더 그대로). `functions/`도 함께 올라감
- 서버 기능은 두 가지뿐(Cloudflare Pages Functions + D1 데이터베이스 `bjtest-visits`): 방문자 수, 오류·불편 신고

## 구조
- `index.html` — 첫 화면(장 카드 목록, 시험 대비 특별 카드, 방문자 수)
- `bjtest1` ~ `bjtest22/` — 장별 학습 페이지(본문·문제 묶음만 들어 있음)
- `engine.js`, `engine.css` — 22개 장 페이지 공통 엔진. **고치면 22개 페이지의 `?v=` 숫자도 올려야 함**
- `exam-engine.js`, `exam-engine.css` — 최근 확인 시험 페이지 6개의 공통 엔진(같은 `?v=` 규칙)
- `bjtest*_exam*/`, `bjtest_mock/`, `bjtest_gosi*/`, `bjtest_kingdom*/` 등 — 시험 대비 페이지(일부는 아직 페이지마다 복사본)
- `nav.js` — 모든 페이지의 "처음으로"·신고 버튼, 방문 기록
- `functions/api/visit.js`, `report.js` — 방문자 수, 신고 접수
- `migrations/` — D1 표 구조, `scripts/recount_counters.sql` — 방문자 수 재계산
- `build_*.js`, `apply_*.js/py` — 페이지 생성·일괄 수정 도구(사용법은 CLAUDE.md)
- `wrangler.toml` — Pages 프로젝트·D1 연결 설정의 기준

## 로컬에서 열기/실행
- 화면만 볼 때: 설치 없이 로컬 서버로 폴더를 열면 됨
- 방문자 수·신고까지 시험할 때: `wrangler d1 migrations apply bjtest-visits --local` → `wrangler pages dev .`

## 필요한 비밀값 (Cloudflare Pages secret, 이름만)
- `TG_BOT_TOKEN`, `TG_CHAT_ID` — 신고 알림을 보낼 텔레그램 봇·채팅
- `REPORT_ADMIN_KEY` — 신고 목록 관리 페이지 열쇠
- 값은 Cloudflare Pages 설정에 있음. 확인: `npx wrangler pages secret list --project-name bjtest`. 잃어버리면 새로 발급해 다시 넣으면 됨

## GitHub에 안 올라간 것
- `.wrangler/`(로컬 테스트용 데이터베이스 상태)만 빠짐

## 알아둘 점
- 방문자 수는 읽을 때 세지 않고 미리 올려 둔 칸(`counters`)에서 읽음 — D1 무료 한도 때문. 이유와 금지 사항은 CLAUDE.md
- 다음 확인 시험 페이지는 가장 최근 시험 폴더를 복사해 데이터만 바꾸는 방식
- 다음 천국고시 대비 페이지는 `build_gosi.js`의 설정만 바꿔 다시 생성

_이 메모는 2026-12-08 코드와 문서를 읽고 정리했습니다._
