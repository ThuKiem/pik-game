// Chạy: npm start -w @pik/server  (cổng PORT, mặc định 2567)
import { startServer, rankedFromEnv, doublesFromEnv } from './index.ts';

const port = Number(process.env.PORT || 2567);
const host = process.env.HOST || '0.0.0.0';
const rankedOn = rankedFromEnv();
const requireVerified = process.env.PIK_RANKED_VERIFIED === '1';
const doublesOn = doublesFromEnv();
const s = await startServer({ port, host, storeFromEnv: true, ranked: rankedOn, doubles: doublesOn, ticketSecret: process.env.PIK_TICKET_SECRET ?? '', requireVerified });
console.log(`Máy chủ PIK! chạy ở http://localhost:${s.port} (trang thử hai máy ở cùng địa chỉ)`);
console.log(rankedOn ? `Xếp hạng: BẬT (môi trường thử nghiệm, vào hàng chờ bằng vé có chữ ký; ${requireVerified ? 'chỉ tài khoản đã xác nhận email' : 'mọi tài khoản đã đăng nhập'})` : 'Xếp hạng: tắt (bật ở môi trường thử bằng PIK_RANKED=1 và PIK_TICKET_SECRET)');
console.log(doublesOn ? 'Đánh đôi 2v2: BẬT (thử, phòng pik_doi_thu không cần vé, không ghi thưởng)' : 'Đánh đôi 2v2: tắt (bật ở môi trường thử bằng PIK_2V2=1)');
const stop = async () => { await s.close(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
