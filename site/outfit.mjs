// Mặt nạ RGB: chỉ số vùng × 85, độ phủ, độ sáng tương đối quanh 128.
// Đỏ = 20: vải khác màu, không tô ở đây (xem wholeShirt trong portrait-kit.mjs).
// Đỏ = 42: sọc trắng trên áo: lục = độ sáng của sọc, lam = phần trắng, còn lại là màu áo.
// Dùng cùng phép tô trên ảnh gốc cho sảnh, Tủ đồ và Cửa hàng.
export function tintPixels(pixels, mask, palette) {
  const colors = palette.map(hex => typeof hex === 'function' ? hex : hex && [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  for (let i = 0; i < pixels.length; i += 4) {
    const trim = mask[i] === 42;
    let color = colors[trim ? 0 : Math.round(mask[i] / 85) - 1];
    if (!color || !mask[i + 1] || !pixels[i + 3]) continue;
    if (typeof color === 'function') color = color(i >> 2);  // vải có họa tiết: màu theo từng điểm
    if (trim) {
      const white = mask[i + 2] / 255, light = Math.min(1, mask[i + 1] / 235);
      for (let c = 0; c < 3; c++) pixels[i + c] = white * mask[i + 1] + (1 - white) * color[c] * light;
      continue;
    }
    const coverage = mask[i + 1] / 255;
    const shade = (mask[i + 2] - 128) / 127;
    for (let c = 0; c < 3; c++) {
      // Giữ nét tối và nếp vải cả khi màu chọn gần đen hoặc trắng.
      const base = color[c];
      const shaded = base + shade * (shade < 0 ? base * .94 : 55 + (255 - base) * .56);
      pixels[i + c] += coverage * (Math.min(255, shaded) - pixels[i + c]);
    }
  }
}

export function paintOutfit(art, mask, palette) {

  const width = art.naturalWidth;
  const height = art.naturalHeight;
  if (mask.naturalWidth !== width || mask.naturalHeight !== height) return art.src;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(mask, 0, 0);
  const regions = ctx.getImageData(0, 0, width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(art, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height);
  tintPixels(pixels.data, regions.data, palette);
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png');
}
