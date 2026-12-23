// Đo hàng chờ 1v1 và 2v2 theo số người vào hàng mỗi phút, và MMR hội tụ sau bao nhiêu trận. Dùng đúng lớp ghép của máy chủ, không cần mạng.
// Chạy: node packages/server/scripts/do-ghep.mjs   (cùng hạt giống thì cùng kết quả)
import { RankedQueue } from '../src/matchmaker.ts';
import { DoublesQueue } from '../src/matchmaker2.ts';
import { rateMatch, expected, MMR_START } from '../src/rating.ts';

let s = 20261223;
const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const chuan = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const pt = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * b.length))] : 0; };
const GIO = 6 * 3600, LECH = 250; // 6 giờ, MMR lệch chuẩn 250

console.log('| Người vào hàng mỗi phút | 1v1 gặp người thật | 1v1 chờ giữa / 95% | 1v1 lệch MMR giữa / 95% | 2v2 đủ 4 người | 2v2 có người thật khác | 2v2 chờ giữa / 95% |\n|---|---|---|---|---|---|---|');
for (const phut of [1, 3, 6, 12, 30, 60]) {
  const q = new RankedQueue(), q2 = new DoublesQueue(); let id = 0;
  const cho = [], lech = [], cho2 = []; let nguoi = 0, bot = 0, du = 0, co = 0, tong2 = 0;
  for (let t = 0; t < GIO; t++) {
    if (rnd() < phut / 60) { const uid = 'u' + id++, mmr = Math.max(0, MMR_START + LECH * chuan()); q.join({ uid, name: uid, mmr }, t); q2.join({ id: uid, mode: 'doi_hang', members: [{ uid, name: uid, mmr }], party: null }, t); }
    for (const p of q.tick(t)) { cho.push(t - p.a.since); if (p.kind === 'pair') { cho.push(t - p.b.since); lech.push(Math.abs(p.a.mmr - p.b.mmr)); nguoi += 2; } else bot++; }
    for (const m of q2.tick(t)) for (const g of m.groups) { cho2.push(t - g.since); tong2++; if (!m.bots) du++; if (m.groups.length > 1) co++; }
  }
  const f = (x) => Math.round(x), r = (a, b) => Math.round(100 * a / b) + '%';
  console.log(`| ${phut} | ${r(nguoi, nguoi + bot)} | ${pt(cho, .5)} / ${pt(cho, .95)} giây | ${f(pt(lech, .5))} / ${f(pt(lech, .95))} | ${r(du, tong2)} | ${r(co, tong2)} | ${pt(cho2, .5)} / ${pt(cho2, .95)} giây |`);
}

// MMR: 400 người, tay nghề thật lệch chuẩn 250, mọi người bắt đầu 1000, gặp người gần MMR
const n = 400, that = Array.from({ length: n }, () => MMR_START + LECH * chuan()), mmr = Array(n).fill(MMR_START);
const tuong = () => { const a = that.reduce((x, y) => x + y) / n, b = mmr.reduce((x, y) => x + y) / n; let c = 0, d = 0, e = 0; for (let i = 0; i < n; i++) { c += (that[i] - a) * (mmr[i] - b); d += (that[i] - a) ** 2; e += (mmr[i] - b) ** 2; } return c / Math.sqrt(d * e || 1); };
console.log('\n| Số trận mỗi người | Tương quan MMR với tay nghề thật | Sai số giữa |\n|---|---|---|');
for (let v = 1; v <= 100; v++) {
  const o = [...mmr.keys()].map((i) => [i, mmr[i] + 60 * chuan()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  for (let k = 0; k < n; k += 2) { const a = o[k], b = o[k + 1], w = rnd() < expected(that[a], that[b]) ? [a, b] : [b, a], r = rateMatch(mmr[w[0]], mmr[w[1]]); mmr[w[0]] = r.winner.after; mmr[w[1]] = r.loser.after; }
  if ([10, 20, 30, 50, 100].includes(v)) console.log(`| ${v} | ${tuong().toFixed(2)} | ${Math.round(pt(mmr.map((x, i) => Math.abs(x - that[i])), .5))} |`);
}
