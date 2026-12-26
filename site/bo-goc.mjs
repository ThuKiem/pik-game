// Bộ Basic: bộ mặc định của từng nhân vật, đúng bộ đang mặc trong tranh sảnh (Trung 26/12/2026). Mặc món Basic nghĩa là giữ nguyên hình gốc của nhân vật, cả trên tranh lẫn trong trận.
// Trước đó Bộ Basic dùng chung vợt gỗ, giày trắng, băng tay trắng, kính râm cho mọi người nên khác tranh. Cách làm và dựng lại hình: docs/bo-mac-dinh.md.
// Chỉ có dữ liệu và luật, không dùng three (tranh, kiểm thử đều nạp tệp này). Vợt trong trận: vot-goc-3d.mjs.

/** Mã món Basic của mỗi ô. Mã cũ giữ nguyên để dữ liệu người chơi không đổi (vot-go từng là vợt gỗ). */
export const MON_GOC = { vot: 'vot-go', giay: 'giay-basic', tay: 'bang-basic', vo: 'vo-basic', mu: 'mu-basic', kinh: 'kinh-basic' };
const O_CUA = Object.fromEntries(Object.entries(MON_GOC).map(([o, id]) => [id, o])), AI_CUNG_CO = ['vot', 'giay', 'vo'];
// Các ô còn lại: chỉ ghi món thấy được trong tranh. Món Basic ở ô không ghi (mũ của Su, băng tay của Lynh…) là món có sẵn để đeo thêm, không thuộc bộ.
const THEM = { su: ['tay'], moon: ['tay', 'mu'], lan: ['tay', 'mu', 'kinh'], lyn: ['tay', 'mu'], minh: ['tay', 'mu'], kens: ['tay'], ian: [], truu: ['tay'], camille: ['tay', 'mu'],
  serene: ['tay', 'mu'], ren: [], luiza: ['tay', 'mu'], marcus: ['tay'], mrpick: ['tay', 'kinh'] };
export const nguoi = key => String(key).replace(/-ck$/, ''); // camille-ck: Camille mặc đầm mận chín ở giải cũ

/** Tranh của nhân vật có sẵn món ở ô này không. */
export const coGoc = (o, key) => AI_CUNG_CO.includes(o) || !!THEM[nguoi(key)]?.includes(o);
/** id là món Basic nằm sẵn trên hình của nhân vật: không vẽ gì thêm. */
export const laGoc = (id, key) => !!O_CUA[id] && coGoc(O_CUA[id], key);
/** id là món Basic đeo thêm, tranh của nhân vật không có. */
export const laThem = (id, key) => !!O_CUA[id] && !coGoc(O_CUA[id], key);
/** Bỏ khỏi danh sách đồ {ô: mã} những món đã có sẵn trên hình. */
export const boGoc = (items, key) => Object.fromEntries(Object.entries(items).filter(([, id]) => !laGoc(id, key)));
/** Mã hình ô của món Basic theo nhân vật: site/items/o/<mã>.webp. Món khác giữ nguyên mã. */
export const maHinh = (id, key) => id === 'mu-basic' ? id + '-' + key : laGoc(id, key) ? (id === 'vot-go' ? 'vot-basic' : id) + '-' + key : id;
const TEN = { vot: 'Vợt Basic', giay: 'Giày Basic', vo: 'Vớ Basic', tay: 'Băng tay Basic', kinh: 'Kính Basic', mu: 'Mũ Basic' };
const TEN_RIENG = { marcus: { tay: 'Ống tay Basic', mu: 'Băng trán Basic' }, camille: { tay: 'Găng tay Basic', mu: 'Nơ Basic' }, lyn: { mu: 'Buộc tóc Basic' }, ian: { mu: 'Băng đô Basic' }, serene: { mu: 'Băng đô Basic' }, luiza: { mu: 'Băng đô Basic' } };
/** Tên món Basic theo nhân vật đang chọn. */
export const tenGoc = (o, key) => o === 'mu' || coGoc(o, key) ? TEN_RIENG[key]?.[o] || TEN[o] : { tay: 'Băng tay trắng', kinh: 'Kính râm' }[o];

/** Trang bị {vot, giay, mu, kinh, pk} đã chuẩn hóa → bộ có tác dụng với nhân vật này: món Basic mà tranh không có thì chỉ tính khi người chơi tự đeo thêm (e.them). */
export function monDung(e, key) {
  const c = (o, id) => laThem(id, key) && !e.them?.[key]?.includes(o) ? null : id || null;
  return { ...e, giay: c('giay', e.giay), mu: c('mu', e.mu), kinh: c('kinh', e.kinh), pk: [c('tay', e.pk?.[0]), c('vo', e.pk?.[1])] };
}
/** Ghi món vào ô (id null là tháo). Món đeo thêm nhớ riêng từng nhân vật: tháo mũ của Su không làm mất mũ có sẵn của Moon. */
export function datMon(e, o, id, key) {
  const cu = o === 'tay' ? e.pk[0] : o === 'vo' ? e.pk[1] : e[o], them = (e.them?.[key] || []).filter(x => x !== o), ghi = v => { if (o === 'tay') e.pk[0] = v; else if (o === 'vo') e.pk[1] = v; else e[o] = v; };
  if (laThem(id, key)) them.push(o);
  if (id || !laThem(cu, key)) ghi(id);
  e.them = { ...e.them, [key]: them }; if (!them.length) delete e.them[key]; if (!Object.keys(e.them).length) delete e.them;
}
/** Một lần cho dữ liệu cũ: ô trống nhận món Basic. Hình không đổi vì ô trống vốn đã vẽ đồ gốc. */
export function lapBoGoc(e) {
  if (e.bg) return e;
  e.vot ||= MON_GOC.vot; for (const o of ['giay', 'mu', 'kinh']) e[o] ||= MON_GOC[o]; e.pk = [e.pk?.[0] || MON_GOC.tay, e.pk?.[1] || MON_GOC.vo]; e.bg = 1; return e;
}
/** Cả Bộ Basic: mọi ô về món trong tranh, bỏ món đeo thêm của nhân vật này. */
export function macBoGoc(e, key) {
  e.vot = MON_GOC.vot; for (const o of ['giay', 'mu', 'kinh']) e[o] = MON_GOC[o]; e.pk = [MON_GOC.tay, MON_GOC.vo]; if (e.them) { delete e.them[key]; if (!Object.keys(e.them).length) delete e.them; }
}
/** Đang mặc trọn Bộ Basic (chưa xét món Cửa hàng đè lên cùng ô). */
export const duBoGoc = (e, key) => { const d = monDung(e, key); return Object.entries({ vot: d.vot, giay: d.giay, mu: d.mu, kinh: d.kinh, tay: d.pk[0], vo: d.pk[1] }).every(([o, id]) => coGoc(o, key) ? id === MON_GOC[o] : !id); };

// Băng tay trong tranh mà mô hình không có: đeo thêm một ống vải trong trận (boc-da-3d.mjs, vải items/deo/bang-goc-<mã>.webp). Đeo món Băng tay khác thì ống này nhường chỗ.
export const BANG_THEM = { su: 'bang-goc-su', kens: 'bang-goc-kens' };
