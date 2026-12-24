// Một khung = một cỡ màn. Dựng màn World Tour thật trên lõi thật, tiến trình giả trong bộ nhớ.
import { createTourMatch } from '/world-tour-tran.mjs';
import { tourModel } from '/world-tour-app.mjs';
const CHARS = [['ian', 'Ian'], ['kens', 'Kens'], ['lan', 'Lan'], ['lyn', 'Lynh'], ['minh', 'Minh'], ['moon', 'Moon'], ['mrpick', 'Mr.Pick'], ['su', 'Su'], ['truu', 'Truu']];
const TT = 'cipu-open park-series lantern-masters arena-finals singapore-open tokyo-masters paris-invitational world-finals'.split(' ');
// xong n chặng (vô địch), rồi dở giải thứ n+1 nếu cần
const DAI = new URLSearchParams(globalThis.location?.search || '').has('dai'); // &dai: số và tên dài nhất
export function nen(n = 0, dang = false, thua = false) {
  const m = new Map(), storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const br = createTourMatch({ storage, owner: 'guest', chars: CHARS.map(c => c[0]) }), T = br.tour;
  let r = null;
  const vao = id => T.wtStartEvent(id, DAI ? 'lyn' : 'moon', DAI ? 'minh' : 'ian'), danh = (id, w = true) => { br.begin(id); return br.finish(w, w ? 11 : 9, w ? 8 : 11).result; };
  for (const id of TT.slice(0, n)) { vao(id); do r = danh(id); while (r.status === 'tiep'); }
  if (dang) { vao(TT[n]); r = danh(TT[n]); }
  if (thua) { vao(TT[n]); r = danh(TT[n], false); }
  return { br, r, id: TT[n] };
}
const bam = s => { const e = document.querySelector('#wtScreen ' + s); if (!e) throw Error('không có ' + s); e.click(); };
const toi = id => { bam('[data-action=list]'); bam(`[data-event="${id}"]`); };
// tên màn: [tiến trình, thao tác, có kết quả]
export const MAN = {
  'ban-do': [() => nen(0)], 'ban-do-dang': [() => nen(2, true)],
  'quoc-te-khoa': [() => nen(0), () => bam('[data-action=world]')], 'quoc-te': [() => nen(5, true)], 'quoc-te-het': [() => nen(8), () => bam('[data-action=world]')],
  'danh-sach': [() => nen(3), () => bam('[data-action=list]')], 'danh-sach-moi': [() => nen(0), () => bam('[data-action=list]')],
  'ho-chieu': [() => nen(0), () => bam('[data-action=passport]')], 'ho-chieu-giua': [() => nen(3, false, true), () => bam('[data-action=passport]')], 'ho-chieu-du': [() => nen(8), () => bam('[data-action=passport]')],
  phong: [() => nen(0), () => bam('[data-action=room]')], 'phong-doi': [() => nen(2), () => toi(TT[2])], 'phong-dang': [() => nen(2, true), () => bam('[data-action=room]')],
  'phong-dang-don': [() => nen(3, true), () => bam('[data-action=room]')],
  'phong-bo': [() => nen(2, true), () => { bam('[data-action=room]'); bam('[data-action=abandon]'); }], 'phong-da-bo': [() => nen(2, true), () => { bam('[data-action=room]'); bam('[data-action=abandon]'); bam('[data-action=abandon]'); }],
  'phong-khoa': [() => nen(0), () => toi(TT[7])], 'phong-dem': [() => nen(7), () => toi(TT[7])],
  thang: [() => nen(2, true), null, 1], 'vo-dich': [() => nen(2), null, 1], 'vo-dich-cuoi': [() => nen(8), null, 1], thua: [() => nen(3, false, true), null, 1],
};
export async function chay(ui) {
  const q = new URLSearchParams(location.search), M = MAN[q.get('man')], loi = [];
  addEventListener('error', e => loi.push(e.message)); window.__loi = loi;
  // tai: rãnh tai thỏ hai bên như iPhone xoay ngang; dọc thì trên và dưới
  if (q.has('tai')) for (const [k, v] of Object.entries(innerWidth > innerHeight ? { '--sl': 59, '--sr': 59, '--sb': 21, '--st': 0 } : { '--st': 59, '--sb': 34 })) document.documentElement.style.setProperty(k, v + 'px');
  try {
    const { mountTour } = await import(ui), el = document.createElement('div'); el.id = 'wtScreen'; document.body.append(el);
    const s = M[0](), T = s.br.tour, sum = () => { const x = tourModel(T.wtGetSummary()); return DAI ? { ...x, points: 4600, titles: 128 } : x; }; // danh hiệu cộng dồn mỗi lần vô địch nên có thể ba chữ số
    mountTour(el, sum(), { chars: CHARS.map(([key, name]) => ({ key, name })), defaultChar: 'kens',
      start: (id, c, m) => { const x = T.wtStartEvent(id, c, m); return { ok: !!x.ok, why: x.why, summary: sum() }; },
      abandon: id => { T.wtAbandonEvent(id); return sum(); }, play: id => { document.title = 'play ' + id; }, exit: () => { document.title = 'exit'; } }, { result: M[2] ? s.r : null });
    if (M[1]) M[1]();
    if (q.get('cuon')) el.scrollTop = +q.get('cuon');
    await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
  } catch (e) { loi.push(e.message); }
  window.__xong = true;
}
