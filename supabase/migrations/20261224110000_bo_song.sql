-- Bộ Sóng chuyển sang mua lẻ. Basic do game cấp sẵn, không bán.
insert into public.pik_star_shop(kind,id,price) values
 ('item','bang-song',15), ('item','vo-song',15), ('item','kinh-song',15)
on conflict (kind,id) do update set price=excluded.price,active=true;
