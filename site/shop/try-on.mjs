const characters = new Set(['moon', 'truu', 'lyn', 'su', 'ian', 'kens']);

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

// Mặt nạ của ảnh sảnh mã hóa vùng áo/quần/giày, độ phủ và độ sáng trong R/G/B.
export function createTryOn(image, character, name) {
  const key = characters.has(character) ? character : 'moon';
  const portrait = '../full/' + key + '.webp';
  const cache = new Map();
  let source;
  let request = 0;
  // Căn thân người vào giữa vì vợt nằm về bên trái trong ảnh sảnh.
  const offset = { moon: -15, truu: -17, ian: -16, su: -20, lyn: -15, kens: -17 };
  image.style.setProperty('--portrait-offset', offset[key] + '%');
  image.src = portrait;
  image.alt = (characters.has(character) && name ? name : 'Moon') + ' thử trang phục';

  return async function tryOn(palette) {
    const current = ++request;
    const id = palette.join(',');
    try {
      if (!cache.has(id)) {
        source ??= Promise.all([loadImage(portrait), loadImage('../full/' + key + '-m.png')]);
        const [art, mask] = await source;
        if (current !== request) return;

        const canvas = document.createElement('canvas');
        canvas.width = art.naturalWidth;
        canvas.height = art.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const { width, height } = canvas;
        ctx.drawImage(mask, 0, 0, width, height);
        const regions = ctx.getImageData(0, 0, width, height).data;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(art, 0, 0);
        const pixels = ctx.getImageData(0, 0, width, height);
        const colors = palette.map(color => color && [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)));
        for (let i = 0; i < pixels.data.length; i += 4) {
          const color = colors[Math.round(regions[i] / 85) - 1];
          const coverage = regions[i + 1] / 255;
          if (!color || !coverage) continue;
          const shade = (regions[i + 2] - 128) / 127 * .55;
          for (let channel = 0; channel < 3; channel++) {
            const base = color[channel];
            const shaded = base + shade * (shade < 0 ? base : 255 - base);
            pixels.data[i + channel] += coverage * (shaded - pixels.data[i + channel]);
          }
        }
        ctx.putImageData(pixels, 0, 0);
        cache.set(id, canvas.toDataURL('image/webp', .9));
      }
      image.src = cache.get(id);
    } catch {
      if (current === request) image.src = portrait;
      source = undefined;
    }
  };
}
