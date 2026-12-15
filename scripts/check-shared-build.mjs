// Kiểm bản dựng lõi dùng chung trong site/shared/ có khớp mã nguồn packages/shared/src không.
// Dựng lại vào thư mục tạm bằng API của Vite (không gọi npm qua shell, nên chạy được cả Windows,
// macOS, Linux) rồi so từng byte, để không bao giờ có hai bản logic lệch nhau.
// Cần .gitattributes giữ site/shared/*.js ở dạng LF khi checkout (bản dựng luôn là LF).
// Chạy: npm ci && npm run check:shared
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const committed = join(root, 'site', 'shared');
const out = mkdtempSync(join(tmpdir(), 'pik-shared-'));
let ok = true;
try {
  process.env.PIK_SHARED_OUT = out;
  const pkg = join(root, 'packages', 'shared');
  await build({ root: pkg, configFile: join(pkg, 'vite.config.ts'), logLevel: 'warn' });
  const a = readdirSync(committed).sort();
  const b = readdirSync(out).sort();
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.error(`Danh sách tệp khác nhau: site/shared có [${a}], bản dựng mới có [${b}]`);
    ok = false;
  }
  for (const f of b) {
    if (!a.includes(f)) continue;
    const mine = readFileSync(join(committed, f));
    if (mine.includes(0x0d)) {
      console.error(`site/shared/${f} có ký tự CR (CRLF). Kiểm .gitattributes rồi checkout lại tệp.`);
      ok = false;
    } else if (!mine.equals(readFileSync(join(out, f)))) {
      console.error(`site/shared/${f} khác bản dựng từ packages/shared/src. Chạy npm run build rồi commit lại.`);
      ok = false;
    }
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
if (!ok) process.exit(1);
console.log('site/shared khớp mã nguồn packages/shared/src.');
