// 오류·불편 신고 — POST: 신고 저장 후 텔레그램으로 알림 / GET ?key=관리자키: 신고 목록(HTML)
// 저장소는 D1 reports 표(migrations/0004_reports.sql). 텔레그램이 실패해도 신고는 D1에 남는다.
// 비밀값(Cloudflare Pages → 설정 → 환경 변수, 또는 wrangler pages secret put):
//   TG_BOT_TOKEN      telegram-report-bot의 봇 토큰 (같은 봇으로 메시지만 보낸다. 버튼은 달지 않는다 —
//                     콜백은 그 봇의 handle_callback으로 가버리므로)
//   TG_CHAT_ID        알림 받을 채팅 ID (본인 개인 채팅 = 그 봇의 TELEGRAM_ADMIN_CHAT_ID)
//   REPORT_ADMIN_KEY  목록 보기용 비밀키
const KST_MS = 9 * 60 * 60 * 1000;
const VID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KINDS = ['오류', '본문 오타', '불편', '건의'];
const PER_DEVICE_PER_DAY = 5;   // 같은 기기 하루 최대
const ALERTS_PER_DAY = 50;      // 텔레그램 알림 하루 최대 (넘으면 저장만)

const kstNow = () => new Date(Date.now() + KST_MS).toISOString().replace('T', ' ').slice(0, 19);
const clip = (s, n) => String(s == null ? '' : s).normalize('NFC').trim().slice(0, n);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const MAX_PHOTO = 5 * 1024 * 1024; // 브라우저에서 줄여 보내므로 보통 0.5MB 안팎

export async function onRequestPost(context) {
    const { request, env } = context;
    // 사진이 있으면 multipart(data=JSON 문자열, photo=이미지), 없으면 JSON
    let b, photo = null;
    try {
        if ((request.headers.get('Content-Type') || '').startsWith('multipart/form-data')) {
            const form = await request.formData();
            b = JSON.parse(form.get('data') || '{}');
            const f = form.get('photo');
            if (f && typeof f === 'object' && f.size > 0 && f.size <= MAX_PHOTO && /^image\//.test(f.type)) photo = f;
        } else {
            b = await request.json();
        }
    } catch (e) { return json({ ok: false, error: 'bad request' }, 400); }
    if (b && b.hp) return json({ ok: true }); // 함정 칸이 채워졌으면 자동 입력 — 저장하지 않고 성공처럼 답한다

    const vid = clip(b.vid, 36);
    const kind = KINDS.includes(b.kind) ? b.kind : '오류';
    const msg = clip(b.msg, 2000);
    const contact = clip(b.contact, 100);
    const page = clip(b.page, 300);
    const ctx = clip(typeof b.ctx === 'string' ? b.ctx : JSON.stringify(b.ctx || {}), 600);
    const ua = clip(request.headers.get('User-Agent'), 300);
    const pwa = b.pwa ? 1 : 0;
    if (!VID_RE.test(vid)) return json({ ok: false, error: 'bad vid' }, 400);
    if (msg.length < 2) return json({ ok: false, error: '내용을 적어 주세요' }, 400);

    const ts = kstNow(), day = ts.slice(0, 10);
    const db = env.DB;
    const mine = await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE vid = ?1 AND ts >= ?2')
        .bind(vid, day).first();
    if (mine && mine.n >= PER_DEVICE_PER_DAY) return json({ ok: false, error: '오늘은 신고를 더 보낼 수 없어요. 내일 다시 보내 주세요.' }, 429);

    const ins = await db.prepare(
        'INSERT INTO reports (ts, vid, kind, msg, contact, page, ctx, ua, pwa, photo) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
    ).bind(ts, vid, kind, msg, contact || null, page, ctx, ua, pwa, photo ? 'pending' : null).run();
    const id = ins.meta && ins.meta.last_row_id;

    let alerted = false;
    if (env.TG_BOT_TOKEN && env.TG_CHAT_ID) {
        const today = await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE ts >= ?1').bind(day).first();
        if (!today || today.n <= ALERTS_PER_DAY) {
            alerted = true;
            const text = [
                `📮 천국 인 신고 #${id} · ${kind}${photo ? ' · 📷' : ''}`,
                '',
                msg,
                '',
                `📄 ${page}`,
                ctxLine(ctx),
                `📱 ${deviceOf(ua)}${pwa ? ' · 앱' : ''}`,
                contact ? `✉️ ${contact}` : '',
                `🕒 ${ts.slice(5, 16)}`,
            ].filter(x => x !== '').join('\n');
            context.waitUntil(photo ? alertWithPhoto(env, db, id, text, photo) : sendText(env, text));
        }
    }
    // 알림을 못 보내면 사진을 둘 곳이 없다 — 사진 없어짐으로 표시
    if (photo && !alerted) await db.prepare("UPDATE reports SET photo = 'unsent' WHERE id = ?1").bind(id).run();
    return json({ ok: true, id });
}

const tgUrl = (env, method) => `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${method}`;

function sendText(env, text) {
    return fetch(tgUrl(env, 'sendMessage'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TG_CHAT_ID, text: text.slice(0, 4000), disable_web_page_preview: true }),
    }).catch(() => {});
}

// 사진 + 신고 내용을 한 메시지로. 사진 설명은 1024자까지라 길면 글을 먼저 보내고 사진을 따로 보낸다.
// 사진 전송이 실패하면 글만이라도 보낸다. 성공하면 file_id를 D1에 남겨 목록 페이지에서 다시 볼 수 있게 한다.
async function alertWithPhoto(env, db, id, text, photo) {
    let fileId = 'unsent';
    try {
        const long = text.length > 1024;
        if (long) await sendText(env, text);
        const fd = new FormData();
        fd.append('chat_id', String(env.TG_CHAT_ID));
        fd.append('caption', long ? `📷 신고 #${id} 첨부 사진` : text);
        fd.append('photo', photo, 'report.jpg');
        const j = await (await fetch(tgUrl(env, 'sendPhoto'), { method: 'POST', body: fd })).json();
        if (j.ok && j.result && j.result.photo && j.result.photo.length) fileId = j.result.photo[j.result.photo.length - 1].file_id;
        else if (!long) await sendText(env, text + '\n⚠️ 사진 전송 실패');
    } catch (e) {
        await sendText(env, text + '\n⚠️ 사진 전송 실패');
    }
    await db.prepare('UPDATE reports SET photo = ?1 WHERE id = ?2').bind(fileId, id).run();
}

// 목록 페이지용 — 텔레그램에 있는 사진을 받아 그대로 돌려준다
async function photoResponse(env, db, id) {
    const row = await db.prepare('SELECT photo FROM reports WHERE id = ?1').bind(id).first();
    if (!row || !row.photo || row.photo === 'pending' || row.photo === 'unsent' || !env.TG_BOT_TOKEN) return new Response('Not found', { status: 404 });
    const j = await (await fetch(tgUrl(env, 'getFile') + '?file_id=' + encodeURIComponent(row.photo))).json();
    if (!j.ok) return new Response('Not found', { status: 404 });
    const img = await fetch(`https://api.telegram.org/file/bot${env.TG_BOT_TOKEN}/${j.result.file_path}`);
    if (!img.ok) return new Response('Not found', { status: 404 });
    return new Response(img.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' } });
}

function ctxLine(ctx) {
    try {
        const c = JSON.parse(ctx);
        const parts = [];
        if (c.title) parts.push(c.title);
        if (c.mode) parts.push(c.mode === 'exam' ? '모의고사' : c.mode === 'stage' ? '학습' : c.mode);
        if (c.level) parts.push(`${c.level}단계`);
        if (c.hard) parts.push('심화');
        if (c.screen) parts.push(c.screen);
        return parts.length ? `🧭 ${parts.join(' · ')}` : '';
    } catch (e) { return ''; }
}

function deviceOf(ua) {
    const os = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android'
        : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : '기타';
    const br = /SamsungBrowser/.test(ua) ? '삼성 인터넷' : /KAKAOTALK/i.test(ua) ? '카카오톡' : /NAVER/.test(ua) ? '네이버'
        : /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari'
        : /Firefox|FxiOS/.test(ua) ? 'Firefox' : '';
    return br ? `${os} · ${br}` : os;
}

function photoHtml(r, k) {
    if (!r.photo) return '';
    if (r.photo === 'unsent') return '<div class="s">📷 사진이 있었지만 텔레그램으로 보내지 못해 남아 있지 않아요</div>';
    if (r.photo === 'pending') return '<div class="s">📷 사진 보내는 중…</div>';
    const src = `?key=${k}&photo=${r.id}`;
    return `<a href="${src}" target="_blank"><img class="ph" src="${src}" loading="lazy" alt="첨부 사진"></a>`;
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 관리자 목록 — /api/report?key=비밀키 (처리 완료: &done=번호, 되돌리기: &undo=번호, 완료 건도 보기: &all=1)
export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const key = url.searchParams.get('key') || '';
    if (!env.REPORT_ADMIN_KEY || key !== env.REPORT_ADMIN_KEY) return new Response('Not found', { status: 404 });
    const db = env.DB;
    const photoId = +url.searchParams.get('photo');
    if (photoId) return photoResponse(env, db, photoId);
    const done = +url.searchParams.get('done'), undo = +url.searchParams.get('undo');
    if (done || undo) {
        await db.prepare('UPDATE reports SET status = ?1 WHERE id = ?2').bind(done ? 'done' : 'new', done || undo).run();
        url.searchParams.delete('done'); url.searchParams.delete('undo');
        return Response.redirect(url.toString(), 303);
    }
    const all = url.searchParams.get('all') === '1';
    const { results } = await db.prepare(
        `SELECT * FROM reports ${all ? '' : "WHERE status = 'new'"} ORDER BY id DESC LIMIT 100`
    ).all();
    const k = encodeURIComponent(key);
    const rows = results.map(r => `
      <div class="r ${r.status}">
        <div class="h"><b>#${r.id} · ${esc(r.kind)}</b> <span>${esc(r.ts.slice(5, 16))}</span>
          ${r.status === 'new' ? `<a class="btn" href="?key=${k}&done=${r.id}${all ? '&all=1' : ''}">✅ 처리 완료</a>`
                               : `<a class="btn undo" href="?key=${k}&undo=${r.id}&all=1">↩ 되돌리기</a>`}</div>
        <div class="m">${esc(r.msg)}</div>${photoHtml(r, k)}
        <div class="s">📄 <a href="${esc(r.page)}" target="_blank">${esc(r.page)}</a><br>${esc(ctxLine(r.ctx))}<br>
          📱 ${esc(deviceOf(r.ua || ''))}${r.pwa ? ' · 앱' : ''}${r.contact ? `<br>✉️ ${esc(r.contact)}` : ''}</div>
      </div>`).join('') || '<p>새 신고가 없어요 🙏</p>';
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>신고 목록</title><style>
body{font-family:system-ui,sans-serif;max-width:760px;margin:0 auto;padding:16px;background:#f4f6f8;color:#222}
.r{background:#fff;border-radius:10px;padding:14px;margin:10px 0;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.r.done{opacity:.55}.h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.h span{color:#888;font-size:.85rem}
.m{white-space:pre-wrap;margin:10px 0;line-height:1.6}.s{font-size:.82rem;color:#666;line-height:1.6;word-break:break-all}
.btn{margin-left:auto;background:#2e7d32;color:#fff;padding:5px 12px;border-radius:16px;text-decoration:none;font-size:.85rem}
.btn.undo{background:#888}.ph{max-width:100%;max-height:360px;border-radius:8px;border:1px solid #ddd;margin-bottom:8px}nav a{margin-right:12px}</style></head><body>
<h2>📮 신고 목록</h2><nav><a href="?key=${k}">새 신고만</a><a href="?key=${k}&all=1">전체 보기</a></nav>${rows}</body></html>`;
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
