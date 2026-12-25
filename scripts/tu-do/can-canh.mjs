// Chụp cận cảnh nhân vật trong trận: mặt, mình, tay, chân, từ nhiều góc. Dùng để soát hình trước khi giao.
// Dùng: node scripts/tu-do/can-canh.mjs <thư mục> [moon,su,...] [du|khong] [phần,phần]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
import { startMatch, shoot } from './phong-chup.mjs';
import { doDu, wtr } from './do-du.mjs';
const [dir = '.', ai = KEYS.join(','), kieu = 'du', phan = 'dau,minh,tay,chan'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const GOC = {
  dau: [0, 40, 90, 180, 270].map(yaw => ({ part: 'head', yaw })),
  minh: [0, 60, 180, 300].map(yaw => ({ part: 'torso', yaw })),
  tay: [{ part: 'RightHand', yaw: -40 }, { part: 'RightHand', yaw: 200 }, { part: 'LeftHand', yaw: 40 }, { part: 'LeftHand', yaw: 160 }],
  chan: [0, 60, 180, 300].map(yaw => ({ part: 'feet', yaw }))
};
const env = await launch(), srv = fakeServer();
try {
  for (const me of ai.split(',')) {
    const uid = 'cc-' + me, g = await openGame(env, srv, { uid, hash: '#bot', prefs: { me, diff: 'easy', sanhPhuKien: { mu: true } }, seed: { ['pik_wtr_v1:u:' + uid]: wtr, ...(kieu === 'du' ? doDu(me, uid) : {}) } });
    await g.page.waitForTimeout(400); await startMatch(g.page); if (kieu === 'du') await g.page.waitForFunction(() => { const t = window.__pik.items.three().P; return t.C.shoes8 && t.C.dress8; }, null, { timeout: 60000 }).catch(() => console.log(me, 'chưa thấy đủ đồ')); await g.page.waitForTimeout(2500);
    for (const p of phan.split(',')) for (const [i, u] of (await shoot(g.page, GOC[p], { w: 560, h: 560, rest: true })).entries()) writeFileSync(join(dir, `${me}-${kieu}-${p}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    await g.context.close(); console.log(me, kieu, g.errs.length ? g.errs : 'OK');
  }
} finally { await env.close(); }
