// Cùng một bảng cho thẻ cửa hàng, Tủ đồ và trận gặp máy.
// Đơn vị là điểm phần trăm. Trang phục và biểu cảm không có chỉ số.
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
  // Vợt World Tour (do-tour.mjs): cũng 2 điểm, bằng vợt tốt nhất trong Cửa hàng. Áo và phụ kiện World Tour không có chỉ số.
  'vot-binh-minh-ho-tay': {win: 1, vreflex: 1},
  'vot-su-tu-bien': {reach: 1, vreflex: 1},
  'vot-anh-kim-paris': {power: 1, vreflex: 1},
  'vot-world-tour': {power: 1, win: 1},
  'vot-bon-mua': {win: 1, reach: 1},
  'vot-ban-do-sao': {power: 1, reach: 1},
  // Năm vợt đặc biệt mới (vot-dac-biet.mjs)
  'vot-legend': {power: 1, win: 1},
  'vot-phuong-hoang': {power: 1, vreflex: 1},
  'vot-thu-khoa': {win: 1, vreflex: 1},
  'vot-ba-muoi-ngay': {win: 1, reach: 1},
  'vot-trang-luoi': {reach: 1, vreflex: 1},
  'giay-trang-tinh': {speed: 1, win: 1},
  'giay-de-neon': {speed: 1, power: 1},
  'giay-gach-bong': {speed: 1, reach: 1},
  'giay-may-trang': {speed: 1, vreflex: 1}
};
const labels = {power:'Lực', win:'Khoảng Chuẩn', speed:'Tốc độ', reach:'Tầm với', vreflex:'Phản xạ vô lê'};
export const lookBonus = (id, slot) => lookStats[id] || bonus[slot] || {};
export const bonusText = points => Object.entries(points).map(([k,v]) => labels[k]+' +'+v+'%').join(' · ');

// Ô ngoại hình ứng với loại món trong Vật phẩm. Món ngoại hình còn quyền dùng thay món cùng ô bên dưới,
// nên mỗi ô chỉ tính một lần. Tháo ra hoặc hết hạn thì món bên dưới có tác dụng lại.
const slotType = {vot: 'vot', giay: 'giay', tay: 'tay', vet: 'bong', bong: 'bong'};
export const covered = (look = {}) => new Set(Object.keys(look).map(s => slotType[s]).filter(Boolean));
export function gearParts(items, look = {}) {
  const used = new Set(), parts = [];
  const add = (slot, points) => {if (!used.has(slot)) {used.add(slot); parts.push(points || {})}};
  for (const [slot, id] of Object.entries(look)) add(slotType[slot] || slot, lookBonus(id, slot));
  for (const item of items) add(item.t, item.st);
  return parts;
}

// Chặn từng chỉ số trước, rồi chia đều theo tỷ trọng khi vượt ngân sách chung.
// Tính bằng điểm cơ bản nguyên, làm tròn xuống để tổng luôn nằm trong giới hạn.
export function itemStats(parts) {
  const sum = {};
  for (const part of parts) for (const [k,v] of Object.entries(part)) {
    if (Object.hasOwn(labels,k) && v>0) sum[k]=Math.min(2,(sum[k]||0)+v);
  }
  const total = Math.max(5,Object.values(sum).reduce((a,b)=>a+b,0));
  return Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,Math.floor(v*500/total)/10000]));
}
export function matchStats(parts, local, fair, watching) {
  return local && !fair && !watching ? itemStats(parts) : {};
}
