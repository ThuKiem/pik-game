// T1, M1 (FIX-197): bản tải về trên Windows và Linux phải giống nhau từng byte; công cụ ghép cũ không ghi được vào site/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync, execFileSync} from 'node:child_process';

const git = (...a) => execFileSync('git', a, {encoding: 'utf8', maxBuffer: 1 << 26});
const bam = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const PY = ['python3', 'python'].find(c => spawnSync(c, ['--version']).status === 0);

// app/ là dự án gốc Android và iOS, công cụ của chúng nhận cả hai kiểu xuống dòng và không nằm trong danh sách offline
test('mọi tệp văn bản ngoài app/ là LF, cả trong Git lẫn trên đĩa', () => {
  const dong = git('ls-files', '--eol').trim().split('\n').map(l => /^i\/(\S+)\s+w\/(\S*)\s+attr\/(.*?)\s*\t(.+)$/.exec(l)).filter(Boolean);
  assert.ok(dong.length > 500);
  const sai = dong.filter(([, i, w, , f]) => !f.startsWith('app/') && (/crlf|mixed/.test(i) || /crlf|mixed/.test(w))).map(m => m[4]);
  assert.deepEqual(sai, []);
});

test('tệp văn bản trong danh sách offline đều có quy tắc LF, tệp nhị phân không bị đổi', () => {
  const tep = JSON.parse(fs.readFileSync('site/tai-nguyen.json', 'utf8')).tep.map(e => 'site/' + (e[0] === './' ? 'index.html' : e[0]));
  const ra = execFileSync('git', ['check-attr', '--stdin', 'text', 'eol'], {input: tep.join('\n'), encoding: 'utf8'}).trim().split('\n');
  const thuoc = {};
  for (const l of ra) { const m = /^(.*): (text|eol): (.*)$/.exec(l); (thuoc[m[1]] ??= {})[m[2]] = m[3]; }
  for (const f of tep) {
    const nhiPhan = fs.readFileSync(f).subarray(0, 8000).includes(0) || /\.(png|webp|jpg|glb|vrm|woff2|mp3)$/.test(f);
    if (nhiPhan) assert.equal(thuoc[f].text, 'unset', f + ' phải khai binary');
    else assert.deepEqual([thuoc[f].text, thuoc[f].eol], ['set', 'lf'], f + ' phải khai text eol=lf');
  }
});

test('công cụ ghép cũ từ chối ghi vào site/, kể cả đường dẫn vòng', {skip: !PY && 'máy không có Python'}, () => {
  const goc = bam('site/index.html');
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'pik-cu-'));
  try {
    const sao = path.join(tam, 'live.html');
    fs.copyFileSync('site/index.html', sao);
    const chay = (f, ...a) => spawnSync(PY, [f, ...a], {cwd: 'src', encoding: 'utf8', env: {...process.env, PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1'}});
    for (const dich of ['../site/index.html', path.resolve('site/index.html'), '../src/../site/index.html', '../site/tep-moi.html']) {
      for (const [f, ...a] of [['ghep.py', sao, 'p_dot2.js', dich], ['thay_dot2.py', dich, 'p_dot2.js'], ['chen_giai_nhom.py', dich],
        ['chen_tai_khoan.py', dich], ['add6.py', dich], ['vrm.py', dich]]) {
        const r = chay(f, ...a);
        assert.equal(r.status, 2, `${f} ${dich}: ${r.stderr}`);
        assert.match(r.stderr, /chưa ghi gì/);
      }
    }
    assert.equal(bam('site/index.html'), goc);
    assert.equal(fs.existsSync('site/tep-moi.html'), false);
    // trên bản sao thì không bị chặn (có thể vẫn báo lỗi vì mã đã khác xưa)
    assert.notEqual(chay('thay_dot2.py', sao, 'p_dot2.js').status, 2);
    // script Python nào nhận đường dẫn index.html cũng phải có khóa
    for (const f of fs.readdirSync('src').filter(f => f.endsWith('.py') && f !== 'khoa_ban_cu.py')) {
      const s = fs.readFileSync('src/' + f, 'utf8');
      if (/index\.html/.test(s) || f === 'add6.py') assert.match(s, /khoa_ban_cu/, f);
    }
  } finally { fs.rmSync(tam, {recursive: true, force: true}); }
});

test('README không còn chỉ dẫn ghép đè site/index.html', () => {
  const s = fs.readFileSync('README.md', 'utf8');
  assert.doesNotMatch(s, /python3? (ghep|thay_dot2|add6|chen_\w+|vrm)\.py/);
  assert.match(s, /nguồn duy nhất/);
});
