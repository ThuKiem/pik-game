# Tách giày trên tám tranh toàn thân thành từng phần (thân, cổ, lưỡi gà, dây, đế giữa, đế ngoài, gót, vòm)
# để site/portrait-shoe.mjs tô đúng theo ảnh món. Ghi site/full/<key>-g.png, chỉ gồm khung quanh hai chiếc giày:
#   đỏ = mã phần × 25, lục = độ sáng × 200 (nét mực, nếp, bóng giữ từ tranh), lam = chân (0 bên trái, 255 bên phải).
# Chạy tại gốc kho mã: python3 scripts/tach-phan-giay.py. Cần numpy, pillow. In ra bảng toạ độ để dán vào portrait-shoe.mjs.
# Tranh nhân vật đổi thì chạy lại. Sáu nhân vật đầu cùng kiểu giày, Minh và Lan cùng kiểu: điểm mồi viết theo Truu và Minh,
# các nhân vật khác suy ra từ những điểm mốc; ranh giới tự bám nét mực nên điểm mồi chỉ cần nằm trong mảng.
import heapq, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
THAN, CO, LUOI, DAY, GIUA, NGOAI, GOT, VOM, TAT = 1, 2, 3, 4, 5, 6, 7, 8, 9
# điểm mốc: mũi, nút dây, đỉnh gót, góc sau đế giữa, đáy đế, đỉnh lưỡi gà
MOC_NGANG = {
 'truu': [(184.5,1136.5),(265,1074),(326,1060),(336.7,1108),(227,1162.7),(266,1055)],
 'moon': [(215.5,1140.5),(289.3,1078.5),(347,1064),(358,1111),(258,1169),(289,1059)],
 'lyn': [(230.3,1139.5),(307.3,1073.7),(367,1057),(378,1105.7),(273.7,1167),(307,1054.3)],
 'su': [(208.3,1130),(292.5,1062),(358.3,1044),(373.3,1100),(256.7,1163.3),(291.7,1038.3)],
 'ian': [(167,1143),(235.5,1084),(284.5,1067.5),(300.5,1112.5),(203,1165.5),(232,1068)],
 'kens': [(174.5,1143.3),(252.5,1081.2),(312,1065.3),(324.5,1112.8),(218.7,1169),(251.2,1062.8)],
 'minh': [(144,1205.7),(232.5,1135.2),(300.3,1122.7),(317.8,1176.8),(180.3,1234.8),(247,1115.7)],
 'lan': [(195.3,1217.7),(280.3,1145.7),(345.7,1133.2),(361,1191.8),(237.3,1247.7),(295.7,1125.7)]}
# đỉnh lưỡi gà, nút dây, (góc mũi trái, phải | đáy), mép phải, mép trái, hai đầu dây dưới cùng
MOC_THANG = {
 'truu': [(488.5,1067.3),(489.8,1090.3),(488.5,1174.8),(516,1173),(540.5,1170.7),(456.8,1170.7),(478,1135.7),(514.3,1134.3)],
 'moon': [(512.2,1068.8),(513.5,1094.2),(509.7,1171.3),(538.8,1170.5),(563.8,1170.5),(480.5,1172),(500.2,1135.2),(538,1133)],
 'lyn': [(528.2,1061.8),(531.2,1084.8),(532.7,1173.2),(555.7,1172.3),(582,1165.7),(499,1165.7),(519,1132.3),(557,1129.3)],
 'su': [(514.2,1050),(514.2,1078),(516.7,1167.8),(540.8,1166.7),(574.7,1161.7),(472.5,1161.7),(498.3,1121.7),(543.3,1118.3)],
 'ian': [(451.5,1080.5),(452.5,1099.5),(440,1175.5),(467.5,1175.5),(493.5,1167),(417,1167),(436.5,1136.5),(469,1136.5)],
 'kens': [(467.2,1073.2),(468.5,1095),(468,1175),(493.8,1173.7),(518.3,1170.3),(435.5,1170.3),(456.3,1138.3),(493.3,1137)],
 'minh': [(469,1131.3),(470.7,1155.2),(519.5,1239.3),(427.7,1239.3),(473.2,1261.8),(451.5,1203),(493.2,1202.7)],
 'lan': [(506.5,1137.2),(509,1161.8),(555.2,1249.3),(468.7,1249.3),(511.5,1266.3),(490.2,1211),(531.5,1210.7)]}
# điểm mồi trên ảnh phóng 6 lần: (gốc ảnh x, giá trị x, gốc ảnh y, giá trị y)
O = {'tn': (138,200,66,1050), 'tt': (1354,500,66,1050), 'mn': (408,200,294,1150), 'mt': (1666,500,294,1150)}
MOI = {
 'tn': {THAN: [(75,540),(180,585),(300,625),(395,612),(150,500),(300,525),(415,525),(330,470),(420,475),(510,520),(560,480),(680,430),(750,350),(640,390),(560,440),(700,255),(790,290),(830,330),(790,440),(905,230),(480,560),(560,560),(465,505)],
  GOT: [(900,420),(930,350)], CO: [(690,205),(780,245),(840,265),(885,200),(895,140)], LUOI: [(560,110),(620,130),(580,170),(650,170)],
  TAT: [(700,110),(740,180),(820,220),(830,60),(640,70)], GIUA: [(270,680),(400,680),(500,630),(640,570),(740,515),(880,480),(960,450),(850,540)],
  NGOAI: [(60,630),(160,680),(300,722),(440,700),(515,665),(870,590),(955,545)], VOM: [(700,585),(740,560)]},
 'tt': {THAN: [(1200,690),(1340,700),(1500,680),(1165,770),(1200,810),(1350,775),(1490,775),(1540,740),(1140,640),(1200,610),(1300,615),(1420,612),(1500,610),(1160,500),(1455,500),(1095,350),(1150,560),(1480,560)],
  GIUA: [(1122,790),(1150,840),(1190,860),(1580,770),(1560,820),(1520,850),(1088,560)], NGOAI: [(1350,850),(1300,880),(1150,890),(1565,880),(1088,630)],
  GOT: [(1088,470)], CO: [(1140,290),(1100,275),(1415,262)], LUOI: [(1230,220),(1290,230),(1350,220),(1290,195)], TAT: [(1290,120),(1140,120),(1370,120),(1240,60)]},
 'mn': {THAN: [(100,620),(250,660),(420,630),(480,655),(250,560),(420,560),(240,505),(400,508),(560,560),(640,440),(530,480),(590,520),(700,530),(780,520),(780,380),(850,420),(880,500),(930,480),(780,280),(900,340),(1020,320),(670,510),(620,470),(720,560),(760,440),(720,400),(830,510),(900,440),(980,400),(600,590)],
  GOT: [(1060,440),(1050,380)], CO: [(790,227),(880,262),(980,300),(1045,240),(1055,200),(1015,175)], LUOI: [(690,180),(800,160),(780,210),(680,130)],
  TAT: [(850,90),(900,200),(960,230),(780,60),(960,100)], GIUA: [(60,650),(60,690),(200,735),(400,740),(200,705),(420,700),(650,650),(700,640),(900,560),(900,610),(1100,510),(1100,570)],
  NGOAI: [(100,760),(300,782),(500,775),(760,690),(1000,650),(1110,620)]},
 'mt': {THAN: [(1400,740),(1500,810),(1700,745),(1290,765),(1400,690),(1600,690),(1340,600),(1650,600),(1300,580),(1700,590),(1300,440),(1680,440),(1500,640),(1280,640),(1720,650)],
  GIUA: [(1262,800),(1300,870),(1500,890),(1500,865),(1700,870),(1757,800)], NGOAI: [(1260,900),(1500,940),(1750,900),(1350,935),(1650,935)],
  CO: [(1310,290),(1640,290)], LUOI: [(1400,250),(1480,200),(1560,250),(1480,285)], TAT: [(1460,120),(1370,120),(1570,120),(1460,60)]}}
# vùng có dây: phần sáng trong vùng là dây
VUNG_DAY = {
 'tn': [[(268,408),(310,370),(420,290),(500,245),(560,235),(560,350),(495,420),(440,465),(330,450)],[(368,255),(390,198),(530,186),(548,215),(500,245),(390,290)],[(535,190),(690,250),(672,272),(674,340),(625,372),(570,290),(545,230)],[(562,285),(600,330),(624,480),(600,492),(568,350)]],
 'tt': [[(1118,405),(1150,315),(1280,278),(1305,320),(1250,385),(1150,455)],[(1285,278),(1440,296),(1494,370),(1484,425),(1400,405),(1310,330)],[(1200,518),(1200,430),(1240,360),(1290,325),(1350,350),(1420,420),(1440,510),(1448,582),(1222,592)],[(1125,560),(1178,430),(1192,450),(1150,565)],[(1400,398),(1522,510),(1505,528),(1400,430)]],
 'mn': [[(296,462),(340,418),(400,338),(500,256),(580,228),(640,300),(664,350),(610,415),(552,464),(490,505),(330,478)],[(436,255),(480,196),(580,172),(622,195),(590,228),(460,285)],[(598,182),(782,270),(764,312),(720,328),(680,300),(620,228)],[(642,280),(682,310),(718,460),(696,474)]],
 'mt': [[(1282,395),(1310,326),(1460,292),(1520,292),(1662,326),(1694,392),(1640,414),(1520,352),(1470,352),(1320,418)],[(1368,622),(1363,500),(1400,420),(1440,368),(1540,368),(1602,430),(1628,520),(1632,624)]]}
# Ian đi giày trắng cả đế nên không có màu để tách đế ngoài: khoanh tay theo nét mảnh
DE_IAN = [((0,0,0,0), [(960,6882),(1020,6894),(1128,6918),(1164,6954),(1230,6966),(1332,6948),(1440,6906),(1512,6858),(1572,6822),(1650,6804),(1722,6792),(1794,6768),(1836,6762),(1836,7092),(960,7092)]),
 ((0,0,0,0), [(2472,6960),(2514,7032),(2562,7086),(2616,7101),(2646,7080),(2802,7080),(2832,7101),(2892,7086),(2940,7038),(2988,6960),(2988,7200),(2472,7200)])]
# khung quy về 0..1 của giày mẫu: mũi, gót, đỉnh, đáy
KHUNG = {'tn': (181,341,1050,1164), 'tt': (456,541,1067,1190), 'mn': (139,321,1115,1236), 'mt': (427,520,1131,1262)}
def mo(b, r):   # bỏ nét mảnh hơn 2r+1 điểm
    im = Image.fromarray((b*255).astype('uint8')); return np.asarray(im.filter(ImageFilter.MinFilter(2*r+1)).filter(ImageFilter.MaxFilter(2*r+1))) > 127
def xy(o, p): a, x, b, y = O[o]; return x + (p[0]-a)/6, y + (p[1]-b)/6
def khop(tu, den):
    A = np.c_[np.array(tu), np.ones(len(tu))]; return np.linalg.lstsq(A, np.array(den), rcond=None)[0]   # 3×2
def loang(gia, moi):
    # loang từ các điểm mồi, chỗ sáng trước, nét mực sau: hai mảng gặp nhau ngay trên nét mực
    nhan = moi.copy(); H, W = gia.shape; hang = []; n = 0
    for y, x in zip(*np.where(moi > 0)): heapq.heappush(hang, (int(gia[y, x]), n, y, x)); n += 1
    while hang:
        g, _, y, x = heapq.heappop(hang)
        for v, u in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
            if 0 <= v < H and 0 <= u < W and nhan[v, u] == 0: nhan[v, u] = nhan[y, x]; n += 1; heapq.heappush(hang, (max(g, int(gia[v, u])), n, v, u))
    return nhan
bang = {}
for k in MOC_NGANG:
    im = np.asarray(Image.open(f'site/full/{k}.webp').convert('RGBA')).astype(float); H, W = im.shape[:2]
    kieu, goc = ('m', 'minh') if k in ('minh', 'lan') else ('t', 'truu')
    X = [p[0] for p in MOC_NGANG[k]+MOC_THANG[k]]; Y = [p[1] for p in MOC_NGANG[k]+MOC_THANG[k]]
    x0, y0, x1, y1 = int(min(X))-12, int(min(Y))-14, min(W, int(max(X))+12), H
    a = im[y0:y1, x0:x1]; L = a[..., :3] @ [.299, .587, .114]; dac = a[..., 3] > 40
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1); sat = (mx-mn)/np.maximum(mx, 1)
    phan = np.zeros(L.shape, 'uint8'); chan = np.zeros(L.shape, 'uint8'); ma = []
    giua = int((MOC_NGANG[k][3][0] + MOC_THANG[k][5 if kieu == 't' else 3][0]) / 2) - x0
    for s, (o, moc) in enumerate([(kieu+'n', MOC_NGANG), (kieu+'t', MOC_THANG)]):
        M = khop(moc[goc], moc[k]); N = khop(moc[k], moc[goc]); u0, u1, v0, v1 = KHUNG[o]
        ma.append([[round(float(c), 6) for c in (N[0,0]/(u1-u0), N[1,0]/(u1-u0), (N[2,0]-u0)/(u1-u0))], [round(float(c), 6) for c in (N[0,1]/(v1-v0), N[1,1]/(v1-v0), (N[2,1]-v0)/(v1-v0))]])
        yy, xx = np.mgrid[y0:y1, x0:x1]; cx = xx*N[0,0]+yy*N[1,0]+N[2,0]; cy = xx*N[0,1]+yy*N[1,1]+N[2,1]
        do = lambda p: tuple(np.r_[xy(o, p), 1] @ M - [x0, y0])
        o1 = np.zeros(L.shape, bool); o1[:, :giua] = s == 0; o1[:, giua:] = s == 1
        moi = np.zeros(L.shape, 'int16')
        for ph, ds in MOI[o].items():
            for p in ds:
                x, y = do(p); x, y = int(round(x)), int(round(y))
                if not (0 <= y < L.shape[0] and 0 <= x < L.shape[1]): continue
                # dời mồi tới điểm ít nét mực nhất quanh đó
                c = L[max(0,y-2):y+3, max(0,x-2):x+3]; j = np.unravel_index(c.argmax(), c.shape) if ph not in (NGOAI, CO, GOT) else (min(2,y), min(2,x))
                y, x = max(0,y-2)+j[0], max(0,x-2)+j[1]; moi[max(0,y-1):y+2, max(0,x-1):x+2] = ph
        moi[0, dac[0] & o1[0]] = TAT; moi[(~dac) | ~o1] = -1
        gia = np.clip(255 - L, 0, 255).astype('uint8'); gia[~dac] = 255
        nhan = loang(gia, moi); nhan[(nhan == TAT) | (nhan < 0) | ~dac | ~o1] = 0
        # đế: trong mảng đế, chỗ vốn có màu hoặc sẫm là đế ngoài, còn lại là đế giữa
        de = (nhan == GIUA) | (nhan == NGOAI) | (nhan == VOM)
        if k == 'ian':
            (a0, b0, c0, d0), pl = DE_IAN[s]; t = Image.new('1', (L.shape[1], L.shape[0])); ImageDraw.Draw(t).polygon([(b0+(q[0]-a0)/6-x0, d0+(q[1]-c0)/6-y0) for q in pl], fill=1)
            nhan[de] = GIUA; nhan[de & np.asarray(t)] = NGOAI
        else:
            mau = mo(de & ((sat > .15) | (L < 150)), 2); nhan[de] = GIUA; nhan[mau] = NGOAI
            if k in ('truu', 'su', 'kens') and s == 0: nhan[mau & (sat > .38) & (L > 45) & (cx > 270) & (cx < 325)] = VOM
        # cổ giày vốn có màu: phần trắng dính theo là thân. Nét viền tất ở trên cổ giày thì bỏ
        trang = (nhan == CO) & (L > 175) & (sat < .12) & ~((kieu == 'm') & (cy < 1137)); nhan[trang] = THAN
        tran = {'tn': 1052, 'tt': 1079, 'mn': 1113, 'mt': 1145}[o]
        nhan[(nhan != LUOI) & (cy < tran)] = 0; nhan[(nhan == LUOI) & (cy < KHUNG[o][2]-1.5)] = 0
        for poly in VUNG_DAY[o]:
            t = Image.new('1', (L.shape[1], L.shape[0])); ImageDraw.Draw(t).polygon([do(p) for p in poly], fill=1); t = np.asarray(t)
            nhan[t & (L > 214) & (sat < .12) & (nhan > 0)] = DAY
        for _ in range(2):   # điểm lẻ (ít hơn 3 láng giềng cùng phần) theo phần đông nhất quanh nó
            dem = np.stack([sum(np.roll(np.pad(nhan == q, 1), (i, j), (0, 1))[1:-1, 1:-1].astype(int) for i in (-1,0,1) for j in (-1,0,1) if i or j) for q in range(9)])
            le = (nhan > 0) & (nhan != DAY) & (np.take_along_axis(dem, np.maximum(nhan, 0)[None], 0)[0] < 3); dem[0] = 0; dong = dem.argmax(0); nhan[le & (dem.max(0) > 0)] = dong[le & (dem.max(0) > 0)]
        d = nhan > 0; phan[d] = nhan[d]; chan[d] = s*255
    # độ sáng: mảng trắng so với trắng, mảng đã có màu so với màu của chính nó, nên màu cũ không lẫn vào màu mới
    sang = np.zeros(L.shape)
    for ph in range(1, 9):
        v = phan == ph
        if not v.any(): continue
        rieng = ph in (NGOAI, VOM); thuong = np.percentile(L[v], 80 if rieng else 85)
        chuan = np.full(L.shape, thuong if rieng else 245.)
        if not rieng:
            mau = v & (sat > .28) & (L > (38 if ph in (GOT, CO) else 70))
            if mau.sum() > 30: s0, l0 = np.median(sat[mau]), np.percentile(L[mau], 70); f = np.clip(sat/s0, 0, 1); chuan = 245*(1-f) + l0*f
        sang[v] = np.clip(L/chuan, 0, 1.22)[v]
    ra = np.dstack([phan*25, np.round(sang*200).astype('uint8'), chan]).astype('uint8')
    Image.fromarray(ra).save(f'site/full/{k}-g.png', optimize=True)
    bang[k] = [x0, y0, *ma]
print(json.dumps(bang, separators=(',', ':')))
