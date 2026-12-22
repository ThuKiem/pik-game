// Khán giả dạng thẻ hình (21/12, anh Trung chọn "tranh xa, 3D gần"): mỗi người là một tấm hình cắt từ dải khán giả vẽ tay
// (nền xanh đã bỏ, xem scripts/cat-khan-gia-luoi.py), đứng thẳng trên bậc khán đài 3D và luôn xoay mặt về phía camera quanh trục đứng,
// nên nhìn góc nào cũng không méo. Thân trên nhún nhẹ liên tục và bật lên khi có điểm (cheer từ 0 tới 1), ghế giữ nguyên.
// Tất cả thẻ của một tấm atlas gộp thành một mesh, xoay và nhún trong shader nên rất nhẹ.
//
// atlas: { src, w, h, cells } với mỗi ô [x, y, w, h (điểm ảnh trong atlas), rộng m, cao m, neo] (neo: vị trí giữa ghế, tỉ lệ theo bề rộng)
// rows: [{ x, y, z0, z1, flip, start }]: một hàng ghế dọc trục z từ z0 (gần camera) tới z1 (xa), chân thẻ ở độ cao y;
//   flip lật ngang hình (khán đài bên phải nhìn sang trái), start: ô bắt đầu (các hàng khác nhau cho đỡ lặp).
// seat: độ cao mặt ghế so với chân hàng (m); ô có tỉ lệ mặt ghế (phần tử thứ 8) thì người ngồi đúng lên ghế.
// pull: kéo thẻ về phía camera (mét) để người luôn nằm trước ghế 3D mình ngồi; dx: dời thẻ ra phía sân (hàng trái +x).
// Trả về { mesh, update(t, cheer) }.
export function cardCrowd(T, g, atlas, rows, { scale = 1, gap = .92, skip = 0, pull = 0, dx = 0, seat = null } = {}) {
  const tex = new T.TextureLoader().load(atlas.src);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const ctr = [], crn = [], uv = [], ph = [], pos = [], idx = [];
  const C = atlas.cells, n = C.length;
  let q = 0, rnd = 7;
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  for (const r of rows) {
    const dir = Math.sign(r.z1 - r.z0);
    let k = r.start || 0, z = r.z0;
    while ((r.z1 - z) * dir > 0) {
      const [ax, ay, aw, ah, wm, hm, an, st] = C[k % n]; k++;
      const w = wm * scale, h = hm * scale, a = r.flip ? 1 - an : an;
      // có mặt ghế: đặt đáy đùi đúng lên mặt ghế (trẻ em thả chân lơ lửng); không có thì chân chạm sàn
      const y0 = seat != null && st != null ? r.y + seat - st * h : r.y;
      if (rand() >= skip) {
        const x0 = -a * w, x1 = (1 - a) * w;
        let u0 = ax / atlas.w, u1 = (ax + aw) / atlas.w; if (r.flip) [u0, u1] = [u1, u0];
        const v0 = 1 - (ay + ah) / atlas.h, v1 = 1 - ay / atlas.h, p = rand() * 6.283;
        for (const [cx, cy, uu, vv] of [[x0, 0, u0, v0], [x1, 0, u1, v0], [x1, h, u1, v1], [x0, h, u0, v1]]) {
          ctr.push(r.x + (r.flip ? -dx : dx), y0, z); crn.push(cx, cy, h); uv.push(uu, vv); ph.push(p); pos.push(r.x, y0 + cy, z);
        }
        idx.push(q, q + 1, q + 2, q, q + 2, q + 3); q += 4;
      }
      z += dir * wm * scale * gap;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('ctr', new T.Float32BufferAttribute(ctr, 3));
  geo.setAttribute('crn', new T.Float32BufferAttribute(crn, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('ph', new T.Float32BufferAttribute(ph, 1));
  geo.setIndex(idx);
  const U = { map: { value: tex }, uT: { value: 0 }, uCheer: { value: 0 }, uPull: { value: pull } };
  const mat = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      uniform float uT, uCheer, uPull; attribute vec3 ctr, crn; attribute float ph; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 wc = (modelMatrix * vec4(ctr, 1.0)).xyz, d = cameraPosition - wc; d.y = 0.0;
        vec3 rt = normalize(vec3(d.z, 0.0, -d.x) + vec3(1e-5, 0.0, 0.0));
        // thân trên (từ ghế trở lên) nhún, chân và ghế đứng yên
        float up = smoothstep(0.36, 0.62, crn.y / crn.z);
        float bob = sin(uT * 1.6 + ph) * 0.012 + uCheer * abs(sin(uT * 8.0 + ph)) * 0.13;
        vec3 p = wc + rt * crn.x + vec3(0.0, crn.y + bob * up, 0.0);
        // kéo cả thẻ về phía camera uPull mét rồi thu nhỏ đúng tỉ lệ: trên màn hình không đổi, nhưng thẻ nằm trước mặt ghế 3D của chính nó
        float D = length(wc - cameraPosition); p = cameraPosition + (p - cameraPosition) * max(0.05, (D - uPull) / D);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv);
        if (c.a < 0.5) discard;
        gl_FragColor = vec4(c.rgb, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.sway = { amp: 0, ph: 0 }; // đánh dấu "vật động" để bakeStatic không gộp
  g.add(mesh);
  return { mesh, update(t, cheer) { U.uT.value = t; U.uCheer.value = cheer; } };
}
