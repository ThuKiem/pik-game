# Học viện mới (đợt 1: khoa Dink)

Kế hoạch đã được Trung duyệt ngày 22/12/2026: 10 khoa, 60 bài, 5 cấp. Đợt 1 có khoa Dink và phần lõi cho HLV đánh trả. Học viện cũ (12 bài lẻ, sao, Sao trong ví) giữ nguyên tới khi đợt 4 xong.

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

Thêm khoa: thêm một mục vào `KHOA`. Kiểu bài có sẵn: `le` (từng quả), `giang` (chuỗi), `huong` (đổi hướng), `cho` (chờ bóng cao), `thi` (đấu với HLV).

## Lưu

`localStorage.pik_hoc_vien`, nằm trong `ACC_KEYS` nên đi theo tài khoản. Không trao Sao, không đổi Supabase. Hook `hocvien(id, muc, qua, huy)` bắn khi xong một lượt.

Huy chương: Đã học (đạt ở Dễ), Đồng (Vừa), Bạc (Khó, 2 lượt), Vàng (Pro, 3 lượt, ít nhất 2 ngày).

## Độ khó (22/12/2026)

Moon, 5–6 lượt mỗi ô, Hỗ trợ chạy bật. Tỉ lệ đạt của người giả lập mới / khá / giỏi. Mẫu nhỏ, chỉ để thấy thứ tự khó dễ.

| Bài | Dễ | Khó | Pro |
| :-- | :-- | :-- | :-- |
| 1. Dink thẳng | 100 / 100 / 100 | 100 / 100 / 100 | 17 / 67 / 100 |
| 2. Dink chéo | 100 / 100 / 100 | 50 / 83 / 100 | 0 / 67 / 100 |
| 3. Giằng bóng | 100 / 100 / 100 | 83 / 100 / 100 | 0 / 83 / 100 |
| 4. Đổi hướng | 100 / 100 / 100 | 67 / 100 / 100 | 33 / 83 / 100 |
| 5. Chờ bóng cao | 60 / 100 / 100 | 0 / 20 / 100 | 0 / 20 / 80 |
| 6. Thi khoa | 80 / 100 / 100 | 40 / 100 / 100 | 0 / 100 / 100 |

## Hình

Mọi biểu tượng dùng chung một mặt sân dựng theo tỉ lệ sân pickleball: 6,1 × 13,41 m, bếp 2,13 m mỗi bên lưới, vạch giữa dừng ở vạch bếp, một đường biên mỗi bên.
