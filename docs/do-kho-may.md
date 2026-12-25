# Độ khó của máy trong trận với máy (Trung chốt 25/12/2026)

Áp dụng cho chơi nhanh, Đánh giải và World Tour. Bot xếp hạng online giữ nguyên (`AI_LEVELS`).

## Vì sao sửa

Bản cũ cho máy tự hỏng ngẫu nhiên mỗi cú (`AIMISS`: Vừa 5%, Khó 9%, Pro 10%), không xét bóng dễ hay khó. Mức này đặt ngày 14/12 để bù cho người chơi hay hỏng; từ 19/12 người chơi canh Chuẩn thì không hỏng nữa nhưng máy vẫn giữ mức cũ.

## Cách mới

- `pressureOf`: mức bị ép 0–1 từ tốc độ bóng tới, thời gian phản xạ, quãng phải chạy, độ với và độ thấp của bóng.
- `missChance`: hỏng theo mức bị ép. `missEasy` là bóng dễ, `missForced` là bị ép hết cỡ.
- `missShape`, `missBy`: kiểu hỏng hợp tình huống; ra ngoài vạch 12–50 cm hoặc chạm ngay dưới mép lưới.
- `pickPlay`, `pickAim`: Khó hay đập bóng cao, bị ép thì hay đỡ bổng; Pro gần như luôn đập, đánh vào chỗ trống, bị ép thì đỡ thấp về bếp, đổi Drop, Lob và đánh vào người khi đối thủ lên lưới. Vừa chọn cú như Khó cũ.
- `rampLevel`: vòng đầu của giải nhẹ hơn, không vòng nào vượt sức gốc của mức (mức Dễ giữ cách cũ).

## Số đo (người chơi giả lập, luật Nhanh, chạm 11, có Hỗ trợ chạy)

"Khá": canh Chuẩn khoảng 90%. "Mới": khoảng 72%. "Giỏi": khoảng 97%. "Bị ép" ở bảng này là phân loại thô theo tốc độ bóng, độ với, độ thấp và tốc độ chạy.

| Mức · người chơi | Thắng trước | Thắng sau | Điểm giành được trước → sau | Máy hỏng bóng dễ | Máy hỏng khi bị ép |
|---|---|---|---|---|---|
| Vừa · khá | 14/14 | 13/13 | 77% → 74% | 4,7% → 2,4% | 6,5% → 13,1% |
| Khó · khá | 14/14 | 8/16 | 70% → 51% | 7,0% → 1,2% | 11,3% → 8,0% |
| Pro · khá | 12/14 | 3/24 | 60% → 39% | 8,1% → 1,5% | 7,7% → 10,3% |
| Pro · giỏi | 14/14 | 8/8 | 79% → 75% | 9,6% → 2,5% | 9,1% → 10,0% |
| Khó · mới | 9/14 | 0/8 | 54% → 36% | 8,1% → 2,2% | 6,2% → 6,3% |
| Vừa · mới | chưa đo | 3/8 | 47% | 2,2% | 9,7% |

Đánh đôi (sau, người chơi khá, 6 trận mỗi mức): Vừa 5/6, Khó 3/6, Pro 2/6.

Giới hạn: số trận ít nên tỉ lệ thắng lệch được khá nhiều. "Pro · giỏi" và Pro đánh đôi đo ngay trước lần chỉnh nhỏ cuối của Pro; các dòng khác là thông số cuối. Người giả lập không cuống khi bị ép, nên pha bóng dài hơn người thật.

Trận dài hơn trước: Khó từ 5,8 lên khoảng 11 phút, Pro từ 5,8 lên khoảng 8 phút (thời gian trong trận giả lập).

## Chưa làm

Pro đoán bài khi người chơi lặp lại một kiểu đánh: để đợt sau, khi Trung đã đánh thử.
