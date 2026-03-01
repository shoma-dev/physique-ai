// src/lib/utils/date.ts
// 日付ユーティリティ

/**
 * 大会日までの残り週数を計算
 */
export function calcWeeksRemaining(competitionDate: string): number {
  const comp = new Date(competitionDate);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((comp.getTime() - now.getTime()) / (7 * 24 * 60 * 60 * 1000)));
}

/**
 * 週次変化の平均を計算（最新から比較）
 * @param logs 古い順のログ配列
 */
export function calcAvgWeeklyChange(
  logs: Array<{ weight_kg: number }>
): number | null {
  if (logs.length < 2) return null;
  const oldest = logs[0].weight_kg;
  const newest = logs[logs.length - 1].weight_kg;
  return (newest - oldest) / (logs.length - 1);
}

/**
 * 大会日予測体重を計算
 */
export function calcProjectedWeight(
  currentWeight: number,
  avgWeeklyChange: number | null,
  weeksRemaining: number
): number | null {
  if (avgWeeklyChange === null) return null;
  return Math.round((currentWeight + avgWeeklyChange * weeksRemaining) * 10) / 10;
}

/**
 * YYYY-MM-DD を M月D日 に変換
 */
export function formatDateJa(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
