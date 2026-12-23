-- Tạm bỏ hai nhiệm vụ cần trận xếp hạng khi Online chưa mở, vì người chơi không làm được (O2, FIX-197; Trung duyệt 23/12/2026).
-- Danh sách xoay vòng tự bỏ qua nhiệm vụ tắt: còn 5 nhiệm vụ ngày (3 mỗi ngày) và 3 nhiệm vụ tuần (2 mỗi tuần). Thưởng đã nhận giữ nguyên.
-- Chạy sau 20261217120000_nhiem_vu_pass.sql. Khi mở Online, bật lại:
--   update public.pik_quest_def set active = true where id in ('d_ranked_2', 'w_ranked_10');
update public.pik_quest_def set active = false where id in ('d_ranked_2', 'w_ranked_10');
