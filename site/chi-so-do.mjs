// Cùng một bảng cho thẻ cửa hàng, Tủ đồ và trận gặp máy.
// Đơn vị là điểm phần trăm. Trang phục và biểu cảm không có chỉ số.
const bonus = {
  vot: {power: 1}, giay: {speed: 1}, vet: {win: 1}, cham: {vreflex: 1},
  tay: {vreflex: 1}, can: {reach: 1}, bong: {win: 1}, tui: {speed: 1}
};
const labels = {power:'Lực', win:'Khoảng Chuẩn', speed:'Tốc độ', reach:'Tầm với', vreflex:'Phản xạ vô lê'};
export const slotBonus = slot => bonus[slot] || {};
export const bonusText = points => Object.entries(points).map(([k,v]) => labels[k]+' +'+v+'%').join(' · ');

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
