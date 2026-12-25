# Giải đấu 2.0 · Bàn giao cho Antigravity (25/12/2026)

Trung giao Antigravity làm tiếp từ Đợt 2. Claude đã dừng ở đây.

## Trạng thái thật

| Phần | Trạng thái | Ở đâu |
|---|---|---|
| Thiết kế 04, 48 màn | Trung đã duyệt gộp. Mới là bản mẫu, **chưa vào game** | [PR #267](https://github.com/ThuKiem/pik-game/pull/267), `preview-04.html` |
| Đợt 0, 7 lỗi | Đã gộp, đã chạy SQL | [PR #268](https://github.com/ThuKiem/pik-game/pull/268), [ghi chép](../giai-dau-2-dot-0.md) |
| Đợt 1, hai máy xác nhận kết quả | Đã gộp (v.282), đã chạy SQL | [PR #282](https://github.com/ThuKiem/pik-game/pull/282), [ghi chép](../giai-dau-2-dot-1.md) |
| **Đợt 2**, khôi phục, bỏ cuộc, xử vắng, chuyển chủ giải, báo lượt | **Đã gộp (v.287), đã chạy SQL ngày 25/12/2026** | [PR #287](https://github.com/ThuKiem/pik-game/pull/287), [ghi chép](../giai-dau-2-dot-2.md) |
| **Đợt 3**, giao diện Thiết kế 04, Nhanh 11, bảng phụ hòa, tái đấu | **Đã gộp (v.290), đã chạy SQL ngày 25/12/2026** | [PR #290](https://github.com/ThuKiem/pik-game/pull/290), [ghi chép](../giai-dau-2-dot-3.md) |
| **Đợt 4 · 2.1**, Phân hạng 8 người, Cúp truyền tay, Ảnh chia sẻ, Trực tiếp, Nhanh/Tự do | **Đã gộp (v.293), đã chạy SQL ngày 25/12/2026** | [PR #293](https://github.com/ThuKiem/pik-game/pull/293), [ghi chép](../giai-dau-2-dot-4.md) |

Chưa ai thử được: hai điện thoại thật, hai mạng khác nhau, iOS Safari, Android Chrome, trình duyệt trong Zalo.

## Quy tắc của Trung

1. Chỉ gộp PR khi Trung nói "gộp" hoặc "duyệt".
2. Chạy SQL trên Supabase thật cần Trung đồng ý riêng cho **từng tệp**. Duyệt gộp PR không phải là duyệt chạy SQL.
3. Mỗi PR đặt số phiên bản `PIK! v.N` (`#appVer` trong `site/index.html`) bằng số PR. CI kiểm việc này.
4. Sau mỗi đợt, cập nhật nhật ký ở [README.md](README.md) và ghi chép của đợt đó trên GitHub.
5. Trả lời Trung bằng tiếng Việt, ngắn. Mô tả PR bằng tiếng Việt.
6. Mỗi lần chạy thử hoặc mô phỏng tối đa 30 phút.
7. Nút và thẻ dùng viền đều bình thường, không kẻ viền dày một bên. Hình của PIK! là sân pickleball, không phải sân tennis, theo phong cách anime.
8. Không đưa khóa, mật khẩu hay thông tin cá nhân vào repo. Repo đang công khai.
9. Không đẩy ép, không bỏ qua hay tắt bài kiểm.

## Quyết định đã duyệt, giữ nguyên

- Cúp cá nhân giữ ba mức Dễ, Vừa, Khó. Đơn và Đôi riêng. Giữ điều kiện mở Pro.
- Giải nhóm: trang bị chỉ để ngắm, không cộng chỉ số cho bên nào.
- Nhanh 11 là mặc định, có lựa chọn Chuẩn, báo trước cách xử lý hòa 10–10. Phần này là thiết kế cho Đợt 3; Giải nhóm trong game hiện vẫn đánh luật Chuẩn.
- Hình đại diện theo cách 1: màn đối đầu giữ hai nhân vật lớn, avatar nằm cạnh tên và thay mọi ảnh mặt nhỏ.

## Đợt 2: phạm vi và điều kiện hoàn thành

Theo [MASTER-PLAN.md](MASTER-PLAN.md) mục 5 và 6: khôi phục, bỏ cuộc, xử vắng, chuyển quyền chủ giải, báo lượt và trạng thái chờ.

**Chỉ coi là xong khi:**

- [x] Mất mạng, tải lại trang hoặc thoát giữa trận rồi vào lại thì đánh tiếp từ điểm và lượt giao đã lưu, không về 0–0. Đúng cho đơn, đôi, trận hai máy và trận gặp máy.
- [x] Trận gặp máy không dùng Chơi lại để xóa điểm đang thua.
- [x] Bỏ cuộc có hỏi lại, lưu tỷ số thật và người bỏ cuộc riêng. Người bỏ cuộc đang dẫn điểm vẫn là người thua.
- [x] Chỉ xử vắng khi máy chủ có căn cứ một bên có mặt, bên kia không. Cả hai cùng mất mạng hoặc máy chủ lỗi thì không ai bị xử thua.
- [x] Mọi trạng thái chờ có hạn và có việc kế tiếp, kể cả khi chủ giải là một bên của trận.
- [x] Hai trận cuối xong cùng lúc vẫn chốt đúng một lần. Giải đang đánh dở trên bản Đợt 1 vẫn đánh tiếp được sau khi nâng cấp.
- [x] Mỗi mục trên có bài kiểm. Bộ mô phỏng so web với máy chủ vẫn không lệch giải nào.

### Chỗ đang thiếu, biết từ Đợt 1

- Chủ giải đang đánh mà đối thủ bỏ đi luôn thì chỉ hủy được giải.
- Chỉ người thắng báo, người thua im lặng: chờ mãi, trừ khi chủ giải trung lập phân xử.
- Máy chủ trận tải lại trang thì trận mất, hai người phải đánh lại từ 0–0.

### Đề xuất cách làm (Claude soạn, **Trung chưa duyệt**)

Các mốc thời gian là số thử. Nên báo Trung trước khi chốt.

1. **Lưu mốc điểm.** Sau mỗi pha, cả hai máy gửi điểm, bên giao, thứ tự người giao lên máy chủ (bảng mới, ví dụ `gt_moc`). Mốc chung là mốc mới nhất cả hai cùng gửi. Vào lại thì chủ trận lấy mốc chung đưa vào `cfg` của lệnh `go`. Trận gặp máy chỉ cần mốc của người chơi.
2. **Tận dụng mốc cho kết quả.** Chỉ một máy báo, nhưng mốc chung đã đúng bằng tỷ số cuối, thì sau 60 giây `gt_chot` chốt được.
3. **Bỏ cuộc.** Giữ `sa`, `sb` là tỷ số tính hạng (chạm–0 như hiện nay), thêm cột riêng cho người bỏ cuộc và tỷ số thật. Làm vậy thì `gt_lich` và `gnModel` không phải đổi quy tắc.
4. **Xử vắng.** Ghi lúc bắt đầu và lúc cuối mỗi người có mặt ở phòng đấu của trận. Chờ liên tục 10 phút thì được báo vắng; người kia có thêm 30 phút, vào phòng là hủy báo vắng. Hết hạn thì xử thắng cho người chờ. Hai bên cùng đồng ý thì mở lại được.
5. **Người phân xử thay.** Khi chủ giải là một bên, người chơi thật khác trong giải được phân xử, chỉ với trận đang lệch, đang chờ quá hạn hoặc đã báo vắng quá hạn. Ghi tên người phân xử và lý do. Giải không còn ai trung lập thì một bên được mở lại trận sau khi quá hạn.
6. **Chuyển quyền chủ giải.** Thêm cột ghế chủ giải thay cho giả định "chủ giải là ghế 0". Giả định đó đang nằm trong `gt_report`, `gt_xu`, `gnTrungLap` và `gnPlayerRow`.
7. **Báo lượt.** Khi đối thủ đang chờ trong phòng, hiện ngay ở sảnh và danh sách giải.

## Tệp liên quan

| Tệp | Nội dung |
|---|---|
| `site/index.html`, từ `===GIẢI NHÓM BẮT ĐẦU===` tới `===GIẢI NHÓM HẾT===` | Toàn bộ Giải nhóm phía game: `gnModel` (lịch, bảng), `gnReport`, `gnTuChot`, `gnHere`, `gnEnterRoom`, `gnChoXacNhan`, `gnMatchRow` |
| `site/index.html`: `mpGo`, `mpBegin`, `mpEnd`, `mpLostTick`, `mpRejoin`, `startMatch` | Nối hai máy và bắt đầu trận. Đơn hay đôi giữ trạng thái giao ở `server` và `DB` |
| `supabase/giai-nhom.sql` | Bản đầy đủ của máy chủ, đang chạy thật |
| `supabase/giai-nhom-dot-1.sql` | Phần Đợt 1, cùng nội dung với đoạn trong bản đầy đủ |
| `supabase/test/giai-nhom.test.mjs` | 25 bài kiểm máy chủ |
| `supabase/test/giai-nhom-mo-phong.test.mjs` | So lịch và nhà vô địch giữa web và máy chủ |
| `src/giai-dau.test.mjs` | 21 bài kiểm phía game, có hai máy giả lập |
| `nguon-04/`, `preview-04.html` | Màn mẫu cho Đợt 2 và 3: `waitroom`, `absent`, `lost`, `forfeit`, `pending`, `dispute`, `resolve`, `unresolved` |

`src/p_giai_nhom.js` là bản cũ, **không** dùng khi phát hành. Sửa thẳng `site/index.html`.

## Dễ sai

- `gnModel` ở web và `gt_lich` ở máy chủ phải cùng quy tắc. Sửa một bên thì sửa cả hai.
- SQL mới viết thành tệp riêng (`giai-nhom-dot-2.sql`), chạy lại được, và đưa cùng nội dung vào `giai-nhom.sql`. Bài kiểm "bản đang chạy + tệp mới = bản đầy đủ" cần một bản chụp máy chủ trước đợt này, như `supabase/test/giai-nhom-truoc-dot-1.sql`.
- Đổi tham số của hàm `gt_*` đang có thì PostgREST có thể thấy hai hàm trùng tên. Nên thêm hàm mới.
- Supabase tự cho `anon` gọi hàm mới tạo. Hàm bên trong phải `revoke` như cuối tệp Đợt 1.
- Web mới phải chạy được với máy chủ chưa chạy SQL mới, và web cũ với máy chủ mới. `gt_get` trả `sv: 1` để web biết; đợt sau tăng số này.
- Đổi bất kỳ tệp nào trong `site/` thì chạy `node scripts/tai-nguyen.mjs`, nếu không CI báo đỏ.
- `main` đổi liên tục. Đưa `main` vào nhánh trước khi báo Trung; chỗ hay xung đột là dòng số phiên bản và `site/tai-nguyen.json`.
- Mọi tệp trong `site/` đều được phát hành. Đừng để trang thử ở đó.

## Cách kiểm

```
node --test src/giai-dau.test.mjs src/sanh-sport.test.mjs src/game.test.cjs
PGHOST=localhost PGUSER=postgres node --test supabase/test/giai-nhom.test.mjs
PGHOST=localhost PGUSER=postgres node --test supabase/test/giai-nhom-mo-phong.test.mjs
```

Cần Postgres trống trên máy, **không** trỏ vào Supabase của game. Bản 16 dùng trong CI; máy chủ thật là bản 17. Danh sách bài kiểm đầy đủ nằm trong `.github/workflows/`.

Xem màn hình các tình huống với máy chủ giả: `python3 docs/giai-dau-2/cong-cu/xem-thu.py`, rồi làm theo hướng dẫn đầu tệp. Đường dẫn xem trước của mỗi nhánh do Cloudflare dựng, có trong mục kiểm tra của PR. **Bản xem trước vẫn gọi máy chủ thật**, nên giải tạo ở đó là giải thật.

## Sau Đợt 2

Đợt 3 dựng Thiết kế 04 vào game: từ sảnh vào trận sẵn sàng bằng một lần bấm, tạo mã trong 15 giây. Cùng lúc đổi thứ tự xét khi ba người trở lên bằng số trận thắng, vì phải báo trước giải trên màn hình. Đợt 4 và sau đó xem MASTER-PLAN.

## Việc đang chạy song song, đừng đụng

| Việc | Ai | Nhánh | Dễ chạm nhau ở |
|---|---|---|---|
| Sửa kính cho Lan | Claude | `claude/kinh-lan-tren-mu-li4ysd` | `site/index.html`, `site/tai-nguyen.json` |
| Sự nghiệp và Bộ sưu tập | Codex | Bàn giao ở `claude/ban-giao-thanh-tuu-vo27q0`, thư mục `docs/su-nghiep/` | `site/index.html` |

Nhánh `claude/giai-dau-2-thiet-ke-ofym9p` chỉ để xem thử, không gộp.
