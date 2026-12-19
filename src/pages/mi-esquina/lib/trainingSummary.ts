export interface TrainingRow { session_date: string; duration_min: number | null }
export function localISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function currentWeek(now = new Date()): string[] {
  const monday = new Date(now); monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return localISO(d); });
}
/** Counts actual records through today. A strength day is one session, regardless of set count. */
export function trainingSummary(activity: TrainingRow[], strength: { session_date: string }[], now = new Date()) {
  const today = localISO(now), weekDates = currentWeek(now);
  const data: TrainingRow[] = [...activity, ...[...new Set(strength.map(s => s.session_date))].map(session_date => ({ session_date, duration_min: null }))]
    .filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s.session_date) && s.session_date <= today);
  const minutes = (rows: TrainingRow[]) => rows.reduce((n, s) => n + Math.max(0, Number(s.duration_min) || 0), 0);
  const week = data.filter(s => s.session_date >= weekDates[0] && s.session_date <= weekDates[6]);
  const previous = new Date(weekDates[0] + 'T12:00:00'); previous.setDate(previous.getDate() - 7);
  const lastWeek = data.filter(s => s.session_date >= localISO(previous) && s.session_date < weekDates[0]);
  const days = new Set(data.map(s => s.session_date));
  const todayLogged = days.has(today);
  const cursor = new Date(now); cursor.setHours(12, 0, 0, 0);
  if (!todayLogged) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localISO(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  const lastDate = [...days].sort().at(-1);
  const daysSinceActivity = lastDate ? Math.round((new Date(today + 'T12:00:00').getTime() - new Date(lastDate + 'T12:00:00').getTime()) / 86400000) : null;
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - 6 + i); const key = localISO(d);
    return { key, min: minutes(data.filter(s => s.session_date === key)), today: i === 6 };
  });
  const byDate = Object.fromEntries(weekDates.map(date => {
    const rows = week.filter(s => s.session_date === date);
    return [date, { sessions: rows.length, minutes: minutes(rows) }];
  }));
  return { total: data.length, week: week.length, weekMin: minutes(week), lastWeekMin: minutes(lastWeek), weekActiveDates: new Set(week.map(s => s.session_date)), todayLogged, streak, last7, daysSinceActivity, byDate };
}
