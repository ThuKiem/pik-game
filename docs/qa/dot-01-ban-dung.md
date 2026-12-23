# Đợt 01 · T1, M1

**T1.** Git trên Windows tự đổi xuống dòng nên mã băm trong `site/tai-nguyen.json` lệch.

| Bản clone với `core.autocrlf=true` | Tệp bị đổi sang CRLF | Kiểm thử | Sinh lại manifest |
|---|---|---|---|
| main v.203, trước sửa | 313 | 310/315, hỏng 5 ca (3 ca doi-court, 2 ca sw) | lệch 45 dòng |
| Nhánh này | 33, đều trong `app/` | đạt hết | không lệch |

- `.gitattributes` liệt kê từng đuôi văn bản là LF, từng đuôi nhị phân là `binary`. Không tệp nào trong Git bị đổi nội dung.
- Workflow mới `kiem-windows.yml` chạy đủ kiểm thử trên Windows thật ở mỗi PR.

**M1.** README bỏ chỉ dẫn ghép, thêm mục "Sửa game". Sáu script ghép cũ dừng với mã lỗi 2 khi đích nằm trong `site/`, và không ghi gì.

**Chưa kiểm:** clone tay trên máy Windows của Trung.

**Quay lui:** revert PR. Không đụng dữ liệu người chơi hay mã game.
