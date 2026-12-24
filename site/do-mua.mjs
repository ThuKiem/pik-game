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
  { id: 'mua-dong-2027', name: 'Mùa Đông', from: gio('2027-01-11T00:00'), to: null, target: 5, gift: 'vet-bang-tuyet' },
  { id: 'tet-2027', name: 'Tết', from: gio('2027-01-23T00:00'), to: null, target: 5, gift: 'vet-hoa-dao' },
];
const mon = (season, id, name, group, week, month) => ({ id, name, tab: 0, group, week, month, buy: month * 3, season });
export const seasonCatalog = [
  mon('giang-sinh-2026', 'bo-giang-sinh', 'Bộ Giáng Sinh', 'Trang phục', 525, 1500),
  mon('giang-sinh-2026', 'vot-keo-gay', 'Vợt Kẹo Gậy', 'Vợt', 375, 1050),
  mon('nam-moi-2027', 'bo-nam-moi', 'Bộ Năm Mới', 'Trang phục', 525, 1500),
  mon('nam-moi-2027', 'vot-dem-nguoc', 'Vợt Đếm Ngược', 'Vợt', 375, 1050),
  mon('mua-dong-2027', 'bo-mua-dong', 'Bộ Cực Quang', 'Trang phục', 525, 1500),
  mon('mua-dong-2027', 'vot-pha-le-bang', 'Vợt Pha Lê Băng', 'Vợt', 375, 1050),
  mon('tet-2027', 'bo-tet', 'Bộ Múa Lân', 'Trang phục', 525, 1500),
  mon('tet-2027', 'vot-li-xi', 'Vợt Lì Xì', 'Vợt', 375, 1050),
];
export const seasonGifts = [
  { id: 'vo-tuan-loc', name: 'Vớ Tuần Lộc', group: 'Vớ' },
  { id: 'vet-hoa-giay', name: 'Vệt Hoa Giấy', group: 'Vệt bóng' },
  { id: 'vet-bang-tuyet', name: 'Vệt Băng Tuyết', group: 'Vệt bóng' },
  { id: 'vet-hoa-dao', name: 'Vệt Hoa Đào', group: 'Vệt bóng' },
];
// Lịch đi kèm bản game, dùng khi chưa đăng nhập. Đăng nhập rồi thì theo khóa seasons của máy chủ.
export const localSeasons = (now, list = seasons) => list.filter(s => now >= s.from && (s.to == null || now < s.to)).map(s => ({
  id: s.id, name: s.name, startsAt: s.from, endsAt: s.to, open: true, target: s.target, progress: 0, claimed: false,
  gift: seasonGifts.find(g => g.id === s.gift), items: seasonCatalog.filter(i => i.season === s.id) }));
