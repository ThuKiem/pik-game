// Năm vợt đặc biệt mới (Trung duyệt kế hoạch 24/12/2026, đợt 4): cách nhận và tiến độ. Đi cùng công tắc Dấu ấn (DAU_AN_MO, dau-an.mjs): tắt thì không đếm, không nhận, không hiện.
// Bảy vợt đặc biệt còn lại đã có cách nhận trong game: Vợt vàng ở Giải Khó, sáu vợt World Tour ở world-tour-rewards.mjs.
// Không chạm DOM. Không có kho lưu riêng: LEGEND, Phượng Hoàng, Thủ Khoa đọc từ thành tích đã lưu; hai vợt kia ghi vào pik_daily.tong và pik_items nên đi theo tài khoản như các món khác.
export const VOT_DB = Object.freeze([
  { id: 'vot-legend', name: 'Vợt LEGEND', dich: 8, cach: 'Vô địch cả 8 giải World Tour' },
  { id: 'vot-phuong-hoang', name: 'Vợt Phượng Hoàng', dich: 5, cach: 'Thắng ngược 5 trận World Tour sau khi bị dẫn từ 5 điểm' },
  { id: 'vot-thu-khoa', name: 'Vợt Thủ Khoa', dich: 1, cach: 'Tốt nghiệp Học viện' },
  { id: 'vot-ba-muoi-ngay', name: 'Vợt Ba Mươi Ngày', dich: 30, cach: 'Xong Thử thách ngày đủ 30 ngày, không cần liền nhau' },
  { id: 'vot-trang-luoi', name: 'Vợt Trắng Lưới', dich: 1, cach: 'Thắng 11–0 một trận với máy ở mức Khó hoặc Pro' },
].map(x => Object.freeze({ ...x, mac: 'vot', nhom: 'vot', hiem: x.id === 'vot-legend' })));
const so = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** Tiến độ từng vợt. champs, comebacks: từ phần thưởng World Tour. tn: đã tốt nghiệp. tong: số ngày xong thử thách. items: món đã nhận vĩnh viễn. */
export function tienDoVot({ champs = 0, comebacks = 0, tn = false, tong = 0, items = [] } = {}) {
  const dat = { 'vot-legend': so(champs), 'vot-phuong-hoang': so(comebacks), 'vot-thu-khoa': tn ? 1 : 0, 'vot-ba-muoi-ngay': so(tong), 'vot-trang-luoi': 0 };
  return Object.fromEntries(VOT_DB.map(v => [v.id, { current: items.includes(v.id) ? v.dich : Math.min(v.dich, dat[v.id]), target: v.dich }]));
}
export const votDaCo = tienDo => VOT_DB.filter(v => tienDo[v.id].current >= v.dich).map(v => v.id);

/** Một trận với máy vừa xong có đạt Trắng Lưới không. */
export const trangLuoi = ({ thang, ta, ban, muc }) => !!thang && ta >= 11 && ban === 0 && (muc === 'hard' || muc === 'pro');
