import { MONTHS_SHORT, WEEKDAYS_SHORT } from '@/utils/year_month';

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function formatShortDate(dateStr: string): string {
  const [, month, day] = dateStr.split('-').map(Number);
  return `${MONTHS_SHORT[month - 1]} ${day}`;
}

export interface DateTileParts {
  month: string;
  day: string;
}

/** `{ month: 'NOV', day: '12' }` for a start-date tile, the day unpadded. */
export function formatDateTileParts(dateStr: string): DateTileParts {
  const [, month, day] = dateStr.split('-').map(Number);
  return { month: MONTHS_SHORT[month - 1].toUpperCase(), day: String(day) };
}

/** `Tue 22 Sep 2026`: the weekday of the local calendar date, the day unpadded. */
export function formatWeekdayDate(dateStr: string): string {
  const [y, month, day] = dateStr.split('-').map(Number);
  const weekday = WEEKDAYS_SHORT[new Date(y, month - 1, day).getDay()];
  return `${weekday} ${day} ${MONTHS_SHORT[month - 1]} ${y}`;
}

/** `Thu 1 Oct` in the year of `today`, a local `YYYY-MM-DD`; in another year, with its year. */
export function formatShortWeekdayDate(dateStr: string, today: string): string {
  const [y, month, day] = dateStr.split('-').map(Number);
  if (y !== Number(today.slice(0, 4))) return formatWeekdayDate(dateStr);
  const weekday = WEEKDAYS_SHORT[new Date(y, month - 1, day).getDay()];
  return `${weekday} ${day} ${MONTHS_SHORT[month - 1]}`;
}

function weekdayOf(year: number, month: number, day: number): string {
  return WEEKDAYS_SHORT[new Date(year, month - 1, day).getDay()];
}

function formatDayRange(
  startDate: string,
  endDate: string,
  today: string,
  dayText: (year: number, month: number, day: number) => string,
): string {
  const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
  const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
  const monthText = (year: number, month: number) =>
    year === Number(today.slice(0, 4))
      ? ` ${MONTHS_SHORT[month - 1]}`
      : ` ${MONTHS_SHORT[month - 1]} ${year}`;
  const sharesMonth = startYear === endYear && startMonth === endMonth;
  const start = `${dayText(startYear, startMonth, startDay)}${sharesMonth ? '' : monthText(startYear, startMonth)}`;
  return `${start} – ${dayText(endYear, endMonth, endDay)}${monthText(endYear, endMonth)}`;
}

/** `Thu 12 – Sun 15 Nov`: the month once when both dates share it, a year outside `today`'s on its date. */
export function formatWeekdayDateRange(startDate: string, endDate: string, today: string): string {
  return formatDayRange(
    startDate,
    endDate,
    today,
    (year, month, day) => `${weekdayOf(year, month, day)} ${day}`,
  );
}

/** `16 – 22 Nov`: `formatWeekdayDateRange` without the weekdays. */
export function formatDayMonthRange(startDate: string, endDate: string, today: string): string {
  return formatDayRange(startDate, endDate, today, (_year, _month, day) => String(day));
}

export function formatMonthYear(dateStr: string): string {
  const [y, month] = dateStr.split('-').map(Number);
  return `${MONTHS_LONG[month - 1]} ${y}`;
}

export function formatShortMonthYear(yearMonth: string): string {
  const [y, month] = yearMonth.split('-').map(Number);
  return `${MONTHS_SHORT[month - 1]} ${y}`;
}

export function toLocalDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Statement due date as "MMM d", rolled into next month once `dueDay` has passed. */
export function nextDueDate(dueDay: number, now: Date = new Date()): string {
  const thisMonthDue = new Date(now.getFullYear(), now.getMonth(), dueDay);
  const target =
    thisMonthDue.getDate() < now.getDate() || thisMonthDue.getMonth() < now.getMonth()
      ? new Date(now.getFullYear(), now.getMonth() + 1, dueDay)
      : thisMonthDue;
  return target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
