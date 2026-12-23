// Nhật ký lỗi trên máy (M3, FIX-197). Chỉ nằm trong máy người chơi, không gửi đi đâu.
// PIK_LOI.ghi(mã, lỗi) ghi một dòng đã làm sạch; lỗi trùng chỉ tăng số đếm. Không bao giờ ném lỗi ra ngoài.
(function () {
  'use strict';
  var KHOA = 'pik_loi', TOI_DA = 30, MOI_MA = 5, dem = {}, bo = 0, buoc = [], ds = [];
  // bỏ token, email, mã người dùng, mã phòng trong địa chỉ, chuỗi dài trông như khóa
  function sach(s) {
    return String(s == null ? '' : s)
      .replace(/eyJ[\w-]+(\.[\w-]+)*/g, '<token>')
      .replace(/\b(bearer|apikey|access_token|refresh_token|password|token|key)\b(["']?\s*[:=]\s*["']?|\s+)[^\s"'&,}]+/gi, '$1=<ẩn>')
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<email>')
      .replace(/[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/gi, '<mã>')
      .replace(/(https?:\/\/[^\s?#)]+)[?#][^\s):]*/g, '$1')
      .replace(/#[\w%&=,.-]{4,}/g, '#<ẩn>')
      .replace(/\b[\w-]{32,}\b/g, '<ẩn>')
      .slice(0, 300);
  }
  function ban() { try { var e = document.getElementById('appVer'); return e ? e.textContent.replace('PIK! ', '') : ''; } catch (_) { return ''; } }
  function luu() { try { localStorage.setItem(KHOA, JSON.stringify(ds)); } catch (_) { /* hết chỗ hoặc bị chặn lưu: giữ trong bộ nhớ */ } }
  try { var cu = JSON.parse(localStorage.getItem(KHOA) || '[]'); if (Array.isArray(cu)) ds = cu.slice(-TOI_DA); } catch (_) { ds = []; }
  function ghi(ma, loi) {
    try {
      ma = String(ma).slice(0, 40);
      var noi = sach(loi && loi.message || loi), dong = sach(loi && loi.stack ? String(loi.stack).split('\n').slice(1, 4).map(function (x) { return x.trim(); }).join(' < ') : '');
      for (var i = ds.length - 1; i >= 0; i--) if (ds[i].ma === ma && ds[i].noi === noi) {
        ds[i].lan = (ds[i].lan || 1) + 1; ds[i].cuoi = Date.now();
        if (ds[i].lan <= 3 || ds[i].lan % 20 === 0) luu(); // lỗi lặp mỗi khung hình không ghi đĩa liên tục
        return;
      }
      dem[ma] = (dem[ma] || 0) + 1; if (dem[ma] > MOI_MA) { bo++; return; }
      ds.push({ ma: ma, noi: noi, dong: dong, ban: ban(), luc: Date.now(), buoc: buoc.slice(-6) });
      if (ds.length > TOI_DA) ds = ds.slice(-TOI_DA);
      luu();
    } catch (_) { /* ghi nhật ký hỏng thì bỏ qua, không được làm hỏng game */ }
  }
  window.PIK_LOI = {
    ghi: ghi, sach: sach,
    buoc: function (t) { buoc.push(sach(t).slice(0, 40)); if (buoc.length > 12) buoc.shift(); },
    xem: function () { return ds.slice(); },
    xoa: function () { ds = []; dem = {}; bo = 0; luu(); },
    chu: function () {
      return ['PIK! ' + ban() + ' · ' + sach(navigator.userAgent) + ' · ' + innerWidth + 'x' + innerHeight + (bo ? ' · bỏ bớt ' + bo : '')].concat(ds.map(function (x) {
        return new Date(x.luc).toISOString() + ' ' + x.ban + ' [' + x.ma + '] x' + (x.lan || 1) + ' ' + x.noi + (x.dong ? ' | ' + x.dong : '') + (x.buoc && x.buoc.length ? ' | bước: ' + x.buoc.join(' > ') : '');
      })).join('\n');
    }
  };
  addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) { ghi('tai-tep', 'Không tải được ' + String(t.src || t.href).replace(location.origin, '')); return; }
    ghi('js', e.error || e.message);
  }, true);
  addEventListener('unhandledrejection', function (e) { ghi('promise', e.reason); });
})();
