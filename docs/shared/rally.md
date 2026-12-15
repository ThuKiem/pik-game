# Cú đánh và trọng tài pha bóng dùng chung (`packages/shared/src/rally.ts`)

Ngày 3 (15/12). Tách từ `site/index.html` v.83 để máy chủ trận đấu (`packages/server`) tính cú đánh y như game. Trang web chưa dùng phần này: nó vẫn nằm trong `site/shared/pik-shared.js` nhưng `site/index.html` không nhập, nên game không đổi.

## Phần chép nguyên văn từ v.83

`shotVel`, `flight`, `aimShot`, `shotTarget`, `missWhy`, `shotMiss`, `shotSafe`, `straightAx` và bảng `MISS_RATE`, `TIMING_WINDOW`. Chỗ khác duy nhất: hàm nhận nguồn ngẫu nhiên `rand` làm tham số thay vì gọi `Math.random()`, để máy chủ dùng hạt giống cố định. `node scripts/compare-shot-v83.mjs` cắt các hàm này ra khỏi `site/index.html`, chạy cả hai bên với cùng chuỗi số ngẫu nhiên và so từng số (20.000 ca, 150.000 lần so, 0 khác).

## Phần mới cho máy chủ

- `humanShot(input)`: từ ý định của người chơi (loại cú, hướng ngắm, độ lệch nhịp `rel`) ra vận tốc và xoáy bóng, theo đúng các bước của `hitBall()` trong game: chọn điểm rơi, độ tản theo loại cú, hỏng theo `MISS_RATE` của mức, rồi `aimShot`.
- `gradeRelease(rel, level, aim)`: chấm nhịp Chuẩn, Sớm, Muộn như vòng canh nhịp (khoảng Chuẩn = `TIMING_WINDOW` của mức).
- `serveSpots(server, ownScore)`, `serveContact(...)`: chỗ đứng giao và nhận, điểm chạm lúc giao.
- `Trajectory(p, v, w)`: đường bay tính sẵn theo bước 1/120 giây bằng `stepBall`. `at(t)` cho vị trí sau `t` giây, `bounces` là các lần nảy. Máy chủ và máy khách cùng tính từ một sự kiện `launch` nên thấy cùng một đường bay.
- `callBounce(p, by, bounces, hits, netted, serveX)`: luật của `onBounce()` trong game: nảy bên người đánh (Lỗi, Chạm lưới), lần nảy đầu ngoài sân (Ra ngoài) hay quả giao không vào ô chéo (Giao hỏng), nảy lần hai (Bóng nảy 2 lần).
- `planContact(...)`: chỗ và lúc nên đón bóng, dùng cho người chơi tự động trong kiểm thử, bot sau này và nút Tự chạy của trang thử.

Ví dụ: `packages/shared/test/rally.test.mjs`.
