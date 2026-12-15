# Vật lý bóng dùng chung (`packages/shared/src/physics.ts`)

Tách nguyên văn từ `phys()` của v77. Bước thời gian, hệ số và thứ tự phép tính giữ như cũ, nên kết quả trùng từng bit với v77.

## Giao diện

- `COURT = {W: 6.1, L: 13.41, K: 2.13}`: ngang sân, dài sân, khoảng lưới tới vạch bếp (mét). Lưới ở z = 0, phía người chơi z > 0.
- `PHYS = {G: 9.8, BR: 0.037, NETH: 0.89, KD: 0.035, KM: 0.0018, SUB: 1/240}`: trọng lực, bán kính bóng, cao lưới, cản gió, hệ số xoáy, bước con.
- `stepBall(s, dt, onBounce?)`: cho bóng `s = {p, v, w?, netted?}` bay thêm `dt` giây, sửa trực tiếp `s`. Mỗi lần nảy gọi `onBounce({x, y, z})` với bản sao vị trí nảy; hàm trả `true` thì dừng ngay.

Hai đối tượng đều bị đóng băng (`Object.freeze`). `p` và `v` chỉ cần ba trường `x, y, z`, nên dùng được cả `THREE.Vector3` lẫn đối tượng thường trên máy chủ.

Tốc độ tính bằng `Math.sqrt(x*x + y*y + z*z)`, đúng như `THREE.Vector3.length()` của three 0.170. `Math.hypot` cho kết quả lệch bit cuối ở khoảng 1 trên 5 ca thử.

## Trong game

`site/index.html` lấy `COURT` và `PHYS` từ `site/shared/pik-shared.js`:

```js
const {W,L,K}=COURT;
const {G,BR,NETH}=PHYS;
function phys(s,dt,onBounce){
 stepBall(s,dt,onBounce&&(q=>onBounce(new V3(q.x,q.y,q.z))));
}
```

Mọi chỗ gọi `phys()` (bay bóng, dự đoán, điểm nảy, đường xem trước, nhặt bóng) giữ nguyên.

## Kiểm tra

- `node --test "packages/shared/test/*.test.mjs"`: ví dụ cho hệ số, một bước con, nảy, backspin, chạm lưới.
- `node scripts/compare-phys-v77.mjs [số ca]`: so `phys()` hiện tại với `phys()` của tag `v77` trên 200.000 trạng thái bóng ngẫu nhiên, mọi số phải trùng từng bit. Thử cố ý đổi `KD`, `G` hoặc thay `Math.sqrt` bằng `Math.hypot` thì công cụ báo khác.

## Bộ mô phỏng của Codex (`tests/v77.cjs` trên nhánh `day1/tests`)

Ba mốc cắt mã đổi chữ, cần sửa khi chạy trên nhánh này:

| Mốc cũ | Mốc mới |
| --- | --- |
| `line('const W=6.1')` | `line('const {W,L,K}=COURT')` |
| `line('const G=9.8')` | `line('const {G,BR,NETH}=PHYS')` |
| `cut('const SUB=1/240', ...)` | `cut('function phys(', ...)` |

Và truyền thêm `COURT`, `PHYS`, `stepBall` từ `site/shared/pik-shared.js` vào hàm dựng, giống `scorePoint`.

Lớp `V3` của bộ mô phỏng tính `length()` bằng `Math.hypot`, khác three. Với 1.000 trận hiện tại kết quả vẫn trùng, nhưng nên đổi sang `Math.sqrt(x*x + y*y + z*z)` để khớp game thật.
