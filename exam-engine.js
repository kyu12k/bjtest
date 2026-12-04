// exam-engine.js — 인 맞음 확인 시험 페이지 공통 엔진 (빈칸 채우기 자동 채점 + 내용 시험 자가 채점)
// 각 페이지는 EXAM · blankQuestions · contentQuestions 만 정의하고 이 파일을 불러온다. 화면 틀도 여기서 만든다.
//   const EXAM = { ch: 17, sub: "12/6(일) 신 43년(22차) 인 맞음 확인 시험 · 대면" };  // sub 없으면 안내 줄 생략
// ⚠️ 이 파일이나 exam-engine.css를 고치면 시험 페이지들의 ?v= 값을 함께 올릴 것 (안 그러면 브라우저가 옛 파일을 씀)
// build_exam_engine.js로 bjtest17_exam22에서 뽑아냄 (2026-12-04)

    // 문항 수·번호 — 내용 시험 번호는 label("9.")에서 읽는다 (안내문에 번호가 빠진 시험이 있어서)
    const BLANK_N = blankQuestions.length;
    const CONTENT_N = contentQuestions.length;
    const CONTENT_RANGE = (() => {
        const nums = contentQuestions.map(q => parseInt(q.label, 10)).filter(n => !isNaN(n));
        const a = nums.length ? nums[0] : BLANK_N + 1, b = nums.length ? nums[nums.length - 1] : BLANK_N + CONTENT_N;
        return a === b ? `${a}번` : `${a}~${b}번`;
    })();
    const SUB_HTML = EXAM.sub ? `\n        <p style="color:var(--hint-color);font-size:.88rem;margin:0 0 4px">${EXAM.sub}</p>` : '';

    document.body.insertAdjacentHTML('afterbegin', `
<div id="warningModal" class="modal-overlay">
    <div class="modal-content">
        <h2>⚠️ 시험 대비 안내</h2>
        <p>계 ${EXAM.ch}장 빈칸 채우기 + 내용 시험 대비 페이지입니다.<br><br>
        <strong>빈칸 채우기(1~${BLANK_N}번)</strong>는 자동 채점됩니다.<br>
        <strong>내용 시험(${CONTENT_RANGE})</strong>은 모범답안과 비교해 자가 채점하세요.<br><br>
        쉼표(,)와 띄어쓰기 오류는 자동 보정됩니다.</p>
        <button id="amenBtn" class="btn-amen" disabled>아멘 (2초 후 활성화)</button>
    </div>
</div>

<div class="container">
    <header>
        <h1 style="font-size:1.4rem;line-height:1.4">📖 계 ${EXAM.ch}장 빈칸 채우기 시험 대비</h1>${SUB_HTML}
        <p style="color:var(--hint-color);font-size:.88rem;margin:0 0 16px">빈칸 채우기 ${BLANK_N}문제 (자동 채점) + 내용 시험 ${CONTENT_N}문제 (자가 채점)</p>

        <div class="dashboard">
            <div class="stage-column">
                <button class="btn-stage active" id="btnStage1" onclick="setMode('stage',1)">🌱 1단계 (핵심)</button>
                <button class="btn-exam" id="btnExam1" onclick="setMode('exam',1)">🏆 1단계 모의고사</button>
            </div>
            <div class="stage-column">
                <button class="btn-stage" id="btnStage2" onclick="setMode('stage',2)">🔥 2단계 (초성)</button>
                <button class="btn-exam" id="btnExam2" onclick="setMode('exam',2)">🏆 2단계 모의고사</button>
            </div>
            <div class="stage-column">
                <button class="btn-stage" id="btnStage3" onclick="setMode('stage',3)">💪 3단계 (심화)</button>
                <button class="btn-exam" id="btnExam3" onclick="setMode('exam',3)">🏆 3단계 모의고사</button>
            </div>
            <div class="stage-column">
                <button class="btn-stage" id="btnStage4" onclick="setMode('stage',4)">👑 4단계 (전체)</button>
                <button class="btn-exam" id="btnExam4" onclick="setMode('exam',4)">🏆 4단계 모의고사</button>
            </div>
        </div>

        <div class="global-controls">
            <button class="btn-dark" onclick="toggleTheme()">🌙 다크 모드</button>
            <button class="btn-dark" onclick="location.reload()" style="background-color:#0077cc;">🔄 새로고침</button>
        </div>
        <div class="global-controls" id="globalControls">
            <button class="btn-toggle" onclick="toggleAll()">👁️ 전체 정답 보기/숨기기</button>
            <button class="btn-toggle" id="roundBtn" onclick="nextRound()" style="display:none;">다음 라운드 →</button>
            <span id="roundDisplay" style="display:none;font-weight:bold;padding:6px 10px;">라운드 1/2</span>
        </div>
    </header>

    <div id="study-area">
        <div id="blank-question-list"></div>
        <div class="section-title">✏️ 내용 시험 (${CONTENT_RANGE})</div>
        <div id="content-question-list"></div>
    </div>

    <div id="exam-arena">
        <div id="exam-play-area">
            <div class="exam-header">
                <div class="exam-progress-text" id="examProgressText"></div>
                <div id="hardModeToggleRow" style="display:none;margin:8px 0;">
                    <button id="hardModeBtn" onclick="toggleHardMode()" style="padding:6px 16px;border:2px solid #e67e00;border-radius:20px;background:transparent;color:#e67e00;font-weight:bold;cursor:pointer;font-family:inherit;font-size:.88rem;transition:.2s;">🔒 심화 모드 OFF</button>
                    <span style="font-size:.8rem;color:#888;margin-left:8px;">켜면 구절 전체를 통으로 입력</span>
                </div>                <div class="exam-notice">
                    💡 <strong>빈칸(1~${BLANK_N}번)</strong> 자동 채점 · <strong>내용(${CONTENT_RANGE})</strong> 채점 후 모범답안 공개<br>
                    <span style="color:var(--primary-color);">* 쉼표(,)와 띄어쓰기 오류는 정답으로 인정됩니다!</span>
                </div>
            </div>
            <div id="exam-verses-area"></div>
            <button class="btn-next-exam" onclick="gradeAll()">채점하기 ✅</button>
        </div>
        <div id="exam-result-area" class="result-screen" style="display:none;">
            <h2>🎉 채점 결과 🎉</h2>
            <p style="font-size:.9rem;color:var(--hint-color);">빈칸 채우기 (1~${BLANK_N}번) 자동 채점</p>
            <div class="score-display" id="finalScore"></div>
            <p id="examResultMessage"></p>
            <button class="btn-retry" onclick="retryCurrentExam()">다시 도전하기</button>
            <div id="wrongListContainer" class="wrong-list"></div>
        </div>
    </div>
</div>

<button id="topBtn" onclick="scrollToTop()" title="맨 위로 가기">⬆️</button>
`);

    window.onscroll = function() {
        document.getElementById("topBtn").style.display =
            (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) ? "block" : "none";
    };
    function scrollToTop() { window.scrollTo({ top:0, behavior:'smooth' }); }

    document.addEventListener("DOMContentLoaded", () => {
        const modal = document.getElementById('warningModal');
        const amenBtn = document.getElementById('amenBtn');
        let timeLeft = 2;
        document.body.style.overflow = 'hidden';
        const timer = setInterval(() => {
            timeLeft--;
            if (timeLeft > 0) amenBtn.innerText = `아멘 (${timeLeft}초 후 활성화)`;
            else { clearInterval(timer); amenBtn.disabled = false; amenBtn.innerText = "아멘 🙏"; }
        }, 1000);
        amenBtn.addEventListener('click', () => {
            modal.style.opacity = '0';
            setTimeout(() => { modal.style.display = 'none'; document.body.style.overflow = 'auto'; }, 300);
        });
        setMode('stage', 1);
    });

    function getChosung(str) {
        const chosung = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
        let result = "";
        for (let i = 0; i < str.length; i++) {
            const code = str.charCodeAt(i) - 44032;
            if (code > -1 && code < 11172) result += chosung[Math.floor(code / 588)];
            else result += str.charAt(i);
        }
        return result;
    }

    let currentMode = 'stage', activeLevel = 1, currentRound = 1;
    const TOTAL_ROUNDS = 2;

    function setMode(mode, level) {
        scrollToTop();
        currentMode = mode; activeLevel = level;
        document.querySelectorAll('.btn-stage,.btn-exam').forEach(b => b.classList.remove('active'));
        if (mode === 'stage') {
            document.getElementById('btnStage' + level).classList.add('active');
            document.getElementById('study-area').style.display = 'block';
            document.getElementById('exam-arena').style.display = 'none';
            document.getElementById('globalControls').style.display = 'flex';
            const showRound = level === 3;
            document.getElementById('roundBtn').style.display = showRound ? 'inline-block' : 'none';
            document.getElementById('roundDisplay').style.display = showRound ? 'inline-block' : 'none';
            if (showRound) { currentRound = 1; document.getElementById('roundDisplay').innerText = `라운드 1/${TOTAL_ROUNDS}`; }
            renderStudy();
        } else {
            document.getElementById('btnExam' + level).classList.add('active');
            document.getElementById('study-area').style.display = 'none';
            document.getElementById('exam-arena').style.display = 'block';
            document.getElementById('globalControls').style.display = 'none';
            hardMode4 = false;
            const _hb = document.getElementById('hardModeBtn');
            if (_hb) { _hb.style.background = 'transparent'; _hb.style.color = '#e67e00'; _hb.textContent = '🔒 심화 모드 OFF'; }
            startExam();
        }
    }

    // ===== 학습 모드 =====
    let isAllAnswersShown = false;

    function renderStudy() {
        isAllAnswersShown = false;
        renderBlankQuestions();
        renderContentQuestions();
    }

    function buildStudyLine(line, level) {
        if (level === 1) {
            return line.replace(/\{([^}]+)\}/g, (m, ans) =>
                `<span class="blank" data-answer="${ans}" data-chosung="${getChosung(ans)}" onclick="toggleSingleBlank(this)">${ans}</span>`);
        }
        const clean = line.replace(/\{|\}/g, '');
        if (level === 2) {
            return clean.split(' ').map(w => !w ? '' :
                `<span class="blank stage2-blank" data-answer="${w}" data-chosung="${getChosung(w)}" onclick="toggleStage2Word(this)">${getChosung(w)}</span>`
            ).join(' ');
        }
        if (level === 3) {
            let wi = 0;
            return clean.split(' ').map(w => {
                if (!w) return '';
                const isBlank = (wi % TOTAL_ROUNDS) === (currentRound - 1);
                wi++;
                return isBlank
                    ? `<span class="blank" data-answer="${w}" data-chosung="${getChosung(w)}" onclick="toggleSingleBlank(this)">${w}</span>`
                    : w;
            }).join(' ');
        }
        // level 4
        return clean.split(' ').map(w => !w ? '' :
            `<span class="blank" data-answer="${w}" onclick="toggleSingleBlank(this)">${w}</span>`
        ).join(' ');
    }

    function renderBlankQuestions() {
        const list = document.getElementById('blank-question-list');
        list.innerHTML = '';
        blankQuestions.forEach((q, qi) => {
            const card = document.createElement('div'); card.className = 'quiz-card';
            const htmlContent = q.lines.map(l => buildStudyLine(l, activeLevel)).join('<br>');
            const needHint = activeLevel === 1 || activeLevel === 3;
            const ansLabel = (activeLevel === 2 || activeLevel === 4) ? '전체 정답 보기' : '정답 보기';
            const controlsHtml = (needHint ? `<button class="btn-hint" onclick="toggleHint(${qi}, this)">초성 보기</button> ` : '') +
                `<button class="btn-answer" onclick="toggleAnswer(${qi}, this)">${ansLabel}</button>`;
            card.innerHTML = `<div class="question-title">${q.label}</div><div class="question-text" id="q-${qi}">${htmlContent}</div><div class="controls">${controlsHtml}</div>`;
            list.appendChild(card);
        });
    }

    function renderContentQuestions() {
        const list = document.getElementById('content-question-list');
        list.innerHTML = '';
        contentQuestions.forEach((q, ci) => {
            const card = document.createElement('div'); card.className = 'content-card';
            card.innerHTML = `<div class="question-title">${q.label} 내용 시험</div><div class="content-q">${q.question}</div><div class="controls"><button class="btn-answer" onclick="toggleCA(${ci},this)">정답 보기</button></div><div class="content-a" id="ca-${ci}">${q.answer}</div><div class="content-src">출처: ${q.source}</div>`;
            list.appendChild(card);
        });
    }

    function toggleCA(i, btn) {
        const el = document.getElementById(`ca-${i}`);
        const shown = el.classList.contains('shown');
        el.classList.toggle('shown', !shown);
        btn.innerText = shown ? '정답 보기' : '정답 숨기기';
    }
    function toggleSingleBlank(el) {
        if (el.classList.contains('answer-mode')) { el.classList.remove('answer-mode'); el.innerText = el.classList.contains('hint-mode') ? el.dataset.chosung : el.dataset.answer; }
        else { el.classList.add('answer-mode'); el.innerText = el.dataset.answer; }
    }
    function toggleStage2Word(el) {
        if (el.classList.contains('answer-mode')) { el.className = 'blank stage2-blank'; el.innerText = el.dataset.chosung; }
        else { el.className = 'blank stage2-blank answer-mode'; el.innerText = el.dataset.answer; }
    }
    function toggleHint(qi, btn) {
        const blanks = document.getElementById(`q-${qi}`).querySelectorAll('.blank');
        const isActive = btn.classList.contains('active');
        btn.nextElementSibling.classList.remove('active'); btn.nextElementSibling.innerText = '정답 보기';
        if (!isActive) { btn.classList.add('active'); btn.innerText = '초성 끄기'; blanks.forEach(b => { b.innerText = b.dataset.chosung; b.className = 'blank hint-mode'; }); }
        else { btn.classList.remove('active'); btn.innerText = '초성 보기'; blanks.forEach(b => { b.innerText = b.dataset.answer; b.className = 'blank'; }); }
    }
    function toggleAnswer(qi, btn) {
        const blanks = document.getElementById(`q-${qi}`).querySelectorAll('.blank');
        const isActive = btn.classList.contains('active');
        if (btn.previousElementSibling?.classList.contains('btn-hint')) { btn.previousElementSibling.classList.remove('active'); btn.previousElementSibling.innerText = '초성 보기'; }
        const ansLabel = (activeLevel === 2 || activeLevel === 4) ? '전체 정답 보기' : '정답 보기';
        if (!isActive) { btn.classList.add('active'); btn.innerText = '정답 가리기'; blanks.forEach(b => { b.innerText = b.dataset.answer; b.classList.add('answer-mode'); b.classList.remove('hint-mode'); }); }
        else { btn.classList.remove('active'); btn.innerText = ansLabel; blanks.forEach(b => { if (b.classList.contains('stage2-blank')) b.innerText = b.dataset.chosung; else b.innerText = b.dataset.answer; b.classList.remove('answer-mode'); }); }
    }
    function toggleAll() {
        const btns = document.querySelectorAll('#blank-question-list .btn-answer');
        isAllAnswersShown = !isAllAnswersShown;
        btns.forEach((btn, qi) => { const active = btn.classList.contains('active'); if (isAllAnswersShown && !active) toggleAnswer(qi, btn); else if (!isAllAnswersShown && active) toggleAnswer(qi, btn); });
    }
    function nextRound() { currentRound = (currentRound % TOTAL_ROUNDS) + 1; document.getElementById('roundDisplay').innerText = `라운드 ${currentRound}/${TOTAL_ROUNDS}`; renderBlankQuestions(); }

    // ===== 모의고사 =====
    let examScore = 0, examWrongData = [];

    let hardMode4 = false;
    function toggleHardMode() {
        hardMode4 = !hardMode4;
        const btn = document.getElementById('hardModeBtn');
        btn.style.background = hardMode4 ? '#e67e00' : 'transparent';
        btn.style.color = hardMode4 ? '#fff' : '#e67e00';
        btn.textContent = hardMode4 ? '🔓 심화 모드 ON' : '🔒 심화 모드 OFF';
        startExam();
    }

    function startExam() {
        const _hmRow = document.getElementById('hardModeToggleRow');
        if (_hmRow) _hmRow.style.display = activeLevel === 4 ? 'block' : 'none';
        examScore = 0; examWrongData = []; examResults = [];
        document.getElementById('exam-play-area').style.display = 'block';
        document.getElementById('exam-result-area').style.display = 'none';
        document.getElementById('examProgressText').innerHTML =
            `[${activeLevel}단계] 모의고사 &nbsp;<span style="font-size:.7em;font-weight:normal;opacity:.8">입력한 빈칸만 채점됩니다</span>`;
        renderAllExamQuestions();
    }
    function retryCurrentExam() { setMode('exam', activeLevel); }

    function buildExamLine(line) {
        if (activeLevel === 4 && hardMode4) {
            const clean = line.replace(/\{|\}/g, '');
            return `<textarea class="exam-input" data-answer="${clean}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" rows="4" style="width:100%;box-sizing:border-box;font-size:1rem;padding:8px;border:2px solid var(--exam-color);border-radius:8px;background:transparent;color:var(--text-color);font-family:inherit;resize:vertical;line-height:1.7;text-align:left;margin:4px 0;" placeholder="구절 전체를 입력하세요"></textarea>`;
        }
        if (activeLevel === 1) {
            return line.replace(/\{([^}]+)\}/g, (m, ans) => {
                const w = (ans.length * 1.5) + 1;
                return `<input type="text" class="exam-input" style="width:${w}em" data-answer="${ans}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">`;
            });
        }
        const clean = line.replace(/\{|\}/g, '');
        let wi = 0;
        return clean.split(' ').map(word => {
            if (!word) return '';
            let isBlank = (activeLevel === 2) || (activeLevel === 4) || (activeLevel === 3 && (wi % TOTAL_ROUNDS) === 0);
            wi++;
            if (isBlank) {
                const w = (word.length * 1.2) + 1;
                const ph = activeLevel === 2 ? getChosung(word) : '';
                return `<input type="text" class="exam-input" style="width:${w}em" placeholder="${ph}" data-answer="${word}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">`;
            }
            return word;
        }).join(' ');
    }

    function renderAllExamQuestions() {
        const area = document.getElementById('exam-verses-area');
        area.innerHTML = '';

        blankQuestions.forEach((q, qi) => {
            const card = document.createElement('div'); card.className = 'quiz-card'; card.style.marginBottom = '16px';
            const linesHtml = q.lines.map(l => buildExamLine(l)).join('<br>');
            card.innerHTML = `<div class="question-title">${q.label}</div><div class="exam-verse-block" data-qidx="${qi}" style="line-height:2.2;font-size:1.05rem;">${linesHtml}</div>`;
            area.appendChild(card);
        });

        const div = document.createElement('div');
        div.innerHTML = `<div class="section-title" style="margin-top:20px;">✏️ 내용 시험 (${CONTENT_RANGE}) — 채점 후 모범답안 공개</div>`;
        area.appendChild(div);

        contentQuestions.forEach((q, ci) => {
            const card = document.createElement('div'); card.className = 'quiz-card'; card.style.marginBottom = '16px';
            card.innerHTML = `<div class="question-title">${q.label} 내용 시험</div><div class="content-q">${q.question}</div><textarea class="exam-content-textarea" rows="3" placeholder="답을 입력하세요..."></textarea><div class="exam-model-answer" id="ema-${ci}"><strong>모범 답안:</strong><br>${q.answer}<br><small style="color:#999">출처: ${q.source}</small></div>`;
            area.appendChild(card);
        });

        setTimeout(() => { const fi = area.querySelector('.exam-input,.exam-content-textarea'); if (fi) fi.focus(); }, 100);
    }

    // 아이패드 외장 키보드: 앞 칸에서 조합 중이던 마지막 글자가 다음 칸 첫 타건에 다시 붙어 나온다 (예: 노래→다음 칸 "래깅")
    // 빈 칸의 첫 타건은 자모 하나뿐이므로, 첫 입력이 앞 칸 끝 글자로 시작하는 완성 음절이면 끌려온 것 → 지우고 다시 포커스
    function guardCarry(from, to) {
        const tail = from.value.slice(-1), before = to.value;
        if (!/[가-힣]/.test(tail)) return;
        const T = tail.charCodeAt(0) - 0xAC00;
        const off = () => { to.removeEventListener('input', h); to.removeEventListener('blur', off); };
        const h = () => {
            off();
            if (!to.value.startsWith(before)) return;
            const c = to.value.charCodeAt(before.length) - 0xAC00;
            if (!(c >= 0 && c < 11172)) return;
            if (!(c === T || (T % 28 === 0 && c - c % 28 === T))) return;
            to.blur(); to.value = before;
            setTimeout(() => { to.value = before; to.focus(); }, 60);
        };
        to.addEventListener('input', h); to.addEventListener('blur', off);
    }
    function moveToInput(from, to) {
        setTimeout(() => {
            if (document.activeElement === from) from.blur();
            guardCarry(from, to);
            to.focus();
        }, 0);
    }

    document.addEventListener('keydown', e => {
        const t = e.target;
        if (e.isComposing || e.keyCode === 229) return; // 한글 조합 중에는 개입하지 않음 (글자 유실 방지)
        if (!t.matches('.exam-input')) return;
        const isSpaceNav = e.key === ' ' && t.tagName === 'INPUT' && activeLevel !== 1;
        if (e.key !== 'Enter' && !isSpaceNav) return;
        if (t.tagName === 'TEXTAREA' && e.shiftKey) return;
        e.preventDefault();
        const block = t.closest('[data-qidx]');
        if (!block) return;
        const inputs = [...block.querySelectorAll('.exam-input')];
        const idx = inputs.indexOf(t);
        if (idx >= 0 && idx < inputs.length - 1) moveToInput(t, inputs[idx + 1]);
    });

    function normGrade(s) { return normCmp(s); }

    function escapeHtml(s) {
        return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function gradeAll() {
        const _partial = [];
        document.querySelectorAll('[data-verse-idx], [data-qidx]').forEach(b => {
            const ins = [...b.querySelectorAll('.exam-input')];
            if (ins.some(i => !i.value.trim()) && !ins.every(i => !i.value.trim())) _partial.push(...ins);
        });
        if (_partial.length && !confirmEmptyBlanks(_partial)) return;
        examScore = 0; examWrongData = []; examResults = [];
        let gradedCount = 0;

        blankQuestions.forEach((q, qi) => {
            const block = document.querySelector(`[data-qidx="${qi}"]`);
            if (!block) return;
            const inputs = [...block.querySelectorAll('.exam-input')];
            if (inputs.every(inp => !inp.value.trim())) { examResults.push({ label: q.label, status: 'skip' }); return; }
            gradedCount++;
            let isCorrect = true, errors = [];
            inputs.forEach(inp => {
                if (normGrade(inp.value) !== normGrade(inp.dataset.answer)) {
                    isCorrect = false;
                    errors.push({ correct: inp.dataset.answer, wrong: inp.value || '(빈칸)' });
                }
            });
            const _t = collectExamTexts(block);
            examResults.push({ label: q.label, status: isCorrect ? 'ok' : 'wrong', user: _t.user, correct: _t.correct, correctHtml: _t.correctHtml });
            if (isCorrect) examScore++;
            else examWrongData.push({ label: q.label, lines: q.lines, errors });
        });

        contentQuestions.forEach((q, ci) => {
            const el = document.getElementById(`ema-${ci}`);
            if (el) el.classList.add('shown');
        });

        showExamResult(gradedCount);
    }

    // 일부 빈칸만 비어 있으면 표시하고 확인을 받음 (전부 비었거나 전부 채웠으면 그냥 통과). true = 계속 제출
    function confirmEmptyBlanks(inputs) {
        inputs.forEach(i => i.classList.remove('exam-empty'));
        const empty = inputs.filter(i => !i.value.trim());
        if (!empty.length || empty.length === inputs.length) return true;
        empty.forEach(i => i.classList.add('exam-empty'));
        if (confirm(`빈칸 ${empty.length}개가 비어 있습니다.\n그대로 제출할까요?`)) return true;
        empty[0].focus();
        if (empty[0].scrollIntoView) empty[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
    }
    let examResults = [];
    // 입력 블록을 문서 순서로 훑어 사용자 입력·정답을 절 단위로 재조립 (빈칸 아닌 단어는 정답 그대로)
    function collectExamTexts(block) {
        let user = '', correct = '', correctHtml = '';
        const hl = activeLevel === 1 || activeLevel === 3;
        const walk = n => {
            if (n.nodeType === 3) { user += n.textContent; correct += n.textContent; correctHtml += escapeHtml(n.textContent); return; }
            if (n.tagName === 'BR') { user += ' '; correct += ' '; correctHtml += '<br>'; return; }
            if (n.classList && n.classList.contains('exam-input')) {
                const a = n.dataset.answer || '';
                const pad = n.tagName === 'TEXTAREA' ? ' ' : '';
                user += pad + n.value + pad; correct += pad + a + pad;
                correctHtml += pad + (hl ? '<span class="correct-ans">' + escapeHtml(a) + '</span>' : escapeHtml(a)) + pad;
                return;
            }
            n.childNodes.forEach(walk);
        };
        walk(block);
        const tidy = s => s.replace(/[ \t\r\n]+/g, ' ').trim();
        user = tidy(user); correct = tidy(correct); correctHtml = tidy(correctHtml);
        const m = correct.match(/^(\d+)\s+/);
        const num = m ? m[1] : '';
        if (m) { correct = correct.slice(m[0].length); correctHtml = correctHtml.replace(/^\d+\s+/, ''); user = user.replace(/^\d+\s+/, ''); }
        return { num, user, correct, correctHtml };
    }
    // 채점·오답표시 공통 정규화: 띄어쓰기·쉼표·보이지 않는 문자 무시, 한글 NFC 통일
    function normCmp(s) {
        return (s || '').normalize('NFC').replace(/[\s​-‍⁠﻿,.·⋅、。]/g, '');
    }
    // 글자 단위 LCS 정렬: 틀린 글자(빨강)·빠뜨린 글자(주황). 쉼표·공백은 정렬에서 제외하고 공백은 정답 기준으로 복원
    function diffHtml(u, c) {
        const nu = normCmp(u);
        if (!nu) return '<span class="diff-wrong">(미입력)</span>';
        const nc = [], spaceBefore = [];
        let pend = false;
        for (const ch of (c || '').normalize('NFC').replace(/[\u200B-\u200D\uFEFF,]/g, '')) {
            if (/\s/.test(ch)) { pend = true; continue; }
            nc.push(ch); spaceBefore.push(pend); pend = false;
        }
        const m = nu.length, n = nc.length;
        const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
        for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
            dp[i][j] = nu[i - 1] === nc[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        const align = []; let i = m, j = n;
        while (i > 0 || j > 0) {
            if (i > 0 && j > 0 && nu[i - 1] === nc[j - 1]) { align.push([i - 1, j - 1]); i--; j--; }
            else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) { align.push([-1, j - 1]); j--; }
            else { align.push([i - 1, -1]); i--; }
        }
        align.reverse();
        return align.map(([ui, ci]) => {
            const sp = ci >= 0 && spaceBefore[ci] ? ' ' : '';
            if (ui >= 0 && ci >= 0) return sp + escapeHtml(nu[ui]);
            if (ui >= 0) return `<span class="diff-wrong">${escapeHtml(nu[ui])}</span>`;
            return sp + `<span class="diff-missing">${escapeHtml(nc[ci])}</span>`;
        }).join('');
    }
    function renderExamReview(container, results) {
        let html = `<h3 style="margin-top:0;">📋 절별 결과</h3><div class="verse-summary">`;
        results.forEach(r => {
            const st = r.status || (r.ok ? 'ok' : 'wrong');
            const icon = st === 'ok' ? '✅' : st === 'wrong' ? '❌' : '⬜';
            html += `<span class="vs-item vs-${st}">${icon} ${r.label}${st === 'skip' ? ' (미응답)' : ''}</span>`;
        });
        html += `</div>`;
        const wrong = results.filter(r => (r.status || (r.ok ? 'ok' : 'wrong')) === 'wrong');
        if (wrong.length) {
            html += `<h3>📝 오답 노트</h3><div class="diff-legend"><span class="diff-wrong">틀린 글자</span> · <span class="diff-missing">빠뜨린 글자</span> · 쉼표·띄어쓰기는 채점 제외</div>`;
            wrong.forEach(r => {
                html += `<div class="wrong-item"><strong>${r.label}</strong>`
                    + `<div class="diff-row"><span class="diff-lbl">정답</span><span>${r.correctHtml}</span></div>`
                    + `<div class="diff-row"><span class="diff-lbl">내 입력</span><span>${diffHtml(r.user, r.correct)}</span></div></div>`;
            });
        }
        container.innerHTML = html;
    }

    function showExamResult(gradedCount) {
        document.getElementById('exam-play-area').style.display = 'none';
        document.getElementById('exam-result-area').style.display = 'block';
        scrollToTop();

        const scoreBox = document.getElementById('finalScore');
        const skipped = blankQuestions.length - gradedCount;
        if (gradedCount === 0) {
            scoreBox.innerText = '—'; scoreBox.style.color = '#888';
            document.getElementById('examResultMessage').innerText = '입력된 문제가 없어 채점되지 않았습니다.';
        } else {
            scoreBox.innerText = `${examScore} / ${gradedCount}`;
            scoreBox.style.color = examScore === gradedCount ? '#198754' : 'var(--exam-color)';
            document.getElementById('examResultMessage').innerText =
                (examScore === gradedCount ? '🎉 빈칸 전부 정답!' : '한 단어라도 틀리면 오답 처리됩니다.')
                + (skipped > 0 ? ` (${skipped}문제 미입력 제외)` : '');
        }

        const wl = document.getElementById('wrongListContainer');
        renderExamReview(wl, examResults);

        let cHtml = `<h3 style="margin-top:24px;">✏️ 내용 시험 모범 답안</h3>`;
        contentQuestions.forEach(q => {
            cHtml += `<div class="wrong-item"><strong>${q.label}</strong> ${q.question}<div style="background:var(--answer-bg);color:var(--answer-color);padding:10px 14px;border-radius:8px;margin-top:8px;white-space:pre-wrap;">${q.answer}</div><small style="color:#999">출처: ${q.source}</small></div>`;
        });
        wl.innerHTML += cHtml;
    }

    function toggleTheme() {
        const body = document.body;
        const btn = document.querySelector('.btn-dark');
        if (body.getAttribute('data-theme') === 'dark') { body.setAttribute('data-theme','light'); btn.innerText = '🌙 다크 모드'; }
        else { body.setAttribute('data-theme','dark'); btn.innerText = '☀️ 라이트 모드'; }
    }
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme','dark');
        document.querySelector('.btn-dark').innerText = '☀️ 라이트 모드';
    }

    // 한글 IME가 스페이스를 '조합 확정'으로 처리해 keydown이 오지 않는 경우(주로 모바일) 대비:
    // 값에 공백이 들어오면 지우고 다음 칸으로 이동
    function spaceToNext(t) {
        if (!(t instanceof HTMLInputElement) || !t.classList.contains('exam-input') || activeLevel === 1) return;
        if (!/\s/.test(t.value)) return;
        t.value = t.value.replace(/\s+/g, '');
        const scope = t.closest('[data-verse-idx],[data-qidx]') || document;
        const all = [...scope.querySelectorAll('input.exam-input')];
        const i = all.indexOf(t);
        if (i > -1 && i < all.length - 1) moveToInput(t, all[i + 1]);
    }
    // 조합 중(isComposing)에 값을 고치면 키보드가 붙들고 있던 글자를 다음 칸에 다시 넣으므로, 조합이 끝난 뒤에만 처리
    document.addEventListener('input', e => { if (!e.isComposing) spaceToNext(e.target); });
    document.addEventListener('compositionend', e => { setTimeout(() => spaceToNext(e.target), 0); });
