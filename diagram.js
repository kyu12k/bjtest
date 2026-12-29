// diagram.js — 전개도 연습 (공용). 페이지는 DIAGRAM 데이터만 정의하고 이 파일을 본 스크립트보다 먼저 부른다.
// build_seal_exam.js가 bjtest_mock 엔진에 연결한다 (전개도 탭 #dgView + 모의고사 1번 문항).
// ⚠️ 고치면 build_seal_exam.js의 DG_VER를 올리고 생성기를 다시 돌릴 것
//
// const DIAGRAM = {
//   top: '배도', left: '이 일', right: '후(계 4:1)',      // 위 굵은 줄 제목 · 가운데 점선 양쪽
//   cols: '.7fr 1fr 1fr 1.15fr', line: 3, rows: 4,         // 격자. line = 점선 바로 오른쪽 칸 번호
//   items: [ { r: 1, c: 1, span: 2, ref: '계 1:1~8', notes: ['요약','결론'], any: true }, … ]  // any = 순서 무관
// };
(() => {
const css = `
.dg-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}
.dg-steps button{padding:9px 2px;border:2px solid var(--blank-bg);background:var(--card);color:var(--txt);font-size:.86rem;line-height:1.35}
.dg-steps button.active{background:var(--p);border-color:var(--p);color:#fff}
.dg-note{font-size:.88rem;color:var(--sub);margin:0 2px 12px;word-break:keep-all}
.dg-card{background:var(--card);border-radius:12px;padding:16px 10px;margin-bottom:12px;box-shadow:0 2px 6px rgba(0,0,0,.06)}
.dg-top{display:flex;align-items:center;gap:10px;font-weight:bold;font-size:1.15rem;margin-bottom:12px}
.dg-top::before,.dg-top::after{content:'';flex:1;border-top:3px solid var(--txt)}
.dg-top>*{flex:0 0 auto}
.dg-top .dg-f{width:6em}
.dg-grid{display:grid;gap:14px 0;align-items:start}
.dg-line{border-left:2px dashed var(--sub);pointer-events:none;align-self:stretch}
.dg-cell{padding:0 5px;min-width:0;font-size:.95rem;line-height:1.5;word-break:keep-all}
.dg-cell.l{text-align:right;font-weight:bold}.dg-cell.r{font-weight:bold}
.dg-ref{white-space:nowrap}
.dg-notes{display:flex;flex-wrap:wrap;gap:4px}
.dg-chip{color:var(--p);font-weight:bold;cursor:pointer;border-bottom:2px solid var(--blank-bg);border-radius:4px;padding:1px 3px;white-space:nowrap;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.dg-chip.hide{color:transparent;background:var(--blank-bg);border-bottom-color:var(--p)}
.dg-chip.cs{color:var(--hint-c);background:var(--hint-bg)}
.dg-f{flex:1 1 0;min-width:0;display:block;font-weight:normal}
.dg-f .dg-inp{font-size:16px;padding:3px 1px;text-align:center;border-radius:0;box-sizing:border-box;min-width:0}
.dg-f .dg-inp.ok{border-bottom-color:#198754;background:rgba(25,135,84,.12)}
.dg-f .dg-inp.bad{border-bottom-color:var(--red);background:rgba(229,62,62,.12)}
.dg-fix{display:block;font-size:.8rem;font-weight:bold;color:#198754;text-align:center;line-height:1.3}
.dg-slot{display:block;width:100%;min-height:52px;padding:4px 2px;border:2px dashed var(--sub);border-radius:8px;background:transparent;color:var(--txt);font-size:.88rem;line-height:1.35;word-break:keep-all}
.dg-top .dg-slot{width:6em;min-height:38px}
.dg-slot.full{border-style:solid;border-color:var(--p);background:var(--sec-bg)}
.dg-slot.ok{border-color:#198754;background:rgba(25,135,84,.12)}
.dg-slot.bad{border-color:var(--red);background:rgba(229,62,62,.12)}
.dg-slot small,.dg-pick small{display:block;color:var(--p);font-size:.95em}
.dg-pool{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:12px;min-height:46px}
.dg-pick{border:2px solid var(--p);background:var(--card);color:var(--txt);font-size:.9rem;line-height:1.35;padding:6px 10px}
.dg-pick.sel{background:var(--hint-bg);border-color:#f08c00;box-shadow:0 0 0 2px #f08c00}
.dg-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:4px 0 12px}
.dg-btns button{padding:10px 16px}
.dg-score{text-align:center;font-weight:bold;margin:6px 0 12px}
.dg-hard{border:2px solid #e67e00;background:transparent;color:#e67e00;border-radius:20px;margin-bottom:12px}
.dg-hard.on{background:#e67e00;color:#fff}
@media print{#dgView{display:none!important}.dg-line{border-color:#000}.dg-top::before,.dg-top::after{border-color:#000}.dg-card{box-shadow:none}}
`;
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

const D = DIAGRAM;
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// 띄어쓰기·괄호·쉼표 무시, 숫자 사이 이음표(~ - , ·)는 모두 같은 것으로, 맨 앞 "계"는 있어도 없어도 됨
const dnorm = s => (s || '').normalize('NFC')
    .replace(/[\s\u200B-\u200D\u2060\uFEFF()]/g, '')
    .replace(/(\d)장?[~\-,.·⋅∼〜～–—]+(?=\d)/g, '$1~')
    .replace(/[,.·⋅]/g, '').replace(/^(요한)?계(시록)?/, '');

// 전개도 한 장. f(칸 종류, 정답, 묶음) → 그 자리에 들어갈 HTML
function board(top, side, item) {
    const cell = (cls, r, c, span, h) => `<div class="dg-cell ${cls}" style="grid-row:${r};grid-column:${c}/span ${span}">${h}</div>`;
    return `<div class="dg-top">${top(D.top)}</div><div class="dg-grid" style="grid-template-columns:${D.cols}">`
        + `<div class="dg-line" style="grid-column:${D.line};grid-row:1/span ${D.rows + 1}"></div>`
        + cell('l', 1, D.line - 1, 1, side(D.left, 1)) + cell('r', 1, D.line, 2, side(D.right, 2))
        + D.items.map((x, i) => cell('', x.r + 1, x.c, x.span || 1, item(x, i))).join('') + '</div>';
}
const wrapNotes = h => `<div class="dg-notes">${h}</div>`;
const chip = w => `<span class="dg-chip" data-a="${esc(w)}" onclick="dgChip(this)">(${esc(w)})</span>`;
const inp = (a, g = '') => `<span class="dg-f" style="flex-grow:${a.length + 2}"><input type="text" class="line-inp dg-inp" data-a="${esc(a)}" data-g="${g}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></span>`;
const viewBoard = () => board(t => `<span>${esc(t)}</span>`, esc, x => `<div class="dg-ref">${esc(x.ref)}</div>` + wrapNotes(x.notes.map(chip).join('')));
const inputBoard = full => board(
    t => full ? inp(t) : `<span>${esc(t)}</span>`,
    t => full ? inp(t) : esc(t),
    (x, i) => (full ? inp(x.ref) : `<div class="dg-ref">${esc(x.ref)}</div>`) + wrapNotes(x.notes.map(n => inp(n, x.any ? 'g' + i : '')).join('')));

// 칸마다 { el, u, a, ok }. any 묶음은 순서와 상관없이 짝을 맞춘다. 돌려주는 순서는 정답 순서
function check(root) {
    const els = [...root.querySelectorAll('.dg-inp')], out = [], done = new Set();
    els.forEach(el => {
        const g = el.dataset.g;
        if (!g) { out.push({ el, u: el.value, a: el.dataset.a, ok: dnorm(el.value) === dnorm(el.dataset.a) }); return; }
        if (done.has(g)) return;
        done.add(g);
        const group = els.filter(e => e.dataset.g === g), answers = group.map(e => e.dataset.a), res = answers.map(() => null);
        const left = group.filter(e => {
            const k = answers.findIndex((a, i) => !res[i] && dnorm(a) === dnorm(e.value));
            if (k < 0) return true;
            res[k] = { el: e, u: e.value, a: answers[k], ok: true };
        });
        answers.forEach((a, i) => { if (!res[i]) { const e = left.shift(); res[i] = { el: e, u: e.value, a, ok: false }; } });
        out.push(...res);
    });
    return out;
}

// ─── 전개도 탭 ───
const STEPS = ['1단계<br>보기', '2단계<br>내용', '3단계<br>자리', '4단계<br>백지'];
const NOTES = [
    '전체 그림을 눈에 익힌 뒤, <b>모두 가리고</b> 파란 글씨를 떠올려 보세요. 하나씩 눌러도 가려집니다.',
    '장·절을 보고 <b>파란 글씨</b>를 채우세요. 괄호는 쓰지 않아도 됩니다.',
    '아래 카드를 누른 다음 들어갈 <b>자리</b>를 누르세요. 놓은 카드를 다시 누르면 빠집니다.',
    '선만 보고 <b>제목·장절·내용</b>을 모두 채우세요. 이음표는 ~ 와 - 아무거나 되고, 띄어쓰기는 채점하지 않습니다.',
];
let step = 1, cards = [], placed = [], sel = null, graded = false;
const view = () => document.getElementById('dgView');

window.dgStep = n => {
    step = n;
    const btns = n === 1
        ? '<button class="btn-gray" onclick="dgAll(\'hide\')">🙈 모두 가리기</button><button class="btn-hint" onclick="dgAll(\'cs\')">초성 보기</button><button class="btn-ans" onclick="dgAll(\'\')">모두 보기</button>'
        : '<button class="btn-ans" onclick="dgGrade()">✅ 채점하기</button><button class="btn-gray" onclick="dgStep(' + n + ')">🔄 처음부터</button>';
    view().innerHTML = '<div class="dg-steps">' + STEPS.map((s, i) => `<button class="${i + 1 === n ? 'active' : ''}" onclick="dgStep(${i + 1})">${s}</button>`).join('') + '</div>'
        + `<p class="dg-note">${NOTES[n - 1]}</p>`
        + (n === 3 ? '<div class="dg-pool"></div>' : '')
        + `<div class="dg-card">${n === 1 ? viewBoard() : n === 3 ? '' : inputBoard(n === 4)}</div><div class="dg-score" aria-live="polite"></div><div class="dg-btns">${btns}</div>`;
    if (n === 3) {
        cards = [{ t: D.top }, { t: D.left }, { t: D.right }, ...D.items.map(x => ({ t: x.ref, n: x.notes }))].map((c, id) => ({ ...c, id }));
        placed = cards.map(() => null); sel = null; graded = false;
        cards.order = cards.map(c => c.id).sort(() => Math.random() - .5);
        drawSlots();
    }
};
window.dgOpen = () => { if (!view().innerHTML) dgStep(1); };

const setChip = (el, m) => {
    el.className = 'dg-chip' + (m ? ' ' + m : '');
    el.textContent = '(' + (m === 'cs' ? getCS(el.dataset.a) : el.dataset.a) + ')';
};
window.dgChip = el => setChip(el, el.classList.contains('hide') || el.classList.contains('cs') ? '' : 'hide');
window.dgAll = m => view().querySelectorAll('.dg-chip').forEach(el => setChip(el, m));

// 3단계 — 카드를 누르고 자리를 누른다 (끌기 없음)
const cardHtml = c => esc(c.t) + (c.n ? `<small>(${c.n.map(esc).join('), (')})</small>` : '');
function drawSlots() {
    const slot = i => {
        const c = placed[i] === null ? null : cards[placed[i]], ok = c && c.id === i;
        const cls = c ? 'full' + (graded ? (ok ? ' ok' : ' bad') : '') : graded ? 'bad' : '';
        return `<button class="dg-slot ${cls}" aria-label="${c ? '' : '빈 자리'}" onclick="dgSlot(${i})">${c ? cardHtml(c) : ''}</button>`
            + (graded && !ok ? `<span class="dg-fix">${esc(cards[i].t)}</span>` : '');
    };
    view().querySelector('.dg-card').innerHTML = board(() => `<span>${slot(0)}</span>`, (t, i) => slot(i), (x, i) => slot(i + 3));
    view().querySelector('.dg-pool').innerHTML = cards.order.filter(id => !placed.includes(id))
        .map(id => `<button class="dg-pick${sel === id ? ' sel' : ''}" onclick="dgPick(${id})">${cardHtml(cards[id])}</button>`).join('');
}
const unlock = () => { // 채점 뒤 다시 만지면 맞은 카드만 남긴다
    if (!graded) return;
    graded = false; placed = placed.map((id, i) => id === i ? id : null); sel = null;
    view().querySelector('.dg-score').textContent = '';
};
window.dgPick = id => { unlock(); sel = sel === id ? null : id; drawSlots(); };
window.dgSlot = i => {
    if (graded) { unlock(); drawSlots(); return; }
    const old = placed[i];
    placed[i] = sel;            // 고른 카드가 없으면 빼기만 한다
    sel = null;
    if (old === null && placed[i] === null) return;
    drawSlots();
};

window.dgGrade = () => {
    const score = view().querySelector('.dg-score');
    let ok, total;
    if (step === 3) {
        if (placed.every(p => p === null)) { alert('아직 놓은 카드가 없습니다.'); return; }
        graded = true; sel = null; drawSlots();
        total = cards.length; ok = placed.filter((p, i) => p === i).length;
    } else {
        const ins = [...view().querySelectorAll('.dg-inp')], empty = ins.filter(i => !i.value.trim()).length;
        if (empty === ins.length) { alert('아직 입력한 답이 없습니다.'); return; }
        if (empty && !confirm(`비어 있는 칸이 ${empty}개 있습니다. 그대로 채점할까요?`)) return;
        const res = check(view());
        clearMarks(view());
        res.forEach(r => {
            r.el.classList.add(r.ok ? 'ok' : 'bad');
            if (!r.ok) r.el.insertAdjacentHTML('afterend', `<span class="dg-fix">${esc(r.a)}</span>`);
        });
        total = res.length; ok = res.filter(r => r.ok).length;
    }
    score.innerHTML = ok === total ? `🎉 ${total}개 모두 맞았습니다!`
        : `${total}개 중 ${ok}개 맞음 <button class="btn-change" onclick="dgRetry()">❌ 틀린 것만 다시</button>`;
};
const clearMarks = root => {
    root.querySelectorAll('.dg-fix').forEach(e => e.remove());
    root.querySelectorAll('.dg-inp').forEach(e => e.classList.remove('ok', 'bad'));
};
window.dgRetry = () => {
    if (step === 3) { unlock(); drawSlots(); return; }
    const bad = [...view().querySelectorAll('.dg-inp.bad')];
    clearMarks(view()); bad.forEach(e => { e.value = ''; });
    view().querySelector('.dg-score').textContent = '';
    if (bad[0]) bad[0].focus();
};

// ─── 모의고사 1번 문항 ───
let hard = false; // 심화: 파란 글씨만이 아니라 백지에 전부
window.dgExamCard = key => {
    if (key === '__retry__' && !wrongPool.some(w => w.type === 'diagram')) return '';
    return `<div class="ecard dg-exam" style="padding:18px 10px"><div class="eqlabel">1. 전개도의 빈칸을 채우시오.</div>`
        + `<button class="dg-hard" onclick="dgHard(this)"></button><div class="dg-board"></div></div>`;
};
const fillExam = () => {
    const c = document.querySelector('#e-body .dg-exam'); if (!c) return;
    const b = c.querySelector('.dg-hard');
    b.classList.toggle('on', hard);
    b.textContent = hard ? '🔓 심화 ON — 백지에 전부 쓰기' : '🔒 심화 OFF — 파란 글씨만';
    c.querySelector('.dg-board').innerHTML = inputBoard(hard);
};
window.dgExamReady = fillExam;
window.dgHard = () => {
    if ([...document.querySelectorAll('#e-body .dg-inp')].some(i => i.value.trim()) && !confirm('전개도에 쓴 답이 지워집니다. 바꿀까요?')) return;
    hard = !hard; fillExam();
};
// 엔진 채점에 전개도 한 문항을 더한다. partial이면 다 채웠을 때만
window.dgExamGrade = (score, total, wrongs, partial) => {
    const c = document.querySelector('#e-body .dg-exam');
    if (!c) return [score, total];
    const res = check(c);
    if (partial && res.some(r => !r.u.trim())) return [score, total];
    if (res.every(r => r.ok)) return [score + 1, total + 1];
    const b = t => hard ? `{${t}}` : t;
    const raw = `${b(D.top)}<br>${b(D.left)} / ${b(D.right)}<br>` + D.items.map(x => `${b(x.ref)} ${x.notes.map(n => `{${n}}`).join(', ')}`).join('<br>');
    wrongs.unshift({ type: 'diagram', label: '1. 전개도', brs: res.map(r => ({ u: r.u.trim(), a: r.a, ok: r.ok })), data: { raw } });
    return [score, total + 1];
};
})();
