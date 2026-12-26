# Bản Android và iOS (Capacitor) — PR #112

**Mục tiêu bàn giao (Trung, 17/12):** ưu tiên 1 là APK Android cài trực tiếp; 2 là PWA cài qua trình duyệt (Android, iOS, Windows); 3 là chơi trên trình duyệt như hiện tại. **iOS native (Xcode, IPA, App Store) tạm hoãn**: thư mục `app/ios/` giữ nguyên để sau này dùng, không đầu tư thêm. Không làm bản Windows native.

Trạng thái: chuẩn bị. Chưa ký ứng dụng, chưa đưa lên cửa hàng. PR #112 chuyển phần Capacitor của #108 (draft, dựa trên v.107) sang main v.111, dùng three.js nội bộ từ #111. Máy thử của Claude không tải được Gradle và Android SDK, cũng không có macOS, nên **chưa dựng được APK hay IPA**. Bước dựng ở mục 4 cần chạy trên máy có Android Studio hoặc Xcode.

## 1. Cấu trúc

- `app/`: dự án Capacitor 8.7.1, có `package.json` và `package-lock.json` riêng. Thư mục này không nằm trong npm workspaces nên không ảnh hưởng CI của game.
- `app/capacitor.config.json`: `appId` `dev.pages.pikgame` (Trung cần chốt trước khi đưa lên cửa hàng, vì sau đó không đổi được), tên `PIK!`, `webDir` `www`.
- `app/android/`, `app/ios/`: dự án gốc do `cap add` tạo ra. iOS dùng Swift Package Manager, không cần CocoaPods.
- Plugin chính thức: `@capacitor/app` (nút Quay lại, chuyển nền), `@capacitor/haptics` (rung). `SystemBars` có sẵn trong lõi.
- `app/scripts/tao-anh.py`: tạo biểu tượng và màn chờ từ `site/icons`.

Ứng dụng chứa sẵn mã web (`site/`) trong gói cài đặt, không mở trang web từ xa. Capacitor ghi rõ chế độ `server.url` không dành cho bản phát hành.

## 2. Phần web thay đổi

| Tệp | Việc |
|---|---|
| `site/may-app.js` (mới) | Chỉ chạy khi có cầu nối Capacitor. Tạo `window.PIK_APP`; `navigator.vibrate` gọi Haptics; nút Quay lại lùi lịch sử, hết lịch sử thì thu nhỏ ứng dụng; ứng dụng xuống nền thì phát sự kiện `pik:nen`. |
| `site/index.html` | `PUB` là địa chỉ web thật, dùng cho link mời Trận 2 máy, link giải đấu, link quay về sau đăng nhập và `/api/ice`. Trong ứng dụng, `location.origin` là `https://localhost`. Thêm: `pik:nen` tạm dừng trận; bấm Quay lại hai lần ở trang chủ thì thu nhỏ ứng dụng; `xhServer` luôn tắt trong ứng dụng, nên Online (kể cả Online 2v2) không tự bật. |
| `site/cai-game.js` | Trong ứng dụng: không đăng ký service worker, không kiểm bản mới bằng ETag, không hiện nút Cài game. Link chia sẻ dùng địa chỉ web thật. |
| `site/_worker.js` | `/api/ice` trả `Access-Control-Allow-Origin` cho `https://localhost` và `capacitor://localhost`, để ứng dụng lấy được máy chủ TURN. Trang lạ vẫn không đọc được. |

Trên trình duyệt, `may-app.js` không làm gì. Đã kiểm bằng Chromium: không có `PIK_APP`, service worker vẫn đăng ký, `navigator.vibrate` vẫn là hàm của trình duyệt.

## 3. Lựa chọn

- **Vùng an toàn:** trang đã có `viewport-fit=cover` và dùng `env(safe-area-inset-*)`. `SystemBars.insetsHandling` đặt `native`, theo khuyến nghị của Capacitor.
- **Thanh hệ thống:** ẩn khi mở, giống `display: fullscreen` của PWA. Vuốt từ mép màn hình thì thanh hiện lại.
- **Hướng màn hình:** cho xoay mọi hướng, giống `orientation: any` của PWA. iPhone không có lộn ngược.
- **Xoay màn hình:** `site/xoay-man.mjs`, không có nút xoay.
  - Ngoài trận: xoay theo cách cầm máy (đọc gia tốc trọng trường), phải cầm yên 1,5 giây (`GIU`). Bản cài luôn giữ khóa nên máy bật tự động xoay cũng không xoay chen vào.
  - Trong trận: đang dọc thì cầm ngang và giữ yên là sang ngang, đang có bóng thì chờ hết pha. Đã ngang thì giữ tới khi tạm dừng hoặc hết trận, đúng một chiều (`landscape-primary` hoặc `-secondary`).
  - Cài đặt, Camera và hiển thị, Hướng màn hình (`prefs.huong`): `auto`, `doc`, `ngang`. Ai đã tắt công tắc cũ (`prefs.xoay===false`) thì ngoài trận vẫn để máy tự quyết, cho tới khi chọn lại.
  - WebView Android không có `screen.orientation.lock()` (báo `NotSupportedError`). `site/may-app.js` thay `lock()`/`unlock()` bằng plugin `ManHinh` (`ManHinhPlugin.java`), gọi `setRequestedOrientation`. APK phải dựng lại mới có các thay đổi này.
  - Tab Chrome Android chỉ khóa được khi toàn màn hình, nên bấm vào trận là game vào toàn màn hình, về Sảnh thì trả lại. Ngoài trận, tab xoay theo máy. iPhone, iPad trên web không khóa được, mục này ẩn đi.
  - Thử: `src/xoay-man.test.mjs`, `scripts/kiem-xoay-tran.mjs` (Chromium), `scripts/thu-xoay.mjs` (máy ảo Android).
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
npm run sync                 # lọc site/ sang app/www/ (scripts/dong-goi.mjs) rồi chép vào android/ và ios/
```

Android (cần Android Studio, JDK 21, Android SDK 36; ứng dụng chạy từ Android 7, minSdk 24):

```bash
cd android
./gradlew assembleDebug      # ra app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

iOS (cần macOS và Xcode bản mới; dự án đang đặt iOS 15, nhưng xem mục 5 về iOS 16.4): mở bằng `npx cap open ios`, chọn máy hoặc máy giả lập, rồi bấm Run. Muốn chạy trên iPhone thật thì phải chọn Team, tức là ký ứng dụng. Việc này chưa làm.

Mỗi lần đổi `site/` thì chạy lại `npm run sync`. Không chạy `npx cap sync` một mình: `app/www/` có thể đang cũ.

## 5. Đã kiểm và chưa kiểm (PR #112, main v.111)

Đã kiểm trên máy thử:
- `npm ci` và `npx cap sync` (Capacitor 8.7.1, plugin `@capacitor/app` 8.1.2 và `@capacitor/haptics` 8.0.2) chạy được cho cả Android và iOS. Gói web được chép vào `android/app/src/main/assets/public` và `ios/App/App/public` (24 MB, 120 tệp), có đủ three.js 0.170.0 trong `lib/three/0.170.0/` và mọi mô hình nhân vật. Hai thư mục này đã nằm trong `.gitignore`.
- Chạy đúng gói đã chép trong Chromium, giả lập cầu nối Capacitor, **chặn mọi máy ngoài ngay từ lần mở đầu**:
  - sân 3D khởi động từ `lib/`;
  - nạp `moon`, `truu`, `lyn`, `su`, `kens` (`.glb`) và `ian` (`.vrm`);
  - ba trận (hai đơn, một đôi) chạy đến hết;
  - không có service worker; `PIK_APP` đúng; rung gọi `Haptics.impact`; đăng ký nghe `backButton` và `appStateChange`; không lỗi trang.
  Ứng dụng chứa sẵn mã web nên chơi được khi không có mạng ngay từ lần đầu, không cần tải trước như PWA. Thiếu mạng thì chỉ mất phông Google (dùng phông dự phòng).
- Bản web không đổi: service worker vẫn đăng ký, mở lại khi mất mạng vẫn chơi được.
- `/api/ice` chỉ trả `Access-Control-Allow-Origin` cho `https://localhost` và `capacitor://localhost`; địa chỉ lạ và `http://localhost` thì không.

Chưa kiểm:
- **Dựng APK và IPA:** máy thử không tải được Gradle (`services.gradle.org`) và Android SDK, và không có macOS.
- **Chạy trên máy thật:** WebView Android, WKWebView iOS, vùng an toàn, thanh hệ thống, nút Quay lại và xuống nền trong trận thật.

Cần quyết trước khi phát hành:
- **Khóa ký APK cố định:** APK mới chỉ cài đè được APK cũ khi cùng khóa ký. Nếu đổi khóa, người chơi phải gỡ bản cũ và mất dữ liệu lưu trong ứng dụng. Cần tạo và giữ một khóa ký ngay từ bản đầu tiên phát cho người chơi; chưa làm vì chưa được ký.
- **Dữ liệu APK và PWA tách nhau:** ứng dụng chạy ở `https://localhost`, còn PWA ở `pik-game.pages.dev`, nên `localStorage` không chung. Người chơi chuyển từ PWA sang APK (hoặc ngược lại) sẽ không thấy tiến độ cũ, trừ khi đồng bộ qua tài khoản.
- **iOS 16.4 trở lên (khi làm lại iOS native):** game nạp three.js bằng `importmap`, mà WebKit chỉ hỗ trợ từ iOS 16.4. Dự án đang đặt iOS 15.0 (`IPHONEOS_DEPLOYMENT_TARGET`, `Package.swift`), nên trên iOS 15.0–16.3 ứng dụng cài được nhưng sân 3D không khởi động. Hướng xử lý: nâng lên 16.4 (bỏ các máy đó), hoặc thêm cách nạp không cần importmap. Bản web hiện cũng có giới hạn này.
- **Cập nhật 23/12:** máy cũ nay hiện lời nhắn thay vì đứng yên. iOS tối thiểu đã nâng lên 16.4 (Trung duyệt 23/12). Mức này nằm ở `project.pbxproj`; `Package.swift` do Capacitor tự ghi `.v16`.
- **Android:** `importmap` cần WebView Chromium 89 trở lên. Android 7 trở lên cập nhật WebView qua Play, nhưng máy không cập nhật vẫn có thể gặp lỗi.
- **Bản ứng dụng có thể cũ hơn máy chủ:** mỗi lần cập nhật cửa hàng mới có mã mới. Trước khi bật Online cho ứng dụng, cần kiểm phiên bản giữa máy khách và máy chủ. Link mời Online 2v2 (`site/doi/party.mjs`, `room.mjs`) vẫn dùng `location.origin`; ứng dụng không vào được Online nên chưa ảnh hưởng, nhưng phải đổi sang địa chỉ web thật khi bật Online.
- **Gói web chứa cả tệp chỉ dành cho máy chủ web** (`_worker.js`, `_headers`, `sw.js`). Không gây lỗi, tốn chưa tới 30 KB; có thể loại ra khi dựng bản phát hành.
- **`appId` `dev.pages.pikgame`** cần chốt trước khi đưa lên cửa hàng.
