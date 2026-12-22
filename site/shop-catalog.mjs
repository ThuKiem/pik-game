// Dữ liệu tham chiếu cho bản xem trước. Chỉ máy chủ được quyết định giá và trừ Sao.
// Mã món (id) không bao giờ đổi. 30 món đầu giữ nguyên giá từ bản 17/12, món mới thêm sau.
// Số món không được chia hết cho 7, vì ưu đãi ngày lấy món thứ ((ngày × 5 + i) × 7) mod số món.
export const DAY = 86400000;
export const tabs = ['Trang phục', 'Vợt', 'Giày', 'Phụ kiện', 'Hiệu ứng', 'Biểu cảm'];
// Mã bậc giữ nguyên; tên hiển thị theo kiểu cửa hàng thời trang (Trung 22/12: thanh lịch, không kiểu game nhập vai).
export const rarities = {
  thuong: 'Cơ bản',
  hiem: 'Tuyển chọn',
  'su-thi': 'Cao cấp',
  'huyen-thoai': 'Giới hạn',
};
// [mã, tên, tab, nhóm, độ hiếm, giá 7 ngày, giá 30 ngày, mô tả]
const rows = [
  ['bo-san-co-co-dien', 'Bộ Sân cỏ cổ điển', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo gile len vặn thừng màu kem viền xanh rêu, quần short xanh rêu.'],
  ['bo-neon-dem', 'Bộ Xanh đêm', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo cổ đứng khóa chéo xanh navy, viền xanh nhạt, quần short cùng màu.'],
  ['bo-pho-den-long', 'Bộ Rồng ngọc', 0, 'Trang phục', 'su-thi', 350, 1000, 'Sơ mi cổ mở xanh ngọc thêu rồng vàng, quần short màu kem.'],
  ['bo-cipu', 'Bộ Cipu', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo khoác khóa kéo trắng phối tay xanh coban, chân váy xếp ly xanh.'],
  ['bo-retro-80', 'Bộ Thủy thủ', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo cổ thủy thủ màu san hô thắt nơ kem, quần short cùng màu.'],
  ['bo-mua-nhiet-doi', 'Bộ Xanh chanh', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo thun xanh coban phối chéo xanh chanh, quần short xanh, mũ lưỡi trai bạc hà.'],
  ['vot-gach-bong', 'Vợt Gạch bông', 1, 'Vợt', 'hiem', 250, 700, 'Hoa văn gạch bông xanh sương trên nền kem.'],
  ['vot-den-long', 'Vợt Đỏ son', 1, 'Vợt', 'hiem', 250, 700, 'Sơn mờ đỏ son, một sọc kem mảnh.'],
  ['vot-la-dua', 'Vợt Lá dừa', 1, 'Vợt', 'hiem', 250, 700, 'Bóng lá dừa in chìm trên nền xanh rêu.'],
  ['vot-guong-bac', 'Vợt Bạc mờ', 1, 'Vợt', 'hiem', 250, 700, 'Bạc phun cát mờ, viền xám than.'],
  ['vot-song-dien', 'Vợt Xanh khói', 1, 'Vợt', 'hiem', 250, 700, 'Chuyển màu xanh khói sang xám sương.'],
  ['vot-dai-ngan-ha', 'Vợt Cẩm thạch', 1, 'Vợt', 'hiem', 250, 700, 'Vân đá cẩm thạch trắng xám nhẹ.'],
  ['giay-trang-tinh', 'Giày Trắng tinh', 2, 'Giày', 'hiem', 200, 600, 'Giày sân da trơn trắng toàn bộ, đế trắng.'],
  ['giay-de-neon', 'Giày Xanh rêu', 2, 'Giày', 'hiem', 200, 600, 'Thân kem phối xanh rêu, đế trắng.'],
  ['giay-gach-bong', 'Giày Xanh navy', 2, 'Giày', 'hiem', 200, 600, 'Thân trắng phối xanh navy, đế trắng.'],
  ['giay-may-trang', 'Giày Xanh coban', 2, 'Giày', 'hiem', 200, 600, 'Thân trắng phối xanh coban, đế trắng.'],
  ['mu-luoi-trai', 'Mũ lưỡi trai', 3, 'Mũ và kính', 'thuong', 120, 350, 'Vải cotton xanh navy, khóa đồng mờ phía sau.'],
  ['kinh-the-thao', 'Kính thể thao', 3, 'Mũ và kính', 'thuong', 120, 350, 'Gọng xám khói, tròng nâu trà.'],
  ['bang-do-soc', 'Băng đô sọc', 3, 'Băng và quấn cán', 'thuong', 120, 350, 'Vải bông kẻ sọc kem và navy.'],
  ['mu-bucket', 'Mũ bucket', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ tai bèo vải canvas màu cát.'],
  ['vet-sao-bang', 'Vệt Lụa trắng', 4, 'Vệt bóng', 'hiem', 200, 600, 'Dải lụa trắng mảnh bay theo bóng.'],
  ['vet-lua', 'Vệt Mực tàu', 4, 'Vệt bóng', 'hiem', 200, 600, 'Nét cọ mực đen loang nhẹ theo đường bóng.'],
  ['vet-phao-hoa', 'Vệt Bụi ánh', 4, 'Vệt bóng', 'hiem', 200, 600, 'Bụi ánh màu champagne li ti, nhạt dần sau bóng.'],
  ['pock', 'Pock!', 4, 'Vệt bóng', 'hiem', 200, 600, 'Chữ POCK! nét mảnh màu kem hiện khi chạm bóng.'],
  ['an-mung-xoay-vot', 'Ăn mừng Xoay vợt', 5, 'Động tác', 'hiem', 150, 450, 'Xoay vợt nhẹ trên đầu ngón tay sau điểm thắng.'],
  ['an-mung-nhay-cang', 'Ăn mừng Nhảy cẫng', 5, 'Động tác', 'hiem', 150, 450, 'Bật nhảy, hai tay giơ cao.'],
  ['giao-bong-tung-cao', 'Giao bóng Tung cao', 5, 'Động tác', 'hiem', 150, 450, 'Tung bóng thật cao trước cú giao.'],
  ['intro-buoc-ra-san', 'Intro Bước ra sân', 5, 'Động tác', 'hiem', 150, 450, 'Thong thả bước ra sân và vẫy tay chào.'],
  ['sticker-bieu-cam-6-nhan-vat', 'Sticker Biểu cảm 6 nhân vật', 5, 'Sticker', 'thuong', 80, 250, 'Sáu gương mặt nét vẽ tối giản dùng trong trận.'],
  ['sticker-cau-cua-mieng-san-pickleball', 'Sticker Câu cửa miệng sân pickleball', 5, 'Sticker', 'thuong', 80, 250, 'Của tôi! Hay! Đẹp!'],
  // Thêm 22/12/2026
  ['bo-bo-vang', 'Bộ Bơ vàng', 0, 'Trang phục', 'hiem', 250, 700, 'Đầm polo vàng bơ xếp ly, kèm mũ nửa đầu trắng.'],
  ['bo-tim-oai-huong', 'Bộ Oải hương', 0, 'Trang phục', 'hiem', 250, 700, 'Polo tím oải hương, chân váy tầng trắng, băng đô tím.'],
  ['bo-bac-ha', 'Bộ Bạc hà', 0, 'Trang phục', 'hiem', 250, 700, 'Polo phối chéo bạc hà và kem, quần short kem, mũ lưỡi trai bạc hà.'],
  ['bo-do-ruou', 'Bộ Đỏ rượu', 0, 'Trang phục', 'su-thi', 350, 1000, 'Polo đỏ rượu viền kem, chân váy xếp ly hồng phấn.'],
  ['bo-ao-khoac-varsity', 'Bộ Áo khoác varsity', 0, 'Trang phục', 'su-thi', 350, 1000, 'Áo khoác varsity cam tay kem, quần short navy viền trắng.'],
  ['bo-trang-nga', 'Bộ Trắng ngà', 0, 'Trang phục', 'huyen-thoai', 550, 1600, 'Trắng ngà may đo, viền be champagne, đường cắt gọn.'],
  ['vot-kem-cam', 'Vợt Kem cam', 1, 'Vợt', 'thuong', 150, 400, 'Cam đất và kem cắt chéo, gọn gàng.'],
  ['vot-hong-phan', 'Vợt Hồng phấn', 1, 'Vợt', 'thuong', 150, 400, 'Hồng phấn với một sọc trắng chéo.'],
  ['vot-carbon-tho', 'Vợt Carbon thô', 1, 'Vợt', 'hiem', 250, 700, 'Carbon dệt nhám đen, chỉ xám mảnh, kiểu vợt thi đấu.'],
  ['vot-kevlar-da-lop', 'Vợt Kevlar đa lớp', 1, 'Vợt', 'su-thi', 400, 1100, 'Lớp carbon và kevlar màu cát đan lộ rõ, tông trung tính.'],
  ['vot-terrazzo', 'Vợt Terrazzo', 1, 'Vợt', 'su-thi', 400, 1100, 'Đá mài terrazzo nền kem, hạt màu đất nung và xanh rêu.'],
  ['vot-su-trang', 'Vợt Sứ trắng', 1, 'Vợt', 'huyen-thoai', 650, 1800, 'Trắng sứ bóng nhẹ, viền champagne, cán da màu be.'],
  ['giay-bac-ha', 'Giày Bạc hà', 2, 'Giày', 'thuong', 120, 350, 'Thân kem phối xanh bạc hà, đế trắng.'],
  ['giay-san-ho', 'Giày San hô', 2, 'Giày', 'hiem', 200, 600, 'Thân trắng phối hồng san hô, đế trắng.'],
  ['giay-navy-cam', 'Giày Navy cam', 2, 'Giày', 'su-thi', 320, 900, 'Thân xanh navy phối cam, đế trắng.'],
  ['giay-da-nga', 'Giày Da ngà', 2, 'Giày', 'huyen-thoai', 520, 1500, 'Da trơn màu ngà, chi tiết be champagne, đế cao su màu mật ong.'],
  ['visor-trang-san', 'Visor Trắng sân', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ nửa đầu trắng, vành trong xanh rêu.'],
  ['visor-bo-vang', 'Visor Bơ vàng', 3, 'Mũ và kính', 'thuong', 120, 350, 'Mũ nửa đầu vàng bơ viền trắng.'],
  ['kinh-gong-manh', 'Kính Gọng mảnh', 3, 'Mũ và kính', 'hiem', 180, 500, 'Gọng kim loại mảnh màu champagne, tròng xám khói.'],
  ['bang-tay-doi', 'Băng tay đôi', 3, 'Băng và quấn cán', 'thuong', 90, 250, 'Một đôi băng tay vải bông màu kem và xanh rêu.'],
  ['quan-can-kem', 'Quấn cán Kem', 3, 'Băng và quấn cán', 'thuong', 90, 250, 'Cuộn quấn cán màu kem có lỗ thoáng.'],
  ['quan-can-da-lon', 'Quấn cán Da lộn', 3, 'Băng và quấn cán', 'hiem', 180, 500, 'Quấn cán da lộn màu nâu mocha.'],
  ['tui-deo-cheo', 'Túi Đeo chéo', 3, 'Túi', 'hiem', 180, 500, 'Canvas màu cát, quai da nâu, có ngăn vợt.'],
  ['balo-vot', 'Ba lô Vợt', 3, 'Túi', 'hiem', 180, 500, 'Vải dù xanh navy, khóa đồng mờ, ngăn vợt bên hông.'],
  ['tui-giai-dau', 'Túi Giải đấu', 3, 'Túi', 'su-thi', 320, 900, 'Túi trống da thuộc màu cognac, chứa nhiều vợt.'],
  ['bong-chanh', 'Bóng Chanh', 4, 'Bóng', 'thuong', 100, 300, 'Bóng ngoài trời màu chanh dịu, dễ nhìn.'],
  ['bong-hong-phan', 'Bóng Hồng phấn', 4, 'Bóng', 'thuong', 100, 300, 'Bóng hồng phấn, mặt mờ.'],
  ['bong-kem-sua', 'Bóng Kem sữa', 4, 'Bóng', 'hiem', 200, 600, 'Bóng màu kem sữa, lỗ viền be.'],
  ['bong-xanh-reu', 'Bóng Xanh rêu', 4, 'Bóng', 'hiem', 200, 600, 'Bóng xanh rêu mờ.'],
  ['bong-ngoc-trai', 'Bóng Ngọc trai', 4, 'Bóng', 'su-thi', 350, 1000, 'Bóng trắng ánh ngọc trai nhẹ.'],
  ['vet-phan-mau', 'Vệt Phấn màu', 4, 'Vệt bóng', 'hiem', 200, 600, 'Vệt phấn pastel xanh sương và hồng phấn.'],
  ['vet-suong-mo', 'Vệt Sương mờ', 4, 'Vệt bóng', 'hiem', 200, 600, 'Làn sương trắng mỏng tan dần sau bóng.'],
  ['vet-duong-ke', 'Vệt Đường kẻ', 4, 'Vệt bóng', 'su-thi', 350, 1000, 'Ba đường kẻ mảnh navy, kem và đỏ rượu bay song song.'],
  ['vet-hoa-dao', 'Vệt Hoa đào', 4, 'Vệt bóng', 'su-thi', 350, 1000, 'Cánh hoa đào hồng phấn bay nhẹ theo đường bóng.'],
  ['vet-ngoc-trai', 'Vệt Ngọc trai', 4, 'Vệt bóng', 'huyen-thoai', 550, 1600, 'Dải ánh ngọc trai óng nhẹ, đổi sắc theo góc nhìn.'],
  ['an-mung-cui-chao', 'Ăn mừng Cúi chào', 5, 'Động tác', 'thuong', 100, 300, 'Cúi chào lịch sự, tay đặt lên ngực.'],
  ['an-mung-nang-vot', 'Ăn mừng Nâng vợt', 5, 'Động tác', 'su-thi', 320, 900, 'Nâng vợt chào khán đài, gật đầu nhẹ.'],
  ['sticker-meo-pickle', 'Sticker Mèo Pickle', 5, 'Sticker', 'thuong', 80, 250, 'Chú mèo nét vẽ tối giản cầm vợt nhỏ.'],
  ['sticker-tet', 'Sticker Tết', 5, 'Sticker', 'hiem', 150, 450, 'Bao lì xì, cành mai và quả bóng, nét vẽ tối giản.'],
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
