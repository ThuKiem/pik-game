# Phòng 1v1 qua máy chủ (Colyseus), Ngày 3

Mốc 1: hai máy chơi hết một trận, cùng nhận lượt giao, tỷ số và kết quả do máy chủ quyết định. Mã ở `packages/server`.

Từ v.88, game đánh các trận qua máy chủ (phòng 1v1 thường và trận xếp hạng thử) trên sân 3D: xem mục [Đánh trên sân 3D](#đánh-trên-sân-3d).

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
- Quá 30 giây không vào lại, hoặc bấm Rời phòng khi trận đã bắt đầu: đối thủ thắng, kết quả ghi `forfeit: true`, lý do "Đối thủ rời trận". Người đang mất mạng lúc đối thủ rời phòng, khi vào lại sẽ nhận lại sự kiện `end` với kết quả đó.
- Rời phòng (hoặc rớt mạng mà không vào lại kịp) khi còn đang chờ đối thủ: không có kết quả, không ai thắng; chỗ được trả lại để người khác vào. Trận chỉ bắt đầu khi đủ hai người và cả hai đang kết nối, nên người chờ mà rớt mạng thì trận đợi họ vào lại.
- Trang thử: bấm **Rời phòng**, hoặc máy chủ đóng phòng sau khi hết trận, thì trang về lại màn Vào trận để vào phòng khác.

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
- `test/room.test.mjs`: hai máy khách `@colyseus/sdk` qua WebSocket thật, đồng hồ trận tua nhanh 6 lần: đánh hết trận với trễ 150 ms khứ hồi (theo giờ trận) và nhận cùng lượt giao, tỷ số, kết quả; tin nhắn lạ, ý định sai, gửi dồn; phòng chỉ hai người; rớt mạng giữa pha rồi tự vào lại và chơi tới hết trận; vào lại bằng mã từ máy khách mới (như tải lại trang).
- `test/roi-phong.test.mjs` (`npm run test:roi-phong -w @pik/server`): không vào lại kịp và rời phòng thì thua do bỏ trận; rời phòng lúc đang chờ thì không có kết quả; người chờ rớt mạng thì trận đợi họ, không vào lại thì người sau vào thay; đối thủ rời phòng lúc mình mất mạng thì vào lại nhận kết quả.
- `test/san-3d-game.test.mjs`: chạy chính đoạn lõi và đoạn gắn sân 3D cắt từ `site/index.html` trong vm (đồng hồ trận tua nhanh 6 lần). Hai máy chỉ biết tọa độ của game (mình ở phía gần) đánh hết trận: mỗi bên thấy mình ở phía gần và đối thủ luôn ở phía xa, cú của mình bay sang phía xa, người thắng, tỷ số từng điểm và lượt giao khớp khi lật lại; không có cú hay bước chạy bị từ chối vì sai vị trí. Rớt mạng giữa trận thì bên kia thấy tạm dừng, máy rớt tự vào lại, vẽ lại đúng phía và chơi tiếp tới hết. Rời trận giữa chừng là thua do bỏ trận. Kiểm cả cách game vào trận xếp hạng (chỗ đã giữ, cờ `xh2d`) và việc trận qua máy chủ không cộng sao.
- `test/do-tre-that.mjs` (`npm run test:do-tre -w @pik/server`, khoảng 3–4 phút, không nằm trong `npm test`): ca trễ 150 ms khứ hồi ở tốc độ đồng hồ thật. Yêu cầu 0 cú bị từ chối vì trễ hoặc lệch giờ.

### Vì sao ca trễ có hai bản

Tua nhanh 6 lần thì mọi độ rung thật của bộ hẹn giờ cũng bị nhân 6 khi quy ra giờ trận: bước 16,7 ms của máy chủ thành 100 ms giờ trận, máy khách giả lập gửi `move` 90 tin mỗi giây thật (vượt giới hạn 60 tin, phần dư bị bỏ). Trên máy có bộ hẹn giờ thô như Windows mặc định (khoảng 15,6 ms), bước của máy chủ có lúc 31 ms thật, tức gần 190 ms giờ trận, nên nhiều cú bị từ chối `stale`, `too-fast`. Đó là do tua nhanh, không phải lỗi đồng bộ: cùng các trận đó chạy ở đồng hồ thật, kể cả khi giả lập bộ hẹn giờ 15,6 ms, không có cú nào bị từ chối và tin `hit` tới máy chủ trễ nhiều nhất khoảng 125 ms (máy chủ nhận tới 200 ms). Bản tua nhanh giữ trong `npm test` để CI chạy nhanh; kết luận về độ trễ lấy theo `test:do-tre`.

## Đánh trên sân 3D

Đoạn `TRẬN MÁY CHỦ` trong `site/index.html` (ngay sau đoạn `XẾP HẠNG THỬ`) nối sân 3D của game vào phòng `pik_1v1` và phòng xếp hạng `pik_hang_1v1`. Máy chủ vẫn là trọng tài: bóng của đối thủ, điểm, lượt giao, tạm dừng và hết trận chỉ lấy từ máy chủ; game chỉ gửi `move`, `serve`, `hit`.

Vào trận:

- Màn **Xếp hạng** (chỉ có khi link có `xhlocal`, xem [xep-hang.md](xep-hang.md)) có thêm nút **Phòng 1v1 thường**: không cần đăng nhập, không tính MMR. Game vào `pik_1v1` (`joinOrCreate`, luật Nhanh), người thứ hai bấm cùng nút thì vào cùng phòng.
- Trận xếp hạng thử: được ghép thì game vào phòng bằng chỗ đã giữ (`consumeSeatReservation`) và đánh trên sân 3D. Trang trận vẽ từ trên xuống trong khung chỉ còn khi link có `xh2d` (để so sánh hoặc quay lui).
- Bản chính thức (`pik-game.pages.dev`) không có nút nào trong số này, như trước.

Trong trận:

- Mình luôn đứng ở phía gần màn hình. Người ở phía 1 của máy chủ (z < 0) thấy sân lật 180 độ (x → −x, z → −z), như trận 2 máy cũ.
- Cú của mình: game tính và vẽ bóng bay ngay như trận thường, đồng thời gửi `hit` với giờ chạm theo đồng hồ máy chủ. Khi máy chủ phát `launch`, bóng trên màn hình được kéo dần về quỹ đạo của máy chủ. Máy chủ từ chối thì bóng quay về theo máy chủ.
- Cú của đối thủ: vẽ theo `launch` của máy chủ; nhân vật đối thủ đứng đúng chỗ máy chủ báo (trễ 0,12 s để chạy mượt) và vung vợt lúc có `launch`.
- Điểm, lượt giao, tỷ số, hết trận lấy từ `point`, `serve`, `end`. Rớt mạng: hiện dòng "mất mạng" và đứng yên; vào lại thì vẽ lại sân từ `welcome` (`lastServe`, `lastLaunch`).
- Trận qua máy chủ không cộng sao, không tính thử thách ngày và không vào thống kê thắng trận thường (`S8.kind = 'rank'`). Màn kết quả ghi "Phòng 1v1" hoặc "Xếp hạng thử"; trận xếp hạng hiện MMR khi máy chủ gửi `rating`.
- Rời trận giữa chừng (menu tạm dừng hay nút thoát, đều phải bấm hai lần như trận thường) là thua do bỏ trận.
- Vòng lặp game chặn mỗi khung ở 0,05 s. Trong trận máy chủ, thời gian thật của khung được chia thành vài bước nhỏ (tối đa 0,25 s) để giờ game theo kịp đồng hồ máy chủ trên máy yếu.

Giao diện của lõi (`svxCore(room, {clockMs, on})`, không dùng THREE hay DOM, kiểm thử chạy thẳng trong Node):

| Thành phần | Ý nghĩa |
|---|---|
| `side`, `f` | Phía của mình trên máy chủ (0 hoặc 1) và hệ số đổi tọa độ (1 hoặc −1) |
| `now()`, `synced()` | Giờ trận theo đồng hồ máy chủ (ước lượng bằng `ping`/`pong`) và đã có ước lượng chưa |
| `phase`, `score`, `server`, `target`, `rules` | Trạng thái trận, tỷ số và bên giao theo phía của mình (0 là mình) |
| `serveEv`, `launch`, `tr`, `ballAt(t)` | Lượt giao gần nhất, cú đánh gần nhất và quỹ đạo bóng, đã đổi sang tọa độ của mình |
| `oppAt(t)`, `opp` | Vị trí đối thủ lúc `t` (nội suy từ trạng thái máy chủ), tên, có phải máy không, còn kết nối không |
| `move(x, z)`, `serve(k, aim)`, `hit(t, kind, aim, rel)` | Gửi lên máy chủ, tọa độ của mình được đổi lại sang tọa độ máy chủ. Trả `false` khi đã rời phòng hay hết trận |
| `leave(consented)` | Rời phòng |
| `on.{welcome, countdown, serve, launch, point, pause, resume, end, reject, rating, cancel, drop, reconnect, leave}` | Sự kiện đã đổi sang tọa độ và phía của mình |

Thử bằng trình duyệt không người (chỉ với máy chủ ở `localhost` hoặc `127.0.0.1`): mở `site/index.html` với đuôi `#svxtest=localhost:2567&svxauto&svxname=An` ở hai tab. `svxtest` vào thẳng phòng 1v1, `svxauto` cho nhân vật của mình tự chơi.

## Chưa làm trong mốc này

- Trận 2 máy qua PeerJS của game giữ nguyên.
- Ghép trận theo MMR, bot lấp chỗ và ghi kết quả, MMR: xem [xep-hang.md](xep-hang.md). Sao cho trận xếp hạng chưa có.
- Phòng 1v1 thường chưa cần vé; ai biết địa chỉ máy chủ cũng vào được. Chưa đưa lên máy chủ nào.
- Đánh đôi chưa có trên máy chủ.
- Trên sân 3D qua máy chủ: bảng giải thích luật sau mỗi điểm tắt; phòng 1v1 thường chưa có trận gặp máy (chỉ trận xếp hạng có bot lấp chỗ).

## Biến môi trường

| Biến | Mặc định | Dùng làm gì |
|---|---|---|
| `PORT` | 2567 | Cổng |
| `HOST` | 0.0.0.0 | Địa chỉ nghe |
| `PIK_RECONNECT_S` | 30 | Số giây giữ chỗ cho máy rớt mạng |
| `PIK_SEED` | ngẫu nhiên | Hạt giống trọng tài (để tái hiện trận) |
| `PIK_TIME_SCALE` | 1 | Tua nhanh đồng hồ trận, chỉ dùng khi kiểm thử |
