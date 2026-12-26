# Nhân vật ẩn

Trung duyệt 25/12/2026. Năm người ngoài chín nhân vật, bất ngờ xuất hiện ở World Tour và Giải Khó. Người chơi chưa chọn được; để dành cho đợt ra mắt sau.

Từ 26/12/2026 **Camille thay Mr.Pick trong danh sách chọn**, Mr.Pick thành nhân vật ẩn, Luiza làm chủ nhà Paris (xem mục dưới).

| Mã | Tên | Sân nhà | Cao | Lối chơi |
|---|---|---|---|---|
| `serene` | Serene, 28 | Singapore Open | 1,66 m | Vô lê, chặn lưới |
| `ren` | Ren, 20 | Tokyo Masters | 1,74 m | Bền bỉ, ít lỗi |
| `luiza` | Luiza, 24 | Paris Invitational | 1,78 m | Chạy nhanh, phản công |
| `marcus` | Marcus, 31 | World Finals (New York) | 1,94 m | Giao mạnh, đập |
| `mrpick` | Mr.Pick, 52 | Không có, khách mời lưu động từ Việt Nam | 1,71 m | Điềm tĩnh, hóa giải bóng mạnh |

## Camille thay Mr.Pick (26/12/2026)

- **Người đang dùng Mr.Pick thì giữ:** Mr.Pick vẫn trong danh sách chọn của họ (người thứ mười), đồ, thành tích, số trận còn nguyên. Tính là đang dùng khi: đang chọn Mr.Pick, hoặc sổ Sự nghiệp hay World Tour trên máy có trận đánh bằng Mr.Pick (`dangGiu`, `giuCu` trong `nhan-vat.mjs`, dấu `prefs.giu`). Với người này Mr.Pick không làm khách bất ngờ.
- **Người khác** không chọn được Mr.Pick. Chỗ trước đây đặt Mr.Pick làm máy hay đồng đội thì thành Camille.
- **Giải đang dở giữ nguyên đối thủ**, kể cả khi đó là Mr.Pick. Lượt World Tour mới ghi kèm danh sách đối thủ (`run.ds`), lượt cũ dựng lại theo `NV_TRUOC`, nên sau này đổi danh sách nữa cũng không ảnh hưởng giải đang đánh. Giải Paris vào từ trước đã chốt gặp Camille thì vẫn gặp Camille (chung kết mặc đầm mận chín, `camille-ck`).
- **Bộ sưu tập Đội hình** vẫn 27 thẻ. Thẻ Mr.Pick đã mở tính thay thẻ Camille cùng nấc, nên bộ đã đủ thì vẫn đủ. Ai từng chơi Mr.Pick thấy thêm ba thẻ của Mr.Pick, tiến độ còn nguyên.
- **Đấu mạng:** mã `mrpick` vẫn hợp lệ. Máy chủ đánh đôi (`packages/server/src/doubles-room.ts`) đã nhận mã `camille`. Chưa có máy chủ trận nào đang chạy và Online còn khóa (`docs/qa/dot-12-online.md`), nên không phải triển khai lại gì; lúc mở Online thì lấy mã từ main.
- **Đồ 3D trong trận của Camille:** nơ trên cổ là món Mũ (`noCo` trong `mu-3d.mjs`), kính `kinh-camille.glb`, mặt nạ vải `vai3d.py`; nơ và gấu váy trên ảnh da được dọn vệt lem bằng `sua_no.py`.

## Dáng Camille (26/12/2026)

Trung duyệt từng bước qua ảnh: tranh sảnh C2, dáng chân 2, người 3D cân đối và đầy đặn thêm một chút.

- **Sảnh:** tranh mới, một tay chống hông, hai chân bắt chéo, vẫn chiếc đầm cũ. Nguồn: `mau/nhan-vat-an/tranh/camille.webp`.
- **Dáng chân lúc đứng chờ trong trận:** bảng `KIEU` trong `dang-nguoi.mjs`. Hai chân khép, gối phải khép vào, nhón gót phải, hông trái nhô nhẹ. Thân, tay, vợt giữ như mọi người. Chỉ có tác dụng lúc đứng chờ, không đổi điểm chạm bóng.
- **Người 3D:** `mau/nhan-vat-an/can_doi.py` chỉnh cả người một lượt theo số đo của tranh sảnh và làm mịn lưới (thân 6.791 thành 13.066 tam giác). Không đổi xương, khớp. Mỗi tệp chỉ chạy **một lần**, dấu `asset.extras.canDoi`; muốn đổi tỉ lệ thì lấy `site/camille.glb` trước PR này, chạy lần lượt `sua_lung.py`, `can_doi.py`, `sua_lot.py`, `vai3d.py`.
- **Đừng thu nhỏ khớp ngón tay:** thử rồi, hai trong ba trận mẫu ra kết quả khác vì điểm cầm vợt đổi. Chỉ thon lưới.
- **Vệt trắng trên lưng váy** có hai nguyên nhân: nét sáng vẽ sót trên ảnh da (`sua_lung.py`), và màu nền lem vào đường ghép khi nhân vật nhỏ trên sân (`LOD_DA`, `motBac` trong `index.html`).
- **Còn giữ dáng cũ:** `an/camille-ck.glb` (đầm mận chín, chỉ gặp ở giải Paris vào từ trước 26/12/2026).
- **Dải váy lót ở đầu đùi:** `sua_lot.py` tô liền trên ảnh da, `vai3d.py` đưa vào mặt nạ vải, nên nhấc đùi cao thì lớp lót cùng màu bộ đang mặc. Đổi ảnh da hay lưới thì chạy lại hai tệp này theo thứ tự đó.

## Hình mặc đồ của Camille

- Tranh gốc 1530 × 2720, tranh trong game cao 1800 (chín người kia 1200) nên nét hơn khi phóng to.
- **Đủ mọi món đang có:** 27 bộ đồ đang có và một bộ dự phòng, 40 vợt, 12 giày, băng tay, vớ, kính. Nơ ngà, găng tay, vòng vàng, bông tai ngọc trai giữ ở mọi bộ.
- **Ô Mũ là chiếc nơ trên cổ**, như Hân là nơ tóc: món mũ đổi màu dải nơ, đường viền và hình trên hai đuôi nơ.
- Bốn bộ có họa tiết nằm đúng chỗ nơ rủ (Nhà vô địch, Tám Miền, Bình Minh Hồ Tây, Cá Đuối) in lật ngang cho thấy trọn họa tiết.
- **Ảnh thắng World Tour:** tựa tay lên cúp, lạnh lùng, không giơ cúp (`site/san/wt-thang-camille.webp`).
- **Ảnh cầm cúp của tám người cũ** (vẽ lại 26/12/2026, mỗi người một dáng, không cầm vợt): `python3 mau/nhan-vat-an/thang.py <mã>`; ảnh Su và Lynh sửa tay bằng `sua_cup.py`. Vợt chỉ để lại khi có tay cầm thật. Ảnh giơ tay cao thì xem dải Chiến thắng có che không.
- Dựng lại, theo thứ tự: `python3 mau/nhan-vat-an/tranh.py camille`, rồi `python3 scripts/tu-do/dung-bo-do.py camille`, `dung-mu.py camille`, `dung-do-deo.py camille`, và `python3 mau/nhan-vat-an/thang.py`.
- Hình ô của Bộ Basic: `python3 mau/nhan-vat-an/bo_basic.py`, viết cho tranh cũ (trước PR dáng mới). Hình ô hiện có vẫn đúng chiếc đầm nên giữ nguyên, đừng chạy lại với tranh mới; Nơ Basic: `scripts/tu-do/dung-mu-basic.mjs`.

## Luật gặp

- Chỉ ở bốn chặng quốc tế, từ bán kết, mỗi lượt giải nhiều nhất một người. Bán kết và chung kết chia đều.
- Chủ nhà 35% mỗi lượt. Khách từ nơi khác 10%, trong đó Mr.Pick một nửa, ba người còn lại chia nhau nửa kia.
- **Bảo hiểm:** hai lần vào tới bán kết sân nhà mà chưa gặp chủ nhà thì lần thứ ba chắc chắn gặp, ngay ở bán kết. Mr.Pick không có bảo hiểm.
- Ở giải đôi, người ẩn đứng cặp với một nhân vật thường.
- Gặp và thắng chỉ được ghi lại, chưa có thưởng.
- **Cúp mức Khó:** 10% mỗi giải mới, nhiều nhất một người, ở Bán kết hoặc Chung kết. Mr.Pick hiếm nhất, bằng nửa mỗi người kia. Không có ở mức Dễ, Vừa, đấu thường, Giải nhóm. Chưa có Cúp Pro.

## Cách làm

- **Không lọt vào chỗ khác:** `CH` và `TRAIT` giữ người ẩn ở dạng không liệt kê, nên `Object.keys(CH)` vẫn là chín người. Dữ liệu đã lưu hay máy khác gửi tới phải hỏi `chonDuoc(mã)`, không hỏi `CH[mã]`. Đường dẫn tệp hỏi `nha(mã)` (`an/` hoặc rỗng).
- **Giải đang dở:** người ẩn chốt lúc vào giải, trong `run.an = { ma, r }`, rút ngẫu nhiên sau hạt giống. Giải bắt đầu từ bản trước không có `run.an` nên giữ nguyên mọi đối thủ.
- **Cúp Khó:** `anChoCup` chốt lúc lập giải trong `t.an = { ma, r }`; giải lập từ bản trước không có nên giữ nguyên. Chưa gặp thì sơ đồ ghi đối thủ thường, gặp rồi mới đổi tên (`g`, `o`). Thua còn lượt đánh lại thì gặp đúng người đó. Chung kết trúng người cùng bảng (đã biết mặt) thì không thay. Mất mạng thì giải đó thôi không có người ẩn. Số đã gặp, đã thắng dùng chung sổ với World Tour (`wtGhiAn`).
- **Tệp** ở `site/an/`, không nằm trong danh sách tải trước. Game tải mô hình rồi mới hiện màn giới thiệu (`nhan-vat-an-ui.mjs`). Mất mạng hoặc quá 20 giây thì đánh với đối thủ thường của ô đó, không tính là đã gặp.
- **Không sửa** `ai.ts`, `hitBall`, `AIMISS`, `tourDiff`.
- **Dựng lại:** tranh `python3 mau/nhan-vat-an/tranh.py`; mô hình và mặt nạ áo quần `MESHOPT=<thư mục> bash mau/nhan-vat-an/dung.sh`.

## Cân sức

Chỉ số đặt cao hơn chín người, trừ Mr.Pick giữ chỉ số cũ (bộ E-20, ngang chín người) vì có người đang chơi. Đo bằng `scripts/mo-phong-nhan-vat.mjs` (Khó, luật Nhanh, đấu hai chiều với cả chín người, 25/12/2026):

| Nhân vật | Tỉ lệ ăn điểm | Số trận | Bản game |
|---|---|---|---|
| Serene | 55% | 78 | trước #303 |
| Luiza | 50% | 66 | sau #304, 30 trận cuối với chỉ số hiện tại: 51% |
| Ren | 50% | 72 | sau #304, 36 trận cuối với chỉ số hiện tại: 49% |
| Marcus | 50% | 72 | sau #304, 36 trận cuối với chỉ số hiện tại: 48% |

- **Serene** nhỉnh hơn. **Ren, Marcus, Luiza** mới ngang chín người. Sai số mỗi số khoảng 2–3 điểm phần trăm; đợt đầu của Serene (42 trận) mới gặp bốn trong chín người.
- Tăng tầm với, tốc độ, lực thêm một nấc cho ba người này không làm kết quả đổi: máy mất điểm chủ yếu do tỉ lệ lỗi của mức độ khó (`AIMISS`), không do chỉ số.
- Muốn họ mạnh rõ hơn thì phải cho máy ít lỗi hơn khi đóng nhân vật ẩn. Việc đó thuộc phần độ khó máy, để lúc ra mắt.

### Cân lại Camille khi cho chọn (26/12/2026)

Mức Khó, luật Nhanh, trận đơn, đấu hai chiều với tám người kia, cùng hạt giống 9100:

| Tầm với / tốc độ / lực / Chuẩn | Tỉ lệ ăn điểm | Trận thắng |
|---|---|---|
| 1,10 / 1,05 / 1,02 / 1,30 (chỉ số lúc còn ẩn) | 53,5% ± 2,4 | 53/96 |
| 1,07 / 1,02 / 1,00 / 1,25 | 53,4% ± 2,6 | 46/84 |
| **1,03 / 1,00 / 0,98 / 1,15, dùng trong game** | 51,5% ± 2,5 | 53/94 |

Tỉ lệ ăn điểm nằm trong mục tiêu 48–52%. Đo lại với chiêu Ribbon Spin và trận đôi ở mục dưới.

## Ribbon Spin, chiêu riêng của Camille (26/12/2026)

Đầy Hứng khởi, cú Dink hoặc Drop kế tiếp xoáy ngang về phía sân trống, nảy trong bếp rồi lượn ra ngoài biên, kéo đối thủ khỏi vị trí. Dải lụa ngà và tím bay theo bóng, giống chiếc nơ trên cổ.

- Mã: hằng số `RIB` và móc `'hit'` ngay trên `hitBall` trong `index.html`; dải lụa ở `dai-lua-fx.mjs`; tiếng `ribbon` ở `am-thanh.mjs`. `hitBall` và `ai.ts` không đổi.
- `RIB.ngang` là tốc độ lượn sang bên sau khi nảy (m/s), số quyết định chiêu mạnh hay nhẹ. Nó đi vào phần tử thứ ba của `B.kick`, `predict` đọc cùng số này nên máy và vòng canh nhịp biết đúng chỗ bóng tới.
- Cú hỏng (ra ngoài, chạm lưới) thì không tung chiêu và giữ nguyên vạch Hứng khởi.
- Máy cầm Camille không cố chờ Dink để tung chiêu (muốn vậy phải sửa trong `hitBall`), nhưng vẫn tung khoảng mười lần mỗi trận.
- Trận đôi: `hitBall` chọn người đỡ trước móc `'hit'`, nên móc phải gọi lại `assignRecv`. Bản đầu thiếu bước này, đối thủ chạy tới chỗ cũ và chiêu ăn điểm mọi lần.
- Kiểm thử: `src/ribbon-spin.test.mjs`.

Số đo ở mức Khó, luật Nhanh, chỉ số 1,03 / 1,00 / 0,98 / 1,15 giữ nguyên:

| | Tỉ lệ ăn điểm | Trận thắng |
|---|---|---|
| Net Dink (chiêu cũ, trận đơn) | 51,5% ± 2,5 | 53/94 |
| **Ribbon Spin, trận đơn** | 51,0% ± 2,4 | 48/96 |
| **Ribbon Spin, trận đôi** | 49,9% ± 2,9 | 30/64 |

Đối thủ không trả được ngay khoảng 10% số lần tung chiêu ở trận đơn, 9% ở trận đôi (Net Dink của Su: 16% và 17%), máy không vô lê chặn được lần nào.

## Đồ đạc đủ sẵn cho Serene, Ren, Marcus, Luiza (26/12/2026)

Bốn người vẫn ẩn, nhưng đã có đủ mọi thứ như Camille, mở lúc nào cũng được.

| | Serene | Ren | Marcus | Luiza |
|---|---|---|---|---|
| Ô Mũ | Băng đô sẵn có, đổi màu và hình | Mũ lưỡi trai, đuôi tóc thò ra sau | Băng trán thể thao | Băng đô sẵn có, đổi màu và hình |
| Ảnh cầm cúp | Ôm cúp hai tay | Gác cúp lên vai | Giơ cao một tay | Ôm cúp bên hông |
| Chiêu lúc ra mắt | Orchid Drop | Second Wind | Titan Slam | Samba Counter |

- **2D:** tranh cao 1800 như Camille; 27 bộ đồ và một bộ dự phòng, 40 vợt, 12 giày, mũ, kính, băng tay, vớ. Tranh gốc lấy nét của `tranh/<mã>-tron.webp` (cùng dáng mặc đồ trắng trơn), màu và hình in của tranh Trung duyệt.
- **3D trong trận:** mặt nạ vải và mép vải (`neon`), giày, băng tay, vớ, kính, mũ. Băng tay phải của Marcus, băng ống chân của Ren là của riêng họ, giữ ở mọi bộ.
- **Dựng lại**, theo thứ tự, tại gốc kho: `python3 mau/nhan-vat-an/tranh.py serene ren marcus luiza`, `python3 mau/nhan-vat-an/mu.py`, `python3 mau/nhan-vat-an/vot.py` (in bảng cho `portrait-paddle.mjs`), `python3 scripts/tu-do/dung-bo-do.py <mã>`, `python3 scripts/tu-do/dung-do-deo.py <mã>`, `python3 mau/nhan-vat-an/thang.py`, `python3 mau/nhan-vat-an/bo_basic_bon.py`, `node scripts/tu-do/dung-mu-basic.mjs <mã>`. Đồ 3D: `scripts/tu-do/mat-na-vai.py`, `scripts/tu-do/dung-kinh-mat.py`.
- **Không lộ:** tệp nằm ở `site/an/` hoặc bị `scripts/tai-nguyen.mjs` loại khỏi danh sách tải trước cho tới khi mở.

## Chỉ số và chiêu lúc ra mắt

Nằm sẵn ở `TRAIT_MO` trong `nhan-vat.mjs`, chỉ có hiệu lực khi mở người đó. Còn ẩn thì họ đánh như cũ (chỉ số cao hơn, chiêu mượn của người khác), nên World Tour và Cúp Khó không đổi.

| Chiêu | Khi nào tung | Kết quả |
|---|---|---|
| **Orchid Drop** (Serene) | Vô lê gần lưới | Bóng rơi êm trong bếp, nảy ngắn, kéo đối thủ lên |
| **Second Wind** (Ren) | Cú sắp chạm mép lưới (hụt không quá 35 cm) | Bóng được nâng qua lưới, rơi sâu trong sân. Cú quá thấp vẫn hỏng. Vạch đầy thì giữ tới lúc cần |
| **Titan Slam** (Marcus) | Cú giao hoặc Smash | Bóng đi nhanh, nảy vọt cao |
| **Samba Counter** (Luiza) | Đỡ Drive, Smash, Speed Up rồi trả bằng Drive, Smash | Cú trả nhanh hơn, vào phía sân trống |

- Mã: hằng số `CHM` và móc `'hit'` ngay dưới Ribbon Spin trong `index.html`, chung hàm `doiCu`; hình bay ở `chieu-fx.mjs`; tiếng ở `am-thanh.mjs`. `hitBall`, `ai.ts`, `AIMISS`, `tourDiff` không đổi.
- Kiểm thử: `src/chieu-bon-nguoi.test.mjs`.

**Đo cân bằng** (26/12/2026): mức Khó, luật Nhanh, mỗi người gặp đủ chín người, đổi vị trí hai chiều, cùng vợt và lối chơi. 50% là ngang sức.

| | Ăn điểm, đấu đơn | Thắng trận | Ăn điểm, đấu đôi | Thắng trận | Tung chiêu mỗi trận đơn |
|---|---|---|---|---|---|
| Serene | 52,0% ± 3,7 | 20/36 | 54,1% ± 5,5 | 10/18 | 11,9 |
| Ren | 51,4% ± 4,1 | 19/36 | 54,8% ± 5,6 | 10/18 | 1,6 |
| Marcus | 50,5% ± 3,2 | 27/54 | 53,3% ± 5,2 | 10/18 | 6,1 |
| Luiza | 51,9% ± 3,4 | 27/48 | 47,8% ± 5,6 | 8/18 | 6,3 |

- Mọi số đều nằm trong sai số quanh 50%. Đấu đôi mới đo ít trận, nên đo thêm nếu thấy lệch lúc chơi thật.
- Second Wind là chiêu nhạy nhất. Tắt chiêu thì Ren ăn 46% điểm; cứu mọi cú chạm lưới thì 62%, làm bóng nâng qua yếu đi vẫn 55 đến 59%. Chỉ cứu cú hụt tới 35 cm (`CHM.wind.mep`) thì 51%. Muốn chỉnh Ren thì chỉnh số này trước.

## Mở một nhân vật

1. Ghi mã vào `MO` trong `site/nhan-vat.mjs`, ví dụ `export const MO=['serene'];`. Người đó hiện ở màn chọn, sảnh, Cúp, World Tour với chỉ số và chiêu riêng, và thôi làm khách bất ngờ.
2. Thêm mã vào `CHARS` trong `packages/server/src/doubles-room.ts` (bài kiểm MO-8 nhắc nếu quên).
3. Chuyển dòng của người đó ở `docs/bang-ma-ten.md` lên bảng chính, sửa các bài kiểm đang ghi chín người (`CHIN` trong `src/nhan-vat-an.test.mjs`, `src/mo-nhan-vat.test.mjs`, danh sách tên ở `src/nhan-vat.test.mjs`), chạy `node scripts/tai-nguyen.mjs`.
4. Nên đo lại sức một lượt nếu độ khó máy đã đổi từ 26/12/2026.

Những gì tự giữ nguyên khi mở (có kiểm thử ở `src/mo-nhan-vat.test.mjs`):

- Giải World Tour đang dở giữ đúng đối thủ từng vòng, kể cả người ẩn đã chốt gặp. Cúp đang dở đã ghi sẵn đối thủ lúc lập giải.
- Giải nhóm và đấu mạng: máy tự chọn người vẫn bốc trong chín người gốc (`NV_GOC`), vì mọi máy phải bốc ra cùng một người.
- Bộ sưu tập Đội hình vẫn đếm 27 thẻ của chín người. Người mở thêm có ba thẻ riêng ở cuối bộ.
- Chặng sân nhà của người đã mở không còn chủ nhà, chỉ còn khách mời. Muốn có chủ nhà mới thì đổi `nha` trong `AN`.
