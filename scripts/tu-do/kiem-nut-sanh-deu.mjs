// Bốn nút Sao, Tủ đồ, Cửa hàng, Cài đặt ngoài sảnh: khe giữa hai khung vẽ bằng nhau và khung không đè lên nhau, mọi cỡ màn.
import assert from 'node:assert/strict';
import { launch, openGame, fakeServer } from './gia-lap.mjs';
const CO = [[280, 653], [320, 568], [360, 780], [375, 667], [390, 844], [430, 932], [600, 960], [820, 1180], [568, 320], [667, 375], [844, 390], [932, 430], [1366, 768]];
const env = await launch();
try {
  for (const size of CO) {
    const sb = fakeServer(); sb.user('a').stars = 100000;
    const g = await openGame(env, sb, { uid: 'a', size, prefs: { me: 'moon' } });
    await g.page.waitForTimeout(600);
    const r = await g.page.evaluate(() => {
      const nut = ['hStar', 'hWal', 'hShop', 'hSet'].map(i => document.getElementById(i)), o = nut.map(e => e.getBoundingClientRect());
      const ty = o[3].width / nut[3].offsetWidth, lui = parseFloat(getComputedStyle(nut[3], '::before').left) * ty; // khung Cài đặt vẽ lùi trong ô bấm
      const cao = parseFloat(getComputedStyle(nut[2], '::before').height);
      return { khe: [o[1].left - o[0].right, o[2].left - o[1].right, o[3].left + lui - o[2].right], bam: o[3].left - o[2].right, tho: cao / 2 * Math.tan(17 * Math.PI / 180), mo: nut.filter(e => getComputedStyle(e).backdropFilter !== 'none').map(e => e.id), ten: o[0].left - document.getElementById('hAcc').getBoundingClientRect().right };
    });
    const ten = size.join('×'), [lon, nho] = [Math.max(...r.khe), Math.min(...r.khe)];
    assert.ok(lon - nho <= .8, `${ten}: khe không đều ${r.khe.map(v => v.toFixed(1))}`);
    assert.ok(nho > r.tho + 1, `${ten}: khung nghiêng chạm nút Cài đặt (khe ${nho.toFixed(1)}, thò ${r.tho.toFixed(1)})`);
    assert.ok(r.bam >= 0 && r.ten >= 0, `${ten}: ô bấm đè lên nhau`);
    assert.deepEqual(r.mo, [], `${ten}: lớp làm mờ của ô bấm xóa mất góc nút bên cạnh`);
    console.log(ten, r.khe.map(v => v.toFixed(1)).join(' · '));
    await g.context.close();
  }
  console.log('Đạt: bốn nút sảnh cách đều');
} finally { await env.close(); }
