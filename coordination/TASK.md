## 23/12/2026 16:10 · Claude phụ trách toàn bộ PIK! theo quyết định của Trung

Thay mọi phần phân công bên dưới, gồm bảng Neon đêm V2 (b8291a4) và CH0–CH5 (#205). Các mục cũ chỉ còn để tra cứu. Kế hoạch chung: [PIK! | Kế hoạch tổng hợp](https://claude.ai/artifact/WBe9HiiLB92gccEUtFBfFE) (chỉ Trung mở được).

| Phụ trách | Công việc |
|---|---|
| Claude | Kế hoạch, mã, hình, kiểm thử, tích hợp, báo cáo. Tiếp nhận #202, #205, #219 và các nhánh đang mở. |
| Trung | Duyệt mẫu, quyết định gộp và phát hành. |
| Codex và phiên khác | Không nhận việc mới, không đẩy thêm lên các nhánh đang mở, trừ khi Trung giao lại. |

**Thứ tự**

1. Dọn nền. Xong: chuỗi FIX-197, #224, #226–#232 đã vào bản chính, v.232. Còn [#223](https://github.com/ThuKiem/pik-game/pull/223) chờ Trung gộp.
2. Nhân vật. Xong: cả chín người đã có trong bản chính, v.250 (53ad1e3). Tám người đầu Trung duyệt gộp 07:00, Mr.Pick 09:33 ngày 24/12.
   - [#225](https://github.com/ThuKiem/pik-game/pull/225) Lan, [#234](https://github.com/ThuKiem/pik-game/pull/234) Su, [#239](https://github.com/ThuKiem/pik-game/pull/239) Lynh cột tóc, [#242](https://github.com/ThuKiem/pik-game/pull/242) Moon, Hân, Hưng, Trung, Minh.
   - [#243](https://github.com/ThuKiem/pik-game/pull/243) tranh 2D của Lynh, [#244](https://github.com/ThuKiem/pik-game/pull/244) gỡ thư viện VRM, [#245](https://github.com/ThuKiem/pik-game/pull/245) sửa bài thử APK.
   - Mr.Pick, người thứ chín: đã gộp [#250](https://github.com/ThuKiem/pik-game/pull/250) lúc 10:18 ngày 24/12, sau #251 và #252 nên số bản lùi từ v.252 về v.250. 3D, tranh 2D, chiêu Soft Reset, chỉ số E-20. Nhánh `codex/mr-pick` đã xong việc, không đẩy thêm. Còn lại: thử trên điện thoại thật.
   - Nút trong trận: năm nút chức năng gom vào nút ⋯, [#253](https://github.com/ThuKiem/pik-game/pull/253), Trung duyệt gộp 11:53 ngày 24/12. Bản chính v.253 (c69af9a).
   - Sân Công viên: bỏ khán đài và biển quảng cáo, chỉ còn người chơi đứng xem và người dạo công viên, [#255](https://github.com/ThuKiem/pik-game/pull/255), Trung duyệt gộp 13:14 ngày 24/12. Bản chính v.255 (5413982), gồm cả #254 (Tủ đồ, Cửa hàng).
   - Cử động chín người: thân không đổ quá 13 độ, tay và vợt không xuyên người, hết giật ở động tác lặp, [#258](https://github.com/ThuKiem/pik-game/pull/258), Trung duyệt gộp 14:43 ngày 24/12. Bản chính v.258 (c2f06da), điểm chạm không đổi. Công cụ đo ở `mau/dang-nguoi/`.
   - Xoay màn hình: mọi màn tự xoay theo cách cầm máy, bỏ nút xoay trong trận, công tắc trong Cài đặt, [#260](https://github.com/ThuKiem/pik-game/pull/260), Trung cho gộp 16:08 ngày 24/12. Bản chính v.260 (be9de2f), gộp sau #261 và #262 nên số bản lùi. Mục `android (34, apk)` của máy ảo hỏng ngẫu nhiên khoảng một phần ba số lần, kể cả khi không đọc cảm biến.
   - Thanh tỷ số trong hơn, viền xanh đỏ hai đội, thanh Hứng khởi vát góc như cánh điểm, [#264](https://github.com/ThuKiem/pik-game/pull/264), nhánh `claude/thanh-ty-so`. Trung duyệt thiết kế 24/12, PR đã mở, mọi kiểm tra tự động đạt, chờ Trung ghi "gộp".
3. Đầu Lan bằng gói Pro. Xong: [#257](https://github.com/ThuKiem/pik-game/pull/257), gộp cùng lúc với #258 (ae31a29).
4. Giảm tải điện thoại, chuyển động mềm hơn, sáu bộ đồ còn lại.
5. Thử với người thật.

**Đính chính 23/12 20:45:** mức 400 tệp trong `site/sw.js` chỉ áp cho bộ nhớ đệm `pik-v2`. Gói chơi ngoại tuyến nằm ở `kho-pik-tep`, không bị giới hạn này, nên #229 có 406 tệp vẫn bình thường.

**Giữ nguyên:** không ghi Supabase thật, không dùng ví thật, không bật Online, không phát hành khi Trung chưa duyệt.

## 23/12/2026 · Neon đêm V2 · Phân công mới theo quyết định của Trung

Thay phần phân công CH0–CH5 trước đây. [#205](https://github.com/ThuKiem/pik-game/issues/205) là đầu mối chung. [#219](https://github.com/ThuKiem/pik-game/issues/219) giao Claude Code kỹ thuật. [#202](https://github.com/ThuKiem/pik-game/issues/202) tiếp tục theo kế hoạch, không làm trùng các PR FIX-197.

| Phụ trách | Công việc và đầu ra |
|---|---|
| Codex | Điều phối thứ tự và phụ thuộc PR, rà quyền tài sản, thiết kế và chỉnh hình nhân vật, trang phục, phụ kiện, vợt, bản đồ vùng vải cuối, bố cục và trải nghiệm Cửa hàng, Tủ đồ. Duyệt ảnh, kiểm tích hợp và trình Trung. |
| Claude Code | Phân tích mã và dữ liệu lớn, công cụ xử lý lưới, UV, gắn xương, vật liệu toon, sửa động tác, đo máy, kiểm 48 điểm chạm, tự động chụp ảnh và chạy hồi quy. Sau duyệt mới triển khai phần kho, giao dịch thử, đồng bộ và đóng gói. |
| Trung | Duyệt mẫu trước khi nhân rộng, quyết định gộp và phát hành. |

**Mốc đầu chỉ Moon và Su.** Claude gửi sơ đồ vùng, UV, ảnh gốc và số đo. Codex trả mặt nạ đã chỉnh, màu và bố cục họa tiết. Claude chạy so sánh cùng góc và ánh sáng. Codex kiểm trực quan và trình Trung. Các giá trị chưa đo thật phải ghi rõ. Giữ bảy GLB, dự kiến thay Lynh sau khi xác minh nguồn và duyệt mẫu. Chưa làm hàng loạt, chưa dùng ví thật hoặc phát hành.

## 23/12/2026 · Codex nhận điều phối PIK! và nâng cấp Tủ đồ, Cửa hàng

Theo phân công của Trung, Codex tiếp quản điều phối tại [#125](https://github.com/ThuKiem/pik-game/issues/125), theo dõi PR và kiểm tích hợp. Codex phụ trách CH0–CH5 tại [#205](https://github.com/ThuKiem/pik-game/issues/205). Đã đối chiếu danh mục main 49af7f5 và claude/cua-hang-moi c1b60b6 với 69 dòng CSV. Giữ nguyên nhánh này. Claude Code tiếp tục #202, gồm G5 và lỗi giao dịch hiện hữu. Đối chiếu kết quả sửa trước khi tích hợp nâng cấp. Chờ Trung duyệt gộp và phát hành.

## 23/12/2026 · FIX-197 giao Claude Code · [#202](https://github.com/ThuKiem/pik-game/issues/202)

Trung giao Claude Code thực hiện đầy đủ [15 đợt sửa và kiểm thử](fix-v197/00-GIAO-VIEC-CLAUDE-CODE.md) theo [bảng nghiệm thu](fix-v197/01-ke-hoach-fix.md). Mốc main acfc6a6, v.197. Nhận việc bằng cách ghi FIX-197, nhánh và SHA vào RESULT.md. Bắt đầu T1/M1 trên nhánh riêng. Đối chiếu PR Học viện #198–#201 trước B2/B3, tránh làm trùng. Báo cáo theo từng PR ở #202. Không tự gộp hoặc phát hành.

Giai đoạn sau có [kế hoạch Cửa hàng và Tủ đồ](fix-v197/02-nang-cap-cua-hang-tu-do.md) cùng [bảng kiểm 69 món](fix-v197/03-kiem-tra-69-mon.csv). Giữ nhánh claude/cua-hang-moi riêng. Lưu tài liệu và tiến độ trên GitHub.

## 22/12 · Codex nhận làm lại sân Cipu theo yêu cầu Trung

Nhánh `codex/san-cipu-tranh` từ main 6bcdb3a. Theo hướng dẫn #178 (8bb7149), giữ khóa `ciputra` và camera trận. Làm khung khu biệt thự, hàng cây và cao ốc xa. Trình Trung duyệt tranh Sau lưng ngang trước khi vẽ 7 bản còn lại. Phạm vi chỉ sân Cipu. Phối hợp trước khi sửa tệp chung.

## World Tour mở công khai (20/12 21:05)
#152 (65ecbcb, v.152) gộp: màn Tour chơi thật, nút sảnh sáng. #139 chờ Codex đóng (hoặc ghi thay đổi còn lại vào REVIEW.md). Việc Tour còn lại chưa giao: WT4 Tủ đồ (mặc quà Tour), WT5 sân quốc tế (Singapore, Tokyo, Paris, New York đang dùng sân thử).

## Claude tiếp quản #139 (Trung giao 19/12 21:47)
Trung giao Claude làm tiếp việc Codex đang dở: giao diện World Tour #139 (WT2). Claude làm trên nhánh riêng `claude/world-tour-ui` từ `codex/world-tour-ui` (75cd519) + main, giữ thiết kế của Codex, thay dữ liệu mẫu bằng `__pik.wt`, đăng ký màn Tour để mở nút sảnh. Codex không sửa #139 song song; nếu Codex còn thay đổi chưa đẩy, ghi vào REVIEW.md để Claude gộp. WT4 Tủ đồ, WT5 sân quốc tế: Claude làm sau WT2 nếu Trung giao tiếp.

## Giao diện trận đấu · #149
Trung giao Codex tiếp quản từ Anti. Codex giữ site/sport-tran-dau.css, phần hiển thị trận và kết quả trong index.html. Không giao lại Anti. #148 giữ riêng xử lý vuốt. Khi gộp PR đầu, đồng bộ PR còn lại và sinh lại manifest. Chưa gộp #149.

## Trung duyệt mở World Tour (19/12 19:21) · chờ #139
Trung chọn "chờ #139 rồi mở". Main b108e71 (v.146, #146) đã bật WT_PUBLIC=true. Nút sảnh chỉ sáng khi màn Tour đăng ký qua `__pik.wt.ui(mở)`, nên chưa có #139 thì người chơi vẫn thấy khóa. Codex: nối #139 vào `__pik.wt` (summary/event/start/abandon/rewards/play/ui, sự kiện pik:wt-ket-qua), thay dữ liệu mẫu, rồi gộp là Tour mở. Hướng dẫn ở #139 issuecomment-7867170306 và docs/world-tour.md. Không trao Sao.

## Claude · Trung giao phần nối trận của Codex (19/12 18:20)
Trung giao Claude phần nối World Tour vào sảnh và trận trong index.html (WT6): chạy trận theo cấu hình WT1, ghi kết quả, gọi WT3 với maxDeficit, kiểm tích hợp. Claude được tự gộp PR này khi CI đạt. Giao diện Tour #139, Tủ đồ WT4, sân quốc tế WT5 vẫn của Codex/Duet, Claude không chạm. Giữ WT_PUBLIC=false, không trao Sao. Codex không làm trùng phần nối trận.

## Claude · #124 đã gộp, tiếp tục #143
Đồng bộ main b4cab8e vào claude/world-tour-rewards, đổi base PR #143 sang main, giữ #144 và WT1, appVer v.143, sinh manifest LF. Kiểm lại CI và Preview, báo SHA lên RESULT.md. Không tự gộp, không mở Tour.

## Claude · Đồng bộ sau #144
Codex đã kiểm WT1 và WT3. Đồng bộ main 0c2e89c vào #124 trước, giữ giỏ hàng, tiêu đề và shopApi. Giữ phiên bản theo quy tắc số PR, sinh lại manifest trên LF. Báo SHA và CI, chờ Codex gộp #124 rồi đồng bộ #143 với main, tránh gộp nhầm #143 vào nhánh #124. Không mở Tour, không tự gộp.

# World Tour · Trung đã cho triển khai · Codex tiếp quản lại
Kế hoạch #125, #122, WORLD-TOUR-8.md. Thay thế các chỉ thị tạm dừng Tour và bàn giao toàn quyền cũ. Không bật lịch Codex hoặc Anti. Không cần máy chủ riêng. Không mở công khai, trao Sao hay tự gộp.

## Claude · WT1 ngay, WT3 tiếp theo
1. Xác nhận đã nhận trên #124 và RESULT.md. Nếu đang có việc dở ghi SHA, nhánh, tệp liên quan. Một phiên Claude. Dùng PR #124 claude/world-tour-logic đang có, đồng bộ main v.138 hoặc mới hơn, xử lý xung đột giữ toàn bộ Sport B và PWA. Không mở PR trùng.
2. Phụ trách site/world-tour.mjs, src/world-tour.test.mjs, docs/world-tour.md. Giữ hợp đồng wtGetSummary, wtGetEvent, wtStartEvent, wtPlayNextMatch, wtFinishMatch, wtAbandonEvent, wtGetLastResult. Xác nhận sớm ID chặng, trường dữ liệu và ánh xạ sân thử trên #122. Đề xuất cipu-open, park-series, lantern-masters, arena-finals (giữ ID cũ, tên Vietnam Finals), singapore-open, tokyo-masters, paris-invitational, world-finals. Nếu ID cũ khác giữ ID cũ. Không xóa tiến trình khi nâng cấu hình. Không sửa giao diện.
3. Triển khai tám chặng theo bảng mục 1, mức Vừa/Vừa/Vừa/Khó/Khó/Khó/Khó/Pro. Mốc quốc tế dùng thử theo tài liệu. Tách cúp trong nước/quốc tế, điều kiện hoàn thành, giữ đội hình mỗi giải, kỷ lục tốt nhất, XP, tách khách và tài khoản, bỏ giải, tải lại và chống trùng. Kiểm thử đủ 23 trận, mốc sát ngưỡng, thiếu cúp, hai giải dở, nâng dữ liệu cũ. WT_PUBLIC=false, sảnh có khóa không chữ Sắp mở. Giữ nguyên hành vi Cúp, ví và xếp hạng.
4. WT3 chuẩn bị danh mục và API phần thưởng riêng sau khi chốt hợp đồng với Codex trên #122. Mốc quà theo mục 6–9 là cấu hình thử. Chống cấp trùng, tách sở hữu và mặc, hỗ trợ nhiều mốc một trận. Không ghi ví Sao, không sửa shop hay index ngoài appVer. Không thêm tài sản.
5. Trong nhánh riêng chỉ chạm appVer theo số PR và sinh lại site/tai-nguyen.json sau cùng bằng node scripts/tai-nguyen.mjs trên LF. Nếu CI vướng số PR cũ báo Codex. Gửi SHA, CI, Preview, test và giới hạn lên PR và RESULT.md. Không tự merge.

## Codex · WT2, WT4, WT5, WT6
WT2 trên codex/world-tour-ui gồm site/world-tour-ui.mjs, CSS, giao diện thử độc lập, bản đồ hai cấp, danh sách, hộ chiếu, phòng giải, kết quả. Không nhân bản lõi hay dùng tiến trình thật cho bản mẫu. WT4 Tủ đồ, phối đồ nữ, thử ba bộ theo mục 9. WT5 bốn sân quốc tế. Codex giữ tích hợp sảnh và trận ở index.html sau khi thống nhất API, kiểm độc lập, đồng bộ main sau từng PR và trình Trung duyệt trước phát hành. Giữ #108 và việc cần máy chủ riêng tạm gác.

## Mỹ thuật World Tour theo chỉ đạo mới của Trung
Tour có phong cách riêng, tươi sáng, tự do, không bắt buộc dùng Sport B. Sảnh chính giữ nguyên. Codex dựng bản thử #139, chưa nối trận và chưa bật công khai.

## WT3 đã thống nhất API trên #122
Claude tiếp tục theo https://github.com/ThuKiem/pik-game/issues/122#issuecomment-7864164370. Main v.140. Bản đồ Việt Nam giữ rõ hai quần đảo Hoàng Sa và Trường Sa.
