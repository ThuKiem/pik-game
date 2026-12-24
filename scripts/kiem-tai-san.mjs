// Kiểm bảng quyền tài sản docs/tai-san.json (M5, FIX-197).
//   node scripts/kiem-tai-san.mjs                mọi ảnh, mô hình, âm thanh, phông trong site/ phải có trong bảng
//   node scripts/kiem-tai-san.mjs --phat-hanh    chạy trước khi đưa lên cửa hàng: dừng nếu còn nhóm chưa rõ quyền
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOAI = /\.(png|jpe?g|webp|gif|svg|glb|gltf|vrm|fbx|bvh|mp3|ogg|wav|m4a|mp4|webm|woff2?|ttf|otf)$|^clips\.json$|^lib\/.*\.js$|^avatar-art\.js$/i;
export const bang = JSON.parse(readFileSync(path.join(GOC, 'docs/tai-san.json'), 'utf8')).nhom;
export const thuoc = (f, n) => n.tep.some(t => t.endsWith('/') ? f.startsWith(t) : f === t);

export function kiem() {
  const tep = readdirSync(path.join(GOC, 'site'), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => LOAI.test(f)).sort();
  return {
    tep,
    thieu: tep.filter(f => !bang.some(n => thuoc(f, n))),
    trung: tep.filter(f => bang.filter(n => thuoc(f, n)).length > 1),
    thua: bang.flatMap(n => n.tep).filter(t => !tep.some(f => thuoc(f, { tep: [t] }))),
    chuaRo: bang.filter(n => n.trangThai !== 'ro'),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const k = kiem(); let ma = 0;
  for (const [t, d] of [['Chưa có trong bảng', k.thieu], ['Có ở hai nhóm', k.trung], ['Bảng ghi nhưng không có tệp', k.thua]])
    if (d.length) { ma = 1; console.error(t + ':\n  ' + d.join('\n  ')); }
  console.log(`${k.tep.length} tệp, ${bang.length} nhóm, ${k.chuaRo.length} nhóm chưa rõ quyền`);
  if (process.argv.includes('--phat-hanh') && k.chuaRo.length) {
    ma = 1; console.error('Chưa phát hành được:\n' + k.chuaRo.map(n => `  [${n.trangThai}] ${n.ten}: ${n.can}`).join('\n'));
  }
  process.exitCode = ma;
}
