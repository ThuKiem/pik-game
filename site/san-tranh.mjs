// Nền tranh cho sân đấu. Ở mỗi góc máy, camera trong trận đứng yên (chỉ đổi độ phóng và dời khung), nên một bức tranh vẽ đúng
// từ chỗ đứng đó luôn khớp với người, bóng, lưới 3D ở mọi cỡ màn và mọi mức zoom.
// KHUNG là "khung ảo" lúc đưa Gemini vẽ: pos = chỗ đứng camera (trùng courtViews trong index.html), f = tiêu cự (điểm ảnh ảo),
// cx, cy = điểm nhìn thẳng của camera, trong hệ điểm ảnh ảo. vung = [trái, trên, phải, dưới] của tranh trong hệ đó.
// Dựng khung cho sân mới: scripts/khung-tranh.py. Sân mới chỉ cần ảnh khác và mặt nạ khác.
export const NHIN = [0, .7, 0];
export const KHUNG = {
  ngang: { pos: [0, 5.7, 18], f: 2050, cx: 960, cy: 484, vung: [-720, -290, 2640, 1150] },
  doc: { pos: [0, 13, 28], f: 4350, cx: 540, cy: 1060, vung: [-691, -583, 1771, 2700] },
};

/**
 * tranh: { ngang: { src, mask? }, doc: { src, mask? }, bong? } (bong: độ đậm bóng đổ của người lên tranh)
 * mask: ảnh nhỏ cùng khung, kênh đỏ = lá đung đưa, lục = mặt nước, lam = khán giả nhún khi có điểm.
 * Trả về { show(kieu | null), tick(t, coVu), ready(kieu) }. Ảnh chỉ tải khi cần tới hướng màn đó.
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
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const uMask = { value: den };
    if (tranh[kieu].mask) loader.load(tranh[kieu].mask, t => { uMask.value = t; });
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false, fog: false, depthTest: false, depthWrite: false });
    const uCo = { value: new T.Vector2(1 / (x1 - x0), 1 / (y1 - y0)) };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni, { uMask, uCo });
      sh.fragmentShader = 'uniform float uT,uVu;uniform sampler2D uMask;uniform vec2 uCo;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec3 mk = texture2D(uMask, vMapUv).rgb;
        vec2 q = vMapUv / uCo, d = vec2(0.);
        d += mk.r * vec2(sin(uT*1.1 + q.x*.011 + q.y*.017)*2.6, sin(uT*1.4 + q.x*.019)*1.3);
        d += mk.g * vec2(sin(uT*1.7 + q.y*.16)*1.6, 0.);
        d.y -= mk.b * (uVu*8.*(.55 + .45*sin(uT*9. + q.x*.045 + q.y*.02)) + .8*sin(uT*1.5 + q.x*.03));
        diffuseColor *= texture2D(map, vMapUv + d*uCo);`);
    };
    const m = o.mesh = new T.Mesh(new T.PlaneGeometry((x1 - x0) * s, (y1 - y0) * s), mat);
    m.position.copy(C).addScaledVector(F, D).addScaledVector(X, ((x0 + x1) / 2 - k.cx) * s).addScaledVector(Y, (k.cy - (y0 + y1) / 2) * s);
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, F.clone().negate()));
    m.renderOrder = -10; m.frustumCulled = false; m.visible = false; scene.add(m);
  }
  return {
    ready(kieu) { if (!tam[kieu]) dung(kieu); return tam[kieu].ok; },
    show(kieu) { for (const k in tam) tam[k].mesh.visible = k === kieu; bong.visible = !!kieu; },
    tick(t, coVu) { uni.uT.value = t % 3600; uni.uVu.value = coVu; },
  };
}
