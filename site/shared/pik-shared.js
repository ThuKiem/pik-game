// TỆP DỰNG TỰ ĐỘNG từ packages/shared/src: đừng sửa tay. Sửa mã nguồn rồi chạy `npm run build`.
function hasWon(score, side, target) {
  return score[side] >= target && score[side] - score[1 - side] >= 2;
}
function isGamePoint(score, target) {
  return [0, 1].some((k) => score[k] >= target - 1 && score[k] > score[1 - k]);
}
function scorePoint(s, w, mate) {
  const score = [s.score[0], s.score[1]];
  let server = s.server;
  const d = s.doubles;
  let doubles = d ? { num: d.num, sv: d.sv, right: [d.right[0], d.right[1]] } : null;
  let kind;
  if (s.rules === "std" && w !== server && doubles && doubles.num === 1) {
    kind = "second-server";
    doubles = { num: 2, sv: mate(doubles.sv), right: doubles.right };
  } else if (s.rules === "std" && w !== server) {
    kind = "side-out";
    server = w;
    if (doubles) doubles = { num: 1, sv: doubles.right[w], right: doubles.right };
  } else {
    kind = "point";
    score[w]++;
    if (doubles) {
      const right = [doubles.right[0], doubles.right[1]];
      if (w === server) {
        right[w] = mate(right[w]);
        doubles = { num: doubles.num, sv: doubles.sv, right };
      } else {
        doubles = { num: 1, sv: score[w] % 2 === 0 ? right[w] : mate(right[w]), right };
      }
    }
    server = w;
  }
  const finished = hasWon(score, w, s.target);
  return { kind, winner: w, score, server, doubles, finished, gamePoint: !finished && isGamePoint(score, s.target) };
}
export {
  hasWon,
  isGamePoint,
  scorePoint
};
