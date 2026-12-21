// Sân Đà Nẵng (World Tour chặng 2) · dựng theo ảnh mẫu anh Trung duyệt (ban-giao/giao-dien-21-12/san/da-nang.jpg).
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Sân xanh ngọc đậm, bếp xanh ngọc nhạt, viền đỏ gạch; nền cỏ; khán đài ghế gỗ hai bên, băng rôn cam "DA NANG TOUR";
// bảng điểm khung gỗ "DA NANG 0 0" ở góc xa bên phải; sau sân là đường đi bộ lát gạch giữa hai hàng dừa,
// bên phải là lan can trắng, bãi cát, biển xanh và cầu Rồng vàng; xa xa là nhà cao tầng và núi Sơn Trà.
export function danangArt(T, h) {
  const { W, L, box, std, plane, cTex, crowdInst } = h;
  const g = new T.Group();
  const half = L / 2, side = W / 2;

  // ---- viền sân đỏ gạch (thay dải quanh sân chung) ----
  const rim = new T.Mesh(new T.PlaneGeometry(W + 1.4, L + 2), std(0xc8613f, .9));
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

  // ---- khán đài ghế gỗ năm hàng hai bên, sát sân, từ cuối sân bên kia tới giữa nửa sân gần ----
  const wood = std(0xa06d3e, .8), woodD = std(0x6b4526, .85);
  const shirt = [0xe4572e, 0x2f6fb8, 0xf5b301, 0x22a06b, 0xffffff, 0xf472b6, 0x7dd3fc, 0xfde68a, 0xa3e635, 0xfb923c, 0x94a3b8], fans = [];
  const Z0 = -4, Z1 = 4.4, SL = Z1 - Z0, SZ = (Z0 + Z1) / 2;
  for (const s of [-1, 1]) {
    for (let r = 0; r < 5; r++) {
      const x = s * (side + 1.3 + r * .65), y = .3 + r * .2;
      // băng ghế có lưng, chân khung gỗ
      box(g, .36, .06, SL, wood, x - s * .1, y, SZ);
      box(g, .05, .2, SL, wood, x + s * .12, y + .14, SZ);
      box(g, .7, .05, SL, woodD, x, y - .22, SZ);
      for (let z = Z0; z <= Z1 + .01; z += SL / 5) { box(g, .06, y, .06, woodD, x - s * .26, y / 2, z); box(g, .06, y + .24, .06, woodD, x + s * .12, (y + .24) / 2, z); }
      for (let k = 0; k < 13; k++) {
        if ((k * 7 + r * 5 + (s > 0 ? 3 : 0)) % 11 > 8) continue;
        fans.push([x - s * .1, y + .27, Z0 + .35 + k * (SL - .7) / 12, shirt[(k * 5 + r * 3 + (s > 0 ? 2 : 0)) % shirt.length]]);
      }
    }
    // tay vịn gỗ ở hai đầu khán đài
    for (const z of [Z0 - .1, Z1 + .1]) box(g, 3.6, .08, .08, wood, s * (side + 2.7), .9, z);
  }
  // khán giả nhỏ hơn cỡ thật một chút như trong ảnh mẫu (nhóm thu nhỏ, vẫn nhún và giơ tay khi có điểm)
  const CS = .66, cg = new T.Group(); cg.scale.setScalar(CS); g.add(cg);
  crowdInst(cg, fans.map(f => [f[0] / CS, f[1] / CS, f[2] / CS, f[3]])); g.userData.crowd = cg.userData.crowd;

  // ---- băng rôn cam "DA NANG TOUR", hoa văn rồng và sóng, đặt ở đầu khán đài phía camera ----
  const banT = cTex(512, 160, (x, w, hh) => {
    x.fillStyle = '#d9542c'; x.fillRect(0, 0, w, hh);
    x.strokeStyle = '#f6c453'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, hh - 12);
    x.fillStyle = '#fff4dc'; x.font = '900 52px "Exo 2","Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('DA NANG TOUR', w / 2, 52);
    // rồng uốn lượn và sóng biển phía dưới chữ
    x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.beginPath();
    for (let i = 0; i <= 60; i++) { const a = 140 + i * 4, b = 112 + Math.sin(i / 60 * Math.PI * 3) * 12; i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke();
    x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(384, 104, 11, 0, 7); x.fill();
    x.strokeStyle = '#fff4dc'; x.lineWidth = 3;
    for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(52 + k * 20, 132, 10, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(412 + k * 20, 132, 10, Math.PI, 0); x.stroke(); }
  });
  const banM = new T.MeshStandardMaterial({ map: banT, roughness: .8 }), banBack = std(0x7a3a22, .8);
  function banner(x, z, ry, len = 1.4) {
    const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; g.add(o);
    const face = plane(o, len, .44, banM, 0, .3, .05); face.rotation.x = -.18;
    box(o, len, .44, .04, banBack, 0, .3, 0).rotation.x = -.18;
    box(o, len, .06, .4, banBack, 0, .03, -.12);
  }
  for (const s of [-1, 1]) banner(s * (side + 1.7), Z1 + .7, 0);

  // ---- bảng điểm nhỏ khung gỗ "DA NANG" lật số 0 0, sau góc xa bên phải ----
  {
    const sT = cTex(256, 96, (x, w, hh) => {
      x.fillStyle = '#e9d3a6'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#7a4a24'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, hh - 6);
      x.fillStyle = '#5a2e14'; x.font = '900 46px "Exo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DA NANG', w / 2, hh / 2 + 2);
    });
    const nT = cTex(64, 96, (x, w, hh) => {
      x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, hh); x.fillStyle = '#c9bfa8'; x.fillRect(0, hh / 2 - 1, w, 2);
      x.fillStyle = '#1d1f26'; x.font = '900 64px "Exo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0', w / 2, hh / 2 + 3);
    });
    const o = new T.Group(); o.position.set(side + .6, 0, -(half + 3.3)); o.scale.setScalar(.85); g.add(o);
    const post = std(0x7a4a24, .85);
    for (const u of [-.8, .8]) box(o, .1, 1.95, .1, post, u, .97, 0);
    box(o, 1.8, .09, .12, post, 0, 1.95, 0);
    plane(o, 1.3, .42, new T.MeshStandardMaterial({ map: sT, roughness: .85 }), 0, 1.62, .02);
    box(o, 1.3, .62, .08, std(0x5a3a1e, .85), 0, 1.02, -.03);
    const nm = new T.MeshStandardMaterial({ map: nT, roughness: .7 });
    for (const u of [-.3, .3]) plane(o, .4, .56, nm, u, 1.02, .02);
  }

  // ---- mặt đất phía sau: đường đi bộ lát gạch chạy chéo ra xa, bãi cát, biển (vẽ bằng đa giác trên mặt đất) ----
  const flat = (pts, mat, y) => {
    const sh = new T.Shape(); pts.forEach(([x, z], k) => k ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
    const m = new T.Mesh(new T.ShapeGeometry(sh), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m); return m;
  };
  const paveT = cTex(128, 128, (x, w, hh) => {
    x.fillStyle = '#ddd3c2'; x.fillRect(0, 0, w, hh); x.strokeStyle = 'rgba(140,125,105,.35)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, hh); x.stroke(); }
  }, [.25, .25]);
  const paveM = new T.MeshStandardMaterial({ map: paveT, roughness: .95 });
  // quảng trường đi bộ sau sân, thu hẹp dần về phía xa
  flat([[-7.5, -(half + 9.5)], [2.2, -(half + 9.5)], [1.6, -50], [1, -100], [.5, -145], [-5, -145], [-5.6, -100], [-6.3, -50]], paveM, .004);
  // lối đi cong trong công viên bên trái
  flat([[-7, -(half + 9.5)], [-7, -(half + 12)], [-25, -(half + 6)], [-50, -(half + 3)], [-50, -(half + 1)], [-25, -(half + 3.4)]], paveM, .0042);
  const sandT = cTex(128, 128, (x, w, hh) => { x.fillStyle = '#efdcad'; x.fillRect(0, 0, w, hh); for (let i = 0; i < 300; i++) { x.fillStyle = i % 2 ? 'rgba(190,160,110,.22)' : 'rgba(255,248,225,.35)'; x.fillRect((i * 7919) % w, (i * 104729) % hh, 2, 2); } }, [.2, .2]);
  const SHORE = [[14, 30], [13.2, 0], [13, -15], [14, -40], [15, -75], [16, -110], [17, -150]];
  flat([[side + 4.7, 30], [side + 4.7, -9], [4.2, -12], [3.6, -50], [3, -100], [2.4, -150], ...SHORE.slice().reverse()], new T.MeshStandardMaterial({ map: sandT, roughness: 1 }), .005);
  const seaT = cTex(256, 256, (x, w, hh) => {
    x.fillStyle = '#2aa3c2'; x.fillRect(0, 0, w, hh);
    for (let i = 0; i < 320; i++) { x.fillStyle = i % 3 ? 'rgba(255,255,255,.28)' : 'rgba(10,70,110,.18)'; x.fillRect((i * 7919) % w, (i * 104729) % hh, 8 + (i % 4) * 5, 2); }
  }, [.06, .06]);
  flat([...SHORE, [220, -150], [220, 30]], new T.MeshStandardMaterial({ map: seaT, roughness: .2, metalness: .15 }), .008);
  // nước nông xanh ngọc và bọt sóng dọc mép nước
  const shallow = new T.MeshBasicMaterial({ color: 0x8fe3d6, transparent: true, opacity: .55 }), foam = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 });
  const strip = (off, w, mat, y) => flat([...SHORE.map(([x, z]) => [x + off, z]), ...SHORE.slice().reverse().map(([x, z]) => [x + off + w, z])], mat, y);
  strip(0, 4, shallow, .009); strip(.2, .35, foam, .01); strip(2.2, .25, foam, .01);
  // ghế đá và đèn hai bên quảng trường
  const lampM = new T.MeshBasicMaterial({ color: 0xfff3cf }), poleM = std(0x3b4a52, .5, .5);
  for (let k = 0; k < 9; k++) {
    const z = -(half + 12) - k * 11, t = (z + half + 3) / -140;
    for (const x of [-7.2 + t * 1.4, 1.9 - t * 1.2]) {
      const p = new T.Mesh(new T.CylinderGeometry(.06, .09, 3.6, 7), poleM); p.position.set(x, 1.8, z); g.add(p);
      const hd = new T.Mesh(new T.SphereGeometry(.2, 8, 6), lampM); hd.position.set(x, 3.7, z); g.add(hd);
      box(g, 1.4, .1, .45, std(0x9a8f80, .9), x + (x < 0 ? 1 : -1), .45, z - 5);
    }
  }

  // ---- lan can trắng ngay sau khán đài bên phải, dù và ghế nằm trên cát ----
  const white = std(0xf4f4f0, .6, .1), RX = side + 4.7;
  box(g, .09, .09, 46, white, RX, 1.05, -8); box(g, .06, .06, 46, white, RX, .6, -8);
  for (let z = 15; z >= -31; z -= .7) box(g, .05, 1.05, .05, white, RX, .52, z);
  for (let z = 15; z >= -31; z -= 3.5) box(g, .16, 1.2, .16, white, RX, .6, z);
  const umb = [0xf4f1e8, 0xf6a94a, 0xe4572e];
  for (let k = 0; k < 10; k++) {
    const z = 2 - k * 9, x = 8.8 + (k * 5 % 7) * .4 + k * .2;
    const p = new T.Mesh(new T.CylinderGeometry(.04, .04, 2.2, 6), std(0xe8e2d2, .6)); p.position.set(x, 1.1, z); g.add(p);
    const c = new T.Mesh(new T.ConeGeometry(1.3, .55, 10), std(umb[k % 3], .8)); c.position.set(x, 2.3, z); g.add(c);
    box(g, .6, .12, 1.7, std(0xf2efe6, .7), x + 1.1, .3, z + .4, .2);
  }

  // ---- hàng dừa: hai bên quảng trường, công viên bên trái, giữa khán đài và lan can, trên bãi cát ----
  let pi = 0;
  for (let k = 0; k < 14; k++) { const z = -(half + 11) - k * 9, t = (z + half + 3) / -140; palm(-8.4 + t * 2, z, 1, pi++); palm(3.2 - t * 1.4, z - 4, .95, pi++); }
  for (let k = 0; k < 12; k++) { const z = -(half + 4) - k * 8; palm(-13 - (k % 3) * 2.5, z, 1.05, pi++); palm(-21 - (k % 2) * 3, z - 3, 1, pi++); palm(-30 - (k % 3) * 2, z - 1, 1.1, pi++); }
  for (const [x, z] of [[-(side + 6.5), -6], [-(side + 8), -11], [-(side + 14), 9], [-(side + 15), -2]]) palm(x, z, 1.05, pi++, 7.5);
  for (const [x, z] of [[side + 5.4, -7], [side + 5.8, -1], [side + 5.5, 4.5], [side + 6.5, 9], [side + 3.2, -9]]) palm(x, z, .95, pi++, 6.8);
  for (const [x, z] of [[10.5, -15], [9, -24], [11.5, -33], [10, -45], [11, -6]]) palm(x, z, .9, pi++, 6.5);
  // cây tán tròn trong công viên bên trái
  for (const [x, z, sc] of [[-17, -20, 1], [-24, -30, 1.1], [-15, -38, .95], [-33, -16, 1.15], [-22, -52, 1], [-12, -60, .9], [-28, -70, 1]]) palm(x, z, sc, pi++, 7);

  // ---- xa xa: vài nhà cao tầng, núi Sơn Trà đá xám xanh, dãy đồi ----
  const winT = cTex(128, 256, (x, w, hh) => {
    x.fillStyle = '#eef0ee'; x.fillRect(0, 0, w, hh);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { x.fillStyle = (r + c) % 5 ? '#8fb3c8' : '#6c95b0'; x.fillRect(8 + c * 20, 8 + r * 15, 13, 9); }
  }, [1, 1]);
  const towerM = new T.MeshStandardMaterial({ map: winT, roughness: .7 }), towerB = std(0xdedbd2, .8);
  for (const [x, z, w, hh] of [[-14, -138, 4, 15], [-9, -136, 6, 8], [-4, -138, 5, 6], [-20, -134, 5, 6], [1, -140, 4, 5]]) {
    box(g, w, hh, w, towerB, x, hh / 2, z);
    plane(g, w, hh, towerM, x, hh / 2, z + w / 2 + .02);
  }
  const rock = new T.Mesh(new T.SphereGeometry(8, 14, 10), std(0x6d8060, 1)); { const P = rock.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const f = 1 + Math.sin(k * 12.9898) * .08; P.setX(k, P.getX(k) * f); P.setZ(k, P.getZ(k) * f); } rock.geometry.computeVertexNormals(); } rock.scale.set(1, 1.9, .8); rock.position.set(16, 0, -142); g.add(rock);
  const hillM = std(0x93a9b6, 1);
  for (const [x, z, s] of [[-40, -142, 16], [-12, -146, 18], [30, -146, 16], [60, -144, 14]]) { const hl = new T.Mesh(new T.SphereGeometry(s, 16, 8), hillM); hl.scale.set(1.8, .38, .5); hl.position.set(x, 0, z); g.add(hl); }

  // ---- cầu Rồng vàng vắt ngang cửa biển ----
  {
    const X0 = 32, X1 = 110, Z = -128, DY = 4.2, gold = std(0xf2b630, .4, .45), conc = std(0xd8d6cf, .8);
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
    fog: [0xd8ecf4, 130, 330], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0x7fbf56, surrHide: true, surr: 0xc8613f, court: 0x1f6f78, kit: 0x58b8ad, exp: 1.04
  };
}
