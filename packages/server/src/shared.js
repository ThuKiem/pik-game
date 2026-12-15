// Máy chủ dùng đúng tệp dựng mà trang web tải (site/shared/pik-shared.js), nên hai bên không thể chạy hai bản luật khác nhau.
// Kiểu lấy từ mã nguồn qua shared.d.ts. Sửa luật ở packages/shared/src rồi chạy npm run build.
export * from '../../../site/shared/pik-shared.js';
