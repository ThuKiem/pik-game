# Ổn định máy chủ Online 1v1 và 2v2 (PR #101, dựa trên #99)

Báo cáo cho Codex: lỗi đã sửa, kết quả kiểm thử, việc còn tồn đọng. Không sửa giao diện, `site/index.html`, hình ảnh,
thông số cân bằng hay migration SQL; không chạy gì trên Supabase thật.

## 1. Kiểm thử 1v1 "rớt mạng giữa trận" làm treo CI

**Lỗi.** CI ngày 16/12 (job 153578930721): `not ok ... máy vào lại nhận lại thông tin phòng` ở `room.test.mjs`, rồi treo tới khi
bị hủy sau 15 phút. Hai nguyên nhân:

- Kiểm thử kiểm `a.welcome.length >= 2` ngay khi B nhận `resume`, nhưng tin `welcome` gửi cho máy vào lại có thể tới sau `resume`
  của B (khoảng 0,5 ms). Tái hiện được 1/12 lần khi máy bận. Sửa: chờ `welcome` (tối đa 5 giây), không nới ngưỡng nào.
- Kiểm thử thất bại thì không gọi `stop()`: bộ đếm ping, vòng gửi và socket của người chơi giả lập giữ tiến trình node sống mãi.
  Sửa: `test/helpers.mjs` giữ danh sách người chơi giả lập (`track`), `closeServer()` đóng hết người chơi rồi máy chủ
  (chặn 60 giây, tắt bình thường dưới 15 giây), mọi tệp kiểm thử máy chủ gọi nó trong `after`; các kiểm thử nhiều bước bọc
  `try/finally`; `--test-timeout=300000` cho mọi lệnh kiểm thử máy chủ.
- Kiểm chứng: một kiểm thử cố ý hỏng với mã cũ treo tới khi bị giết (90 giây); với mã mới thoát sau 5 giây. Kiểm thử quá giờ
  (1v1 và 2v2) thoát sau 7 giây.

## 2. Giới hạn 60 tin mỗi giây của 1v1

**Lỗi.** Giống lỗi đã sửa ở 2v2: giới hạn tính theo giờ thật trong khi kiểm thử tua đồng hồ trận 6 lần, nên máy tự động gửi
khoảng 90 tin/giây và bị bỏ khoảng 15% lệnh đánh (đo: 66 gửi/57 nhận, 38/33, 60/50; 20 tới 24 lần từ chối).

**Sửa.** `rateLimit(scale)` = 60 × hệ số tua (giờ thật vẫn là 60). Cú đánh hoặc giao bóng bị bỏ vì vượt giới hạn có phản hồi
`{type, reason: 'rate-limit', t}`, mỗi loại một lần mỗi giây, cộng một tin `*` khi vừa vượt: tối đa 3 tin phản hồi mỗi giây
dù máy khách gửi dồn bao nhiêu. Áp cho cả 1v1 (`room.ts`) và 2v2 (`doubles-room.ts`). Kiểm thử gửi dồn giới hạn + 140 tin và
kiểm đúng hai tin phản hồi.

**Đo sau khi sửa.** Lệnh đánh gửi/nhận 89/89, 51/51, 87/87, 0 lần từ chối. Kiểm thử độ trễ 1v1 giờ kiểm `dropped === 0` và số cú
gửi bằng số cú máy chủ nhận.

## 3. Mạng chậm, mất kết nối, vào lại

| Trường hợp | Kết quả |
|---|---|
| Trễ khứ hồi 0 / 150 / 250 / 400 ms, tua 6 lần | Mọi cú gửi đều tới, 0 lần từ chối vì giới hạn, sự kiện hai máy khách giống hệt |
| Trễ 250 ms giờ thật (không tua) | 89/89 cú, 0 từ chối, 15 điểm, 5,9 cú mỗi điểm |
| Trễ 400 ms | Chơi được nhưng chỉ khoảng 1,1 tới 1,25 cú mỗi điểm |
| Trễ 0 ms tua 6 lần | Có `move: too-fast` (13 tới 26) và `hit: future` (4): do bộ đếm giờ lệch khi tua, ở giờ thật không có |
| Rớt mạng rồi vào lại (1v1 và 2v2) | Kiểm thử có sẵn qua, sau khi sửa mục 1 không còn chập chờn |

## 4. Ba lỗi chặn gộp của hàng chờ đôi và nhóm bạn (`doubles-queue.ts`)

| Lỗi | Sửa |
|---|---|
| Hủy tìm khi máy chủ đang đọc MMR vẫn bị đưa vào hàng chờ | Mỗi lần tìm có số thứ tự; hủy trong lúc đọc thì bỏ lần tìm đó |
| Đồng đội rời khi đang đọc MMR, người đã rời vẫn được ghép | Rời nhóm trong lúc đọc thì bỏ lần tìm; đọc xong mà danh sách nhóm đã đổi thì không vào hàng |
| Nhóm 4 người từ phòng bạn bè sang xếp hạng rồi quay lại: cả 4 cùng đội, chỉ 2 người nhận trận | Về phòng bạn bè thì chia lại 2/2 (`splitTeams`), cả lúc bắt đầu trận bạn bè |

Mỗi lỗi có một kiểm thử trong `hang-cho-doi.test.mjs`: thất bại với mã cũ (3/3), qua với mã mới. Hàng chờ đơn (`DoublesQueueRoom`)
không có lỗi này: Colyseus gọi `onLeave` ngay sau `onJoin` nên rời trong lúc đọc MMR đã được xử lý.

Lưu ý: ba lỗi nằm trong mã của #98. PR này sửa trên nhánh xếp chồng; nếu gộp #98 mà chưa gộp #101 thì ba lỗi vẫn còn.

## 5. Kiểm thử tích hợp kết quả trận ↔ MMR ↔ Sao ↔ nhiệm vụ ↔ XP Pass

Tệp `supabase/test/tich-hop-tran.test.mjs`, chạy trên Postgres với mọi migration (thêm vào `npm run test:db`).

- Trận lấy từ trọng tài 1v1 và 2v2 thật; bản ghi dựng bằng đúng hàm của máy chủ (`matchRecordOf`, `record2Of`) rồi ghi qua
  `pik_record_match` / `pik_record_match2` với quyền service_role.
- Một bộ đoán độc lập trong tệp (luật Sao 1v1 của `rewards.ts`, Elo của `rating.ts`, luật 2v2 theo `pik_doi_config`) đoán trước
  từng trận: lý do Sao, số Sao (kể cả trần 200 mỗi ngày chung 1v1 và 2v2), MMR trước và sau, `counts`, giảm điểm trừ.
- Đối chiếu cuối: MMR và số trận ở `pik_rating` / `pik_rating2`, MMR = 1000 + tổng thay đổi, ví = sổ cái, Sao trận trong sổ cái
  = Sao ở dòng trận, trần ngày, `pik_season_player` và `pik_season_player2`, `pik_doi_abandon`, tiến độ nhiệm vụ ngày,
  XP Pass (mỗi ngày tối đa `xp_day_cap`), nhận thưởng nhiệm vụ (một lần, XP nhiệm vụ ngoài trần, khách không nhận).
- Tình huống: tân thủ đủ 10 trận, gặp cùng đối thủ 5 lần (1v1) rồi gặp lại ở 2v2, ghi trùng tuần tự và ba lần cùng lúc,
  hai trận khác nhau của cùng một cặp ghi cùng lúc (đúng một trận bị giới hạn cặp), bỏ trận sớm và giữa trận, một bên đứng im,
  chưa xác minh, khách, 2v2 hạng / hạng có bot / thường / bạn bè, bỏ trận có bot thay (sớm và muộn), rớt mạng lâu và ngắn
  rồi vào lại, hủy trận, đội bỏ trận, chạm trần 200 Sao rồi chơi 2v2.
- Quy mô: `PIK_TICH_HOP` lần ghi (mặc định 240, tối đa 900); một kết quả trọng tài dùng lại cho nhiều cặp người chơi.
- Kiểm đột biến: bỏ điều kiện `s.counts` trong `pik_play_events` thì kiểm thử báo sai tiến độ nhiệm vụ (18 thay vì 16).

**Kết quả.** Không tìm thấy chỗ lệch giữa kết quả trận, MMR, Sao, nhiệm vụ và XP Pass. Lần chạy lớn: 235 trận trọng tài
(125 1v1, 110 2v2), 500 lần ghi; lý do Sao 1v1: thắng 144, thua 122, giới hạn cặp 129, ngắn 26, bỏ trận 20, chưa xác minh 10,
tân thủ 1; 2v2: thắng 109, thua 77, cùng đối thủ 366, bạn bè 76, bỏ trận 22, hủy 16, vắng 12, chưa xác minh 9, ngắn 8, đứng im 3;
171 dòng bị trần ngày; 3 lần giảm điểm trừ. Tổng mô phỏng của cả PR, tính cả các lần chạy lại khi viết kiểm thử: khoảng 520 trận trọng tài và 25 trận qua mạng, dưới mức 1.000.

## 6. Kết quả kiểm thử

| Bộ | Kết quả |
|---|---|
| Máy chủ `npm test -w @pik/server` | 119/119 (CI `may-chu` xanh trên d9948d9) |
| Hàng chờ đôi `npm run test:doi` | 38/38 |
| Cơ sở dữ liệu `npm run test:db` (Postgres 16 cục bộ) | 83/83 |
| Kiểu (`tsc`) | Sạch |
| CI `kiem` | Đỏ: số phiên bản `PIK! v.99` cần thành `v.101` (phần của Codex) |

## 7. Còn tồn đọng (cần Codex hoặc Trung quyết)

1. **Đã chốt — giao lại 1v1.** Cả hai người dùng chung một lần giao lại mỗi pha. Nếu mất kết nối lần nữa trong cùng pha, đồng hồ và bóng vẫn chạy. Sang pha mới thì được giao lại một lần. Hạn vào lại phòng không đổi.
2. **Đã chốt — 10 trận hợp lệ dùng chung.** Cả hai chế độ tra cùng hàm `pik_matches_played`. Giữ điều kiện cũ cho 1v1 và thắng máy có Sao, cộng mỗi ghế đôi có `counts=true` đúng một lần. Sau khi hoàn thành 10 trận, trận tiếp theo đủ điều kiện mới nhận thưởng xếp hạng. Áp dụng migration `20261218120000_chung_muoi_tran.sql` sau hai migration đánh đôi.
3. **CI:** thêm `timeout-minutes` cho từng bước kiểm thử trong `.github/workflows/kiem-may-chu.yml` (chặn treo ở mức workflow);
   thêm `npm ci` và `node --test supabase/test/tich-hop-tran.test.mjs` vào `kiem-xep-hang.yml` (tệp này cần mã máy chủ).
   Chưa sửa vì workflow là phần của Codex.
4. **Tắt máy chủ trong `xep-hang.test.mjs` mất khoảng 14 giây** (ghi kết quả thử lại sau 1, 3, 9 giây). Không lỗi, nhưng làm bộ
   kiểm thử chậm; có thể cho chỉnh độ trễ thử lại khi kiểm thử.
5. `MemoryStore2` (chỉ dùng khi chạy trên máy) chưa có giới hạn gặp cùng đối thủ, điều kiện tài khoản và trần ngày, như đã ghi
   ở đầu tệp; bản chính thức là SQL và đã được kiểm ở mục 5.
6. **Thống kê ở màn kết quả Online 2v2 đang tạm ẩn** (`#oStats`: pha dài nhất `oR`, cú Chuẩn `oOk`, lỗi vùng bếp `oK`;
   quả hỏng `#oMiss`; thống kê từng người `#oDbl`). Trận online chưa đếm đúng: cú của người khác tới qua `svxLaunch`,
   điểm tới qua sự kiện `point`, không đi qua `hitBall()`/`point()` của máy. Hệ quả: `stats.by[1]`, `stats.winners`,
   `stats.won`, `stats.pFaults` (nên `oK`) luôn 0, `stats.mc` luôn rỗng; `rallyMax` chỉ tăng ở cú của mình nên thường
   thấp hơn thực tế; `stats.by[0]` và `stats.grades.ok` tính cả cú bị máy chủ từ chối. Việc cần làm: đếm theo sự kiện
   máy chủ (launch có `actor` và `hits`, point có người thắng pha và lý do) rồi hiện lại các khối này. Màn kết quả hiện
   vẫn có tên hai đội theo người chơi, tỷ số và kết quả của máy chủ.

## 8. Ổn định đợt 2 (PR #106, chồng trên #105): phòng chờ 2v2 và tải lại trang

### 8.1 Lỗi đã sửa

| Lỗi | Sửa |
|---|---|
| Tải lại trang giữa trận 2v2: trang lưu mã nối lại như trận 1v1 (`pik_3d_session`), lúc mở lại sẽ dựng sân 1v1 cho phòng `pik_doi_tran` | Trận 2v2 không lưu vào `pik_3d_session` nữa; lưu riêng `pik_doi_session` |
| Tải lại trang khi đang ở nhóm hoặc phòng riêng: tài khoản còn giữ chỗ 30 giây nên vào lại báo `[busy]` | Khi rời trang (`pagehide`) lưu mã nối lại của nhóm, phòng riêng và trận (30 giây, chỉ trong tab, `sessionStorage`); mở lại thì nối lại đúng chỗ (`openParty`/`openRoom` nhận `rejoin`, `ui.restore`). Trận được nối lại rồi dựng sân ngay, không chờ gì xen giữa, để không lỡ tin `welcome` |
| Chủ phòng riêng tải lại trang thì mất quyền chủ phòng | Rớt mạng vẫn giữ quyền (phòng không bắt đầu được khi có người mất kết nối); hết thời gian giữ chỗ mới chuyển |
| Nhóm và phòng riêng không giới hạn tin | Tối đa 10 tin mỗi giây mỗi người (`lobbyRate`, `limitLobby`); dư thì bỏ, báo `reject {type:'*', reason:'rate-limit'}` tối đa một lần mỗi giây |

### 8.2 Kiểm thử mới (`packages/server/test/on-dinh-doi.test.mjs`)

- Gửi dồn ở nhóm (40 tin) và phòng riêng (30 tin): chỉ 10 tin đầu có tác dụng, một lời báo, người khác trong phòng không bị ảnh hưởng, giây sau chạy lại.
- Hủy tìm ở mọi bước: vừa bấm (máy chủ đang đọc MMR), đã vào hàng chờ, đồng đội rời khi đang chờ, rời phòng khi đang chờ.
- Ba người rớt cùng lúc trong phòng riêng: hai người về, người thứ ba quá hạn mới rời và được trả tài khoản.
- Dò rò rỉ: sau mời ra, hủy nhóm, rớt quá hạn, chủ phòng rời, bắt đầu trận rồi hủy phòng, không còn phòng chờ nào, không còn tài khoản giữ chỗ, mã mời hay nhóm trong hàng chờ (`lobbyLeftovers()`). Mọi kiểm thử trong tệp đều kết thúc bằng bước kiểm này.

Chạy thật trên trình duyệt (Chromium, hai tài khoản, máy thử cục bộ): tải lại trang khi ở sảnh phòng riêng, giữa trận (chủ phòng) và khi ở nhóm hai người đều vào lại đúng chỗ, cùng trận, không lỗi trang.

### 8.3 Đo lại

- `room.test.mjs` (1v1, có rớt mạng giữa trận): chạy liền 10 lần, 10/10 đạt, 52 tới 85 giây mỗi lần.
- `npm run test:db` trên Postgres 16 cục bộ (không phải Supabase): 84/84. Lần chạy đầu sau khi bật Postgres có 1 kiểm thử hỏng trong `danh-doi.test.mjs`, không giữ được chi tiết; chạy lại cả bộ một lần và riêng tệp đó ba lần đều đạt.
- Độ trễ (`test/do-tre-bang.mjs`, đồng hồ trận tua 6 lần, một trận mỗi ca):

| Chế độ | Trễ khứ hồi | Pha | Cú | Hit gửi / tới | Bị từ chối vì trễ | Bị giới hạn tin | Hit tới trễ p50 / p95 (giờ trận) |
|---|---|---|---|---|---|---|---|
| 1v1 | 50 ms | 17 | 103 | 88 / 88 | 4 | 0 | 49 / 111 ms |
| 1v1 | 100 ms | 15 | 104 | 89 / 89 | 0 | 0 | 59 / 123 ms |
| 1v1 | 150 ms | 15 | 104 | 89 / 89 | 0 | 0 | 76 / 153 ms |
| 1v1 | 200 ms | 17 | 107 | 91 / 91 | 1 | 0 | 115 / 182 ms |
| 2v2 | 50 ms | 14 | 46 | 34 / 34 | 3 | 0 | 36 / 87 ms |
| 2v2 | 100 ms | 15 | 57 | 42 / 42 | 0 | 0 | 69 / 143 ms |
| 2v2 | 150 ms | 15 | 57 | 42 / 42 | 0 | 0 | 83 / 156 ms |
| 2v2 | 200 ms | 13 | 43 | 31 / 31 | 2 | 0 | 115 / 177 ms |

Mọi lệnh đánh máy khách gửi đều tới trọng tài, các máy cùng chuỗi sự kiện và cùng kết quả. Vài cú bị từ chối vì trễ hoặc lệch giờ ở 50 và 200 ms; mục 3 đã ghi đây là ảnh hưởng của việc tua đồng hồ (không có ở giờ thật).

### 8.4 Chưa làm được

- Không đo được hiệu năng và bộ nhớ của sân 3D trên máy này: thư viện three.js tải từ cdn.jsdelivr.net, mạng của máy thử chặn trang đó và gói `three` chưa có trong package-lock.
- Ghi kết quả đúng một lần: không đổi mã ghi trong PR này; dựa vào kiểm thử tích hợp ở mục 5 (chạy lại đạt) và trận phòng riêng mỗi lần đấu lại là một trận mới với mã trận riêng.

## Quay lui

Revert các commit của PR (328dda8, e7fb76a, d9948d9, 410a9ce và commit báo cáo này). Không có migration, không đổi dữ liệu.
