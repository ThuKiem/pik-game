// Chạy: npm start -w @pik/server  (cổng PORT, mặc định 2567)
import { startServer } from './index.ts';

const port = Number(process.env.PORT || 2567);
const host = process.env.HOST || '0.0.0.0';
const s = await startServer({ port, host, storeFromEnv: true });
console.log(`Máy chủ PIK! chạy ở http://localhost:${s.port} (trang thử hai máy ở cùng địa chỉ)`);
const stop = async () => { await s.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
