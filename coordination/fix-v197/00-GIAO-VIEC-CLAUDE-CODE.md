# Giao Claude Code thực hiện toàn bộ kế hoạch sửa PIK!

**Lệnh bắt đầu** — Đọc tài liệu này và [01-ke-hoach-fix.md](01-ke-hoach-fix.md). Hãy trực tiếp sửa mã, viết và chạy kiểm thử, dựng bản thử, kiểm tra hồi quy và báo cáo từng nhóm việc. Bắt đầu từ bước 0 ngay trong phiên này. Tiếp tục các việc độc lập khi một việc bị chặn. Không dừng ở bản phân tích hay sau PR đầu tiên.

## Phạm vi và quyền quyết định

Kho ThuKiem/pik-game, nhánh đích main. Mốc đối chiếu là acfc6a6 v.197 ngày 23/12/2026. Phụ lục 01 là danh sách nghiệm thu bắt buộc gồm toàn bộ G1–G14, H1–H7, M1–M6, D1–D8 và T1–T2, U1–U2, B1–B3, O1–O2. Bao gồm cả P2. Nếu main đã thay đổi, đối chiếu lại từng dòng, ghi bằng chứng cho việc đã xong và bổ sung ca chống tái phát.

Tài liệu 02 là kế hoạch nâng cấp tiếp theo. Trong đợt sửa chỉ xử lý phần giao nhau như G5, giao dịch, trang bị, tương thích dữ liệu, đóng gói và lỗi hiện hữu. Giữ nguyên nhánh claude/cua-hang-moi và phần đang làm của người khác. Không tự đưa 69 món lên máy chủ thật. Không thay giá, thưởng, sức mạnh, ID, quyền sở hữu hoặc phạm vi phát hành khi chưa chốt.

Thực hiện được ngay trên nhánh riêng và môi trường thử. Để Trung quyết định gộp, đóng #108, thay quyền kho, dùng tài khoản/khóa thật, chạy migration trên hệ thống thật, phát hành, bật Online thật hay mời người chơi. Chuẩn bị bản thử, phương án và bằng chứng cho các việc này. Cần thiết bị hay tài khoản mà chưa có thì ghi rõ phần chưa kiểm. Không dùng số liệu mô phỏng làm kết quả thực địa.

## 0. Khởi động và quản lý công việc

1. Đọc AGENTS.md, CLAUDE.md, docs/kien-truc.md, docs/master-plan-v2.2.md §4–5 và §9, docs/san-tranh.md nếu sửa sân. Phân biệt các ghi chú ngày 1 với hiện trạng main. Xem git status, remote, nhánh, PR đang mở và CI trước khi tạo worktree riêng từ origin/main. Không đổi nhánh trong thư mục đang có người làm.
2. Lập docs/qa/theo-doi-fix-pik.md. Tách mỗi mã thành một dòng, kể cả các mã gộp trong 01. Ghi mức, phụ thuộc, trạng thái, người phụ trách, commit, ca kiểm, bằng chứng, giới hạn và cách quay lui. Dùng các trạng thái Chưa làm / Đang làm / Chờ kiểm / Đạt / Bị chặn / Chờ quyết định. Việc đã lập kế hoạch chưa được đánh dấu Đạt.
3. Kiểm phiên bản Node theo kho và CI. Cài đúng lockfile, chạy kiểm thử gốc trước khi sửa. Tái hiện T1 trên bản sạch, giữ tệp nhị phân nguyên vẹn. Lưu ảnh, dung lượng, lỗi console, số lần vẽ và thời gian tới thao tác đầu tiên. Ghi rõ máy, trình duyệt, DPR, trạng thái cache và commit.
4. Với mỗi nhóm, tạo nhánh claude/fix-<ma>-<noi-dung>. Nếu nhóm sau phụ thuộc PR chưa gộp, đặt trên nhánh trước và ghi thứ tự tích hợp. Tạo bản tích hợp thử riêng để chạy kiểm toàn bộ. Không đẩy thẳng main. Viết mô tả PR tiếng Việt, theo quy trình phiên bản hiện hành, không tự đoán số PR.

## 1. Hàng đợi thực thi

Từng dòng là một đợt có thể chia nhiều PR nhỏ. Chỉ chuyển thay đổi phụ thuộc sang bước tích hợp sau khi các ca bắt buộc đạt. Làm song song phần chuẩn bị thiết bị và môi trường thử nếu có thể.

| Thứ tự | Mã | Đầu ra Claude Code cần giao |
|---|---|---|
| 01 | T1, M1 | Bản sạch Windows/Linux tái tạo cùng manifest. Quy tắc LF có phạm vi hẹp, tài liệu dựng đúng và chặn ghi đè bằng mã ghép cũ. Đính kèm diff kiểm byte và kiểm thử âm. |
| 02 | T2, M3 | Bộ kiểm thử giao dịch, quyền sở hữu, lưu tiến độ và nâng cấp. Tái hiện rồi sửa từng lỗi. Thêm ghi nhận lỗi có giới hạn và làm sạch dữ liệu. Chưa cần dịch vụ thu thập bên ngoài. |
| 03 | M5, M6 | Bảng nguồn và quyền tài sản, phần thiếu bằng chứng, so sánh #108/#112/main theo tệp và đề xuất xử lý. Không tự đóng PR. |
| 04 | M4 | Công cụ QA có lệnh chạy lại và CI lưu ảnh khi sai. Chạy chuẩn 84 lượt màn cùng các ca trận và Dink theo 01. Phân biệt lỗi đã có với lỗi mới, gỡ từng ngoại lệ sau khi sửa. |
| 05 | G1, G2, G14, G13 | Sửa World Tour, Học chơi và thông báo trận. Chụp đúng các cỡ lỗi trước/sau, thao tác đủ chặng, kiểm bóng và người chơi khi di chuyển. |
| 06 | G3, G4, G5, G7, G8 | Sửa hộp thoại, Tủ đồ, bảng điểm, nút và thiết lập. Kiểm tên dài, trạng thái trống, bàn phím ảo, vùng khuyết màn hình và thao tác chạm. |
| 07 | G6, G9, G10, G11, G12, U1, U2 | Hoàn thiện tablet, sảnh, phòng, màu trình duyệt, điều khiển PC, lời dẫn và bảng mã tên. Đặt thử nghiệm camera sau công tắc. Giữ hành vi Gợi ý lần sau tới khi có quyết định. |
| 08 | H1, H2, H7 | Tách điều kiện vẽ khỏi cập nhật trận. Đo sân tĩnh, trận, đổi người, thử đồ, ẩn/hiện và mất ngữ cảnh WebGL. Giao chế độ đo tắt mặc định, bảng trước/sau và kịch bản máy thật. |
| 09 | H4, D5, H5, H6, M2 | Tách tài nguyên thử khỏi gói cần thiết theo từng bản. V.197 vẫn dùng 3 PNG, nhánh mới dùng WebP. Kiểm ảnh cả hai đường chạy. Tối ưu có số đo, tách mô-đun tại màn đang sửa, so chất lượng hình. |
| 10 | H3 | Viết thử nghiệm tải sân từng phần sau công tắc, giữ chế độ đủ 11 sân mặc định đến khi chốt. Kiểm kho phiên bản, ghim tab, bfcache, mất mạng, thiếu chỗ, cập nhật dở và khôi phục. |
| 11 | B2, B3 | Kiểm và sửa 6 bài Dink × 4 mức, bài cũ, huy chương, giá và trần thưởng. Giao danh sách nội dung còn thiếu, phương án quà thuê và lịch sản xuất nhân vật. Chưa bật ưu đãi mới. |
| 12 | O1, O2 | Dựng Colyseus và DB thử, đo ghép trận, MMR, bot, 2v2, phòng riêng, XP và Pass. Hoàn thiện phần thiếu trong phạm vi ra mắt trên môi trường thử. Giao kịch bản tắt tính năng và đối soát. |
| 13 | B1 | Khóa bản tích hợp, chạy 960 + 40 trận theo 01, lưu seed và báo cáo tách từng nhóm. Chạy lại nhóm bị ảnh hưởng sau sửa. Đề xuất thay đổi cân bằng riêng nếu có bằng chứng. |
| 14 | D1, D2, D3, D4, D6, D7, D8 | Dựng APK thử, ghi mã bản dựng, kiểm cài mới/nâng cấp, đăng nhập, link và chuyển tiến độ. Chuẩn bị bản iOS khi đủ công cụ, ma trận tương thích, lựa chọn định danh và hồ sơ phát hành. Ghi rõ việc chủ dự án phải làm. |
| 15 | §9.3–9.4 | Giao báo cáo đủ điều kiện thử, biểu mẫu 10 người, 30 trận hạng và đôi bốn người, sau đó beta 50 và web 300 theo 01. Chỉ ghi kết quả khi có dữ liệu thật. |

## 2. Lệnh kiểm tra và nguyên tắc nghiệm thu

Đối chiếu package.json và các workflow hiện tại trước khi chạy. Dùng DB cục bộ riêng có thể tạo lại. Kiểm tra đích kết nối trước kiểm thử DB và từ chối đích thật. Không sửa test để che lỗi.

```sh
node --test src/game.test.cjs
node --test "src/*.test.*" "packages/shared/test/*.test.mjs" "supabase/test/*.test.cjs"
npm run typecheck
npm run build
npm run check:shared
npm test
npm run test:db
```

- Chạy game.test.cjs trước và sau mỗi thay đổi, thêm kiểm thử theo phần sửa. Chạy đủ bộ trên bản tích hợp và khi sửa lõi dùng chung. 299/299 là mốc của lệnh thứ hai ở v.197 LF, không phải tổng mọi bộ kiểm.
- Khi đổi tệp thuộc gói offline, chạy `node scripts/tai-nguyen.mjs` sau khi dựng, so diff từng tệp trước khi nhận. Chạy lại `node --test src/sw.test.mjs`. Lặp lại sau khi appVer thay đổi. Không nhận manifest sai chỉ vì máy Windows tự chuyển xuống dòng.
- Với giao diện, ghi lệnh tái hiện và lưu ảnh so sánh. Với kinh tế, lưu số dư, sổ cái và quyền sở hữu trước/sau bằng dữ liệu giả. Với mạng, thử gửi lại, đổi tài khoản, đứt kết nối và khôi phục. Với hiệu năng, so cùng cảnh, máy, thời lượng và cấu hình.
- Nếu một lỗi gây sập, sai điểm, mất tiến độ, sai chủ hoặc sai Sao, dừng phát hành phần đó, giữ dữ liệu, sửa và chạy lại ca lỗi. Không xóa ví hay kho người chơi để khắc phục.

## 3. Bàn giao cuối mỗi đợt

Cập nhật bảng theo dõi và ghi báo cáo dưới docs/qa/. Mỗi báo cáo có mã đã xử lý, commit và tệp thay đổi, bằng chứng trước/sau, lệnh đã chạy và kết quả, phần chưa kiểm cùng lý do, cách quay lui và việc tiếp theo. Ghi vị trí APK, thư mục ảnh, log và dữ liệu mô phỏng. Không đưa khóa hoặc thông tin cá nhân vào bản giao.

Kết thúc bằng bảng đối chiếu từng mã với 01, danh sách PR đúng thứ tự, lỗi còn mở theo P0/P1/P2, các quyết định cần Trung chốt và kết luận riêng cho web, PWA, Android, iOS và Online. Phân biệt rõ đã sửa trên nhánh, đã kiểm, đã gộp và đã phát hành.
