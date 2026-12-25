const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function formatCompactAge(obsDt: string, now: Date = new Date()): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const obsDay = new Date(`${obsDt.slice(0, 10)}T00:00:00`);
  const days = Math.max(0, Math.round((today.getTime() - obsDay.getTime()) / DAY_MS));

  if (!obsDt.includes(" ")) return days === 0 ? "today" : `${days} d`;

  const diff = Math.max(0, now.getTime() - new Date(obsDt.replace(" ", "T")).getTime());
  if (diff < HOUR_MS) return `${Math.max(1, Math.floor(diff / 60000))} min`;
  if (diff < DAY_MS) return `${Math.floor(diff / HOUR_MS)} hr`;
  return `${days} d`;
}
