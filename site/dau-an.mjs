// Dấu ấn: chỉ số riêng của vợt đặc biệt, bật lên đúng một tình huống trong trận (Trung duyệt kế hoạch 24/12/2026, đợt 4).
// ĐANG TẮT: DAU_AN_MO = false thì trận đấu không đổi gì. Chỉ mở khi mô phỏng đạt mức cân bằng (docs/dau-an.md) và Trung cho phép.
// Mỗi trận chỉ một Dấu ấn, chỉ khi đấu máy. Đấu công bằng, online, Giải nhóm, xếp hạng, Học viện đều không có.
// Không chạm DOM. index.html báo diễn biến trận, tệp này trả về hệ số nhân và số ô Hứng khởi thêm.
export const DAU_AN_MO = false;

const satThang = s => [[s.ta, s.ban], [s.ban, s.ta]].some(([x, y]) => x + 1 >= s.to && x + 1 - y >= 2);
// he(s): hệ số nhân (toc tốc độ, luc lực đánh, tam tầm với, chuan khoảng Chuẩn, giao ô vàng khi giao bóng); null là chưa bật.
// o: số ô Hứng khởi thêm khi vào trận (vao), khi đỡ được Smash (do), khi đủ ba cú Chuẩn liên tiếp (ba).
export const DAU_AN = Object.freeze({
  'vot-vang': { ten: 'Bản lĩnh', khi: 'Một bên còn 1 điểm là thắng', tac: 'Tốc độ +5%', he: s => satThang(s) && { toc: 1.05 } },
  'vot-binh-minh-ho-tay': { ten: 'Khởi động', khi: '5 pha đầu trận', tac: 'Tốc độ +5%', he: s => s.pha <= 5 && { toc: 1.05 } },
  'vot-su-tu-bien': { ten: 'Đồng đội', khi: 'Trận đôi', tac: 'Tầm với +4%', he: s => s.doi && { tam: 1.04 } },
  'vot-anh-kim-paris': { ten: 'Tay êm', khi: 'Vừa đỡ được cú Smash', tac: 'Thêm 1 ô Hứng khởi', gon: '+1 Hứng khởi', o: { do: 1 } },
  'vot-world-tour': { ten: 'Lấy đà', khi: 'Vào trận', tac: 'Có sẵn 1 trên 5 ô Hứng khởi', gon: '+1 Hứng khởi', o: { vao: 1 } },
  'vot-bon-mua': { ten: 'Sân nhà', khi: 'Bốn sân Việt Nam của World Tour', tac: 'Tốc độ +3%', he: s => ['hanoi', 'danang', 'lantern', 'hcm'].includes(s.san) && { toc: 1.03 } },
  'vot-ban-do-sao': { ten: 'Quen sân', khi: 'Giao bóng ở mức Khó, Pro', tac: 'Ô vàng rộng thêm 10%', gon: 'Ô vàng +10%', he: s => ['hard', 'pro'].includes(s.muc) && { giao: 1.1 } },
  'vot-legend': { ten: 'Đa tài', khi: 'Chọn trước trận', tac: 'Mượn Dấu ấn của một vợt khác đã có' },
  'vot-phuong-hoang': { ten: 'Ngược dòng', khi: 'Đang bị dẫn từ 3 điểm', tac: 'Khoảng Chuẩn +8%', he: s => s.ban - s.ta >= 3 && { chuan: 1.08 } },
  'vot-thu-khoa': { ten: 'Bài bản', khi: 'Ba cú Chuẩn liên tiếp', tac: 'Thêm 1 ô Hứng khởi', gon: '+1 Hứng khởi', o: { ba: 1 } },
  'vot-ba-muoi-ngay': { ten: 'Bền pha', khi: 'Từ cú thứ 10 của một pha', tac: 'Tốc độ +5%', he: s => s.cham >= 10 && { toc: 1.05 } },
  'vot-trang-luoi': { ten: 'Chốt hạ', khi: 'Đang dẫn từ 5 điểm', tac: 'Lực +5%', he: s => s.ta - s.ban >= 5 && { luc: 1.05 } },
});
export const HE_GOC = Object.freeze({ toc: 1, luc: 1, tam: 1, chuan: 1, giao: 1 });

/** Dấu ấn của một trận. muon: mã vợt mà LEGEND mượn Dấu ấn. Vợt không có Dấu ấn thì trả về null. */
export function taoDauAn(id, { doi = false, san = '', muc = 'mid', to = 11, muon = null } = {}) {
  const ma = id === 'vot-legend' ? muon : id, d = ma !== 'vot-legend' && Object.hasOwn(DAU_AN, ma || '') ? DAU_AN[ma] : null;
  if (!d) return null;
  const s = { ta: 0, ban: 0, to, pha: 1, cham: 0, doi, san, muc }; let chuoi = 0, da = false;
  const dem = (k, ok = true) => { if (!ok || !d.o?.[k]) return 0; da = true; return d.o[k]; };
  return {
    id, ma, ten: d.ten, tac: d.tac, khi: d.khi, gon: d.gon || d.tac, // gon: câu ngắn cho nhãn trong trận
    vao: () => dem('vao'), // ô Hứng khởi có sẵn khi vào trận
    /** Hệ số đang có tác dụng. */
    he() { const h = d.he?.(s); if (h) da = true; return h ? { ...HE_GOC, ...h } : HE_GOC; },
    /** Một cú chạm bóng của bất kỳ ai: số thứ tự trong pha, cú giao là 1. */
    cham(n) { s.cham = n; },
    /** Cú đánh của người chơi (không tính giao bóng). chuan: thả đúng nhịp. doSmash: bóng tới là Smash. dayRoi: thanh đã đầy. Trả về số ô thêm. */
    danh({ chuan = false, doSmash = false, dayRoi = false } = {}) {
      chuoi = chuan ? chuoi + 1 : 0; let o = 0;
      if (doSmash) o += dem('do', !dayRoi);
      if (chuoi === 3) { chuoi = 0; o += dem('ba', !dayRoi); }
      return o;
    },
    /** Tỉ số lúc giao bóng. */
    tiSo(ta, ban) { s.ta = ta; s.ban = ban; },
    hetPha() { s.pha++; s.cham = 0; },
    daBat: () => da, trangThai: () => ({ ...s, chuoi }),
  };
}
