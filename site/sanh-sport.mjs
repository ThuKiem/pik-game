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

export function findActiveCup(tours, preferredLvl = 'mid', preferredDbl = false, roundNames = null) {
  if (!tours || typeof tours !== 'object') return null;
  const makeKey = (lvl, dbl) => lvl + (dbl ? ':d' : '');
  const order = [[preferredLvl, !!preferredDbl]];
  for (const dbl of [false, true]) {
    for (const lvl of TOUR_LEVEL_ORDER) {
      if (lvl === preferredLvl && dbl === !!preferredDbl) continue;
      order.push([lvl, dbl]);
    }
  }
  for (const [lvl, dbl] of order) {
    const t = tours[makeKey(lvl, dbl)];
    if (isCupInProgress(t)) {
      const rName = (roundNames && roundNames[t.round] && roundNames[t.round].name) || ('Vòng ' + (t.round + 1));
      return {
        key: makeKey(lvl, dbl),
        lvl: t.lvl || lvl,
        dbl: !!(t.dbl != null ? t.dbl : dbl),
        round: t.round,
        roundName: rName,
      };
    }
  }
  return null;
}

export function homeSlotModel({
  activeCup = null,
  learned = false,
  canInstall = false,
  worldTourOpen = false,
} = {}) {
  // World Tour mặc định ẩn ở đợt triển khai này; chỉ bật khi có cờ worldTourOpen thật.
  if (worldTourOpen) return { kind: 'tour', label: 'WORLD TOUR' };
  if (activeCup) {
    return {
      kind: 'cup',
      prefix: 'Tiếp tục',
      highlight: 'Cúp · ' + activeCup.roundName,
      text: 'Tiếp tục Cúp · ' + activeCup.roundName,
      cup: activeCup,
    };
  }
  if (!learned) {
    return {
      kind: 'learn',
      prefix: 'Lần đầu chơi?',
      highlight: 'Học chơi trong 3 phút',
      text: 'Lần đầu chơi? Học chơi trong 3 phút',
    };
  }
  if (canInstall) {
    return {
      kind: 'install',
      text: 'Cài PIK!',
    };
  }
  return { kind: 'empty', text: '' };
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

  const cupBadge = !!(worldTourOpen && activeCup);
  const tourSub = cupBadge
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
      badge: cupBadge,
    },
    academy: {
      title: 'Học viện',
      sub: 'Học chơi · 12 bài',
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
      return found.id === 'vot-go' ? 'Vợt Chuẩn' : found.name;
    }
  }
  return 'Vợt Chuẩn';
}
