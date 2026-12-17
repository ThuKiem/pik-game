# Bản Android và iOS (Capacitor) — PR #108

Trạng thái: chuẩn bị. Chưa ký ứng dụng, chưa đưa lên cửa hàng. Máy thử của Claude không tải được Android SDK, nên **chưa dựng được APK**. Bước dựng ở mục 4 cần chạy trên máy có Android Studio hoặc Xcode.

## 1. Cấu trúc

- `app/`: dự án Capacitor 8.7.1, có `package.json` và `package-lock.json` riêng. Thư mục này không nằm trong npm workspaces nên không ảnh hưởng CI của game.
- `app/capacitor.config.json`: `appId` `dev.pages.pikgame` (Trung cần chốt trước khi đưa lên cửa hàng, vì sau đó không đổi được), tên `PIK!`, `webDir` `../site`.
- `app/android/`, `app/ios/`: dự án gốc do `cap add` tạo ra. iOS dùng Swift Package Manager, không cần CocoaPods.
- Plugin chính thức: `@capacitor/app` (nút Quay lại, chuyển nền), `@capacitor/haptics` (rung). `SystemBars` có sẵn trong lõi.
- `app/scripts/tao-anh.py`: tạo biểu tượng và màn chờ từ `site/icons`.

Ứng dụng chứa sẵn mã web (`site/`) trong gói cài đặt, không mở trang web từ xa. Capacitor ghi rõ chế độ `server.url` không dành cho bản phát hành.

## 2. Phần web thay đổi

| Tệp | Việc |
|---|---|
| `site/may-app.js` (mới) | Chỉ chạy khi có cầu nối Capacitor. Tạo `window.PIK_APP`; `navigator.vibrate` gọi Haptics; nút Quay lại lùi lịch sử, hết lịch sử thì thu nhỏ ứng dụng; ứng dụng xuống nền thì phát sự kiện `pik:nen`. |
| `site/index.html` | `PUB` là địa chỉ web thật, dùng cho link mời Trận 2 máy, link giải đấu, link quay về sau đăng nhập và `/api/ice`. Trong ứng dụng, `location.origin` là `https://localhost`. Thêm: `pik:nen` tạm dừng trận; bấm Quay lại hai lần ở trang chủ thì thu nhỏ ứng dụng; `xhServer` luôn tắt trong ứng dụng, nên Online không tự bật. appVer v.108. |
| `site/cai-game.js` | Trong ứng dụng: không đăng ký service worker, không kiểm bản mới bằng ETag, không hiện nút Cài game. Link chia sẻ dùng địa chỉ web thật. |
| `site/_worker.js` | `/api/ice` trả `Access-Control-Allow-Origin` cho `https://localhost` và `capacitor://localhost`, để ứng dụng lấy được máy chủ TURN. Trang lạ vẫn không đọc được. |

Trên trình duyệt, `may-app.js` không làm gì. Đã kiểm bằng Chromium: không có `PIK_APP`, service worker vẫn đăng ký, `navigator.vibrate` vẫn là hàm của trình duyệt.

## 3. Lựa chọn

- **Vùng an toàn:** trang đã có `viewport-fit=cover` và dùng `env(safe-area-inset-*)`. `SystemBars.insetsHandling` đặt `native`, theo khuyến nghị của Capacitor.
- **Thanh hệ thống:** ẩn khi mở, giống `display: fullscreen` của PWA. Vuốt từ mép màn hình thì thanh hiện lại.
- **Hướng màn hình:** cho xoay mọi hướng, giống `orientation: any` của PWA. iPhone không có lộn ngược.
- **Rung:** `navigator.vibrate(n)` gọi Haptics: từ 25 ms trở lên là MEDIUM, dưới là LIGHT. Game vẫn theo cài đặt rung của người chơi (`prefs.vib`).
- **Quay lại (Android):** dùng luồng `popstate` có sẵn của game (đóng màn, tạm dừng trận, nhắc "Bấm Quay lại lần nữa để thoát game"). Bấm lần hai thì thu nhỏ ứng dụng, không tắt hẳn.
- **Xuống nền:** đang trong trận thì tạm dừng, như khi ẩn tab trên web.
- **Màn chờ:** nền `#1F2A44` và biểu tượng PIK!. Android 12 trở lên dùng màn chờ của hệ thống.
- **Biểu tượng:** Android có biểu tượng thích ứng (nền `#E8461E`). iOS cần ảnh 1024 px; hiện chỉ có 512 px nên đã phóng to. Nên thay bằng ảnh gốc 1024 px.

## 4. Dựng bản thử (trên máy của Trung)

Cần Node 22.12 trở lên.

```bash
cd app
npm ci
python3 scripts/tao-anh.py   # chỉ khi đổi biểu tượng
npx cap sync                 # chép site/ vào android/ và ios/
```

Android (cần Android Studio, JDK 21, Android SDK 36; ứng dụng chạy từ Android 7, minSdk 24):

```bash
cd android
./gradlew assembleDebug      # ra app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

iOS (cần macOS và Xcode bản mới; ứng dụng chạy từ iOS 15): mở bằng `npx cap open ios`, chọn máy hoặc máy giả lập, rồi bấm Run. Muốn chạy trên iPhone thật thì phải chọn Team, tức là ký ứng dụng. Việc này chưa làm.

Mỗi lần đổi `site/` thì chạy lại `npx cap sync`.

## 5. Đã kiểm và chưa kiểm

Đã kiểm trong Chromium, có giả lập cầu nối Capacitor:
- `PIK_APP` đúng;
- không có service worker và nút Cài game;
- rung gọi `Haptics.impact`;
- Quay lại khi hết lịch sử thì thu nhỏ ứng dụng;
- xuống nền phát `pik:nen`;
- không lỗi trang;
- `/api/ice` cho đúng hai địa chỉ ứng dụng.

Chưa kiểm:
- **Dựng APK và IPA:** máy thử không tải được Android SDK, và không có macOS.
- **Luồng Quay lại và tạm dừng trong trận thật:** sân 3D cần three.js từ CDN, mà CDN bị chặn trên máy thử.
- **Lần đầu mở cần có mạng:** bản ứng dụng vẫn tải three.js từ `cdn.jsdelivr.net`. Muốn chơi được khi không có mạng thì phải đưa three.js vào `site/lib`, và việc đó cần Trung quyết.
- **Bản ứng dụng có thể cũ hơn máy chủ:** mỗi lần cập nhật cửa hàng mới có mã mới. Trước khi bật Online cho ứng dụng, cần kiểm phiên bản giữa máy khách và máy chủ.
