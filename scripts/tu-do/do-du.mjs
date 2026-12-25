// Dữ liệu giả: tài khoản đã có và đang mặc đủ bộ vô địch World Tour.
import { BO_VO_DICH as B } from '../../site/do-tour.mjs';
const TAT = Object.values(B), GIAI = ['cipu-open', 'park-series', 'lantern-masters', 'arena-finals', 'singapore-open', 'tokyo-masters', 'paris-invitational', 'world-finals'];
export const wtr = { v: 1, season: 'mua-1', owned: Object.fromEntries(TAT.map(i => [i, 1])), seen: TAT, eq: {}, applied: [], played: GIAI, won: GIAI, finals: GIAI, champs: [], pairs: {}, comebacks: [] };
export const doDu = (me, uid) => ({ ['pik_wtr_v1:u:' + uid]: wtr, pik_equip: { vot: 'vot-go', bong: null, giay: null, kinh: B.kinh, pk: [B.tay, B.vo], mv: 1, outfits: { owner: uid, byCharacter: { [me]: B.bo } }, cosmetics: { owner: uid, v: 1, byCharacter: { [me]: { vot: B.vot, giay: B.giay, mu: B.mu, bong: B.bong } }, sets: {} } } });
