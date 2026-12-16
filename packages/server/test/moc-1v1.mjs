// Mốc hồi quy 1v1 (Ngày 5, trước khi thêm đánh đôi): 50 trận seed cố định trên trọng tài 1v1.
// Chạy: node test/moc-1v1.mjs --ghi  để ghi lại test/moc/moc-1v1.json (chỉ khi cố ý đổi luật 1v1).
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { simMatch } from './sim.mjs';

export function fingerprint(n = 50) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const rules = i % 2 ? 'fast' : 'std';
    const { result: r, rejects } = simMatch({ seed: 1000 + i, seeds: [2000 + i, 3000 + i], rules, lat: 0.075 });
    const pts = r.points.map((p) => `${p.winner}${p.reason}${p.kind}${p.score.join('-')}${p.hits}`).join('|');
    out.push({ i, rules, winner: r.winner, score: r.score, rallies: r.points.length, duration: Math.round(r.duration * 1000) / 1000,
      hits: r.hits, strokes: r.strokes, rejects: rejects.length, points: createHash('sha256').update(pts).digest('hex').slice(0, 16) });
  }
  return out;
}

if (process.argv.includes('--ghi')) {
  writeFileSync(new URL('./moc/moc-1v1.json', import.meta.url), JSON.stringify(fingerprint(), null, 0).replace(/\},\{/g, '},\n{') + '\n');
  console.log('đã ghi test/moc/moc-1v1.json');
}
