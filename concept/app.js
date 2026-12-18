/* ==========================================================================
   PIK! — Phương án B: Sport thế hệ mới (Bước 1 · #119 theo plan125.md)
   Bản cập nhật theo toàn bộ quyết định duyệt từng màn (1–6) của Trung:
   - Cụm nút đầu trang liền khối cắt chéo hình bình hành (Sảnh dọc liền mạch, Ngang/PC gọn hai đầu).
   - Bỏ khung chọn vợt ở giao diện chính; ẩn bảng chỉ số trên Sảnh dọc/ngang (bấm nhân vật mới xem);
     Sảnh PC giữ 3 cột (bỏ 2 ô Vợt/Lối chơi).
   - WORLD TOUR đưa lên trên ĐẤU VỚI MÁY; 4 ô chế độ luôn xếp lưới 2×2; ghi gọn "Danh hiệu: 235".
   - Thiết lập trận: avatar cặp đấu lớn hơn, công tắc & nút đáy (Vào sân / Xem máy đấu) cắt chéo
     hình bình hành, rút gọn thẻ mức AI, chọn Nhân vật & Sân dạng vuốt ngang xoay vòng tròn.
   - Cảnh trận HUD: tách đôi khung tỷ số sang hai bên, thanh Hứng khởi bỏ chữ SPEED UP và dài bằng
     đúng khung tỷ số bên trái; giữ đủ 4 nút tiện ích (chuyển 2×2 khi ngang/hẹp); Slice nút tròn
     đồng bộ >= 44px; bỏ chữ VÙNG CẤM VOLLEY giữa sân; PC ẩn Joystick cảm ứng.
   - Kết quả trận: khóa tràn lớp nền mờ, không cắt đầu thẻ ở 320/568, gợi ý 1 dòng ngắn, đủ 2 avatar
     khi đánh Đôi, giữ 3 nút đáy đồng bộ ngôn ngữ cắt chéo hình bình hành.
   ========================================================================== */
(function () {
  'use strict';

  var CHARS = {
    ian: {
      id: 'ian', name: 'Ian', age: '15 tuổi',
      bar: [58, 84, 55],
      spName: 'Speed Up',
      spDesc: 'Đầy Hứng khởi: cú Tấn công gần lưới tăng tốc bất ngờ vào khoảng trống.',
      note: 'Nhanh, khéo, tăng tốc bất ngờ'
    },
    moon: {
      id: 'moon', name: 'Moon', age: '22 tuổi',
      bar: [65, 72, 65],
      spName: 'Perfect Shot',
      spDesc: 'Vòng nhịp rộng hơn 40%. Đầy Hứng khởi: Tấn công/Lob rơi đúng góc xa.',
      note: 'Nhanh, dễ canh Chuẩn'
    },
    truu: {
      id: 'truu', name: 'Truu', age: '25 tuổi',
      bar: [90, 60, 90],
      spName: 'Thunder Smash',
      spDesc: 'Đầy Hứng khởi: cú Tấn công kế tiếp nhanh hơn 30%, ép sân cực mạnh.',
      note: 'Tay dài, đánh mạnh nhất'
    },
    lyn: {
      id: 'lyn', name: 'Lyn', age: '10 tuổi',
      bar: [54, 92, 45],
      spName: 'Flash Volley',
      spDesc: 'Phản xạ Volley nhanh ở lưới. Đầy Hứng khởi: cắm chéo góc rất nhanh.',
      note: 'Chạy rất nhanh, vô lê giỏi'
    },
    su: {
      id: 'su', name: 'Su', age: '6 tuổi',
      bar: [35, 78, 32],
      spName: 'Net Dink',
      spDesc: 'Đầy Hứng khởi: cú Giữ bóng kế tiếp là quả Dink sát lưới nảy cực thấp.',
      note: 'Nhỏ nhất, bỏ nhỏ khéo'
    },
    kens: {
      id: 'kens', name: 'Kens', age: '17 tuổi',
      bar: [74, 76, 76],
      spName: 'Rocket Drive',
      spDesc: 'Đầy Hứng khởi: Drive xoáy lên cực nhanh, cắm sát vạch cuối sân.',
      note: 'Toàn diện, ép bóng cuối sân'
    }
  };
  var CHAR_KEYS = ['ian', 'moon', 'truu', 'lyn', 'su', 'kens'];

  var COURTS = {
    park:    { id: 'park',    name: 'Công viên',    sub: 'Ngoài trời · Nắng nhẹ', img: 'park-sun.webp',    surface: '#317fba', kitchen: '#589fc5', apron: '#1f5e48' },
    hall:    { id: 'hall',    name: 'Nhà thi đấu',  sub: 'Trong nhà · Khán đài',  img: '../site/courts/hall.jpg',    surface: '#2259a8', kitchen: '#4999de', apron: '#8f6741' },
    lantern: { id: 'lantern', name: 'Phố đèn lồng', sub: 'Buổi tối · Phố cổ',     img: '../site/courts/lantern.jpg', surface: '#167a63', kitchen: '#39a38b', apron: '#7f2c22' },
    ciputra: { id: 'ciputra', name: 'Cipu',         sub: 'Khu đô thị · Biệt thự', img: '../site/courts/ciputra.jpg', surface: '#4e50ad', kitchen: '#7d80d9', apron: '#266b47' }
  };
  var COURT_KEYS = ['park', 'hall', 'lantern', 'ciputra'];

  var DIFFS = [
    { id: 'easy', name: 'Dễ',  pips: 1 },
    { id: 'mid',  name: 'Vừa', pips: 2 },
    { id: 'hard', name: 'Khó', pips: 3 },
    { id: 'pro',  name: 'Pro', pips: 4, locked: true }
  ];

  var SCREENS = {
    'home-portrait':  { label: '1. Sảnh dọc',      defaultVp: '390x844',  note: 'Thanh đầu liền khối cắt chéo hình bình hành, sân khấu thoáng (bấm nhân vật xem chỉ số), WORLD TOUR trên ĐẤU VỚI MÁY, lưới 2×2 rõ chữ.' },
    'home-landscape': { label: '2. Sảnh ngang',     defaultVp: '844x390',  note: 'Chia đôi 44/56: hộp tài khoản gọn góc trái, cụm Sao/Tủ đồ hình bình hành góc phải, WORLD TOUR trên cùng, không tràn ở 568×320.' },
    'home-pc':        { label: '3. Sảnh PC',        defaultVp: '1366x768', note: '3 cột Esports Broadcast: Cột trái chỉ số & 6 nhân vật (bỏ ô vợt), Cột giữa toàn thân, Cột phải WORLD TOUR trên ĐẤU VỚI MÁY + phím tắt.' },
    'setup':          { label: '4. Thiết lập trận', defaultVp: '390x844',  note: 'Avatar cặp đấu lớn, công tắc & nút Vào sân / Xem máy đấu cắt chéo hình bình hành, mức AI rút gọn, chọn Nhân vật & Sân xoay vòng tròn.' },
    'match-hud':      { label: '5. Cảnh trận HUD',  defaultVp: '390x844',  note: 'Khung tỷ số tách đôi hai bên + thanh vạch Hứng khởi dài bằng khung trái, 4 nút tiện ích xếp 2×2 khi chật, Slice tròn >= 44px, PC ẩn Joystick.' },
    'result':         { label: '6. Kết quả trận',   defaultVp: '390x844',  note: 'Không thanh cuộn thừa, không cắt đầu thẻ ở 320×568 & 568×320, gợi ý 1 dòng ngắn, đủ 2 avatar khi Đôi, 3 nút đáy đồng bộ hình bình hành.' },
    'gallery':        { label: 'Tổng quan 6 màn',   defaultVp: 'gallery',  note: 'Xem nhanh toàn bộ 6 màn đã cập nhật theo duyệt của Trung. Bấm vào bất kỳ màn nào để mở chi tiết.' }
  };

  var VIEWPORTS = {
    '390x844':  { w: 390,  h: 844, cls: 'vp-390',               label: '390×844 (Dọc chuẩn)' },
    '320x568':  { w: 320,  h: 568, cls: 'vp-320',               label: '320×568 (Dọc nhỏ)' },
    '844x390':  { w: 844,  h: 390, cls: 'vp-844 is-landscape',  label: '844×390 (Ngang chuẩn)' },
    '568x320':  { w: 568,  h: 320, cls: 'vp-568 is-landscape',  label: '568×320 (Ngang thấp)' },
    '1366x768': { w: 1366, h: 768, cls: 'vp-1366 is-pc',        label: '1366×768 (PC)' }
  };

  var state = {
    screen: 'home-portrait',
    vp: '390x844',
    charId: 'ian',
    oppId: 'truu',
    mateId: 'moon',
    opp2Id: 'kens',
    setupRole: 'opp1',  // 'opp1' | 'mate' | 'opp2' (cho chọn xoay vòng khi đánh Đôi)
    courtId: 'park',
    diffId: 'mid',
    rules: 'std',       // 'std' | 'fast'
    doubles: false,
    controls: 's5',     // 's5' | 's3'
    account: 'signed',  // 'guest' | 'signed' | 'long14'
    stars: 1250,
    offline: false,
    installed: true,
    cupActive: false,
    resultWin: true,
    safeArea: false,
    kitchenAlert: true,
    statsOpen: false,   // Chỉ hiện bảng chỉ số trên Sảnh dọc/ngang khi bấm vào nhân vật
    mcmdIdx: 0,
    barHidden: false
  };

  var MCMDS = ['Đồng đội: Tự động', 'Đồng đội: ↑ Lên lưới', 'Đồng đội: ↓ Lót sau'];

  function fmtStars(n) {
    return String(Math.max(0, Math.floor(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function playerName() {
    if (state.account === 'guest') return 'Khách';
    if (state.account === 'long14') return 'NguyễnTrungPro';
    return 'Trung';
  }

  function accountHint() {
    if (state.account === 'guest') return { text: 'Đăng nhập', signed: false };
    return { text: state.offline ? 'Offline' : 'Tài khoản PIK!', signed: true };
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var IC = {
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.4l2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.2l-5.81 3.07 1.11-6.47-4.7-4.58 6.5-.94z"/></svg>',
    shirt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M10.2 5.2a1.9 1.9 0 1 1 3.5.9c-.3.5-.9.9-1.7 1.3V9"/><path fill="currentColor" d="M8.6 8.6L4.2 11l1.8 3.2 2-.9V20h8v-6.7l2 .9 1.8-3.2-4.4-2.4-1.3 1.4a2.8 2.8 0 0 1-4.2 0L8.6 8.6z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5.2v13.6c0 1 1.1 1.6 1.9 1.1l10.6-6.8c.8-.5.8-1.7 0-2.2L8.9 4.1C8.1 3.6 7 4.2 7 5.2z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="11" cy="17" r="2" fill="currentColor"/></svg>',
    users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 19c0-3 2.5-4.8 6-4.8s6 1.8 6 4.8"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.5c2.2.2 4.2 1.4 4.5 4.5"/></svg>',
    trophy: '<svg class="b-ic-trophy" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v4a6 6 0 0 1-12 0V4z"/><path d="M6 6H3v2a3 3 0 0 0 3 3M18 6h3v2a3 3 0 0 1-3 3M12 14v5M8 19h8"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3.2v3.2M16 3.2v3.2M3.5 9.8h17"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8h.01"/></svg>',
    lock: '<svg class="b-tour-lock" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="3.5" height="11" rx="1" fill="#ffffff"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1" fill="#ffffff"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>',
    exit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10L11 3.5V7.5C16 7.5 20 11 20 20C18 15 15 13 11 13V16.5Z"/></svg>',
    ball: '<svg class="pk-logo-ball" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#d4ff2a" stroke="#0a1224" stroke-width="3.6"/><g fill="#8ab00b"><circle cx="24" cy="13" r="2.8"/><circle cx="15" cy="19" r="2.8"/><circle cx="33" cy="19" r="2.8"/><circle cx="24" cy="24" r="2.8"/><circle cx="16" cy="31" r="2.8"/><circle cx="32" cy="31" r="2.8"/><circle cx="24" cy="36" r="2.5"/></g></svg>'
  };

  function diffLabel() {
    var d = DIFFS.find(function (x) { return x.id === state.diffId; });
    return d ? d.name : 'Vừa';
  }

  function ensureDistinctRoster() {
    var used = [state.charId];
    if (used.indexOf(state.oppId) >= 0) {
      state.oppId = CHAR_KEYS.find(function (k) { return used.indexOf(k) < 0; }) || 'truu';
    }
    used.push(state.oppId);
    if (used.indexOf(state.mateId) >= 0) {
      state.mateId = CHAR_KEYS.find(function (k) { return used.indexOf(k) < 0; }) || 'moon';
    }
    used.push(state.mateId);
    if (used.indexOf(state.opp2Id) >= 0) {
      state.opp2Id = CHAR_KEYS.find(function (k) { return used.indexOf(k) < 0; }) || 'kens';
    }
  }

  /* ---- Thanh đầu trang cắt chéo hình bình hành ----
     - Sảnh dọc: 1 dải liền nhau chia cắt chéo hình bình hành [Tài khoản / ★ Sao / Tủ đồ / ⚙]
     - Sảnh ngang & PC: góc trái hộp Tài khoản cắt chéo gọn, góc phải khối liền [★ Sao / Tủ đồ / ⚙] */
  function renderTopBar(mode) {
    var ch = CHARS[state.charId];
    var hint = accountHint();
    var dotCls = state.offline ? 'is-off' : (state.account === 'guest' ? 'is-guest' : '');
    var cls = mode === 'portrait' ? 'b-topbar is-joined' : 'b-topbar is-split';

    var accBtn =
      '<button type="button" class="b-acc" data-pik-id="hAcc" data-act="cycle-acc" aria-label="Tài khoản">' +
        '<span class="b-av-wrap"><img src="../site/av/' + ch.id + '.png" alt="' + esc(ch.name) + '"><i class="b-av-dot ' + dotCls + '"></i></span>' +
        '<span class="b-acc-txt">' +
          '<span class="b-acc-name" data-pik-id="hMeName">' + esc(playerName()) + '</span>' +
          '<span class="b-acc-sub ' + (hint.signed ? 'is-signed' : '') + '" data-pik-id="hAccHint">' + esc(hint.text) + '</span>' +
        '</span>' +
      '</button>';

    var rightCluster =
      '<div class="b-top-cluster">' +
        '<button type="button" class="b-star-chip" data-pik-id="hStar" data-act="toggle-stars" aria-label="Số Sao hiện có">' +
          IC.star + '<b data-pik-id="hStarVal">' + fmtStars(state.stars) + '</b>' +
        '</button>' +
        '<button type="button" class="b-locker-btn" data-pik-id="hWal" data-act="toast-locker" aria-label="Tủ đồ">' +
          IC.shirt + '<span>Tủ đồ</span>' +
        '</button>' +
        '<button type="button" class="b-icon-btn b-top-gear" data-pik-id="hSet" data-act="toast-set" aria-label="Cài đặt">' +
          IC.gear +
        '</button>' +
      '</div>';

    if (mode === 'portrait') {
      return '<header class="' + cls + '">' + accBtn + rightCluster + '</header>';
    }
    return '<header class="' + cls + '">' + accBtn + rightCluster + '</header>';
  }

  function renderTourSlot() {
    return (
      '<button type="button" class="b-tour-strip" data-pik-id="hTourSlot" disabled aria-disabled="true" aria-label="WORLD TOUR">' +
        '<span class="b-tour-ttl">WORLD TOUR ' + IC.lock + '</span>' +
      '</button>'
    );
  }

  function renderModeGrid() {
    var offCls = state.offline ? ' is-offline-lock' : '';
    var tourSub = state.cupActive ? '▶ Tứ kết' : 'Cúp · Nhóm';
    return (
      '<div class="b-mode-grid">' +
        '<button type="button" class="b-mode-tile' + offCls + '" data-pik-id="bMp0" ' + (state.offline ? 'disabled' : '') + ' data-act="toast-p2p">' +
          '<span class="b-mode-tile-ic">' + IC.users + '</span>' +
          '<span class="b-mode-tile-txt">' +
            '<span class="b-mode-tile-ttl">Online</span>' +
            '<span class="b-mode-tile-sub">' + (state.offline ? 'Cần mạng' : 'P2P · Mã phòng') + '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="b-mode-tile' + (state.cupActive ? ' is-resume' : '') + '" data-pik-id="bTour" data-act="' + (state.cupActive ? 'go-match' : 'toggle-cup') + '"' + (state.cupActive ? ' aria-label="Giải đấu, tiếp tục Cúp tại Tứ kết"' : '') + '>' +
          '<span class="b-mode-tile-ic">' + IC.trophy + '</span>' +
          '<span class="b-mode-tile-txt">' +
            '<span class="b-mode-tile-ttl">Giải đấu</span>' +
            '<span class="b-mode-tile-sub">' + tourSub + '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="b-mode-tile" data-pik-id="bPrac" data-act="go-match">' +
          '<span class="b-mode-tile-ic">' + IC.target + '</span>' +
          '<span class="b-mode-tile-txt">' +
            '<span class="b-mode-tile-ttl">Học viện</span>' +
            '<span class="b-mode-tile-sub">Học · 12 bài</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="b-mode-tile is-done" data-pik-id="bDaily" data-act="go-result">' +
          '<span class="b-mode-tile-ic">' + IC.cal + '</span>' +
          '<span class="b-mode-tile-txt">' +
            '<span class="b-mode-tile-ttl">Thử thách</span>' +
            '<span class="b-mode-tile-sub">Hôm nay · 2/3</span>' +
          '</span>' +
        '</button>' +
      '</div>'
    );
  }

  /* Bảng chỉ số nhân vật: ẩn mặc định trên Sảnh dọc/ngang, chỉ bật khi bấm vào nhân vật */
  function renderCharPopover(ch) {
    if (!state.statsOpen) return '';
    return (
      '<aside class="b-char-popover" data-pik-id="hStats" role="dialog" aria-label="Thông số nhân vật">' +
        '<div class="b-pop-head">' +
          '<div>' +
            '<span class="b-tel-role">Chiêu riêng · ' + esc(ch.age) + '</span>' +
            '<strong class="b-tel-skill">' + esc(ch.name) + ' — ' + esc(ch.spName) + '</strong>' +
          '</div>' +
          '<button type="button" class="b-pop-close" data-act="toggle-stats" aria-label="Đóng chỉ số">' + IC.close + '</button>' +
        '</div>' +
        '<div class="b-stat-row"><div class="b-stat-top"><span>Tầm với</span><strong>' + ch.bar[0] + '/100</strong></div><div class="b-stat-track"><i style="--val:' + ch.bar[0] + '%"></i></div></div>' +
        '<div class="b-stat-row"><div class="b-stat-top"><span>Tốc độ</span><strong>' + ch.bar[1] + '/100</strong></div><div class="b-stat-track"><i style="--val:' + ch.bar[1] + '%"></i></div></div>' +
        '<div class="b-stat-row"><div class="b-stat-top"><span>Lực đánh</span><strong>' + ch.bar[2] + '/100</strong></div><div class="b-stat-track"><i style="--val:' + ch.bar[2] + '%"></i></div></div>' +
        '<p class="b-pop-desc">' + esc(ch.spDesc) + '</p>' +
      '</aside>'
    );
  }

  /* ---- MÀN 1 & MÀN 2: SẢNH DỌC / SẢNH NGANG ---- */
  function renderHomeMobile(isLandscape) {
    var ch = CHARS[state.charId];
    var playSub = (state.doubles ? 'Đôi' : 'Đơn') + ' · ' + diffLabel() + ' · ' + (state.rules === 'std' ? 'Chuẩn' : 'Nhanh');
    var netBadge = state.offline
      ? '<span class="b-status-tag is-off">Offline</span>'
      : (!state.installed ? '<span class="b-status-tag is-web">Cài PWA</span>' : '');

    return (
      '<section class="pk-screen" data-pik-id="home">' +
        '<div class="pk-arena-bg"></div>' +
        '<div class="b-home">' +
          renderTopBar(isLandscape ? 'landscape' : 'portrait') +
          '<div class="b-home-main">' +
            '<div class="b-hero-zone">' +
              '<div class="b-hero-brand">' +
                '<div class="pk-logo" aria-label="PIK! Pickleball 3D">' +
                  '<span class="pk-logo-word">PIK!</span>' + IC.ball +
                '</div>' +
                '<div class="b-brand-tags">' +
                  '<span class="b-cups-pill">Danh hiệu: 235</span>' +
                  netBadge +
                '</div>' +
              '</div>' +
              '<div class="b-stage">' +
                '<button type="button" class="b-char-hit" data-pik-id="hCharHit" data-act="toggle-stats" aria-expanded="' + state.statsOpen + '" aria-label="Xem chỉ số ' + esc(ch.name) + '">' +
                  '<img class="b-char-img" data-pik-id="hBig" src="../site/full/' + ch.id + '.webp" alt="' + esc(ch.name) + '">' +
                '</button>' +
                renderCharPopover(ch) +
              '</div>' +
              '<div class="b-char-bar">' +
                '<div class="b-char-switcher" role="group" aria-label="Chọn nhân vật">' +
                  '<button type="button" class="b-char-arrow" data-pik-id="hPrevCh" data-act="prev-char" aria-label="Nhân vật trước">' + IC.prev + '</button>' +
                  '<button type="button" class="b-char-namebtn" data-pik-id="hMe" data-act="toggle-stats" aria-label="Xem thông số nhân vật">' +
                    '<strong data-pik-id="hHero">' + esc(ch.name) + '</strong><small>' + esc(ch.age) + '</small>' +
                    '<span class="b-char-info-ic" aria-hidden="true">' + IC.info + '</span>' +
                  '</button>' +
                  '<button type="button" class="b-char-arrow" data-pik-id="hNextCh" data-act="next-char" aria-label="Nhân vật sau">' + IC.next + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="b-deck">' +
              renderTourSlot() +
              '<div class="b-play-split">' +
                '<button type="button" class="b-cta-play" data-pik-id="bQuick" data-act="go-match">' +
                  '<span class="b-cta-play-ic">' + IC.play + '</span>' +
                  '<span class="b-cta-play-txt">' +
                    '<span class="b-cta-play-title">ĐẤU VỚI MÁY</span>' +
                    '<span class="b-cta-play-sub" data-pik-id="qSub">' + esc(playSub) + '</span>' +
                  '</span>' +
                '</button>' +
                '<button type="button" class="b-cta-custom" data-pik-id="bVsAI" data-act="go-setup">' +
                  IC.sliders + '<span>Tùy chỉnh</span>' +
                '</button>' +
              '</div>' +
              renderModeGrid() +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  /* ---- MÀN 3: SẢNH PC (1366x768 · 3 CỘT ESPORTS BROADCAST) ---- */
  function renderHomePC() {
    var ch = CHARS[state.charId];
    var court = COURTS[state.courtId];
    var playSub = (state.doubles ? 'Đôi 2v2' : 'Đơn 1v1') + ' · ' + diffLabel() + ' · Luật ' + (state.rules === 'std' ? 'Chuẩn' : 'Nhanh');
    var hint = accountHint();
    var dotCls = state.offline ? 'is-off' : (state.account === 'guest' ? 'is-guest' : '');

    var rosterHtml = CHAR_KEYS.map(function (k) {
      var c = CHARS[k];
      return (
        '<button type="button" class="b-pc-roster-btn ' + (k === state.charId ? 'is-on' : '') + '" data-act="pick-char" data-val="' + k + '">' +
          '<img src="../site/av/' + k + '.png" alt="' + esc(c.name) + '">' +
          '<span>' + esc(c.name) + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<section class="pk-screen" data-pik-id="home-pc">' +
        '<div class="pk-arena-bg"></div>' +
        '<div class="b-pc-shell">' +
          '<header class="b-pc-nav">' +
            '<div class="b-pc-nav-left">' +
              '<div class="pk-logo"><span class="pk-logo-word" style="font-size:36px">PIK!</span>' + IC.ball + '</div>' +
              '<span class="b-cups-pill is-pc">Danh hiệu: 235</span>' +
              '<span class="b-pc-pill ' + (state.offline ? 'is-off' : '') + '">' + (state.offline ? '⚠ Ngoại tuyến' : (state.installed ? '✓ PWA Sẵn sàng' : 'Trình duyệt Web')) + '</span>' +
            '</div>' +
            '<div class="b-pc-nav-right">' +
              '<button type="button" class="b-acc is-pc-acc" data-pik-id="hAcc" data-act="cycle-acc">' +
                '<span class="b-av-wrap"><img src="../site/av/' + ch.id + '.png" alt=""><i class="b-av-dot ' + dotCls + '"></i></span>' +
                '<span class="b-acc-txt"><span class="b-acc-name" data-pik-id="hMeName">' + esc(playerName()) + '</span><span class="b-acc-sub ' + (hint.signed ? 'is-signed' : '') + '" data-pik-id="hAccHint">' + esc(hint.text) + '</span></span>' +
              '</button>' +
              '<div class="b-top-cluster">' +
                '<button type="button" class="b-star-chip" data-pik-id="hStar" data-act="toggle-stars">' + IC.star + '<b data-pik-id="hStarVal">' + fmtStars(state.stars) + '</b></button>' +
                '<button type="button" class="b-locker-btn" data-pik-id="hWal" data-act="toast-locker">' + IC.shirt + '<span>Tủ đồ</span></button>' +
                '<button type="button" class="b-icon-btn b-top-gear" data-pik-id="hSet" data-act="toast-set" aria-label="Cài đặt">' + IC.gear + '</button>' +
              '</div>' +
            '</div>' +
          '</header>' +

          '<div class="b-pc-grid">' +
            /* Cột trái: Hồ sơ tay vợt, chỉ số, tuyệt kỹ & lưới 6 nhân vật (bỏ 2 ô Vợt/Lối chơi) */
            '<aside class="b-pc-panel" data-pik-id="hStats">' +
              '<div class="b-pc-panel-title">' +
                '<h2>' + esc(ch.name) + '</h2>' +
                '<span>' + esc(ch.age) + ' · ' + esc(ch.note) + '</span>' +
              '</div>' +
              '<div class="b-pc-stats-list">' +
                '<div class="b-stat-row"><div class="b-stat-top"><span>Tầm với</span><strong>' + ch.bar[0] + '/100</strong></div><div class="b-stat-track" style="height:7px"><i style="--val:' + ch.bar[0] + '%"></i></div></div>' +
                '<div class="b-stat-row"><div class="b-stat-top"><span>Tốc độ</span><strong>' + ch.bar[1] + '/100</strong></div><div class="b-stat-track" style="height:7px"><i style="--val:' + ch.bar[1] + '%"></i></div></div>' +
                '<div class="b-stat-row"><div class="b-stat-top"><span>Lực đánh</span><strong>' + ch.bar[2] + '/100</strong></div><div class="b-stat-track" style="height:7px"><i style="--val:' + ch.bar[2] + '%"></i></div></div>' +
              '</div>' +
              '<div class="b-pc-skill-box">' +
                '<small>Tuyệt kỹ Hứng khởi (5 vạch)</small>' +
                '<strong>' + esc(ch.spName) + '</strong>' +
                '<p>' + esc(ch.spDesc) + '</p>' +
              '</div>' +
              '<div class="b-sec-lbl" style="margin-top:auto"><span>Chọn tay vợt</span><span>6 nhân vật</span></div>' +
              '<div class="b-pc-roster" role="group" aria-label="Chọn nhanh 6 nhân vật">' + rosterHtml + '</div>' +
            '</aside>' +

            /* Cột giữa: Sân khấu toàn thân không bị che */
            '<div class="b-pc-hero">' +
              '<img data-pik-id="hBig" src="../site/full/' + ch.id + '.webp" alt="' + esc(ch.name) + '">' +
            '</div>' +

            /* Cột phải: Bảng lệnh thi đấu (WORLD TOUR trên ĐẤU VỚI MÁY) */
            '<aside class="b-pc-panel">' +
              '<div class="b-pc-panel-title">' +
                '<h2>Vào sân ngay</h2>' +
                '<span>Sân ' + esc(court.name) + '</span>' +
              '</div>' +
              renderTourSlot() +
              '<div class="b-play-split is-pc-play">' +
                '<button type="button" class="b-cta-play" data-pik-id="bQuick" data-act="go-match">' +
                  '<span class="b-cta-play-ic">' + IC.play + '</span>' +
                  '<span class="b-cta-play-txt">' +
                    '<span class="b-cta-play-title">ĐẤU VỚI MÁY</span>' +
                    '<span class="b-cta-play-sub" data-pik-id="qSub">' + esc(playSub) + '</span>' +
                  '</span>' +
                '</button>' +
                '<button type="button" class="b-cta-custom" data-pik-id="bVsAI" data-act="go-setup">' +
                  IC.sliders + '<span>Tùy chỉnh</span>' +
                '</button>' +
              '</div>' +
              renderModeGrid() +
              '<div class="b-pc-kbd-hint">' +
                '<span><kbd>WASD</kbd> Chạy</span>' +
                '<span><kbd>J</kbd><kbd>I</kbd><kbd>K</kbd><kbd>O</kbd><kbd>L</kbd> 5 cú đánh</span>' +
                '<span><kbd>Space</kbd> Giao bóng</span>' +
                '<span><kbd>Esc</kbd> Tạm dừng</span>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  /* ---- Helper cho Carousel xoay vòng tròn (Nhân vật & Sân ở Thiết lập) ---- */
  function activeRoleTarget() {
    if (!state.doubles) return 'opp1';
    return state.setupRole;
  }

  function rolePool(role) {
    return CHAR_KEYS.filter(function (k) {
      if (k === state.charId) return false;
      if (!state.doubles) return true;
      if (role === 'mate') return k !== state.oppId && k !== state.opp2Id;
      if (role === 'opp1') return k !== state.mateId && k !== state.opp2Id;
      return k !== state.mateId && k !== state.oppId;
    });
  }

  function currentRoleChar(role) {
    if (role === 'mate') return state.mateId;
    if (role === 'opp2') return state.opp2Id;
    return state.oppId;
  }

  function setRoleChar(role, id) {
    if (role === 'mate') state.mateId = id;
    else if (role === 'opp2') state.opp2Id = id;
    else state.oppId = id;
  }

  function stepRoleCarousel(dir) {
    ensureDistinctRoster();
    var role = activeRoleTarget();
    var pool = rolePool(role);
    if (!pool.length) return;
    var cur = currentRoleChar(role);
    var idx = pool.indexOf(cur);
    if (idx < 0) idx = 0;
    setRoleChar(role, pool[(idx + dir + pool.length) % pool.length]);
  }

  function stepCourtCarousel(dir) {
    var idx = COURT_KEYS.indexOf(state.courtId);
    if (idx < 0) idx = 0;
    state.courtId = COURT_KEYS[(idx + dir + COURT_KEYS.length) % COURT_KEYS.length];
  }

  /* ---- MÀN 4: THIẾT LẬP TRẬN (#setup) ---- */
  function renderSetup() {
    ensureDistinctRoster();
    var me = CHARS[state.charId];
    var opp = CHARS[state.oppId];
    var mate = CHARS[state.mateId];
    var opp2 = CHARS[state.opp2Id];
    var court = COURTS[state.courtId];

    /* Carousel xoay vòng tròn cho Nhân vật (Đối thủ / Đồng đội) */
    var role = activeRoleTarget();
    var pool = rolePool(role);
    var curCharId = currentRoleChar(role);
    var cIdx = Math.max(0, pool.indexOf(curCharId));
    var prevChar = CHARS[pool[(cIdx - 1 + pool.length) % pool.length]];
    var curChar  = CHARS[pool[cIdx]];
    var nextChar = CHARS[pool[(cIdx + 1) % pool.length]];

    var roleTabs = state.doubles ? (
      '<div class="b-role-tabs" role="tablist" aria-label="Chọn vị trí tay vợt máy">' +
        '<button type="button" class="b-role-tab ' + (role === 'mate' ? 'is-on' : '') + '" data-act="set-role" data-val="mate">Đồng đội: ' + esc(mate.name) + '</button>' +
        '<button type="button" class="b-role-tab ' + (role === 'opp1' ? 'is-on' : '') + '" data-act="set-role" data-val="opp1">Đối thủ 1: ' + esc(opp.name) + '</button>' +
        '<button type="button" class="b-role-tab ' + (role === 'opp2' ? 'is-on' : '') + '" data-act="set-role" data-val="opp2">Đối thủ 2: ' + esc(opp2.name) + '</button>' +
      '</div>'
    ) : '';

    var charCarouselHtml =
      '<div class="b-carousel" data-carousel="char" data-pik-id="opp">' +
        '<button type="button" class="b-car-arrow" data-act="car-char" data-val="-1" aria-label="Tay vợt trước">' + IC.prev + '</button>' +
        '<div class="b-car-track">' +
          '<button type="button" class="b-car-item is-side" data-act="car-char" data-val="-1" aria-label="Chọn ' + esc(prevChar.name) + '">' +
            '<img src="../site/av/' + prevChar.id + '.png" alt="">' +
            '<span>' + esc(prevChar.name) + '</span>' +
          '</button>' +
          '<button type="button" class="b-car-item is-active" data-act="car-char" data-val="1" aria-label="Đang chọn ' + esc(curChar.name) + '">' +
            '<img src="../site/av/' + curChar.id + '.png" alt="">' +
            '<span class="b-car-main">' +
              '<strong>' + esc(curChar.name) + '</strong>' +
              '<small>' + esc(curChar.note) + '</small>' +
            '</span>' +
          '</button>' +
          '<button type="button" class="b-car-item is-side" data-act="car-char" data-val="1" aria-label="Chọn ' + esc(nextChar.name) + '">' +
            '<img src="../site/av/' + nextChar.id + '.png" alt="">' +
            '<span>' + esc(nextChar.name) + '</span>' +
          '</button>' +
        '</div>' +
        '<button type="button" class="b-car-arrow" data-act="car-char" data-val="1" aria-label="Tay vợt tiếp theo">' + IC.next + '</button>' +
      '</div>';

    /* Carousel xoay vòng tròn cho Sân đấu */
    var ctIdx = Math.max(0, COURT_KEYS.indexOf(state.courtId));
    var prevCt = COURTS[COURT_KEYS[(ctIdx - 1 + COURT_KEYS.length) % COURT_KEYS.length]];
    var nextCt = COURTS[COURT_KEYS[(ctIdx + 1) % COURT_KEYS.length]];
    var courtDots = COURT_KEYS.map(function (k) {
      return '<i class="' + (k === state.courtId ? 'on' : '') + '"></i>';
    }).join('');

    var courtCarouselHtml =
      '<div class="b-carousel is-court" data-carousel="court" data-pik-id="bCourt">' +
        '<button type="button" class="b-car-arrow" data-act="car-court" data-val="-1" aria-label="Sân trước">' + IC.prev + '</button>' +
        '<div class="b-court-loop">' +
          '<button type="button" class="b-court-peek" data-act="car-court" data-val="-1" aria-label="Sân ' + esc(prevCt.name) + '">' +
            '<img src="' + prevCt.img + '" alt="">' +
            '<span>' + esc(prevCt.name) + '</span>' +
          '</button>' +
          '<button type="button" class="b-court-focus" data-act="car-court" data-val="1" aria-label="Đang chọn sân ' + esc(court.name) + '">' +
            '<img src="' + court.img + '" alt="' + esc(court.name) + '">' +
            '<span class="b-court-info">' +
              '<strong>' + esc(court.name) + '</strong>' +
              '<small>' + esc(court.sub) + '</small>' +
            '</span>' +
            '<span class="b-court-dots">' + courtDots + '</span>' +
          '</button>' +
          '<button type="button" class="b-court-peek" data-act="car-court" data-val="1" aria-label="Sân ' + esc(nextCt.name) + '">' +
            '<img src="' + nextCt.img + '" alt="">' +
            '<span>' + esc(nextCt.name) + '</span>' +
          '</button>' +
        '</div>' +
        '<button type="button" class="b-car-arrow" data-act="car-court" data-val="1" aria-label="Sân tiếp theo">' + IC.next + '</button>' +
      '</div>';

    /* 4 mức độ máy rút gọn: chỉ Tên mức + 4 vạch kỹ năng góc cạnh */
    var lvlsHtml = DIFFS.map(function (d) {
      var pips = '';
      for (var i = 1; i <= 4; i++) pips += '<i class="' + (i <= d.pips ? 'on' : '') + '"></i>';
      return (
        '<button type="button" class="b-lvl-chip ' + (d.locked ? 'is-lock' : '') + '" data-k="' + d.id + '" aria-pressed="' + (state.diffId === d.id) + '" ' + (d.locked ? 'disabled aria-disabled="true"' : 'data-act="pick-diff" data-val="' + d.id + '"') + '>' +
          '<strong>' + esc(d.name) + (d.locked ? ' 🔒' : '') + '</strong>' +
          '<span class="b-pips">' + pips + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<section class="pk-screen" data-pik-id="setup">' +
        '<div class="b-setup">' +
          '<header class="b-sub-head">' +
            '<button type="button" class="b-icon-btn b-skew-icon" data-pik-id="suBack" data-act="go-home" aria-label="Quay lại sảnh">' + IC.back + '</button>' +
            '<div class="b-sub-title">Thiết lập trận</div>' +
            '<button class="quick-player" data-act="next-char" aria-label="Đổi nhân vật của bạn"><img src="../site/av/' + me.id + '.png" alt="">' + esc(me.name) + ' ›</button>' +
          '</header>' +

          '<div class="b-setup-wrap">' +
            '<div class="b-setup-scroll">' +
              /* Fight Card với khung avatar đại diện lớn hơn */
              '<div class="b-fight-card ' + (state.doubles ? 'is-doubles' : '') + '" style="background-image:url(\'' + court.img + '\')">' +
                '<button type="button" class="b-fc-side" data-pik-id="suMeBtn" data-act="next-char" aria-label="Đổi nhân vật của bạn">' +
                  '<span class="b-fc-avs">' +
                    '<img src="../site/av/' + me.id + '.png" alt="">' +
                    (state.doubles ? '<img src="../site/av/' + mate.id + '.png" alt="">' : '') +
                  '</span>' +
                  '<span class="b-fc-meta">' +
                    '<strong>' + esc(playerName()) + (state.doubles ? ' &amp; ' + esc(mate.name) : '') + '</strong>' +
                    '<span>' + esc(me.name) + ' · Đổi ›</span>' +
                  '</span>' +
                '</button>' +
                '<span class="b-fc-vs"><span>VS</span></span>' +
                '<div class="b-fc-side is-right">' +
                  '<span class="b-fc-avs">' +
                    '<img src="../site/av/' + opp.id + '.png" alt="">' +
                    (state.doubles ? '<img src="../site/av/' + opp2.id + '.png" alt="">' : '') +
                  '</span>' +
                  '<span class="b-fc-meta">' +
                    '<strong>' + esc(opp.name) + (state.doubles ? ' &amp; ' + esc(opp2.name) : '') + '</strong>' +
                    '<span>Máy · ' + esc(diffLabel()) + '</span>' +
                  '</span>' +
                '</div>' +
              '</div>' +

              '<div class="b-setup-col">' +
                '<div class="b-sec-lbl"><span>Thể thức &amp; Luật</span><span>Chạm 11 · Hơn 2</span></div>' +
                '<div class="b-seg-pair">' +
                  '<div class="b-seg" role="radiogroup" data-pik-id="dblSeg">' +
                    '<button type="button" role="radio" aria-checked="' + (!state.doubles) + '" data-act="set-dbl" data-val="0"><span>Đơn</span><small>1v1</small></button>' +
                    '<button type="button" role="radio" aria-checked="' + (state.doubles) + '" data-act="set-dbl" data-val="1"><span>Đôi</span><small>2v2</small></button>' +
                  '</div>' +
                  '<div class="b-seg" role="radiogroup" data-pik-id="rulesSeg">' +
                    '<button type="button" role="radio" aria-checked="' + (state.rules === 'std') + '" data-act="set-rules" data-val="std"><span>Chuẩn</span><small>Giao ăn</small></button>' +
                    '<button type="button" role="radio" aria-checked="' + (state.rules === 'fast') + '" data-act="set-rules" data-val="fast"><span>Nhanh</span><small>Mọi pha</small></button>' +
                  '</div>' +
                '</div>' +

                '<div class="b-sec-lbl"><span>' + (state.doubles ? 'Tay vợt máy' : 'Đối thủ máy') + '</span><span>' + (cIdx + 1) + '/' + pool.length + '</span></div>' +
                roleTabs +
                charCarouselHtml +
              '</div>' +

              '<div class="b-setup-col">' +
                '<div class="b-sec-lbl"><span>Mức độ máy</span><span>4 bậc</span></div>' +
                '<div class="b-lvl-row" data-pik-id="lvls">' + lvlsHtml + '</div>' +

                '<div class="b-sec-lbl"><span>Sân đấu</span><span>' + (ctIdx + 1) + '/4</span></div>' +
                courtCarouselHtml +
              '</div>' +
            '</div>' +

            /* Hàng nút đáy cắt chéo hình bình hành: VÀO SÂN dài chủ đạo + Xem máy đấu */
            '<footer class="b-setup-foot">' +
              '<div class="b-foot-split">' +
                '<button type="button" class="b-cta-play is-foot-go" data-pik-id="bGo" data-act="go-match">' +
                  '<span class="b-cta-play-ic">' + IC.play + '</span>' +
                  '<span class="b-cta-play-txt"><span class="b-cta-play-title">VÀO SÂN</span><span class="b-cta-play-sub">' + esc(court.name) + ' · ' + esc(diffLabel()) + '</span></span>' +
                '</button>' +
                '<button type="button" class="b-btn-watch" data-pik-id="bWatch" data-act="go-match"><span>Xem máy đấu</span></button>' +
              '</div>' +
            '</footer>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  /* ---- MÀN 5: CẢNH TRẬN CÓ HUD (#hud + #pads) ---- */
  function renderMatchHUD() {
    ensureDistinctRoster();
    var me = CHARS[state.charId];
    var opp = CHARS[state.oppId];
    var mate = CHARS[state.mateId];
    var opp2 = CHARS[state.opp2Id];
    var court = COURTS[state.courtId];
    var callText = state.doubles ? '9 – 7 – 2' : '9 – 7';
    function teamLabel(first, second) {
      if (!state.doubles) return esc(first);
      return '<span class="team-label"><span>' + esc(first) + '</span><span>' + esc(second) + '</span></span>';
    }
    var myLabel = teamLabel(playerName(), mate.name);
    var foeLabel = teamLabel(opp.name, opp2.name);
    var isPc = state.vp === '1366x768';

    /* 5 nút tròn đồng bộ 100% (gồm cả Slice tròn >= 44px) */
    var padsHtml = state.controls === 's5'
      ? (
          '<button type="button" class="b-pad-btn s5-lob" data-s="lob"><strong>Lob</strong><small>bổng</small></button>' +
          '<button type="button" class="b-pad-btn s5-drop is-rec" data-s="drop"><strong>Drop</strong><small>thả</small></button>' +
          '<button type="button" class="b-pad-btn s5-drive" data-s="drive"><strong>Drive</strong><small>mạnh</small></button>' +
          '<button type="button" class="b-pad-btn s5-dink" data-s="dink"><strong>Dink</strong><small>nhỏ</small></button>' +
          '<button type="button" class="b-pad-btn s5-slice" data-s="slice"><strong>Slice</strong><small>cắt</small></button>'
        )
      : (
          '<button type="button" class="b-pad-btn s3-tan is-rec" data-k="tan"><strong>Tấn công</strong><small>Drive</small></button>' +
          '<button type="button" class="b-pad-btn s3-giu" data-k="giu"><strong>Giữ bóng</strong><small>Dink</small></button>' +
          '<button type="button" class="b-pad-btn s3-bat" data-k="bat"><strong>Bất ngờ</strong><small>Lob</small></button>'
        );

    return (
      '<section class="pk-screen" data-pik-id="match">' +
        '<div class="b-match">' +
          /* Lớp sân đấu — bỏ chữ in VÙNG CẤM VOLLEY giữa mặt sân theo quyết định của Trung */
          '<div class="b-court-view" data-environment="' + esc(state.courtId) + '">' +
            '<img class="b-court-backdrop" data-court="' + esc(state.courtId) + '" src="' + court.img + '" alt="">' +
            '<svg class="b-court-svg" viewBox="0 0 400 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="pkCourtFill" x1="0" y1="0" x2="0" y2="1">' +
                  '<stop offset="0%" stop-color="' + court.surface + '" stop-opacity="0.92"/>' +
                  '<stop offset="100%" stop-color="#165581" stop-opacity="0.96"/>' +
                '</linearGradient>' +
                '<linearGradient id="pkKitFill" x1="0" y1="0" x2="0" y2="1">' +
                  '<stop offset="0%" stop-color="' + court.kitchen + '" stop-opacity="0.95"/>' +
                  '<stop offset="100%" stop-color="' + court.kitchen + '" stop-opacity="0.88"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<polygon points="0,255 400,255 400,720 0,720" fill="' + court.apron + '" opacity="0.72"/>' +
              '<polygon points="88,266 312,266 382,668 18,668" fill="url(#pkCourtFill)"/>' +
              '<polygon points="74,322 326,322 346,436 54,436" fill="url(#pkKitFill)"/>' +
              (state.kitchenAlert ? '<polygon points="64,376 336,376 346,436 54,436" fill="#ef4444" opacity="0.14"/>' : '') +
              '<g fill="none" stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round">' +
                '<polygon points="88,266 312,266 382,668 18,668" stroke-width="3.4"/>' +
                '<line x1="74" y1="322" x2="326" y2="322" stroke-width="2.6"/>' +
                '<line x1="54" y1="436" x2="346" y2="436" stroke-width="3.6"/>' +
                '<line x1="200" y1="266" x2="200" y2="322" stroke-width="2.4"/>' +
                '<line x1="200" y1="436" x2="200" y2="668" stroke-width="3.4"/>' +
              '</g>' +
              '<g>' +
                '<rect x="52" y="340" width="296" height="36" fill="rgba(7,13,29,0.22)"/>' +
                '<path stroke="#071d2e" opacity=".58" stroke-width=".8" d="' +
                Array.from({length:58},(_,i)=>'M'+(57+5*i)+' 340v36').join('') +
                'M52 346h296M52 352h296M52 358h296M52 364h296M52 370h296M52 376h296"/>' +
                '<line x1="52" y1="340" x2="348" y2="340" stroke="#ffffff" stroke-width="4.5"/>' +
                '<line x1="200" y1="340" x2="200" y2="376" stroke="#e2e8f0" stroke-width="3"/>' +
                '<rect x="46" y="335" width="7" height="44" rx="2" fill="#0f172a"/>' +
                '<rect x="347" y="335" width="7" height="44" rx="2" fill="#0f172a"/>' +
              '</g>' +
              '<path d="M 178 292 Q 204 242 208 410" fill="none" stroke="#d4ff2a" stroke-width="3" stroke-dasharray="6 5" opacity="0.92"/>' +
              '<ellipse cx="208" cy="488" rx="16" ry="7" fill="none" stroke="#ffd02f" stroke-width="2.2" opacity="0.85"/>' +
            '</svg>' +

            '<div class="b-actor is-foe">' +
              '<span class="b-actor-tag">' + esc(opp.name) + '</span>' +
              '<img class="b-actor-img" src="../site/full/' + opp.id + '.webp" alt="' + esc(opp.name) + '">' +
              '<span class="b-actor-ring"></span>' +
            '</div>' +
            (state.doubles ? (
              '<div class="b-actor is-foe is-foe2">' +
                '<span class="b-actor-tag">' + esc(opp2.name) + '</span>' +
                '<img class="b-actor-img" src="../site/full/' + opp2.id + '.webp" alt="' + esc(opp2.name) + '">' +
                '<span class="b-actor-ring"></span>' +
              '</div>' +
              '<div class="b-actor is-mate">' +
                '<span class="b-actor-tag">' + esc(mate.name) + ' · Đội</span>' +
                '<img class="b-actor-img" src="../site/full/' + mate.id + '.webp" alt="' + esc(mate.name) + '">' +
                '<span class="b-actor-ring"></span>' +
              '</div>'
            ) : '') +
            '<div class="b-actor is-me">' +
              '<span class="b-actor-tag" style="border-color:var(--pk-volt);color:var(--pk-volt)">' + esc(me.name) + ' (Bạn)</span>' +
              '<img class="b-actor-img" src="../site/full/' + me.id + '.webp" alt="' + esc(me.name) + '">' +
              '<span class="b-actor-ring"></span>' +
            '</div>' +

            '<div class="b-ball-cue" data-pik-id="tcue">' +
              '<span class="b-ball-pop">Chuẩn!</span>' +
              '<div class="b-timing-ring"><div class="b-ball-dot"></div></div>' +
            '</div>' +
          '</div>' +

          /* HUD tỷ số tách rời sang hai bên + thanh vạch Hứng khởi không chữ, dài bằng đúng khung tỷ số bên trái */
          '<div class="b-hud-top" data-pik-id="hud">' +
            '<div class="b-sb-left-col">' +
              '<div class="b-sb-wing is-left">' +
                '<button type="button" class="b-sb-pause" data-pik-id="bPause" data-act="pause" aria-label="Tạm dừng">' + IC.pause + '</button>' +
                '<img class="b-sb-av" src="../site/av/' + me.id + '.png" alt="">' +
                '<span class="b-sb-nm" data-pik-id="nP">' + myLabel + '</span>' +
                '<i class="b-sb-dot" data-pik-id="srvP" aria-label="đang giao"></i>' +
                '<span class="b-sb-score" data-pik-id="sP">9</span>' +
              '</div>' +
              '<div class="b-hype-bar" data-pik-id="meter" role="meter" aria-label="Hứng khởi" aria-valuenow="4" aria-valuemax="5">' +
                '<i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i></i>' +
              '</div>' +
            '</div>' +

            '<div class="b-sb-center-call">' +
              '<small>' + (state.rules === 'std' ? 'Chuẩn' : 'Nhanh') + '</small>' +
              '<b data-pik-id="call">' + callText + '</b>' +
            '</div>' +

            '<div class="b-sb-right-col">' +
              '<div class="b-sb-wing is-right">' +
                '<span class="b-sb-score" data-pik-id="sA">7</span>' +
                '<span class="b-sb-nm" data-pik-id="nA">' + foeLabel + '</span>' +
                '<img class="b-sb-av" src="../site/av/' + opp.id + '.png" alt="">' +
              '</div>' +
              /* Giữ đủ 4 nút tiện ích >= 44×44px, tự xếp 2 trên 2 dưới ở màn ngang/nhỏ không đè Scorebug */
              '<div class="b-hud-utils">' +
                '<button type="button" class="b-util-btn" data-pik-id="bSetM" data-act="match-settings" aria-label="Cài đặt">' + IC.gear + '</button>' +
                '<button type="button" class="b-util-btn" data-pik-id="bCam" data-act="toggle-kitchen" aria-label="Đổi góc camera / bật tắt cảnh báo bếp">' + IC.cam + '</button>' +
                '<button type="button" class="b-util-btn" data-pik-id="bKsw" data-act="toggle-ctl" aria-label="Đổi 5 nút / 3 nút">' + IC.swap + '</button>' +
                '<button type="button" class="b-util-btn" data-pik-id="bBackM" data-act="go-result" aria-label="Xem màn kết quả">' + IC.exit + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* Luồng thông báo đơn gọn ở giữa không đè hai khung tỷ số */
          '<div class="b-notice-lane" data-pik-id="notes">' +
            (state.kitchenAlert ? '<span class="b-kitchen-pill">⚠ Vùng bếp: chờ nảy</span>' : '') +
            '<span class="b-hint-chip">' + (state.doubles ? 'Đồng đội: "Của anh!" · Gợi ý Drop' : 'Thả khi vòng sáng vàng · Gợi ý Drop') + '</span>' +
          '</div>' +

          /* Cần chạy trái (PC ẩn Joystick cảm ứng, chỉ hiện dải nhắc phím gọn) */
          (isPc ? (
            '<div class="b-pc-hud-keys" data-pik-id="joyzone">' +
              (state.doubles ? '<button type="button" class="b-mcmd-btn" data-pik-id="bMcmd" data-act="cycle-mcmd">' + esc(MCMDS[state.mcmdIdx]) + '</button>' : '') +
              '<span class="b-pc-keystrip"><kbd>WASD</kbd> Chạy · <kbd>J I K O L</kbd> Đánh · <kbd>Space</kbd> Giao</span>' +
            '</div>'
          ) : (
            '<div class="b-joy-dock" data-pik-id="joyzone">' +
              (state.doubles ? '<button type="button" class="b-mcmd-btn" data-pik-id="bMcmd" data-act="cycle-mcmd">' + esc(MCMDS[state.mcmdIdx]) + '</button>' : '') +
              '<div class="b-joy-base"><div class="b-joy-knob"></div></div>' +
              '<span class="b-joy-lbl">Chạy</span>' +
            '</div>'
          )) +

          /* Cụm nút đánh bên phải (trên PC vẫn cho bấm chuột hoặc nhìn phím) */
          '<div class="b-pads-dock" data-pik-id="pads">' + padsHtml + '</div>' +
        '</div>' +
      '</section>'
    );
  }

  /* ---- MÀN 6: KẾT QUẢ TRẬN (#over) ---- */
  function renderResult() {
    ensureDistinctRoster();
    var me = CHARS[state.charId];
    var opp = CHARS[state.oppId];
    var mate = CHARS[state.mateId];
    var opp2 = CHARS[state.opp2Id];
    var court = COURTS[state.courtId];
    var win = state.resultWin;
    var sMe = win ? 11 : 9;
    var sAi = win ? 7 : 11;
    var subText = 'Mức ' + diffLabel() + ' · Luật ' + (state.rules === 'std' ? 'Chuẩn' : 'Nhanh') + ' · ' + court.name;

    return (
      '<section class="pk-screen" data-pik-id="over">' +
        '<div class="b-result-backdrop"><div class="b-result-bg" style="background-image:url(\'' + court.img + '\')"></div></div>' +
        '<div class="b-result">' +
          '<div class="b-result-card">' +
            '<div class="b-res-banner ' + (win ? '' : 'is-loss') + '">' +
              '<span class="b-res-kicker"><span>' + (state.doubles ? 'ĐÔI · 2V2' : 'ĐƠN · 1V1') + '</span></span>' +
              '<h2 class="b-res-title" data-pik-id="oT">' + (win ? 'CHIẾN THẮNG!' : 'SUÝT CHÚT NỮA!') + '</h2>' +
              '<div class="b-res-sub" data-pik-id="oSub">' + esc(subText) + '</div>' +
            '</div>' +

            '<div class="b-res-body">' +
              '<div class="b-res-col">' +
                '<div class="b-res-scorebox ' + (state.doubles ? 'is-doubles' : '') + '">' +
                  '<div class="b-res-player">' +
                    '<span class="b-res-avs">' +
                      '<img src="../site/av/' + me.id + '.png" alt="">' +
                      (state.doubles ? '<img src="../site/av/' + mate.id + '.png" alt="">' : '') +
                    '</span>' +
                    '<span class="b-res-pnm">' + esc(playerName()) + (state.doubles ? ' &amp; ' + esc(mate.name) : '') + '</span>' +
                  '</div>' +
                  '<div class="b-res-digits" data-pik-id="oS">' +
                    '<span class="' + (win ? 'is-win-num' : '') + '">' + sMe + '</span>' +
                    '<span class="b-res-dash">–</span>' +
                    '<span class="' + (!win ? 'is-win-num' : '') + '">' + sAi + '</span>' +
                  '</div>' +
                  '<div class="b-res-player is-foe">' +
                    '<span class="b-res-avs">' +
                      '<img src="../site/av/' + opp.id + '.png" alt="">' +
                      (state.doubles ? '<img src="../site/av/' + opp2.id + '.png" alt="">' : '') +
                    '</span>' +
                    '<span class="b-res-pnm">' + esc(opp.name) + (state.doubles ? ' &amp; ' + esc(opp2.name) : '') + '</span>' +
                  '</div>' +
                '</div>' +

                '<div class="b-res-stats" data-pik-id="oStats">' +
                  '<div class="b-res-stat"><strong data-pik-id="oR">14</strong><span>pha dài nhất</span></div>' +
                  '<div class="b-res-stat"><strong data-pik-id="oOk">9</strong><span>cú Chuẩn (75%)</span></div>' +
                  '<div class="b-res-stat"><strong data-pik-id="oK">0</strong><span>lỗi vùng bếp</span></div>' +
                '</div>' +
              '</div>' +

              '<div class="b-res-col">' +
                '<div class="b-miss-row" data-pik-id="oMiss">' +
                  '<span class="b-miss-pill m-early">Sớm → dài: 1</span>' +
                  '<span class="b-miss-pill m-late">Muộn → lưới: 2</span>' +
                  '<span class="b-miss-pill m-wide">Trượt → biên: 0</span>' +
                '</div>' +
                (state.doubles ? (
                  '<div class="b-dbl-split" data-pik-id="oDbl">' +
                    '<div class="b-dbl-card"><strong>' + esc(playerName()) + '</strong>19 cú · 7 điểm</div>' +
                    '<div class="b-dbl-card"><strong>' + esc(mate.name) + '</strong>16 cú · 4 điểm</div>' +
                  '</div>'
                ) : '') +
                /* Rút gợi ý sau trận về đúng 1 dòng ngắn gọn */
                '<div class="b-coach-tip" data-pik-id="oTip">' +
                  (win
                    ? 'Gợi ý: Dùng Drop cú thứ 3 để chủ động lên lưới.'
                    : 'Gợi ý: Thả nút ngay khi vòng sáng vừa chuyển vàng.') +
                '</div>' +
              '</div>' +

              /* Giữ 3 nút đáy thiết kế cắt chéo hình bình hành đồng bộ */
              '<div class="b-res-actions">' +
                '<button type="button" class="b-cta-play is-res-again" data-pik-id="bAgain" data-act="go-match">' +
                  '<span class="b-cta-play-ic">' + IC.play + '</span>' +
                  '<span class="b-cta-play-title">ĐẤU LẠI NGAY</span>' +
                '</button>' +
                '<div class="b-res-secondary">' +
                  '<button type="button" class="b-res-secbtn is-left" data-pik-id="bChange" data-act="go-setup"><span>Đổi thiết lập</span></button>' +
                  '<button type="button" class="b-res-secbtn is-right" data-pik-id="bResHome" data-act="go-home"><span>Về sảnh</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderScreenHtml(screenKey) {
    if (screenKey === 'home-portrait') return renderHomeMobile(false);
    if (screenKey === 'home-landscape') return renderHomeMobile(true);
    if (screenKey === 'home-pc') return renderHomePC();
    if (screenKey === 'setup') return renderSetup();
    if (screenKey === 'match-hud') return renderMatchHUD();
    if (screenKey === 'result') return renderResult();
    return renderHomeMobile(false);
  }

  function renderGallery() {
    var items = [
      { key: 'home-portrait',  vp: '390x844',  scale: 0.40, title: '1. Sảnh dọc',      tag: '390×844' },
      { key: 'home-landscape', vp: '844x390',  scale: 0.41, title: '2. Sảnh ngang',     tag: '844×390' },
      { key: 'home-pc',        vp: '1366x768', scale: 0.25, title: '3. Sảnh PC',        tag: '1366×768' },
      { key: 'setup',          vp: '390x844',  scale: 0.40, title: '4. Thiết lập trận', tag: '390×844' },
      { key: 'match-hud',      vp: '390x844',  scale: 0.40, title: '5. Cảnh trận HUD',  tag: '390×844' },
      { key: 'result',         vp: '390x844',  scale: 0.40, title: '6. Kết quả trận',   tag: '390×844' }
    ];

    return (
      '<div class="wb-gallery">' +
        items.map(function (it) {
          var v = VIEWPORTS[it.vp];
          var safeCls = state.safeArea ? ' has-safe-area' : '';
          return (
            '<article class="gal-card">' +
              '<div class="gal-head"><strong>' + it.title + '</strong><span>' + it.tag + '</span></div>' +
              '<div class="gal-stage" data-act="open-screen" data-val="' + it.key + '" data-vp="' + it.vp + '" title="Bấm để mở toàn màn">' +
                '<div class="gal-scale" style="--gal-s:' + it.scale + '">' +
                  '<div class="device-frame ' + v.cls + safeCls + '" style="--vp-w:' + v.w + 'px;--vp-h:' + v.h + 'px">' +
                    renderScreenHtml(it.key) +
                    '<div class="safe-overlay"><div class="safe-notch"></div><div class="safe-homebar"></div></div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="gal-foot">' + esc(SCREENS[it.key].note) + '</div>' +
            '</article>'
          );
        }).join('') +
      '</div>'
    );
  }

  // Dùng cùng dữ liệu với bàn duyệt. Chỉ đổi bố cục khi xoay thiết bị.
  function fitScreen() {
    const w = window.innerWidth, h = window.innerHeight;
    const desktop = w >= 1100 && h >= 700 && !matchMedia('(pointer: coarse)').matches;
    const wide = w > h;
    state.vp = desktop ? '1366x768' : wide
      ? (h < 380 || w < 750 ? '568x320' : '844x390')
      : (h < 790 || w < 370 ? '320x568' : '390x844');
    if (state.screen.startsWith('home-') || state.screen === 'gallery') {
      state.screen = desktop ? 'home-pc' : wide ? 'home-landscape' : 'home-portrait';
    }
  }

  function render() {
    const live = location.hash === '#thu';
    document.body.classList.toggle('try-live', live);
    if (live) fitScreen();
    var root = document.getElementById('wbCanvas');
    var meta = document.getElementById('wbMeta');
    var bar = document.getElementById('wbBar');
    if (bar) bar.hidden = state.barHidden;

    document.querySelectorAll('[data-scr]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-scr') === state.screen);
    });
    document.querySelectorAll('[data-vp-btn]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-vp-btn') === state.vp && state.screen !== 'gallery');
    });
    document.querySelectorAll('[data-acc]').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-acc') === state.account);
    });
    setToggleBtn('btnStars', state.stars === 1250);
    setToggleBtn('btnOffline', state.offline);
    setToggleBtn('btnInstalled', state.installed);
    setToggleBtn('btnDoubles', state.doubles);
    setToggleBtn('btnCtl5', state.controls === 's5');
    setToggleBtn('btnSafe', state.safeArea);
    setToggleBtn('btnCup', state.cupActive);
    setToggleBtn('btnWin', state.resultWin);

    var selChar = document.getElementById('selChar');
    if (selChar) selChar.value = state.charId;
    var selCourt = document.getElementById('selCourt');
    if (selCourt) selCourt.value = state.courtId;

    var scrInfo = SCREENS[state.screen];
    if (state.screen === 'gallery') {
      meta.innerHTML = '<strong>Tổng quan 6 màn</strong> · Phương án B — Sport thế hệ mới · ' + esc(scrInfo.note);
      root.innerHTML = renderGallery();
      return;
    }

    var vp = VIEWPORTS[state.vp] || VIEWPORTS['390x844'];
    var safeCls = !live && state.safeArea ? ' has-safe-area' : '';
    meta.innerHTML =
      '<strong>' + esc(scrInfo.label) + '</strong> · Khung <code>' + vp.w + '×' + vp.h + '</code> · ' +
      'Nhân vật <code>' + CHARS[state.charId].name + '</code> · ' +
      'Tài khoản <code>' + esc(playerName()) + '</code> · ' +
      'Ví <code>' + fmtStars(state.stars) + ' Sao</code> — ' + esc(scrInfo.note);

    root.innerHTML =
      '<div class="device-frame ' + vp.cls + safeCls + '" style="--vp-w:' + vp.w + 'px;--vp-h:' + vp.h + 'px">' +
        renderScreenHtml(state.screen) +
        '<div class="safe-overlay"><div class="safe-notch"></div><div class="safe-homebar"></div></div>' +
      '</div>';
  }

  function setToggleBtn(id, on) {
    var el = document.getElementById(id);
    if (el) el.classList.toggle('is-on', !!on);
  }

  function cycleChar(dir) {
    var idx = CHAR_KEYS.indexOf(state.charId);
    state.charId = CHAR_KEYS[(idx + dir + CHAR_KEYS.length) % CHAR_KEYS.length];
    ensureDistinctRoster();
  }

  /* Hỗ trợ vuốt ngang xoay vòng trực tiếp trên Carousel Nhân vật & Sân đấu */
  var dragStart = null;
  document.addEventListener('pointerdown', function (e) {
    var car = e.target.closest('[data-carousel]');
    if (!car) return;
    dragStart = { kind: car.getAttribute('data-carousel'), x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointerup', function (e) {
    if (!dragStart) return;
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    var kind = dragStart.kind;
    dragStart = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      if (kind === 'char') stepRoleCarousel(dx < 0 ? 1 : -1);
      else if (kind === 'court') stepCourtCarousel(dx < 0 ? 1 : -1);
      render();
    }
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-scr]');
    if (btn) {
      var key = btn.getAttribute('data-scr');
      state.screen = key;
      state.statsOpen = false;
      if (SCREENS[key] && SCREENS[key].defaultVp !== 'gallery') {
        state.vp = SCREENS[key].defaultVp;
      }
      render();
      return;
    }

    btn = e.target.closest('[data-vp-btn]');
    if (btn) {
      state.vp = btn.getAttribute('data-vp-btn');
      if (state.screen === 'gallery') state.screen = 'home-portrait';
      if (state.vp === '1366x768' && (state.screen === 'home-portrait' || state.screen === 'home-landscape')) {
        state.screen = 'home-pc';
      } else if ((state.vp === '844x390' || state.vp === '568x320') && (state.screen === 'home-portrait' || state.screen === 'home-pc')) {
        state.screen = 'home-landscape';
      } else if ((state.vp === '390x844' || state.vp === '320x568') && (state.screen === 'home-landscape' || state.screen === 'home-pc')) {
        state.screen = 'home-portrait';
      }
      render();
      return;
    }

    btn = e.target.closest('[data-acc]');
    if (btn) {
      state.account = btn.getAttribute('data-acc');
      render();
      return;
    }

    btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    var val = btn.getAttribute('data-val');

    if (act === 'pause' || act === 'match-settings') {
      const dialog = document.getElementById('matchDialog');
      const settings = act === 'match-settings';
      dialog.querySelector('h2').textContent = settings ? 'Cài đặt trận' : 'Tạm dừng';
      dialog.querySelector('.match-options').hidden = !settings;
      dialog.querySelector('.match-exit').hidden = settings;
      dialog.querySelector('.resume').textContent = settings ? 'Áp dụng' : 'Tiếp tục';
      dialog.querySelector('select').value = state.controls;
      dialog.querySelector('input').checked = state.kitchenAlert;
      dialog.showModal();
      return;
    }
    if (act === 'open-screen') {
      state.screen = val;
      state.vp = btn.getAttribute('data-vp') || SCREENS[val].defaultVp;
    } else if (act === 'prev-char') {
      cycleChar(-1);
    } else if (act === 'next-char') {
      cycleChar(1);
    } else if (act === 'toggle-stats') {
      state.statsOpen = !state.statsOpen;
    } else if (act === 'pick-char') {
      state.charId = val;
      ensureDistinctRoster();
    } else if (act === 'set-role') {
      state.setupRole = val;
    } else if (act === 'car-char') {
      stepRoleCarousel(Number(val) || 1);
    } else if (act === 'car-court') {
      stepCourtCarousel(Number(val) || 1);
    } else if (act === 'pick-diff') {
      state.diffId = val;
    } else if (act === 'set-dbl') {
      state.doubles = val === '1';
      state.setupRole = state.doubles ? 'mate' : 'opp1';
      ensureDistinctRoster();
    } else if (act === 'set-rules') {
      state.rules = val;
    } else if (act === 'go-setup') {
      state.screen = 'setup';
    } else if (act === 'go-match') {
      state.screen = 'match-hud';
    } else if (act === 'go-result') {
      state.screen = 'result';
    } else if (act === 'go-home') {
      state.screen = state.vp === '1366x768' ? 'home-pc' : (state.vp === '844x390' || state.vp === '568x320' ? 'home-landscape' : 'home-portrait');
    } else if (act === 'toggle-ctl') {
      state.controls = state.controls === 's5' ? 's3' : 's5';
    } else if (act === 'toggle-kitchen') {
      state.kitchenAlert = !state.kitchenAlert;
    } else if (act === 'cycle-mcmd') {
      state.mcmdIdx = (state.mcmdIdx + 1) % MCMDS.length;
    } else if (act === 'cycle-acc') {
      var order = ['guest', 'signed', 'long14'];
      state.account = order[(order.indexOf(state.account) + 1) % order.length];
    } else if (act === 'toggle-stars') {
      state.stars = state.stars === 1250 ? 120 : 1250;
    } else if (act === 'toggle-cup') {
      state.cupActive = !state.cupActive;
    }
    render();
  });

  function bindClick(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function () { fn(); render(); });
  }

  bindClick('btnStars', function () { state.stars = state.stars === 1250 ? 120 : 1250; });
  bindClick('btnOffline', function () { state.offline = !state.offline; });
  bindClick('btnInstalled', function () { state.installed = !state.installed; });
  bindClick('btnDoubles', function () { state.doubles = !state.doubles; state.setupRole = state.doubles ? 'mate' : 'opp1'; ensureDistinctRoster(); });
  bindClick('btnCtl5', function () { state.controls = state.controls === 's5' ? 's3' : 's5'; });
  bindClick('btnSafe', function () { state.safeArea = !state.safeArea; });
  bindClick('btnCup', function () { state.cupActive = !state.cupActive; });
  bindClick('btnWin', function () { state.resultWin = !state.resultWin; });
  bindClick('btnHideBar', function () {
    state.barHidden = true;
    var showBtn = document.getElementById('btnShowBar');
    if (showBtn) showBtn.hidden = false;
  });
  bindClick('btnShowBar', function () {
    state.barHidden = false;
    var showBtn = document.getElementById('btnShowBar');
    if (showBtn) showBtn.hidden = true;
  });

  var selChar = document.getElementById('selChar');
  if (selChar) selChar.addEventListener('change', function () { state.charId = selChar.value; ensureDistinctRoster(); render(); });
  var selCourt = document.getElementById('selCourt');
  if (selCourt) selCourt.addEventListener('change', function () { state.courtId = selCourt.value; render(); });

  const matchDialog = document.getElementById('matchDialog');
  matchDialog.addEventListener('submit', function(e) {
    e.preventDefault();
    const leave = e.submitter?.value === 'home';
    const settings = !matchDialog.querySelector('.match-options').hidden;
    matchDialog.close();
    if (leave) {
      state.screen = state.vp === '1366x768' ? 'home-pc' : VIEWPORTS[state.vp].w > VIEWPORTS[state.vp].h ? 'home-landscape' : 'home-portrait';
    } else if (settings) {
      state.controls = matchDialog.querySelector('select').value;
      state.kitchenAlert = matchDialog.querySelector('input').checked;
    } else return;
    render();
    if (!leave) document.querySelector('[data-pik-id="bSetM"]')?.focus();
  });
  window.addEventListener('hashchange', render);
  let resizeFrame;
  window.addEventListener('resize', function () {
    if (location.hash !== '#thu') return;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(render);
  });
  document.addEventListener('keydown', function(e) {
    if (!matchDialog.open && e.key === 'Escape' && location.hash === '#thu') location.hash = '';
  });
  render();
})();

// Thử điều khiển cảm ứng độc lập với mô phỏng trận đấu.
document.addEventListener('pointerdown', function (event) {
  const base = event.target.closest('.b-joy-base');
  if (!base || base.hasAttribute('data-dragging')) return;
  const knob = base.querySelector('.b-joy-knob');
  const rect = base.getBoundingClientRect();
  const radius = (rect.width - knob.getBoundingClientRect().width) / 2;
  const scale = base.offsetWidth / rect.width;
  base.dataset.dragging = '1';
  base.setPointerCapture(event.pointerId);
  function move(e) {
    if (e.pointerId !== event.pointerId) return;
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    const factor = scale * Math.min(1, radius / (Math.hypot(x, y) || 1));
    knob.style.transform = 'translate(' + x * factor + 'px,' + y * factor + 'px)';
  }
  function reset(e) {
    if (e.pointerId !== event.pointerId) return;
    knob.style.transform = '';
    delete base.dataset.dragging;
    base.removeEventListener('pointermove', move);
    base.removeEventListener('lostpointercapture', reset);
  }
  base.addEventListener('pointermove', move);
  base.addEventListener('lostpointercapture', reset);
  move(event);
});
document.addEventListener('click', function (e) {
  const pad = e.target.closest('.b-pad-btn');
  if (!pad) return;
  pad.classList.add('is-pressed');
  setTimeout(() => pad.classList.remove('is-pressed'), 180);
});
