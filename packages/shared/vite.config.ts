// Dựng lõi dùng chung thành một tệp ES module duy nhất trong site/shared/,
// để Cloudflare Pages xuất bản thẳng thư mục site/ như trước, không cần bước dựng trên máy chủ.
// Không rút gọn mã để dễ đọc và so sánh khi duyệt PR.
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const BANNER = '// TỆP DỰNG TỰ ĐỘNG từ packages/shared/src: đừng sửa tay. Sửa mã nguồn rồi chạy `npm run build`.\n';

export default defineConfig({
  plugins: [
    {
      name: 'pik-banner',
      generateBundle(_opts, bundle) {
        for (const f of Object.values(bundle)) if (f.type === 'chunk') f.code = BANNER + f.code;
      },
    },
  ],
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'pik-shared.js',
    },
    outDir: process.env.PIK_SHARED_OUT || fileURLToPath(new URL('../../site/shared', import.meta.url)),
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    target: 'es2020',
    reportCompressedSize: false,
  },
});
