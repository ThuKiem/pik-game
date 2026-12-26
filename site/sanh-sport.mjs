// Lớp trình diễn thuần (view-model) cho Trang chủ PIK! Sport.
// Không đụng DOM hay three.js (docs/kien-truc.md): chỉ nhận dữ liệu trạng thái và trả về dữ liệu hiển thị.

const DEFAULT_CHAR = 'moon';
const TOUR_LEVEL_ORDER = ['easy', 'mid', 'hard'];

export function formatStars(value) {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function homeTopModel({
  prefsName = '',
  acc = null,
  charKey = DEFAULT_CHAR,
  wallet = 0,
  pend = 0,
  avatarCode = '',
} = {}) {
  const cleanName = String(prefsName || '').trim().slice(0, 14);
  const signedIn = !!(acc && (acc.uid || acc.email || acc.tok));
  const emailAlias = acc && acc.email ? String(acc.email).split('@')[0].slice(0, 14) : '';
  const displayName = cleanName || (signedIn && emailAlias) || 'Khách';
  const isGuest = !signedIn;
  const showLoginHint = !signedIn;
  const starsText = formatStars(wallet);
  const pendNum = Math.max(0, Math.floor(Number(pend) || 0));
  const pendText = pendNum > 0 ? '+' + formatStars(pendNum) : '';
  const accAria = signedIn
    ? 'Tài khoản: ' + (acc.email || displayName)
    : displayName === 'Khách'
      ? 'Khách · Bấm để đăng nhập tài khoản'
      : displayName + ' · Bấm để đăng nhập tài khoản';

  return {
    avatarKey: charKey || DEFAULT_CHAR,
    // Đã đăng nhập và đã tạo hình đại diện: luôn hiện hình đó, đổi nhân vật không đổi theo. Khách vẫn hiện nhân vật (Trung 25/12).
    avatarCode: signedIn ? avatarCode || '' : '',
    displayName,
    isGuest,
    showLoginHint,
    loginHint: showLoginHint ? 'Đăng nhập' : '',
    starsText,
    pendText,
    accAria,
  };
}

export function isCupInProgress(tour) {
  return !!(tour && tour.groups && tour.state === 'play' && (tour.round > 0 || tour.retry < 1));
}

// Khóa lưu một giải cá nhân trong pik_tour: 'mid' là giải đơn mức Vừa, 'dmid' là giải đôi mức Vừa.
// site/index.html ghi và sảnh đọc cùng một hàm này; tách làm hai nơi thì sảnh không thấy giải đôi đang đánh dở.
export function tourKey(lvl, dbl) {
  return (dbl ? 'd' : '') + lvl;
}

export function findActiveCup(tours, preferredLvl = 'mid', preferredDbl = false, roundNames = null) {
  if (!tours || typeof tours !== 'object') return null;
  const order = [[preferredLvl, !!preferredDbl]];
  for (const dbl of [false, true]) {
    for (const lvl of TOUR_LEVEL_ORDER) {
      if (lvl === preferredLvl && dbl === !!preferredDbl) continue;
      order.push([lvl, dbl]);
    }
  }
  for (const [lvl, dbl] of order) {
    const t = tours[tourKey(lvl, dbl)];
    if (isCupInProgress(t)) {
      const rName = (roundNames && roundNames[t.round] && roundNames[t.round].name) || ('Vòng ' + (t.round + 1));
      return {
        key: tourKey(lvl, dbl),
        lvl: t.lvl || lvl,
        dbl: !!(t.dbl != null ? t.dbl : dbl),
        round: t.round,
        roundName: rName,
      };
    }
  }
  return null;
}

export function homeStatsModel(bar, charName = '') {
  const arr = Array.isArray(bar) ? bar : [50, 50, 50];
  const clamp = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  const items = [
    { key: 'reach', label: 'Tầm với', value: clamp(arr[0]) },
    { key: 'speed', label: 'Tốc độ', value: clamp(arr[1]) },
    { key: 'power', label: 'Lực', value: clamp(arr[2]) },
  ];
  const prefix = charName ? `Chỉ số ${charName}: ` : 'Chỉ số nhân vật: ';
  const ariaLabel = prefix + items.map(it => `${it.label} ${it.value} trên 100`).join(', ');
  return { items, ariaLabel };
}

export function homeSlotModel({
  activeCup = null,
  learned = false,
  canInstall = false,
  worldTourOpen = false,
  worldTourProgress = null,
} = {}) {
  // Luôn hiển thị thanh WORLD TOUR ngay trên hàng Đấu với máy; tách trạng thái hiển thị khỏi cờ mở tính năng.
  if (worldTourOpen) {
    const hasProg = !!(worldTourProgress && worldTourProgress.stageNum && worldTourProgress.charName);
    const progText = hasProg
      ? `Chặng ${worldTourProgress.stageNum} · ${worldTourProgress.charName}`
      : '';
    return {
      kind: 'tour',
      open: true,
      label: 'WORLD TOUR',
      actionText: hasProg ? 'Tiếp tục' : 'Khám phá',
      showChevron: true,
      progressText: progText,
      avatarKey: hasProg ? (worldTourProgress.charKey || '') : '',
      ariaLabel: hasProg
        ? `World Tour · ${progText} · Tiếp tục`
        : 'World Tour · Khám phá',
    };
  }
  return {
    kind: 'tour-soon',
    open: false,
    label: 'WORLD TOUR',
    actionText: '',
    badge: '',
    showChevron: false,
    progressText: '',
    avatarKey: '',
    ariaLabel: 'WORLD TOUR',
    activeCup,
    learned: !!learned,
    canInstall: !!canInstall,
  };
}

export function resolveRosterAfterMeChange(orig = {}, nextMe = DEFAULT_CHAR, charKeys = [], isDoubles = false) {
  const keys = Array.isArray(charKeys) && charKeys.length
    ? charKeys
    : ['moon', 'truu', 'lyn', 'su', 'ian', 'kens', 'minh', 'lan', 'camille'];
  const me = keys.includes(nextMe) ? nextMe : (orig.me || keys[0]);
  const fallbackPool = [];
  if (orig.me && orig.me !== me && keys.includes(orig.me)) fallbackPool.push(orig.me);
  for (const k of keys) {
    if (k !== me && !fallbackPool.includes(k)) fallbackPool.push(k);
  }

  if (!isDoubles) {
    const ai = orig.ai && orig.ai !== me && keys.includes(orig.ai)
      ? orig.ai
      : (fallbackPool[0] || me);
    return {
      me,
      ai,
      mate: orig.mate || fallbackPool[1] || ai,
      ai2: orig.ai2 || fallbackPool[2] || ai,
    };
  }

  const used = new Set([me]);
  const pickSlot = prev => {
    if (prev && !used.has(prev) && keys.includes(prev)) {
      used.add(prev);
      return prev;
    }
    const rep = fallbackPool.find(k => !used.has(k)) || keys.find(k => !used.has(k)) || me;
    used.add(rep);
    return rep;
  };
  const mate = pickSlot(orig.mate);
  const ai = pickSlot(orig.ai);
  const ai2 = pickSlot(orig.ai2);
  return { me, mate, ai, ai2 };
}

export function homePlayModel({
  dbl = false,
  diffName = 'Vừa',
  rulesName = 'Nhanh',
} = {}) {
  const mode = dbl ? 'Đôi' : 'Đơn';
  const diff = String(diffName || 'Vừa');
  const rule = String(rulesName || 'Nhanh');
  return {
    title: 'ĐẤU VỚI MÁY',
    fullSub: `${mode} · ${diff} · ${rule}`,
    shortSub: `${mode} · ${diff}`,
  };
}

export function homeModesModel({
  activeCup = null,
  groupAlert = null,
  dailyState = null,
  dailyTask = null,
  worldTourOpen = false,
  onlineRanked = false,
} = {}) {
  let dailySub = 'Hôm nay';
  let dailyDone = false;
  if (dailyState && dailyState.done) {
    dailySub = '✓ Xong hôm nay';
    dailyDone = true;
  } else if (dailyState && dailyTask && dailyTask.n > 1 && dailyState.prog > 0) {
    dailySub = `Hôm nay · ${dailyState.prog}/${dailyTask.n}`;
  }

  const hasGroup = !!(groupAlert && groupAlert.label);
  const cupBadge = !!activeCup;
  const tourBadge = hasGroup || cupBadge;
  const tourSub = hasGroup
    ? groupAlert.label
    : cupBadge
      ? '▶ Tiếp tục · ' + activeCup.roundName
      : 'Cúp · Giải nhóm';

  return {
    online: {
      title: 'Online',
      sub: 'Tạo / Nhập mã',
      rankedVisible: !!onlineRanked,
    },
    tour: {
      title: 'Giải đấu',
      sub: tourSub,
      badge: tourBadge,
      urgent: !!(hasGroup && groupAlert.urgent),
    },
    academy: {
      title: 'Học viện',
      sub: '10 khoa · 60 bài',
    },
    daily: {
      title: 'Thử thách',
      sub: dailySub,
      done: dailyDone,
    },
  };
}

export function cycleCharKey(keys, currentKey, dir = 1) {
  const list = Array.isArray(keys) && keys.length ? keys : [DEFAULT_CHAR];
  const idx = list.indexOf(currentKey);
  if (idx < 0) return list[0];
  const step = dir < 0 ? -1 : 1;
  return list[(idx + step + list.length) % list.length];
}

export function paddleLabel(votId, items) {
  if (Array.isArray(items)) {
    const found = items.find(i => i && i.id === votId);
    if (found && found.name) {
      return found.name;
    }
  }
  return 'Vợt Basic';
}
