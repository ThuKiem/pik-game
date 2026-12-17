import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const HTML = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const SPORT_CSS = fs.readFileSync(new URL('../site/sport-ui.css', import.meta.url), 'utf8');

test('1. Nền tảng Sport dùng chung: nạp sport-ui.css trước sanh-sport.css và khai báo biến --sp-* ở :root', () => {
  const iBase = HTML.indexOf('<link rel="stylesheet" href="sport-ui.css">');
  const iHome = HTML.indexOf('<link rel="stylesheet" href="sanh-sport.css">');
  assert.ok(iBase > 0, 'Thiếu link nạp site/sport-ui.css');
  assert.ok(iHome > iBase, 'sport-ui.css phải nạp trước sanh-sport.css');

  for (const token of ['--sp-navy:', '--sp-cta-bg:', '--sp-lime:', '--sp-bg-court:', '--sp-tap: 44px']) {
    assert.ok(SPORT_CSS.includes(token), `Thiếu token dùng chung ${token} trong sport-ui.css`);
  }
});

test('2. Cô lập phạm vi CSS trong sport-ui.css: không ghi đè toàn cục lên HUD hay nút trong trận', () => {
  assert.ok(!/(^|\n)\s*(\.sb|\.pads|\.joyzone|body|button)\s*\{/.test(SPORT_CSS), 'Không được viết selector toàn cục trong sport-ui.css');
  assert.ok(SPORT_CSS.includes('#locker.sp-sub'), 'Style Tủ đồ phải scoped trong #locker.sp-sub');
  assert.ok(SPORT_CSS.includes('.lk-sheet.sp-sheet'), 'Bottom-sheet phải scoped trong .lk-sheet.sp-sheet');
  assert.ok(SPORT_CSS.includes('.toast8.sp-toast'), 'Toast phải scoped trong .toast8.sp-toast');
});

test('3. Hồi quy Tủ đồ Sport: đủ class sp-sub/sp-sheet/sp-toast, định dạng Sao và đồng bộ tên menu mới', () => {
  assert.ok(HTML.includes('<section class="scr sp-sub" id="locker" hidden>'), '#locker phải gắn class sp-sub');
  const sheets = HTML.match(/className='lk-sheet sp-sheet'/g) || [];
  assert.equal(sheets.length, 3, 'Cả 3 hộp thoại .lk-sheet (giải thích, vật phẩm, màu đồ) đều phải gắn sp-sheet');
  assert.ok(HTML.includes("d.className='toast8 sp-toast'"), 'toast8 phải gắn sp-toast');
  assert.ok(HTML.includes("'<span class=\"st\">★</span> '+formatStars(wallet)"), '#lkWal phải định dạng số Sao qua formatStars');
  assert.ok(HTML.includes('Kiếm sao: Học viện, Thử thách, thắng máy'), 'Hộp giải thích #lkInfo phải dùng tên Học viện & Thử thách');
  assert.ok(HTML.includes('Trận Online, Giải nhóm, Học chơi và Học viện luôn dùng'), 'Ghi chú Lối chơi phải dùng tên Online & Học viện');
});

test('4. Chuẩn vùng chạm 44px và phản hồi 5 kích thước trong Tủ đồ Sport', () => {
  assert.ok(SPORT_CSS.includes('#locker.sp-sub .lk-tabs button') && SPORT_CSS.includes('min-height: var(--sp-tap)'), 'Tab Tủ đồ phải >= 44px');
  assert.ok(SPORT_CSS.includes('#locker.sp-sub .sw button') && SPORT_CSS.includes('width: var(--sp-tap)'), 'Ô chọn màu phải >= 44×44px');
  assert.ok(SPORT_CSS.includes('@media (max-width: 359px)'), 'Phải có bố cục cho điện thoại nhỏ 320×568');
  assert.ok(SPORT_CSS.includes('@media (orientation: landscape) and (max-height: 500px)'), 'Phải có bố cục 2 cột cho ngang thấp 568×320 / 844×390');
  assert.ok(SPORT_CSS.includes('overflow-y: auto;') && SPORT_CSS.includes('overscroll-behavior: contain;'), 'Màn ngang thấp phải ưu tiên cuộn riêng vùng danh sách .lk-panel');
  assert.ok(SPORT_CSS.includes('@media (min-width: 900px) and (min-height: 541px)'), 'Phải có bố cục 2 cột cho PC 1366×768');
});
