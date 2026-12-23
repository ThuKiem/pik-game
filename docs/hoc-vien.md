# Học viện mới

Kế hoạch đã được Trung duyệt ngày 22/12/2026: 10 khoa, 60 bài, 5 cấp. Đợt 1: khoa Dink và lõi cho HLV đánh trả. Đợt 2: Drop, Drive, Slice, Lob. Đợt 3: Serve, Return, Volley, Smash, kiểm tra đầu vào, thi lên cấp 2 đến 4, khóa bài theo cấp. Đợt 4: khoa Đôi, thi lên Cấp 5, thi tốt nghiệp, Tập hôm nay, Sổ tay. Đợt 5 (phần không thưởng): Thử thách tuần. 12 bài lẻ cũ đã bỏ ngày 23/12; Học viện không thưởng Sao (Trung quyết). Sao cũ, màu Đại dương đã mở và `pik_drill_paid` của người chơi được giữ nguyên. Màu Đại dương nay mở khi có 10 huy chương từ Đồng (hoặc đã đủ 10 sao cũ). Thử thách ngày `drop2` đổi thành đạt 1 bài khoa Drop từ mức Vừa. `KHUNG` trong `index.html` chỉ còn hai khung dink, serve cho Học chơi.

## Tệp

| Tệp | Nội dung |
| :-- | :-- |
| `site/hoc-vien.mjs` | Nội dung khoa, luật từng kiểu bài, độ khó HLV, huy chương, trình độ, nhận xét. Không dùng DOM hay THREE. |
| `site/hoc-vien.css` | Màn khoa `#khoa`, kết quả `#hvres`, mục Cú đánh trong Hướng dẫn |
| `site/index.html` | Khối `Học viện mới`: nối bài vào trận (`hvFeed`, `hvReturn`, `hvBounce`, `hvStop`), dựng màn hình |
| `src/hoc-vien.test.mjs` | Kiểm thử, chạy trong CI `kiem-game.yml` |
| `scripts/mo-phong-hoc-vien.mjs` | Người giả lập 3 mức tay nghề, đo tỉ lệ đạt từng bài |

## Giao diện module

```js
const s = taoLuot('dink-3', 'hard', rng);  // một lượt tập
s.dua(px)       // quả HLV mở bóng {tx, tz, T, w}
s.tra(px, xa)   // quả HLV đánh trả; xa: quãng HLV vừa chạy; bài thi có thể trả {hong:'luoi'|'dai'}
s.cu({x, z, trong, kind, net, grade})  // cú của người chơi vừa rơi: {ok, why, tiep}
s.hong(why, grade); s.hlvHong();       // mất bóng bên người chơi / bên HLV
s.xong, s.qua, s.diem(), s.vung(), s.dong()
ghiLuot(data, id, muc, qua, diem, ngay)  // {data, truoc, sau}
```

Thêm khoa: thêm một mục vào `KHOA`. Kiểu bài khai báo bằng dữ liệu:

| Kiểu | Cách chơi | Trường riêng |
| :-- | :-- | :-- |
| `le` | từng quả, không đánh trả | `nap`, `nut`, `vung` hoặc `vungs`, `cao`, `xa` |
| `chon` | mỗi quả một tình huống, phải chọn đúng cú | `bien: [{nap, nut, vung, lenh?, hv?, sai}]` |
| `phoi` | chuỗi cú, HLV đánh trả giữa các bước | `buoc: [{nap, nut, vung, noi}]` |
| `dau` | đấu điểm với HLV trên cả sân | `tra: [kiểu bóng]` |
| `chuoi` | giữ một chuỗi cú liền, HLV trả đều | `luot`, `nap` |
| `giang`, `huong`, `cho`, `thi` | riêng cho dink (`cho` có thêm bản Lob với `lob:true`) | |

`can` là mục tiêu theo [Dễ, Vừa, Khó, Pro]. Kiểu bóng HLV đưa nằm ở `BONG`. Bài đánh sau khi nảy dùng `choNay()` để chế độ tự chạy không kéo người chơi lên vô lê.

Trường dùng chung khác: `giao:0` bạn giao thật, `giao:1` HLV giao thật (`giaoHlv`: `tan` hoặc `tron`); `vole:true` phải chặn trước khi nảy, `vole:false` phải chờ nảy; `kind:'smash'` chỉ tính cú Smash; `naps` kiểu bóng theo từng quả; `vung` có thể là hàm nhận lượt tập, `s.hop` cho biết ô giao chéo.

## Cấp

- Bài 1 và 2 mở từ Cấp 1, bài 3 Cấp 2, bài 4 và 5 Cấp 3, bài 6 Cấp 4 (`CAPBAI`). Bài đã có huy chương luôn mở.
- Điều kiện thi (`DKTHI`): lên Cấp 2 cần 8 Đồng, Cấp 3 cần 18 Đồng, Cấp 4 cần 30 Đồng trong đó 12 Bạc, Cấp 5 cần 30 Bạc, tốt nghiệp cần 45 Bạc trong đó 10 Vàng.
- Bài thi nằm trong `THI`, ghép thành phần trong `KYTHI`. Trượt không mất gì, thi lại tự do.
- Kiểm tra đầu vào `xep`: 15 bóng ở mức Vừa, đúng 9 vào Cấp 2, đúng 13 vào Cấp 3. Không bao giờ hạ cấp.

Bài đôi: `dbl:true`, `p2` và `a2` là chỗ đứng của đồng đội và HLV thứ hai, `lech` là độ lệch bóng so với người chơi, biến thể `nhuong:true` là bóng của đồng đội (`s.nhuong(bam)`). `tran:2` là thắng 2 trong 3 trận.

## Tập hôm nay

`giaoAn(data, ngay)` gồm ba phần: `ngay-kd` (8 bóng), một bài của khoa nhiều lỗi nhất 3 ngày gần đây, `ngay-th` (5 pha ghép). Lỗi ghi từ bài tập (`ghiSo`) và từ trận với máy (hook `point`, `ghiLoi`). Phần nào xong cũng tính, đạt hay không. Trong ngày không đổi bài.

## Thử thách tuần

5 chủ đề trong `TUAN` xoay vòng theo tuần (thứ Hai). `gieoTuan(ngay, muc)` cho chuỗi bóng giống nhau ở mọi máy. Điểm: 10 mỗi quả đúng, đúng liên tiếp thêm 2 mỗi quả, tối đa thêm 10. Chỉ lưu kỷ lục riêng ở `data.tt` (8 tuần), chưa có xếp hạng chung và chưa có thưởng.

## Lưu

Dữ liệu: `{v:1, cap, xep?, tn?, b:{[bài]:{...}}, loi (7 ngày), so (12 tuần), ngay, nx}`. Bài lẻ cũ từ 2 sao được tính là Đã học (`chuyenCu`). Dữ liệu cũ không có `cap` được coi là Cấp 1.

`localStorage.pik_hoc_vien`, nằm trong `ACC_KEYS` nên đi theo tài khoản. Không trao Sao, không đổi Supabase. Hook `hocvien(id, muc, qua, huy)` bắn khi xong một lượt, `hocvienCap(cap, id, qua)` khi xong một phần thi.

Huy chương: Đã học (đạt ở Dễ), Đồng (Vừa), Bạc (Khó, 2 lượt), Vàng (Pro, 3 lượt, ít nhất 2 ngày).

## Độ khó

Đo bằng `scripts/mo-phong-hoc-vien.mjs` (`TAY=moi,kha,gioi` để chọn tay nghề), 4–6 lượt mỗi ô, nên chỉ dùng để thấy thứ tự khó dễ. Nhân vật Moon, bật Hỗ trợ chạy.

- Mức Vừa: người mới qua phần lớn bài kỹ thuật, còn vướng ở bài đọc tình huống (Chờ bóng cao, Giấu Lob).
- Mức Khó: người khá qua gần hết.
- Mức Pro: người mới trượt nhiều nhất, có bài 0%. Người khá không ổn định ở bài chọn cú và bài ngắm góc.
- Bài Chờ bóng cao hạ mục tiêu còn 5/6/7/8 sau khi đo ở đợt 1.

## Hình

Mọi biểu tượng dùng chung một mặt sân dựng theo tỉ lệ sân pickleball: 6,1 × 13,41 m, bếp 2,13 m mỗi bên lưới, vạch giữa dừng ở vạch bếp, một đường biên mỗi bên.
