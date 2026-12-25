// BẢN XEM THỬ, KHÔNG GỘP. Tài khoản giả có sẵn đồ, mọi lời gọi tới máy chủ thật đều trả lời giả ngay trong trang.
(function () {
  if (/^(pik-game\.pages\.dev)$/.test(location.hostname)) return; // không bao giờ chạy ở địa chỉ thật
  var UID = 'xem-thu', K = 'pik_xem_thu_2', TAM = ['cipu-open', 'park-series', 'lantern-masters', 'arena-finals'];
  if (!localStorage.getItem(K)) {
    localStorage.clear(); localStorage.setItem(K, '1');
    var ghi = function (k, v) { localStorage.setItem(k, JSON.stringify(v)); };
    ghi('pik3d', { name: 'Xem thử', assist: true, learned: true, me: 'truu', ai: 'minh', diff: 'mid', sanhDo: true });
    ghi('pik_acc', { at: 'thu:' + UID, rt: 'thu', exp: 4e9, uid: UID, email: 'xem@thu.pik', prov: 'email', meta: {} });
    ghi('pik_items', ['vot-vang', 'vot-ba-muoi-ngay', 'vot-trang-luoi', 'vot-thu-khoa', 'vot-phuong-hoang', 'vot-legend', 'kinh-song', 'kinh-sao', 'kinh-set', 'kinh-lua', 'kinh-basic']);
    ghi('pik_wtr_v1:u:' + UID, { v: 1, season: 'mua-1', owned: window.PIK_XEM_QUA || {}, seen: [], eq: {}, applied: [], played: [], won: [], finals: [], champs: window.PIK_XEM_CHANG || TAM, pairs: {}, comebacks: ['a', 'b', 'c', 'd', 'e'] });
  }
  var that = window.fetch.bind(window), may = null;
  window.fetch = function (q, o) {
    var u = new URL(typeof q === 'string' ? q : q.url || String(q), location.href);
    if (!/supabase\.co$/.test(u.hostname)) return that(q, o);
    o = o || {}; var tra = function (x) { return new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } }); };
    may = may || import('./xem-thu-may-chu.mjs').then(function (m) { return m.fakeServer(); });
    return may.then(function (s) {
      var b = {}; try { b = o.body ? JSON.parse(o.body) : {}; } catch (e) {}
      var fn = (u.pathname.match(/\/rpc\/(\w+)/) || [])[1];
      if (fn) return tra(s.rpc(UID, fn, b));
      if (/\/pik_profile$/.test(u.pathname)) { var me = s.user(UID); if ((o.method || 'GET') === 'POST') { me.profile = b.data; me.at = new Date().toISOString(); } return tra(me.profile ? [{ data: me.profile, updated_at: me.at, name: 'Xem thử' }] : []); }
      return tra({});
    });
  };
  addEventListener('DOMContentLoaded', function () { var d = document.createElement('div'); d.textContent = 'BẢN XEM THỬ · tài khoản giả'; d.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:99999;font:700 10px sans-serif;color:#fff;background:#000a;padding:2px 8px;border-radius:8px;pointer-events:none'; document.body.append(d); });
})();
