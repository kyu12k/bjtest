-- 오류·불편 신고 (functions/api/report.js). 개인정보는 사용자가 직접 적은 연락처(선택)뿐
CREATE TABLE IF NOT EXISTS reports (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    ts      TEXT NOT NULL,              -- KST 'YYYY-MM-DD HH:MM:SS'
    vid     TEXT NOT NULL,              -- 기기 ID (nav.js의 bj_vid)
    kind    TEXT NOT NULL,              -- 오류 / 본문 오타 / 불편 / 건의
    msg     TEXT NOT NULL,
    contact TEXT,
    page    TEXT,                       -- 신고한 페이지 주소
    ctx     TEXT,                       -- 페이지 제목·모드·단계·화면 크기 (JSON)
    ua      TEXT,
    pwa     INTEGER NOT NULL DEFAULT 0,
    status  TEXT NOT NULL DEFAULT 'new' -- new / done
);
CREATE INDEX IF NOT EXISTS idx_reports_vid_ts ON reports(vid, ts);
CREATE INDEX IF NOT EXISTS idx_reports_ts ON reports(ts);
