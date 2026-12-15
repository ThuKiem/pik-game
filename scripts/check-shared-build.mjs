// Kiểm bản dựng lõi dùng chung trong site/shared/ có khớp mã nguồn packages/shared/src không.
// Dựng lại vào thư mục tạm rồi so từng byte, để không bao giờ có hai bản logic lệch nhau.
// Chạy: npm ci && npm run check:shared
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'pik-shared-'));
try {
  execFileSync('npm', ['run', 'build', '-w', '@pik/shared'], {
    stdio: 'inherit',
    env: { ...process.env, PIK_SHARED_OUT: out },
  });
  const committed = 'site/shared';
  const a = readdirSync(committed).sort();
  const b = readdirSync(out).sort();
  let ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) console.error(`Danh sách tệp khác nhau: site/shared có [${a}], bản dựng mới có [${b}]`);
  for (const f of b) {
    if (a.includes(f) && !readFileSync(join(committed, f)).equals(readFileSync(join(out, f)))) {
      console.error(`site/shared/${f} khác bản dựng từ packages/shared/src. Chạy npm run build rồi commit lại.`);
      ok = false;
    }
  }
  if (!ok) process.exit(1);
  console.log('site/shared khớp mã nguồn packages/shared/src.');
} finally {
  rmSync(out, { recursive: true, force: true });
}
