# Bàn giao #205 · Cửa hàng và Tủ đồ · Claude → Codex (23/12/2026)

- Thư mục: `C:\Users\ADMIN\Documents\Codex\2026-12-23\ki\work\pik-desktop`
- Nhánh: `claude/wardrobe-205-next`, tách từ main `b9161d1`. Chỉ có ở máy này: chưa đẩy lên GitHub, chưa có PR.
- Kế hoạch gốc: `git show origin/coordination:coordination/fix-v197/02-nang-cap-cua-hang-tu-do.md`, kèm `03-kiem-tra-69-mon.csv`.

## Trung yêu cầu gì

Làm nốt CH0–CH5 của #205. 30 món cũ làm trước, rồi 39 món mới ở nhánh thử theo CSV. Món gắn trên người phải kiểm trên cả 8 nhân vật. Tách commit, lưu bằng chứng từng lô, trả lời tiếng Việt.

Điều Trung đã đặt ra:
- Cửa hàng và Tủ đồ dùng ảnh vẽ gốc. Chỉ thay ngoại hình 3D trong trận, không số lưng.
- Giữ nguyên ID, giá, quyền cũ, chỉ số và vùng va chạm.
- Không dùng tài khoản thật, sửa dữ liệu thật, mở bán, thay đổi kinh tế, gộp hoặc phát hành.

## Đã xong

| Commit | Nội dung |
| --- | --- |
| `4b2ad53` | 6 vợt, 4 giày, 3 món đội đầu và kính hiện trong trận trên 8 nhân vật (`site/cosmetics-3d.mjs`). `site/wardrobe.mjs` có 11 ô, hoàn tác, 3 bộ đã lưu |
| `2b14c4c` | 3 vệt bóng, Pock!, 2 ăn mừng, giao tung cao, bước ra sân, 2 bộ sticker (`site/cosmetics-fx.mjs`) |
| `0c48960` | CH3. Tủ đồ: thẻ Ngoại hình (`site/wardrobe-ui.mjs`). Cửa hàng: tìm không dấu, lọc, nhớ bộ lọc, bàn phím, khóa mua khi mất mạng |
| `13f1350` | Máy mới nhận thẳng tiến độ tài khoản. Thêm phép kiểm kho và giao dịch |

Cách lưu: `pik_equip.outfits` giữ như v.220. Các ô khác và bộ đã lưu nằm ở `pik_equip.cosmetics = {owner, v, byCharacter, sets}`. Quyền dùng luôn hỏi máy chủ, không lấy từ hồ sơ.

## Đã kiểm

Chạy trên trang thật với máy chủ giả trong bộ nhớ (`scripts/tu-do/`):

| Phép kiểm | Kết quả |
| --- | --- |
| Test `src` trên `13f1350` | 22/22 tệp đạt |
| Mặc đủ 11 ô so với không mặc, cùng hạt giống, 7.000 khung hình | Trùng tuyệt đối trên 8 nhân vật; Su và Lan có thêm trận đôi. Sau commit cuối mới chạy lại Moon và Ian |
| Hiệu ứng trên 8 nhân vật | 80/80, gồm Kens và Minh chạy lại sau khi sửa nút sticker |
| Cửa hàng và Tủ đồ: chức năng / 7 cỡ màn | 28/28 và 21/21. Phần 7 cỡ chạy trước lần sửa khóa mua khi mất mạng |
| Giao dịch lặp, mất phản hồi, hai máy cùng mua, thiếu Sao | 7/7 |
| Đổi máy, đổi tài khoản | 4/4 |
| Thuê, hết hạn giữa trận, gia hạn, mất mạng | 7/7 |
| 11 phối màu | 15/15 |
| Giải đấu, World Tour, nút Dink | 8/8 |

Chưa kiểm:
- Test cơ sở dữ liệu: máy này không có Postgres.
- Test server, shared và client chưa chạy lại từ sau khi bắt đầu sửa. Ở lần chạy đầu, `san-3d-game` "rớt mạng" hỏng khi chạy chung và đạt 6/6 khi chạy riêng.
- Hiệu năng (FPS, bộ nhớ, thời gian tải) chưa đo.
- Trận 60.000 khung hình chưa chạy lại sau khi sửa lỗi lệch trận.

## Lỗi đã gặp, nên biết trước khi sửa tiếp

- **Chơi lại giữa lúc ăn mừng từng làm lệch điểm chạm của trận sau.** `fx.restore()` phải chạy trước khi game đo điểm chạm (`measure`) trong `setAthChar`.
- **Three.js gọi `Math.random` khi tạo vật thể.** Dựng sẵn hiệu ứng trong `fx.set()`, đừng tạo giữa pha bóng, nếu không trận bị lệch chuỗi ngẫu nhiên.
- **Máy mới từng bị hỏi "chọn tiến độ nào"** vì game tự ghi `pik_daily` rỗng lúc mở. Lỗi này có từ trước, đã sửa trong `accHas`.

## Còn lại

1. **39 món mới (CH4).** Chưa viết mã. Nhánh thử tôi vừa tạo không có commit nào nên đã xóa; tạo lại từ nhánh này.
   - Danh mục và tranh ở `origin/claude/cua-hang-moi` (`c1b60b6`): `site/shop-catalog.mjs` và `site/shop/mon-0..5.webp` (ô 256 px, 4 cột, mỗi tấm một tab, theo thứ tự danh mục). Tôi chỉ đọc nhánh đó, không sửa.
   - Nhánh đó chia 6 tab; bản hiện tại dùng 2 tab và Giảm giá.
   - Cần thêm ô cho băng tay, quấn cán, túi và bóng. Visor và kính dùng ô Đầu, Mắt sẵn có.
   - 6 bộ đồ mới thêm vào shader `site/neon-v2.mjs`. Vợt và giày thêm vào `PADDLES`, `SHOES`; vệt và sticker thêm vào `TRAILS`, `STICKERS`; ăn mừng thêm vào `MUNG`.
   - `src/shop.test.mjs` và `src/wardrobe.test.mjs` đang chốt cứng 30 món. Ưu đãi ngày tính theo số món nên sẽ đổi khi lên 69.
   - Migration `20261222100000_cua_hang_mo_rong.sql` cần Postgres để thử chạy hai lần.
2. **CH5.** Hồi quy đủ bốn nhóm test, đo hiệu năng, điền CSV (chưa điền dòng nào), cập nhật `docs/cua-hang.md`, viết báo cáo nghiệm thu.
3. **PR.** Dòng `appVer` trong `site/index.html` phải bằng số PR. Các PR #204 và #206–#218 của #202 đang mở lúc tôi xem; #206 (`shop-api.mjs`) và #210 (nhãn Tủ đồ) dễ chạm phần này nhất.

## Cần Codex duyệt hình

- Bím tóc của Hân bị cắt gọn ở vành mũ.
- Moon và Lan: quai visor trắng lộ dưới mũ khi nhìn từ sau.
- Moon, Minh và Lan: băng đô nằm chồng lên mũ hoặc visor có sẵn.
- Họa tiết gạch bông và mây bị kéo giãn ở gót giày.
- Mặt vợt vẽ lại bằng mã theo tranh gốc nên không giống hệt tranh.

## Trung chưa quyết

- Bấm món trong Tủ đồ là mặc ngay, có nút Hoàn tác. Kế hoạch ghi là mặc nháp rồi bấm Lưu.
- Sticker và hiệu ứng chỉ hiện trên máy người mặc, đối thủ online không thấy.
- Túi dùng ở đâu: CSV mới ghi "đề xuất" ở sảnh và ra sân, trong khi quyết định hiện tại là chỉ thay 3D trong trận.

## Chạy lại

Bằng chứng nằm ở `bang-chung-205/` trong thư mục này. Thư mục đó không đưa vào Git vì toàn ảnh.

```powershell
$env:PLAYWRIGHT="$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright"
$env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:GPU="1"
node scripts/tu-do/kiem-khong-doi-tran.mjs moon,ian
node scripts/tu-do/kiem-hieu-ung.mjs bang-chung-205/hieu-ung moon,lan
node scripts/tu-do/kiem-giao-dien.mjs bang-chung-205/giao-dien tat-ca
node scripts/tu-do/kiem-kho.mjs bang-chung-205/kho
node scripts/tu-do/chup-do.mjs bang-chung-205/do tat-ca
```

- Sửa tệp trong `site/` xong phải chạy `node scripts/tai-nguyen.mjs`.
- `git` không có trong PATH; bản đi kèm nằm ở `%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd`.
- Bản checkout kiểu CRLF làm 5 test hỏng, nên tôi đã đổi 315 tệp trong thư mục này sang LF, nội dung giữ nguyên. Khi đổi nhánh dùng `git -c core.autocrlf=false switch …`. PR #204 sửa tận gốc.
