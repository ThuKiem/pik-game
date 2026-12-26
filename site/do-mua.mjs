// Đồ theo mùa (Trung duyệt 24/12/2026): mùa, món bán bằng Sao trong mùa và món tặng cho người thắng đủ trận.
// Giá cao hơn món thường 50% (Master Plan 5.4), cùng hệ: mua đứt = 3 lần giá 30 ngày. Tách khỏi shop-catalog.mjs vì 30 mã ở đó
// dùng cho vòng ưu đãi ngày. Máy chủ giữ giá, ngày mở bán và số trận thắng: supabase/migrations/20261224210000_ban_theo_mua.sql.
// Thêm mùa mới: thêm dòng ở đây và trong một tệp SQL mới, hình món ở site/items/o, tranh mặc ở site/full/bo (scripts/tu-do/dung-bo-do.py),
// họa tiết trong trận ở neon-v2.mjs, vợt ở cosmetics-3d.mjs, chỉ số vợt ở chi-so-do.mjs.
// to = null: bán mãi, không đóng (Trung 24/12/2026 giữ đồ Giáng Sinh và Năm Mới luôn trên Cửa hàng). Mùa có hạn thì to = gio('…').
const gio = s => Date.parse(s + '+07:00');
export const seasons = [
  { id: 'giang-sinh-2026', name: 'Giáng Sinh', from: gio('2026-12-24T00:00'), to: null, target: 5, gift: 'vo-tuan-loc' },
  { id: 'nam-moi-2027', name: 'Năm Mới', from: gio('2026-12-24T00:00'), to: null, target: 5, gift: 'vet-hoa-giay' },
  { id: 'mua-dong-2027', name: 'Mùa Đông', from: gio('2026-12-26T00:00'), to: null, target: 5, gift: 'vet-bang-tuyet' },
  { id: 'tet-2027', name: 'Tết', from: gio('2027-01-23T00:00'), to: null, target: 5, gift: 'vet-hoa-dao' },
  { id: 'mua-xuan-2027', name: 'Mùa Xuân', from: gio('2027-03-01T00:00'), to: null, target: 5, gift: 'vo-hoa-cuc' },
  { id: 'mua-he-2027', name: 'Mùa Hè', from: gio('2027-06-01T00:00'), to: null, target: 5, gift: 'bong-dua-hau' },
  { id: 'trung-thu-2027', name: 'Trung Thu', from: gio('2027-09-01T00:00'), to: null, target: 5, gift: 'bang-tho-ngoc' },
  { id: 'halloween-2027', name: 'Halloween', from: gio('2027-10-15T00:00'), to: null, target: 5, gift: 'vo-phu-thuy' },
];
const mon = (season, id, name, group, week, month) => ({ id, name, tab: 0, group, week, month, buy: month * 3, season });
// Xếp như máy chủ trả về: giá mua đứt cao trước, cùng giá thì theo mã.
export const seasonCatalog = [
  mon('giang-sinh-2026', 'bo-giang-sinh', 'Bộ Giáng Sinh', 'Trang phục', 525, 1500),
  mon('giang-sinh-2026', 'vot-keo-gay', 'Vợt Kẹo Gậy', 'Vợt', 375, 1050),
  mon('nam-moi-2027', 'bo-nam-moi', 'Bộ Năm Mới', 'Trang phục', 525, 1500),
  mon('nam-moi-2027', 'vot-dem-nguoc', 'Vợt Đếm Ngược', 'Vợt', 375, 1050),
  mon('mua-dong-2027', 'bo-mua-dong', 'Bộ Sương Núi', 'Trang phục', 525, 1500),
  mon('mua-dong-2027', 'vot-suong-nui', 'Vợt Sương Núi', 'Vợt', 375, 1050),
  mon('mua-dong-2027', 'giay-suong-nui', 'Giày Sương Núi', 'Giày', 300, 900),
  mon('mua-dong-2027', 'mu-suong-nui', 'Băng đầu Sương Núi', 'Mũ', 180, 525),
  mon('mua-dong-2027', 'bang-suong-nui', 'Băng tay Sương Núi', 'Băng tay', 150, 450),
  mon('mua-dong-2027', 'kinh-suong-nui', 'Kính Sương Núi', 'Kính', 150, 450),
  mon('mua-dong-2027', 'vo-suong-nui', 'Vớ Sương Núi', 'Vớ', 150, 450),
  mon('tet-2027', 'bo-tet', 'Bộ Cánh Mai', 'Trang phục', 525, 1500),
  mon('tet-2027', 'vot-li-xi', 'Vợt Cánh Mai', 'Vợt', 375, 1050), // tên cũ: Vợt Lì Xì, đổi 26/12/2026; mã giữ nguyên
  mon('tet-2027', 'giay-canh-mai', 'Giày Cánh Mai', 'Giày', 300, 900),
  mon('tet-2027', 'mu-canh-mai', 'Mũ Cánh Mai', 'Mũ', 180, 525),
  mon('tet-2027', 'bang-canh-mai', 'Băng tay Cánh Mai', 'Băng tay', 150, 450),
  mon('tet-2027', 'kinh-canh-mai', 'Kính Cánh Mai', 'Kính', 150, 450),
  mon('tet-2027', 'vo-canh-mai', 'Vớ Cánh Mai', 'Vớ', 150, 450),
  mon('mua-xuan-2027', 'bo-mua-xuan', 'Bộ Cúc Dại', 'Trang phục', 525, 1500),
  mon('mua-xuan-2027', 'vot-canh-buom', 'Vợt Cánh Bướm', 'Vợt', 375, 1050),
  mon('mua-he-2027', 'bo-mua-he', 'Bộ Cá Đuối', 'Trang phục', 525, 1500),
  mon('mua-he-2027', 'vot-dua-hau', 'Vợt Dưa Hấu', 'Vợt', 375, 1050),
  mon('trung-thu-2027', 'bo-trung-thu', 'Bộ Trăng Rằm', 'Trang phục', 525, 1500),
  mon('trung-thu-2027', 'vot-den-ong-sao', 'Vợt Đèn Ông Sao', 'Vợt', 375, 1050),
  mon('halloween-2027', 'bo-halloween', 'Bộ Mèo Đêm', 'Trang phục', 525, 1500),
  mon('halloween-2027', 'vot-bi-ngo', 'Vợt Bí Ngô', 'Vợt', 375, 1050),
];
export const seasonGifts = [
  { id: 'vo-tuan-loc', name: 'Vớ Tuần Lộc', group: 'Vớ' },
  { id: 'vet-hoa-giay', name: 'Vệt Hoa Giấy', group: 'Vệt bóng' },
  { id: 'vet-bang-tuyet', name: 'Vệt Băng Tuyết', group: 'Vệt bóng' },
  { id: 'vet-hoa-dao', name: 'Vệt Hoa Đào', group: 'Vệt bóng' },
  { id: 'vo-hoa-cuc', name: 'Vớ Hoa Cúc', group: 'Vớ' },
  { id: 'bong-dua-hau', name: 'Bóng Dưa Hấu', group: 'Bóng' },
  { id: 'bang-tho-ngoc', name: 'Băng tay Thỏ Ngọc', group: 'Băng tay' },
  { id: 'vo-phu-thuy', name: 'Vớ Phù Thủy', group: 'Vớ' },
];
// Băng tay, vớ, kính bán theo mùa: thuộc Vật phẩm như phụ kiện khác (ITEMS trong index.html), không phải đồ ngoại hình. Bộ đủ tám món: Trung duyệt 26/12/2026.
export const phuKienMua = seasonCatalog.filter(i => ['Băng tay', 'Vớ', 'Kính'].includes(i.group));
// Lịch đi kèm bản game, dùng khi chưa đăng nhập. Đăng nhập rồi thì theo khóa seasons của máy chủ.
export const localSeasons = (now, list = seasons) => list.filter(s => now >= s.from && (s.to == null || now < s.to)).map(s => ({
  id: s.id, name: s.name, startsAt: s.from, endsAt: s.to, open: true, target: s.target, progress: 0, claimed: false,
  gift: seasonGifts.find(g => g.id === s.gift), items: seasonCatalog.filter(i => i.season === s.id) }));
