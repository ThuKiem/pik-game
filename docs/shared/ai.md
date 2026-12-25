# Quyết định của máy dùng chung (`packages/shared/src/ai.ts`)

> Từ 25/12/2026, trận với máy trong game (chơi nhanh, Cúp, World Tour) dùng `packages/shared/src/ai-offline.ts` (`offlineLevels`, `pickPlay`, `pickAim`, `missChance`, `rampLevel`). `ai.ts` dưới đây giữ nguyên cho bot xếp hạng trên máy chủ. Xem `docs/do-kho-may.md`.

Tách nguyên văn từ `site/index.html` của v77 (ở v.79 các đoạn này giống hệt v77): bảng độ khó `DIFF`, `aiIntent`, `aiServe`, `chooseKind`. Hệ số, nhánh và thứ tự lấy số ngẫu nhiên giữ như cũ, nên trận đấu trùng từng pha với v77 ở cả bốn mức Dễ, Vừa, Khó, Pro, đánh đơn và đánh đôi.

Các hàm là hàm thuần: vị trí trên sân và nguồn ngẫu nhiên đều truyền vào, không đọc biến toàn cục, nên chạy được trong trình duyệt lẫn Node (máy chủ, bộ mô phỏng).

## Giao diện

- `AI_LEVELS`: bảng độ khó gốc, đóng băng. Khóa theo thứ tự `easy, mid, hard, pro`, mỗi mức có `name, sp, err, react, deep, iq, read`, riêng Pro thêm `arm, pw`.
- `aiLevels()`: bản sao sửa được của `AI_LEVELS`. Game dùng cho `DIFF` vì Đánh giải đổi `err, react, sp, iq, read` theo vòng rồi trả lại từ `DIFF0`.
- `pickIntent(lvl, oz, az, rand)`: ý định cú đánh `'giu' | 'tan' | 'bat'`. `oz` là |z| của đối thủ gần lưới nhất, `az` là |z| của máy. Lấy đúng một số từ `rand()`, trước mọi nhánh. Mức khác `easy`, `mid` chơi như Khó (Pro dùng chung nhánh với Khó).
- `pickServe(lvl, rand)`: kiểu giao. Luôn lấy một số từ `rand()`, kể cả mức Dễ (luôn giữ bóng), để dòng ngẫu nhiên không lệch.
- `pickKind(intent, n, F, oz, h)`: chọn cú (`smash, dink, drop, drive, lob, short`) từ ý định, kiểu vung `n`, điểm chạm `F = {y, z}`, đối thủ `oz` và chiều cao người đánh `h`. Không ngẫu nhiên. `F.y` chỉ được đọc khi `n === 'smash'`, như bản cũ.

`rand` có dạng `Math.random`: hàm không tham số trả số trong [0, 1).

## Trong game

`site/index.html` giữ nguyên tên và chữ ký các hàm cũ, chỉ đọc vị trí trên sân rồi gọi lõi:

```js
const DIFF=aiLevels();
function aiIntent(A,lvl=diff){const O=foe(A);return pickIntent(lvl,Math.abs(O.holder.position.z),Math.abs(A.holder.position.z),Math.random)}
function aiServe(){return pickServe(diff,Math.random)}
function chooseKind(A,intent,n,F){return pickKind(intent,n,F,Math.abs(foe(A).holder.position.z),A.H)}
```

Mọi chỗ gọi (máy đánh, giao, gợi ý cú cho người chơi mức Dễ, Tự canh nhịp, Đánh giải) giữ nguyên. Các phần AI khác (`autoAim`, `AIMISS`, `botRead`, `assignRecv`, chạy theo bóng) chưa tách ở PR này.

## Kiểm tra

- `node --test "packages/shared/test/*.test.mjs"`: ví dụ cho bảng độ khó, từng ngưỡng của `pickIntent`, `pickServe`, `pickKind` và số lần lấy ngẫu nhiên.
- `node scripts/compare-ai-v77.mjs [số ca mỗi nhóm] [mốc git]`: so `DIFF`, `aiIntent`, `aiServe`, `chooseKind` của bản đang sửa với bản ở mốc git (mặc định tag `v77`) cho 4 mức × đơn/đôi, 50.000 ca mỗi nhóm, có các giá trị sát ngưỡng. Kết quả và số lần lấy số ngẫu nhiên sau mỗi lời gọi phải trùng. Thử cố ý đổi một ngưỡng, một số trong bảng độ khó, hay lấy số ngẫu nhiên sau nhánh Dễ thì công cụ báo khác.

## Bộ mô phỏng của Codex (`tests/v77.cjs` trên nhánh `day1/tests`)

Một mốc cắt mã đổi chữ, và cần truyền thêm bốn hàm của lõi:

| Chỗ | Cũ | Mới |
| --- | --- | --- |
| mốc cắt | `cut('const DIFF={easy:', 'function proOpen(')` | `cut('const DIFF=', 'function proOpen(')` |
| tham số `vm.compileFunction` | `...,'COURT','PHYS','stepBall']` | thêm `'aiLevels','pickIntent','pickServe','pickKind'` |
| lời gọi `factory(...)` | `...,shared.COURT,shared.PHYS,shared.stepBall)` | thêm `shared.aiLevels,shared.pickIntent,shared.pickServe,shared.pickKind` |

Mốc `cut('function aiIntent(', 'const canSmash=')` giữ nguyên. Ba thay đổi trên chạy được cả với v77/v.79 (bốn tham số mới khi đó không dùng tới). Với chúng, 1.000 trận `node tests/sim.cjs --all` (26.053 pha) cho kết quả trùng từng byte giữa bản này và main c82ed27.
