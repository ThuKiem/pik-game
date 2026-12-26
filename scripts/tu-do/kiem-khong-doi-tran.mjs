// Đồ ngoại hình không được đổi trận: chơi cùng trận (cùng hạt giống ngẫu nhiên) khi không mặc gì và khi mặc đủ các ô,
// rồi so quỹ đạo bóng, vị trí người, mặt vợt ở từng khung hình và kết quả cuối. Phải trùng tuyệt đối.
// Vợt, giày, bóng... có cộng chỉ số theo thiết kế (site/chi-so-do.mjs), nên so ở chế độ Đấu công bằng (pik_fair) để chỉ còn phần hình.
// Một trận nữa tắt chế độ này phải khác đi: chứng tỏ đồ thật sự có trong trận và phép so bắt được thay đổi.
// Dùng: node scripts/tu-do/kiem-khong-doi-tran.mjs [nhân vật,…]   (O=<ô,…> để chỉ mặc vài ô khi dò lỗi)
import { launch, openGame, fakeServer, KEYS, report } from './gia-lap.mjs';
import { catalog as wearables } from './gia-lap.mjs';

const only = process.argv[2], R = report('Không đổi trận'), env = await launch(), srv = fakeServer(), keys = only ? only.split(',') : KEYS;
const FULL = [
  { bo: 'bo-neon-dem', vot: 'vot-song-dien', giay: 'giay-de-neon', dau: 'mu-bucket', mat: 'kinh-the-thao', vet: 'vet-phao-hoa', cham: 'pock', mung: 'an-mung-xoay-vot', giao: 'giao-bong-tung-cao', intro: 'intro-buoc-ra-san', sticker: 'sticker-cau-cua-mieng-san-pickleball' },
  { bo: 'bo-cipu', vot: 'vot-guong-bac', giay: 'giay-may-trang', dau: 'mu-luoi-trai', mat: 'kinh-the-thao', vet: 'vet-lua', cham: 'pock', mung: 'an-mung-nhay-cang', giao: 'giao-bong-tung-cao', intro: 'intro-buoc-ra-san', sticker: 'sticker-bieu-cam-6-nhan-vat' },
];
for(const [i,set] of FULL.entries()){
  delete set.dau;delete set.mat;
  if(process.env.PIK69==='1')Object.assign(set,{
    bo:i?'bo-hoang-hon':'bo-ke-ca-ro',vot:i?'vot-rong-vang':'vot-kevlar-da-lop',giay:i?'giay-carbon-den':'giay-vang-kim',
    can:i?'quan-can-cau-vong':'quan-can-chanh',tay:'bang-tay-doi',tui:i?'balo-vot':'tui-giai-dau',
    bong:i?'bong-cau-vong':'bong-keo-hong',vet:i?'vet-hoa-dao':'vet-rong-lua',
    mung:i?'an-mung-nhay-sap':'an-mung-cui-chao',sticker:i?'sticker-tet':'sticker-meo-pickle'
  });
}
async function play(k, i, worn, lan = 0, fair = true) {
  const uid = 'tran-' + k + worn + lan + fair, { bo, ...rest } = process.env.O ? Object.fromEntries(process.env.O.split(',').map(s => [s, FULL[i % 2][s]])) : FULL[i % 2]; for (const { id } of wearables) srv.give(uid, id);
  const seed = worn ? { pik_fair: fair, pik_equip: { vot: 'vot-go', bong: null, giay: null, ao: null, pk: [], outfits: { owner: uid, byCharacter: { [k]: bo } }, cosmetics: { owner: uid, v: 1, byCharacter: { [k]: rest }, sets: {} } } } : { pik_fair: fair };
  const { page, context, errs } = await openGame(env, srv, { uid, size: [390, 700], hash: '#test,1,human,mid,std,moon,truu,bot', seed, init: 'Math.random=()=>.5;{const l=console.log;console.log=(...a)=>{if(a[0]==="POS")window.__xong=1;l(...a)}}' });
  await page.waitForFunction(() => window.__pik?.sim && window.__xong, null, { timeout: 60000 }); // chờ trận tự chạy của #test xong, không để hai trận chồng nhau
  const out = await page.evaluate(async ([k, dbl, steps]) => {
    const ai = k === 'truu' ? 'moon' : 'truu', opt = { diff: 'mid', rules: 'fast', dbl, me: k, ai };
    await window.__pik.sim({ ...opt, steps: 1 }); // tải sẵn mô hình
    let h = 2166136261, n = 0;
    // Trước vòng lặp trận còn việc bất đồng bộ (tải đồ, hỏi quyền), nên Math.random giữ nguyên 0,5 tới đúng lúc vòng lặp đồng bộ bắt đầu mới gieo hạt.
    let sown = false; Object.defineProperty(opt, 'steps', { get() { if (!sown) { sown = true; let a = 4242 + k.length; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } return steps; } });
    // ghi vết: băm trạng thái mô phỏng ở đầu mỗi khung hình (sau khi hiệu ứng đã trả lại tư thế)
    const buf = new Float64Array(1), bytes = new Uint8Array(buf.buffer), eat = x => { buf[0] = x; for (const b of bytes) h = Math.imul(h ^ b, 16777619); };
    window.__pik.trace = v => { for (const x of v) eat(x); n++; };
    const r = await window.__pik.sim(opt); window.__pik.trace = null;
    return { hash: h >>> 0, frames: n, r: JSON.stringify(r), worn: { ...window.__pik.wear.now() } };
  }, [k, KEYS.indexOf(k) % 4 === 3, +process.env.KHUNG || 9000]);
  await context.close(); return { ...out, errs };
}
const queue = keys.map((k, i) => [k, i]);
await Promise.all([1, 2].map(async () => { for (let q; (q = queue.shift());) {
  const [k, i] = q, [a, b, c] = await Promise.all([play(k, i, 0), play(k, i, 1), play(k, i, 0, 1)]), d = k === keys[0] && !process.env.O ? await play(k, i, 1, 0, false) : null;
  R.check(`${k}: phép thử lặp lại được (hai lần không mặc gì trùng nhau)`, a.hash === c.hash && a.r === c.r, [a.r, c.r]);
  R.check(`${k}: trận mặc đồ thật sự có đồ`, Object.keys(b.worn).length === (process.env.O ? process.env.O.split(',').filter(s => s !== 'bo').length : Object.keys(FULL[i%2]).filter(k=>k!=='bo'&&k!=='tui').length) && !Object.keys(a.worn).length, [a.worn, b.worn]);
  R.check(`${k}${KEYS.indexOf(k) % 4 === 3 ? ' (đánh đôi)' : ''}: ${a.frames} khung hình và kết quả trùng tuyệt đối`, a.frames > 200 && a.hash === b.hash && a.r === b.r, [a, b]);
  if (d) R.check(`${k}: bật chỉ số của đồ thì trận khác đi (phép so còn nhạy)`, d.hash !== a.hash, [a.hash, d.hash]);
  R.check(`${k}: không lỗi trang`, !a.errs.length && !b.errs.length, [...a.errs, ...b.errs]);
} }));
await env.close(); R.end();
