-- PIK! · Giải nhóm, Đợt 4 (bản 2.1): thể thức Phân hạng đầy đủ 8 người (12 trận, 3 vòng) và hai chế độ thời gian giải (nhanh / tự do) (docs/giai-dau-2-dot-4.md).
-- ĐÃ chạy trên Supabase thật ngày 25/12/2026, đối chiếu khớp cả 47 hàm gt_* và 7 bảng bật RLS.
-- Chỉ cập nhật hàm gt_han (hỗ trợ cfg.che_do='tu_do'), gt_lich (thêm thể thức fmt='ph' 8 người 12 trận) và nâng gt_get lên sv: 4.
-- Chạy lại được (idempotent). Tệp giai-nhom.sql đã gồm phần này.
-- Quay lui: chạy lại supabase/test/giai-nhom-truoc-dot-4.sql.
begin;

-- Mốc thời gian cấu hình tập trung (giây). Hỗ trợ hai chế độ:
-- che_do = 'nhanh' (mặc định, giữ nguyên Đợt 2): đánh trong một buổi.
-- che_do = 'tu_do' (Đợt 4): chơi nhiều ngày, ân hạn 30 phút, hạn xác nhận/tranh chấp 12 giờ.
create or replace function public.gt_han(p_cfg jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when coalesce(p_cfg->>'che_do','')='tu_do' then
    jsonb_build_object(
      'ket_noi_lai',60,
      'nhip_mat',15,
      'gian_doan',60,
      'cho_vang_truoc',900,       -- 15 phút chờ sau khi cả hai sẵn sàng
      'cho_vang_giua',600,        -- 10 phút chờ khi trận đang đánh mất mạng
      'an_han',1800,              -- 30 phút ân hạn sau khi báo vắng
      'tu_chot',30,               -- 30 giây tự chốt nếu tự nhận thua hoặc mốc chung khớp tỷ số cuối
      'cho_xac_nhan',43200,       -- 12 giờ chờ xác nhận / thống nhất tranh chấp
      'cho_chu_xu',43200,         -- +12 giờ dành cho chủ giải trung lập trước khi mở phân xử thay
      'huy_toi_da',2,             -- tối đa 2 lần hủy báo vắng mỗi trận
      'huy_giay',20,              -- giữ mặt ổn định >= 20 giây để hủy báo vắng
      'san_sang_hieu_luc',86400   -- xác nhận sẵn sàng có hiệu lực trong 24 giờ
    )
  else
    jsonb_build_object(
      'ket_noi_lai',60,
      'nhip_mat',15,
      'gian_doan',60,
      'cho_vang_truoc',600,       -- 10 phút chờ sau khi cả hai sẵn sàng
      'cho_vang_giua',300,        -- 5 phút chờ khi trận đang đánh mất mạng
      'an_han',900,               -- 15 phút ân hạn sau khi báo vắng
      'tu_chot',30,               -- 30 giây tự chốt nếu tự nhận thua hoặc mốc chung khớp tỷ số cuối
      'cho_xac_nhan',1800,        -- 30 phút chờ xác nhận / thống nhất tranh chấp
      'cho_chu_xu',1800,          -- +30 phút dành cho chủ giải trung lập trước khi mở phân xử thay
      'huy_toi_da',2,             -- tối đa 2 lần hủy báo vắng mỗi trận
      'huy_giay',20,              -- giữ mặt ổn định >= 20 giây để hủy báo vắng
      'san_sang_hieu_luc',7200    -- xác nhận sẵn sàng có hiệu lực trong 2 giờ
    )
  end $$;

-- Lịch đấu, kết quả hợp lệ và nhà vô địch:
-- Hỗ trợ rr (vòng tròn), ko (loại trực tiếp), gko (bảng + loại) và ph (Phân hạng đầy đủ 8 người: 3 vòng, 12 trận, mỗi người 3 trận).
create or replace function public.gt_lich(p_tour uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare t gt_tour; d int[]; n int; kq jsonb; ms jsonb:='[]'::jsonb; bg jsonb; e int[]; nx int[]; nhom int[]; h int[]; top jsonb:='[]'::jsonb;
  g int; i int; r int; p int; x int; y int; k text; c jsonb; champ int; xong boolean:=true; tb text;
  w0 int[]; l0 int[]; w1 int[]; l1 int[]; r2done boolean:=true;
begin
  select * into t from gt_tour where id=p_tour;
  tb:=t.cfg->>'tb';
  select array_agg(v::int order by o) into d from jsonb_array_elements_text(coalesce(t.draw,'[]'::jsonb)) with ordinality z(v,o);
  n:=coalesce(cardinality(d),0); if n<2 then return jsonb_build_object('m',ms,'champ',null); end if;
  select coalesce(jsonb_object_agg(mkey,jsonb_build_object('a',a,'b',b,'sa',sa,'sb',sb)),'{}'::jsonb) into kq from gt_match where tour_id=p_tour;
  if t.cfg->>'fmt'='rr' then
    ms:=gt_vong(d,'r',kq);
    if not exists(select 1 from jsonb_array_elements(ms) q where jsonb_typeof(q->'r')<>'object') then h:=gt_hang_v3(d,ms,tb); champ:=h[1]; end if;
    return jsonb_build_object('m',ms,'champ',champ);
  end if;
  if t.cfg->>'fmt'='ph' and n=8 then
    -- Phân hạng đầy đủ 8 người: xếp hạt giống [1,8, 4,5, 2,7, 3,6] giống KO 8.
    e:=array[d[1],d[8],d[4],d[5],d[2],d[7],d[3],d[6]];
    w0:=array[-1,-1,-1,-1]; l0:=array[-1,-1,-1,-1];
    for i in 0..3 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='p0-'||i; c:=gt_kq(kq,k,x,y);
      ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
      if c is not null then
        if (c->>'sa')::int>(c->>'sb')::int then w0[i+1]:=x; l0[i+1]:=y; else w0[i+1]:=y; l0[i+1]:=x; end if;
      end if;
    end loop;
    w1:=array[-1,-1,-1,-1]; l1:=array[-1,-1,-1,-1];
    -- Vòng 2: p1-0, p1-1 nhánh trên (tranh 1-4); p1-2, p1-3 nhánh dưới (tranh 5-8).
    for i in 0..3 loop
      if i<2 then x:=w0[2*i+1]; y:=w0[2*i+2]; else x:=l0[2*(i-2)+1]; y:=l0[2*(i-2)+2]; end if;
      k:='p1-'||i;
      if x<>-1 and y<>-1 then
        c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        if c is not null then
          if (c->>'sa')::int>(c->>'sb')::int then w1[i+1]:=x; l1[i+1]:=y; else w1[i+1]:=y; l1[i+1]:=x; end if;
        end if;
      end if;
    end loop;
    -- Vòng 3: p2-0 tranh 1-2 (Chung kết), p2-1 tranh 3-4, p2-2 tranh 5-6, p2-3 tranh 7-8.
    -- Chỉ chốt champ khi đủ cả 4 trận Vòng 3 để không cắt ngang các trận tranh hạng 3, 5, 7.
    for i in 0..3 loop
      if i=0 then x:=w1[1]; y:=w1[2];
      elsif i=1 then x:=l1[1]; y:=l1[2];
      elsif i=2 then x:=w1[3]; y:=w1[4];
      else x:=l1[3]; y:=l1[4]; end if;
      k:='p2-'||i;
      if x<>-1 and y<>-1 then
        c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        if c is null then r2done:=false;
        elsif i=0 then champ:=case when (c->>'sa')::int>(c->>'sb')::int then x else y end;
        end if;
      else
        r2done:=false;
      end if;
    end loop;
    return jsonb_build_object('m',ms,'champ',case when r2done then champ else null end);
  end if;
  if t.cfg->>'fmt'='ko' or t.cfg->>'fmt'='ph' then
    p:=2; while p<n loop p:=p*2; end loop;
    e:=array[1]; while cardinality(e)<p loop select array_agg(v order by o,u) into nx from (select s v,o,1 u from unnest(e) with ordinality z(s,o) union all select cardinality(e)*2+1-s,o,2 from unnest(e) with ordinality z(s,o)) q; e:=nx; end loop;
    for i in 1..p loop e[i]:=d[e[i]]; end loop;
  else
    g:=case when n<=11 then 2 else 4 end;
    for i in 0..g-1 loop
      select array_agg(d[j+1] order by j) into nhom from generate_series(0,n-1) j where case when (j/g)%2=1 then g-1-j%g else j%g end=i;
      bg:=gt_vong(nhom,'g'||i||'-',kq); ms:=ms||bg;
      if exists(select 1 from jsonb_array_elements(bg) q where jsonb_typeof(q->'r')<>'object') then xong:=false; end if;
      h:=gt_hang_v3(nhom,bg,tb); top:=top||jsonb_build_array(jsonb_build_array(h[1],h[2]));
    end loop;
    if not xong then return jsonb_build_object('m',ms,'champ',null); end if;
    select array_agg(coalesce((top->(z.v/2)->>(z.v%2))::int,-1) order by o) into e
      from unnest(case when g=2 then array[0,3,2,1] else array[0,3,4,7,2,1,6,5] end) with ordinality z(v,o);
  end if;
  r:=0;
  while cardinality(e)>1 loop
    nx:='{}';
    for i in 0..cardinality(e)/2-1 loop
      x:=e[2*i+1]; y:=e[2*i+2]; k:='k'||r||'-'||i;
      if coalesce(x,0)=-1 or coalesce(y,0)=-1 then nx:=array_append(nx,-1);
      elsif x is null or y is null then nx:=array_append(nx,coalesce(x,y));
      else c:=gt_kq(kq,k,x,y); ms:=ms||jsonb_build_object('k',k,'a',x,'b',y,'r',c);
        nx:=array_append(nx,case when c is null then -1 when (c->>'sa')::int>(c->>'sb')::int then x else y end);
      end if;
    end loop;
    e:=nx; r:=r+1;
  end loop;
  return jsonb_build_object('m',ms,'champ',nullif(e[1],-1));
end $$;

create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',4,
    'now',now(),'han',gt_han(t.cfg),'owner_slot',t.owner_slot,'owner_pend',t.owner_pend_slot,
    'created',t.created_at,'updated',t.updated_at,
    'players',coalesce((select jsonb_agg(jsonb_build_object(
      'slot',p.slot,'name',p.name,'ch',p.ch,'bot',p.bot,'av',p.av,'ready',p.ready,'seen',p.here_at,
      'here',case when p.here_at>now()-interval '40 seconds' then p.here_m end,
      'here_tu',case when p.here_at>now()-interval '40 seconds' then p.here_tu end) order by p.slot)
      from gt_player p where p.tour_id=t.id),'[]'::jsonb),
    'matches',coalesce((select jsonb_agg(jsonb_build_object(
      'k',m.mkey,'a',m.a,'b',m.b,'sa',m.sa,'sb',m.sb,'by',m.by,'ly',m.ly_do,
      'bo',m.bo_slot,'ta',m.thuc_a,'tb',m.thuc_b,'xu',m.xu_slot,'phien',m.phien,'luc',m.updated_at))
      from gt_match m where m.tour_id=t.id),'[]'::jsonb),
    'bao',coalesce((select jsonb_agg(jsonb_build_object(
      'k',o.mkey,'s',o.slot,'a',o.a,'b',o.b,'sa',o.sa,'sb',o.sb,'kieu',o.kieu,'ly',o.ly_do,'phien',o.phien,'luc',o.luc) order by o.id)
      from (select distinct on(mkey,slot) * from gt_bao where tour_id=t.id and not het order by mkey,slot,id desc) o),'[]'::jsonb),
    'moc',coalesce((select jsonb_agg(jsonb_build_object(
      'k',c.mkey,'phien',c.phien,'a',c.a,'b',c.b,'chung',c.chung,'a_cuoi',c.a_cuoi,'b_cuoi',c.b_cuoi,
      'rot_a',c.rot_a,'rot_b',c.rot_b,'lech_lan',c.lech_lan,'updated',c.updated_at))
      from gt_moc c where c.tour_id=t.id),'[]'::jsonb),
    'vang',coalesce((select jsonb_agg(jsonb_build_object(
      'k',v.mkey,'a',v.a,'b',v.b,'ss_a',v.ss_a,'ss_b',v.ss_b,'bat_dau',v.bat_dau,
      'a_cuoi',v.a_cuoi,'b_cuoi',v.b_cuoi,'a_tu',v.a_tu,'b_tu',v.b_tu,
      'bao_slot',v.bao_slot,'bao_kieu',v.bao_kieu,'bao_luc',v.bao_luc,'han',v.han,'huy_lan',v.huy_lan,
      'mo_a',v.mo_a,'mo_b',v.mo_b))
      from gt_vang v where v.tour_id=t.id),'[]'::jsonb),
    'nhat_ky',coalesce((select jsonb_agg(jsonb_build_object(
      'id',n.id,'k',n.mkey,'phien',n.phien,'s',n.slot,'loai',n.loai,'ct',n.chi_tiet,'luc',n.luc) order by n.id desc)
      from (select * from gt_nhat_ky where tour_id=t.id order by id desc limit 50) n),'[]'::jsonb))
  from gt_tour t where t.code=upper(p_code) $$;

-- ---------- quyền gọi ----------
revoke all on function
  public.gt_han(jsonb),
  public.gt_lich(uuid)
  from public,anon,authenticated;

grant execute on function
  public.gt_get(text)
  to anon,authenticated;

commit;
