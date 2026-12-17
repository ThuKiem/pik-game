# Three.js 0.170.0 dùng trong PIK!

Gói chép nguyên từ bản phát hành chính thức trên npm, không sửa dòng nào. Trang web (PWA) và ứng dụng Capacitor cùng đọc từ đường dẫn này qua importmap trong `site/index.html`, nên chơi được khi không có mạng và không cần CDN.

- Gói: `three@0.170.0` (https://www.npmjs.com/package/three/v/0.170.0)
- Mã toàn vẹn của gói trên npm: `sha512-FQK+LEpYc0fBD+J8g6oSEyyNzjp+Q7Ks1C568WWaoMRLW+TkNNWmenWeGgJjV105Gd+p/2ql1ZcjYvNiPZBhuQ==`
- Giấy phép: MIT, bản gốc ở `LICENSE` cạnh tệp này.

Chỉ chép các tệp game dùng (game nhập `three`, `GLTFLoader` và `BufferGeometryUtils`; `GLTFLoader` cần `BufferGeometryUtils`):

| Tệp | SHA-256 |
| --- | --- |
| build/three.module.min.js | 08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7 |
| examples/jsm/loaders/GLTFLoader.js | 45139faddd5aaf48ed2d62203d976e5cbd703db1a592de40527f9f6cf58abd44 |
| examples/jsm/utils/BufferGeometryUtils.js | c25b7930e570e9ec56173cd3b866ec8d2e10016630db3937efb439daf1cedbf6 |
| LICENSE | 4c40a1ef62450b857c3b2aaf294936304cd552d965fbcd9d32d4c5bcf4ba4454 |

Đổi phiên bản: tạo thư mục mới theo số phiên bản (ví dụ `site/lib/three/0.171.0/`), chép đúng các tệp trên từ gói npm cùng số, rồi sửa importmap. Thư mục theo phiên bản giúp bản lưu ngoại tuyến cũ không lẫn với bản mới. Thêm addon mới thì chép thêm tệp đó và các tệp nó nhập.
