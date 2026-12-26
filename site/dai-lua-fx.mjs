// Dải lụa bay theo bóng của chiêu Ribbon Spin (Camille): hai màu ngà và tím của chiếc nơ trên cổ, xoắn dần về phía đuôi.
// Chỉ là hình, không chạm vật lý, không gọi Math.random. Chỉ dựng khi chiêu được tung lần đầu. Máy bật giảm chuyển động thì không vẽ.
import * as T from 'three';

const N = 30, RONG = .125, NGA = new T.Color('#fff4d6'), TIM = new T.Color('#8a4fc0');

export function taoDaiLua(scene) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), g = new T.BufferGeometry(), vi = new Float32Array(N * 6), mau = new Float32Array(N * 8), ix = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new T.BufferAttribute(vi, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(mau, 4).setUsage(T.DynamicDrawUsage)); g.setIndex(ix);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m);
  const diem = [], huong = new T.Vector3(), ngang = new T.Vector3(), dung = new T.Vector3(), c = new T.Color(); let mo = 0, gio = 0;
  return {
    /** on: chiêu đang trên đường bay. p: vị trí bóng. */
    buoc(on, p, dt) {
      on = on && !calm.matches; gio += dt;
      if (on) { const d = diem[0]; if (d && d.distanceTo(p) > 3) diem.length = 0; if (!d || d.distanceTo(p) > .055) { diem.unshift(p.clone()); if (diem.length > N) diem.pop(); } mo = 1; }
      else if ((mo -= dt * 3) <= 0) { diem.length = 0; m.visible = false; return; }
      if (diem.length < 3) { m.visible = false; return; }
      for (let i = 0; i < N; i++) {
        const k = Math.min(i, diem.length - 1), q = i ? diem[k] : on ? p : diem[0], a = diem[Math.max(0, k - 1)], b = diem[Math.min(diem.length - 1, k + 1)], u = i / (N - 1);
        huong.subVectors(a, b); if (huong.lengthSq() < 1e-8) huong.set(0, 0, 1); huong.normalize(); ngang.set(0, 1, 0).cross(huong); if (ngang.lengthSq() < 1e-6) ngang.set(1, 0, 0); ngang.normalize(); dung.crossVectors(huong, ngang);
        const xoan = i * .42 - gio * 9, r = RONG * Math.sin(Math.PI * Math.min(1, .16 + u * .84)) ** .6, x = Math.cos(xoan) * r, y = Math.sin(xoan) * r;
        for (let s = 0; s < 2; s++) { const f = s ? 1 : -1, o = (i * 2 + s) * 3; vi[o] = q.x + (ngang.x * x + dung.x * y) * f; vi[o + 1] = Math.max(.02, q.y + (ngang.y * x + dung.y * y) * f); vi[o + 2] = q.z + (ngang.z * x + dung.z * y) * f; }
        c.copy(NGA).lerp(TIM, .5 + .5 * Math.sin(xoan)); for (let s = 0; s < 2; s++) { const o = (i * 2 + s) * 4; mau[o] = c.r; mau[o + 1] = c.g; mau[o + 2] = c.b; mau[o + 3] = Math.max(0, mo) * (1 - u) ** .65; }
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; m.visible = true;
    },
  };
}
