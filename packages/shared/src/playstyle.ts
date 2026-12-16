// Phong cách chơi và mẫu vợt (Master Plan v2.2, mục 3.2–3.4, 5.10).
// Mỗi phong cách và mỗi mẫu vợt dời chỉ số giữa các cặp đánh đổi: phần cộng luôn bằng phần trừ.
// Cộng phần trăm phong cách với vợt trước, kẹp ±10% (STAT_CAP), rồi mới nhân một lần vào chỉ số gốc của nhân vật
// (TRAIT của v.94, ví dụ Truu power 1.12, Su speed 1.16, Moon win 1.4), nên không vượt ±10% do nhân liên tiếp
// và không đổi đặc tính gốc của nhân vật.
// Đồ tăng chỉ số của v77 (tối đa +10% mỗi chỉ số, ICAP trong site/index.html) cộng vào cùng phần trăm đó chứ không nhân thêm.
// Đấu công bằng tắt đồ, nên khi đó tổng thay đổi so với nhân vật gốc chỉ là lối chơi, trong ±10%.
// Toàn diện + Cân bằng không dời gì và không có nội tại về lối đánh, nên trận giữ đúng như bản v.94.
// Ngoại hình vợt (màu, họa tiết) nằm ở Tủ đồ và không đổi chỉ số; tệp này chỉ lo phần lõi vợt.

export type StatKey = 'power' | 'control' | 'spin' | 'speed' | 'agility';
export type StatShift = Readonly<Partial<Record<StatKey, number>>>;

export const STAT_KEYS: readonly StatKey[] = ['power', 'control', 'spin', 'speed', 'agility'];
export const STAT_CAP = 0.1;

// Nội tại nhỏ: đổi kiểu đánh, không cộng sức mạnh thô.
export interface Passive {
  /** Hệ số độ nảy lần chạm sân đầu tiên của cú Drive (1 = như cũ). */
  readonly driveKick?: number;
  /** Cú Dink rơi lùi xa lưới thêm chừng này mét và qua lưới cao hơn. */
  readonly dinkLoose?: number;
  /** Vòng canh nhịp hiện sớm thêm chừng này giây khi đỡ cú Smash. Chỉ là hình hiển thị, không đổi khoảng Chuẩn hay bóng. */
  readonly smashRingLead?: number;
  /** Tự lao người: bóng ở góc chết xa tầm với thêm tối đa chừng này mét vẫn cứu được, nhưng chỉ thành bóng bổng. */
  readonly dive?: number;
  /** Sau một lần lao người phải qua chừng này pha (tính cả pha vừa lao) mới lao được nữa. 2 = tối đa một lần mỗi pha, nghỉ pha kế tiếp. */
  readonly diveCooldown?: number;
  /** Trận đôi (chưa làm): ping chiến thuật hiện rõ hơn trên màn hình đồng đội. */
  readonly pingBoost?: boolean;
}

export interface Playstyle {
  readonly id: PlaystyleId;
  readonly name: string;
  readonly en: string;
  readonly shift: StatShift;
  readonly passive: Passive;
}
export interface PaddleModel {
  readonly id: PaddleId;
  readonly name: string;
  readonly core: string;
  readonly shift: StatShift;
}

export type PlaystyleId = 'allcourt' | 'banger' | 'dinker' | 'speedster';
export type PaddleId = 'balanced' | 'power' | 'control';

export const PLAYSTYLES: Readonly<Record<PlaystyleId, Playstyle>> = Object.freeze({
  allcourt: { id: 'allcourt', name: 'Toàn diện', en: 'All-Court', shift: {}, passive: { pingBoost: true } },
  banger: {
    id: 'banger', name: 'Tay đập', en: 'The Banger',
    shift: { power: 0.06, spin: 0.04, control: -0.06, agility: -0.04 },
    passive: { driveKick: 1.1, dinkLoose: 0.3 },
  },
  dinker: {
    id: 'dinker', name: 'Bậc thầy Kitchen', en: 'The Dinker',
    shift: { control: 0.06, agility: 0.04, power: -0.06, speed: -0.04 },
    passive: { smashRingLead: 0.15 },
  },
  speedster: {
    id: 'speedster', name: 'Vua bao sân', en: 'The Speedster',
    shift: { speed: 0.05, power: -0.03, agility: -0.02 },
    passive: { dive: 0.35, diveCooldown: 2 },
  },
});

export const PADDLE_MODELS: Readonly<Record<PaddleId, PaddleModel>> = Object.freeze({
  balanced: { id: 'balanced', name: 'Cân bằng', core: 'Lõi vừa', shift: {} },
  power: { id: 'power', name: 'Thiên lực', core: 'Lõi mỏng', shift: { power: 0.04, control: -0.04 } },
  control: { id: 'control', name: 'Thiên kiểm soát', core: 'Lõi dày', shift: { control: 0.04, power: -0.04 } },
});

export interface Build {
  readonly playstyle: PlaystyleId;
  readonly paddle: PaddleId;
}
export const DEFAULT_BUILD: Build = Object.freeze({ playstyle: 'allcourt', paddle: 'balanced' });

const own = (o: object, k: unknown): boolean => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/** Hồ sơ cũ, dữ liệu hỏng hay mã lạ đều trở về Toàn diện + Cân bằng. */
export function normalizeBuild(raw: unknown): Build {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    playstyle: own(PLAYSTYLES, r.playstyle) ? (r.playstyle as PlaystyleId) : DEFAULT_BUILD.playstyle,
    paddle: own(PADDLE_MODELS, r.paddle) ? (r.paddle as PaddleId) : DEFAULT_BUILD.paddle,
  };
}

const clampCap = (v: number): number => Math.max(-STAT_CAP, Math.min(STAT_CAP, v));
const round4 = (v: number): number => Math.round(v * 1e4) / 1e4;

/** Tổng dời chỉ số của phong cách + vợt, mỗi chỉ số trong ±10%. Luôn đủ 5 khóa. */
export function buildShift(build: Build): Record<StatKey, number> {
  const b = normalizeBuild(build);
  const out = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) {
    const v = (PLAYSTYLES[b.playstyle].shift[k] ?? 0) + (PADDLE_MODELS[b.paddle].shift[k] ?? 0);
    out[k] = round4(clampCap(v));
  }
  return out;
}

/** Chỉ số đồ tăng chỉ số của v77 (đã kẹp ICAP), cùng tên khóa với site/index.html. */
export interface ItemStats {
  power?: number;
  win?: number;
  speed?: number;
  reach?: number;
  vreflex?: number;
  hype?: number;
}

export interface Traits {
  power: number;
  win: number;
  speed: number;
  reach: number;
  vreflex?: number;
  [k: string]: unknown;
}

export interface BuildTraits {
  /** Nhân vào cú Drive/Smash (chia thời gian bay). */
  power: number;
  /** Độ rộng khoảng Chuẩn khi canh nhịp. */
  win: number;
  /** Tốc độ chạy tối đa. */
  speed: number;
  /** Thời gian phản xạ vô lê (nhỏ hơn là nhanh tay hơn). Không có khi giữ nguyên. */
  vreflex?: number;
  /** Hệ số xoáy của Drive, Dink, Drop (1 = như cũ). */
  spin: number;
  /** Hệ số tầm với khi vô lê (Nhanh tay, 1 = như cũ). */
  volley: number;
  /** Tỉ lệ cộng từ đồ v77 cho Hứng khởi nạp nhanh (0 = không có). */
  hype: number;
  /** Tổng phần trăm đã áp (lối chơi + đồ), để hiển thị và kiểm thử. */
  shift: Record<StatKey, number>;
  passive: Passive;
}

/**
 * Áp phong cách + vợt (và đồ v77 nếu có) lên chỉ số gốc của nhân vật: hệ số = 1 + lối chơi + đồ, nhân một lần.
 * Không đụng cú đặc biệt hay các trường khác của nhân vật.
 * Với Toàn diện + Cân bằng và không đồ, mọi hệ số là 1 nên kết quả trùng từng bit với chỉ số gốc v.94;
 * với Toàn diện + Cân bằng có đồ, kết quả trùng từng bit với cách tính đồ của v.94.
 */
export function applyBuild<T extends Traits>(base: T, build: Build, items: ItemStats = {}): T & BuildTraits {
  const b = normalizeBuild(build);
  const s = buildShift(b);
  const out = Object.assign({}, base) as T & BuildTraits;
  out.power = base.power * (1 + s.power + (items.power || 0));
  out.win = base.win * (1 + s.control + (items.win || 0));
  out.reach = base.reach * (1 + (items.reach || 0));
  out.speed = base.speed * (1 + s.speed + (items.speed || 0));
  if (s.agility || items.vreflex) out.vreflex = (base.vreflex || 1) * (1 - s.agility - (items.vreflex || 0));
  out.spin = 1 + s.spin;
  out.volley = 1 + s.agility;
  out.hype = items.hype || 0;
  out.passive = PLAYSTYLES[b.playstyle].passive;
  out.shift = {
    power: round4(s.power + (items.power || 0)), control: round4(s.control + (items.win || 0)), spin: s.spin,
    speed: round4(s.speed + (items.speed || 0)), agility: round4(s.agility + (items.vreflex || 0)),
  };
  return out;
}

/** Kiểm cho máy chủ sau này (pik_build_set): mọi chỉ số trong biên, phần cộng bằng phần trừ ở từng nguồn. */
export function isFairShift(shift: StatShift): boolean {
  let sum = 0;
  for (const k of STAT_KEYS) {
    const v = shift[k] ?? 0;
    if (Math.abs(v) > STAT_CAP + 1e-9) return false;
    sum += v;
  }
  return Math.abs(sum) < 1e-9;
}
