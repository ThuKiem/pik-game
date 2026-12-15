// Trạng thái phòng đồng bộ cho máy khách (Colyseus schema), khoảng 15 lần mỗi giây.
// Chỉ gồm những gì cần hiện liên tục: giai đoạn, tỷ số, bên giao, người chơi và vị trí.
// Bóng không nằm ở đây: mỗi cú đánh là một sự kiện launch, máy khách tự mô phỏng đường bay từ đó.
import { schema, t, type SchemaType } from '@colyseus/schema';

export const PlayerState = schema({
  side: t.number(),
  name: t.string(),
  connected: t.boolean(),
  isBot: t.boolean(),
  x: t.number(),
  z: t.number(),
}, 'PikPlayer');
export type PlayerState = SchemaType<typeof PlayerState>;

export const MatchState = schema({
  /** waiting, countdown, serve, rally, point, paused, ended */
  phase: t.string(),
  rules: t.string(),
  target: t.number(),
  score0: t.number(),
  score1: t.number(),
  server: t.number(),
  /** -1 khi chưa hết trận. */
  winner: t.number(),
  reason: t.string(),
  /** Giờ trọng tài (giây) lúc gửi bản cập nhật này. */
  now: t.number(),
  serveDeadline: t.number(),
  players: t.map(PlayerState),
}, 'PikMatch');
export type MatchState = SchemaType<typeof MatchState>;
