// Chụp cận cảnh nhân vật trong trận: mặt, mình, tay, chân, từ nhiều góc. Dùng để soát hình trước khi giao.
// Dùng: node scripts/tu-do/can-canh.mjs <thư mục> [moon,su,...] [du|khong] [phần,phần]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, openGame, fakeServer, KEYS } from './gia-lap.mjs';
import { startMatch, shoot } from './phong-chup.mjs';
import { BO_VO_DICH as B } from '../../site/do-tour.mjs';
const [dir = '.', ai = KEYS.join(','), kieu = 'du', phan = 'dau,minh,tay,chan'] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const TAT = Object.values(B), GIAI = ['cipu-open', 'park-series', 'lantern-masters', 'arena-finals', 'singapore-open', 'tokyo-masters', 'paris-invitational', 'world-finals'];
const wtr = { v: 1, season: 'mua-1', owned: Object.fromEntries(TAT.map(i => [i, 1])), seen: TAT, eq: {}, applied: [], played: GIAI, won: GIAI, finals: GIAI, champs: [], pairs: {}, comebacks: [] };
const doBo = me => ({ pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: B.kinh, pk: [B.tay, B.vo], mv: 1, outfits: { owner: 'cc-' + me, byCharacter: { [me]: B.bo } }, cosmetics: { owner: 'cc-' + me, v: 1, byCharacter: { [me]: { vot: B.vot, giay: B.giay, mu: B.mu, bong: B.bong } }, sets: {} } } });
const GOC = {
  dau: [0, 40, 90, 180, 270].map(yaw => ({ part: 'head', yaw })),
  minh: [0, 60, 180, 300].map(yaw => ({ part: 'torso', yaw })),
  tay: [{ part: 'RightHand', yaw: -40 }, { part: 'RightHand', yaw: 200 }, { part: 'LeftHand', yaw: 40 }, { part: 'LeftHand', yaw: 160 }],
  chan: [0, 60, 180, 300].map(yaw => ({ part: 'feet', yaw }))
};
const env = await launch(), srv = fakeServer();
try {
  for (const me of ai.split(',')) {
    const uid = 'cc-' + me, g = await openGame(env, srv, { uid, hash: '#bot', prefs: { me, diff: 'easy' }, seed: { ['pik_wtr_v1:u:' + uid]: wtr, ...(kieu === 'du' ? doBo(me) : {}) } });
    await g.page.waitForTimeout(400); await startMatch(g.page); await g.page.waitForTimeout(2500);
    for (const p of phan.split(',')) for (const [i, u] of (await shoot(g.page, GOC[p], { w: 560, h: 560, rest: true })).entries()) writeFileSync(join(dir, `${me}-${kieu}-${p}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    await g.context.close(); console.log(me, kieu, g.errs.length ? g.errs : 'OK');
  }
} finally { await env.close(); }
