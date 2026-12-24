-- Phụ kiện mua lẻ vĩnh viễn qua pik_star_spend. Không tính thêm điểm khi đủ bộ.
insert into public.pik_star_shop(kind,id,price) values
 ('item','bang-sao',15), ('item','vo-sao',15), ('item','kinh-sao',15),
 ('item','bang-set',15), ('item','vo-set',15), ('item','kinh-set',15),
 ('item','bang-lua',15), ('item','vo-lua',15), ('item','kinh-lua',15)
on conflict (kind,id) do update set price=excluded.price,active=true;
