import { differenceInCalendarDays, formatDistanceToNowStrict } from "date-fns";

/** Spaced repetition intervals in days: 1, 3, 7, 14, 30, 60 */
export const INTERVALS_DAYS = [1, 3, 7, 14, 30, 60] as const;

/** Label for the interval a save will resurface at after N reviews. */
export function nextIntervalLabel(resurfaceCount: number): string {
  const idx = Math.min(resurfaceCount, INTERVALS_DAYS.length - 1);
  const days = INTERVALS_DAYS[idx];
  return days >= 30 ? `${days / 30} month${days === 30 ? "" : "s"}` : `${days} day${days === 1 ? "" : "s"}`;
}

export function savedAgo(isoDate: string): string {
  return formatDistanceToNowStrict(new Date(isoDate), { addSuffix: false });
}

/** "in 7 days" / "due now" style label for the detail screen. */
export function dueLabel(nextResurfaceAt: string): string {
  const diff = differenceInCalendarDays(new Date(nextResurfaceAt), new Date());
  if (diff <= 0) return "due for review today";
  if (diff === 1) return "back tomorrow";
  return `back in ${diff} days`;
}

export function isDue(save: { next_resurface_at: string }): boolean {
  return new Date(save.next_resurface_at).getTime() <= Date.now();
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
