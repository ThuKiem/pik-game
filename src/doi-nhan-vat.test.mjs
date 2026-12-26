import test from 'node:test';
import assert from 'node:assert/strict';
import { maMu, coMu } from '../site/portrait-mu.mjs';
import { huongVuot } from '../site/doi-nhan-vat.mjs';
test('vuốt sang trái là người kế tiếp, sang phải là người trước', () => { assert.equal(huongVuot(-80, 5), 1); assert.equal(huongVuot(80, -5), -1); });
test('vuốt ngắn, vuốt dọc hay chéo thì không đổi', () => { for (const [x, y] of [[0, 0], [30, 0], [-39, 2], [60, 90], [-70, 60]]) assert.equal(huongVuot(x, y), 0, x + ',' + y); });
test('Nơ Basic của Camille là nơ trắng trong tranh sảnh: không vẽ đè; người khác vẫn đội Mũ Basic của mình', () => { assert.equal(coMu(maMu('mu-basic', 'camille')), false); for (const k of ['moon', 'lyn', 'ian']) assert.equal(coMu(maMu('mu-basic', k)), true, k); assert.equal(maMu('mu-canh-mai', 'camille'), 'mu-canh-mai'); });
