import { Day, DAYS } from '../pages/SiteHooPage';

/** Current day and minutes-since-midnight in the site's timezone (Adrian MI = US/Eastern). */
export function siteNow(timeZone: string): { day: Day; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const day = get('weekday') as Day;
  if (!DAYS.includes(day)) throw new Error(`Unexpected weekday ${day}`);
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

/** 870 -> "02:30 PM" (rounded down to the 15-minute picker step). */
export function toPickerTime(minutes: number): string {
  const m = Math.max(0, Math.min(23 * 60 + 45, Math.floor(minutes / 15) * 15));
  const h24 = Math.floor(m / 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/**
 * Hours for today that put "now" inside or outside the window, with at least 1 hour of margin
 * so the 5-minute player poll and clock drift don't matter.
 */
export function windowFor(state: 'inside' | 'outside', now: number): { open: string; close: string } {
  if (now < 75 || now > 23 * 60 + 30) {
    throw new Error('Too close to midnight for a same-day window; run between 01:15 and 23:30 site time.');
  }
  if (state === 'inside') return { open: toPickerTime(now - 60), close: toPickerTime(now + 60) };
  return now >= 3 * 60
    ? { open: toPickerTime(0), close: toPickerTime(now - 120) }
    : { open: toPickerTime(now + 120), close: toPickerTime(23 * 60 + 45) };
}
