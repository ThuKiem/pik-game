-- Bật lại việc cấp vé vào trận sau khi đã tắt bằng supabase/tat-online.sql. Chạy supabase/doi-soat.sql và mọi dòng 0 lỗi rồi mới bật.
grant execute on function public.pik_match_ticket(text) to authenticated;
select 'Online đã mở: cấp vé bình thường' ket_qua where has_function_privilege('authenticated', 'public.pik_match_ticket(text)', 'execute');
