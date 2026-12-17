// Danh sách tài nguyên để bản PWA đã cài chơi được khi mất mạng: site/tai-nguyen.json.
// site/cai-game.js đọc tệp này rồi tải trước từng tệp qua service worker (site/sw.js lưu vào bộ nhớ đệm).
// Chạy lại sau khi thêm, xóa hoặc đổi tên tệp trong site/:   node scripts/tai-nguyen.mjs
// Kiểm thử src/sw.test.mjs báo lỗi nếu danh sách lệch với các tệp thật.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SITE = fileURLToPath(new URL('../site/', import.meta.url));

// Không tải trước: tệp chỉ máy chủ web dùng, trang riêng không phải game, giấy tờ, và tệp game không dùng.
const BO = [
  /^_headers$/, /^_routes\.json$/, /^_worker\.js$/, /^sw\.js$/, /^tai-nguyen\.json$/,
  /^shop\//, /^rewards\//, /^(shop-api|shop-catalog|rewards-api)\.mjs$/,
  /(^|\/)(LICENSE|NGUON\.md)$/, /\.(md|py|map)$/,
  /^ian\.glb$/, // game nạp ian.vrm (bản có xương VRM); ian.glb không được dùng
];
// Thứ tự tải: phần cần để mở game và vào trận trước, mô hình nhân vật sau, ảnh cuối.
const NHOM = [
  p => p === 'index.html' || /^[^/]+\.(js|mjs|webmanifest)$/.test(p),
  p => p.startsWith('lib/') || p.startsWith('shared/') || p.startsWith('doi/') || p === 'clips.json' || p.startsWith('sfx/'),
  p => /\.(glb|vrm)$/.test(p),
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

/** Danh sách theo đúng quy tắc ở trên: [[đường dẫn, số byte], ...]. index.html ghi là "./": trang mở bằng địa chỉ gốc.
    Số byte chỉ để hiện tiến trình; kiểm thử chỉ so đường dẫn, nên sửa nội dung tệp không bắt chạy lại script. */
export function lap(site = SITE) {
  const files = walk(site).filter(p => !BO.some(r => r.test(p)));
  const rank = p => NHOM.findIndex(f => f(p));
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const byte = files.reduce((s, p) => s + fs.statSync(path.join(site, p)).size, 0);
  return {
    ghi_chu: 'Sinh bằng: node scripts/tai-nguyen.mjs. Tài nguyên tải trước để bản PWA đã cài chơi được khi mất mạng.',
    byte,
    tep: files.map(p => [p === 'index.html' ? './' : p, fs.statSync(path.join(site, p)).size]),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const j = lap();
  const body = JSON.stringify({...j, tep: []}, null, 1).replace('"tep": []', '"tep": [\n' + j.tep.map(e => '  ' + JSON.stringify(e)).join(',\n') + '\n ]');
  fs.writeFileSync(path.join(SITE, 'tai-nguyen.json'), body + '\n');
  console.log(`site/tai-nguyen.json: ${j.tep.length} tệp, ${(j.byte / 1048576).toFixed(1)} MB`);
}
