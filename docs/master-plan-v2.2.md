# Kế hoạch game Pickleball 3D (Master Plan v2.2)

Dec 15, 2026 @Trung

Một người cùng 3 trợ lý AI (Antigravity, Claude Code, Codex) làm game Pickleball 3D chạy trên trình duyệt bằng Three.js + React + TypeScript, dùng Supabase cho phần meta, máy chủ trận Colyseus và đóng gói iOS/Android bằng Capacitor khi lên Store. Bản tích hợp đặt mục tiêu 7 ngày tập trung vào một việc: đánh bóng thật vui, trước với AI rồi mới với người. Điểm xuất phát là game PIK! v77 đã chạy được, không làm lại từ đầu.

**Kế hoạch này chưa có doanh thu.** Game không bán gì bằng tiền thật; mọi vật phẩm đều đổi bằng Sao kiếm được khi chơi.

## Các quyết định đã chốt

1. **Phạm vi hẹp cho bản ra mắt:** chơi với AI, 1v1, xếp hạng, 2v2 cuối lộ trình, cửa hàng thời trang. Club Wars, giải đấu, cây tài năng, chế tạo vợt, mini-game và điều khiển vuốt để sau ra mắt.
2. **Máy chủ quyết định kết quả từ trận online có Sao đầu tiên:** Colyseus chốt mọi pha bóng, điểm số và phần thưởng. Supabase Realtime không dùng để đồng bộ trận. Phòng bạn bè và Giải nhóm của PIK! v77 giữ kết nối hai máy (P2P) và không cho Sao.
3. **Đồng bộ theo sự kiện cú đánh:** chỉ gửi "ai đánh, lúc nào, đánh thế nào"; mỗi máy tự mô phỏng quỹ đạo. Không gửi trạng thái 60Hz.
4. **Không giả định vật lý giống hệt nhau giữa các trình duyệt:** máy khách chỉ dự đoán, máy chủ luôn là bên chốt.
5. **Không có xếp hạng hay phần thưởng PvP trước khi máy chủ chạy ổn:** phòng 1v1 qua link không cho Sao.
6. **Chơi với AI phải vui trước tiên**, và bot lấp chỗ trống khi hàng chờ thiếu người.
7. **Chỉ số chỉ là đổi ưu nhược nhỏ:** thắng nhờ kỹ năng, đồ tăng chỉ số của v77 (tối đa +10%) chỉ có tác dụng khi đấu với máy; mọi trận online có Sao bắt buộc Đấu công bằng.
8. **Điều khiển của PIK! v77:** tự chạy cộng joystick, 5 nút đánh, thêm chế độ 3 nút cho người mới. Vuốt để sau, chỉ làm nếu người chơi thử cần.
9. **Một AI làm chính, hai AI viết test và review**, để Trung không phải duyệt gấp ba lượng code.
10. **Mỗi giai đoạn có tiêu chí đi tiếp hoặc dừng lại sửa.**
11. **Một loại tiền duy nhất là Sao.** Đồ mua bằng Sao có thời hạn, trừ khi thuê đủ hoặc mua đứt; đồ được tặng hoặc được thưởng qua các chế độ chơi thì vĩnh viễn.

## 1. Tổng quan dự án và định vị sản phẩm

| Hạng mục | Chi tiết định hướng |
| :-- | :-- |
| **Thể loại** | Thể thao 3D thời gian thực, có tiến trình nhẹ về ngoại hình và hạng đấu. Không phải game RPG. |
| **Nền tảng và lộ trình phát hành** | **Giai đoạn đầu:** chơi và test trực tiếp trên trình duyệt (Safari/Chrome di động và máy tính), không cần cài app. **Giai đoạn phát hành:** đóng gói iOS và Android bằng Capacitor (Haptics, thông báo đẩy), giữ bản Web PWA để mời bạn qua link. Không có IAP, không có quảng cáo trong lộ trình này. |
| **Phong cách đồ họa** | Giữ 6 nhân vật anime 3D của PIK! v77 (VRM/Tripo, có mocap), sân tươi sáng, dễ đọc quỹ đạo bóng trên màn hình nhỏ, mục tiêu 60 FPS trên WebGL di động. |
| **Thời lượng trận** | 2 đến 4 phút một trận. |
| **Điểm khác biệt** | 1. Đúng "linh hồn" Pickleball: Kitchen, đấu Dink, luật 2 nảy, đánh đôi 2v2. 2. Chơi ngay trong vài giây qua link, không tải app. 3. Không nạp tiền: mọi món đồ đều kiếm bằng cách chơi, nên ai cũng đấu sòng phẳng. |

### 1.1. Phạm vi bản ra mắt và sau ra mắt

Bản ra mắt chỉ giữ những gì cần để trận đấu vui và có lý do quay lại. Mọi thứ khác chờ đến khi có người chơi thật.

| Hạng mục | Phạm vi mục tiêu trong 7 ngày | Sau ra mắt |
| :-- | :-- | :-- |
| **Chế độ chơi** | Chơi với AI, phòng 1v1 qua link, xếp hạng 1v1, 2v2 với bot lấp chỗ | Giải đấu, Club Wars, mini-game, phòng tự chỉnh luật |
| **Điều khiển** | Tự chạy cộng joystick, 5 nút hoặc 3 nút (như v77) | Điều khiển bằng vuốt, nếu người chơi thử cần |
| **Nhân vật** | Chọn 1 trong 6 nhân vật anime của v77, 4 phong cách chơi, 3 mẫu vợt có sẵn | Cây tài năng (chỉ chế độ giải trí), chế tạo vợt theo module |
| **Sân** | 4 sân có sẵn trong v77: Công viên, Nhà thi đấu, Phố đèn lồng, Cipu | Sân có gió, sân đêm Neon, sân theo mùa |
| **Kinh tế** | Sao, cửa hàng thời trang có thời hạn, nhiệm vụ, Pickle Pass miễn phí | Tặng quà giữa bạn bè, cửa hàng CLB |
| **Xã hội** | Mời bạn qua link, ping chiến thuật trong 2v2 | Câu lạc bộ, danh sách bạn bè, bảng xếp hạng khu vực |

## 2. Thiết kế gameplay cốt lõi

### 2.1. Luật chơi chuẩn Pickleball (tối ưu cho mobile)

Game giữ đúng các luật đặc trưng của Pickleball, kèm hiệu ứng trực quan dễ hiểu cho người mới:

- **Luật 2 lần nảy (Two-Bounce Rule):** sau khi giao, bóng phải nảy 1 lần bên nhận giao và 1 lần bên giao trước khi được đánh volley. Icon "Bounce Required" hiện nhẹ trên sân ở 2 chạm đầu.
- **Khu vực Bếp (Kitchen / Non-Volley Zone):** vùng 7 feet sát lưới được đánh dấu nổi bật. Khi chân nhân vật chạm vạch hoặc đứng trong Kitchen, cú volley bị khóa hoặc hiện cảnh báo đỏ (Kitchen Fault).
- **Tính điểm:**
  - *Tiêu chuẩn (mặc định):* chạm 11 điểm, Side-out Scoring, như PIK! v77 và luật thật. Dùng cho chơi với AI, 1v1, xếp hạng, 2v2.
  - *Luật nhanh (có trong v77):* chạm 11 điểm, Rally Scoring (pha nào cũng có điểm). Thể thức chạm 7 chỉ thêm nếu người chơi thử thấy trận quá dài.

### 2.2. Điều khiển: giữ cách điều khiển của PIK! v77

Bản ra mắt chỉ có **cách điều khiển của PIK! v77**. Cách này đã làm xong và chơi được, nên không làm lại sang vuốt.

- **Di chuyển:** nhân vật tự chạy về điểm rơi dự đoán; joystick để chỉnh vị trí, như PIK! v77.
- **Đánh bóng bằng nút:** mặc định 5 nút Dink, Drop, Drive, Slice, Lob; chế độ 3 nút theo ý đồ cho người mới.
- **Vòng canh nhịp:** bấm đúng lúc bóng vào vòng thì cú đánh chính xác và nhanh hơn, kèm tiếng "Pock!" và rung nhẹ. Phần thưởng này đến từ canh nhịp của người chơi, không đến từ chỉ số.
- **Vuốt:** để sau ra mắt, chỉ làm khi người chơi thật yêu cầu.

Trong quá trình làm, dùng máy kiểm tra nút, nhịp, quỹ đạo và các tình huống thi đấu. Khi hoàn tất toàn bộ phạm vi bản ra mắt mới đánh giá cảm giác đánh với người chơi trên thiết bị thật.

### 2.3. Vật lý 3D và môi trường thi đấu

- **Vật lý bóng nhựa có lỗ:** bóng nhẹ, giảm tốc nhanh hơn bóng tennis, chịu lực cản không khí và hiệu ứng Magnus khi xoáy. Code vật lý nằm trong `packages/shared`, dùng chung cho máy khách và máy chủ, nhưng máy chủ là bên chốt kết quả (xem mục 6).
- **Sân ở bản ra mắt:** 4 sân có sẵn trong PIK! v77 (Công viên, Nhà thi đấu, Phố đèn lồng, Cipu), đều không gió.
- **Sau ra mắt:** gió ở sân bãi biển, sân thượng; sân đêm Neon Arena.

### 2.4. Vòng lặp cốt lõi

1. Chọn chế độ: chơi với AI, 1v1 xếp hạng hoặc 2v2.
2. Thi đấu 2–4 phút.
3. Nhận Sao, XP, tiến độ nhiệm vụ và Pickle Pass.
4. Mua hoặc gia hạn đồ thời trang, mặc đồ vừa nhận thưởng.
5. Leo hạng mùa, mở khóa danh hiệu và đồ thưởng vĩnh viễn, rồi quay lại bước 1.

Đồ mua có thời hạn làm vòng lặp này có lý do quay lại đều đặn: muốn giữ bộ đồ yêu thích thì phải chơi để kiếm Sao gia hạn.

## 3. Nhân vật: tùy biến nhiều, chỉ số đổi ưu nhược nhỏ

Người chơi thắng nhờ kỹ năng. Ngoại hình được tùy biến tự do, còn chỉ số chỉ cho phép chọn thiên hướng trong biên độ nhỏ. Đồ trong cửa hàng không bao giờ tăng chỉ số.

### 3.1. Tùy biến ngoại hình (Avatar Creator)

Bản ra mắt giữ 6 nhân vật anime của PIK! v77 thay cho trình tạo ngoại hình. Trình tạo ngoại hình dưới đây để sau ra mắt.

- **Cơ bản (miễn phí, vĩnh viễn):** giới tính, vóc dáng, màu da, khuôn mặt, kiểu tóc và màu tóc, râu và phụ kiện mặt.
- **Cá nhân hóa:** tư thế giao bóng, động tác ăn mừng, hiệu ứng xuất hiện đầu trận. Mỗi loại có 1–2 mẫu miễn phí; phần còn lại đến từ cửa hàng Sao hoặc phần thưởng.

Số nhân vật: bản ra mắt giữ 6 nhân vật của PIK! v77, không làm thêm trước ra mắt. Sau ra mắt, mỗi mùa ra thêm 1–2 nhân vật để người chơi có lý do quay lại; nếu người chơi thử chê ít nhân vật thì làm sớm hơn.

### 3.2. Sáu chỉ số và biên độ cho phép

Mọi nhân vật có cùng tổng chỉ số. Người chơi chỉ dời điểm giữa các cặp đánh đổi, mỗi cặp tối đa ±10% so với mức chuẩn. Trong xếp hạng và 2v2, biên độ này giữ nguyên, không có cách nào vượt trần.

| Cặp đánh đổi | Tăng bên này thì | Đổi lại |
| :-- | :-- | :-- |
| **Power ↔ Control** | Drive và Smash nhanh hơn | Vùng Sweet Spot hẹp hơn, dễ đánh hỏng hơn |
| **Spin ↔ Control** | Quỹ đạo cong hơn, Dink và Drop hiểm hơn | Khó kiểm soát độ sâu hơn |
| **Speed ↔ Agility** | Chạy bao sân nhanh hơn | Vung vợt chậm hơn khi đấu volley sát lưới |
| **Stamina** | Không đổi | Giữ ở mức chuẩn cho mọi người; chỉ làm Sweet Spot hẹp nhẹ ở pha đôi công rất dài |

### 3.3. Bốn phong cách chơi (thay cho cây tài năng)

Người chơi chọn 1 trong 4 phong cách, đổi tự do ngoài trận. Mỗi phong cách là một cách dời điểm có sẵn trong biên độ ±10% cộng một nội tại nhỏ mang tính đổi kiểu đánh, không cộng sức mạnh thô.

1. **The Banger (Tay đập):** nghiêng Power và Spin. Nội tại: bóng Drive nảy cao hơn một chút, đổi lại Dink khó vào sát lưới hơn.
2. **The Dinker (Bậc thầy Kitchen):** nghiêng Control và Agility. Nội tại: vòng Sweet Spot hiện sớm hơn một nhịp khi đỡ Smash, không giảm lực bóng của đối thủ.
3. **The Speedster (Vua bao sân):** nghiêng Speed. Nội tại: tự lao người cứu bóng góc chết, đổi lại cú cứu bóng luôn là bóng bổng.
4. **All-Court (Toàn diện):** giữ chuẩn. Nội tại trong 2v2: ping chiến thuật của mình hiện rõ hơn trên màn hình đồng đội.

Các nội tại mạnh kiểu "triệt 30% lực Smash" hay "+25% độ chính xác" bị bỏ. Cây tài năng và 3 preset build để sau ra mắt, và nếu làm thì chỉ bật trong chế độ giải trí.

### 3.4. Vợt

- **Bản ra mắt:** 3 mẫu vợt có sẵn, miễn phí, vĩnh viễn: Cân bằng, Thiên lực (lõi mỏng), Thiên kiểm soát (lõi dày). Mỗi mẫu dời chỉ số trong cùng biên độ ±10%.
- **Ngoại hình vợt** (màu, họa tiết, viền) là đồ thời trang, bán bằng Sao và có thời hạn (thuê đủ hoặc mua đứt thì vĩnh viễn), không đổi chỉ số.
- **Chế tạo vợt theo module** (mặt, lõi, quấn cán, băng chì) để sau ra mắt.

## 4. Chế độ chơi và cơ chế giữ chân

### 4.1. Danh mục chế độ chơi

| Chế độ | Mô tả | Thưởng Sao | Khi nào |
| :-- | :-- | :-- | :-- |
| **Chơi với AI (Career & AI Coach)** | Đối thủ AI 4 mức (Dễ, Vừa, Khó, Pro) như v77, Đánh giải 16 người, bài tập giao bóng, Third Shot Drop, xử lý bóng trên lưới. Chế độ quan trọng nhất của bản ra mắt. | Có. Trận chạy trên máy người chơi; máy chủ kiểm nhật ký trận và trần Sao riêng cho trận với máy. | Đã có trong v77; Sao qua máy chủ từ ngày 2 |
| **Phòng 1v1 qua link** | Gửi link cho bạn, vào đấu ngay. Chọn luật chuẩn hoặc Luật nhanh. | Không. Tránh hai tài khoản tự đấu nhau để cày. | Đã có trong v77 (phòng 2 máy P2P) |
| **Xếp hạng 1v1** | Ghép theo MMR, mùa 4–6 tuần, bậc Bronze → Silver → Gold → Platinum → Diamond → Master. Sau 20–30 giây không có người, bot vào lấp chỗ. | Có | Ngày 3 |
| **2v2 Đánh đôi** | Ghép ngẫu nhiên hoặc lập đội qua link, có ping chiến thuật ("Bóng của tôi!", "Lên lưới!", "Đánh Dink!"). Bot lấp chỗ đồng đội hoặc đối thủ. | Có | Ngày 5 |
| **Giải đấu, Club Wars, mini-game, phòng tự chỉnh luật** | Như bản thiết kế gốc. | Có, đồ thưởng vĩnh viễn | Sau ra mắt |

### 4.2. Bot lấp chỗ trống

Lúc mới ra sẽ không đủ người online để ghép trận nhanh, nên bot là một phần của thiết kế, không phải giải pháp tạm.

- Bot dùng chính AI của chế độ chơi với AI, chạy trong phòng trên máy chủ, có độ khó theo MMR của người chơi.
- Bot được ghi rõ là đối thủ AI. Trận với bot cho Sao như trận với AI và không làm đổi điểm hạng.
- Ghép theo MMR thuần, không dùng Gear Score, vì trận xếp hạng luôn Đấu công bằng. Lúc đầu chỉ có một hàng chờ xếp hạng chung cho mọi khu vực, nới rộng khoảng MMR sau mỗi 10 giây chờ.

### 4.3. Giữ chân người chơi

- **Ngắn hạn (D1–D3):** chuỗi nhiệm vụ tân thủ 7 ngày, mỗi ngày tặng một món đồ vĩnh viễn, ngày 7 tặng một bộ trang phục. Trận đầu gặp AI dễ để có cảm giác thắng.
- **Trung hạn (D7–D14):** nhiệm vụ ngày và tuần, chuỗi đăng nhập, mở khóa xếp hạng và 2v2. Không dùng rương hẹn giờ kiểu Clash Royale, vì không còn ai trả tiền để mở nhanh và nó chỉ gây phiền.
- **Dài hạn (D30+):** Pickle Pass miễn phí theo mùa, hạng mùa với phần thưởng vĩnh viễn, thành tựu và danh hiệu, đồ thời trang theo mùa lễ hội (Hè, Halloween, Tết). Đồ mua có thời hạn tạo lý do quay lại để gia hạn.

## 5. Cửa hàng và kinh tế Sao

Game không bán gì bằng tiền thật: không IAP, không gói nạp, không tiền cứng. Người chơi kiếm **Sao** khi chơi và đổi Sao lấy đồ thời trang. Đồ mua bằng Sao có thời hạn, trừ khi thuê đủ hoặc mua đứt; đồ được tặng hoặc được thưởng qua các chế độ chơi thì vĩnh viễn.

### 5.1. Một loại tiền duy nhất

| Tiền | Nguồn | Dùng để |
| :-- | :-- | :-- |
| **Sao** | Trận đấu trực tuyến, nhiệm vụ ngày và tuần, chuỗi đăng nhập, mốc hạng mùa, vài bậc Pickle Pass | Thuê, gia hạn hoặc mua đứt đồ, đổi tên |

Không có Coins, Gems, Style Tokens hay Club Coins. Sao không chuyển được giữa người chơi.

### 5.2. Hai loại sở hữu: có hạn và vĩnh viễn

| Cách có đồ | Thời hạn | Ví dụ |
| :-- | :-- | :-- |
| **Mua bằng Sao** | Có hạn: 7 hoặc 30 ngày; thuê đủ hoặc mua đứt thì vĩnh viễn (mục 5.4b) | Mọi món trong cửa hàng |
| **Được thưởng qua chơi** | Vĩnh viễn | Pickle Pass, thưởng hạng mùa, thành tựu, nhiệm vụ mốc, sự kiện |
| **Được game tặng** | Vĩnh viễn | Quà tân thủ 7 ngày, quà đền bù khi game lỗi, quà dịp lễ |
| **Mặc định** | Vĩnh viễn | Bộ đồ cơ bản, 3 mẫu vợt, 6 nhân vật anime của v77 |

- Đồ thưởng và đồ bán là hai nhóm mẫu khác nhau, nên đồ vĩnh viễn giữ được giá trị khoe.
- Nếu người chơi đang thuê một món rồi được thưởng chính món đó, món chuyển thành vĩnh viễn và không hoàn Sao. Cửa hàng ẩn món mà người chơi đã có vĩnh viễn.
- "Được tặng" ở đây là game tặng. Tặng quà giữa người chơi chưa có trong bản ra mắt vì dễ bị dùng để chuyển Sao từ tài khoản phụ.

### 5.3. Nguồn kiếm Sao và giới hạn mỗi ngày

| Nguồn | Sao mỗi lần | Giới hạn |
| :-- | :-- | :-- |
| **Thắng AI trực tuyến** (dễ / thường / khó) | 6 / 10 / 14 | Tính vào trần trận đấu |
| **Thua AI trực tuyến, đánh hết trận** | 3 | Tính vào trần trận đấu |
| **Thắng xếp hạng 1v1 hoặc 2v2** | 20 | Tính vào trần trận đấu |
| **Thua xếp hạng 1v1 hoặc 2v2, đánh hết trận** | 8 | Tính vào trần trận đấu |
| **Phòng riêng qua link, chơi ngoại tuyến** | 0 |  |
| **Trần Sao từ trận đấu** |  | **200 mỗi ngày**; vượt trần vẫn nhận XP và tiến độ nhiệm vụ |
| **Nhiệm vụ ngày** (3 nhiệm vụ) | 20 mỗi nhiệm vụ | 60 mỗi ngày |
| **Nhiệm vụ tuần** (2 nhiệm vụ) | 150 mỗi nhiệm vụ | 300 mỗi tuần |
| **Chuỗi đăng nhập 7 ngày** | 50 vào ngày thứ 7 | 1 lần mỗi tuần |
| **Lần đầu lên bậc hạng trong mùa** | 100 đến 300 theo bậc | 1 lần mỗi bậc mỗi mùa |
| **Pickle Pass** | 5 bậc, mỗi bậc 100 | 500 mỗi mùa |

Thu nhập ước tính theo kiểu người chơi, dùng để đặt giá ở mục 5.4 và kiểm lại bằng mô phỏng kinh tế trước khi mở cửa hàng:

| Kiểu người chơi | Mức chơi | Sao mỗi tuần | Sao mỗi tháng |
| :-- | :-- | :-- | :-- |
| **Chơi nhẹ** | 3 trận/ngày, 5 ngày/tuần | khoảng 550 | khoảng 2.400 |
| **Chơi đều** | 7 trận/ngày, 6 ngày/tuần | khoảng 1.300 | khoảng 5.600 |
| **Cày tối đa** | Chạm mọi trần mỗi ngày | khoảng 2.200 | khoảng 9.300 |

### 5.3a. Kiếm Sao theo từng chế độ

Chế độ nào cũng có đường kiếm Sao rõ ràng, nhưng mỗi nguồn có trần riêng, nên người chơi nhiều không làm Sao mất giá. Số trong bảng theo thang của mục 5.3 và 5.4.

| Chế độ | Sao nhận | Giới hạn và điều kiện | Có từ |
| --- | --- | --- | --- |
| Học chơi (bài 60 giây) | 50 khi xong lần đầu | Một lần mỗi tài khoản | v77, đổi mức thưởng |
| Luyện tập 12 bài (9 đơn, 3 đôi), mỗi bài chấm 1 đến 3 sao | 10 cho mỗi sao chấm mới đạt | Chỉ tính khi vượt mức cũ của bài đó; cả đời tối đa 360 | v77 |
| Đấu với máy, đơn hoặc đôi (Dễ / Vừa / Khó / Pro) | Thắng 6 / 10 / 14 / 18; thua mà đánh hết trận 3 | Tính vào trần trận 200 mỗi ngày; đồ chỉ số chỉ có tác dụng ở chế độ này | v77 |
| Trận thắng đầu tiên trong ngày | Thêm 20 | Một lần mỗi ngày, ở bất kỳ chế độ nào có Sao; nằm ngoài trần trận | Mới, ngày 2 |
| Thử thách ngày | 30 | Một thử thách mỗi ngày. Đủ 7 ngày liền được 1 món vĩnh viễn (lần lượt Áo đội, Băng tay, Giày bám sân); có đủ rồi thì được 100 Sao. Chuỗi này thay cho chuỗi đăng nhập 7 ngày ở bảng trên | v77 |
| Đánh giải 16 người với máy (Giải Dễ / Vừa / Khó) | Vô địch 60 / 120 / 180; thua chung kết 20 / 40 / 60 | Trận trong giải tính như trận với máy; thưởng giải nằm ngoài trần trận, mỗi mức nhận một lần mỗi ngày. Lần đầu vô địch Giải Khó được Vợt vàng và mở mức Pro | v77 |
| Giải nhóm (bạn bè tạo giải, có bot lấp chỗ) | Trận: 0. Vô địch giải có từ 4 người thật: 50 | Thưởng vô địch một lần mỗi tuần; tài khoản khách không nhận | v77, thưởng mới |
| Phòng 2 máy với bạn | 0 | Tính XP và thành tựu, không tính Sao, để không ai tự đấu hai máy để cày | v77 |
| Xếp hạng 1v1 hoặc 2v2 | Thắng 20; thua mà đánh hết trận 8 | Trong trần trận; luôn Đấu công bằng; cần tài khoản đã xác minh | ngày 3–5 |
| Nhiệm vụ ngày và tuần, mốc hạng mùa, Pickle Pass | Như bảng trên | Như bảng trên | ngày 3–5 |
| Thành tựu | Không có Sao; được bộ màu vĩnh viễn | Neon: thắng 10 trận với máy. Hoàng hôn: vô địch một giải. Đại dương: đạt 10 sao luyện tập. Tết: 7 ngày Thử thách liền | v77 |

- **Ngày đầu có đồ ngay:** Học chơi, vài bài luyện tập, vài trận thắng mức Dễ và thưởng thắng đầu ngày cho khoảng 200 Sao, đủ thuê một món lẻ hoặc một đôi giày 7 ngày. Quà tân thủ 7 ngày ở mục 5.2 cộng thêm.
- **Thua vẫn có Sao:** trận thua đánh hết vẫn được 3 Sao (với máy) hoặc 8 Sao (xếp hạng), nên chuỗi thua không làm người chơi đứng yên.
- **Tài khoản khách** chỉ nhận Sao từ Học chơi, Luyện tập, đấu với máy và Thử thách ngày.
- Hai nguồn mới (thắng đầu ngày, Thử thách ngày) cộng khoảng 300 Sao mỗi tuần cho người chơi đều so với bảng thu nhập trên. Phần này dành cho tiến độ sở hữu vĩnh viễn ở mục 5.4b, và cần mô phỏng lại cùng bảng thu nhập trước khi chốt.

### 5.4. Giá và thời hạn gợi ý theo loại đồ

PIK! v77 đang bán đồ 10–30 Sao, vĩnh viễn. Bảng giá dưới đây cần tính lại theo số Sao người chơi v77 kiếm được mỗi trận trước khi chốt.

| Loại đồ | Giá 7 ngày | Giá 30 ngày |
| :-- | :-- | :-- |
| **Bộ trang phục** (áo và quần/váy) | 350 | 1.000 |
| **Ngoại hình vợt** | 250 | 700 |
| **Giày** (chỉ ngoại hình) | 200 | 600 |
| **Vệt bóng, hiệu ứng đập bóng** | 200 | 600 |
| **Động tác ăn mừng, tư thế giao bóng, intro** | 150 | 450 |
| **Món lẻ** (mũ, kính, băng đô) | 120 | 350 |
| **Gói sticker** | 80 | 250 |
| **Đổi tên** | 500, một lần, không hết hạn |  |

- Đồ giới hạn theo mùa lễ hội đắt hơn khoảng 50% và chỉ bán trong mùa.
- Một bộ đầy đủ thuê 30 ngày (trang phục, giày, vợt, mũ, vệt bóng) tốn khoảng 3.250 Sao, bằng khoảng 58% thu nhập tháng của người chơi đều. Phần còn lại để họ thử đồ mới.
- Người chơi nhẹ đủ giữ một bộ trang phục và một ngoại hình vợt, cộng với đồ vĩnh viễn từ phần thưởng.
- Giá nằm trong `shop_catalog` nên chỉnh được mà không sửa code.

### 5.4a. Danh mục đồ chi tiết

Giữ thang giá của mục 5.4. Giá mua đứt bằng 3 lần giá 30 ngày. Khi Sao chuyển lên máy chủ, ví Sao của PIK! v77 được nhân 10, đồ đã mua trong v77 giữ vĩnh viễn, và màu Tím, Hồng (v77 định bán bằng xu) bán bằng Sao, vì game chỉ có một loại tiền.

**Đồ chỉ số của v77.** Chỉ có tác dụng khi đấu với máy, nên rẻ hơn đồ thời trang cùng loại.

| Món | Chỉ số | Giá 7 ngày / 30 ngày / mua đứt | Cách khác để có |
| --- | --- | --- | --- |
| Vợt gỗ Classic | Không | Không bán | Có sẵn, vĩnh viễn |
| Vợt Sóng Biển | Lực +3% | 100 / 300 / 900 |  |
| Vợt carbon | Lực +5% | 140 / 400 / 1.200 |  |
| Vợt Hướng Dương | Tầm với +3% | 170 / 500 / 1.500 |  |
| Vợt mặt nhám | Khoảng Chuẩn +8% | 170 / 500 / 1.500 |  |
| Vợt Sấm Sét | Tốc độ chạy +4% | 200 / 600 / 1.800 |  |
| Vợt vàng | Lực +5%, Khoảng Chuẩn +5% | Không bán | Vô địch Giải Khó |
| Giày bám sân (giày) | Tốc độ chạy +5% | 100 / 300 / 900 | Chuỗi 7 ngày Thử thách |
| Băng trán (phụ kiện) | Tầm với +4% | 100 / 300 / 900 |  |
| Băng tay (phụ kiện) | Phản xạ vô lê +5% | 100 / 300 / 900 | Chuỗi 7 ngày Thử thách |
| Áo đội (áo) | Hứng khởi nạp nhanh +10% | 140 / 400 / 1.200 | Chuỗi 7 ngày Thử thách |
| Bóng phát sáng (vệt bóng) | Không, chỉ đổi hình | 200 / 600 / 1.800 |  |

**30 món thời trang lúc mở cửa hàng.** Chỉ đổi hình, không đổi chỉ số. Ngoại hình vợt phủ lên mẫu vợt đang dùng. Mỗi món cần bản thiết kế Gemini được duyệt trước khi làm.

| Loại | Các món | 7 ngày | 30 ngày | Mua đứt |
| --- | --- | --- | --- | --- |
| Trang phục (6 bộ) | Bộ Sân cỏ cổ điển; Bộ Neon đêm; Bộ Phố đèn lồng (hợp sân Phố đèn lồng); Bộ Cipu (hợp sân Cipu); Bộ Retro 80; Bộ Mưa nhiệt đới | 350 | 1.000 | 3.000 |
| Ngoại hình vợt (6) | Vợt Gạch bông; Vợt Đèn lồng; Vợt Lá dừa; Vợt Gương bạc; Vợt Sóng điện; Vợt Dải ngân hà | 250 | 700 | 2.100 |
| Giày (4) | Giày Trắng tinh; Giày Đế neon; Giày Gạch bông; Giày Mây trắng | 200 | 600 | 1.800 |
| Vệt bóng và hiệu ứng đập bóng (4) | Vệt Sao băng; Vệt Lửa; Vệt Pháo hoa; Chữ "Pock!" cỡ lớn khi đánh trúng | 200 | 600 | 1.800 |
| Ăn mừng, giao bóng, intro (4) | Ăn mừng Xoay vợt; Ăn mừng Nhảy cẫng; Giao bóng Tung cao; Intro Bước ra sân | 150 | 450 | 1.350 |
| Món lẻ (4) | Mũ lưỡi trai; Kính thể thao; Băng đô sọc; Mũ bucket | 120 | 350 | 1.050 |
| Gói sticker (2) | Sticker Biểu cảm 6 nhân vật; Sticker Câu cửa miệng sân pickleball | 80 | 250 | 750 |

**Đồ đặc biệt.** Vĩnh viễn ngay, không có hạn:

- **Đồ mặc định:** Vợt gỗ Classic, bộ đồ cơ bản của 6 nhân vật, 5 màu lẻ (Đỏ, Cam, Vàng, Trắng, Đen) và 4 bộ màu (Pastel, Phối khối, Câu lạc bộ, Sân cổ điển).
- **Đồ thưởng:** Vợt vàng, bộ màu thành tựu, món chuỗi 7 ngày, đồ Pickle Pass, thưởng hạng mùa, quà tân thủ và quà đền bù. Đồ thưởng là mẫu riêng, không bán, nên vẫn giữ giá trị khoe.
- **Màu lẻ mua thêm:** mua một lần là vĩnh viễn, 150 Sao mỗi màu (Xanh lá, Ngọc, Xanh dương, Xanh navy, Kem); Tím và Hồng 250 Sao.
- **Đổi tên:** 500 Sao, một lần.

**Đồ theo mùa lễ hội** (Tết, Trung thu, Hè, Halloween): 2 đến 3 món mỗi mùa, giá cao hơn khoảng 50%, chỉ thuê và mua đứt được trong mùa. Ví dụ Bộ Áo dài Tết: 525 / 1.500 / 4.500. Hết mùa, ai đã sở hữu thì giữ; tiến độ thuê dở được giữ tới lần món đó bán lại.

### 5.4b. Sở hữu vĩnh viễn: thuê dần thành của mình

- **Mua đứt:** mỗi món bán có giá mua đứt bằng 3 lần giá 30 ngày.
- **Tiền thuê trừ vào giá mua đứt:** Sao thực trả để thuê hoặc gia hạn một món được cộng dồn. Khi tổng đủ giá mua đứt, món tự thành vĩnh viễn. Muốn sở hữu sớm thì chỉ trả phần còn thiếu.
- **Ví dụ:** thuê Bộ Neon đêm 30 ngày ba lần (3 × 1.000 Sao) là sở hữu luôn. Đã thuê một tháng rồi muốn mua đứt thì trả thêm 2.000.
- **Tiến độ không mất:** món hết hạn vẫn giữ số Sao đã trả, thẻ món ghi "Còn 1.400 Sao nữa là của bạn".

### 5.4c. Giữ giá trị Sao và không làm người chơi nản

Chống lạm phát Sao:

- Mỗi nguồn Sao có trần ngày, tuần hoặc chỉ một lần (mục 5.3a), nên Sao vào game có giới hạn, dù người chơi chơi bao nhiêu.
- Sao ra khỏi game đều đặn qua thuê và gia hạn, và ra từng khoản lớn qua mua đứt, đồ mùa, đổi tên.
- Mục tiêu: người chơi đều tiêu khoảng 80–90% số Sao kiếm được mỗi tháng. Theo dõi số Sao tồn trung vị; nếu vượt 2 tháng thu nhập thì thêm món mới hoặc đồ mùa, không tăng giá đồ cũ và không cắt Sao thưởng đã công bố.
- Người chơi càng sở hữu nhiều đồ thì càng ít thuê, nên mỗi mùa thêm 6 đến 8 món mới để Sao luôn có chỗ tiêu.
- Không đổi Sao giữa người chơi, không bán lại đồ lấy Sao.

Không làm người chơi nản:

- Có món đầu tiên ngay ngày đầu (khoảng 200 Sao, mục 5.3a).
- Thua vẫn có Sao; thưởng thắng đầu ngày giúp người ít thời gian.
- Người chơi nhẹ (khoảng 2.400 Sao mỗi tháng) sở hữu bộ trang phục đầu tiên sau khoảng 6 tuần; người chơi đều sở hữu khoảng 2 món lớn mỗi tháng mà vẫn còn Sao thuê đồ để thử.
- Tiến độ sở hữu không bao giờ mất; hết hạn chỉ tháo đồ, không phạt gì thêm.
- Không có ưu đãi đếm ngược gây áp lực, trừ đồ mùa lễ hội có lịch báo trước.
- Mô phỏng kinh tế ở ngày 3–5 kiểm lại các mốc này; beta kín đo thêm tỷ lệ người sở hữu vĩnh viễn ít nhất 1 món trong 30 ngày đầu.

### 5.5. Gia hạn và khi hết hạn

- **Thời gian tính theo lịch thật**, kể cả những ngày không chơi.
- **Gia hạn cộng dồn:** hạn mới bằng hạn cũ (hoặc hôm nay nếu đã hết hạn) cộng thời lượng vừa mua, tối đa 60 ngày tính từ hôm nay.
- **Giảm 10% khi gia hạn đúng lúc:** trong 3 ngày cuối trước khi hết hạn, hoặc trong 7 ngày sau khi đã hết hạn.
- **Khi hết hạn:** món đồ tự tháo ra, nhân vật mặc lại đồ dự phòng mà người chơi đã chọn (đồ vĩnh viễn hoặc đồ mặc định). Món đồ vẫn nằm trong tủ, hiện màu xám kèm nút Gia hạn.
- Đồ đang thuê không bị tháo giữa trận; nếu hết hạn khi đang đấu, nó được tháo sau trận.

### 5.6. Hiển thị hạn và nhắc gia hạn

- **Nhãn trên từng món:** "Vĩnh viễn", "Còn 12 ngày", "Còn 2 ngày" (màu vàng khi còn từ 3 ngày trở xuống), "Đã hết hạn" (xám).
- **Tủ đồ có bộ lọc "Sắp hết hạn"** và nút gia hạn nhanh nhiều món cùng lúc.
- **Nhắc trong game:** khi mở game, gộp các món sắp hết hạn vào một thông báo, 3 ngày trước và đúng ngày hết hạn, mỗi món một lần.
- **Màn kết quả trận** nói người chơi còn thiếu bao nhiêu Sao để gia hạn món đang mặc sắp hết hạn.
- **Thông báo đẩy** (khi có app Capacitor): tối đa một thông báo mỗi ngày về hạn đồ, tắt được trong Cài đặt.
- Không dùng đếm ngược nhấp nháy hay lời nhắc gây áp lực. Mục tiêu là người chơi muốn chơi để giữ đồ, không phải thấy bị ép.

### 5.7. Chống cày Sao gian lận

1. **Sao chỉ đến từ máy chủ:** trận người với người có Sao chạy trong phòng Colyseus. Trận với máy chạy ngay trên máy người chơi như v77, để mượt và đỡ tốn máy chủ; máy khách gửi nhật ký trận (thời lượng, số pha bóng, thời điểm từng cú) lên Edge Function kiểm tra, và Sao từ trận với máy có trần riêng mỗi ngày. Máy chủ trận gửi kết quả cho Supabase bằng khóa riêng; máy khách không tự báo kết quả được. PIK! v77 đang cộng Sao ngay trên máy, nên phải chuyển việc cộng Sao lên máy chủ trước khi mở trận online có Sao.
2. **Trần theo ngày và theo tuần** như bảng 5.3, tính theo tài khoản.
3. **Trận phải đủ điều kiện:** tối thiểu 60 giây và 8 pha bóng, người chơi có đánh bóng thật. Trận bỏ ngang, đứng im hoặc cố tình thua nhanh cho 0 Sao.
4. **Không tự chọn đối thủ khi có thưởng:** phòng qua link cho 0 Sao. Trong xếp hạng, cùng một cặp đấu quá 3 trận một ngày thì từ trận thứ 4 cho 0 Sao.
5. **Chặn tài khoản phụ:** tài khoản khách chỉ nhận Sao từ AI; xếp hạng cần tài khoản đã xác minh email và đã chơi ít nhất 10 trận. Vì Sao không chuyển được, tài khoản phụ không giúp tài khoản chính. Tài khoản khách dùng đăng nhập ẩn danh của Supabase để chơi ngay; khi cần xếp hạng thì gắn email hoặc Google vào đúng tài khoản đó, giữ nguyên Sao và đồ.
6. **Sổ cái Sao (`star_ledger`)** ghi mọi biến động với khóa chống ghi trùng theo `match_id`. Cảnh báo khi một tài khoản chạm trần nhiều ngày liền kèm tỉ lệ thắng bất thường hoặc nhịp vuốt quá đều như máy.

### 5.8. Pickle Pass miễn phí

- Mỗi mùa 30 ngày, 30 bậc, một nhánh duy nhất miễn phí cho mọi người.
- XP Pass đến từ trận đấu và nhiệm vụ, có trần ngày riêng. Người chơi đều hoàn thành Pass trong khoảng 3 tuần.
- Phần thưởng: khoảng 10 món đồ vĩnh viễn theo chủ đề mùa, danh hiệu, và 5 bậc Sao (tổng 500).
- Pass không có nhánh mở bằng Sao, để đồ Pass chỉ có được bằng cách chơi. Nếu sau này cần thêm chỗ tiêu Sao, có thể thêm nhánh đó, kèm quyết định đồ của nhánh là có hạn hay vĩnh viễn.

### 5.9. Cấu trúc cửa hàng

Cửa hàng có 3 tab, đều có thử đồ 3D xoay 360° và chọn thời hạn 7 hoặc 30 ngày trước khi mua:

1. **Thời trang:** trang phục, giày, phụ kiện, ngoại hình vợt.
2. **Hiệu ứng và biểu cảm:** vệt bóng, hiệu ứng đập bóng, động tác ăn mừng, sticker.
3. **Hôm nay:** 4–6 món xoay vòng mỗi 24 giờ, giảm 20%.

### 5.10. Công bằng

- Không có tiền thật nên không có nạp để thắng.
- Đồ thời trang bán theo thời hạn. Đồ tăng chỉ số của PIK! v77 (vĩnh viễn, tối đa +10%) chỉ có tác dụng khi đấu với máy; mọi trận online có Sao bắt buộc Đấu công bằng.
- Chỉ số chỉ dời trong biên độ ±10% của mục 3.2, nên người cày nhiều cũng không mạnh hơn người mới.
- Ghép trận theo MMR thuần; không cần Gear Score, vì trận online có Sao luôn ở chế độ Đấu công bằng.

## 6. Kiến trúc kỹ thuật web-first 3D

Dự án đi dần từ PIK! v77 (một file index.html) sang monorepo TypeScript: tách vật lý và luật ra module có test trước, rồi mới làm máy chủ. Lợi thế vẫn giữ nguyên: không cần Unity, sửa code thấy ngay trên trình duyệt nhờ Vite HMR, test trên điện thoại bằng link hoặc mã QR, và code là văn bản thuần nên AI làm việc dễ. Điểm thay đổi lớn nhất: máy chủ trận Colyseus có mặt từ trận xếp hạng có Sao đầu tiên và là bên quyết định kết quả.

### 6.1. Công nghệ

| Lớp hệ thống | Công nghệ | Ghi chú |
| :-- | :-- | :-- |
| **3D Engine** | Three.js + TypeScript + Vite | WebGL2, mục tiêu 60 FPS trên máy tầm trung. |
| **Giao diện** | React + Tailwind CSS phủ lên canvas 3D | Cửa hàng 3 tab, tủ đồ có nhãn hạn, Pickle Pass, HUD. |
| **Vật lý và luật** | Code riêng trong `packages/shared`, bước thời gian cố định | Dùng chung cho máy khách và máy chủ. Không giả định kết quả giống hệt nhau: `Math.sin`, `Math.pow` có thể lệch nhỏ giữa các trình duyệt, nên máy khách chỉ dự đoán và máy chủ chốt. |
| **Máy chủ trận** | Colyseus (TypeScript) trên Fly.io hoặc Railway, khi làm xếp hạng (ngày 3–5) | Chạy mọi trận online và mọi trận có thưởng, kể cả trận với AI và bot. |
| **Meta Backend** | Supabase (PostgreSQL, Auth, Edge Functions, Storage, pg\_cron) | Đăng nhập, Sao, tủ đồ có hạn, cửa hàng, xếp hạng, nhiệm vụ, Pass. Supabase Realtime không dùng để đồng bộ trận. |
| **Âm thanh** | Web Audio API + Howler.js | Tiếng "Pock!" tổng hợp, không trễ trên iOS Safari. |
| **App di động** | Capacitor (iOS, Android) + PWA | Plugin Haptics và thông báo đẩy. Không có IAP và AdMob. |

### 6.2. Đồng bộ trận theo sự kiện cú đánh

Sau mỗi cú đánh, quỹ đạo bóng được xác định bởi điểm xuất phát, vận tốc và xoáy. Vì vậy máy chủ chỉ cần gửi một sự kiện cho mỗi cú đánh thay vì trạng thái bóng 60 lần mỗi giây. Cách này chịu được độ trễ 100–200ms và tốn rất ít băng thông.

*Diagram: Máy chủ chốt mọi pha bóng, máy khách chỉ dự đoán (đồng bộ trận · 3 thành phần)*

Mỗi cú đánh chỉ là một tin nhắn nhỏ, nên độ trễ 100–200ms vẫn chơi được; Supabase chỉ nhận kết quả từ máy chủ trận.

1. **Máy khách A đánh bóng:** phát hoạt ảnh và tiếng "Pock!" ngay, gửi sự kiện `Hit` gồm thời điểm theo đồng hồ đã đồng bộ, loại cú, hướng, lực, độ canh nhịp và vị trí người chơi.
2. **Máy chủ kiểm tra:** lùi lại đúng thời điểm đó (tối đa khoảng 200ms), xem bóng có trong tầm vợt không, xét luật 2 nảy và Kitchen Fault, rồi tính quỹ đạo bằng `packages/shared`.
3. **Máy chủ phát `BallLaunched`** gồm thời điểm bắt đầu, điểm xuất phát, vận tốc và xoáy. Mọi máy khách tự mô phỏng quỹ đạo từ đó để vẽ.
4. **Vị trí người chơi** được gửi 10–15 lần mỗi giây và nội suy trên máy khác.
5. **Máy chủ chốt điểm:** tự mô phỏng để xét bóng nảy, ra ngoài, chạm lưới, rồi gửi `PointResult`. Máy khách nào lệch thì chỉnh nhẹ theo máy chủ.
6. **Hết trận:** máy chủ gọi `record-match-result` trên Supabase bằng khóa riêng để ghi kết quả, Sao, MMR và tiến độ nhiệm vụ.

### 6.3. Chiến lược asset 3D cho trình duyệt

- **Định dạng:** glTF/GLB nén Draco, tổng dung lượng tải lần đầu dưới 25 MB.
- **Nhân vật và trang phục modular:** dùng 6 nhân vật anime có sẵn trong PIK! v77 (VRM/Tripo, có mocap); trang phục, phụ kiện và vợt tạo bằng Meshy hoặc Tripo3D rồi chỉnh nhẹ trong Blender.
- **Cửa hàng cần nhiều đồ thời trang:** khoảng 30 món lúc mở cửa hàng và 8–10 món mới mỗi mùa. Biến thể màu và họa tiết từ cùng một model giúp giữ số lượng mà không tăng dung lượng.
- **Icon, banner, huy hiệu hạng:** Antigravity sinh ảnh theo một phong cách thống nhất.
- **Tối ưu WebGL:** `devicePixelRatio` tối đa 2.0, dưới 60 draw call, InstancedMesh cho khán đài và hàng rào, ShadowMap 1024 hoặc bóng blob trên máy yếu, tải chậm sân thứ hai.

### 6.4. Cơ sở dữ liệu Supabase

Máy khách chỉ được đọc dữ liệu của chính mình qua RLS. Mọi thao tác cộng trừ Sao, mua đồ, chấm điểm đi qua Edge Function hoặc máy chủ trận. Mỗi lần cộng trừ Sao chạy trong một hàm SQL duy nhất (khóa dòng của người chơi, ghi sổ cái cùng lúc), để không ghi đúp hay lệch số dư.

| Bảng | Dữ liệu chính | Quyền |
| :-- | :-- | :-- |
| `profiles` | `id`, `display_name`, `level`, `xp`, `mmr`, `rank_tier`, `stars`, `stars_from_matches_today`, `stars_day`, `is_guest`, `email_verified`, `matches_played` | Người chơi đọc; chỉ Edge Function sửa Sao, hạng, cấp. |
| `character_builds` | `user_id`, `avatar_json`, `playstyle`, `paddle_model`, `stat_shift_json`, `equipped_json`, `fallback_equipped_json` | Đổi qua RPC kiểm tra quyền sở hữu và hạn đồ. |
| `shop_catalog` | `item_id`, `category`, `rarity`, `price_7d`, `price_30d`, `season_id`, `is_limited`, `is_active` | Ai cũng đọc; chỉ admin sửa. Không có cột chỉ số. |
| `reward_catalog` | `item_id`, `category`, `source_hint` (pass, season, achievement, starter, event) | Ai cũng đọc. Đồ thưởng tách khỏi đồ bán. |
| `shop_rotation` | `date`, `item_ids`, `discount_pct` | Ai cũng đọc. |
| `inventory_items` | `id`, `user_id`, `item_id`, `source` (purchase, buyout, reward, gift, starter, default), `acquired_at`, `expires_at` (trống = vĩnh viễn), `rent_paid` (Sao đã trả cho món, tính vào giá mua đứt), `last_renewed_at`, `reminded_at` | Người chơi đọc đồ của mình. Ràng buộc: `source = purchase` thì bắt buộc có `expires_at`; khi `rent_paid` đủ giá mua đứt thì đổi thành `source = buyout` và `expires_at` trống; nguồn khác thì `expires_at` trống. Mỗi người một dòng cho mỗi món. |
| `matches` | `id`, `mode`, `room_id`, `winner_team`, `score_json`, `duration_sec`, `rally_count`, `stars_eligible`, `created_at` | Chỉ máy chủ trận ghi. |
| `match_participants` | `match_id`, `user_id`, `team`, `is_bot`, `stars_awarded`, `mmr_delta` | Người chơi đọc trận của mình. |
| `quest_progress` | `user_id`, `quest_id`, `progress`, `claimed`, `reset_date` | Người chơi đọc; Edge Function cộng tiến độ. |
| `pass_progress` | `user_id`, `season_id`, `pass_xp`, `pass_xp_today`, `claimed_tiers` | Người chơi đọc; Edge Function xác nhận nhận thưởng. |
| `star_ledger` | `id`, `user_id`, `delta`, `reason` (match, quest, pass, season, purchase, renew, admin), `ref_id`, `balance_after`, `idempotency_key`, `created_at` | Chỉ máy chủ đọc, phục vụ truy vết cày Sao. |

Món đồ còn hiệu lực khi `expires_at` trống hoặc còn sau thời điểm hiện tại. Kiểm tra này chạy mỗi lần đọc và mỗi lần vào trận, nên không phụ thuộc vào việc tác vụ hẹn giờ chạy đúng lúc.

### 6.5. Edge Functions

1. `record-match-result`: chỉ máy chủ trận gọi được. Kiểm tra điều kiện trận, tính Sao theo trần ngày và luật cặp đấu lặp lại, cập nhật MMR, nhiệm vụ, XP Pass trong một giao dịch; chống ghi trùng theo `match_id`.
2. `purchase-item`: lấy giá 7 ngày, 30 ngày hoặc mua đứt từ `shop_catalog`, áp giảm giá xoay vòng hoặc giảm 10% khi gia hạn đúng lúc, trừ Sao nguyên tử, tạo hoặc cộng dồn `expires_at` (tối đa 60 ngày), cộng Sao thực trả vào `rent_paid`; đủ giá mua đứt thì xóa `expires_at` (vĩnh viễn), ghi `star_ledger`.
3. `claim-reward`: nhận thưởng nhiệm vụ, Pass, hạng mùa, quà tân thủ; cấp đồ vĩnh viễn và đổi món đang thuê thành vĩnh viễn nếu trùng; chống nhận đúp.
4. `equip-loadout`: kiểm tra sở hữu và hạn trước khi mặc đồ, lưu bộ đồ dự phòng.
5. `expiry-sweep` (pg\_cron hằng ngày): tháo đồ hết hạn, lập danh sách nhắc gia hạn, gửi thông báo đẩy khi có app.
6. `get-match-ticket`: cấp vé có chữ ký (người chơi, MMR, chế độ, có được nhận Sao không) để vào phòng Colyseus.

## 7. UI/UX, camera và âm thanh

**Nhắc:** mọi giao diện phải có bản thiết kế hình ảnh làm bằng Gemini, được Trung duyệt, trước khi bắt đầu code.

- **Camera:** sau lưng nhân vật, hơi chếch từ trên xuống, tự zoom nhẹ và hạ góc khi người chơi tiến vào vạch Kitchen.
- **Màn hình dọc và ngang:** người chơi xoay điện thoại lúc nào cũng được, kể cả giữa trận; camera, nút bấm và giao diện tự đổi chỗ mà không tải lại trận. Màn dọc dùng góc camera rộng hơn để thấy đủ hai biên sân.
- **Phản hồi thị giác:** vòng tròn điểm rơi đổi màu theo độ xoáy và độ cao bóng; vạch Kitchen phát sáng mờ khi chân nhân vật quá sát lúc chưa được volley; hướng dẫn vuốt hiện trong 3 trận đầu.
- **Âm thanh:** tiếng "Pop / Pock" khác nhau giữa Dink, Drive và cú trúng Sweet Spot; tiếng giày rít trên sân cứng; khán giả reo lớn dần theo độ dài pha đôi công.
- **Bù rung trên iPhone:** Safari trên iPhone không chạy lệnh rung, nên nút Rung khi đánh của v77 không có tác dụng ở đó. Cú "Chuẩn!" thêm khựng hình 25–35ms và lóe sáng mặt vợt, đi cùng tiếng "Pock!". Rung thật chỉ có khi đóng gói bằng Capacitor.
- **Hiển thị hạn đồ:** như mục 5.6, nhãn hạn luôn nằm cùng một góc thẻ đồ ở cửa hàng, tủ đồ và màn thay đồ.
- **Bảng chỉnh cảm giác (Debug Tuner):** ẩn trong bản dev, kéo thanh trượt để chỉnh tốc độ bóng, độ nảy, Sweet Spot, độ nhạy vuốt và góc camera ngay trên trình duyệt.
- **Màn chọn nhân vật:** ảnh vẽ toàn thân lớn của nhân vật đang chọn, dải ảnh nhỏ các nhân vật bên dưới; game nhớ nhân vật quen dùng để bấm Tiếp tục ngay; đổi màu đồ ngay tại màn này, dùng lại phần chọn màu của Tủ đồ. Tên chỉ hỏi một lần, lúc mới chơi hoặc trong Tài khoản.

## 8. Mô hình vận hành 1 người + 3 trợ lý AI

Một AI viết code tính năng, hai AI còn lại viết test và review. Ba nhánh song song nghe nhanh hơn, nhưng nút thắt thật là Trung phải duyệt gấp ba lượng code, và mỗi lần sửa `packages/shared` thì cả ba nhánh vỡ cùng lúc.

### 8.1. Phân vai

| Vai trò | Làm gì | Không làm gì |
| :-- | :-- | :-- |
| **Trung (Game Director)** | Chốt thiết kế, duyệt kết quả kiểm máy và PR. Tổ chức kiểm thực tế sau khi hoàn tất toàn bộ tính năng. | Không cần thử điện thoại từng PR. |
| **Claude Code (làm chính)** | Viết toàn bộ code tính năng: gameplay Three.js, vật lý và luật, AI, máy chủ Colyseus, Supabase, giao diện React. Mỗi lúc một nhánh, PR nhỏ. | Tự merge. |
| **Codex (test và review logic)** | Viết test trước cho luật, vật lý, kinh tế Sao, Edge Functions; viết mô phỏng khoảng 1.000 trận và mô phỏng kinh tế; review PR về đúng sai và bảo mật; dựng CI. | Viết code tính năng. |
| **Antigravity (test trình duyệt, UI và art 2D)** | Chơi thử tự động trên trình duyệt, chụp màn hình, báo lỗi hiển thị; review PR về giao diện; viết spec từng tính năng; sinh icon, banner, huy hiệu. | Viết code tính năng. |

### 8.2. Quy trình mỗi tính năng

1. Trung cùng Antigravity chốt spec ngắn trong `docs/`, kèm tiêu chí chấp nhận.
2. Codex viết test từ tiêu chí đó (đỏ trước).
3. Claude Code viết code đến khi test xanh, mở PR.
4. CI chạy kiểm thử liên quan và một nhóm trận ngắn có thể lặp lại. Dành đợt mô phỏng cân bằng khoảng 1.000 trận cho bản tích hợp đầy đủ.
5. Codex rà soát logic, Antigravity chạy kiểm thử tự động trên trình duyệt và đối chiếu giao diện.
6. Trung duyệt kết quả và quyết định gộp PR. Kiểm thử thực địa được gom ở cuối dự án.

> **Quy tắc:**
>
> 1. Mọi thay đổi trong `packages/shared` đi bằng một PR riêng, nhỏ, merge trước các PR dùng nó.
> 2. Mỗi PR dưới khoảng 400 dòng thay đổi, mô tả bằng tiếng Việt "trước / sau" để Trung duyệt nhanh.
> 3. `AGENTS.md` và `CLAUDE.md` ở gốc repo ghi luật chung; dữ liệu cân bằng (giá, trần Sao, chỉ số) nằm trong config hoặc bảng Supabase, không nằm trong code.
> 4. Kinh tế Sao có bộ test riêng: không cách nào vượt trần ngày, không có đồ mua nào thiếu `expires_at` trừ đồ đã mua đứt hoặc thuê đủ, không nhận thưởng đúp.
> 5. Không code giao diện nào khi chưa có bản thiết kế hình ảnh làm bằng Gemini được Trung duyệt.

## 9. Hoàn thiện toàn bộ tính năng trước khi kiểm thử thực tế

Mục tiêu 7 ngày là bản tích hợp đủ phạm vi ra mắt tại mục 1.1, gồm cả 2v2, cửa hàng, Pass và bản thử iOS/Android. Các tính năng đã xếp sau ra mắt vẫn giữ nguyên. Thời điểm hoàn thành thực tế quyết định khi bắt đầu thử ngoài đời. Nếu trễ, dời lịch thử và phát hành. Không mở beta giữa chừng.

### 9.1. Kiểm bằng máy trong quá trình phát triển

| Ngày | Mục tiêu tích hợp | Kiểm trên máy |
|---|---|---|
| 1 | Chốt quy tắc thưởng, giữ v.77 làm chuẩn, tách lõi luật và vật lý. Kiểm tra sớm môi trường máy chủ, Android, macOS và công cụ ký bản iOS. | So kết quả cùng đầu vào, kiểm điểm, giao bóng, bếp, hai nảy, AI, camera và các chế độ cũ. Thử dựng ứng dụng mẫu để phát hiện thiếu công cụ. |
| 2 | Tài khoản, chuyển hồ sơ, ví Sao, sổ cái, quyền sở hữu và lưu kết quả. | Dùng hồ sơ mẫu kiểm khôi phục, giao dịch đồng thời, nhận trùng và trần ngày. |
| 3 | Colyseus 1v1, ghép trận, bot, MMR và mùa hạng. | Hai máy khách tự động, trễ khứ hồi 150 ms, mất mạng và vào lại. Đối chiếu điểm, Sao và hạng. |
| 4 | Cửa hàng 3 tab khoảng 30 món, thuê, gia hạn, mua đứt, quà, nhiệm vụ, Pass, 4 phong cách và 3 mẫu vợt. | Giả lập 30–90 ngày thu chi, kiểm hạn đồ và chỉ số công bằng. |
| 5 | Đánh đôi 2v2, ghép đội qua link, bot lấp chỗ và ping. | Bốn máy khách, đổi giao, mất kết nối, thay người bằng bot và đồng bộ kết quả. |
| 6 | Tích hợp web PWA và bản thử Capacitor Android/iOS, rung, nhắc hạn, tối ưu tải. | Kiểm bản dựng, bộ nhớ, giao diện ngang dọc và trình giả lập. Khởi chạy đợt 1.000 trận khi đủ tính năng. |
| 7 | Hoàn tất hồi quy, sửa lỗi, chạy lại nhóm bị ảnh hưởng và lập báo cáo từng hạng mục. | Đối chiếu số trận thực chạy, kết quả kiểm máy và bản dựng từng nền tảng. Ghi rõ phần đạt, lỗi còn mở và phần chưa kiểm được. |

**Quyết định cuối ngày 7.** Đây là mục tiêu rất gấp với phạm vi hiện tại. Nếu thiếu tính năng, thiếu bản dựng hoặc còn lỗi nghiêm trọng, bàn giao phần đã làm cùng danh sách tồn đọng và ước tính bổ sung. Giữ v.77 trên trang chính thức. Chỉ chuyển sang kiểm thực tế khi đủ điều kiện, kể cả khi phải dời lịch.

Các mốc giữa kỳ chỉ dựa vào kiểm máy. Sửa lỗi và chạy lại phần liên quan, không cần người chơi hoặc điện thoại thật để duyệt từng bước. Giữ môi trường thử tách biệt với ví, hạng và hồ sơ chính thức.

### 9.2. Khoảng 1.000 trận mô phỏng cân bằng cho toàn bản

Đề xuất chia đều 4 độ khó × 2 thể thức đơn/đôi × 2 luật Chuẩn/Nhanh × 60 trận = 960 trận. Dùng 40 trận còn lại để kiểm tra tình huống đặc biệt như tỷ số sát nút, tranh bóng giữa sân, chuỗi Dink và đối đầu giữa các phong cách. Tổng 1.000 trận, không nhân lên theo PR, nhân vật hay nền tảng.

- Luân phiên người giao trước, bên sân, nhân vật, vợt và mức sai lệch thời điểm đánh. Dùng cùng bộ đầu vào khi so sánh hai phiên bản. Lưu mã tái hiện cho từng trận lỗi.
- Báo cáo riêng 960 trận thường và 40 trận đặc biệt. Ghi tỷ lệ thắng theo bên giao, thời lượng, độ dài pha, loại cú theo vị trí, lỗi bếp, bóng hỏng, sai điểm và trận không kết thúc. Có thể chạy lại nhóm bị ảnh hưởng sau khi sửa.
- Không dùng kết quả bot đấu bot để suy ra độ vui, tỷ lệ người mới thắng hay khả năng giữ chân. Mẫu này giúp tìm lệch lớn. Các kiểm thử luật, giao dịch và giao diện dùng tình huống ngắn riêng.

### 9.3. Điều kiện chuyển sang thử thực tế

Hoàn tất toàn bộ tính năng của bản ra mắt và bản dựng thử trên các nền tảng mục tiêu. Các luồng chính chạy xuyên suốt, các lỗi nghiêm trọng về điểm, mất dữ liệu, trừ hoặc cộng Sao sai và sập trận đã được xử lý. Có báo cáo kiểm máy, danh sách giới hạn còn lại và cách khôi phục. Nếu chưa đủ thì tiếp tục hoàn thiện.

### 9.4. Kiểm thực tế sau khi hoàn tất, trước khi phát hành

1. Thử nội bộ trên Android và iPhone thật. Dùng ít nhất hai máy tầm trung để đo mốc 50 FPS, hướng tới 60 FPS. Kiểm cảm ứng đa điểm, rung, âm thanh, nhiệt, pin, xoay màn hình và cài đặt.
2. Mời 10 người, mỗi người chơi ít nhất 3 trận AI. Mục tiêu 6/10 muốn chơi tiếp. Ghi cảm giác đánh, độ dễ dùng và lựa chọn Dink/Drive. Thử 30 trận xếp hạng người thật trên mạng di động, tối đa 1 trận có pha sai để đạt dưới 5%. Thử riêng đánh đôi bốn người, gọi bóng, mất kết nối và vào lại.
3. Sau khi sửa lỗi thực địa, beta kín 50 người. Đo D1 từ 30%, D7 từ 10%, mua đồ từ 30%, gia hạn từ 30% trên lượt đủ thời gian quan sát. Đo riêng trận có bot. Chờ đủ cửa sổ theo dõi trước khi kết luận.
4. Mở rộng web lên 300 người khi beta ổn, theo dõi D7 từ 10%, chờ trung bình dưới 30 giây và lỗi sập game. Sau đó mới quyết định nộp Store. Các ngưỡng là mục tiêu nội bộ.

Lịch thử thực tế và chi phí kéo dài sau 7 ngày cần dự trù riêng. Nếu phải sửa, kiểm máy trước rồi xác nhận lại trên thiết bị bị ảnh hưởng.

## 10. Ngân sách và rủi ro

### 10.1. Ngân sách đợt 7 ngày

Tách chi phí công cụ tính theo tháng, tài nguyên mua mới, máy chủ thử và môi trường dựng iOS khỏi chi phí thử thực tế, Store và quảng bá sau này. Giữ dự toán cũ ở v2.1 để đối chiếu. Chưa có báo giá mới cho đợt 7 ngày.

Sau ra mắt, chi phí chạy máy chủ và Supabase ước khoảng 30–150 USD mỗi tháng tuỳ số người chơi, chưa có nguồn thu bù lại.

### 10.2. Quản trị rủi ro

| Rủi ro | Mức độ | Phòng ngừa |
| :-- | :-- | :-- |
| **Thiếu người chơi để ghép trận** | Cao nhất | Chơi với AI phải vui độc lập; bot lấp chỗ sau 20–30 giây; một hàng chờ chung; ghép theo MMR thuần và nới khoảng dần. |
| **Cảm giác đánh bị cứng** | Cao | Lưu tình huống có thể chạy lại, tách tham số cân bằng để dễ chỉnh sau đợt chơi thật cuối kỳ. |
| **Đồng bộ online lệch, bóng "xuyên vợt"** | Cao | Máy chủ chốt kết quả; đồng bộ theo cú đánh với bù trễ; test với trễ giả lập 150ms trong lúc phát triển, mạng di động thật ở cuối kỳ. |
| **Cày Sao gian lận, sửa biến trong DevTools** | Cao | Sao chỉ từ máy chủ, trần ngày, điều kiện trận, 0 Sao cho phòng link, sổ cái và cảnh báo (mục 5.7). |
| **Đồ có hạn làm người chơi thấy bị mất đồ** | Trung bình | Đồ mặc định đẹp, đủ đồ vĩnh viễn từ phần thưởng, nhắc hạn nhẹ nhàng, giảm 10% khi gia hạn đúng lúc; đo tỉ lệ gia hạn và hỏi ý kiến ở beta. |
| **Độ mượt WebGL và cảm ứng trên iOS Safari, Android tầm trung** | Cao | `pixelRatio` tối đa 2, dưới 60 draw call, `touch-action: none`, giả lập khi phát triển, đo trên điện thoại thật khi hoàn tất toàn bộ. |
| **Trung quá tải vì duyệt code** | Trung bình | Một AI làm chính, PR nhỏ, test viết trước, review bởi hai AI trước khi đến Trung. |
| **Chi phí chạy không có doanh thu** | Trung bình | Giữ quy mô máy chủ nhỏ; theo dõi chi phí mỗi tháng; xem lại mục 11 khi chi phí vượt mức Trung chấp nhận. |
| **Môi trường máy phát triển** | Cần chuẩn bị | Cài Node.js LTS, Git, Supabase CLI và Docker (cho Supabase chạy cục bộ). |

## 11. Hướng kiếm tiền để cân nhắc sau (chưa quyết định)

Phần này không nằm trong lộ trình 7 ngày và chưa được quyết định. Nó chỉ ghi lại các hướng có thể xem xét khi game đã có người chơi ổn định.

- **Quảng cáo thưởng tùy chọn:** xem quảng cáo để nhận thêm một ít Sao, có trần riêng mỗi ngày và không bắt buộc. Cần chạy lại mô phỏng kinh tế vì nó làm tăng nguồn Sao.
- **Gói ủng hộ thuần thẩm mỹ:** ví dụ huy hiệu "Người ủng hộ". Cần quyết định nó có hạn hay vĩnh viễn, và không được bán bất kỳ lợi thế nào trong trận.
- **Tài trợ:** sân, câu lạc bộ hoặc giải Pickleball địa phương đặt sân mang thương hiệu hoặc tài trợ giải đấu trong game.
- **Ràng buộc thanh toán nếu sau này bán bằng tiền thật:** Stripe chưa nhận doanh nghiệp đăng ký tại Việt Nam, nên bản web cần bên trung gian như Paddle, Lemon Squeezy, hoặc VNPay, MoMo. Trong app iOS, hàng ảo phải bán qua IAP của Apple; trên Android thường phải qua Google Play Billing.
