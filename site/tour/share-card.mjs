// PIK! Giải đấu 2.0 · Đợt 4 (2.1): tạo ảnh chia sẻ kết quả / nhà vô địch (PNG 1080×1350 cho Zalo, Messenger).

const FMT_NAME = {
  ko: 'Loại trực tiếp',
  rr: 'Vòng tròn',
  gko: 'Bảng + loại',
  ph: 'Phân hạng đầy đủ',
};

export function buildShareModel(T, M, opts = {}) {
  if (!T || !M) return null;
  const pOf = s => (T.players || []).find(p => p.slot === s) || { slot: s, name: '?', ch: 'moon' };
  const champSlot = T.champ != null ? T.champ : M.champ;
  const champP = champSlot != null ? pOf(champSlot) : null;
  const fmt = FMT_NAME[T.cfg?.fmt] || 'Giải nhóm';
  const rules = `${T.cfg?.rules === 'fast' ? 'Nhanh' : 'Chuẩn'} ${T.cfg?.to || 11}`;
  const dateStr = T.updated ? new Date(T.updated).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

  const champMatches = champSlot != null ? (M.all || []).filter(m => m.res && (m.a === champSlot || m.b === champSlot)) : [];
  const champWins = champMatches.filter(m => (m.a === champSlot) === (m.res.sa > m.res.sb)).length;
  const champDiff = champMatches.reduce((s, m) => s + (m.a === champSlot ? m.res.sa - m.res.sb : m.res.sb - m.res.sa), 0);

  let podium = [];
  if (M.tables && M.tables[0] && M.tables[0].rows) {
    podium = M.tables[0].rows.slice(0, 3).map((r, i) => ({
      rank: i + 1,
      name: pOf(r.s).name,
      sub: `${r.w} thắng · HS ${r.pf - r.pa >= 0 ? '+' : ''}${r.pf - r.pa}`,
    }));
  } else if (M.ranks && M.ranks.length) {
    podium = M.ranks.slice(0, 3).map((s, i) => ({ rank: i + 1, name: pOf(s).name, sub: i === 0 ? 'Vô địch' : i === 1 ? 'Á quân' : 'Hạng 3' }));
  } else if (champP) {
    const fin = (M.all || []).find(m => m.res && (m.k === 'p2-0' || /Chung kết/i.test(m.stage || '')));
    const runner = fin ? pOf(fin.a === champSlot ? fin.b : fin.a) : null;
    podium = [{ rank: 1, name: champP.name, sub: 'Vô địch' }];
    if (runner) podium.push({ rank: 2, name: runner.name, sub: 'Á quân' });
  }

  const highlights = (M.all || [])
    .filter(m => m.res)
    .slice(-4)
    .map(m => `${m.stage ? m.stage + ': ' : ''}${pOf(m.a).name} ${m.res.sa}–${m.res.sb} ${pOf(m.b).name}`);

  return {
    code: T.code,
    title: T.name || 'Giải nhóm PIK!',
    subtitle: `${(T.players || []).length} tay vợt · ${fmt} · ${rules}${dateStr ? ' · ' + dateStr : ''}`,
    champName: champP ? champP.name : 'Chưa kết thúc',
    champCh: champP ? champP.ch : 'moon',
    champSub: champP ? `${champWins}/${champMatches.length} trận thắng · hiệu số ${champDiff >= 0 ? '+' : ''}${champDiff}` : '',
    cupBadge: opts.cupStreak >= 2 ? `Cúp truyền tay · giữ ${opts.cupStreak} lần liên tiếp` : (opts.seriesCount >= 2 ? `Cúp truyền tay · giải lần ${opts.seriesCount}` : ''),
    podium,
    highlights,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderShareCanvas(model, doc = globalThis.document) {
  const W = 1080, H = 1350;
  const cv = doc.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');

  // Nền đêm Sport B
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1936');
  bg.addColorStop(0.55, '#0e254c');
  bg.addColorStop(1, '#071124');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Hào quang vàng trên đỉnh
  const halo = c.createRadialGradient(W / 2, 340, 40, W / 2, 340, 420);
  halo.addColorStop(0, 'rgba(255,200,61,0.34)');
  halo.addColorStop(1, 'rgba(255,200,61,0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, W, 820);

  // Đầu thẻ
  c.textAlign = 'center';
  c.fillStyle = '#ffc83d';
  c.font = '800 italic 34px "Exo 2","Be Vietnam Pro",sans-serif';
  c.fillText('PIK! · GIẢI ĐẤU 2.0', W / 2, 92);

  c.fillStyle = '#f3f7ff';
  c.font = '800 italic 54px "Exo 2","Be Vietnam Pro",sans-serif';
  c.fillText(model.title.slice(0, 32), W / 2, 166);

  c.fillStyle = '#b4c8e2';
  c.font = '600 28px "Be Vietnam Pro",sans-serif';
  c.fillText(model.subtitle, W / 2, 218);

  // Khung nhà vô địch
  roundRect(c, 84, 270, W - 168, 360, 32);
  const cardG = c.createLinearGradient(0, 270, 0, 630);
  cardG.addColorStop(0, 'rgba(63,52,20,0.92)');
  cardG.addColorStop(1, 'rgba(21,44,77,0.95)');
  c.fillStyle = cardG;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(255,200,61,0.75)';
  c.stroke();

  c.fillStyle = '#ffc83d';
  c.font = '800 32px "Be Vietnam Pro",sans-serif';
  c.fillText('🏆  NHÀ VÔ ĐỊCH  🏆', W / 2, 344);

  c.fillStyle = '#c5ff3e';
  c.font = '800 italic 76px "Exo 2","Be Vietnam Pro",sans-serif';
  c.fillText(model.champName.slice(0, 18), W / 2, 456);

  c.fillStyle = '#f3f7ff';
  c.font = '700 30px "Be Vietnam Pro",sans-serif';
  c.fillText(model.champSub, W / 2, 520);

  if (model.cupBadge) {
    roundRect(c, 220, 552, W - 440, 52, 26);
    c.fillStyle = 'rgba(255,200,61,0.2)';
    c.fill();
    c.fillStyle = '#ffc83d';
    c.font = '800 26px "Be Vietnam Pro",sans-serif';
    c.fillText('★ ' + model.cupBadge, W / 2, 588);
  }

  // Bục thứ hạng / Tốp đầu
  let y = 682;
  if (model.podium.length) {
    roundRect(c, 84, y, W - 168, 250, 28);
    c.fillStyle = 'rgba(10,26,51,0.88)';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(156,192,232,0.28)';
    c.stroke();

    c.textAlign = 'left';
    c.fillStyle = '#ffc83d';
    c.font = '800 26px "Be Vietnam Pro",sans-serif';
    c.fillText('THỨ HẠNG CHUNG CUỘC', 124, y + 52);

    model.podium.forEach((p, idx) => {
      const ry = y + 106 + idx * 54;
      c.fillStyle = idx === 0 ? '#ffc83d' : '#7cc0ff';
      c.font = '800 italic 32px "Exo 2","Be Vietnam Pro",sans-serif';
      c.fillText('#' + p.rank, 124, ry);
      c.fillStyle = '#f3f7ff';
      c.font = '800 32px "Be Vietnam Pro",sans-serif';
      c.fillText(p.name.slice(0, 18), 196, ry);
      c.textAlign = 'right';
      c.fillStyle = '#b4c8e2';
      c.font = '600 26px "Be Vietnam Pro",sans-serif';
      c.fillText(p.sub, W - 124, ry);
      c.textAlign = 'left';
    });
    y += 280;
  }

  // Các trận tiêu biểu
  if (model.highlights.length) {
    roundRect(c, 84, y, W - 168, 260, 28);
    c.fillStyle = 'rgba(10,26,51,0.78)';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(156,192,232,0.22)';
    c.stroke();

    c.textAlign = 'left';
    c.fillStyle = '#7cc0ff';
    c.font = '800 25px "Be Vietnam Pro",sans-serif';
    c.fillText('KẾT QUẢ NỔI BẬT', 124, y + 48);

    model.highlights.slice(0, 4).forEach((line, idx) => {
      c.fillStyle = '#dce8fa';
      c.font = '600 26px "Be Vietnam Pro",sans-serif';
      c.fillText(line.slice(0, 46), 124, y + 98 + idx * 44);
    });
  }

  // Chân ảnh
  c.textAlign = 'center';
  c.fillStyle = '#8fa6c6';
  c.font = '700 26px "Be Vietnam Pro",sans-serif';
  c.fillText(`Mã giải ${model.code}  ·  pik-game.pages.dev`, W / 2, H - 56);
  return cv;
}

export async function shareTourCard(T, M, opts = {}) {
  const model = buildShareModel(T, M, opts);
  if (!model) return false;
  const cv = renderShareCanvas(model);
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
  if (!blob) return false;
  const filename = `pik-giai-${T.code || 'ket-qua'}.png`;
  const txt = `${model.title}: ${model.champName} vô địch! (${model.subtitle})`;
  if (typeof File === 'function' && navigator.canShare) {
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: model.title, text: txt });
      return 'shared';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
