// Danh sách tài nguyên để bản PWA đã cài chơi được khi mất mạng: site/tai-nguyen.json.
// site/cai-game.js đọc tệp này rồi tải trước từng tệp qua service worker (site/sw.js lưu vào bộ nhớ đệm).
// Chạy lại sau khi thêm, xóa, đổi tên hoặc sửa nội dung tệp trong danh sách:   node scripts/tai-nguyen.mjs
// Kiểm thử src/sw.test.mjs báo lỗi nếu danh sách lệch với các tệp thật.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {CH, MO} from '../site/nhan-vat.mjs';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));

// Không tải trước: tệp chỉ máy chủ web dùng, trang riêng không phải game, giấy tờ, và tệp game không dùng.
const BO = [
  /^_headers$/, /^_routes\.json$/, /^_worker\.js$/, /^sw\.js$/, /^tai-nguyen\.json$/,
  /^shop\//, /^rewards\//, /^(shop-api|shop-catalog|rewards-api)\.mjs$/,
  /(^|\/)(LICENSE|NGUON\.md)$/, /\.(md|py|map)$/,
  /^world-tour-preview\.(html|mjs)$/, // trang xem thử màn Tour, game không dùng
  /^do-may\.js$/, // chế độ đo ?do=1, chỉ người làm game dùng
];
// Nhân vật ẩn (tệp ở an/, hình ô và mặt vợt của Bộ Basic): chỉ tải khi gặp ở World Tour (docs/nhan-vat-an.md); mất mạng thì đánh với đối thủ thường.
// Người đã mở (MO) thì tải trước như chín người kia.
const AN = Object.getOwnPropertyNames(CH).filter(k => CH[k].an);
export const cua = p => AN.find(k => new RegExp('(^|[/-])' + k + '([-.]|$)').test(p));
export const cat = (p, mo = MO) => p.startsWith('an/') ? !mo.includes(cua(p)) : /^items\/(o\/(bo|mu|vot|giay|vo|bang|kinh)|mat\/vot)-basic-/.test(p) && !!cua(p) && cua(p) !== 'mrpick' && !mo.includes(cua(p));
// Thứ tự tải: phần cần để mở game và vào trận trước, mô hình nhân vật sau, ảnh cuối.
const NHOM = [
  p => p === 'index.html' || /^[^/]+\.(js|mjs|webmanifest)$/.test(p),
  p => p.startsWith('lib/') || p.startsWith('shared/') || p.startsWith('doi/') || p === 'clips.json' || p.startsWith('sfx/'),
  p => p.endsWith('.glb'),
  p => p.startsWith('san/') || p.startsWith('courts/'),
  () => true,
];

function walk(dir, base = '') {
  const out = [];
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f), rel = base ? base + '/' + f : f;
    if (fs.statSync(p).isDirectory()) out.push(...walk(p, rel));
    else out.push(rel);
  }
  return out;
}

/** Mã băm nội dung: 16 ký tự hex đầu của SHA-256. site/ngoai-tuyen.js tính đúng như vậy bằng crypto.subtle. */
export const bam = buf => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);

/** Danh sách theo đúng quy tắc ở trên: [[đường dẫn, số byte, mã băm], ...]. index.html ghi là "./" (trang mở bằng địa chỉ
    gốc), cũng có mã băm thật: trang và tài nguyên phải cùng một bản. Không có vòng phụ thuộc vì index.html không chứa
    mã băm nào của danh sách. Vì index.html đổi ở mọi PR (appVer), mọi PR phải chạy lại script; src/sw.test.mjs báo lỗi
    nếu lệch. Số byte chỉ để hiện tiến trình.
    so_tep và bam_ds để ngoai-tuyen.js kiểm danh sách đủ và nguyên vẹn (không gắn cứng số tệp):
    bam_ds = mã băm của JSON.stringify([[đường dẫn, mã băm], ...]) và cũng là mã phiên bản trong kho. */
export const bamDs = tep => bam(Buffer.from(JSON.stringify(tep.map(e => [e[0], e[2]]))));
export function lap(site = SITE) {
  const files = walk(site).filter(p => !BO.some(r => r.test(p)) && !cat(p));
  const rank = p => NHOM.findIndex(f => f(p));
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const byte = files.reduce((s, p) => s + fs.statSync(path.join(site, p)).size, 0);
  const tep = files.map(p => [p === 'index.html' ? './' : p, fs.statSync(path.join(site, p)).size, bam(fs.readFileSync(path.join(site, p)))]);
  return {
    ghi_chu: 'Sinh bằng: node scripts/tai-nguyen.mjs. Tài nguyên tải trước để bản PWA đã cài chơi được khi mất mạng.',
    byte,
    so_tep: tep.length,
    bam_ds: bamDs(tep),
    tep,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const j = lap();
  // giữ công tắc quay lui "kho": false nếu đang đặt (docs/pwa-hieu-nang.md mục 7)
  try { if (JSON.parse(fs.readFileSync(path.join(SITE, 'tai-nguyen.json'), 'utf8')).kho === false) j.kho = false; } catch (_) {}
  const body = JSON.stringify({...j, tep: []}, null, 1).replace('"tep": []', '"tep": [\n' + j.tep.map(e => '  ' + JSON.stringify(e)).join(',\n') + '\n ]');
  fs.writeFileSync(path.join(SITE, 'tai-nguyen.json'), body + '\n');
  console.log(`site/tai-nguyen.json: ${j.tep.length} tệp, ${(j.byte / 1048576).toFixed(1)} MB`);
}
