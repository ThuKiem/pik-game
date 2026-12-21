// Sân Đà Nẵng (World Tour chặng 2) · dựng theo ảnh mẫu anh Trung duyệt (ban-giao/giao-dien-21-12/san/da-nang.jpg).
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Sân xanh ngọc đậm, bếp xanh ngọc nhạt, viền đỏ gạch; nền cỏ; khán đài ghế gỗ hai bên, băng rôn cam "DA NANG TOUR";
// bảng điểm khung gỗ "DA NANG 0 0" ở góc xa bên phải; sau sân là đường đi bộ lát gạch giữa hai hàng dừa,
// bên phải là lan can trắng, bãi cát, biển xanh và cầu Rồng vàng; xa xa là nhà cao tầng và núi Sơn Trà.
export function danangArt(T, h) {
  const { W, L, box, std, plane, cTex, leafyTree, crowdInst, courtside } = h;
  const g = new T.Group();
  const half = L / 2, side = W / 2;

  // ---- viền sân đỏ gạch (thay dải quanh sân chung) ----
  const rim = new T.Mesh(new T.PlaneGeometry(W + 2.2, L + 2.8), std(0xc8613f, .9));
  rim.rotation.x = -Math.PI / 2; rim.position.y = .006; rim.receiveShadow = true; g.add(rim);

  // ---- cây dừa: thân cong nhiều đốt, tàu lá rủ ----
  const frondT = cTex(64, 256, (x, w, hh) => {
    x.clearRect(0, 0, w, hh);
    x.strokeStyle = '#3f7d2e'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, hh); x.lineTo(w / 2, 0); x.stroke();
    for (let i = 0; i < 34; i++) {
      const y = hh - 8 - i * 7, len = (w / 2 - 3) * Math.min(1, (i + 4) / 14) * (1 - i / 44);
      x.strokeStyle = i % 2 ? '#4f9a36' : '#5fae40'; x.lineWidth = 3.2;
      x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 - len, y - 14); x.moveTo(w / 2, y); x.lineTo(w / 2 + len, y - 14); x.stroke();
    }
  });
  const frondM = new T.MeshStandardMaterial({ map: frondT, transparent: true, alphaTest: .35, side: T.DoubleSide, roughness: .9 });
  const FL = 3.4, frondG = new T.PlaneGeometry(1.25, FL, 2, 10);
  {
    const P = frondG.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const xx = P.getX(i), a = P.getY(i) + FL / 2;
      P.setXYZ(i, xx, a * .62 - a * a * .27 - Math.abs(xx) * .35, a * .95);
    }
    frondG.computeVertexNormals();
  }
  const trunkM = std(0xa08a6c, 1), nutM = std(0x6b4a22, .8);
  function palm(x, z, s = 1, i = 0, hgt = 7) {
    const o = new T.Group(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = i * 2.17; g.add(o);
    const lean = .6 + (i % 4) * .35, n = 7, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push(new T.Vector3(lean * t * t, hgt * t, 0)); }
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[k + 1], r = .17 - k * .01;
      const c = new T.Mesh(new T.CylinderGeometry(r * .92, r, a.distanceTo(b) + .04, 7), trunkM);
      c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.add(c);
    }
    const top = pts[n];
    for (let k = 0; k < 11; k++) {
      const f = new T.Mesh(frondG, frondM); f.position.copy(top);
      f.rotation.set((k % 3) * .12 - .1, k / 11 * Math.PI * 2 + i * .4, 0, 'YXZ'); f.scale.setScalar(.85 + (k * 7 % 5) * .07); o.add(f);
    }
    for (let k = 0; k < 4; k++) { const c = new T.Mesh(new T.SphereGeometry(.16, 7, 5), nutM); c.position.set(top.x + Math.cos(k * 1.6) * .22, top.y - .25, Math.sin(k * 1.6) * .22); o.add(c); }
    return o;
  }

  // ---- khán đài ghế gỗ ba bậc hai bên, khán giả vỗ tay ----
  const wood = std(0xa06d3e, .8), woodD = std(0x6b4526, .85);
  const shirt = [0xe4572e, 0x2f6fb8, 0xf5b301, 0x22a06b, 0xffffff, 0xf472b6, 0x7dd3fc, 0xfde68a, 0xa3e635, 0xfb923c], fans = [];
  const SL = L - 1.2;
  for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const x = s * (side + 3.7 + r * 1), y = .45 + r * .4;
      // bậc gỗ, băng ghế có lưng, chân khung gỗ
      box(g, 1, .08, SL, woodD, x, y - .3, 0);
      box(g, .46, .08, SL, wood, x - s * .14, y, 0);
      box(g, .07, .34, SL, wood, x + s * .14, y + .22, 0);
      for (let z = -SL / 2; z <= SL / 2 + .01; z += 1.9) { box(g, .08, y, .08, woodD, x - s * .32, y / 2, z); box(g, .08, y + .38, .08, woodD, x + s * .14, (y + .38) / 2, z); }
      for (let k = 0; k < 16; k++) {
        if ((k * 7 + r * 5 + (s > 0 ? 3 : 0)) % 10 > 7) continue;
        fans.push([x - s * .14, y + .42, -SL / 2 + .4 + k * (SL - .8) / 15, shirt[(k * 5 + r * 3 + (s > 0 ? 2 : 0)) % shirt.length]]);
      }
    }
  }
  crowdInst(g, fans);

  // ---- băng rôn cam "DA NANG TOUR", hoa văn rồng và sóng ----
  const banT = cTex(512, 128, (x, w, hh) => {
    x.fillStyle = '#d9542c'; x.fillRect(0, 0, w, hh);
    x.strokeStyle = '#f6c453'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, hh - 12);
    x.fillStyle = '#fff4dc'; x.font = '900 44px "Exo 2","Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('DA NANG TOUR', w / 2, 46);
    // rồng uốn lượn và sóng biển phía dưới chữ
    x.strokeStyle = '#ffd27a'; x.lineWidth = 5; x.beginPath();
    for (let i = 0; i <= 60; i++) { const a = 120 + i * 4.5, b = 92 + Math.sin(i / 60 * Math.PI * 3) * 10; i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke();
    x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(394, 86, 9, 0, 7); x.fill();
    x.strokeStyle = '#fff4dc'; x.lineWidth = 3;
    for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(70 + k * 18, 104, 9, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(430 + k * 18, 104, 9, Math.PI, 0); x.stroke(); }
  });
  const banM = new T.MeshStandardMaterial({ map: banT, roughness: .8 }), banBack = std(0x7a3a22, .8);
  function banner(x, z, ry, len = 2.4) {
    const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; g.add(o);
    const face = plane(o, len, .62, banM, 0, .42, .05); face.rotation.x = -.2;
    box(o, len, .62, .04, banBack, 0, .42, 0).rotation.x = -.2;
    box(o, len, .06, .42, banBack, 0, .03, -.12);
  }
  for (const s of [-1, 1]) for (const z of [-4.4, 0, 4.4]) banner(s * (side + 2.75), z, -s * Math.PI / 2);

  // ---- bảng điểm khung gỗ "DA NANG" lật số 0 0 ở góc xa bên phải ----
  {
    const sT = cTex(256, 96, (x, w, hh) => {
      x.fillStyle = '#e9d3a6'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#7a4a24'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, hh - 6);
      x.fillStyle = '#5a2e14'; x.font = '900 46px "Exo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DA NANG', w / 2, hh / 2 + 2);
    });
    const nT = cTex(64, 96, (x, w, hh) => {
      x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, hh); x.fillStyle = '#c9bfa8'; x.fillRect(0, hh / 2 - 1, w, 2);
      x.fillStyle = '#1d1f26'; x.font = '900 64px "Exo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0', w / 2, hh / 2 + 3);
    });
    const o = new T.Group(); o.position.set(side + 2.3, 0, -(half + 2.2)); o.rotation.y = -.3; g.add(o);
    const post = std(0x7a4a24, .85);
    for (const u of [-.95, .95]) box(o, .14, 2.5, .14, post, u, 1.25, 0);
    box(o, 2.3, .12, .16, post, 0, 2.5, 0);
    plane(o, 1.7, .62, new T.MeshStandardMaterial({ map: sT, roughness: .85 }), 0, 2.05, .02);
    box(o, 1.6, .9, .1, std(0x5a3a1e, .85), 0, 1.25, -.03);
    const nm = new T.MeshStandardMaterial({ map: nT, roughness: .7 });
    for (const u of [-.38, .38]) plane(o, .52, .76, nm, u, 1.25, .03);
  }
  courtside(g, -(side + 1.5), 2.6, Math.PI / 2, { bag: 0xd9542c, towel: '#7fd3c8' });

  // ---- nền phía sau: đường đi bộ lát gạch giữa hai bãi cỏ ----
  const paveT = cTex(128, 128, (x, w, hh) => {
    x.fillStyle = '#d8cfc0'; x.fillRect(0, 0, w, hh); x.strokeStyle = 'rgba(140,125,105,.4)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, hh); x.stroke(); }
  }, [6, 40]);
  const walk = new T.Mesh(new T.PlaneGeometry(11, 130), new T.MeshStandardMaterial({ map: paveT, roughness: .95 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(-1, .004, -(half + 7) - 65); g.add(walk);
  // lối đi ngang ngay sau sân, nối sang công viên bên trái
  const cross = new T.Mesh(new T.PlaneGeometry(60, 3.2), new T.MeshStandardMaterial({ map: paveT, roughness: .95 }));
  cross.rotation.x = -Math.PI / 2; cross.position.set(-22, .0045, -(half + 8.2)); g.add(cross);
  const curb = std(0xe9e4da, .9);
  for (const x of [-6.55, 4.55]) box(g, .2, .14, 125, curb, x, .07, -(half + 9.8) - 62.5);
  // ghế đá và đèn trên đường đi bộ
  const lampM = new T.MeshBasicMaterial({ color: 0xfff3cf }), poleM = std(0x3b4a52, .5, .5);
  for (let z = -(half + 12); z > -110; z -= 12) for (const x of [-6, 4]) {
    const p = new T.Mesh(new T.CylinderGeometry(.06, .09, 3.6, 7), poleM); p.position.set(x, 1.8, z); g.add(p);
    const hd = new T.Mesh(new T.SphereGeometry(.2, 8, 6), lampM); hd.position.set(x, 3.7, z); g.add(hd);
    box(g, 1.4, .1, .45, std(0x9a8f80, .9), x + (x < 0 ? .9 : -.9), .45, z - 5);
  }

  // ---- bên phải: lan can trắng, bãi cát, biển xanh ----
  const white = std(0xf4f4f0, .6, .1), RX = side + 8.4;
  box(g, .09, .09, 70, white, RX, 1.05, -15); box(g, .06, .06, 70, white, RX, .6, -15);
  for (let z = 20; z >= -50; z -= .8) box(g, .05, 1.05, .05, white, RX, .52, z);
  for (let z = 20; z >= -50; z -= 4) box(g, .16, 1.2, .16, white, RX, .6, z);
  const sandT = cTex(128, 128, (x, w, hh) => { x.fillStyle = '#ecd8a8'; x.fillRect(0, 0, w, hh); for (let i = 0; i < 300; i++) { x.fillStyle = i % 2 ? 'rgba(190,160,110,.25)' : 'rgba(255,248,225,.35)'; x.fillRect((i * 7919) % w, (i * 104729) % hh, 2, 2); } }, [8, 40]);
  const sand = new T.Mesh(new T.PlaneGeometry(22, 200), new T.MeshStandardMaterial({ map: sandT, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(RX + 10.5, .003, -60); g.add(sand);
  const seaT = cTex(256, 256, (x, w, hh) => {
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5fd0c8'); gr.addColorStop(.25, '#2fa9c4'); gr.addColorStop(1, '#1f7fb5'); x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    for (let i = 0; i < 320; i++) { x.fillStyle = i % 3 ? 'rgba(255,255,255,.3)' : 'rgba(10,70,110,.2)'; x.fillRect((i * 7919) % w, (i * 104729) % hh, 3, 8 + (i % 4) * 5); }
  }, [1, 14]);
  const sea = new T.Mesh(new T.PlaneGeometry(160, 260), new T.MeshStandardMaterial({ map: seaT, roughness: .2, metalness: .15 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(RX + 21 + 80, .008, -80); g.add(sea);
  // bọt sóng trắng dọc mép nước
  const foam = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 });
  for (const d of [0, 1.6, 3.6]) { const f = new T.Mesh(new T.PlaneGeometry(.5, 200), foam); f.rotation.x = -Math.PI / 2; f.position.set(RX + 21.3 + d, .012, -60); g.add(f); }
  // dù che nắng và ghế nằm trên cát
  const umb = [0xf4f1e8, 0xf6a94a, 0xe4572e];
  for (let k = 0; k < 9; k++) {
    const x = RX + 6 + (k * 5 % 11), z = 6 - k * 9;
    const p = new T.Mesh(new T.CylinderGeometry(.04, .04, 2.2, 6), std(0xe8e2d2, .6)); p.position.set(x, 1.1, z); g.add(p);
    const c = new T.Mesh(new T.ConeGeometry(1.3, .55, 10), std(umb[k % 3], .8)); c.position.set(x, 2.3, z); g.add(c);
    box(g, .6, .12, 1.7, std(0xf2efe6, .7), x + 1.1, .3, z + .4, .2);
  }

  // ---- hàng dừa: dọc đường đi bộ, công viên bên trái, giữa khán đài và lan can, trên bãi cát ----
  let pi = 0;
  for (let z = -(half + 9); z > -112; z -= 7) { palm(-7.6, z, 1, pi++); palm(5.6, z - 3, .95, pi++); }
  for (let z = -(half + 13); z > -100; z -= 9) { palm(-15.5, z + 2, 1.05, pi++); palm(-22, z - 2, .95, pi++); }
  for (const z of [-8, -2, 4, 10]) palm(-(side + 8.5 + (z % 3)), z, 1.05, pi++, 7.5);
  palm(-(side + 13), -12, 1.1, pi++); palm(-(side + 12), 7, 1, pi++);
  for (const z of [-7, -1, 5, 11]) palm(side + 7.2, z, .95, pi++, 6.5);
  for (const [x, z] of [[RX + 4, -4], [RX + 3, -14], [RX + 6, -24], [RX + 4, -34], [RX + 8, -45], [RX + 5, -58], [RX + 7, 8]]) palm(x, z, 1, pi++, 7);
  // cây tán tròn và bụi cây trong công viên bên trái
  for (const [x, z, s] of [[-28, -20, 1.4], [-34, -34, 1.5], [-26, -46, 1.3], [-38, -12, 1.6], [-31, -60, 1.4]]) leafyTree(g, x, z, s, (x + z) | 0);

  // ---- xa xa: nhà cao tầng, núi Sơn Trà, dãy đồi ----
  const winT = cTex(128, 256, (x, w, hh) => {
    x.fillStyle = '#eef0ee'; x.fillRect(0, 0, w, hh);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { x.fillStyle = (r + c) % 5 ? '#8fb3c8' : '#6c95b0'; x.fillRect(8 + c * 20, 8 + r * 15, 13, 9); }
  }, [1, 1]);
  const towerM = new T.MeshStandardMaterial({ map: winT, roughness: .7 }), towerB = std(0xdedbd2, .8);
  for (const [x, z, w, hh] of [[-14, -118, 7, 34], [-4, -124, 9, 22], [6, -120, 8, 27], [-26, -112, 8, 18], [16, -126, 7, 16], [-36, -108, 6, 14]]) {
    box(g, w, hh, w, towerB, x, hh / 2, z);
    plane(g, w, hh, towerM, x, hh / 2, z + w / 2 + .02);
  }
  const rock = new T.Mesh(new T.IcosahedronGeometry(14, 1), std(0x6f8a6a, 1)); rock.scale.set(1, 1.55, .9); rock.position.set(26, 2, -132); g.add(rock);
  const hillM = std(0x8ea5b4, 1);
  for (const [x, z, s] of [[-50, -134, 22], [-20, -140, 26], [55, -138, 24], [80, -128, 18]]) { const hl = new T.Mesh(new T.SphereGeometry(s, 16, 8), hillM); hl.scale.set(1.6, .45, .8); hl.position.set(x, 0, z); g.add(hl); }

  // ---- cầu Rồng vàng vắt ngang cửa biển ----
  {
    const X0 = 28, X1 = 96, Z = -104, DY = 4.2, gold = std(0xf2b630, .4, .45), conc = std(0xd8d6cf, .8);
    box(g, X1 - X0, .45, 3.2, conc, (X0 + X1) / 2, DY, Z);
    for (let x = X0 + 4; x < X1; x += 8) box(g, 1.2, DY, 1.6, conc, x, DY / 2, Z);
    box(g, X1 - X0, .5, .12, white, (X0 + X1) / 2, DY + .45, Z + 1.55);
    // thân rồng: năm vòng cung nhô lên khỏi mặt cầu
    const pts = [];
    for (let i = 0; i <= 120; i++) { const t = i / 120, x = X0 + 2 + t * (X1 - X0 - 4), y = DY + .3 + Math.abs(Math.sin(t * Math.PI * 5)) * 5.2; pts.push(new T.Vector3(x, y, Z)); }
    const body = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 240, .45, 8, false), gold); g.add(body);
    // đầu rồng ở phía gần bờ
    const head = new T.Group(); head.position.set(X0 + 1, DY + 3.2, Z); g.add(head);
    const hm = new T.Mesh(new T.SphereGeometry(1.2, 10, 8), gold); hm.scale.set(1.4, 1, .9); head.add(hm);
    const jaw = new T.Mesh(new T.ConeGeometry(.7, 2, 8), gold); jaw.rotation.z = Math.PI / 2; jaw.position.set(-1.8, -.2, 0); head.add(jaw);
    for (const s of [-1, 1]) { const hn = new T.Mesh(new T.ConeGeometry(.22, 1.6, 6), gold); hn.position.set(.5, 1.1, s * .45); hn.rotation.z = .6; head.add(hn); }
    const neck = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(X0 + 2.2, DY + .3, Z), new T.Vector3(X0 + 1.2, DY + 1.5, Z), new T.Vector3(X0 + 1.6, DY + 2.6, Z)), 12, .5, 8, false), gold); g.add(neck);
  }

  // nắng sáng, trời xanh có mây (ảnh trời chung troi-ngay.jpg)
  return {
    g, skyImg: 'san/troi-ngay.jpg', sky: [[0, '#2f86e0'], [.44, '#a8d8f8'], [.52, '#f1f8ff'], [1, '#f1f8ff']],
    fog: [0xd6eaf2, 70, 210], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0xffffff, gtex: 'grass', surrHide: true, surr: 0xc8613f, court: 0x1f6f78, kit: 0x58b8ad, exp: 1.04
  };
}
