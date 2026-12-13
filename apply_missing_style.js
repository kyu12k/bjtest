// 오답 노트 '빠뜨린 글자'를 더 눈에 띄게: 옅은 주황 글씨 → 주황 바탕 흰 글씨 상자 (모든 페이지)
const fs = require('fs');
const OLD = [
  '.diff-missing { color: #e67e00; font-weight: bold; background: rgba(230,126,0,.15); border-radius: 2px; padding: 0 1px; }',
  '.diff-missing{color:#e67e00;font-weight:bold;background:rgba(230,126,0,.15);border-radius:2px;padding:0 1px}',
];
const NEW = '.diff-missing { color: #fff; background: #f08c00; font-weight: bold; border-radius: 3px; padding: 0 3px; margin: 0 1px; box-shadow: 0 0 0 1px #c96f00; }';
const files = ['engine.css', 'exam-engine.css', ...fs.readdirSync('.').filter(d => /^bjtest/.test(d) && fs.existsSync(d + '/index.html')).map(d => d + '/index.html')];
let n = 0;
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8'), c = 0;
  for (const o of OLD) while (s.includes(o)) { s = s.replace(o, NEW); c++; }
  if (c) { fs.writeFileSync(f, s); n++; console.log(c, f); }
}
console.log('바뀐 파일', n);
if (n !== 24) { console.error('예상 24개와 다름'); process.exit(1); }
