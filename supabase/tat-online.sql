-- TẮT KHẨN CẤP Online (xếp hạng 1v1, đôi 2v2, phòng riêng): ngừng cấp vé vào trận. Không đụng ví, đồ, MMR, kết quả.
-- Có tác dụng ngay với lượt vào hàng mới; trận đang đánh vẫn đánh xong và ghi kết quả. Bật lại: supabase/mo-online.sql
revoke execute on function public.pik_match_ticket(text) from authenticated;
select 'Online đã tắt: không cấp vé mới' ket_qua where not has_function_privilege('authenticated', 'public.pik_match_ticket(text)', 'execute');
