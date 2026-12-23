// Chép site/ sang app/www/ cho gói Android và iOS, bỏ tệp chỉ web hoặc người làm game dùng (H4, FIX-197).
// Không xóa gì trong site/: bản web vẫn đủ tệp như cũ.
//   node scripts/dong-goi.mjs          rồi trong app/: npx cap sync
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = path.join(GOC, 'site'), RA = path.join(GOC, 'app/www');
export const LOAI = [
  [/^_(headers|routes\.json|worker\.js)$/, 'cấu hình Cloudflare Pages'],
  [/^sw\.js$/, 'service worker, ứng dụng không đăng ký'],
  [/^ian\.glb$/, 'mô hình Lynh cũ, game nạp ian.vrm'],
  [/^world-tour-preview\.(html|mjs)$/, 'trang xem thử'],
  [/^do-may\.js$/, 'chế độ đo ?do=1'],
  [/(^|\/)NGUON\.md$|\.(py|map)$/, 'giấy tờ, công cụ'],
];
export function chia() {
  const tep = fs.readdirSync(SITE, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => path.relative(SITE, path.join(d.parentPath, d.name)).split(path.sep).join('/')).sort();
  const lyDo = f => (LOAI.find(([r]) => r.test(f)) || [])[1], co = f => fs.statSync(path.join(SITE, f)).size;
  return { giu: tep.filter(f => !lyDo(f)), bo: tep.filter(lyDo).map(f => ({ f, byte: co(f), lyDo: lyDo(f) })), tong: tep.reduce((s, f) => s + co(f), 0) };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { giu, bo, tong } = chia(); fs.rmSync(RA, { recursive: true, force: true });
  for (const f of giu) { fs.mkdirSync(path.dirname(path.join(RA, f)), { recursive: true }); fs.copyFileSync(path.join(SITE, f), path.join(RA, f)); }
  // ghi bản web và commit vào gói để biết APK dựng từ đâu
  let commit = process.env.GITHUB_SHA || ''; if (!commit) try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: GOC, encoding: 'utf8' }).trim(); } catch {}
  const v = +(/id="appVer">PIK! v\.(\d+)/.exec(fs.readFileSync(path.join(SITE, 'index.html'), 'utf8')) || [])[1] || 0;
  fs.writeFileSync(path.join(RA, 'ban-dung.json'), JSON.stringify({ v, commit }) + '\n');
  const b = bo.reduce((s, x) => s + x.byte, 0), mb = n => (n / 1e6).toFixed(2) + ' MB';
  console.log(`app/www: ${giu.length} tệp, ${mb(tong - b)} (site/ ${mb(tong)}, bớt ${mb(b)})`); for (const x of bo) console.log(`  bỏ ${x.f} ${x.byte} byte: ${x.lyDo}`);
}
