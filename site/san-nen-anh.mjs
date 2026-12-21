// Sân vẽ theo ảnh mẫu (21/12, anh Trung yêu cầu sân giống ảnh mẫu 100%).
// Cách làm: tìm "camera ảnh mẫu" bằng cách khớp các vạch sân trong ảnh (cao h, đứng ở z, cúi pitch độ, góc nhìn dọc fov độ,
// ảnh cỡ size, mặc định 1600x900), dựng vài mặt đơn giản đúng chỗ các vật trong ảnh (mặt đất, hàng băng rôn, khán đài, tấm nền phía sau),
// rồi chiếu chính ảnh mẫu lên các mặt đó từ camera ảnh mẫu. Nhìn từ camera trong trận (gần góc ảnh mẫu) sẽ thấy đúng
// bức tranh, còn mặt sân, lưới, vạch, tay vợt và bóng vẫn là 3D của game vẽ đè lên.
// Ngoài mép trái phải của ảnh, ảnh được lặp đối xứng để camera rộng hơn không thấy mép; dải trên cùng mờ dần vào bầu trời.
export function paintedScene(T, g, { src, cam, size = [1600, 900], tex: texSize = size, fade = .1, masks = [], groundMasks = [] }) {
  // size: cỡ ảnh dùng khi khớp camera (toạ độ masks theo cỡ này); tex: cỡ thật của canvas vẽ ảnh
  const [IW, IH] = size, cx = IW / 2, cy = IH / 2, [TW, TH] = texSize;
  const th = cam.pitch * Math.PI / 180, t = Math.tan(cam.fov * Math.PI / 360);
  const C = new T.Vector3(0, cam.h, cam.z), F = new T.Vector3(0, -Math.sin(th), -Math.cos(th)), U = new T.Vector3(0, Math.cos(th), -Math.sin(th));
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  // hai bản dùng chung một ảnh: tấm nền xa lặp đối xứng ra hai bên, các mặt gần thì không lặp (bỏ phần nằm ngoài ảnh)
  // mặt đất dùng bản riêng: che thêm băng rôn, khán giả (là vật đứng, nằm trên mặt đất sẽ bị kéo dài) bằng màu cỏ
  const cvG = document.createElement('canvas'); cvG.width = TW; cvG.height = TH;
  const mk = (c, wrap) => { const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; x.wrapS = wrap; return x; };
  const tex = mk(cv, T.MirroredRepeatWrapping), texC = mk(cv, T.ClampToEdgeWrapping), texG = mk(cvG, T.MirroredRepeatWrapping), texR = mk(cv, T.RepeatWrapping);
  const paint = (x, list) => { for (const m of list) {
      if (m.grad) { const [y0, c0, y1, c1] = m.grad, gg = x.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); x.fillStyle = gg; } else x.fillStyle = m.color;
      x.beginPath();
      if (m.circle) x.arc(m.circle[0], m.circle[1], m.circle[2], 0, 7); else m.poly.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b));
      x.fill();
    } };
  const img = new Image();
  img.onload = () => {
    const x = cv.getContext('2d'); x.drawImage(img, 0, 0, TW, TH); x.save(); x.scale(TW / IW, TH / IH);
    // che mặt sân và lưới vẽ trong ảnh (game có mặt sân, lưới 3D riêng) và các dấu lấp lánh của ảnh: tô màu cỏ
    paint(x, masks); x.restore();
    const xg = cvG.getContext('2d'); xg.drawImage(cv, 0, 0); xg.scale(TW / IW, TH / IH); paint(xg, groundMasks);
    x.globalCompositeOperation = 'destination-in';
    const gr = x.createLinearGradient(0, 0, 0, TH); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(fade, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = gr; x.fillRect(0, 0, TW, TH);
    tex.needsUpdate = true; texC.needsUpdate = true; texG.needsUpdate = true; texR.needsUpdate = true;
  };
  img.src = src;
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, fog: false, toneMapped: false, side: T.DoubleSide });
  const matC = new T.MeshBasicMaterial({ map: texC, transparent: true, fog: false, toneMapped: false, side: T.DoubleSide });
  const matG = new T.MeshBasicMaterial({ map: texG, fog: false, toneMapped: false, side: T.DoubleSide });
  // mặt đứng hai bên kéo dài ra ngoài mép ảnh: lặp thẳng (không đối xứng) để chữ trên băng rôn không bị ngược
  const matR = new T.MeshBasicMaterial({ map: texR, transparent: true, fog: false, toneMapped: false, side: T.DoubleSide });
  const d = new T.Vector3();
  // điểm ảnh (sx, sy) của một điểm 3D khi nhìn từ camera ảnh mẫu
  const px = p => { d.copy(p).sub(C); const f = d.dot(F); return [cx + d.x / f / t * cy, cy - d.dot(U) / f / t * cy]; };
  // tia từ camera ảnh mẫu qua điểm ảnh (sx, sy)
  const ray = (sx, sy) => new T.Vector3((sx - cx) / cy * t, 0, 0).addScaledVector(U, (cy - sy) / cy * t).add(F);
  // mặt tứ giác a-b-c-d (a,b dưới; d,c trên), chia lưới nu x nv ô, UV chiếu từ camera ảnh mẫu
  function quad(a, b, c, dd, nu, nv, clip = false, mat0 = null, dy = 0) {
    const pos = [], uv = [], idx = [], p = new T.Vector3(), lo = new T.Vector3(), hi = new T.Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      lo.copy(a).lerp(b, i / nu); hi.copy(dd).lerp(c, i / nu); p.copy(lo).lerp(hi, j / nv);
      pos.push(p.x, p.y, p.z); const [sx, sy] = px(p); uv.push(sx / IW, Math.min(1, Math.max(0, 1 - (sy + dy) / IH)));
    }
    // mặt gần: bỏ các ô có góc nằm ngoài mép trái phải của ảnh (khỏi kéo giãn hay lặp chữ ngược)
    const out = k => uv[k * 2] < -.003 || uv[k * 2] > 1.003;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = j * (nu + 1) + i, q = [k, k + 1, k + nu + 2, k + nu + 1];
      if (clip && q.some(out)) continue;
      idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new T.Mesh(geo, mat0 || (clip ? matC : mat)); g.add(m); return m;
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  return {
    quad, V, px, ray, matR,
    // khán đài bậc thang dọc một bên sân (s = -1 trái, 1 phải): mặt đứng các bậc giữ người trong ảnh luôn thẳng đứng
    // x0: mép trong (ngay sau băng rôn) ở z0, flare: loe ra thêm ở z1; n bậc mỗi bậc sâu dx cao dy; trên cùng là tường cao topH
    stands(s, z0, z1, x0, y0, n, dx, dy, topH, flare = .5) {
      const X = (x, z) => s * (x + flare * (z - z0) / (z1 - z0)), nz = Math.round((z1 - z0) * 2);
      for (let k = 0; k < n; k++) {
        const xa = x0 + k * dx, xb = xa + dx, y = y0 + k * dy;
        quad(V(X(xa, z0), y, z0), V(X(xa, z1), y, z1), V(X(xa, z1), y + dy, z1), V(X(xa, z0), y + dy, z0), nz, 2, false, matR);
        quad(V(X(xa, z0), y + dy, z0), V(X(xa, z1), y + dy, z1), V(X(xb, z1), y + dy, z1), V(X(xb, z0), y + dy, z0), nz, 2, false, matR);
      }
      const xt = x0 + n * dx, yt = y0 + n * dy;
      quad(V(X(xt, z0), yt, z0), V(X(xt, z1), yt, z1), V(X(xt, z1), topH, z1), V(X(xt, z0), topH, z0), nz, 8, false, matR);
    },
    // mặt đất từ z0 (gần) tới z1 (xa), rộng ±xw
    // mặt đất (ngoài mép ảnh lặp đối xứng; băng rôn và khán giả đã được che bằng màu cỏ trong bản riêng của mặt đất)
    ground(z0, z1, xw, y = .003) { return quad(V(-xw, y, z1), V(xw, y, z1), V(xw, y, z0), V(-xw, y, z0), Math.round(xw * 2), Math.round(z0 - z1), false, matG); },
    // vòng nền quanh camera ảnh (trụ bán kính R, tâm ở chỗ đứng của camera ảnh): phía trước là đúng ảnh chiếu từ camera ảnh,
    // hai bên ngoài mép ảnh lặp đối xứng, phía sau camera lấy ảnh đối xứng qua camera, nên camera xoay vòng ở sảnh vẫn thấy cảnh liền.
    // baseRow: hàng ảnh nằm ở chân trụ (ví dụ hàng rào ven hồ); cả ảnh dời lên xuống một chút cho khớp.
    ring(R, baseRow = null, nSeg = 128) {
      const z0 = C.z - R, dy = baseRow == null ? 0 : baseRow - px(V(0, 0, z0))[1];
      const r0 = ray(cx, -dy), top = C.y + r0.y * (R / -r0.z) + 1;
      const pos = [], uv = [], idx = [], p = new T.Vector3(), nv = 16;
      // phía trước (|góc| ≤ PM): chiếu đúng từ camera ảnh; xa hơn: u chạy đều theo góc, v lấy như ở góc PM,
      // độ dốc chọn để tới sau lưng (góc 180°) hai nửa gặp nhau đúng chỗ (ảnh lặp đối xứng nên u = 0,5 + số nguyên)
      const PM = .9, at = (ph, y) => { p.set(Math.sin(ph) * R, y, C.z - Math.cos(ph) * R); return px(p); };
      const uM = at(PM, C.y)[0] / IW, N = Math.round(uM + .5 * Math.PI), kU = (N + .5 - uM) / (Math.PI - PM);
      for (let i = 0; i <= nSeg; i++) {
        const ph = -Math.PI + i / nSeg * Math.PI * 2, X = Math.sin(ph) * R, Z = C.z - Math.cos(ph) * R, sg = Math.sign(ph) || 1;
        for (let j = 0; j <= nv; j++) {
          const y = top * j / nv; pos.push(X, y, Z);
          let u, sy;
          if (Math.abs(ph) <= PM) { const q = at(ph, y); u = q[0] / IW; sy = q[1]; }
          else { const q = at(sg * PM, y); sy = q[1]; u = sg > 0 ? uM + (ph - PM) * kU : 1 - uM - (-ph - PM) * kU; }
          uv.push(u, Math.min(1, Math.max(0, 1 - (sy + dy) / IH)));
        }
      }
      for (let i = 0; i < nSeg; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j, k2 = k + nv + 1; idx.push(k, k2, k2 + 1, k, k2 + 1, k + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new T.Mesh(geo, mat); g.add(m); return m;
    },
    // tấm đứng ở z = zb, cao tới hàng 0 của ảnh (mép trên), rộng ±xw
    // baseRow: hàng ảnh đặt ở chân tấm (chân hàng băng rôn cuối sân trong ảnh); cả ảnh dời lên xuống một chút cho khớp
    wall(zb, xw, baseRow = null) {
      const dy = baseRow == null ? 0 : baseRow - px(V(0, 0, zb))[1];
      const r = ray(cx, -dy), k = (zb - C.z) / r.z, top = C.y + r.y * k + 1;
      return quad(V(-xw, 0, zb), V(xw, 0, zb), V(xw, top, zb), V(-xw, top, zb), 40, 12, false, null, dy);
    },
  };
}
