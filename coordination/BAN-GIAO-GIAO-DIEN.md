# Bàn giao phần giao diện PIK! (21/12/2026, 16:35 giờ VN)

Người nhận: phiên Claude mới (tài khoản khác) tiếp quản phần GIAO DIỆN thay phiên Claude Duet cũ.
Repo: github.com/ThuKiem/pik-game (công khai). Nhánh điều phối: `coordination` (thư mục `coordination/`).
Tài nguyên gốc kèm theo: `coordination/ban-giao/giao-dien-21-12/` (ảnh, mô hình gốc, script).

## 1. Phân công (giữ nguyên)
- Phiên giao diện (bạn): mọi màn hình, CSS, ảnh, cảnh 3D sân, ảnh nhân vật.
- Claude Code: luật, vật lý, Bot, máy chủ, Supabase, dữ liệu, CI, bảng `TRAIT` (chỉ số, chiêu đặc biệt).
- Codex: giao diện Cửa hàng (`site/shop/`, phần Cửa hàng trong `sport-trang-phu.css`). Không sửa.
- Đọc `coordination/RULES.md`, `STATE.json`, `RESULT.md` trước khi làm. Ghi việc nhận/xong vào `RESULT.md`.

## 2. Luật làm việc (Trung đặt)
- Chỉ gộp PR khi tin nhắn của Trung ghi "gộp" hoặc "Duyệt". Không tự gộp.
- Không đụng production, không ghi vào Supabase thật, không ký/phát hành. Đẩy nhánh và mở PR thì được.
- Mỗi PR: đổi `PIK! v.N` trong `#appVer` (site/index.html) thành số PR, rồi chạy `node scripts/tai-nguyen.mjs`.
- Ảnh trước/sau ở 7 cỡ: 320x640, 390x844, 430x932, 768x1024, 844x390, 1366x768, 568x320.
- Kiểm: `node --test src/*.test.*` (203 đạt), `scripts/kiem-sanh-sport.mjs`, `scripts/kiem-world-tour-ui.mjs` (cần biến CHROME và PLAYWRIGHT).
- CI phải xanh: kiem (appVer = số PR), game, may-chu, vi-sao, loi-chung, Cloudflare Pages.
- Lệnh gộp khi Trung cho phép: `gh api -X PUT repos/ThuKiem/pik-game/pulls/N/merge -f merge_method=merge -f sha=<sha đầy đủ> -f commit_title="... - PIK! v.N (#N)"`.
- Không ghi khóa, mật khẩu, mã đăng nhập vào tài liệu. Không đăng nhập hộ trên Chrome của Trung.
- Trả lời Trung bằng tiếng Việt, ngắn gọn.

## 3. Việc đang mở

### A. PR #164 Sân 3D Hà Nội (chờ Trung gộp)
- Nhánh `claude/san-3d-ha-noi`, head b5db085, PIK! v.164, CI 6/6 xanh.
- `site/san-ha-noi.mjs` (hàm `hanoiArt`), `VEN.hanoi` + `COURTS_INFO.hanoi` trong index.html, thẻ `site/courts/hanoi.jpg`.
- Nếu main đổi trước khi gộp: gộp main vào nhánh, chạy lại kiểm, giữ appVer = 164.

### B. 7 sân World Tour còn lại (Trung đã chọn "Dựng 8 sân 3D mới", dùng cho mọi chế độ)
- Ảnh mẫu Trung duyệt: `ban-giao/giao-dien-21-12/san/<thành phố>.jpg` (đà nẵng, hội an, tp hcm, singapore, tokyo, paris, new york).
- Làm giống Hà Nội: mỗi sân một file `site/san-<tên>.mjs` + `VEN.<key>` + `COURTS_INFO.<key>` + thẻ 320x180, mỗi sân một PR.
- Hàm dựng có sẵn: box, std, plane, rbox, cTex, leafyTree, crowdInst, refChair, courtside, person, car, chainFence. Camera ở +z, cảnh nền đặt ở -z.
- Chụp trong trận: `ban-giao/giao-dien-21-12/court.mjs <site> <out> <sân,...> <cỡ,...>` (hash `#test,1,human,easy,std,moon,truu,court=<k>`).
- Giữ 4 sân cũ cho đến khi Trung quyết (chưa hỏi xong: giữ hay bỏ).

### C. Hai nhân vật mới Minh và Lan (nhánh `claude/nhan-vat-minh-lan`, head 047e1cd, chưa mở PR)
Đã duyệt: Minh 34 tuổi 1,72 m, không râu, mũ lưỡi trai đội xuôi; Lan 35 tuổi 1,64 m.
Đã làm trên nhánh:
- `site/minh.glb`, `site/lan.glb`: Tripo dáng chữ A, tay không vợt, 19848/19504 tam giác, xương Mixamo 65 khớp giống 6 nhân vật cũ, ảnh nén webp (base 2048, normal và metal/rough 1024, kênh kim loại cắt ≤120) bằng `glb-webp.py`. Bản gốc Tripo: `ban-giao/.../nhan-vat/*-goc.glb`.
- `CH` thêm minh, lan; `HZ8`, `FULL_OK`, `ART_FX`; danh sách mặc định trong `sanh-sport.mjs`; màu nền thẻ trong `sport-b.css`.
- `TRAIT` thêm minh, lan với chỉ số TẠM (Minh 78/58/62, Lan 72/62/68) và `sp:'ironwall'`/`sp:'ernie'` chưa có hiệu ứng. Đây là phần của Claude Code: báo họ viết luật Iron Wall (chặn bóng gần lưới đẩy sâu) và Ernie (Volley sát lưới cắm góc, không kịp thì Volley chéo sân) và chỉnh chỉ số.
- Ảnh: `cards/minh.jpg`, `av/minh.png` bản không râu; `full/minh|lan.webp` và mặt nạ màu đồ `-m.png` tạo bằng `src/tach_vung_ao.py` (đã thêm vùng cho minh, lan; ảnh gốc ở `ban-giao/.../nhan-vat/*-toan-than-goc.png`).
- Đã chạy thử: 203 kiểm thử đạt, vào trận hiện đúng Minh và Lan cầm vợt, không lỗi trang.
Còn làm:
1. Ảnh cầm cúp Minh `site/san/wt-thang-minh.png` vẫn là bản có râu. Nhờ Gemini sửa `nhan-vat/minh-cup.png` bỏ râu (giữ nguyên mọi thứ khác), rồi cắt nền 480x480 như `wt-thang-lan.png`.
2. Kiểm cử động khi đánh bóng (khuỷu tay, đầu gối, cầm vợt) trên máy thật hoặc trình duyệt có WebGL; headless không tự đánh.
3. Kiểm 7 cỡ màn: sảnh (lưới chọn 3 cột nay 8 người), chọn nhân vật, tủ đồ đổi màu áo/quần/giày, World Tour, đánh đôi.
4. `site/shop/try-on.mjs` (của Codex) chỉ có 6 nhân vật: báo Codex nếu cần thử đồ cho Minh, Lan.
5. Mở PR, đặt appVer = số PR, ghi `RESULT.md`, nhắn Claude Code phần TRAIT.

## 4. Tài khoản và công cụ
- Tripo (tài khoản của Trung, Trung tự đăng nhập): gói Starter tự gia hạn hằng tháng, còn khoảng 620 lượt. Dựng mô hình 70 lượt, gắn xương 20 lượt. Đặt Polycount 20000 trong Geometry & Texture trước khi Generate để khỏi giảm lưới. Tệp xuất tải về máy Trung, phải nhờ Trung gửi lại.
- Gemini (tài khoản của Trung): chọn mô hình "Tự động"; nếu treo thì dừng và thử lại.
- Xem nhanh GLB: `glbview.mjs <thư mục site> <ảnh.png> <tệp.glb>`.

## 5. Đã gộp hôm nay
#161 World Tour phương án 2, #162 nút World Tour ở sảnh, #163 chặng quốc tế chỉ ghi tên thành phố. main = dfa5889 (PIK! v.163).
