// Dữ liệu tham chiếu cho bản xem trước. Chỉ máy chủ được quyết định giá và trừ Sao.
// Mã món (id) không bao giờ đổi. 30 món đầu giữ nguyên giá từ bản 17/12, món mới thêm sau.
// Số món không được chia hết cho 7, vì ưu đãi ngày lấy món thứ ((ngày × 5 + i) × 7) mod số món.
export const DAY = 86400000;
export const tabs = ['Trang phục', 'Vợt', 'Giày', 'Phụ kiện', 'Hiệu ứng', 'Biểu cảm'];
export const rarities = {
  thuong: 'Thường',
  hiem: 'Hiếm',
  'su-thi': 'Sử thi',
  'huyen-thoai': 'Huyền thoại',
};
// [mã, tên, tab, nhóm, độ hiếm, giá 7 ngày, giá 30 ngày, mô tả]
const rows = [
  ['bo-san-co-co-dien', 'Bộ Sân cỏ cổ điển', 0, 'Trang phục', 'su-thi', 350, 1000, 'Polo trắng viền xanh lá kiểu sân cỏ truyền thống, có bản nam và nữ.'],
  ['bo-neon-dem', 'Bộ Neon đêm', 0, 'Trang phục', 'su-thi', 350, 1000, 'Xanh đêm, đường viền phản quang xanh ngọc sáng dưới đèn sân.'],
  ['bo-pho-den-long', 'Bộ Phố đèn lồng', 0, 'Trang phục', 'su-thi', 350, 1000, 'Đỏ may mắn, cổ trụ, khuy tết và mây thêu chỉ vàng.'],
  ['bo-cipu', 'Bộ Cipu', 0, 'Trang phục', 'su-thi', 350, 1000, 'Phối khối xanh coban, xanh trời và trắng.'],
  ['bo-retro-80', 'Bộ Retro 80', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo gió nửa khóa phối san hô, tím và xanh ngọc.'],
  ['bo-mua-nhiet-doi', 'Bộ Mưa nhiệt đới', 0, 'Trang phục', 'su-thi', 350, 1000, 'Họa tiết lá monstera và lá cọ trên nền bạc hà.'],
  ['vot-gach-bong', 'Vợt Gạch bông', 1, 'Vợt', 'hiem', 250, 700, 'Mặt vợt in hoa văn gạch bông xanh kem.'],
  ['vot-den-long', 'Vợt Đèn lồng', 1, 'Vợt', 'hiem', 250, 700, 'Nền đỏ thắm, đèn lồng giấy và sao vàng nhỏ.'],
  ['vot-la-dua', 'Vợt Lá dừa', 1, 'Vợt', 'hiem', 250, 700, 'Xanh ngọc lục bảo với bóng lá dừa.'],
  ['vot-guong-bac', 'Vợt Gương bạc', 1, 'Vợt', 'hiem', 250, 700, 'Mặt crôm bạc sáng bóng như gương.'],
  ['vot-song-dien', 'Vợt Sóng điện', 1, 'Vợt', 'hiem', 250, 700, 'Tia sét xanh điện trên nền xanh đêm, viền phát sáng.'],
  ['vot-dai-ngan-ha', 'Vợt Dải ngân hà', 1, 'Vợt', 'hiem', 250, 700, 'Thiên hà xoắn ốc và các vì sao.'],
  ['giay-trang-tinh', 'Giày Trắng tinh', 2, 'Giày', 'hiem', 200, 600, 'Giày sân trắng toàn bộ, đế trắng.'],
  ['giay-de-neon', 'Giày Đế neon', 2, 'Giày', 'hiem', 200, 600, 'Xanh đêm điểm chanh neon và hồng, đế chanh.'],
  ['giay-gach-bong', 'Giày Gạch bông', 2, 'Giày', 'hiem', 200, 600, 'Thân kem in họa tiết gạch bông xanh.'],
  ['giay-may-trang', 'Giày Mây trắng', 2, 'Giày', 'hiem', 200, 600, 'Xanh trời in mây trắng bồng bềnh.'],
  ['mu-luoi-trai', 'Mũ lưỡi trai', 3, 'Mũ và kính', 'thuong', 120, 350, 'Xanh đêm, vành viền ngọc, hông lưới chanh.'],
  ['kinh-the-thao', 'Kính thể thao', 3, 'Mũ và kính', 'thuong', 120, 350, 'Gọng ngọc, tròng chuyển cam hồng.'],
  ['bang-do-soc', 'Băng đô sọc', 3, 'Băng và quấn cán', 'thuong', 120, 350, 'Băng đô vải bông sọc trắng ngọc.'],
  ['mu-bucket', 'Mũ bucket', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ tai bèo xanh đêm, đính huy hiệu bóng.'],
  ['vet-sao-bang', 'Vệt Sao băng', 4, 'Vệt bóng', 'hiem', 200, 600, 'Bóng kéo theo vệt sao chổi xanh trắng.'],
  ['vet-lua', 'Vệt Lửa', 4, 'Vệt bóng', 'hiem', 200, 600, 'Bóng bốc lửa mỗi cú đánh mạnh.'],
  ['vet-phao-hoa', 'Vệt Pháo hoa', 4, 'Vệt bóng', 'hiem', 200, 600, 'Pháo hoa nhỏ nở dọc đường bóng.'],
  ['pock', 'Pock!', 4, 'Vệt bóng', 'hiem', 200, 600, 'Chữ POCK! kiểu truyện tranh khi chạm bóng.'],
  ['an-mung-xoay-vot', 'Ăn mừng Xoay vợt', 5, 'Động tác', 'hiem', 150, 450, 'Xoay vợt trên đầu ngón tay sau điểm thắng.'],
  ['an-mung-nhay-cang', 'Ăn mừng Nhảy cẫng', 5, 'Động tác', 'hiem', 150, 450, 'Nhảy cẫng lên, hai tay giơ cao giữa mưa giấy.'],
  ['giao-bong-tung-cao', 'Giao bóng Tung cao', 5, 'Động tác', 'hiem', 150, 450, 'Tung bóng thật cao trước cú giao.'],
  ['intro-buoc-ra-san', 'Intro Bước ra sân', 5, 'Động tác', 'hiem', 150, 450, 'Tự tin bước ra sân và vẫy tay chào.'],
  ['sticker-bieu-cam-6-nhan-vat', 'Sticker Biểu cảm 6 nhân vật', 5, 'Sticker', 'thuong', 80, 250, 'Sáu mặt cười dùng trong trận.'],
  ['sticker-cau-cua-mieng-san-pickleball', 'Sticker Câu cửa miệng sân pickleball', 5, 'Sticker', 'thuong', 80, 250, 'Của tôi! Hay! Đẹp!'],
  // Thêm 22/12/2026
  ['bo-bo-vang', 'Bộ Bơ vàng', 0, 'Trang phục', 'hiem', 250, 700, 'Một màu vàng bơ dịu từ đầu đến chân, màu hot nhất mùa này.'],
  ['bo-ke-ca-ro', 'Bộ Kẻ ca rô', 0, 'Trang phục', 'hiem', 250, 700, 'Ca rô xanh pastel, chân váy bèo nhẹ.'],
  ['bo-xo-thom', 'Bộ Xô thơm', 0, 'Trang phục', 'hiem', 250, 700, 'Xanh xô thơm, cổ kem, kiểu câu lạc bộ sang trọng.'],
  ['bo-hoang-hon', 'Bộ Hoàng hôn', 0, 'Trang phục', 'su-thi', 350, 1000, 'Chuyển màu từ san hô sang vàng nắng chiều.'],
  ['bo-ao-gio-duong-pho', 'Bộ Áo gió đường phố', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo khoác sân đen phối chanh, từ sân ra phố đều hợp.'],
  ['bo-nha-vo-dich', 'Bộ Nhà vô địch', 0, 'Trang phục', 'huyen-thoai', 550, 1600, 'Trắng viền vàng kim, thêu vòng nguyệt quế, lấp lánh ánh vàng.'],
  ['vot-kem-cam', 'Vợt Kem cam', 1, 'Vợt', 'thuong', 150, 400, 'Hai màu cam và kem cắt chéo, gọn gàng.'],
  ['vot-hong-hac', 'Vợt Hồng hạc', 1, 'Vợt', 'thuong', 150, 400, 'Hồng hạc rực rỡ với một sọc trắng chéo.'],
  ['vot-carbon-tho', 'Vợt Carbon thô', 1, 'Vợt', 'hiem', 250, 700, 'Mặt carbon dệt nhám đen, chỉ chanh mảnh, kiểu vợt thi đấu.'],
  ['vot-kevlar-da-lop', 'Vợt Kevlar đa lớp', 1, 'Vợt', 'su-thi', 400, 1100, 'Lớp carbon, kevlar vàng và sợi đỏ đan lộ rõ.'],
  ['vot-kham-xa-cu', 'Vợt Khảm xà cừ', 1, 'Vợt', 'su-thi', 400, 1100, 'Sơn mài đen khảm hoa sen xà cừ óng ánh.'],
  ['vot-rong-vang', 'Vợt Rồng vàng', 1, 'Vợt', 'huyen-thoai', 650, 1800, 'Rồng vàng uốn lượn trên nền đen, viền phát sáng.'],
  ['giay-xo-thom', 'Giày Xô thơm', 2, 'Giày', 'thuong', 120, 350, 'Da lộn xanh xô thơm, dây kem, đế cao su nâu.'],
  ['giay-hoang-hon', 'Giày Hoàng hôn', 2, 'Giày', 'hiem', 200, 600, 'Chuyển màu san hô sang đào, đế trắng.'],
  ['giay-carbon-den', 'Giày Carbon đen', 2, 'Giày', 'su-thi', 320, 900, 'Đen tuyền, tấm đỡ vân carbon và mũi giày gia cố chanh.'],
  ['giay-vang-kim', 'Giày Vàng kim', 2, 'Giày', 'huyen-thoai', 520, 1500, 'Trắng cao cấp phủ vàng kim, lấp lánh ánh vàng.'],
  ['visor-trang-san', 'Visor Trắng sân', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ nửa đầu trắng, vành trong màu chanh.'],
  ['visor-bo-vang', 'Visor Bơ vàng', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ nửa đầu vàng bơ viền trắng.'],
  ['kinh-trang-guong', 'Kính Tráng gương', 3, 'Mũ và kính', 'hiem', 180, 500, 'Gọng trắng, tròng tráng gương xanh tím.'],
  ['bang-tay-doi', 'Băng tay đôi', 3, 'Băng và quấn cán', 'thuong', 90, 250, 'Một đôi băng tay bông san hô và ngọc.'],
  ['quan-can-chanh', 'Quấn cán Chanh', 3, 'Băng và quấn cán', 'thuong', 90, 250, 'Cuộn quấn cán chanh có lỗ thoáng.'],
  ['quan-can-cau-vong', 'Quấn cán Cầu vồng', 3, 'Băng và quấn cán', 'hiem', 180, 500, 'Cuộn quấn cán chuyển bảy sắc cầu vồng.'],
  ['tui-deo-cheo', 'Túi Đeo chéo', 3, 'Túi', 'hiem', 180, 500, 'Túi đeo chéo gọn nhẹ ngọc và san hô, có ngăn vợt.'],
  ['balo-vot', 'Ba lô Vợt', 3, 'Túi', 'hiem', 180, 500, 'Ba lô xanh đêm có ngăn vợt bên hông, khóa chanh.'],
  ['tui-giai-dau', 'Túi Giải đấu', 3, 'Túi', 'su-thi', 320, 900, 'Túi lớn trắng xanh cho người đi giải, chứa nhiều vợt.'],
  ['bong-chanh-neon', 'Bóng Chanh neon', 4, 'Bóng', 'thuong', 100, 300, 'Bóng ngoài trời xanh chanh neon dễ nhìn.'],
  ['bong-keo-hong', 'Bóng Kẹo hồng', 4, 'Bóng', 'thuong', 100, 300, 'Bóng hồng kẹo với đường xoáy trắng.'],
  ['bong-cau-vong', 'Bóng Cầu vồng', 4, 'Bóng', 'hiem', 200, 600, 'Bóng sọc bảy màu.'],
  ['bong-dua-hau', 'Bóng Dưa hấu', 4, 'Bóng', 'hiem', 200, 600, 'Vỏ xanh sọc, lỗ bóng đỏ như ruột dưa.'],
  ['bong-da-quang', 'Bóng Dạ quang', 4, 'Bóng', 'su-thi', 350, 1000, 'Bóng phát sáng xanh lục như dạ quang.'],
  ['vet-cau-vong', 'Vệt Cầu vồng', 4, 'Vệt bóng', 'hiem', 200, 600, 'Dải lụa cầu vồng bay theo bóng.'],
  ['vet-bang-tuyet', 'Vệt Băng tuyết', 4, 'Vệt bóng', 'hiem', 200, 600, 'Bông tuyết và sương giá xanh băng.'],
  ['vet-sam-set', 'Vệt Sấm sét', 4, 'Vệt bóng', 'su-thi', 350, 1000, 'Tia điện tím trắng quấn quanh bóng.'],
  ['vet-hoa-dao', 'Vệt Hoa đào', 4, 'Vệt bóng', 'su-thi', 350, 1000, 'Cánh hoa đào hồng bay theo đường bóng.'],
  ['vet-rong-lua', 'Vệt Rồng lửa', 4, 'Vệt bóng', 'huyen-thoai', 550, 1600, 'Rồng lửa vàng đỏ cuộn theo bóng.'],
  ['an-mung-cui-chao', 'Ăn mừng Cúi chào', 5, 'Động tác', 'thuong', 100, 300, 'Cúi chào lịch sự, tay đặt lên ngực.'],
  ['an-mung-nhay-sap', 'Ăn mừng Nhảy sạp', 5, 'Động tác', 'su-thi', 320, 900, 'Nhảy sạp tre vui nhộn sau điểm quyết định.'],
  ['sticker-meo-pickle', 'Sticker Mèo Pickle', 5, 'Sticker', 'thuong', 80, 250, 'Mèo xanh mũm mĩm cầm vợt nhỏ.'],
  ['sticker-tet', 'Sticker Tết', 5, 'Sticker', 'hiem', 150, 450, 'Bao lì xì, cành mai vàng và quả bóng.'],
];
export const catalog = rows.map(([id, name, tab, group, , week, month]) =>
  ({ id, name, tab, group, week, month, buy: month * 3 }));
// Phần hiển thị riêng của giao diện (máy chủ không lưu): độ hiếm, mô tả, món mới.
export const info = Object.fromEntries(rows.map(([id, , , , rarity, , , desc], i) =>
  [id, { rarity, desc, isNew: i >= 30 }]));

// Mẫu thử đổi ngày theo giờ Việt Nam. API sẽ cung cấp danh sách chính thức.
export function dailyIds(now) {
  const day = Math.floor((now + 7 * 3600000) / DAY);
  return Array.from({ length: 5 }, (_, i) => catalog[(day * 5 + i) * 7 % catalog.length].id);
}
export function listShop(tab, deals, inventory = {}) {
  return catalog.filter(item => (tab === 'deal' ? deals.includes(item.id) : item.tab === tab)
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
