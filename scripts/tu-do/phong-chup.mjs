// Phòng chụp: chụp nhân vật đang mặc đồ trong trận thật từ góc tùy chọn, không đụng camera của game.
// Dùng một bộ vẽ riêng trên cùng cảnh Three.js, nên vật liệu và lưới đúng là thứ người chơi thấy.
export async function startMatch(page) {
  await page.evaluate(() => document.getElementById('bQuick').click());
  await page.waitForFunction(() => { const t = window.__pik.items.three(); return !document.getElementById('hud').hidden && document.getElementById('loading').hidden && t.P.C && t.P.holder.visible; }, null, { timeout: 60000 });
}
// views: [{ part: 'head'|'feet'|'pad'|'body', yaw: độ, dist }] → mảng ảnh PNG (data URL)
export function shoot(page, views, { w = 300, h = 300, who = 'P', rest = false } = {}) {
  return page.evaluate(async ({ views, w, h, who, rest }) => {
    const T = await import('three'), t = window.__pik.items.three(), A = t[who];
    let sc = A.holder; while (sc.parent) sc = sc.parent;
    const S = window.__studio ??= (() => { const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = T.SRGBColorSpace; return r; })();
    S.setSize(w, h, false); S.setClearColor(0xb9cfe4, 1);
    const cam = new T.PerspectiveCamera(30, w / h, .02, 60), out = [], hide = [];
    // chỉ giữ nhân vật và đèn
    for (const o of sc.children) if (o !== A.holder && !o.isLight && o.visible) { hide.push(o); o.visible = false; }
    const bg = sc.background; sc.background = null;
    if (rest) { const C = A.C; for (const b of C.order) b.quaternion.copy(b.userData.restQ); C.B.Hips.position.copy(C.hipsRest).applyMatrix4(C.hipsParentInv); } // vòng lặp của game tự đặt lại tư thế ở khung sau
    A.holder.updateMatrixWorld(true);
    const at = n => A.C.B[n].getWorldPosition(new T.Vector3()), H = A.H;
    for (const v of views) {
      const face=A.C.padG.userData.face, handle=face.parent.children.find(o=>o.isMesh);
      const c = v.part==='grip'?handle.getWorldPosition(new T.Vector3()):v.part === 'head' ? at('Head').add(new T.Vector3(0, H * .07, 0)) : v.part === 'feet' ? at('LeftFoot').add(at('RightFoot')).multiplyScalar(.5).setY(H * .05)
        : v.part === 'torso' ? at('Hips').add(new T.Vector3(0, H * .13, 0)) : A.C.B[v.part] ? at(v.part)
        : v.part === 'pad' ? A.C.padG.userData.face.getWorldPosition(new T.Vector3()) : A.holder.position.clone().setY(H * .52);
      if (v.dy) c.y += v.dy * H;
      const d = v.dist ?? ({ head: H * .85, feet: H * .8, pad: H * .75, body: H * 2.3, torso: H * 1.05 }[v.part] ?? H * .5);
      const a = (v.yaw || 0) * Math.PI / 180 + A.holder.rotation.y;
      cam.position.set(c.x + Math.sin(a) * d, c.y + (v.up ?? .12) * d, c.z + Math.cos(a) * d); if(v.part==='pad'||v.part==='grip'){
        const normal=new T.Vector3(0,0,1).applyQuaternion(face.getWorldQuaternion(new T.Quaternion()));
        if(normal.dot(c.clone().sub(A.holder.position))<0)normal.negate();
        cam.position.copy(c).addScaledVector(normal,d);
        cam.up.copy(face.getWorldPosition(new T.Vector3()).sub(handle.getWorldPosition(new T.Vector3())).normalize());
      }
      cam.lookAt(c); cam.updateMatrixWorld(true);cam.up.set(0,1,0);
      S.render(sc, cam); out.push(S.domElement.toDataURL('image/jpeg', .9));
    }
    for (const o of hide) o.visible = true; sc.background = bg;
    return out;
  }, { views, w, h, who, rest });
}
// ghép nhiều ảnh thành một bảng có nhãn
export async function sheet(browser, rows, file, { w = 200, h = 200, title = '' } = {}) {
  const cols = Math.max(...rows.map(r => r.shots.length)), page = await browser.newPage({ viewport: { width: cols * (w + 4) + 90, height: 400 } });
  await page.setContent(`<body style="margin:0;background:#fff;font:700 13px Arial"><div style="padding:4px">${title}</div>${rows.map(r => `<div style="display:flex;align-items:center;gap:4px;margin-bottom:4px"><div style="width:80px">${r.label}</div>${r.shots.map(s => `<img src="${s}" width="${w}" height="${h}">`).join('')}</div>`).join('')}`);
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  await page.screenshot({ path: file, fullPage: true }); await page.close();
}
