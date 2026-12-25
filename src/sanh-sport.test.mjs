import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  formatStars,
  homeTopModel,
  homeStatsModel,
  findActiveCup,
  homeSlotModel,
  homePlayModel,
  homeModesModel,
  cycleCharKey,
  paddleLabel,
  resolveRosterAfterMeChange,
} from '../site/sanh-sport.mjs';

const HTML = fs.readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const BASE_CSS = fs.readFileSync(new URL('../site/sport-ui.css', import.meta.url), 'utf8');
const CSS = BASE_CSS + '\n' + fs.readFileSync(new URL('../site/sanh-sport.css', import.meta.url), 'utf8');

test('Hình ở sảnh: đăng nhập và có hình đại diện thì giữ hình đó khi đổi nhân vật, khách vẫn theo nhân vật', () => {
  const ma = 'v1-f03-s2-h03-c1-e03-m03-a00-t1-b1', acc = { uid: 'u1', email: 'tu@pik.test' };
  for (const charKey of ['moon', 'ian', 'lan']) {
    assert.equal(homeTopModel({ acc, charKey, avatarCode: ma }).avatarCode, ma);
    assert.equal(homeTopModel({ acc: null, charKey, avatarCode: ma }).avatarCode, '');
    assert.equal(homeTopModel({ acc: null, charKey, avatarCode: ma }).avatarKey, charKey);
    assert.equal(homeTopModel({ acc, charKey }).avatarCode, '');
    assert.equal(homeTopModel({ acc, charKey }).avatarKey, charKey);
  }
});

test('1. Thanh trên: phân tách tên người chơi với nhân vật, khách thấy lối đăng nhập, định dạng 1.250 Sao', () => {
  const guest = homeTopModel({ prefsName: '', acc: null, charKey: 'moon', wallet: 0, pend: 0 });
  assert.equal(guest.displayName, 'Khách');
  assert.equal(guest.avatarKey, 'moon');
  assert.equal(guest.showLoginHint, true);
  assert.equal(guest.loginHint, 'Đăng nhập');
  assert.equal(guest.starsText, '0');

  const namedGuest = homeTopModel({ prefsName: 'Trung', acc: null, charKey: 'ian', wallet: 120, pend: 0 });
  assert.equal(namedGuest.displayName, 'Trung');
  assert.equal(namedGuest.avatarKey, 'ian');
  assert.equal(namedGuest.showLoginHint, true);
  assert.equal(namedGuest.starsText, '120');

  const longUser = homeTopModel({
    prefsName: 'Nguyễn Minh Tú',
    acc: { uid: 'u1', email: 'tu@pik.test' },
    charKey: 'kens',
    wallet: 1250,
    pend: 15,
  });
  assert.equal(longUser.displayName, 'Nguyễn Minh Tú');
  assert.equal(longUser.displayName.length, 14);
  assert.equal(longUser.showLoginHint, false);
  assert.equal(longUser.starsText, '1.250');
  assert.equal(longUser.pendText, '+15');
  assert.equal(formatStars(100000), '100.000');
});

test('2. Thanh ngang & 3 chỉ số: luôn hiển thị WORLD TOUR · Sắp mở (tách cờ mở) và 3 chỉ số theo TRAIT.bar', () => {
  const rounds = [
    { name: 'Vòng bảng 1' },
    { name: 'Vòng bảng 2' },
    { name: 'Vòng bảng 3' },
    { name: 'Tứ kết' },
    { name: 'Bán kết' },
    { name: 'Chung kết' },
  ];
  const tours = {
    mid: { lvl: 'mid', dbl: false, groups: [[0, 1, 2, 3]], state: 'play', round: 3, retry: 1 },
    easy: { lvl: 'easy', dbl: false, groups: [[0, 1, 2, 3]], state: 'champ', round: 5, retry: 1 },
  };
  const cup = findActiveCup(tours, 'easy', false, rounds);
  assert.ok(cup);
  assert.equal(cup.lvl, 'mid');
  assert.equal(cup.roundName, 'Tứ kết');

  const soon = homeSlotModel({ activeCup: cup, learned: false, canInstall: true, worldTourOpen: false });
  assert.equal(soon.kind, 'tour-soon');
  assert.equal(soon.open, false);
  assert.equal(soon.label, 'WORLD TOUR');
  assert.equal(soon.actionText, '');
  assert.equal(soon.badge, '');
  assert.equal(soon.showChevron, false);
  assert.equal(soon.progressText, '');
  assert.equal(soon.avatarKey, '');
  assert.equal(soon.ariaLabel, 'WORLD TOUR');

  const opened = homeSlotModel({
    activeCup: null,
    learned: true,
    canInstall: false,
    worldTourOpen: true,
    worldTourProgress: { stageNum: 2, charName: 'Kens', charKey: 'kens' },
  });
  assert.equal(opened.kind, 'tour');
  assert.equal(opened.open, true);
  assert.equal(opened.actionText, 'Tiếp tục');
  assert.equal(opened.showChevron, true);
  assert.equal(opened.progressText, 'Chặng 2 · Kens');
  assert.equal(opened.avatarKey, 'kens');

  const st = homeStatsModel([58, 84, 55], 'Ian');
  assert.deepEqual(st.items.map(i => [i.label, i.value]), [['Tầm với', 58], ['Tốc độ', 84], ['Lực', 55]]);
  assert.match(st.ariaLabel, /Ian.*Tầm với 58.*Tốc độ 84.*Lực 55/);
});

test('3. Hàng chơi chính & lưới 2x2: giữ tên chuẩn và dòng phụ phản ánh trạng thái thật', () => {
  const p1 = homePlayModel({ dbl: false, diffName: 'Vừa', rulesName: 'Nhanh' });
  assert.equal(p1.title, 'ĐẤU VỚI MÁY');
  assert.equal(p1.fullSub, 'Đơn · Vừa · Nhanh');
  assert.equal(p1.shortSub, 'Đơn · Vừa');

  const p2 = homePlayModel({ dbl: true, diffName: 'Khó', rulesName: 'Chuẩn' });
  assert.equal(p2.fullSub, 'Đôi · Khó · Chuẩn');
  assert.equal(p2.shortSub, 'Đôi · Khó');

  const mNormal = homeModesModel({
    activeCup: { roundName: 'Tứ kết' },
    dailyState: { done: false, prog: 2 },
    dailyTask: { n: 5 },
    worldTourOpen: false,
  });
  assert.equal(mNormal.online.title, 'Online');
  assert.equal(mNormal.online.sub, 'Tạo / Nhập mã');
  assert.equal(mNormal.tour.title, 'Giải đấu');
  assert.equal(mNormal.tour.sub, '▶ Tiếp tục · Tứ kết');
  assert.equal(mNormal.tour.badge, true);
  assert.equal(mNormal.academy.title, 'Học viện');
  assert.equal(mNormal.academy.sub, '10 khoa · 60 bài');
  assert.equal(mNormal.daily.title, 'Thử thách');
  assert.equal(mNormal.daily.sub, 'Hôm nay · 2/5');

  const mNoCup = homeModesModel({ activeCup: null, dailyState: { done: true, prog: 1 }, dailyTask: { n: 1 } });
  assert.equal(mNoCup.tour.sub, 'Cúp · Giải nhóm');
  assert.equal(mNoCup.tour.badge, false);
  assert.equal(mNoCup.daily.sub, '✓ Xong hôm nay');
  assert.equal(mNoCup.daily.done, true);

  const mGroupWait = homeModesModel({
    activeCup: { roundName: 'Tứ kết' },
    groupAlert: { urgent: true, label: '● Chi đang chờ vào trận' },
    dailyState: { done: false, prog: 0 },
    dailyTask: { n: 1 },
  });
  assert.equal(mGroupWait.tour.sub, '● Chi đang chờ vào trận');
  assert.equal(mGroupWait.tour.badge, true);
  assert.equal(mGroupWait.tour.urgent, true);
});

test('4. Đổi nhân vật đủ 6 người và đọc đúng tên vợt đang trang bị', () => {
  const chars = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens'];
  let cur = 'moon';
  const visited = [cur];
  for (let i = 0; i < chars.length; i++) {
    cur = cycleCharKey(chars, cur, 1);
    visited.push(cur);
  }
  assert.deepEqual(visited, ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'moon']);
  assert.equal(cycleCharKey(chars, 'moon', -1), 'kens');

  const items = [
    { id: 'vot-go', name: 'Vợt gỗ' },
    { id: 'vot-carbon', name: 'Vợt Carbon' },
  ];
  assert.equal(paddleLabel('vot-go', items), 'Vợt gỗ');
  assert.equal(paddleLabel('vot-carbon', items), 'Vợt Carbon');
});

test('5. Hồi quy HTML/CSS sảnh Sport & luồng Tùy chỉnh: đủ ID điều hướng, 3 chỉ số, WORLD TOUR Sắp mở, Setup/Pick Sport', () => {
  const m = HTML.match(/<section class="scr home sp-home" id="home"[\s\S]*?<\/section>/);
  assert.ok(m, 'Phải có section #home.sp-home');
  const homeHtml = m[0];

  for (const id of [
    'hAcc', 'hMeImg', 'hMeName', 'hAccHint', 'hStar', 'hStarVal', 'hWal', 'hSet',
    'hCups', 'hCharHit', 'hBig', 'hStats', 'hStReach', 'hStSpeed', 'hStPower',
    'hPrevCh', 'hMe', 'hHero', 'hNextCh', 'hPad', 'hPadName',
    'hSlot', 'hTourSlot', 'hCupResume', 'bNew', 'bQuick', 'qSub', 'bVsAI',
    'bMp0', 'bTour', 'bPrac', 'bDaily', 'bOnl',
  ]) {
    assert.ok(homeHtml.includes(`id="${id}"`), `Thiếu ID điều hướng #${id} trong #home`);
  }

  assert.ok(homeHtml.includes('id="hTourSlot"') && homeHtml.includes('aria-disabled="true"') && homeHtml.includes('aria-label="WORLD TOUR"'), 'Thanh WORLD TOUR phải luôn hiển thị ở trạng thái chưa khả dụng với tên truy cập WORLD TOUR');
  assert.ok(!/Sắp mở/i.test(homeHtml), 'Không được có chữ Sắp mở trên thanh WORLD TOUR ở trang chủ');
  assert.match(homeHtml, /id="bOnl"\s+disabled\s+hidden/, 'Nút Online Xếp hạng thử nghiệm phải mặc định ẩn');
  assert.ok(!/\sstyle="/i.test(homeHtml), 'Không viết style= inline trong #home.sp-home');

  assert.ok(HTML.includes('<section class="scr sp-sub" id="pick" hidden>'), '#pick phải gắn class sp-sub');
  assert.ok(HTML.includes('<section class="scr sp-sub" id="setup" hidden>'), '#setup phải gắn class sp-sub');
  assert.ok(HTML.includes('id="suBack" data-back="home"'), '#setup phải quay lại thẳng #home');
  assert.ok(HTML.includes('id="suMeBtn"'), '#setup phải có nút đổi nhân vật #suMeBtn');
  assert.ok(HTML.includes("$('bVsAI').onclick=()=>show('setup')"), 'Tùy chỉnh (#bVsAI) phải mở thẳng #setup');

  const gridIdx = [
    homeHtml.indexOf('>Online<'),
    homeHtml.indexOf('>Giải đấu<'),
    homeHtml.indexOf('>Học viện<'),
    homeHtml.indexOf('>Thử thách<'),
  ];
  assert.ok(gridIdx.every(i => i > 0), 'Phải đủ 4 tên menu: Online, Giải đấu, Học viện, Thử thách');
  assert.ok(gridIdx[0] < gridIdx[1] && gridIdx[1] < gridIdx[2] && gridIdx[2] < gridIdx[3], 'Đúng thứ tự lưới 2x2');

  assert.ok(HTML.includes('<link rel="stylesheet" href="sanh-sport.css">'), 'Nạp stylesheet sanh-sport.css');
  assert.ok(CSS.includes('--sp-lime:') && CSS.includes('--sp-cta-bg:') && CSS.includes('--sp-bg-court:'), 'Dùng CSS variables cho giao diện Sport');
  assert.ok(CSS.includes('--sp-tap: 44px'), 'Giữ chuẩn vùng chạm tối thiểu 44px');
  const walRule = CSS.match(/#home\.sp-home #hWal\.sp-wardrobe\s*\{[\s\S]*?\}/);
  assert.ok(walRule, 'Phải có quy tắc #home.sp-home #hWal.sp-wardrobe');
  assert.ok(!/clip-path\s*:/i.test(walRule[0]), 'Nút Tủ đồ #hWal không được dùng clip-path cắt góc làm đứt viền');
  assert.ok(walRule[0].includes('border-radius: var(--sp-rad)'), 'Nút Tủ đồ #hWal phải bo đều 4 góc đồng bộ cụm Sao/Cài đặt');
});

test('6. Bảo toàn đội hình khi thử/hủy/xác nhận đổi nhân vật (Đơn & Đôi, mở từ sảnh và Thiết lập trận)', () => {
  const chars = ['moon', 'truu', 'lyn', 'su', 'ian', 'kens'];
  const origSingle = { me: 'moon', ai: 'ian', mate: 'kens', ai2: 'lyn' };

  // Thử qua Ian nhưng cuối cùng xác nhận Lyn -> đối thủ Ian KHÔNG bị mất (Lyn đấu Ian)
  const singleToLyn = resolveRosterAfterMeChange(origSingle, 'lyn', chars, false);
  assert.equal(singleToLyn.me, 'lyn');
  assert.equal(singleToLyn.ai, 'ian');

  // Chọn đúng nhân vật đang là đối thủ (Ian) -> hoán đổi đối thủ về Moon (Ian đấu Moon)
  const singleToIan = resolveRosterAfterMeChange(origSingle, 'ian', chars, false);
  assert.equal(singleToIan.me, 'ian');
  assert.equal(singleToIan.ai, 'moon');

  // Chế độ Đôi: Moon & Kens đấu Ian & Lyn
  // Chọn Su (không trùng ai) -> giữ nguyên Kens, Ian, Lyn
  const dblToSu = resolveRosterAfterMeChange(origSingle, 'su', chars, true);
  assert.deepEqual(dblToSu, { me: 'su', mate: 'kens', ai: 'ian', ai2: 'lyn' });

  // Chế độ Đôi: chọn Ian (trùng ai) -> mate Kens & ai2 Lyn giữ nguyên, chỉ ai đổi sang Moon, 4 người đôi một khác nhau
  const dblToIan = resolveRosterAfterMeChange(origSingle, 'ian', chars, true);
  assert.deepEqual(dblToIan, { me: 'ian', mate: 'kens', ai: 'moon', ai2: 'lyn' });
  assert.equal(new Set([dblToIan.me, dblToIan.mate, dblToIan.ai, dblToIan.ai2]).size, 4);

  // Chế độ Đôi: chọn Kens (trùng đồng đội mate) -> ai Ian & ai2 Lyn giữ nguyên, chỉ mate đổi sang Moon
  const dblToKens = resolveRosterAfterMeChange(origSingle, 'kens', chars, true);
  assert.deepEqual(dblToKens, { me: 'kens', mate: 'moon', ai: 'ian', ai2: 'lyn' });
});

test('Sport B dùng tài sản ngoại tuyến, mọi kiểu chữ nội bộ đều có trong kho', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../site/tai-nguyen.json', import.meta.url)));
  const resources = new Set(manifest.tep.map(([path]) => path));
  const fonts = fs.readFileSync(new URL('../site/fonts/local.css', import.meta.url), 'utf8');
  const files = [...fonts.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => 'fonts/' + m[1]);
  assert.ok(files.some(f => f.includes('vietnamese')));
  for (const path of ['sport-b.css','san/park-sun.webp','fonts/local.css',...files]) {
    assert.ok(resources.has(path), path);
  }
});

test('Sport B giữ đủ lối vào và dùng một bộ chọn nhân vật cho PC và điện thoại', () => {
  for (const key of ['pcRoster','hNextCh','hPrevCh','suMeBtn','vsMate','vsAi2','bCourt','suLevelHelp','bGo','bWatch','bResume','bAgain']) {
    assert.equal(HTML.split('id="'+key+'"').length, 2, key);
  }
  assert.ok(HTML.includes('selectSportChar(cycleCharKey('));
  assert.ok(HTML.includes('b.onclick=()=>selectSportChar(id)'));
  assert.ok(HTML.includes('worldTourOpen:false'));
});
