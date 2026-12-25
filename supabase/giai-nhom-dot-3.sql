-- PIK! · Giải nhóm, Đợt 3: sẵn sàng phòng chờ và bảng phụ xét hòa vòng tròn cho giải mới (docs/giai-dau-2-dot-3.md).
-- ĐÃ chạy trên Supabase thật ngày 25/12/2026, đối chiếu khớp cả 47 hàm gt_*, 7 bảng bật RLS và cột gt_player.ready.
-- Chỉ thêm cột ready ở gt_player, thêm hàm gt_ss_sanh và gt_hang_v3 (giải cũ không có cfg.tb='mini' vẫn giữ thứ tự xét hòa cũ).
-- Chạy lại được (idempotent). Tệp giai-nhom.sql đã gồm phần này.
-- Quay lui: chạy lại supabase/test/giai-nhom-truoc-dot-3.sql. Cột ready để nguyên, không ảnh hưởng dữ liệu giải đã có.
begin;

alter table public.gt_player add column if not exists ready boolean not null default false;

-- Thứ tự xét hòa vòng tròn / vòng bảng:
-- p_mode = 'mini' (công bố trước giải từ Đợt 3): số trận thắng -> bảng phụ giữa nhóm hòa (trận thắng, hiệu số, tổng điểm trong nhóm hòa) -> hiệu số toàn bảng -> tổng điểm toàn bảng -> số ghế.
-- Khác (giải Đợt 1-2): giữ đúng gt_hang cũ (2 người hòa xét đối đầu, 3+ người xét hiệu số toàn bảng).
create or replace function public.gt_hang_v3(p_ds int[],p_tran jsonb,p_mode text) returns int[]
language sql immutable set search_path = public as $$
  with m as (select (x->>'a')::int a,(x->>'b')::int b,(x->'r'->>'sa')::int sa,(x->'r'->>'sb')::int sb
             from jsonb_array_elements(p_tran) x where jsonb_typeof(x->'r')='object'),
  p as (select a s,b o,sa f,sb c from m union all select b,a,sb,sa from m),
  t as (select s,(select count(*) from p where p.s=g.s and f>c) w,
               coalesce((select sum(f-c) from p where p.s=g.s),0) d,coalesce((select sum(f) from p where p.s=g.s),0) pf from unnest(p_ds) g(s)),
  u as (select t.*,count(*) over(partition by w) bang from t),
  b as (select u.*,
          case when (coalesce(p_mode,'')='mini' and u.bang>=2) or (coalesce(p_mode,'')<>'mini' and u.bang=2) then
            (select count(*) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w and p.f>p.c)
          else 0 end mw,
          case when coalesce(p_mode,'')='mini' and u.bang>=2 then
            coalesce((select sum(p.f-p.c) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w),0)
          else 0 end md,
          case when coalesce(p_mode,'')='mini' and u.bang>=2 then
            coalesce((select sum(p.f) from p join u v on v.s=p.o where p.s=u.s and v.w=u.w),0)
          else 0 end mpf
        from u)
  select array_agg(s order by w desc,mw desc,md desc,mpf desc,d desc,pf desc,s) from b $$;

create or replace function public.gt_lich(p_tour uuid) returns jsonb
language plpgsql stable set search_path = public as $$
declare t gt_tour; d int[]; n int; kq jsonb; ms jsonb:='[]'::jsonb; bg jsonb; e int[]; nx int[]; nhom int[]; h int[]; top jsonb:='[]'::jsonb;
  g int; i int; r int; p int; x int; y int; k text; c jsonb; champ int; xong boolean:=true; tb text;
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
  if t.cfg->>'fmt'='ko' then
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

create or replace function public.gt_create(p_name text,p_cfg jsonb,p_pname text,p_ch text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare c text; ok text; pk text; tid uuid; i int; al text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; mx int;
begin
  if coalesce(length(trim(p_name)),0)=0 or coalesce(length(trim(p_pname)),0)=0 then raise exception 'thiếu tên'; end if;
  mx:=coalesce((p_cfg->>'max')::int,8); if mx<3 or mx>16 then raise exception 'số người không hợp lệ'; end if;
  loop
    c:=''; for i in 1..6 loop c:=c||substr(al,1+floor(random()*length(al))::int,1); end loop;
    exit when not exists(select 1 from gt_tour where code=c);
  end loop;
  ok:=gt_key(); pk:=gt_key();
  insert into gt_tour(code,name,cfg,owner_hash) values(c,left(trim(p_name),40),p_cfg,gt_h(ok)) returning id into tid;
  insert into gt_player(tour_id,slot,name,ch,key_hash,ready,here_at) values(tid,0,left(trim(p_pname),14),left(p_ch,16),gt_h(pk),true,now());
  return jsonb_build_object('code',c,'owner',ok,'key',pk,'slot',0);
end $$;

create or replace function public.gt_nhan_chu(p_code text,p_key text,p_dong_y boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; p gt_player; cu int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state not in('lobby','play') then raise exception 'giải không đang mở'; end if;
  if t.owner_pend_slot is null then raise exception 'không có đề nghị chuyển quyền chủ giải'; end if;
  select * into p from gt_player where tour_id=t.id and slot=t.owner_pend_slot and not bot and key_hash=gt_h(p_key);
  if not found then raise exception 'bạn không phải người được đề nghị nhận quyền chủ giải'; end if;
  cu:=t.owner_slot;
  if coalesce(p_dong_y,false) then
    update gt_tour set owner_slot=p.slot,owner_hash=p.key_hash,owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    if t.state='lobby' then update gt_player set ready=true where tour_id=t.id and slot=p.slot; end if;
    perform gt_log(t.id,null,null,p.slot,'chuyen_chu',jsonb_build_object('tu',cu,'den',p.slot));
  else
    update gt_tour set owner_pend_slot=null,owner_pend_luc=null,updated_at=now(),ver=ver+1 where id=t.id;
    perform gt_log(t.id,null,null,p.slot,'tu_choi_chu',jsonb_build_object('tu',cu,'den',p.slot));
  end if;
  return public.gt_get(t.code);
end $$;

create or replace function public.gt_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code',t.code,'name',t.name,'cfg',t.cfg,'state',t.state,'draw',t.draw,'champ',t.champ,'ver',t.ver,'sv',3,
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

-- Khách hoặc chủ giải đánh dấu sẵn sàng trong phòng chờ (chỉ khi giải ở trạng thái lobby).
create or replace function public.gt_ss_sanh(p_code text,p_key text,p_ss boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare t gt_tour; g int;
begin
  select * into t from gt_tour where code=upper(p_code) for update;
  if not found or t.state<>'lobby' then raise exception 'giải không ở phòng chờ'; end if;
  select slot into g from gt_player where tour_id=t.id and not bot and key_hash=gt_h(p_key);
  if g is null and gt_la_chu(t,p_key) then g:=t.owner_slot; end if;
  if g is null then raise exception 'không có vé'; end if;
  update gt_player set ready=coalesce(p_ss,false),here_at=now()
   where tour_id=t.id and slot=g and (ready is distinct from coalesce(p_ss,false) or here_at is null or here_at<now()-interval '10 seconds');
  if found then update gt_tour set updated_at=now(),ver=ver+1 where id=t.id; end if;
  return public.gt_get(t.code);
end $$;

-- ---------- quyền gọi ----------
revoke all on function
  public.gt_hang_v3(int[],jsonb,text),
  public.gt_lich(uuid)
  from public,anon,authenticated;

grant execute on function
  public.gt_create(text,jsonb,text,text),
  public.gt_nhan_chu(text,text,boolean),
  public.gt_get(text),
  public.gt_ss_sanh(text,text,boolean)
  to anon,authenticated;

commit;
