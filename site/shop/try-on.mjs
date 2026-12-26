import {paintOutfit} from '../outfit.mjs';
import {nha} from '../nhan-vat.mjs';

// Căn thân người vào giữa vì vợt nằm về bên trái trong ảnh sảnh.
const offset = { moon: -15, truu: -17, ian: -16, su: -20, lyn: -15, kens: -17, minh: -13, lan: -14, camille: -15, serene: -16, ren: -14, marcus: -12, luiza: -16, mrpick: -4 };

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
  const supported = Object.hasOwn(offset, character);
  const key = supported ? character : 'moon';
  const portrait = '../' + nha(key) + 'full/' + key + '.webp';
  const cache = new Map();
  let source;
  let request = 0;
  image.style.setProperty('--portrait-offset', offset[key] + '%');
  image.src = portrait;
  image.alt = (supported && name ? name : 'Moon') + ' thử trang phục';

  return async function tryOn(palette) {
    const current = ++request;
    const id = palette.join(',');
    try {
      if (!cache.has(id)) {
        source ??= Promise.all([loadImage(portrait), loadImage('../' + nha(key) + 'full/' + key + '-m.png')]);
        const [art, mask] = await source;
        if (current !== request) return;

        cache.set(id, paintOutfit(art, mask, palette));
      }
      image.src = cache.get(id);
    } catch {
      if (current === request) image.src = portrait;
      source = undefined;
    }
  };
}
