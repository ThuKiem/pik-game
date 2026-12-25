// Dữ liệu tham chiếu cho bản xem trước. Chỉ máy chủ được quyết định giá và trừ Sao.
export const DAY = 86400000;
export const tabs = ['Trang phục', 'Hiệu ứng và biểu cảm', 'Hôm nay'];
const groups = [
  [0, 'Trang phục', 350, 1000, ['Bộ Sân cỏ cổ điển', 'Bộ Neon đêm', 'Bộ Phố đèn lồng', 'Bộ Cipu', 'Bộ Retro 80', 'Bộ Mưa nhiệt đới']],
  [0, 'Vợt', 250, 700, ['Vợt Gạch bông', 'Vợt Đèn lồng', 'Vợt Lá dừa', 'Vợt Gương bạc', 'Vợt Sóng điện', 'Vợt Dải ngân hà']],
  [0, 'Giày', 200, 600, ['Giày Trắng tinh', 'Giày Đế neon', 'Giày Gạch bông', 'Giày Mây trắng']],
  [0, 'Phụ kiện', 120, 350, ['Mũ lưỡi trai', 'Kính thể thao', 'Băng đô sọc', 'Mũ bucket']],
  [1, 'Hiệu ứng', 200, 600, ['Vệt Sao băng', 'Vệt Lửa', 'Vệt Pháo hoa', 'Pock!']],
  [1, 'Động tác', 150, 450, ['Ăn mừng Xoay vợt', 'Ăn mừng Nhảy cẫng', 'Giao bóng Tung cao', 'Intro Bước ra sân']],
  [1, 'Sticker', 80, 250, ['Sticker Biểu cảm 6 nhân vật', 'Sticker Câu cửa miệng sân pickleball']]
];
function slug(name) {
  return name.toLowerCase().replaceAll('đ', 'd').normalize('NFD')
    .replace(/\p{M}|!/gu, '').replaceAll(' ', '-');
}
export const catalog = groups.flatMap(([tab, group, week, month, names]) =>
  names.map(name => ({ id: slug(name), name, tab, group, week, month, buy: month * 3 })));

// Mẫu thử đổi ngày theo giờ Việt Nam. API sẽ cung cấp danh sách chính thức.
export function dailyIds(now) {
  const day = Math.floor((now + 7 * 3600000) / DAY);
  return Array.from({ length: 5 }, (_, i) => catalog[(day * 5 + i) * 7 % catalog.length].id);
}
export function listShop(tab, deals, inventory = {}) {
  return catalog.filter(item => (tab === 2 ? deals.includes(item.id) : item.tab === tab)
    && !inventory[item.id]?.permanent);
}
export function quote(item, term, now, deals, entry = {}) {
  if (!['week', 'month', 'buy'].includes(term)) throw new RangeError('Thời hạn không hợp lệ');
  const { expiresAt = null, rentPaid = 0, permanent = false } = entry;
  if (permanent || rentPaid >= item.buy) return null;
  const remaining = expiresAt == null ? null : (expiresAt - now) / DAY;
  const renewal = term !== 'buy' && remaining !== null && remaining >= -7 && remaining <= 3;
  const discount = deals.includes(item.id) ? 20 : renewal ? 10 : 0;
  const full = Math.round(item.buy * (term === 'buy' ? 100 - discount : 100) / 100);
  const balance = Math.max(0, full - rentPaid);
  const cost = term === 'buy' ? balance : Math.min(balance, Math.round(item[term] * (100 - discount) / 100));
  const owned = cost === balance;
  const until = owned ? null : Math.max(now, expiresAt ?? now) + (term === 'week' ? 7 : 30) * DAY;
  return { cost, discount, permanent: owned, expiresAt: until,
    blocked: until !== null && until > now + 60 * DAY, left: balance - cost };
}
