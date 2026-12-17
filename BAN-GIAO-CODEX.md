# Bàn giao PIK! · cập nhật 17/12/2026, 09:45 (giờ Việt Nam)

Kho ThuKiem/pik-game. Tài liệu này và [bản vá đối chiếu](PR106-reconnect.patch) nằm trên nhánh codex/ban-giao-v105. Nhánh này chỉ để đọc. Khi lập trình, bắt đầu từ main mới nhất hoặc đúng nhánh PR đang kiểm.

Bản đầu do Codex viết lúc 07:57. Claude cập nhật lúc 09:45 sau khi sửa lỗi P0 trên #106: thêm mục 3 (đường dẫn triển khai) và mục 4 (hiện trạng toàn dự án), sửa các dòng đã cũ ở mục 2.

## 1. Việc đầu tiên trên máy mới

1. Kiểm tra lại main, các PR mở, SHA mới nhất, nhánh đích, CI và bình luận. Tài liệu này là ảnh chụp tại thời điểm cập nhật. Đọc AGENTS.md, docs/master-plan-v2.2.md, docs/danh-doi-2v2.md, docs/on-dinh-online.md và docs/online-doi-3d.md.
2. Claude đã sửa lỗi P0 và áp bản vá bot thay người trên #106 (commit 64b27ad), rồi đồng bộ lên #107 và #108. Codex kiểm độc lập trên đúng commit trước khi báo Trung. Chưa gộp #106–109. Không chạy migration thật, không bật Online production, không ký ứng dụng, không phát hành nếu Trung chưa duyệt.
3. Tiết kiệm hạn mức. Chỉ chạy nhóm kiểm thử liên quan khi sửa. Kết thúc mỗi báo cáo bằng bước tiếp theo, nêu ai làm song song và ai phải chờ.

## 2. PR và nhánh đang mở

main tại de92103 (v.105). Bản đối chiếu gameplay ban đầu là v.77. appVer trong site/index.html bằng số PR của chính nhánh đó, workflow kiem-so-phien-ban.yml báo đỏ nếu sai.

| PR / nhánh | Đích | Mốc mới nhất | Trạng thái | Việc tiếp theo |
|---|---|---|---|---|
| [#106](https://github.com/ThuKiem/pik-game/pull/106) claude/doi-on-dinh | main | 64b27ad, v.106 | CI xanh, gộp được (clean) | Codex review, Antigravity kiểm trình duyệt, Trung gộp đầu tiên. |
| [#107](https://github.com/ThuKiem/pik-game/pull/107) claude/pwa-hieu-nang | nhánh #106 | eae9d4a (10:13), v.107 | Đã nhận bản sửa #106. Từ 09:54 có các commit sửa sw.js (không xóa bản lưu trước khi ghi, giữ bản cũ khi hết hạn mức, luôn giữ trang chính). CI fb66add xanh; nhánh còn đang được sửa, kiểm lại SHA trước khi review | Sau khi #106 gộp: đổi base về main, kiểm appVer, CI, cập nhật SW, mở khi tắt mạng. |
| [#109](https://github.com/ThuKiem/pik-game/pull/109) codex/doi-ui-109 | nhánh #107 | 96a95dc, v.109 | Vẫn dựa trên mốc cũ 8119c4e của #107 | Gộp đầu mới nhất của #107 vào #109. Claude đã thử gộp: không xung đột (preview.mjs, index.html tự ghép), appVer giữ v.109, 43/43 kiểm thử client của CI đạt. |
| [#108](https://github.com/ThuKiem/pik-game/pull/108) claude/capacitor | nhánh #107 | 2da3dfc, v.108 | Nháp, CI xanh | Giữ nháp. Đồng bộ sau cùng để không hạ appVer. |
| claude/three-noi-bo (chưa có PR) | dựa trên #107 | a77c98f | Chờ Trung quyết có mở PR | Three.js 0.170.0 nằm trong site/lib/three, chơi được khi không có mạng. Khi mở PR thì đổi appVer thành số PR mới. |

Thứ tự gộp đề xuất: #106 → #107 → #109 → (Three.js nội bộ) → #108. Sau mỗi lần gộp, đổi base PR kế tiếp về main và chờ CI chạy lại. Giữ lịch sử các PR xếp chồng, tránh gộp nhầm vào nhánh tiền nhiệm. Lỗi tải postgres:16 HTTP 429 từng gặp ở #107–108 là lỗi tạm, chạy lại là hết.

### Lỗi P0 phòng riêng 2 người + 2 BOT (đã sửa trên #106)

- **Nguyên nhân chính:** tin `welcome` máy chủ gửi trong onJoin có thể tới trước khi trang đăng ký onMessage, SDK bỏ tin đó ("onMessage() not registered for type 'welcome'"). Máy khách không biết ghế của mình nên vòng chờ đủ ghế không bao giờ xong.
- **Lỗi thứ hai (nhóm xếp hạng):** khi đồng đội rời phòng nhóm sau lúc ghép trận, callback party vẽ lại màn nhóm, gọi stop() và tự rời phòng trận. Đã chặn bằng `g.matched` trong site/doi/preview.mjs.
- **Bản sửa:**
  - site/doi/court.mjs đọc ghế trực tiếp từ room.state, giữ `controller` trong cả snapshot lẫn onStateChange (đúng bản vá Codex), ghế off/gone có bot tính là đủ, ghế chờ người thật vẫn chờ.
  - Máy khách hỏi lại máy chủ ('sync') mỗi 2 giây; sau 60 giây chưa có ghế thì rời và báo lỗi.
  - Máy chủ (doubles-room.ts) có hạn tải 30 giây. Máy nào chưa tải xong thì bot vào thay, máy đó tải xong sẽ lấy lại ghế ở điểm kế tiếp.
  - Nút Quay lại dùng được trong lúc chờ vào sân, dọn sạch phòng.
- **Kiểm thử:** máy chủ 142/142, bộ kiểm thử client của CI đạt hết (43/43 trên #107; toàn bộ src/*.test 60/60), tsc sạch. Trình duyệt: 11/11 lượt phòng riêng vào được sân (2+2 ba lượt liên tiếp, 3+1, 4 người, đảo thứ tự vào, tải chậm), không sót phòng trận. 4 trình duyệt xếp hạng: rớt mạng rồi tải lại (bot tạm) và thoát hẳn rồi tải lại (bot thay hẳn) đều vào lại, điểm tiếp tục, kết quả ghi đúng một lần.
- **Chưa làm:** máy của Claude chưa tái hiện đúng 3/3 như Antigravity. Antigravity cần kiểm lại đúng kịch bản cũ trên 64b27ad.

Chi tiết số đo nằm trong bao-cao-codex.md ở thư mục dự án (pik-2v2), Trung chuyển nếu Codex cần.

## 3. Đường dẫn triển khai

### 3.1 Web (Cloudflare Pages)

- **Dự án:** Cloudflare Pages tên pik-game, nối với kho GitHub. Thư mục xuất bản là `site/`, không có lệnh build. Tệp dựng của lõi chung (`site/shared/pik-shared.js`) được commit sẵn, `npm run check:shared` kiểm tệp này khớp mã nguồn.
- **Bản chính:** nhánh main lên https://pik-game.pages.dev. Gộp vào main là phát hành ngay cho người chơi.
- **Bản xem trước:** mỗi nhánh có `https://<tên nhánh đổi / thành ->.pik-game.pages.dev`, ví dụ https://claude-doi-on-dinh.pik-game.pages.dev. Mỗi commit có thêm địa chỉ riêng theo mã triển khai, bot Cloudflare ghi trong bình luận PR.
- **Tệp cấu hình trong site/:**
  - `_headers`: chính sách cache (index.html, sw.js, manifest không cache; .glb cache 1 ngày).
  - `_routes.json`: chỉ `/api/*` chạy qua worker.
  - `_worker.js`: `/api/ice` trả STUN/TURN cho Trận 2 máy. Cần 2 biến bí mật trong Cloudflare Pages: `TURN_KEY_ID`, `TURN_KEY_API_TOKEN`; thiếu thì chỉ trả STUN. #108 thêm CORS cho `https://localhost` và `capacitor://localhost`.
- **PWA:** `site/sw.js`, `site/manifest.webmanifest`, `site/cai-game.js` (đăng ký SW, kiểm bản mới, nút Cài game). #107 giới hạn cache 200 mục và không lưu phản hồi riêng tư.
- **Thư viện ngoài trên main:** three.js 0.170.0 và addons tải từ cdn.jsdelivr.net qua importmap; PeerJS 1.5.4 từ jsdelivr, máy chủ giới thiệu công khai 0.peerjs.com; three-vrm nằm sẵn ở `site/lib`. Nhánh claude/three-noi-bo chuyển three vào `site/lib/three/0.170.0/` (giữ nguyên tệp npm, có LICENSE và NGUON.md ghi mã băm).

### 3.2 Supabase

- **Dự án:** địa chỉ https://hcelgesrwficvxidhgsa.supabase.co (ghi trong site/index.html). Khóa anon công khai nằm trong trang. Khóa service_role chỉ dành cho máy chủ trận, không bao giờ đưa vào Git hay site/.
- **Migration theo thứ tự** (supabase/migrations):
  1. 20261215100000_vi_sao_may_chu (ví Sao)
  2. 20261215120000_xep_hang_mmr (kết quả trận, MMR 1v1)
  3. 20261215140000_ve_vao_tran (vé vào trận có chữ ký)
  4. 20261216100000_mua_xep_hang_sao (mùa xếp hạng, Sao theo trận)
  5. 20261217100000_cua_hang (cửa hàng)
  6. 20261217120000_nhiem_vu_pass (nhiệm vụ, quà, Pass)
  7. 20261218100000_danh_doi (2v2: MMR đôi, ghi bốn ghế)
  8. 20261218110000_doi_gioi_han_doi_thu (giới hạn gặp lại đối thủ)
  9. 20261218120000_chung_muoi_tran (mốc 10 trận dùng chung)
- **Chưa xác nhận migration nào đã chạy trên Supabase thật.** Việc chạy là của Trung. Codex và Claude chỉ kiểm bằng `npm run test:db` trên PostgreSQL 16 tách biệt (CI dùng container postgres:16, giả lập Supabase bằng supabase/test/gia-supabase.sql).
- `supabase/tai-khoan.sql`, `supabase/giai-nhom.sql`: SQL cũ của tài khoản và Giải nhóm, không nằm trong chuỗi migration.
- **Workflow giu-supabase.yml:** đọc bảng keepalive 3 ngày một lần để dự án miễn phí không bị tạm dừng. Cần secret `SUPABASE_URL`, `SUPABASE_KEY` trong GitHub.

### 3.3 Máy chủ trận (Colyseus, packages/server)

- **Chạy:** `npm run start:server` (cổng `PORT`, mặc định 2567, `HOST` mặc định 0.0.0.0). Phòng: pik_1v1, pik_doi_tran (trận đôi), pik_doi_nhom (nhóm bạn), pik_doi_phong (phòng riêng).
- **Biến môi trường:**

| Biến | Tác dụng |
|---|---|
| `PIK_RANKED=1` | Bật xếp hạng 1v1. Cần `PIK_TICKET_SECRET` từ 32 ký tự. |
| `PIK_TICKET_SECRET` | Khóa kiểm vé vào trận, phải trùng khóa Supabase dùng để ký vé. |
| `PIK_RANKED_VERIFIED=1` | Chỉ nhận tài khoản đã xác nhận email. |
| `PIK_2V2=1` | Bật đánh đôi (thử). |
| `PIK_ENV=production` | Luôn tắt PIK_RANKED và PIK_2V2, dù có đặt. |
| `PIK_SUPABASE_URL`, `PIK_SUPABASE_SERVICE_KEY` | Ghi kết quả, MMR, Sao lên Supabase. Thiếu thì dùng kho trong bộ nhớ. |
| `PIK_RECONNECT_S`, `PIK_TIME_SCALE`, `PIK_SEED` | Chỉ dùng khi thử: thời gian giữ ghế 1v1, tăng tốc thời gian, cố định ngẫu nhiên. |

- **Chưa có nơi chạy thật.** Master Plan dự kiến Fly.io hoặc Railway, nhưng việc đăng ký và chi phí cần Trung duyệt.
- **Cách trang chọn máy chủ:** hàm `xhServer` trong site/index.html. Trên pik-game.pages.dev luôn trả rỗng, nghĩa là Online tắt. Trong ứng dụng Capacitor cũng tắt (#108). Chỉ khi địa chỉ có `#xhlocal` thì trang nối `http://localhost:2567`. Bật Online production cần đủ bốn việc, đều chờ Trung: có máy chủ thật, chạy migration, đặt bí mật, sửa `XH_SERVERS`/`XH_PROD`.

### 3.4 Môi trường thử trên một máy

```bash
PIK_2V2=1 npm run thu:xep-hang -w @pik/server
```

Trên PowerShell: `$env:PIK_2V2='1'` rồi chạy `npm run thu:xep-hang -w @pik/server`. Lệnh này mở ba dịch vụ, không chạm Supabase hay máy chủ thật:
- Game: http://localhost:8770/#acclocal,xhlocal,doi (site/; tài khoản thử in ra terminal).
- Supabase giả: http://localhost:8767.
- Máy chủ trận: http://localhost:2567.

Xem kết quả đã ghi ở http://localhost:8770/__thu/ket-qua. #106 thêm http://localhost:8770/__thu/phong để liệt kê phòng còn mở (dò sót phòng). Thử nhiều người cùng lúc thì mở mỗi người một hồ sơ Chrome riêng. Kiểm 7 cỡ màn: 320×640, 390×844, 568×320, 844×390, 768×1024, 1024×768, 1366×768.

### 3.5 Ứng dụng Android/iOS (Capacitor, #108)

- **Cấu hình:** `app/` là dự án Capacitor 8.7.1 riêng, không nằm trong npm workspaces. `app/capacitor.config.json` đặt webDir `../site` và appId tạm `dev.pages.pikgame`. appId chờ Trung chốt, vì lên cửa hàng rồi không đổi được. Biểu tượng iOS cần ảnh gốc 1024 px.
- **Dựng:**
  1. `cd app && npm ci && npx cap sync`
  2. Android: `cd android && ./gradlew assembleDebug` (cần JDK 21, Android SDK 36).
  3. iOS: `npx cap open ios`, cần macOS và Xcode.
- **Trạng thái:** chưa có APK/IPA, chưa ký. Hướng dẫn đầy đủ ở docs/capacitor.md trên nhánh #108.
- **Đã kiểm bằng cầu nối giả:** rung, xuống nền tạm dừng, Quay lại trong trận và ở trang chủ, link mời dùng https://pik-game.pages.dev.

### 3.6 Kiểm thử và CI

| Workflow | Chạy khi | Nội dung |
|---|---|---|
| kiem-game.yml | mọi PR | src/game.test.cjs, src/shop.test.mjs, src/doi-*.test.mjs |
| kiem-loi-chung.yml | mọi PR | typecheck, check:shared, packages/shared/test |
| kiem-may-chu.yml | mọi PR | typecheck máy chủ, compare-shot-v83, `npm test -w @pik/server` |
| kiem-so-phien-ban.yml | mọi PR (cả khi sửa mô tả) | appVer = số PR |
| kiem-vi-sao, kiem-xep-hang, kiem-cua-hang | PR đổi supabase/ | test:db trên postgres:16 |
| giu-supabase.yml | lịch 3 ngày | keepalive |

Dựng và kiểm trên máy mới (cần Git, Node.js từ 22.12, Chrome):

```powershell
git clone https://github.com/ThuKiem/pik-game.git
Set-Location pik-game
git fetch origin
git show origin/codex/ban-giao-v105:BAN-GIAO-CODEX.md
git fetch origin refs/pull/106/head
git switch --detach FETCH_HEAD
npm ci
npm run typecheck
npm run check:shared
node --test src/doi-court.test.mjs
node --test packages/server/test/on-dinh-doi.test.mjs packages/server/test/phong-rieng-doi.test.mjs packages/server/test/doubles-room.test.mjs
```

Dùng detached HEAD để kiểm tra. Nếu sửa, tạo nhánh riêng trước. `npm test` chạy bộ rộng. `npm run test:db` chỉ dùng PostgreSQL 16 thử nghiệm tách biệt. Không lưu khóa hay mật khẩu thật vào kho.

## 4. Hiện trạng toàn dự án (theo phạm vi 7 ngày của Master Plan 1.1)

| Hạng mục | Đã có | Còn thiếu |
|---|---|---|
| Chơi với AI, Đánh giải, Luyện tập, đánh đôi với máy | Có từ v.77, đã chỉnh nhịp, bóng hỏng, giao có nhịp. Lõi tính điểm, vật lý, AI tách vào packages/shared (Ngày 1). | Sao từ trận AI qua máy chủ chưa bật thật. |
| Phòng 1v1 qua link (P2P) | PeerJS + TURN Cloudflare (/api/ice), mã 4 số, link #pik-xxxx. | Không có. |
| Ví Sao, cửa hàng, nhiệm vụ, quà tân thủ, Pickle Pass | SQL và giao diện đã gộp (#83, #91–94). Ví bắt đầu từ 0 Sao, giữ đồ và tiến độ. | Migration chưa xác nhận trên Supabase thật. |
| Lối chơi: 4 phong cách, 3 lõi vợt | Đã gộp (#95, #100). | Thông số đã duyệt, không sửa. |
| Xếp hạng 1v1 (Colyseus) | Vé có chữ ký, ghép MMR, bot lấp chỗ, mùa, Sao theo trận, sân 3D (#84–90). | Chưa có máy chủ thật. Online tắt trên pages.dev. |
| Đánh đôi 2v2 Online | Lõi, phòng, hàng chờ, MMR đôi, sân 3D (#96–103), nhóm bạn (#104), phòng riêng (#105) đã gộp. Ổn định, PWA, giao diện ở #106, #107, #109 chờ gộp. | Chưa thử điện thoại thật. Chưa có máy chủ thật. |
| PWA và chơi khi tắt mạng | Cài được. #107 sửa cache. Nhánh Three.js nội bộ: mở mới không có mạng vẫn vào sân. | Chờ quyết định mở PR Three.js. |
| Ứng dụng Android/iOS | Dự án Capacitor ở #108 (nháp). | Dựng APK/IPA, ký, appId, biểu tượng 1024 px. |
| Kiểm cân bằng ~1.000 trận (mục 9.2) | Chưa chạy đợt tổng hợp. | Codex chạy sau khi đủ tính năng: 960 trận (4 độ khó × đơn/đôi × Chuẩn/Nhanh × 60) cộng 40 ca đặc biệt, lưu seed, báo riêng trận không kết thúc. scripts/mo-phong-loi-choi.mjs chưa bao phủ đủ ma trận. |
| Kiểm thực địa | Chưa. | Sau khi đủ phạm vi tính năng. |

Số đo Three.js nội bộ (Chromium không GPU, chỉ để so sánh tương đối):
- Dung lượng: 815 KB (gzip 197 KB).
- Vào sân: lần đầu 0,5 giây (đơn) và 1,1 giây (đôi), các lần sau khoảng 0,01 giây.
- 30 trận đơn: heap 9,0 → 9,4 MB. 30 trận đôi: 10,1 → 11,1 MB.
- Số nút, listener và tài nguyên GL không tăng.

## 5. Phân công tiếp theo

- **Codex:** review độc lập #106 (64b27ad) và #107 (đầu mới nhất); gộp đầu mới nhất của #107 vào #109 rồi chạy lại CI; kiểm tích hợp, báo Trung. Sau khi đủ tính năng mới chạy đợt 1.000 trận.
- **Antigravity:** kiểm lại kịch bản P0 2 người + 2 BOT trên 64b27ad, rồi UI #109 trên 7 cỡ màn. Xác nhận với Trung trước để không giao trùng.
- **Claude:** chờ Trung quyết mở PR Three.js; sẵn sàng sửa nếu Codex hoặc Antigravity báo lỗi trên #106–108. Không sửa CSS và bố cục phòng riêng (thuộc Codex).

## 6. Quyết định chờ Trung

1. Thứ tự gộp #106 → #107 → #109 → Three.js → #108.
2. Có mở PR cho nhánh claude/three-noi-bo không.
3. Giữ thời hạn chờ tải 30 giây và giới hạn chờ ghế 60 giây không.
4. Khi một máy kẹt tải trong phòng riêng: cho bot vào thay (hiện tại) hay hủy phòng.
5. appId chính thức và biểu tượng gốc 1024 px.
6. Nơi chạy máy chủ trận và thời điểm chạy migration thật (phát sinh chi phí, cần duyệt).

Máy mới cần đăng nhập lại các dịch vụ cần thiết. Không giả định có sẵn lịch sử chat, tiến trình máy cũ, ảnh QA, SDK hoặc tệp chưa đẩy lên GitHub.
