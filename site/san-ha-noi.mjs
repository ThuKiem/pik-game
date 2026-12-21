// Sân Hà Nội (World Tour chặng 1) · dựng theo ảnh Gemini anh Trung gửi 21/12.
// Đơn vị mét, gốc ở giữa lưới, camera ở sau vạch cuối phía z dương nên cảnh chính nằm ở z âm.
// Sân xanh dương, bếp xanh lá, viền xanh lá; băng rôn đỏ kem "HANOI TOUR"; khán đài ghế gỗ hai bên;
// sau sân là lan can sắt bên Hồ Gươm, Tháp Rùa trên đảo nhỏ, cầu Thê Húc đỏ dẫn tới đền Ngọc Sơn,
// nhà Pháp vàng bên kia hồ, cây đa, liễu rủ và phượng đỏ.
export function hanoiArt(T, h) {
  const { W, L, box, std, plane, rbox, cTex, leafyTree, crowdInst, refChair, courtside } = h;
  const g = new T.Group();
  const basic = c => new T.MeshBasicMaterial({ color: c });
  const half = L / 2, side = W / 2;

  // ---- băng rôn đỏ kem chữ HANOI TOUR ----
  const banT = cTex(512, 96, (x, w, hh) => {
    x.fillStyle = '#c8322b'; x.fillRect(0, 0, w, hh);
    x.fillStyle = '#f4e6c8'; x.fillRect(w * .62, 0, w * .38, hh);
    x.fillStyle = '#e9c46a'; x.fillRect(0, 0, w, 5); x.fillRect(0, hh - 5, w, 5);
    // hoa văn ô vuông và cờ đuôi nheo trên phần kem
    x.fillStyle = '#c8322b';
    for (let i = 0; i < 4; i++) { const a = w * .64 + i * 44; x.beginPath(); x.moveTo(a, 14); x.lineTo(a + 36, 14); x.lineTo(a + 18, 44); x.fill(); }
    x.strokeStyle = '#c8322b'; x.lineWidth = 4; x.strokeRect(w * .66, 54, 34, 28); x.strokeRect(w * .66 + 8, 62, 18, 12);
    x.fillStyle = '#fff6e4'; x.font = '900 46px "Exo 2","Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('HANOI TOUR', w * .31, hh / 2 + 2);
  });
  const banM = new T.MeshStandardMaterial({ map: banT, roughness: .8 }), banBack = std(0x8f2420, .8);
  function banner(x, z, ry, len = 2.6) {
    const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; g.add(o);
    const face = plane(o, len, .72, banM, 0, .46, .06); face.rotation.x = -.24;
    box(o, len, .72, .04, banBack, 0, .46, 0).rotation.x = -.24;
    box(o, len, .06, .5, banBack, 0, .03, -.14);
    return o;
  }
  // hàng rào băng rôn sát hai đường biên dọc và ba tấm ngay sau vạch cuối sân bên kia (như ảnh mẫu)
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const z = -10.4 + k * 1.95; banner(s * (side + 1.6 + (z + 10.4) * .035), z, -s * (Math.PI / 2 - .5), 1.9).scale.setScalar(.85); }
  for (const x of [-2.3, 0, 2.3]) banner(x, -(half + 1), 0, 2.2).scale.setScalar(.75);

  // ---- khán đài ghế gỗ ba bậc hai bên, khán giả cổ vũ ----
  const wood = std(0x9a6b3f, .8), woodD = std(0x5e3d22, .85), legM = std(0x2f5d3a, .6, .3);
  const shirt = [0xe4572e, 0x2f6fb8, 0xf5b301, 0x22a06b, 0xffffff, 0xf472b6, 0x7dd3fc, 0xfde68a, 0xa3e635], fans = [];
  for (const s of [-1, 1]) {
    for (let r = 0; r < 4; r++) {
      const x = s * (side + 2.3 + r * .72), y = .32 + r * .24, len = 17;
      // bục đứng của hàng (bê tông nhạt) và băng ghế gỗ có lưng; khán đài chạy từ sau vạch cuối bên kia tới gần camera
      const ZC = -3.6;
      box(g, .74, y - .2, len, std(0xc9c2b4, .9), x, (y - .2) / 2, ZC);
      box(g, .34, .06, len, wood, x - s * .14, y, ZC);
      box(g, .05, .24, len, woodD, x + s * .04, y + .15, ZC);
      for (let z = ZC - len / 2; z <= ZC + len / 2; z += 2.4) box(g, .3, .2, .05, legM, x - s * .14, y - .1, z);
      for (let k = 0; k < 22; k++) {
        if ((k * 7 + r * 5 + (s > 0 ? 3 : 0)) % 10 > 7) continue;
        const z = ZC - len / 2 + .3 + k * (len - .6) / 21;
        fans.push([x - s * .14, y + .29, z, shirt[(k * 5 + r * 3 + (s > 0 ? 2 : 0)) % shirt.length]]);
      }
    }
    // người đứng cổ vũ phía sau khán đài
    for (let k = 0; k < 14; k++) if (k % 3 !== 1) fans.push([s * (side + 5.6), 1.05, -11 + k * 1.15, shirt[(k * 3 + (s > 0 ? 1 : 0)) % shirt.length]]);
  }
  // khán giả nhỏ hơn cỡ thật một chút như ảnh mẫu (nhóm thu nhỏ, vẫn nhún và giơ tay khi có điểm)
  const CS = .7, cg = new T.Group(); cg.scale.setScalar(CS); g.add(cg);
  crowdInst(cg, fans.map(f => [f[0] / CS, f[1] / CS, f[2] / CS, f[3]])); g.userData.crowd = cg.userData.crowd;

  // ---- bảng điểm HANOI TOUR 0 - 0 ở góc xa bên phải ----
  {
    const sT = cTex(256, 160, (x, w, hh) => {
      x.fillStyle = '#16202a'; x.fillRect(0, 0, w, hh);
      x.fillStyle = '#c8322b'; x.fillRect(0, 0, w, 46);
      x.fillStyle = '#fff6e4'; x.font = '900 30px "Exo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HANOI TOUR', w / 2, 24);
      x.fillStyle = '#ffd34d'; x.font = '900 64px "Exo 2",sans-serif'; x.fillText('0 - 0', w / 2, 106);
    });
    const o = new T.Group(); o.position.set(side + 1.7, 0, -(half + 2.4)); o.rotation.y = -.2; o.scale.setScalar(.55); g.add(o);
    box(o, 2.1, 1.35, .16, std(0x1c2530, .6, .3), 0, 1.65, 0);
    plane(o, 2, 1.25, new T.MeshBasicMaterial({ map: sT }), 0, 1.65, .09);
    for (const u of [-.7, .7]) box(o, .1, 1.1, .1, std(0x2a3038, .5, .4), u, .55, 0);
  }

  // ---- lối đi lát gạch sau sân, lan can sắt xanh đậm bên hồ, cột đèn ----
  const pave = cTex(128, 128, (x, w, hh) => {
    x.fillStyle = '#cfc6b4'; x.fillRect(0, 0, w, hh); x.strokeStyle = 'rgba(120,105,85,.45)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); }
    for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) { const a = i * 32 + (j % 2) * 16; x.beginPath(); x.moveTo(a, j * 32); x.lineTo(a, j * 32 + 32); x.stroke(); }
  }, [40, 3]);
  const walk = new T.Mesh(new T.PlaneGeometry(140, 6.2), new T.MeshStandardMaterial({ map: pave, roughness: .95 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, .006, -(half + 4.2)); g.add(walk);
  const iron = std(0x1f3d33, .5, .4), RZ = -(half + 7.3);
  box(g, 140, .08, .08, iron, 0, 1.05, RZ); box(g, 140, .06, .06, iron, 0, .55, RZ); box(g, 140, .5, .5, std(0x8f8a80, .9), 0, .1, RZ + .2);
  for (let x = -70; x <= 70; x += .9) box(g, .04, 1.05, .04, iron, x, .55, RZ);
  for (let x = -70; x <= 70; x += .9) { const r = new T.Mesh(new T.TorusGeometry(.14, .02, 4, 10), iron); r.position.set(x + .45, .8, RZ); g.add(r); }
  const lampM = basic(0xfff3cf);
  for (const x of [-20, -11, 11, 20]) {
    const p = new T.Mesh(new T.CylinderGeometry(.07, .12, 4, 8), iron); p.position.set(x, 2, RZ + 1.2); g.add(p);
    const hd = new T.Mesh(new T.CylinderGeometry(.24, .16, .55, 6), lampM); hd.position.set(x, 4.25, RZ + 1.2); g.add(hd);
    const cap = new T.Mesh(new T.ConeGeometry(.32, .3, 6), iron); cap.position.set(x, 4.65, RZ + 1.2); g.add(cap);
  }

  // ---- mặt hồ xanh ngọc có gợn sóng ----
  const waterT = cTex(256, 256, (x, w, hh) => {
    const gr = x.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#8cc7b4'); gr.addColorStop(1, '#5fa58e'); x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    for (let i = 0; i < 260; i++) { const a = (i * 7919) % w, b = (i * 104729) % hh; x.fillStyle = i % 3 ? 'rgba(255,255,255,.22)' : 'rgba(40,110,90,.25)'; x.fillRect(a, b, 10 + (i % 4) * 6, 2); }
  }, [10, 6]);
  const lake = new T.Mesh(new T.PlaneGeometry(200, 100), new T.MeshStandardMaterial({ map: waterT, roughness: .25, metalness: .15 }));
  lake.rotation.x = -Math.PI / 2; lake.position.set(0, .012, RZ - 50.2); g.add(lake);

  // ---- Tháp Rùa trên đảo cỏ ----
  {
    const TX = -4.2, TZ = -28, o = new T.Group(); o.position.set(TX, 0, TZ); o.scale.setScalar(.5); g.add(o);
    const isl = new T.Mesh(new T.CylinderGeometry(3.4, 3.9, .5, 28), std(0x5ea64e, 1)); isl.scale.set(1.35, 1, .8); isl.position.y = .05; o.add(isl);
    const wallT = cTex(128, 128, (x, w, hh) => {
      x.fillStyle = '#d9d4c8'; x.fillRect(0, 0, w, hh); x.fillStyle = 'rgba(90,85,75,.18)'; for (let i = 0; i < 40; i++) x.fillRect((i * 37) % w, (i * 53) % hh, 18, 3);
      x.fillStyle = '#4a4a46'; x.beginPath(); x.moveTo(40, 120); x.lineTo(40, 64); x.arc(64, 64, 24, Math.PI, 0); x.lineTo(88, 120); x.fill();
    });
    const wall = new T.MeshStandardMaterial({ map: wallT, roughness: .9 }), trim = std(0xbdb6a6, .9), roofM = std(0x7d7a72, .8);
    const tiers = [[3.6, 3.2, 2.6], [2.9, 2.6, 2.2], [2.2, 2, 1.8]];
    let y = .3;
    for (const [w, d, hh] of tiers) {
      box(o, w, hh, d, wall, 0, y + hh / 2, 0);
      box(o, w + .5, .22, d + .5, trim, 0, y + hh + .11, 0);
      y += hh + .22;
    }
    // mái nhỏ trên đỉnh, đầu đao cong
    const cap = new T.Mesh(new T.ConeGeometry(1.45, 1, 4), roofM); cap.rotation.y = Math.PI / 4; cap.position.y = y + .5; o.add(cap);
    box(o, .24, .8, .24, trim, 0, y + 1.3, 0);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const t = new T.Mesh(new T.ConeGeometry(.12, .5, 5), roofM); t.position.set(a * 1.05, y + .2, b * .95); t.rotation.z = -a * .7; o.add(t); }
    // cây nhỏ trên đảo
    leafyTree(o, 3.4, -.9, .42, 2); leafyTree(o, -3.6, -1, .38, 5);
  }

  // ---- cầu Thê Húc đỏ cong dẫn tới đền Ngọc Sơn ----
  {
    const red = std(0xc23a2b, .6), redD = std(0x8f251c, .7), deck = std(0xa4523a, .8);
    const A = new T.Vector3(15.5, 0, -24), B = new T.Vector3(8.2, 0, -45), n = 18;
    const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); p.y = .7 + Math.sin(t * Math.PI) * 1.6; pts.push(p); }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], m = a.clone().add(b).multiplyScalar(.5), len = a.distanceTo(b);
      const seg = new T.Mesh(new T.BoxGeometry(2.6, .22, len + .05), deck); seg.position.copy(m); seg.lookAt(b); g.add(seg);
      for (const s of [-1, 1]) {
        const off = new T.Vector3(1.25 * s, .55, 0).applyQuaternion(seg.quaternion);
        const rail = new T.Mesh(new T.BoxGeometry(.1, .1, len + .05), red); rail.position.copy(m).add(off); rail.quaternion.copy(seg.quaternion); g.add(rail);
        const post = new T.Mesh(new T.BoxGeometry(.12, .6, .12), red); post.position.copy(a).add(new T.Vector3(1.25 * s, .3, 0).applyQuaternion(seg.quaternion)); g.add(post);
        const lat = new T.Mesh(new T.BoxGeometry(.04, .44, len), redD); lat.position.copy(m).add(new T.Vector3(1.25 * s, .28, 0).applyQuaternion(seg.quaternion)); lat.quaternion.copy(seg.quaternion); g.add(lat);
      }
      if (i % 4 === 2) { const leg = new T.Mesh(new T.BoxGeometry(2.2, m.y, .3), redD); leg.position.set(m.x, m.y / 2 - .1, m.z); leg.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); g.add(leg); }
    }
    // đền Ngọc Sơn: nền đá, cột đỏ, mái ngói hai tầng đầu đao
    const o = new T.Group(); o.position.set(7.2, 0, -49); o.rotation.y = -.1; o.scale.setScalar(.45); g.add(o);
    box(o, 9, .9, 7, std(0x9a958a, .9), 0, .45, 0);
    for (const x of [-3.2, -1.1, 1.1, 3.2]) for (const z of [-2, 2]) { const c = new T.Mesh(new T.CylinderGeometry(.2, .2, 3, 10), red); c.position.set(x, 2.4, z); o.add(c); }
    box(o, 7.4, .3, 5, redD, 0, 3.95, 0);
    const roofT = cTex(64, 64, (x, w, hh) => { x.fillStyle = '#7e2a1e'; x.fillRect(0, 0, w, hh); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(30,10,5,.4)'; x.fillRect(i * 16, 0, 3, hh); } }, [3, 2]);
    const roofM = new T.MeshStandardMaterial({ map: roofT, roughness: .8 });
    for (const [w, d, y, hh] of [[9.4, 6.6, 4.1, 1.5], [6, 4.4, 5.9, 1.3]]) {
      const r = new T.Mesh(new T.CylinderGeometry(.01, w / 2 * Math.SQRT2, hh, 4, 1), roofM); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, d / w); r.position.y = y + hh / 2; o.add(r);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const t = new T.Mesh(new T.ConeGeometry(.16, .9, 5), std(0x5e1d14, .8)); t.position.set(a * w / 2, y + .15, b * d / 2); t.rotation.set(b * .6, 0, -a * .6); o.add(t); }
    }
    box(o, 2.2, .8, .3, std(0xf2c94c, .6, .3), 0, 4.6, 3.35);
  }

  // ---- nhà Pháp vàng bên kia hồ ----
  {
    const facT = cTex(256, 256, (x, w, hh) => {
      x.fillStyle = '#efcd6e'; x.fillRect(0, 0, w, hh);
      x.fillStyle = '#f7ecd0'; x.fillRect(0, hh * .48, w, 10); x.fillRect(0, hh - 16, w, 16);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const a = 22 + c * 60, b = 30 + r * 120;
        x.fillStyle = '#f7ecd0'; x.fillRect(a - 5, b - 5, 40, 78);
        x.fillStyle = '#4f6a5a'; x.beginPath(); x.moveTo(a, b + 68); x.lineTo(a, b + 14); x.arc(a + 15, b + 14, 15, Math.PI, 0); x.lineTo(a + 30, b + 68); x.fill();
        x.fillStyle = '#2f4438'; x.fillRect(a + 14, b + 2, 2, 66);
      }
    }, [1, 1]);
    const fac = new T.MeshStandardMaterial({ map: facT, roughness: .85 }), wallY = std(0xe8c565, .85), roofR = std(0xb4533a, .8);
    const house = (x, z, w, hh, d, ry = 0) => {
      const o = new T.Group(); o.position.set(x, 0, z); o.rotation.y = ry; g.add(o);
      box(o, w, hh, d, wallY, 0, hh / 2, 0);
      const t = fac.clone(); t.map = facT.clone(); t.map.needsUpdate = true; t.map.repeat.set(w / 8, hh / 8);
      plane(o, w, hh, t, 0, hh / 2, d / 2 + .02);
      const r = new T.Mesh(new T.CylinderGeometry(.01, (w / 2 + .3) * Math.SQRT2, 2.6, 4, 1), roofR); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, (d / 2 + .3) / (w / 2 + .3)); r.position.y = hh + 1.3; o.add(r);
    };
    house(-26, -112, 12, 8, 6); house(-7, -116, 14, 9, 6); house(22, -112, 12, 7.5, 6); house(40, -110, 11, 8, 6); house(-44, -108, 11, 7, 6, .2); house(6, -124, 9, 6, 6);
    for (const x of [-36, -16, 3, 14, 31, 50]) leafyTree(g, x, -103, 1.6, (x / 7) | 0); for (const x of [-30, -10, 22, 40]) leafyTree(g, x, -96, 1.2, (x / 5) | 0);
  }

  // ---- cây đa, liễu rủ bên hồ, phượng đỏ bên phải ----
  const willow = (x, z, s = 1) => {
    const o = new T.Group(); o.position.set(x, 0, z); o.scale.setScalar(s); g.add(o);
    const tr = new T.Mesh(new T.CylinderGeometry(.25, .4, 4, 8), std(0x5d4128, 1)); tr.position.y = 2; o.add(tr);
    const lm = [0x8fc95a, 0x7ab84c, 0xa3d46a].map(c => std(c, 1));
    const top = new T.Mesh(new T.IcosahedronGeometry(1.9, 1), lm[1]); top.position.y = 4.7; top.scale.set(1.25, .55, 1.25); o.add(top);
    // cành liễu rủ: nhiều dải mảnh buông xuống quanh tán
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 1.1 + (i % 4) * .35, len = 2.2 + (i % 5) * .45;
      const d = new T.Mesh(new T.CylinderGeometry(.12, .05, len, 5), lm[i % 3]);
      d.position.set(Math.cos(a) * r, 4.5 - len / 2, Math.sin(a) * r); d.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12); o.add(d);
    }
  };
  const flame = (x, z, s = 1, i = 0) => {
    const t = leafyTree(g, x, z, s, i);
    const cols = [0xff6a2b, 0xf24d1f, 0xff8b3d, 0x5fb04a].map(c => std(c, 1));
    let k = 0; t.traverse(m => { if (m.isMesh && m.geometry.type === 'IcosahedronGeometry') m.material = cols[(k++) % 4]; });
  };
  // cây đa lớn che góc trái, liễu rủ bên hồ, phượng đỏ che góc phải (như ảnh mẫu)
  leafyTree(g, -11.3, -17.8, 2.3, 1); leafyTree(g, -14, -8, 1.8, 5); leafyTree(g, -(side + 9), 3, 1.6, 3);
  leafyTree(g, -9, -27, 1.1, 2); leafyTree(g, -17, -26, 1.3, 6);
  flame(10.5, -13, 2.1, 6); flame(12, -4, 1.7, 2); flame(11.2, -27, 1.3, 4); flame(side + 9, 5, 1.5, 3);

  // nắng sáng, trời xanh có mây (ảnh trời chung troi-ngay.jpg)
  return {
    g, skyImg: 'san/troi-ngay.jpg', sky: [[0, '#2f86e0'], [.44, '#a8d8f8'], [.52, '#f1f8ff'], [1, '#f1f8ff']],
    fog: [0xdcecf2, 120, 320], hemi: [0xffffff, 0x7fa07a, 1.15], sun: [0xfff1d8, 2.6, -6, 15, 8],
    ground: 0xd3cbb9, surr: 0x4caa58, court: 0x3b8fd8, kit: 0x5cbc62, exp: 1.04
  };
}
