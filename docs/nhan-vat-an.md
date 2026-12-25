# Nhân vật ẩn

Trung duyệt 25/12/2026. Năm người ngoài chín nhân vật, bất ngờ xuất hiện ở World Tour. Người chơi chưa chọn được; để dành cho đợt ra mắt sau.

| Mã | Tên | Sân nhà | Cao | Lối chơi |
|---|---|---|---|---|
| `serene` | Serene, 28 | Singapore Open | 1,66 m | Vô lê, chặn lưới |
| `ren` | Ren, 20 | Tokyo Masters | 1,74 m | Bền bỉ, ít lỗi |
| `camille` | Camille, 45 | Paris Invitational | 1,80 m | Bỏ nhỏ, đánh góc |
| `marcus` | Marcus, 31 | World Finals (New York) | 1,94 m | Giao mạnh, đập |
| `luiza` | Luiza, 24 | Không có, khách mời lưu động | 1,78 m | Chạy nhanh, phản công |

Camille mặc đầm tím thạch anh, riêng trận chung kết mặc đầm mận chín (`camille-ck`, cùng lưới, khác ảnh màu).

## Hình mặc đồ của Camille (vẽ sẵn)

Trung chốt 25/12/2026: sau này Camille thay Mr.Pick làm nhân vật chọn được, nên vẽ sẵn hình mặc từng món. **Chưa chọn được, chỉ số chưa đổi.**

- Tranh gốc 1530 × 2720, tranh trong game cao 1800 (chín người kia 1200) nên nét hơn khi phóng to.
- **Đủ mọi món đang có:** 27 bộ đồ đang có và một bộ dự phòng, 40 vợt, 12 giày, băng tay, vớ, kính. Nơ ngà, găng tay, vòng vàng, bông tai ngọc trai giữ ở mọi bộ.
- **Ô Mũ là chiếc nơ trên cổ**, như Hân là nơ tóc: món mũ đổi màu dải nơ, đường viền và hình trên hai đuôi nơ.
- Bốn bộ có họa tiết nằm đúng chỗ nơ rủ (Nhà vô địch, Tám Miền, Bình Minh Hồ Tây, Cá Đuối) in lật ngang cho thấy trọn họa tiết.
- **Ảnh thắng World Tour:** tựa tay lên cúp, lạnh lùng, không giơ cúp (`site/an/san/wt-thang-camille.webp`).
- Dựng lại, theo thứ tự: `python3 mau/nhan-vat-an/tranh.py camille`, rồi `python3 scripts/tu-do/dung-bo-do.py camille`, `dung-mu.py camille`, `dung-do-deo.py camille`, và `python3 mau/nhan-vat-an/thang.py`.
- Còn lại khi ra mắt: đồ 3D trong trận (nơ, kính, băng tay, vải áo váy, giày) và các bảng ở mục cuối.

## Luật gặp

- Chỉ ở bốn chặng quốc tế, từ bán kết, mỗi lượt giải nhiều nhất một người. Bán kết và chung kết chia đều.
- Chủ nhà 35% mỗi lượt. Khách từ nơi khác 10%, trong đó Luiza một nửa, ba người còn lại chia nhau nửa kia.
- **Bảo hiểm:** hai lần vào tới bán kết sân nhà mà chưa gặp chủ nhà thì lần thứ ba chắc chắn gặp, ngay ở bán kết. Luiza không có bảo hiểm.
- Ở giải đôi, người ẩn đứng cặp với một nhân vật thường.
- Gặp và thắng chỉ được ghi lại, chưa có thưởng.
- **Cúp mức Khó:** 10% mỗi giải mới, nhiều nhất một người, ở Bán kết hoặc Chung kết. Luiza hiếm nhất, bằng nửa mỗi người kia. Không có ở mức Dễ, Vừa, đấu thường, Giải nhóm. Chưa có Cúp Pro.

## Cách làm

- **Không lọt vào chỗ khác:** `CH` và `TRAIT` giữ người ẩn ở dạng không liệt kê, nên `Object.keys(CH)` vẫn là chín người. Dữ liệu đã lưu hay máy khác gửi tới phải hỏi `chonDuoc(mã)`, không hỏi `CH[mã]`.
- **Giải đang dở:** người ẩn chốt lúc vào giải, trong `run.an = { ma, r }`, rút ngẫu nhiên sau hạt giống. Giải bắt đầu từ bản trước không có `run.an` nên giữ nguyên mọi đối thủ.
- **Cúp Khó:** `anChoCup` chốt lúc lập giải trong `t.an = { ma, r }`; giải lập từ bản trước không có nên giữ nguyên. Chưa gặp thì sơ đồ ghi đối thủ thường, gặp rồi mới đổi tên (`g`, `o`). Thua còn lượt đánh lại thì gặp đúng người đó. Chung kết trúng người cùng bảng (đã biết mặt) thì không thay. Mất mạng thì giải đó thôi không có người ẩn. Số đã gặp, đã thắng dùng chung sổ với World Tour (`wtGhiAn`).
- **Tệp** ở `site/an/`, không nằm trong danh sách tải trước. Game tải mô hình rồi mới hiện màn giới thiệu (`nhan-vat-an-ui.mjs`). Mất mạng hoặc quá 20 giây thì đánh với đối thủ thường của ô đó, không tính là đã gặp.
- **Không sửa** `ai.ts`, `hitBall`, `AIMISS`, `tourDiff`.
- **Dựng lại:** tranh `python3 mau/nhan-vat-an/tranh.py`; mô hình và mặt nạ áo quần `MESHOPT=<thư mục> bash mau/nhan-vat-an/dung.sh`.

## Cân sức

Chỉ số đặt cao hơn chín người. Đo bằng `scripts/mo-phong-nhan-vat.mjs` (Khó, luật Nhanh, đấu hai chiều với cả chín người, 25/12/2026):

| Nhân vật | Tỉ lệ ăn điểm | Số trận | Bản game |
|---|---|---|---|
| Serene | 55% | 78 | trước #303 |
| Camille | 52% | 36 | trước #303 |
| Luiza | 50% | 66 | sau #304, 30 trận cuối với chỉ số hiện tại: 51% |
| Ren | 50% | 72 | sau #304, 36 trận cuối với chỉ số hiện tại: 49% |
| Marcus | 50% | 72 | sau #304, 36 trận cuối với chỉ số hiện tại: 48% |

- **Serene và Camille** nhỉnh hơn. **Ren, Marcus, Luiza** mới ngang chín người. Sai số mỗi số khoảng 2–3 điểm phần trăm; đợt đầu của Serene (42 trận) mới gặp bốn trong chín người.
- Tăng tầm với, tốc độ, lực thêm một nấc cho ba người này không làm kết quả đổi: máy mất điểm chủ yếu do tỉ lệ lỗi của mức độ khó (`AIMISS`), không do chỉ số.
- Muốn họ mạnh rõ hơn thì phải cho máy ít lỗi hơn khi đóng nhân vật ẩn. Việc đó thuộc phần độ khó máy, để lúc ra mắt.

## Khi ra mắt một người

1. Chuyển tệp từ `site/an/` ra thư mục chung, bỏ cờ `an`, chuyển dòng trong `CH`, `TRAIT` lên bảng chính.
2. Làm tranh mặc từng món: mũ, giày, đồ đeo, vợt, cúp vô địch (Camille đã có). Các bảng cần thêm mã: `portrait-*.mjs`, `mu-3d.mjs`, `cosmetics-3d.mjs`, `boc-da-3d.mjs`, `neon-v2.mjs`, `HZ8`, `FULL_OK`, `lcTips` và `doubles-room.ts`.
3. Thêm người đổi nhóm bốc đối thủ của World Tour và Cúp: phải giữ nguyên các giải đang dở.
