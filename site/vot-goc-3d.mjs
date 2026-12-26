// Vợt Basic trong trận: mặt vợt là items/mat/vot-basic-<mã>.webp cắt từ tranh sảnh (scripts/bo-goc/vot.py), kèm màu khung và màu quấn cán.
import * as T from 'three';
import { nguoi } from './bo-goc.mjs';

export const VOT = { su: ['#2f3b57', '#efeef0'], moon: ['#2f3a55', '#ecebef'], lan: ['#4b4a52', '#b98a5e'], lyn: ['#2f3b57', '#f0f0f0'], minh: ['#9a9a98', '#35353a'], kens: ['#2c3a57', '#f0f0f2'], ian: ['#3a3d40', '#26282b'], truu: ['#d9d6dc', '#cfc6c4'],
  camille: ['#a56cc0', '#d9b48f'], serene: ['#ece8ea', '#7d2e36'], ren: ['#d8553c', '#2e2a52'], luiza: ['#e6609a', '#1f6a52'], marcus: ['#e3a02f', '#3a3629'], mrpick: ['#4a4f55', '#2c333d'] };
const kho = new Map();
/** Chất liệu vợt Basic của nhân vật: {face: [thành, mặt, mặt], rim, grip}. Ảnh tải sau; trong lúc chờ mặt vợt mang màu khung. */
export function votGoc(key) {
  key = nguoi(key); if (!VOT[key]) return null; if (kho.has(key)) return kho.get(key);
  const [vien, can] = VOT[key], mau = m => new T.MeshStandardMaterial({ color: m, roughness: .5 }), rim = mau(vien), mat = mau(vien), ra = { face: [rim, mat, mat], rim, grip: mau(can) }; kho.set(key, ra);
  const im = new Image(); im.src = new URL('./items/mat/vot-basic-' + key + '.webp', import.meta.url).href;
  im.decode().then(() => { // cùng phép trải với các vợt mat: true của cosmetics-3d.mjs
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 512; x.translate(256, 256); x.scale(1.76, 1.20); x.rotate(140 * Math.PI / 180); x.drawImage(im, -256, -256);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.center.set(.5, .5); map.rotation = -Math.PI / 2;
    Object.assign(mat, { map, emissiveMap: map, emissiveIntensity: .34 }); mat.color.set(0xffffff); mat.emissive.set(0xffffff); mat.needsUpdate = true;
  }).catch(() => { kho.delete(key); }); // lần dựng nhân vật sau thử tải lại
  return ra;
}
/** Tay cầm vợt: goc true thì vợt Basic của nhân vật, không thì trả về chất liệu cũ. */
export function capVot(c, goc, nen) {
  const g = goc ? votGoc(c.key) : null, fg = c.padG.userData.face, can = fg.parent.children.find(o => o.isMesh); c.dress8.vot = g;
  fg.children[0].material = g ? g.face : c.dress8.pm; fg.children[1].material = g ? g.rim : nen.grip; can.material = g ? g.grip : nen.grip;
}
