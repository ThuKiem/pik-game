// Mô phỏng nhanh Sao và XP Pass từ các nguồn mới (nhiệm vụ, thắng đầu ngày, Pickle Pass) theo 3 kiểu người chơi.
// Số lấy theo bản đề xuất trong docs/nhiem-vu-pass.md; đổi ở đây khi Trung chốt số khác.
// Chạy: node scripts/mo-phong-nhiem-vu.mjs
const R = { dayQuest: 20, weekQuest: 150, firstWin: 20, questXpDay: 100, questXpWeek: 300,
  xpWin: 100, xpPlay: 50, xpDayCap: 600, tierXp: 500, tiers: 30, passStarTiers: [6, 12, 18, 24, 30], passStar: 100, seasonDays: 35 };
const kinds = {
  'Chơi nhẹ':  { days: 5, wins: 2, losses: 1, dayQuests: 1, weekQuests: 1 },
  'Chơi đều':  { days: 6, wins: 4, losses: 3, dayQuests: 3, weekQuests: 2 },
  'Cày tối đa': { days: 7, wins: 9, losses: 5, dayQuests: 3, weekQuests: 2 },
};
export function simulate(k, totalDays) {
  let stars = 0, xp = 0, tierStars = 0, passDone = null;
  for (let d = 0; d < totalDays; d++) {
    if (d % R.seasonDays === 0) { xp = 0; tierStars = 0; }
    const plays = d % 7 < k.days;
    if (plays) {
      stars += k.dayQuests * R.dayQuest + (k.wins > 0 ? R.firstWin : 0);
      xp += Math.min(R.xpDayCap, k.wins * R.xpWin + k.losses * R.xpPlay) + k.dayQuests * R.questXpDay;
    }
    if (d % 7 === 6) { stars += k.weekQuests * R.weekQuest; xp += k.weekQuests * R.questXpWeek; }
    const tier = Math.min(R.tiers, Math.floor(xp / R.tierXp));
    const due = R.passStarTiers.filter(t => t <= tier).length * R.passStar;
    stars += due - tierStars; tierStars = due;
    if (passDone === null && tier >= R.tiers) passDone = d % R.seasonDays + 1;
  }
  return { stars, passDone };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('| Kiểu | 30 ngày | 60 ngày | 90 ngày | Xong Pass (ngày trong mùa) |\n| :-- | --: | --: | --: | --: |');
  for (const [name, k] of Object.entries(kinds)) {
    const r = [30, 60, 90].map(n => simulate(k, n));
    console.log(`| ${name} | ${r[0].stars} | ${r[1].stars} | ${r[2].stars} | ${r[2].passDone ?? 'chưa xong'} |`);
  }
}
