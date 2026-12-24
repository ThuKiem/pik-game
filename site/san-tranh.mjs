// Nền tranh cho sân đấu. Ở mỗi góc máy, camera trong trận đứng yên (chỉ đổi độ phóng và dời khung), nên một bức tranh vẽ đúng
// từ chỗ đứng đó luôn khớp với người, bóng, lưới 3D ở mọi cỡ màn và mọi mức zoom.
// KHUNG là "khung ảo" lúc đưa Gemini vẽ: pos = chỗ đứng camera (trùng courtViews trong index.html), f = tiêu cự (điểm ảnh ảo),
// cx, cy = điểm nhìn thẳng của camera, trong hệ điểm ảnh ảo. vung = [trái, trên, phải, dưới] của tranh trong hệ đó.
// Cách làm sân mới: docs/san-tranh.md. Sân mới chỉ cần ảnh khác và mặt nạ khác.
export const NHIN = [0, .7, 0];
// Khóa là <góc camera>-<hướng màn>: back Sau lưng, close Sát người, top Toàn sân, side Ngang sân.
// vung đủ cho mọi cỡ màn ở mức thu nhỏ hết cỡ (70%); ra ngoài nữa thì tranh lặp gương.
export const KHUNG = {
  'back-ngang': { pos: [0, 5.7, 18], f: 2050, cx: 960, cy: 484, vung: [-720, -290, 2640, 1150] },
  'back-doc': { pos: [0, 13, 28], f: 4350, cx: 540, cy: 1060, vung: [-691, -583, 1771, 2700] },
  'close-ngang': { pos: [0, 4.6, 13], f: 1300, cx: 0, cy: 0, vung: [-1690, -819, 1690, 1082] },
  'close-doc': { pos: [0, 6, 18], f: 2200, cx: 0, cy: 0, vung: [-1221, -1892, 1221, 2449] },
  'top-ngang': { pos: [0, 23, 9], f: 1200, cx: 0, cy: 0, vung: [-1715, -750, 1715, 720] },
  'top-doc': { pos: [0, 23, 9], f: 1950, cx: 0, cy: 0, vung: [-1240, -1450, 1240, 1857] },
  'side-ngang': { pos: [12, 11, 0], f: 1200, cx: 0, cy: 0, vung: [-1710, -1344, 1710, 1221] },
  'side-doc': { pos: [12, 11, 0], f: 1100, cx: 0, cy: 0, vung: [-1240, -2044, 1240, 2365] },
};
// Phần đáy tranh bỏ đi: nóc hàng biển quảng cáo gần camera (hoặc hàng điểm đen lúc xuất ảnh) nằm sát mép dưới, thu nhỏ sân thì
// hiện thành vạch ngang màn hình. Số là tỷ lệ chiều cao tranh. Từ đó trở xuống, mặt sân được vẽ nối tiếp theo phối cảnh.
export const BO_DAY = {
  'ha-noi-back-ngang': .0275, 'singapore-back-ngang': .0275, 'tokyo-back-ngang': .0275, 'paris-back-ngang': .0275,
  'da-nang-back-ngang': .0275, 'tp-hcm-back-ngang': .0275, 'new-york-back-ngang': .0275,
  'cong-vien-close-doc': .0075, 'ha-noi-close-doc': .0075, 'singapore-close-doc': .0075, 'tokyo-close-doc': .0075, 'tp-hcm-close-ngang': .004,
};
// Bề cao dải mặt sân dùng để nối (tỷ lệ chiều cao tranh): đủ ngắn để không chạm vạch cuối sân.
const DAI_NOI = .085;

/**
 * tranh: { <khóa của KHUNG>: { src, mask? }, ..., bong? } (bong: độ đậm bóng đổ của người lên tranh)
 * mask: ảnh nhỏ cùng khung, kênh đỏ = lá đung đưa, lục = mặt nước, lam = khán giả nhún khi có điểm.
 * Trả về { show(kieu | null), tick(t, coVu), ready(kieu) }. Ảnh chỉ tải khi cần tới góc đó; góc không có tranh thì ready là false.
 */
export function nenTranh(T, scene, tranh) {
  const D = 80, up = new T.Vector3(0, 1, 0), tam = {};
  const loader = new T.TextureLoader();
  const bong = new T.Mesh(new T.PlaneGeometry(40, 50), new T.ShadowMaterial({ color: 0x0b2a3a, opacity: tranh.bong ?? .34 }));
  bong.rotation.x = -Math.PI / 2; bong.position.y = .012; bong.receiveShadow = true; bong.visible = false; scene.add(bong);
  const uni = { uT: { value: 0 }, uVu: { value: 0 } };
  const den = new T.DataTexture(new Uint8Array(4), 1, 1); den.needsUpdate = true;

  function dung(kieu) {
    const k = KHUNG[kieu], [x0, y0, x1, y1] = k.vung;
    const o = tam[kieu] = { ok: false, mesh: null };
    const C = new T.Vector3(...k.pos), F = new T.Vector3(...NHIN).sub(C).normalize();
    const X = new T.Vector3().crossVectors(F, up).normalize(), Y = new T.Vector3().crossVectors(X, F), s = D / k.f;
    const map = loader.load(tranh[kieu].src, () => { o.ok = true; });
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    // Giữ một hàng rào khi thu nhỏ hết cỡ ở sân Cipu và Phố đèn lồng.
    const uVienLa = { value: tranh[kieu].src.includes('cipu-back-ngang') ? 0.038 : tranh[kieu].src.includes('lantern-back-ngang') ? 0.032 : 0 };
    // Điểm tụ của các đường chạy dọc sân, trong hệ uv của tranh: nối theo nó thì chân biển hai bên vẫn thẳng hàng.
    const uDay = { value: BO_DAY[tranh[kieu].src.replace(/^.*\/|\.\w+$/g, '')] || 0 };
    const chanTroi = k.cy - k.f * (C.y - NHIN[1]) / Math.hypot(C.x - NHIN[0], C.z - NHIN[2]);
    const uTu = { value: new T.Vector2((k.cx - x0) / (x1 - x0), (y1 - chanTroi) / (y1 - y0)) };
    const uMask = { value: den };
    if (tranh[kieu].mask) loader.load(tranh[kieu].mask, t => { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; uMask.value = t; });
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false, fog: false, depthTest: false, depthWrite: false });
    const uCo = { value: new T.Vector2(1 / (x1 - x0), 1 / (y1 - y0)) };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni, { uMask, uCo, uVienLa, uDay, uTu });
      sh.fragmentShader = 'uniform float uT,uVu,uVienLa,uDay;uniform sampler2D uMask;uniform vec2 uCo,uTu;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 uvGoc = vMapUv;
        if (uDay > 0. && uvGoc.y < uDay) {
          float yNoi = uDay + ${DAI_NOI.toFixed(3)} - abs(mod(uDay - uvGoc.y, ${(2 * DAI_NOI).toFixed(3)}) - ${DAI_NOI.toFixed(3)});
          uvGoc = vec2(uTu.x + (uvGoc.x - uTu.x) * (uTu.y - yNoi) / (uTu.y - uvGoc.y), yNoi);
        }
        vec3 mk = texture2D(uMask, uvGoc).rgb;
        vec2 q = uvGoc / uCo, d = vec2(0.);
        d += mk.r * vec2(sin(uT*1.1 + q.x*.011 + q.y*.017)*2.6, sin(uT*1.4 + q.x*.019)*1.3);
        d += mk.g * vec2(sin(uT*1.7 + q.y*.16)*1.6, 0.);
        d.y -= mk.b * (uVu*8.*(.55 + .45*sin(uT*9. + q.x*.045 + q.y*.02)) + .8*sin(uT*1.5 + q.x*.03));
        vec2 uvNen = uvGoc + d*uCo;
        if (uVienLa > 0. && uvNen.y < 0.) uvNen.y = uVienLa - abs(mod(uvNen.y, 2. * uVienLa) - uVienLa);
        diffuseColor *= texture2D(map, uvNen);`);
    };
    // Tấm rộng gấp đôi vùng tranh, phần dôi ra lặp gương: khi khung nới theo bóng hay người chạy xa thì không hở mép.
    const g = new T.PlaneGeometry((x1 - x0) * s * 2, (y1 - y0) * s * 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - .5, uv.getY(i) * 2 - .5);
    const m = o.mesh = new T.Mesh(g, mat);
    m.position.copy(C).addScaledVector(F, D).addScaledVector(X, ((x0 + x1) / 2 - k.cx) * s).addScaledVector(Y, (k.cy - (y0 + y1) / 2) * s);
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, F.clone().negate()));
    m.renderOrder = -10; m.frustumCulled = false; m.visible = false; scene.add(m);
  }
  return {
    ready(kieu) { if (!tranh[kieu]) return false; if (!tam[kieu]) dung(kieu); return tam[kieu].ok; },
    show(kieu) {
      for (const k in tam) {
        const m = tam[k].mesh; m.visible = k === kieu;
        if (!m.visible) m.material.map.dispose(); // trả bộ nhớ đồ họa của góc không dùng; hiện lại thì three nạp lại từ ảnh đã tải
      }
      bong.visible = !!kieu;
    },
    tick(t, coVu) { uni.uT.value = t % 3600; uni.uVu.value = coVu; },
  };
}
