# Hồ sơ phát hành PIK! (D1–D4, D6–D8)

Cập nhật 23/12/2026. Chưa ký, chưa nộp cửa hàng nào.

## Mã bản

- Mã bản Android và iOS lấy từ số `PIK! v.N` của bản web, nên bản sau luôn lớn hơn và cài đè được. Tên bản là `1.0.N`.
- Trong gói có `ban-dung.json` ghi số bản và commit.
- iOS: thêm `CURRENT_PROJECT_VERSION=N MARKETING_VERSION=1.0.N` khi chạy `xcodebuild`.

## Máy chạy được

| Nền tảng | Tối thiểu | Vì sao |
|---|---|---|
| Android | Android 7 và WebView 89 trở lên | Bản cũ hơn hiện lời nhắn cập nhật WebView |
| iPhone, iPad | iOS 16.4 | Bản cũ hơn không nạp được sân 3D, nay hiện lời nhắn |
| Web, PWA | Chrome, Edge 89; Safari 16.4 | Như trên |

**iOS tối thiểu là 16.4** (Trung duyệt 23/12/2026). Cửa hàng tự chặn máy thấp hơn. iPhone 6s, 7 và SE đời đầu không cài được.

## Đăng nhập trong ứng dụng (D4)

- Google mở ở trình duyệt ngoài và không đưa phiên về ứng dụng. Vì vậy ứng dụng không hiện nút Google, chỉ dùng email và mật khẩu.
- Tài khoản tạo bằng Google: bấm "Quên mật khẩu?" để đặt mật khẩu, rồi đăng nhập trong ứng dụng. Bước này chưa thử với tài khoản thật.
- Không có đăng nhập bên thứ ba nên không phải thêm Sign in with Apple. Nếu sau này muốn nút Google trong ứng dụng thì phải làm cả hai.
- Xóa tài khoản nằm sẵn trong Tài khoản. Khách chơi được, không bắt đăng nhập.

## Dữ liệu nào theo tài khoản (D6)

Trung chốt 23/12/2026: đăng nhập thì dùng lịch sử của tài khoản, chưa đăng nhập thì dùng lịch sử của máy, không hỏi người chơi.

| Tình huống | Game làm gì |
|---|---|
| Khách đăng nhập tài khoản đã có tiến độ | Cất lịch sử khách riêng trên máy, mở lịch sử tài khoản |
| Đăng xuất, xóa tài khoản, phiên hết hạn | Trả lại lịch sử khách |
| Tài khoản mới, còn trống | Nhận tiến độ khách một lần. Tài khoản mới thứ hai trên cùng máy bắt đầu trống |
| Hai máy cùng chơi một tài khoản khi mất mạng | Tự gộp: cúp, trận thắng, đồ, huy chương, World Tour lấy bên cao hơn; phần còn lại theo tài khoản |
| Đăng xuất khi mất mạng | Phần chưa gửi được giữ trên máy, vào tài khoản ở lần đăng nhập sau |

| Theo tài khoản | Chỉ ở trên máy |
|---|---|
| Tên, nhân vật, cài đặt, cúp, trận thắng, giải đấu | Lịch sử khách và Sao của khách |
| Đồ, màu, phối đồ, vợt, phong cách | Cỡ nút, độ phóng của hình |
| Học viện, Thử thách ngày, giải nhóm, World Tour | Sân đã tải để chơi khi mất mạng |
| Sao và đồ thuê (nằm ở máy chủ) | Nhật ký lỗi |

Web, PWA và ứng dụng lưu riêng. Chuyển qua lại cần đăng nhập cùng tài khoản.

## Link giữa ứng dụng và web (D7)

| Đường | Hiện trạng |
|---|---|
| Ứng dụng gửi link phòng, link giải | Dùng địa chỉ `pik-game.pages.dev`, không gửi `localhost` |
| Bạn mở link trên điện thoại | Mở bản web, không tự mở ứng dụng. Có thể gõ mã trong ứng dụng |
| Link xác nhận email, đặt lại mật khẩu | Mở bản web. Làm xong thì quay lại ứng dụng đăng nhập |
| Link tự mở ứng dụng | Chưa làm. Cần khóa ký chính thức và tên miền đã chốt |

## Yêu cầu cửa hàng, xem ngày 23/12/2026

| Yêu cầu | PIK! |
|---|---|
| Google Play: nhắm Android 16 (API 36) từ 31/8/2026 | Đạt |
| Google Play: tài khoản cá nhân tạo sau 13/11/2023 phải thử kín với ít nhất 12 người, 14 ngày liên tục | Cần Trung mời người |
| Google Play: có đường xóa tài khoản trong ứng dụng và một trang web | Trong ứng dụng có. Trang web: dùng bản web, ghi ở trang quyền riêng tư |
| App Store: dựng bằng Xcode 26 trở lên | Máy dựng GitHub có sẵn Xcode mới, xem báo cáo đợt 14 |
| App Store: tạo tài khoản thì phải xóa được trong ứng dụng | Đạt |
| Cả hai: trang quyền riêng tư | `https://pik-game.pages.dev/quyen-rieng-tu`, mục xóa tài khoản: thêm `#xoa` |

Nguồn: [Google Play, API 36](https://support.google.com/googleplay/android-developer/answer/11926878), [Google Play, thử kín](https://support.google.com/googleplay/android-developer/answer/14151465), [Apple, yêu cầu sắp tới](https://developer.apple.com/news/upcoming-requirements/), [Apple, xóa tài khoản](https://developer.apple.com/support/offering-account-deletion-in-your-app).

## Khai dữ liệu với cửa hàng (nháp)

| Dữ liệu | Khi nào | Để làm gì | Chia sẻ, quảng cáo |
|---|---|---|---|
| Email | Khi tạo tài khoản | Đăng nhập, đặt lại mật khẩu | Không |
| Tên người chơi tự đặt | Khi đăng nhập hoặc chơi với bạn | Hiện trong trận | Người cùng phòng, cùng giải thấy |
| Tiến độ, Sao, đồ | Khi đăng nhập | Giữ khi đổi máy | Không |
| Địa chỉ mạng | Trận 2 máy | Nối hai máy | Máy bạn chơi có thể thấy |
| Vị trí, danh bạ, ảnh, micro | Không lấy | | |

## Việc của Trung

1. **Chốt mã ứng dụng.** Đang là `dev.pages.pikgame`. Sau khi lên cửa hàng thì không đổi được. Nên theo tên miền riêng nếu sẽ mua.
2. **Tài khoản nhà phát triển.** Google Play 25 USD một lần. Apple 99 USD mỗi năm.
3. **Khóa ký Android.** Tạo một khóa, giữ hai bản sao ở hai nơi, thử phục hồi một lần. Mất khóa thì người chơi phải gỡ game và mất dữ liệu trên máy. Không đưa khóa hay mật khẩu vào GitHub hoặc khung chat.
4. Email liên hệ: `pik.game3d@gmail.com` (Trung chọn 23/12/2026). Xem hộp thư này đều đặn, người chơi có thể nhờ xóa tài khoản qua đó.
5. **Duyệt** trang quyền riêng tư. Mình không phải luật sư, nên nhờ người có chuyên môn xem nếu mở cho trẻ em hoặc thị trường châu Âu.
6. **Thử máy thật:** hai Android và một iPhone. Danh sách ca ở báo cáo đợt 15.

Lệnh tạo khóa, chạy trên máy của Trung:

```bash
keytool -genkeypair -v -keystore pik-phat-hanh.jks -alias pik -keyalg RSA -keysize 4096 -validity 10000
```
