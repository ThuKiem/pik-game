# Làm sân đấu bằng nền tranh

Tài liệu cho người hoặc AI làm sân tiếp theo (8 sân World Tour). Mẫu đã xong: sân Công viên, PR #176 (dựng) và #177 (nén).

**Riêng sân Công viên (Trung, 24/12/2026): không khán đài, không biển quảng cáo.** Chỉ có người chơi đứng xem trên bãi cỏ và người dạo quanh công viên. Nền xanh viền gờ đá ở x = ±6,7 m; người đứng xem ở ngoài gờ, để người chơi 3D không bao giờ chồng lên họ. Bảy sân World Tour vẫn có khán đài và biển.

## 1. Ý tưởng

Trong trận, ở mỗi góc máy, camera **đứng yên một chỗ**. Zoom và bám bóng chỉ đổi độ phóng và dời khung hình. Vì vậy một bức tranh vẽ đúng từ chỗ đứng đó luôn khớp với cảnh 3D, ở mọi cỡ màn và mọi mức zoom.

- **Là tranh:** mặt sân, vạch, biển quảng cáo, khán đài, khán giả, cây, trời.
- **Vẫn là 3D:** người, vợt, bóng, lưới, vạch sân (đè đúng lên vạch trong tranh) và bóng đổ.

**Thứ tự bắt buộc: camera của game → khung khối 3D → Gemini vẽ đè lên khung.** Không làm ngược lại. Hai sân trước (PR #164, #169) xin tranh trước rồi dựng 3D đuổi theo tranh. Tranh đó vẽ từ camera cao 3,4 m, còn camera trận cao 5,7 m, nên sửa mãi vẫn lệch.

## 2. Các tệp

| Tệp | Việc |
|---|---|
| `site/san-tranh.mjs` | Lõi dùng chung. `KHUNG` ghi camera và vùng tranh của 8 góc. `nenTranh()` dựng tấm tranh, bóng đổ và chuyển động |
| `site/index.html`, `TRANH` và `stepTranh` | Khai báo sân nào có tranh; bật, tắt theo góc máy |
| `scripts/khung-tranh.py` | Xuất khung khối cho Gemini, đọc camera từ `KHUNG` |
| `scripts/nan-tranh.py` | Đo và nắn vạch sân trong tranh cho trùng vạch 3D |
| `scripts/tranh-mat-na.py` | Tạo mặt nạ chuyển động |
| `scripts/vung-tranh/<tên>.json` | Vùng lá, nước, khán giả của từng tranh |
| `scripts/nen-tranh.py` | Nén tranh và mặt nạ vào `site/san/` |
| `scripts/chup-san.mjs` | Chụp trong trận thật để duyệt |
| `src/san-tranh.test.mjs` | Chặn lệch camera, thiếu tệp, sai tỷ lệ |

Python cần `pip install opencv-python-headless numpy pillow`.

## 3. Tám tranh của một sân

Mỗi sân có 4 góc máy, mỗi góc một tranh ngang và một tranh dọc. **Mọi sân dùng chung `KHUNG`, không phải tính lại.**

| Góc | Nút trong game | Tỷ lệ chọn ở Gemini | Cỡ 2K nhận được |
|---|---|---|---|
| `back-ngang` | Sau lưng | 21:9 | 3061×1312 |
| `back-doc` | Sau lưng | 3:4 | 1752×2336 |
| `close-ngang` | Sát người | 16:9 | 2720×1530 |
| `close-doc` | Sát người | 9:16 | 1530×2720 |
| `top-ngang` | Toàn sân | 21:9 | 3061×1312 |
| `top-doc` | Toàn sân | 3:4 | 1752×2336 |
| `side-ngang` | Ngang sân | 4:3 | 2336×1752 |
| `side-doc` | Ngang sân (chỉ có khi xem máy đấu) | 9:16 | 1530×2720 |

`vung` trong `KHUNG` là vùng nhìn thấy khi thu nhỏ hết cỡ (70%) trên các cỡ màn đã đo, từ 320×640 tới 1024×768. Ra ngoài nữa thì tranh tự lặp gương.

**Mép dưới góc `back-ngang`:** hàng biển gần camera chỉ ló cái nóc ở vài chục hàng điểm cuối, thu nhỏ sân thì thành vạch ngang màn hình, bên dưới là biển lộn ngược do lặp gương (Trung báo 24/12/2026). `BO_DAY` trong `site/san-tranh.mjs` bỏ phần đáy đó và nối mặt sân theo phối cảnh, không sửa tệp tranh. Sân mới có nóc biển sát mép dưới thì thêm một dòng vào `BO_DAY`, rồi chụp ở mức 70% (`scripts/chup-san.mjs … 942x435 0.7`). Góc màn dọc, Toàn sân và Ngang sân thấy trọn tấm biển nên giữ nguyên.

## Yêu cầu của Trung cho sân giải (22/12/2026)

- Biển quảng cáo **quây kín bốn phía**, cùng chiều cao, đặt đúng ranh giới bóng chết (x = ±8,05, z = ±10,7). Chỉ chừa lối vào ở hai đầu lưới. Hà Nội: biển đỏ HANOI TOUR xen biển kem PIK!.
- **Có trọng tài ngồi trên ghế cao** cạnh lưới, bên phải, mặt quay vào sân. Vẽ sẵn trong cả 8 tranh.
- Khán đài hợp cảnh nơi đó, **không dùng khung sắt, giàn giáo, lan can**. Hà Nội: bậc đá thấp xen cỏ, mặt ngồi gỗ, viền bụi cây và hoa.
- Nền quanh sân màu dịu, không chói. Hà Nội: xanh rêu xám. Mặt sân giữ xanh lam và xanh ngọc.
- Bố cục thực tế: ghế nghỉ vận động viên, lối đi, cây và công trình đặt đúng chỗ hợp lý.

Bố cục khối: hàm `ha_noi` trong `scripts/khung-tranh.py`, chạy với `--san=ha-noi`.

Mẹo sửa tranh: đổi mảng lớn thì đưa cả tranh và ghi "change ONLY …". Sửa chi tiết nhỏ (trọng tài, mặt người, chữ) thì cắt ô vuông quanh chỗ đó, nhờ sửa, rồi dán lại với mép mờ; phần còn lại không bị vẽ lại. Luôn soát xem Gemini có vẽ thừa hai dải lề kiểu sân tennis không.

## 4. Từng bước

### Bước 1. Xuất khung

```
python3 scripts/khung-tranh.py /tmp/khung            # cả 8 góc
python3 scripts/khung-tranh.py /tmp/khung back-ngang # một góc
```

**Trước khi dựng khung, xem ảnh mẫu Trung đã duyệt**: nhánh `coordination`, `coordination/ban-giao/giao-dien-21-12/san/<thành phố>.jpg`. Bám theo giờ trong ngày, cảnh, màu sân và màu biển của ảnh; biển quây kín và trọng tài thì theo mục yêu cầu ở trên. Màu sân khác xanh lam khai ở `MAU_SAN`.

Công viên có bố cục riêng ở `cong_vien()`. Các sân khác, màu khối: xanh ngọc là biển, nâu là khán đài, be là lối đi, xanh lam là hồ, tròn xanh lá là tán cây. Muốn bố cục khác (ví dụ Tháp Rùa giữa hồ) thì sửa phần vẽ khối trong `ve()`. Giữ nguyên camera, sân, vạch và khoảng trống quanh sân.

### Bước 2. Vẽ tranh Sau lưng ngang, gửi Trung duyệt

Dùng Gemini **tài khoản Pro của Trung** (tài khoản thường không chọn được 2K và tỷ lệ). Mở mục Hình ảnh, tải khung lên, chọn **2K** và đúng tỷ lệ ở bảng trên.

Trung duyệt tranh này rồi mới vẽ 7 tranh còn lại. Đây là chỗ rẻ nhất để đổi ý.

Câu lệnh cho tranh đầu tiên (thay phần chủ đề):

```
This image is a 3D block-out rendered from the real game camera. Paint over it as a finished game
background, keeping every shape exactly where it is: the court corners and white lines, the green floor,
each teal board, each bleacher step and each tree trunk stay at the same pixel position, same perspective,
same 21:9 framing. Do not zoom, crop or change the camera height.
Style: polished hand-painted anime background, clean thin ink outlines, bright sunny morning, rich but soft colours.
Replace the blocks: teal boards become sponsor boards with the logo PIK!; brown steps become wooden bleachers
filled with cheerful, detailed spectators seated properly on the steps and facing the court; <CÂY, LỐI ĐI, HỒ, CÔNG TRÌNH>.
The court stays clean, flat blue and teal with crisp white lines.
No net, no players, no ball, no extra text.
```

### Bước 3. Vẽ 7 tranh còn lại

Tải lên **hai ảnh**: ảnh 1 là khung của góc đó, ảnh 2 là tranh đã duyệt (thu còn khoảng 1500 điểm ngang). Mở đầu câu lệnh như bước 2, rồi thêm:

```
Image 2 is the same place already painted from another angle: match its hand-painted anime style, light,
colours and details exactly.
```

Ghi chú theo góc:
- **top:** thêm "looking steeply down from 23 metres above the court", khán đài và tán cây "seen from above".
- **side:** thêm "placed high above one sideline"; hàng biển gần nhất "shows only its plain back side, no text"; khán đài gần "spectators seen from behind".
- **Tranh dọc close và side:** nói rõ mảng trống phía trên là trời xanh có mây.
- **Bản thứ hai của cùng một góc** (ngang hoặc dọc): dùng luôn bản kia làm ảnh 2 và ghi "from the same camera, only narrower / less tall". Cách này dễ thành công hơn.

Gemini hay gặp lỗi:
- Báo lỗi hoặc quay mãi: mở cuộc trò chuyện mới, gửi lại câu ngắn hơn. Đừng chờ quá 5 phút.
- Trả sai tỷ lệ trong cuộc trò chuyện cũ: cũng mở cuộc mới.
- Tự hạ camera hoặc phóng to sân: khung quá sơ sài. Khung hiện tại có biển, bậc ghế, cây nên giữ đúng camera.

### Bước 4. Lấy ảnh gốc

Cần đúng cỡ 2K, không dùng ảnh chụp màn hình thu nhỏ. Lưu PNG, tên `goc-<góc>.png`. Cách gọn nhất là nhờ Trung tải ảnh từ Gemini rồi gửi vào chat.

Nếu AI điều khiển Chrome mà không đọc được thư mục tải về: phủ ảnh lên trang ở đúng 1 điểm ảnh = 1 điểm ảnh màn hình (chia cỡ cho `devicePixelRatio`), chụp từng ô bằng lệnh zoom, rồi ghép lại. Bỏ khoảng 4 điểm ở mép ô. Chụp mỗi lượt không quá 4 ô, nhiều hơn bị quá 16 MB.

Soát mắt trước khi đi tiếp: vật lơ lửng, người thiếu tay chân, chữ sai, vạch sân thừa. Gemini để dấu sao ở góc dưới phải; giữ nguyên, vì ở zoom thường nó nằm ngoài khung hình.

### Bước 5. Nắn vạch sân

```
python3 scripts/nan-tranh.py goc-back-ngang.png back-ngang nan-back-ngang.png
```

Script dò 8 vạch trắng, in độ lệch rồi dời nhẹ vùng sân, cảnh xa giữ nguyên. Đạt khi lệch lớn nhất **≤ 4** (Công viên: ≤ 2,4). Không đạt thì vẽ lại, đừng nắn tay.

### Bước 6. Mặt nạ chuyển động

Tạo `scripts/vung-tranh/<tên>.json` theo mẫu `cong-vien.json`, tọa độ tính theo điểm ảnh của tranh:

- `la_duoi`: hàng thấp nhất của tán lá phía trên. Góc `top` để 0 và khoanh từng tán bằng `la`.
- `nuoc`: đa giác quanh mặt nước.
- `khan_gia`: đa giác quanh khán đài (sân Công viên không có mục này). **Không** khoanh người đứng lẻ trước nền gạch, vì nền sẽ nhún theo.

```
python3 scripts/tranh-mat-na.py nan-back-ngang.png mn-back-ngang.png scripts/vung-tranh/<tên>.json back-ngang
```

Mở mặt nạ chồng lên tranh để soát: đỏ là lá, lục là nước, lam là khán giả. Biển quảng cáo, ghế gỗ và mặt sân phải đen. Ngưỡng màu trong script chỉnh theo Công viên (ghế gỗ nâu, biển xanh ngọc); sân có màu khác thì phải chỉnh lại.

### Bước 7. Nén vào game

```
python3 scripts/nen-tranh.py nan-back-ngang.png mn-back-ngang.png <tên> back-ngang
```

Tạo `site/san/<tên>-<góc>.webp` (WebP 60) và `<tên>-<góc>-dong.png`. Một sân đủ 8 góc khoảng 2,1 MB. Không dùng AVIF: iPhone dưới iOS 16.4 không mở được.

### Bước 8. Nối vào game

Trong `site/index.html`:
1. `COURTS_INFO.<khóa>`: tên, biểu tượng, mô tả.
2. `VEN.<khóa>`: cảnh 3D dự phòng, trả về cùng dạng như `VEN.park`. Cảnh này hiện ở nền trước khi tranh tải xong. Làm đơn giản, không cần giống tranh. `sun` quyết định hướng bóng đổ của người lên tranh nên phải cùng hướng nắng trong tranh.
3. `TRANH_SAN`: thêm `<khóa>:'<tên tệp tranh>'` (Hà Nội: `hanoi:'ha-noi'`). Từ đó game tự nạp đủ 8 góc và tự dùng nét vạch, lưới, độ nét của sân tranh. Sân giải World Tour thì khai cảnh dự phòng bằng một dòng `VEN.<khóa>=()=>sanGiai({...},{...})` (mẫu: `VEN.singapore`). `VEN.<khóa>` phải nằm trong khối `{…}` chung với các sân khác, vì `textTex`, `box`… chỉ có trong khối đó.
4. Hai chỗ đang viết riêng cho `park`, sân mới cần thêm vào: nét vạch và lưới trong `setVenue` (`const park=k==='park'`, vạch dày 1,5 lần cho khớp tranh), và độ nét trong `resize` (`venue==='park'`).

Ngoài ra:
- Ảnh thẻ chọn sân `site/courts/<khóa>.jpg`, 320×180, cắt từ tranh `back-ngang`.
- Nếu là sân của World Tour: thêm khóa vào `COURTS_NOW` trong `site/world-tour.mjs`, khớp trường `court` của chặng.
- `MAX` trong `site/sw.js` là 400 (nâng ở #179). Danh sách offline có 366 tệp, mỗi sân thêm khoảng 17. Khi gần chạm 400 thì nâng tiếp.
- Mặt nạ: cây hoa đỏ (phượng) khai ở `la_do`; hoa hồng nhạt (anh đào) khai ở `la_hong` (mẫu: `scripts/vung-tranh/tokyo.json`); khán giả ngồi trước nền đá sáng thì đặt `bo_da: true`. Mẫu: `scripts/vung-tranh/ha-noi.json`.
- Chạy `node scripts/tai-nguyen.mjs` sau mọi thay đổi trong `site/`.

### Bước 9. Kiểm

```
node --test src/*.test.*
export CHROME=<đường dẫn Chrome> PLAYWRIGHT=<thư mục gói playwright>
node scripts/chup-san.mjs /tmp/anh <khóa> back,close,top,side 1366x768,844x390
node scripts/chup-san.mjs /tmp/anh <khóa> back,close,top 390x844,320x640,768x1024
XEM=1 node scripts/chup-san.mjs /tmp/anh <khóa> side 390x844
node scripts/chup-san.mjs /tmp/anh70 <khóa> back,close,top,side 844x390 0.7
node scripts/kiem-sanh-sport.mjs
node scripts/kiem-world-tour-tran.mjs
```

Xem từng ảnh:
- vạch 3D trùng vạch tranh, chân người chạm đúng mặt sân;
- bóng đổ cùng hướng với bóng cây;
- không hở mép, không thấy lặp gương ở zoom thường;
- bảng điểm và nút vẫn đọc rõ trên nền tranh.

### Bước 10. PR

Theo `AGENTS.md` và nhánh `coordination`: mỗi sân một PR, `appVer` bằng số PR, ảnh trước và sau, chờ Trung ghi "gộp" hoặc "Duyệt". Gộp xong ghi vào `coordination/RESULT.md`.

## 5. Điều phải nhớ

- **Đổi `courtViews` hoặc `courtCenter` thì mọi tranh của góc đó sai**, phải vẽ lại. `src/san-tranh.test.mjs` chặn việc này.
- **Không dời camera khi rung màn.** Lúc có tranh, `stepCam` rung ma trận chiếu chứ không rung vị trí. Hiệu ứng mới cũng phải làm vậy.
- Tranh vẽ bằng `toneMapped:false`, nên `exp` của sân chỉ ảnh hưởng người và lưới.
- Tranh tải khi cần: góc đang dùng, rồi góc kế tiếp. Đổi góc thì bộ nhớ đồ họa của tranh cũ được nhả.
- Trước trận, sảnh chỉ tải sẵn tranh Công viên. Sân khác bắt đầu tải khi vào trận, nên mạng chậm sẽ thấy cảnh 3D dự phòng trước.
- Trung đã quyết (22/12/2026): bản offline tải sẵn mọi sân, và giữ nguyên cách sảnh tải tranh.

## 6. Số đo tham khảo (Công viên)

| | Cảnh 3D cũ | Nền tranh |
|---|---|---|
| Lượt vẽ, màn ngang / dọc | 73 / 54 | 28 / 28 |
| Tam giác | khoảng 89.600 | khoảng 76.400 |

Đo trên bản thử một góc, Chromium trên máy chủ không có card đồ họa. Chưa đo khung hình trên điện thoại thật.

Ảnh gốc 2K của Công viên chưa lưu trong kho; còn trong lịch sử Gemini Pro của Trung. Bản trong `site/san/` đã nén, đừng dùng để nén lại.

Cầu Rồng (Trung 24/12): đầu rồng luôn quay về bên trái ở mọi tranh Đà Nẵng. Tranh `da-nang-back-ngang` sửa bằng `scripts/quay-dau-rong.py`, ghép con rồng của góc `close-ngang`; nền World Tour `wt-bg-da-nang.jpg` đã lật ngang.
