// Giá Sao của 20 món Trang bị chuyển từ Tủ đồ sang (Trung 24/12: 15 đến 30 Sao mua đứt là quá rẻ so với chỉ số).
// Cùng hệ với shop-catalog.mjs: mua đứt = 3 lần giá 30 ngày. Vợt và giày 2 điểm phần trăm bằng giá vợt, giày thuê 1% + 1%.
// Tách khỏi catalog vì 30 mã ở đó dùng cho vòng ưu đãi ngày. Máy chủ giữ giá thật: supabase/migrations/20261224150000_gia_trang_bi.sql.
const nhom = [
  ['Vợt', 150, 450, [['vot-song', 'Vợt Sóng Biển']]],
  ['Vợt', 250, 700, [['vot-carbon', 'Vợt carbon'], ['vot-huong', 'Vợt Hướng Dương'], ['vot-sam', 'Vợt Sấm Sét'], ['vot-nham', 'Vợt mặt nhám']]],
  ['Giày', 200, 600, [['giay-bam', 'Giày bám sân']]],
  ['Băng tay', 180, 500, [['bang-tay', 'Băng tay']]],
  ['Băng tay', 100, 300, [['bang-tran', 'Băng cẳng tay']]],
  ...[['song', 'Sóng'], ['sao', 'Sao'], ['set', 'Sét'], ['lua', 'Lửa']].flatMap(([k, n]) => [
    ['Băng tay', 100, 300, [['bang-' + k, 'Băng tay ' + n]]],
    ['Vớ', 100, 300, [['vo-' + k, 'Vớ ' + n]]],
    ['Kính', 100, 300, [['kinh-' + k, 'Kính ' + n]]],
  ]),
];
export const gearCatalog = nhom.flatMap(([group, week, month, mon]) => mon.map(([id, name]) => ({ id, name, group, tab: 0, week, month, buy: month * 3 })));
export const gearPrice = new Map(gearCatalog.map(i => [i.id, i]));
