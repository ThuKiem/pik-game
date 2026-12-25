// World Tour · nối trận (WT6). Cầu giữa trận 3D trong index.html với lõi WT1 (world-tour.mjs) và phần thưởng WT3 (world-tour-rewards.mjs).
// Không chạm DOM. index.html gọi begin() trước trận, track() sau mỗi điểm, finish() khi hết trận.
// Mở công khai (WT_PUBLIC=true, Trung duyệt 19/12): nút sảnh sáng khi giao diện Tour (#139) đăng ký qua window.__pik.wt.ui.
import { rampLevel } from './shared/pik-shared.js';
import { createWorldTour } from './world-tour.mjs';
import { createTourRewards, CATALOG } from './world-tour-rewards.mjs';

const NAME = Object.fromEntries(CATALOG.map(x => [x.id, x.name]));

// độ khó của máy theo vòng, cùng công thức với Cúp (rampLevel): vòng đầu nhẹ hơn, chung kết đúng sức của mức
export const tourDiff = (D0, ramp) => rampLevel(D0, ramp);

// nhân vật cho trận: me, mate (đôi), ai, ai2 (đôi) đều khác nhau; thiếu thì lấy nhân vật còn trống
// người ẩn (m.opp.an) không có trong chars nên chỉ được nhận đúng ở ghế đối thủ của trận đã chốt
export function tourPick(m, chars) {
  const p = { me: m.me, ai: m.opp && m.opp.ch }, an = m.opp && m.opp.an ? p.ai : null;
  if (m.dbl) { p.mate = m.mate; p.ai2 = m.opp && m.opp.ch2; }
  const used = new Set([p.me]);
  for (const k of m.dbl ? ['mate', 'ai', 'ai2'] : ['ai']) {
    if (!(k === 'ai' && an) && (!chars.includes(p[k]) || used.has(p[k]))) p[k] = chars.find(c => !used.has(c));
    used.add(p[k]);
  }
  return p;
}

// không tải được mô hình người ẩn (mất mạng): đánh với đối thủ thường của ô đó, không tính là đã gặp
export const thayAn = m => { if (m && m.opp && m.opp.an) { const { an, nha, que, thay, ...o } = m.opp; m.opp = { ...o, ...thay }; } return m; };

export function createTourMatch({ storage, owner = 'guest', chars, ds, dsCu, an, tenAn, random, now } = {}) {
  const tour = createWorldTour({ storage, owner, chars, ...(an ? { an, tenAn } : {}), ...(ds ? { ds } : {}), ...(dsCu ? { dsCu } : {}), ...(random ? { random } : {}), ...(now ? { now } : {}) });
  const rewards = createTourRewards({ storage, owner, chars, ...(now ? { now } : {}) });
  let cur = null; // { m, def }: trận đang đánh và điểm bị dẫn lớn nhất
  return {
    tour, rewards,
    // khôi phục quà thiếu (trình duyệt tắt giữa lúc WT1 đã ghi và WT3 chưa ghi)
    reconcile: () => rewards.wtReconcile(tour.wtGetSummary()),
    begin(eventId) {
      const m = tour.wtPlayNextMatch(eventId);
      cur = m ? { m, def: 0 } : null;
      return m;
    },
    gapAn: () => !!cur && tour.wtGapAn(cur.m.token),
    current: () => (cur ? cur.m : null),
    deficit: () => (cur ? cur.def : null),
    // đánh lại từ đầu cùng trận (Chơi lại khi tạm dừng): số liệu lội ngược dòng tính lại
    restart() { if (cur) cur.def = 0; },
    track(sa, sb) { if (cur && Number.isFinite(sa) && Number.isFinite(sb)) cur.def = Math.max(cur.def, sb - sa); },
    finish(won, sa, sb) {
      if (!cur) return null;
      const { m } = cur;
      this.track(sa, sb);
      const def = cur.def;
      cur = null;
      const result = tour.wtFinishMatch(m.token, { won, sa, sb });
      if (!result) return null;
      const a = rewards.wtApplyResult({ token: m.token, match: m, result, summary: tour.wtGetSummary(), maxDeficit: def });
      return { result, maxDeficit: def, newIds: a.newIds, newNames: a.newIds.map(id => NAME[id]), saveOk: a.saveOk && tour.wtGetSummary().saveOk };
    },
  };
}
