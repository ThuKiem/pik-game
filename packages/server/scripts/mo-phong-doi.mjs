// Mô phỏng nhiều trận đôi trên trọng tài đôi (độ trễ 150 ms khứ hồi), in số liệu để cân chỉnh.
// Một phần ba số trận cho người không được phân công vẫn chạy tranh bóng 30% số lần (giả lập hai người cùng lao vào bóng).
// Chạy: node scripts/mo-phong-doi.mjs [số trận=1000] [luật=fast|std|both]
import { simDoubles } from '../test/sim2.mjs';
import { SEATS } from '../src/shared.js';

const n = Number(process.argv[2] || 1000);
const which = process.argv[3] || 'both';
const rulesOf = (i) => (which === 'both' ? (i % 2 ? 'std' : 'fast') : which);
const agg = {};
const t0 = Date.now();
for (let i = 1; i <= n; i++) {
  const rules = rulesOf(i);
  const firstServer = i % 4 < 2 ? 0 : 1;
  const { result: r, seen, rejects } = simDoubles({ seed: 50000 + i, rules, firstServer, lat: 0.075, contest: i % 3 === 0 ? 0.3 : 0 });
  const a = (agg[rules] ??= { n: 0, unfinished: 0, rallies: [], duration: [], firstWins: 0, syncErr: 0, rejects: {}, saves: 0, assigns: 0, wrongRecv: 0, reasons: {}, hits: [] });
  a.n++;
  if (!r || r.winner < 0) { a.unfinished++; continue; }
  a.rallies.push(r.points.length);
  a.duration.push(r.duration);
  if (r.winner === firstServer) a.firstWins++;
  for (const s of SEATS) if (JSON.stringify(seen[s]) !== JSON.stringify(seen.A1)) a.syncErr++;
  for (const x of rejects) a.rejects[x.reason] = (a.rejects[x.reason] || 0) + 1;
  for (const p of r.points) a.reasons[p.reason] = (a.reasons[p.reason] || 0) + 1;
  // cứu bóng: cú của người không được phân công
  let last = null;
  for (const ev of seen.A1) {
    if (ev.type === 'assign') { last = ev; a.assigns++; }
    if (ev.type === 'launch' && last && !ev.serve && ev.team === last.team && ev.by !== last.seat) a.saves++;
  }
  a.hits.push(r.points.reduce((s, p) => s + p.hits, 0) / r.points.length);
}
const avg = (x) => x.reduce((s, v) => s + v, 0) / (x.length || 1);
const pct = (x, q) => { const y = [...x].sort((p, q2) => p - q2); return y[Math.min(y.length - 1, Math.floor(q * y.length))]; };
for (const [rules, a] of Object.entries(agg)) {
  console.log(`\n== Luật ${rules}: ${a.n} trận (${a.unfinished} chưa xong)`);
  console.log(`Số pha: TB ${avg(a.rallies).toFixed(1)}, trung vị ${pct(a.rallies, 0.5)}, p90 ${pct(a.rallies, 0.9)}`);
  console.log(`Thời lượng (giây trận): TB ${avg(a.duration).toFixed(0)}, trung vị ${pct(a.duration, 0.5).toFixed(0)}, p90 ${pct(a.duration, 0.9).toFixed(0)}`);
  console.log(`Số cú mỗi pha: TB ${avg(a.hits).toFixed(2)}`);
  console.log(`Đội giao trước thắng: ${(100 * a.firstWins / (a.n - a.unfinished)).toFixed(1)}%`);
  console.log(`Tranh bóng: ${a.assigns} lần phân công, ${a.saves} lần đồng đội cứu, từ chối taken ${a.rejects.taken || 0}, not-assigned ${a.rejects['not-assigned'] || 0}`);
  console.log(`Lỗi đồng bộ (máy thấy chuỗi sự kiện khác máy A1): ${a.syncErr}`);
  console.log(`Từ chối: ${JSON.stringify(a.rejects)}`);
  console.log(`Lý do hết pha: ${JSON.stringify(a.reasons)}`);
}
console.log(`\n${n} trận trong ${((Date.now() - t0) / 1000).toFixed(0)} giây`);
