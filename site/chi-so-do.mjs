// Cùng một bảng cho thẻ cửa hàng, Tủ đồ và trận gặp máy.
// Đơn vị là điểm phần trăm. Trang phục và biểu cảm không có chỉ số, trừ áo quần của bộ vô địch World Tour.
const bonus = {
  vet: {win: 1}, cham: {vreflex: 1},
  tay: {vreflex: 1}, can: {reach: 1}, bong: {win: 1}, tui: {speed: 1}
};
// Vợt và giày thuê hoặc mua đứt (mã trong shop-catalog.mjs). Mỗi món 2 điểm phần trăm chia đều cho hai chỉ số,
// bằng món tốt nhất cùng ô mua bằng Sao riêng. Mười cặp không trùng nhau: giày luôn có Tốc độ, vợt không có Tốc độ.
// Vợt hoặc giày chưa có trong bảng thì không cộng.
export const lookStats = {
  'vot-gach-bong': {win: 1, reach: 1},
  'vot-den-long': {win: 1, vreflex: 1},
  'vot-la-dua': {reach: 1, vreflex: 1},
  'vot-guong-bac': {power: 1, vreflex: 1},
  'vot-song-dien': {power: 1, reach: 1},
  'vot-dai-ngan-ha': {power: 1, win: 1},
  // Vợt theo mùa (do-mua.mjs) cũng 2 điểm, để người dùng đồ lễ không bị thiệt so với vợt cùng ô.
  'vot-keo-gay': {power: 1, reach: 1},
  'vot-dem-nguoc': {win: 1, vreflex: 1},
  'vot-suong-nui': {win: 1, reach: 1},
  'vot-li-xi': {power: 1, vreflex: 1},
  // Năm vợt đặc biệt mới (vot-dac-biet.mjs)
  'vot-legend': {power: 1, win: 1},
  'vot-phuong-hoang': {power: 1, vreflex: 1},
  'vot-thu-khoa': {win: 1, vreflex: 1},
  'vot-ba-muoi-ngay': {win: 1, reach: 1},
  'vot-trang-luoi': {reach: 1, vreflex: 1},
  'vot-canh-buom': {win: 1, vreflex: 1},
  'vot-dua-hau': {power: 1, reach: 1},
  'vot-den-ong-sao': {win: 1, reach: 1},
  'vot-bi-ngo': {power: 1, vreflex: 1},
  // Đồ World Tour (do-tour.mjs) không cộng chỉ số, trừ tám món quà vô địch dưới đây (Trung chốt 25/12/2026).
  // Vợt và giày 2 điểm như món tốt nhất trong Cửa hàng, sáu món kia 1 điểm: đủ tám món thì mỗi chỉ số đúng 2 điểm trước khi chia theo trần.
  // Hai mẫu cùng chỉ số: 'vo-dich' đang dùng, 'muc' dự phòng (MAU_BO trong world-tour-rewards.mjs).
  ...Object.fromEntries(['vo-dich', 'muc'].flatMap(m => Object.entries({
    ao: {reach: 1}, vot: {power: 1, win: 1}, giay: {speed: 1, reach: 1}, mu: {power: 1},
    bang: {vreflex: 1}, vo: {speed: 1}, kinh: {win: 1}, bong: {vreflex: 1}
  }).map(([k, st]) => [k + '-' + m, st]))),
  // Mũ và giày theo mùa: mũ 1 điểm, giày 2 điểm như giày thuê (Trung chốt 26/12/2026). Băng tay, vớ, kính cùng mùa: 1 điểm, ghi ở ITEMS trong index.html.
  'mu-suong-nui': {power: 1},
  'giay-suong-nui': {speed: 1, vreflex: 1},
  'mu-canh-mai': {reach: 1},
  'giay-canh-mai': {power: 1, win: 1},
  'giay-trang-tinh': {speed: 1, win: 1},
  'giay-de-neon': {speed: 1, power: 1},
  'giay-gach-bong': {speed: 1, reach: 1},
  'giay-may-trang': {speed: 1, vreflex: 1}
};
export const labels = {power:'Lực', win:'Khoảng Chuẩn', speed:'Tốc độ', reach:'Tầm với', vreflex:'Phản xạ vô lê'};
export const lookBonus = (id, slot) => lookStats[id] || bonus[slot] || {};
export const bonusText = points => Object.entries(points).map(([k,v]) => labels[k]+' +'+v+'%').join(' · ');

// Ô ngoại hình ứng với loại món trong Vật phẩm. Món ngoại hình còn quyền dùng thay món cùng ô bên dưới,
// nên mỗi ô chỉ tính một lần. Tháo ra hoặc hết hạn thì món bên dưới có tác dụng lại.
const slotType = {bo: 'bo', vot: 'vot', giay: 'giay', mu: 'mu', tay: 'tay', vet: 'bong', bong: 'bong'};
export const covered = (look = {}) => new Set(Object.keys(look).map(s => slotType[s]).filter(Boolean));
export function gearParts(items, look = {}) {
  const used = new Set(), parts = [];
  const add = (slot, points) => {if (!used.has(slot)) {used.add(slot); parts.push(points || {})}};
  for (const [slot, id] of Object.entries(look)) add(slotType[slot] || slot, lookBonus(id, slot));
  for (const item of items) add(item.t, item.st);
  return parts;
}

// Thưởng khi mặc đủ tám món vô địch World Tour: cộng thẳng vào từng chỉ số, nằm ngoài trần của từng món.
export const THUONG_BO = .05;
// Chặn từng chỉ số trước, rồi chia đều theo tỷ trọng khi vượt ngân sách chung.
// Tính bằng điểm cơ bản nguyên, làm tròn xuống để tổng luôn nằm trong giới hạn.
export function itemStats(parts, duBo = false) {
  const sum = {};
  for (const part of parts) for (const [k,v] of Object.entries(part)) {
    if (Object.hasOwn(labels,k) && v>0) sum[k]=Math.min(2,(sum[k]||0)+v);
  }
  const total = Math.max(5,Object.values(sum).reduce((a,b)=>a+b,0));
  const out = Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.floor(v*500/total)/10000]));
  if (duBo) for (const k of Object.keys(labels)) out[k] = Math.round(((out[k]||0)+THUONG_BO)*10000)/10000;
  return out;
}
export function matchStats(parts, local, fair, watching, duBo = false) {
  return local && !fair && !watching ? itemStats(parts, duBo) : {};
}
