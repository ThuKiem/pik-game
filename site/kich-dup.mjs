// Chạm hai lần / kích đúp vào thẻ vật phẩm ở Tủ đồ và Cửa hàng (Trung 25/12). Lần bấm đầu đã vẽ lại lưới nên không dùng được dblclick của trình duyệt.
// Trả về null: lần bấm thường. Trả về { on }: lần thứ hai của cú kích đúp, on = món có đang mặc/thử TRƯỚC lần bấm đầu hay không.
// Lưới vừa vẽ lại làm thẻ khác trôi vào dưới ngón tay thì trả { lac: true }: bỏ qua, không đụng nhầm món đó. Phím Enter không tính là kích đúp.
export const KICH_DUP = 400, GAN = 24;
export function taoKichDup(vung) {
  let t = null;
  globalThis.document?.addEventListener?.('click', e => { if (!e.target.closest?.(vung)) t = null; }, true);
  return (e, f, on) => {
    const truoc = t; t = null;
    if (!e?.detail) return null;
    if (truoc && e.timeStamp - truoc.luc <= KICH_DUP) {
      if (truoc.f === f && truoc.xong) return { lac: true }; // bấm ba lần liền: lần thứ ba không đổi lại
      if (truoc.f === f) { t = { ...truoc, xong: true, luc: e.timeStamp }; return { on: truoc.on }; }
      if (Math.hypot(e.clientX - truoc.x, e.clientY - truoc.y) <= GAN) return { lac: true };
    }
    t = { f, on: !!on, luc: e.timeStamp, x: e.clientX, y: e.clientY };
    return null;
  };
}
