import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createShopClient, entryStatus, formatShopError } from '../site/shop-api.mjs';
import { catalog, DAY } from '../site/shop-catalog.mjs';

test('Không bao giờ gọi pik_inventory_grant từ mã giao diện site/', () => {
  const apiSrc = fs.readFileSync(new URL('../site/shop-api.mjs', import.meta.url), 'utf8');
  const uiSrc = fs.readFileSync(new URL('../site/shop/index.html', import.meta.url), 'utf8');
  assert.equal(apiSrc.includes("'pik_inventory_grant'") || apiSrc.includes('"pik_inventory_grant"'), false);
  assert.equal(uiSrc.includes('pik_inventory_grant'), false);
});

test('pik_shop_state áp giờ máy chủ, ví, tủ đồ, legacy v.82 và chặn dữ liệu cũ rev/inv_rev về muộn', async () => {
  const walletUpdates = [];
  const legacyUpdates = [];
  const serverTime = 1800000000000;
  const clientSkewedTime = serverTime + 10 * DAY; // đồng hồ máy khách lệch +10 ngày

  const shop = createShopClient({
    getUid: () => 'u1',
    nowFn: () => clientSkewedTime,
    onWallet: (uid, w) => walletUpdates.push({ uid, ...w }),
    onLegacy: (uid, l) => legacyUpdates.push({ uid, ...l }),
    rpc: async (fn) => {
      assert.equal(fn, 'pik_shop_state');
      return {
        now: serverTime,
        deals: { ids: ['bo-cipu'], pct: 20, endsAt: serverTime + DAY },
        catalog,
        inventory: [
          { id: 'bo-neon-dem', source: 'purchase', permanent: false, expiresAt: serverTime + 2 * DAY, active: true, rentPaid: 1000, left: 2000 },
        ],
        legacy: { item: ['vot-song'], color: ['xla'] },
        wallet: { stars: 2400, rev: 7 },
        inv_rev: 3,
      };
    },
  });

  await shop.loadState();
  assert.equal(shop.state.stars, 2400);
  assert.equal(shop.state.walletRev, 7);
  assert.equal(shop.state.invRev, 3);
  assert.equal(shop.serverNow(), serverTime);
  assert.deepEqual(legacyUpdates[0].item, ['vot-song']);
  assert.equal(entryStatus(shop.state.inventory['bo-neon-dem'], shop.serverNow()).label, 'Còn 2 ngày');
  assert.equal(entryStatus(shop.state.inventory['bo-neon-dem'], shop.serverNow()).warn, true);

  // Phản hồi cũ về muộn với rev=6 (<7) và inv_rev=2 (<3) phải bị bỏ qua hoàn toàn!
  assert.equal(shop.applyWallet('u1', { stars: 9999, rev: 6 }), false);
  assert.equal(shop.state.stars, 2400);
  assert.equal(shop.applyInventoryList('u1', [], 2), false);
  assert.ok(shop.state.inventory['bo-neon-dem']);

  // Phản hồi mới hơn với rev=8, inv_rev=4 được chấp nhận độc lập
  assert.equal(shop.applyWallet('u1', { stars: 1400, rev: 8 }), true);
  assert.equal(shop.state.stars, 1400);
  assert.equal(shop.state.invRev, 3); // inv_rev giữ nguyên độc lập
});

test('Chặn bấm mua liên tiếp, không tự trừ Sao trước khi máy chủ xác nhận, và dùng lại đúng p_key khi mất mạng', async () => {
  let calls = [];
  let releaseFirst;
  let failNetwork = true;
  let seq = 0;

  const shop = createShopClient({
    getUid: () => 'u1',
    genKey: () => 'key_tx_' + (++seq) + '_abcdef',
    rpc: async (fn, body) => {
      calls.push({ fn, body });
      if (fn === 'pik_shop_state') {
        return { now: 1800000000000, deals: { ids: [], pct: 20, endsAt: 0 }, catalog, inventory: [], legacy: { item: [], color: [] }, wallet: { stars: 2000, rev: 1 }, inv_rev: 1 };
      }
      if (fn === 'pik_shop_buy') {
        await new Promise((r) => { releaseFirst = r; });
        if (failNetwork) {
          const e = new Error('Mất mạng');
          e.net = true;
          throw e;
        }
        return {
          ok: true,
          dup: true,
          item: body.p_item,
          term: body.p_term,
          cost: 1000,
          permanent: false,
          expiresAt: 1800000000000 + 30 * DAY,
          rentPaid: 1000,
          left: 2000,
          entry: { id: body.p_item, source: 'purchase', permanent: false, expiresAt: 1800000000000 + 30 * DAY, active: true, rentPaid: 1000, left: 2000 },
          wallet: { stars: 1000, rev: 2 },
          inv_rev: 2,
        };
      }
    },
  });

  await shop.loadState();
  const p1 = shop.buyItem('bo-neon-dem', 'month', 1000);
  // Đang xử lý: bấm lần 2 phải bị chặn ngay và số dư chưa bị tự trừ!
  assert.equal(shop.state.stars, 2000);
  const p2 = await shop.buyItem('bo-neon-dem', 'month', 1000);
  assert.equal(p2.ok, false);
  assert.equal(p2.reason, 'busy');

  // Lần 1 gặp lỗi mạng -> giữ lại đúng key cũ, số dư vẫn 2000
  releaseFirst();
  const r1 = await p1;
  assert.equal(r1.ok, false);
  assert.equal(r1.reason, 'network');
  assert.equal(shop.state.stars, 2000);
  const firstKey = r1.keyUsed;
  assert.equal(shop.getPendingKey('bo-neon-dem', 'month'), firstKey);

  // Thử lại sau khi có mạng -> gửi ĐÚNG p_key cũ và nhận dup:true thành công!
  failNetwork = false;
  const p3 = shop.buyItem('bo-neon-dem', 'month', 1000);
  releaseFirst();
  const r3 = await p3;
  assert.equal(r3.ok, true);
  assert.equal(r3.dup, true);
  assert.equal(r3.keyUsed, firstKey);
  assert.equal(shop.state.stars, 1000);
  assert.equal(shop.state.walletRev, 2);
  assert.equal(shop.state.invRev, 2);
  assert.equal(shop.getPendingKey('bo-neon-dem', 'month'), null);
});

test('Xử lý đủ 4 mã lỗi máy chủ: short, owned, too_long, price_changed', async () => {
  let stateRefreshes = 0;
  let nextBuyResp = null;
  const shop = createShopClient({
    getUid: () => 'u1',
    rpc: async (fn) => {
      if (fn === 'pik_shop_state') {
        stateRefreshes++;
        return { now: 1800000000000, deals: { ids: [], pct: 20, endsAt: 0 }, catalog, inventory: [], legacy: { item: [], color: [] }, wallet: { stars: 500, rev: 1 }, inv_rev: 1 };
      }
      return nextBuyResp;
    },
  });

  await shop.loadState();
  for (const [reason, extra, expectedSub] of [
    ['short', { need: 150 }, '150'],
    ['too_long', {}, '60 ngày'],
    ['price_changed', { quote: { cost: 1000 } }, '1.000'],
    ['owned', {}, 'vĩnh viễn'],
  ]) {
    nextBuyResp = { ok: false, reason, ...extra, wallet: { stars: 500, rev: 1 }, inv_rev: 1 };
    const r = await shop.buyItem('bo-neon-dem', 'month', 800);
    assert.equal(r.ok, false);
    assert.equal(r.reason, reason);
    assert.ok(formatShopError(r).includes(expectedSub));
  }
  assert.equal(stateRefreshes, 2); // loadState ban đầu + tự làm mới khi gặp owned
});

test('đổi tài khoản khi đang mua: phản hồi của A bị bỏ, không mở khóa lượt mua của B, khóa giao dịch của A còn để gửi lại', async () => {
  let uid = 'A'; const mo = {}, goi = [];
  const shop = createShopClient({
    getUid: () => uid, genKey: () => 'k_' + uid + '_' + goi.length + '_abcdef',
    rpc: async (fn, body, u) => {
      if (fn === 'pik_shop_state') return { now: 1800000000000, deals: { ids: [], pct: 20, endsAt: 0 }, catalog, inventory: [], legacy: { item: [], color: [] }, wallet: { stars: u === 'A' ? 2000 : 500, rev: 1 }, inv_rev: 1 };
      goi.push([u, body.p_key]); await new Promise(r => { mo[u] = r; });
      return { ok: true, item: body.p_item, entry: { id: body.p_item, source: 'purchase', permanent: true, active: true }, wallet: { stars: 1, rev: 9 }, inv_rev: 9 };
    },
  });
  await shop.loadState(); const pA = shop.buyItem('bo-neon-dem', 'month', 1000);
  uid = 'B'; await shop.loadState(); const pB = shop.buyItem('bo-neon-dem', 'week', 400);
  mo.A(); assert.deepEqual(await pA, { ok: false, stale: true });
  assert.equal(shop.state.stars, 500); assert.deepEqual(shop.state.inventory, {});
  assert.equal(shop.state.buying, true, 'B vẫn đang mua'); assert.equal((await shop.buyItem('bo-neon-dem', 'week', 400)).reason, 'busy');
  mo.B(); assert.equal((await pB).ok, true); assert.equal(shop.state.stars, 1); assert.equal(goi.length, 2);
  uid = 'A'; assert.equal(shop.getPendingKey('bo-neon-dem', 'month'), goi[0][1]);
});
