# 천국 인 (Cheonkuk In) — 사이트 문서

## 개요

요한계시록 전장(1~22장) 암송 학습 사이트. 개역한글 기준.  
Cloudflare Pages로 배포 (GitHub: kyu12k/bjtest).  
PWA 지원 (manifest.json + sw.js).

---

## 디렉토리 구조

```
/                          ← 루트 메인 페이지 (index.html)
  nav.js                   ← 전역 "🏠 처음으로" 플로팅 버튼 (모든 하위 페이지에서 include)
  sw.js                    ← Service Worker (no-op, 캐싱 없음)
  manifest.json            ← PWA 메타

  engine.js                ← ★ 22개 장 페이지 공통 엔진 (학습·모의고사 로직 전부)
  engine.css               ← ★ 22개 장 페이지 공통 스타일
  build_engine.js          ← 엔진을 뽑아낼 때 쓴 도구 (기록용)

  bjtest{N}/               ← 계시록 N장 개별 학습 페이지 (N = 1~22)
    index.html             ← 설정 4줄 + 본문 + 문제묶음만 (약 7KB). 로직은 engine.js
    mp3/{N}.mp3            ← 해당 장 낭독 오디오 (일부 장만 존재)

  bjtest{N}_exam/          ← 특정 장 모의고사 단독 페이지 (일부 장)
  bjtest_mock/             ← 천국고시 종합 모의고사 (1~4단계, 1~11장 통합)
  bjtest_kingdom/          ← 왕국 관련 특별 시험
  bjtest_kingdom4a/        ← 왕국 4단계 특별 시험
  bjtest_10passage_exam/   ← 10구절 특별 시험
  bjtest_1_2_exam/         ← 1~2장 통합 시험
  bjtest_5passage/         ← 5구절 핵심 시험 (계 3·12·15·18·22장)
  bjtest_gosi1031/         ← 10/31 천국고시 대비 (1단계 계3~4 · 2단계 6~8 · 3단계 10~12 · 4단계 15~18, 모든 절). build_gosi1031.js로 생성. 4단계 자문회용 문답지(25문항)는 별도 문제지 4A, ?exam=4A로 연다
  bjtest_gosi1128_{1~4}/   ← 11/28 6차 천국고시 모의고사 대비 — 단계마다 페이지 하나(1단계 계4~5 · 2단계 9~10 · 3단계 13~15 · 4단계 19~22, 모든 절). build_gosi.js로 생성. 다음 천국고시는 build_gosi.js의 GOSI만 바꿔 다시 돌린다
  bjtest_gosi4312_{1~4}/   ← 신 43년 천국고시 2차 본고사 대비 — 받은 문답지(PDF) 그대로, 단계마다 페이지 하나. build_gosi_paper.js가 gosi_paper_4312.js(문답지 옮겨 적은 데이터)로 생성. 문제지는 1단계 2개·2단계 2개·3단계 3개·4단계 3개
  diagram.js               ← ★ 전개도 연습 공용 (보기·내용·자리·백지 4단계 + 모의고사 1번 문항). 페이지는 DIAGRAM 데이터만
  bjtest1_exam4401/        ← 1/3 신 44년 1차 인 맞음 확인 시험 (계 1장 전개도·제목 2·성구 4·빈칸 5). build_seal_exam.js로 생성
  exam-engine.js           ← ★ 인 맞음 확인 시험 페이지 공통 엔진 (아래 6개). build_exam_engine.js로 뽑아냄
  exam-engine.css          ← ★ 같은 페이지들의 공통 스타일
  bjtest12_exam/ · bjtest13_exam/   ← 18차(10/11) 이전 인 맞음 확인 시험 (계 12·13장)
  bjtest14_exam19/         ← 10/25 19차 인 맞음 확인 시험 (계 14장 빈칸 7 + 내용 3)
  bjtest15_exam20/         ← 11/8 20차 인 맞음 확인 시험 (계 15:1~8 빈칸 7 + 내용 3)
  bjtest16_exam21/         ← 11/15 21차 인 맞음 확인 시험 (계 16:2~6, 8~17, 21 빈칸 7 + 내용 3)
  bjtest17_exam22/         ← 12/6 22차 인 맞음 확인 시험 (계 17:1~18 빈칸 8 + 내용 2)
  bjtest18_exam23/         ← 12/20 23차 인 맞음 확인 시험 (계 18:1~10·14~15·19~20·23~24 빈칸 8 + 내용 2). 다음 시험 템플릿은 이것
```

---

## 데이터 형식

각 장별 페이지의 JS 내 `verses{N}` 배열:

```javascript
const verses3 = [
    "1 {이기는 자}는 내 하나님 성전에 {기둥}이 되게 하리니 ...",
    "2 너는 일깨워 그 남은바 ...",
    // ...
];
```

- `{단어}` = 빈칸 처리 대상 핵심 단어
- 절 번호는 문자열 맨 앞 숫자로 표시
- 공백(띄어쓰기) 기준으로 단어 분리 → 초성/빈칸 처리에 사용

---

## 1~4단계 학습 시스템

| 단계 | 이름 | 방식 |
|------|------|------|
| 1단계 | 핵심 | `{...}` 단어만 빈칸 → 클릭 토글, 초성 보기 버튼 |
| 2단계 | 초성 | 절 번호 제외 전체 단어를 초성으로 표시 → 클릭 토글 |
| 3단계 | 심화 | 전체 단어를 홀수/짝수 인덱스로 2라운드 교대 빈칸 |
| 4단계 | 전체 | 절 번호 제외 모든 단어 빈칸 처리 |

각 단계마다 대응하는 **모의고사 모드** 존재:
- input 텍스트 박스에 타이핑 → 절 단위 채점
- 오답 노트 자동 생성
- 쉼표(,) 자동 보정

---

## 각 페이지의 핵심 JS 구조

```javascript
// 1. 원문 데이터
const versesN = ["1 {빈칸} 본문...", ...];

// 2. 퀴즈 그룹 (학습 단위)
const quizData = [
    { title: "1. 제목 계 N:A~B", content: versesN[0] + "<br>" + versesN[1] },
    ...
];

// 3. 모드 제어
function setMode(mode, level) { ... }   // 'stage' | 'exam', 1~4

// 4. 학습 렌더링
function renderQuizzes() { ... }        // quizData → 단계별 HTML 생성

// 5. 모의고사
function startExam() { ... }           // 절 단위 순차 진행
function submitExamVerse() { ... }      // 채점 + 다음 절
function showExamResult() { ... }       // 결과 + 오답 노트
```

---

## 초성 추출 함수

```javascript
function getChosung(str) {
    const chosung = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
    let result = "";
    for(let i=0; i<str.length; i++) {
        const code = str.charCodeAt(i) - 44032;
        if(code > -1 && code < 11172) result += chosung[Math.floor(code / 588)];
        else result += str.charAt(i);
    }
    return result;
}
```

---

## 루트 index.html 구조

`chapterData` 배열로 카드 목록 동적 생성:

```javascript
const chapterData = [
    // isSpecial: true → 붉은 강조 카드 (시험 대비)
    { isSpecial: true, link: "bjtest_5passage/index.html", icon: "...", badge: "...", ... },
    
    // 일반 장 카드
    { num: 1, icon: "📜", title: "..." },
    ...
    { num: 22, icon: "🌳", title: "..." }
];
```

특별 카드는 `isSpecial: true` + `link`로 직접 URL 지정.  
일반 카드는 `num`으로 `bjtest{num}/index.html` 자동 매핑.

---

## 천국고시 모의고사 (bjtest_mock)

`bjtest_mock/index.html` — 단일 파일 SPA.  
계 1~11장 전체를 1~4단계 종합 시험으로 구성.  
**데이터 구조**: `EXAMS` 객체 → 단계별(stage) → 시험별(exam key) → titleData/verseData/blankData 배열.

---

## ★ 유지보수의 핵심

### 22개 장 페이지 — engine.js 한 곳만 고친다 (2026-09-27 이후)

계시록 1~22장 페이지는 **로직과 스타일을 `/engine.js` · `/engine.css`로 뽑아냈다.**
각 페이지에는 그 장에만 해당하는 것만 남아 있다.

```html
<link rel="stylesheet" href="/engine.css?v=20260927">
…
<script>
    const CH = 3;                    // 장 번호
    const AUDIO = "mp3/3.mp3";       // 낭독 파일. 없으면 null
    const verses = [ "1 {이기는 자}는 …", … ];
    const quizData = [ { title: "…", content: verses[0] + "<br>" + verses[1] }, … ];
</script>
<script src="/engine.js?v=20260927"></script>
```

- **학습·모의고사 동작을 고칠 때는 `engine.js` 하나만** 고친다. 22개를 돌 필요가 없다
- 본문·문제묶음을 고칠 때는 그 장의 `index.html`만 고친다
- **⚠️ engine.js·engine.css를 고치면 22개 페이지의 `?v=` 값을 함께 올려야 한다.** 안 그러면 브라우저 캐시가 옛 파일을 계속 쓴다

```bash
node -e "const fs=require('fs');for(let c=1;c<=22;c++){const f='bjtest'+c+'/index.html';fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/[?]v=\d+/g,'?v=20260928'))}"
```

### 인 맞음 확인 시험 7개 — exam-engine.js 한 곳만 고친다 (2026-12-04 이후)

`bjtest12_exam` · `13_exam` · `14_exam19` · `15_exam20` · `16_exam21` · `17_exam22` · `18_exam23`는 같은 코드의 복사본이었다.
동작·화면 틀은 `/exam-engine.js` · `/exam-engine.css`로 뽑았고, 페이지(약 3KB)엔 데이터만 있다.

```html
<link rel="stylesheet" href="/exam-engine.css?v=20261204">
…
<script>
    const EXAM = { ch: 17, sub: "12/6(일) 신 43년(22차) 인 맞음 확인 시험 · 대면" };  // sub: null이면 안내 줄 생략
    const blankQuestions = [ { "label": "1. 계 17:1~2", "lines": [ "… {빈칸} …" ] }, … ];
    const contentQuestions = [ { "label": "9.", "question": "…", "answer": "…", "source": "…" }, … ];
</script>
<script src="/exam-engine.js?v=20261204"></script>
```

- **새 시험 페이지**: 가장 최근 폴더를 복사해 `<title>`·`EXAM`·두 배열만 바꾼다. 문항 수("빈칸 채우기 8문제")와 번호 범위("1~8번", "9~10번")는 엔진이 배열에서 센다. 내용 시험 번호는 `label`의 숫자를 따른다(안내문에서 번호가 빠지는 시험이 있었음)
- **⚠️ exam-engine.js·css를 고치면 7개 페이지의 `?v=`를 함께 올린다** (장 페이지의 engine.js와 같은 규칙)
- `build_exam_engine.js`는 옛 복붙 → 엔진 변환에 한 번 쓴 기록용이다. 다시 돌리지 않는다
- 엔진이 만든 화면이 변환 전과 같은지 jsdom(1~4단계 학습·정답 보기·라운드·모의고사·심화·채점·오답 노트)과 Chromium 스크린샷으로 대조했다. 12~14번은 이때 한글 입력 보호(blur 후 이동·guardCarry)가 새로 들어갔다

### 전개도형 인 맞음 시험 — `build_seal_exam.js` (2026-12-29~, 손으로 고치지 않는다)

- 시험 유형이 전개도·제목·성구·빈칸이면 이것, 빈칸+내용이면 `exam-engine.js`. 생성기의 `EXAM`(제목·절·`diagram`)만 바꿔 돌린다
- `bjtest_mock` 엔진 + `applyCommon` + `/diagram.js`. 전개도는 격자 위치(`r`·`c`·`span`)와 `ref`·`notes`로 적는다. `any: true`면 그 칸 안의 순서는 무관(요약/결론)
- 전개도 채점은 `diagram.js`의 `dnorm`: 띄어쓰기·괄호 무시, 숫자 사이 `~ - , ·`는 같은 것으로, 맨 앞 "계" 생략 가능. "1:18"과 "1:1~8"은 구분한다
- **⚠️ `diagram.js`를 고치면 `DG_VER`를 올리고 생성기를 다시 돌린다**

### 천국고시 페이지 — 생성기 두 개 (손으로 고치지 않는다)

- **범위만 받았을 때**: `build_gosi.js` — 범위의 모든 절을 제목·성구·빈칸으로 (11/28)
- **문답지를 받았을 때**: `build_gosi_paper.js` — 문답지를 `gosi_paper_{ID}.js`로 옮겨 적고 돌린다 (12월 2차 본고사)
  - 형식: 단계마다 문제지 배열, 문제지 = `titles`(장 번호) · `verses`([절, 검은 글씨로 주어진 앞부분, 전문]) · `blanks`([절, 문답지 문장 — ( )가 빈칸])
  - 성구·빈칸 문장을 개역한글 원본과 대조해 다르면 멈춘다. 문답지 오타는 데이터에서 원문대로 고치고 파일 머리에 적는다(4312: 2단계 계 6:8 "사분의 일"→"사분 일")
  - 문항 번호는 **문답지에 인쇄된 번호 그대로**다. 번호가 빠지거나 겹친 문제지는 데이터에 `nums`(제목→성구→빈칸 순)를 적는다. 없으면 1번부터. 응시자는 실제 시험지와 번호를 맞춰 보며 공부한다. 예전에 1번부터 다시 매겼다가 "천국고시랑 번호가 안 맞는다"는 신고가 들어왔다(12/22 #5, 4단계 ①은 2·3·6~13·17~25번)
- 둘 다 `bjtest_mock` 엔진 + `build_gosi.js`의 `applyCommon`(한글 입력 보호·결과 가독성 등)을 쓴다. 엔진 쪽 공통 수정은 `applyCommon`에 넣고 두 생성기를 다시 돌린다
- 단계당 문제지는 최대 4개(엔진이 `s-1`~`s-4`만 본다)
- 이름에 '예상문제'라고 쓰지 않는다(사용자 지시) — 문답지 제목이 그래도 "○차 본고사 대비" 등으로

### 나머지 시험 페이지 — 아직 복붙이다

`bjtest{N}_exam`(4~9·11·14·1_2) · `bjtest_mock` · `bjtest_kingdom*` · `bjtest_5passage` 등은 구조가 제각각이라 엔진을 쓰지 않는다.
이쪽 공통 기능을 고치려면 **여전히 전부 고쳐야 한다.** 커밋 이력의 「(36개 페이지)」가 그 흔적이다.

**방법: 일괄 적용 스크립트를 쓴다.**

```bash
node apply_stage4.js          # 예시 — 옛 문자열을 찾아 새 문자열로 바꾸고 모든 폴더에 적용
```

`apply_stage4*.js` / `apply_stage4.py`가 과거에 쓴 실물 예시다. 새 일괄 수정을 할 때는 이 패턴을 따른다:

1. 한 장(예: `bjtest3/index.html`)에서 먼저 고쳐 **동작을 확인**한다
2. 바꿀 **옛 문자열 / 새 문자열** 쌍을 스크립트에 적는다
3. 모든 `bjtest*/index.html`을 돌며 치환하고, **바뀐 개수를 출력**한다
4. 개수가 예상과 다르면 멈춘다 — 어떤 장은 문자열이 조금 다를 수 있다
5. 커밋 메시지에 **몇 개 페이지에 적용했는지 적는다** (`… (36개 페이지)`)

> 한 장만 고치고 넘어가면 나머지에서 그 버그가 계속 살아 있게 된다. 실제로 여러 번 겪었고,
> 2026-09 점검에서 20~22장만 괄호를 무시하고 있었고, 21개 장의 「마스터」 축하가 아직 3단계 기준인 것이 발견됐다.

**공통 파일은 예외** — `nav.js`(플로팅 홈 버튼)·`sw.js`·`manifest.json`은 루트에 하나뿐이라 한 번만 고치면 된다.

---

## 채점 규칙 (모든 페이지 공통)

```javascript
// 정규화 — 공백 · 보이지 않는 문자 · 쉼표 · 마침표 · 가운뎃점 · 한중일 문장부호를 무시
function normCmp(s) {
    return (s || '').normalize('NFC').replace(/[\s\u200B-\u200D\u2060\uFEFF,.\u00B7\u22C5\u3001\u3002]/g, '');
}
// 비교 직전에 괄호도 떼어낸다
const cleanUser = userAnswer.trim().replace(/[,()]/g, '');
```

- **띄어쓰기·쉼표·마침표·괄호는 채점에서 무시**한다. 보이지 않는 문자(zero-width)도 제거하고 한글은 NFC로 통일
- **채점과 오답 표시가 같은 정규화를 써야 한다.** 둘이 어긋나면 "맞았다는데 빨갛게 표시"가 난다 (2026 커밋에서 실제로 통일한 이력)
- 오답 노트는 글자 단위 LCS로 **틀린 글자(빨강)·빠뜨린 글자(주황)**를 구분한다

---

## 방문자 수 (서버 기능 — 이 사이트의 유일한 백엔드)

메인 페이지 상단. 평소엔 한 줄 요약(`👥 오늘 · 이번 주 · 이번 달 ▾`), 누르면 3칸×2줄 표가 펼쳐진다: 위 `오늘 · 이번 주 · 이번 달`, 아래 `어제 · 지난 주 · 지난 달`(0이면 빈칸). `<details>` 요소, 펼침 상태는 `localStorage.bj_vc_open`에 기억.

- `functions/api/visit.js` — Cloudflare Pages Functions. `POST {vid}` = 오늘 방문 기록 후 집계, `GET` = 집계만
- 기록은 `nav.js`의 `bjVisit()`이 **모든 페이지에서** 한다(메인은 `<head>`에서 nav.js를 불러 표시용으로 호출). 기기마다 `localStorage.bj_vid`에 랜덤 UUID, 오늘 기록했으면 `bj_vday`에 날짜를 남겨 같은 날엔 요청 자체를 보내지 않는다
- 주·월·지난 달은 기간 내 고유 ID 수(같은 기기는 기간 안에서 한 번만). 아래 `counters` 방식으로 센다. 날짜는 KST, 주는 월요일 시작. 지난 달은 0이면 숨김
- 기록은 2026-10-14부터(`TRACKING_START`). 집계 시작 전부터 걸친 지난 주·지난 달은 실제로 센 기간을 붙인다(`지난 주 10/14~10/18`, `지난 달 10/14~10/31`). 꽉 찬 달은 `11월`
- 저장소: D1 `bjtest-visits`. `visits(day, vid)` = 기기별 하루 한 줄(70일 지나면 자동 삭제), `counters(k, n)` = 미리 올려 둔 집계 칸. 개인정보 없음

### ⚠️ 집계는 읽을 때 세지 않는다 — `counters`에 올려 둔다 (2026-10-17 결정)
- **이유**: D1 무료 한도는 하루 읽기 500만 행. 처음엔 조회마다 `COUNT(DISTINCT vid)`를 기간별로 돌려 1회 약 3,100행을 읽었고, 모든 페이지에서 부르게 된 뒤 하루 474만 행(10/16 대시보드 3.98M/5M)까지 올라갔다. 행이 쌓일수록 커져 곧 매일 한도를 넘는 구조였다. 한도를 넘으면 그날 D1 요청이 오류가 나고 UTC 0시(KST 9시)에 풀린다
- **방식**: POST는 한 batch(= 한 트랜잭션)로 ① 칸 올리기 ② `INSERT OR IGNORE INTO visits` ③ 칸 읽기를 보낸다
  - `d:`·`w:`·`m:` 칸은 각각 "그 기기의 기록이 [기간 시작일, 오늘] 안에 아직 없을 때"만 +1 (`idx_visits_vid_day` 색인으로 1~2행). visits INSERT보다 먼저 실행하므로 오늘 첫 방문만 센다 → 기간 내 서로 다른 기기 수와 같다
  - **한 트랜잭션이어야 한다.** 처음엔 기록과 칸 올리기를 따로 보내서, 기록만 되고 칸 올리기가 실패한 방문이 영영 안 세지는 일이 있었다(10/17 하루 칸·10/12 주 칸이 1씩 모자랐음, 10/19 수정). 같은 기기의 동시 요청도 하나만 센다
  - 읽기는 `counters`에서 키 6개(오늘·어제 `d:`, 이번 주·지난 주 `w:`, 이번 달·지난 달 `m:`)만
- **측정(실제 Cloudflare)**: 조회 1회 3,108행 → GET 12행, POST 15~18행
- **하지 말 것**: 화면·API에서 `visits`를 `COUNT`로 세는 코드를 다시 넣지 말 것. 새 집계가 필요하면 `counters`에 키를 추가하는 방식으로
- **`counters`는 지우지 않는다**(한 달에 키 30여 개). `visits` 정리(70일)는 주·월 확인 범위(최대 한 달)보다 길어 영향 없음
- **숫자가 어긋났을 때**: `wrangler d1 execute bjtest-visits --remote --file scripts/recount_counters.sql` — visits에서 날짜 칸 전부(최근 70일)와 이번·지난 주, 이번·지난 달 칸을 다시 세어 덮어쓴다(여러 번 돌려도 안전, visits 크기만큼 읽음)
- **앱(PWA)으로 연 기기 (화면엔 없음, 운영자 확인용)**: `nav.js`가 POST에 `pwa`(display-mode: standalone 또는 iOS navigator.standalone)를 실어 보내고, `visits.pwa`에 그날 첫 방문의 모드를 남긴다. 칸: `ad:날짜`(그날 앱으로 연 기기), `am:YYYY-MM`(그 달 한 번이라도 앱으로 연 기기). **https://bjtest.pages.dev/api/visit 를 열면 `app` 항목**으로 보인다. 2026-10-29부터 집계(`APP_TRACKING_START`), 그 이전 기록은 pwa=0
- **사용량 확인**: `wrangler d1 info bjtest-visits`의 `rows_read_24h` (또는 대시보드 → D1 → bjtest-visits → Metrics)
- `wrangler.toml`이 Pages 프로젝트 설정의 기준이 된다(바인딩 `DB`). 대시보드에서 바인딩을 바꾸지 말고 이 파일을 고칠 것
- 스키마 변경: `migrations/`에 새 파일 추가 → `wrangler d1 migrations apply bjtest-visits --remote`
- 로컬 테스트: `wrangler d1 migrations apply bjtest-visits --local` 후 `wrangler pages dev .` (`.wrangler/`는 gitignore)

---

## 💬 오류·불편 신고 (2026-12-04~)

- 모든 페이지 오른쪽 아래 💬 버튼(`nav.js`, "처음으로" 왼쪽. 메인은 그 자리). 종류(오류/본문 오타/불편/건의)·내용·연락처(선택)
- `functions/api/report.js` — `POST`: D1 `reports` 표에 저장(`migrations/0004_reports.sql`) 후 텔레그램 알림. 페이지 주소·제목·모드(`currentMode`/`activeLevel`/`hardMode4` 전역값이 있으면)·기기·앱 여부가 자동으로 붙는다
- **알림은 telegram-report-bot의 같은 봇 토큰으로 `sendMessage`만 한다.** 봇 코드(Railway)는 건드리지 않음. 인라인 버튼을 달면 콜백이 그 봇의 `handle_callback`으로 가니 달지 말 것
- 비밀값(Pages secret): `TG_BOT_TOKEN`, `TG_CHAT_ID`(본인 개인 채팅), `REPORT_ADMIN_KEY`. 확인: `npx wrangler pages secret list --project-name bjtest`
- 목록·처리 완료: `https://bjtest.pages.dev/api/report?key=비밀키` (`&all=1` 완료 건 포함)
- **사진 1장 첨부**(12/4~): 브라우저에서 긴 변 2000px JPEG로 줄여(EXIF 제거) multipart로 보낸다. 사진은 텔레그램 `sendPhoto`로만 보내고 D1 `reports.photo`엔 file_id만(`0005`). 목록 페이지는 `&photo=번호`로 텔레그램에서 받아 보여 준다. 알림을 못 보내면 사진은 남지 않음(`unsent`)
- 제한: 같은 기기 하루 5건, 텔레그램 알림 하루 50건(넘으면 저장만), 숨은 함정 칸(hp)

---

## 배포

```bash
git add .
git commit -m "커밋 메시지 (N개 페이지)"
git push   # → GitHub(kyu12k/bjtest) → Cloudflare Pages 자동 빌드/배포
```

- 캐싱이 없다 (`sw.js`는 아무것도 가로채지 않는 no-op). 푸시하면 바로 반영된다 (`functions/`도 함께 배포됨)
- `.nojekyll`이 있어야 `_`로 시작하는 폴더도 서빙된다

---

## 작업할 때

- 장 페이지는 7KB 안팎(엔진 분리 후), 시험 페이지는 40~119KB다. 수정 전에 어느 쪽인지 먼저 확인
- 본문 데이터는 **개역한글**이다. 다른 번역 표현을 섞지 않는다
- `{중괄호}`는 1단계 빈칸 대상 표시다. 본문을 고칠 때 중괄호를 잃지 않도록 주의
- 시험 폴더(`bjtest{N}_exam`, `bjtest_mock` 등)는 학습 페이지와 구조가 조금씩 다르다. 일괄 스크립트를 돌리기 전에 대상 목록을 확인
