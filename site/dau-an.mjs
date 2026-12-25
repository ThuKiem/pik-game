// Dấu ấn: chỉ số riêng của vợt đặc biệt, bật lên đúng một tình huống trong trận (Trung duyệt kế hoạch 24/12/2026, đợt 4).
// DAU_AN_MO = false thì trận đấu không đổi gì, game cũng không hiện năm vợt đặc biệt (docs/dau-an.md).
// Mỗi trận chỉ một Dấu ấn, chỉ khi đấu máy. Đấu công bằng, online, Giải nhóm, xếp hạng, Học viện đều không có.
// Bốn Dấu ấn. Trung bỏ ngày 25/12/2026: Dấu ấn của vợt World Tour, Quen sân và Ngược dòng.
// Không chạm DOM. index.html báo diễn biến trận, tệp này trả về hệ số nhân và số ô Hứng khởi thêm.
export const DAU_AN_MO = true;

const satThang = s => [[s.ta, s.ban], [s.ban, s.ta]].some(([x, y]) => x + 1 >= s.to && x + 1 - y >= 2);
// he(s): hệ số nhân khi tình huống xảy ra (toc tốc độ, luc lực đánh). ba: số ô Hứng khởi thêm khi đủ ba cú Chuẩn liên tiếp.
export const DAU_AN = Object.freeze({
  'vot-vang': { ten: 'Bản lĩnh', khi: 'Một bên còn 1 điểm là thắng', tac: 'Tốc độ +5%', he: s => satThang(s) && { toc: 1.05 } },
  'vot-thu-khoa': { ten: 'Bài bản', khi: 'Ba cú Chuẩn liên tiếp', tac: 'Thêm 1 ô Hứng khởi', gon: '+1 Hứng khởi', ba: 1 },
  'vot-ba-muoi-ngay': { ten: 'Bền pha', khi: 'Từ cú thứ 10 của một pha', tac: 'Tốc độ +5%', he: s => s.cham >= 10 && { toc: 1.05 } },
  'vot-trang-luoi': { ten: 'Chốt hạ', khi: 'Đang dẫn từ 5 điểm', tac: 'Lực +5%', he: s => s.ta - s.ban >= 5 && { luc: 1.05 } },
});
export const HE_GOC = Object.freeze({ toc: 1, luc: 1 });

/** Dấu ấn của một trận. LEGEND không có Dấu ấn riêng, chỉ mượn của vợt khác: muon là mã vợt được mượn. Không có Dấu ấn thì trả về null. */
export function taoDauAn(id, { to = 11, muon = null } = {}) {
  const ma = id === 'vot-legend' ? muon : id, d = Object.hasOwn(DAU_AN, ma || '') ? DAU_AN[ma] : null;
  if (!d) return null;
  const s = { ta: 0, ban: 0, to, cham: 0 }; let chuoi = 0, da = false;
  return {
    id, ma, ten: d.ten, tac: d.tac, khi: d.khi, gon: d.gon || d.tac, // gon: câu ngắn cho nhãn trong trận
    /** Hệ số đang có tác dụng. */
    he() { const h = d.he?.(s); if (h) da = true; return h ? { ...HE_GOC, ...h } : HE_GOC; },
    /** Một cú chạm bóng của bất kỳ ai: số thứ tự trong pha, cú giao là 1. */
    cham(n) { s.cham = n; },
    /** Cú đánh của người chơi (không tính giao bóng). chuan: thả đúng nhịp. dayRoi: thanh Hứng khởi đã đầy. Trả về số ô thêm. */
    danh({ chuan = false, dayRoi = false } = {}) {
      chuoi = chuan ? chuoi + 1 : 0; if (chuoi < 3) return 0;
      chuoi = 0; if (dayRoi || !d.ba) return 0; da = true; return d.ba;
    },
    /** Tỉ số lúc giao bóng. */
    tiSo(ta, ban) { s.ta = ta; s.ban = ban; },
    hetPha() { s.cham = 0; },
    daBat: () => da, trangThai: () => ({ ...s, chuoi }),
  };
}
