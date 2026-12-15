# Phòng 1v1 qua máy chủ (Colyseus), Ngày 3

Mốc 1: hai máy chơi hết một trận, cùng nhận lượt giao, tỷ số và kết quả do máy chủ quyết định. Mã ở `packages/server`.

## Cách hoạt động (Master Plan 6.2)

- Máy khách chỉ gửi ý định: `move {x, z, t}` (vị trí, khoảng 15 lần mỗi giây), `serve {k, aim}` (giu, tan, bat), `hit {t, kind, aim, rel}` (đã chạm bóng lúc `t` theo đồng hồ máy chủ). Không có tin nhắn nào để máy khách tự báo điểm; tin lạ bị trả về `reject` với lý do `unknown-message`.
- Máy chủ (`src/engine.ts`, lớp `MatchEngine`) giữ đồng hồ trận và lịch sử vị trí 1,5 giây. Khi nhận `hit`, máy chủ lùi về lúc `t` (tối đa 200 ms), xét: đúng lượt chưa, bóng đã sang sân mình chưa, người có đứng trong tầm với 1,6 m không, luật hai lần nảy, lỗi vô lê trong vùng bếp. Hợp lệ thì tính cú bằng lõi chung (`humanShot`) và phát `launch` (vị trí, vận tốc, xoáy, giờ chạm).
- Máy chủ tự mô phỏng đường bay, xét từng lần nảy bằng `callBounce` và quyết điểm bằng `scorePoint` của lõi chung. Một lần nảy kết thúc pha chỉ được chốt sau 200 ms, để cú đánh hợp lệ tới trễ (chạm trước lúc đó) vẫn được tính.
- Sự kiện máy chủ phát cho cả hai máy: `countdown`, `serve`, `launch`, `point`, `pause`, `resume`, `end`. Trạng thái đồng bộ 15 lần mỗi giây (`src/schema.ts`): giai đoạn, tỷ số, bên giao, người chơi, vị trí.
- Chặn gian lận: chạy quá 5 m/s bị kéo lại (`too-fast`), không chạy sang sân đối thủ, báo chạm ở tương lai (`future`) hay quá 200 ms trước (`stale`), đánh quả của chính mình, giao khi không phải lượt, dữ liệu sai kiểu, gửi quá 60 tin mỗi giây. Gửi dữ liệu sai hay chạy quá nhanh hơn 200 lần thì bị mời ra và thua do bỏ trận.
- Luật: đấu hạng dùng luật Nhanh (Master Plan 4.2), tới 11, cách 2. Phòng nhận `rules: 'std'` nếu muốn thử luật Chuẩn. Luật 10 giây giao bóng giữ như game. Mức tính cú hỏng của người chơi là Vừa.

## Rớt mạng và vào lại

- Một máy rớt mạng: trận tạm dừng, đồng hồ đứng yên, máy kia thấy "mất mạng". Máy rớt được giữ chỗ 30 giây (`PIK_RECONNECT_S`).
- Thư viện Colyseus tự nối lại. Tải lại trang cũng vào lại được (trang thử lưu mã vào lại trong tab).
- Vào lại khi đang đánh dở hoặc đang chờ giao: giao lại pha đó với tỷ số cũ. Vào lại lúc đang nghỉ giữa hai điểm: tiếp tục như cũ.
- Quá 30 giây không vào lại, hoặc bấm Rời trận: đối thủ thắng, kết quả ghi `forfeit: true`, lý do "Đối thủ rời trận".

## Chạy thử hai máy

```
npm ci
npm run start:server
```

Máy chủ chạy ở cổng 2567 (đổi bằng `PORT`). Mở `http://<địa chỉ máy chạy server>:2567` trên hai máy cùng mạng Wi-Fi rồi bấm **Vào trận** trên cả hai. Máy thứ hai tự vào cùng phòng. Muốn chắc vào đúng phòng thì nhập mã phòng hiện ở dòng thông báo.

Trang thử (`packages/server/public`) là sân vẽ từ trên xuống, chỉ để kiểm đồng bộ, rớt mạng và vào lại, chưa phải giao diện game:

- Chọn loại cú ở hàng nút; **Tự chạy và tự đánh** (bật sẵn) tự chạy tới chỗ đón, tự đánh đúng lúc và tự giao sau 1 giây. Tắt đi thì chạy bằng phím mũi tên hoặc WASD, hoặc giữ ngón tay trên sân, bấm Space hoặc nút **Đánh** trong khoảng 0,5 giây trước lúc bóng tới.
- **Thử rớt mạng**: cắt kết nối như mất sóng, sau đó tự nối lại sau khoảng một giây (chỉ dùng được khi đã ở phòng hơn 5 giây). Cũng có thể tắt Wi-Fi của một máy hoặc tải lại trang.
- Bảng điểm, lượt giao (dấu •), thông báo điểm và kết quả đều lấy từ máy chủ.

## Kiểm thử

`npm test -w @pik/server` (CI: `.github/workflows/kiem-may-chu.yml`).

- `test/engine.test.mjs`: hai người chơi tự động đánh hết trận với độ trễ 150 ms khứ hồi; hai bên nhận cùng chuỗi sự kiện; chuỗi điểm khớp `scorePoint`; cùng hạt giống thì cùng kết quả; luật 10 giây, luật hai lần nảy, vô lê trong bếp; các kiểu gian lận; cú tới trễ 150 ms vẫn được tính, trễ quá 200 ms thì không; tạm dừng và giao lại; bỏ trận.
- `test/room.test.mjs`: hai máy khách `@colyseus/sdk` qua WebSocket thật, đồng hồ trận tua nhanh 6 lần: đánh hết trận với trễ 150 ms khứ hồi (theo giờ trận) và nhận cùng lượt giao, tỷ số, kết quả; tin nhắn lạ, ý định sai, gửi dồn; phòng chỉ hai người; rớt mạng giữa pha rồi tự vào lại và chơi tới hết trận; vào lại bằng mã từ máy khách mới (như tải lại trang); không vào lại kịp và rời phòng thì thua do bỏ trận.

## Chưa làm trong mốc này

- Game 3D (`site/index.html`) chưa nối vào phòng này; trận 2 máy qua PeerJS của game giữ nguyên. Nối game vào máy chủ là PR sau.
- Ghép trận theo MMR, bot lấp chỗ, ghi kết quả và Sao lên Supabase: PR riêng tiếp theo. Phòng đã có chỗ móc `onResult` với đủ tỷ số, từng điểm, số cú và số lần bị từ chối.
- Chưa có vé vào trận ký bằng máy chủ (get-match-ticket); ai biết địa chỉ cũng vào được phòng. Chưa đưa lên máy chủ nào.
- Đánh đôi chưa có trên máy chủ.

## Biến môi trường

| Biến | Mặc định | Dùng làm gì |
|---|---|---|
| `PORT` | 2567 | Cổng |
| `HOST` | 0.0.0.0 | Địa chỉ nghe |
| `PIK_RECONNECT_S` | 30 | Số giây giữ chỗ cho máy rớt mạng |
| `PIK_SEED` | ngẫu nhiên | Hạt giống trọng tài (để tái hiện trận) |
| `PIK_TIME_SCALE` | 1 | Tua nhanh đồng hồ trận, chỉ dùng khi kiểm thử |
