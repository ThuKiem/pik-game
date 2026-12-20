// World Tour · đổi bản tóm tắt WT1 sang dữ liệu màn Tour (#139). Không chạm DOM, không ghi gì.
import { SEASON } from './world-tour.mjs';

const LEVEL = { easy: 'Dễ', mid: 'Vừa', hard: 'Khó', pro: 'Pro' };

export function tourModel(summary) {
  return {
    ...summary,
    events: summary.events.map((e) => {
      const E = SEASON.events.find((x) => x.id === e.id);
      return {
        ...e,
        city: e.place,
        level: LEVEL[e.diff] || e.diff,
        pointsTable: E ? E.pts.slice() : [e.max],
        // ảnh bìa theo sân thật của chặng; sân quốc tế chưa có ảnh thì màn Tour dùng trời đêm
        court: e.courtTarget || e.court,
      };
    }),
  };
}
