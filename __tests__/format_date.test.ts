import {
  formatDateTileParts,
  formatDayMonthRange,
  formatShortDate,
  formatShortMonthYear,
  formatMonthYear,
  formatShortWeekdayDate,
  formatWeekdayDate,
  formatWeekdayDateRange,
  nextDueDate,
  toLocalDateString,
} from '@/utils/format_date';

describe('formatShortDate', () => {
  it('formats a typical date', () => {
    expect(formatShortDate('2025-11-09')).toBe('Nov 9');
  });
  it('formats January (boundary low)', () => {
    expect(formatShortDate('2025-01-01')).toBe('Jan 1');
  });
  it('formats December (boundary high)', () => {
    expect(formatShortDate('2025-12-31')).toBe('Dec 31');
  });
});

describe('formatWeekdayDate', () => {
  it('prints frame C1 hero caption date', () => {
    expect(formatWeekdayDate('2026-09-22')).toBe('Tue 22 Sep 2026');
  });
  it('prints a leap day', () => {
    expect(formatWeekdayDate('2028-02-29')).toBe('Tue 29 Feb 2028');
  });
  it('prints a month end', () => {
    expect(formatWeekdayDate('2026-09-30')).toBe('Wed 30 Sep 2026');
  });
  it('prints the first of a year with the day unpadded', () => {
    expect(formatWeekdayDate('2027-01-01')).toBe('Fri 1 Jan 2027');
  });
});

describe('formatShortWeekdayDate', () => {
  it('drops the year when the date falls in the year of today', () => {
    expect(formatShortWeekdayDate('2026-10-01', '2026-10-22')).toBe('Thu 1 Oct');
  });
  it('prints the year when the date falls in the year before today', () => {
    expect(formatShortWeekdayDate('2025-12-28', '2026-01-05')).toBe('Sun 28 Dec 2025');
  });
  it('prints the year when the date falls in the year after today', () => {
    expect(formatShortWeekdayDate('2027-01-01', '2026-12-20')).toBe('Fri 1 Jan 2027');
  });
  it('prints a leap day', () => {
    expect(formatShortWeekdayDate('2028-02-29', '2028-03-01')).toBe('Tue 29 Feb');
  });
  it('prints a month end that is today', () => {
    expect(formatShortWeekdayDate('2026-10-31', '2026-10-31')).toBe('Sat 31 Oct');
  });
  it('prints the weekday from the local calendar date', () => {
    expect(formatShortWeekdayDate('2026-04-24', '2026-10-22')).toBe('Fri 24 Apr');
  });
});

describe('formatMonthYear', () => {
  it('formats a typical date', () => {
    expect(formatMonthYear('2025-11-09')).toBe('November 2025');
  });
  it('formats January', () => {
    expect(formatMonthYear('2025-01-01')).toBe('January 2025');
  });
  it('formats December', () => {
    expect(formatMonthYear('2025-12-31')).toBe('December 2025');
  });
});

describe('formatShortMonthYear', () => {
  it('formats a typical month short', () => {
    expect(formatShortMonthYear('2026-11')).toBe('Nov 2026');
  });
  it('formats January', () => {
    expect(formatShortMonthYear('2026-01')).toBe('Jan 2026');
  });
  it('formats December', () => {
    expect(formatShortMonthYear('2025-12')).toBe('Dec 2025');
  });
});

describe('toLocalDateString', () => {
  it('zero-pads month and day', () => {
    expect(toLocalDateString(new Date(2025, 0, 1))).toBe('2025-01-01');
  });
  it('handles December 31', () => {
    expect(toLocalDateString(new Date(2025, 11, 31))).toBe('2025-12-31');
  });
  it('handles a typical mid-month date', () => {
    expect(toLocalDateString(new Date(2025, 10, 9))).toBe('2025-11-09');
  });
});

describe('nextDueDate', () => {
  it('rolls to next month when the due day has already passed', () => {
    expect(nextDueDate(5, new Date(2026, 4, 20))).toBe('Jun 5');
  });

  it('stays in the current month when the due day is still ahead', () => {
    expect(nextDueDate(20, new Date(2026, 4, 5))).toBe('May 20');
  });

  it('treats today as still due this month (boundary)', () => {
    expect(nextDueDate(15, new Date(2026, 4, 15))).toBe('May 15');
  });

  it('defaults "now" to the current date when omitted', () => {
    expect(nextDueDate(15)).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/);
  });
});

describe('formatDateTileParts', () => {
  it.each([
    ['2026-11-12', { month: 'NOV', day: '12' }],
    ['2026-01-05', { month: 'JAN', day: '5' }],
    ['2026-12-31', { month: 'DEC', day: '31' }],
    ['2028-02-29', { month: 'FEB', day: '29' }],
  ])('splits %s into the tile month and unpadded day', (dateStr, parts) => {
    expect(formatDateTileParts(dateStr)).toEqual(parts);
  });
});

describe('formatWeekdayDateRange (MA-331)', () => {
  it.each([
    ['2026-11-12', '2026-11-15', '2026-11-25', 'Thu 12 – Sun 15 Nov'],
    ['2026-11-29', '2026-12-01', '2026-11-25', 'Sun 29 Nov – Tue 1 Dec'],
    ['2026-12-30', '2027-01-02', '2026-12-31', 'Wed 30 Dec – Sat 2 Jan 2027'],
    ['2025-11-13', '2025-11-16', '2026-11-25', 'Thu 13 – Sun 16 Nov 2025'],
    ['2026-11-12', '2026-11-12', '2026-11-25', 'Thu 12 – Thu 12 Nov'],
    ['2028-02-28', '2028-03-01', '2028-02-28', 'Mon 28 Feb – Wed 1 Mar'],
  ])('reads %s to %s on %s as %s', (startDate, endDate, today, badge) => {
    expect(formatWeekdayDateRange(startDate, endDate, today)).toBe(badge);
  });
});

describe('formatDayMonthRange (MA-357)', () => {
  it.each([
    ['2026-11-16', '2026-11-22', '2026-11-14', '16 – 22 Nov'],
    ['2026-11-28', '2026-12-03', '2026-11-14', '28 Nov – 3 Dec'],
    ['2026-12-30', '2027-01-02', '2026-11-14', '30 Dec – 2 Jan 2027'],
    ['2026-11-12', '2026-11-12', '2026-11-14', '12 – 12 Nov'],
    ['2027-01-05', '2027-01-09', '2026-11-14', '5 – 9 Jan 2027'],
    ['2027-12-28', '2028-01-03', '2026-11-14', '28 Dec 2027 – 3 Jan 2028'],
    ['2028-02-29', '2028-03-31', '2028-02-28', '29 Feb – 31 Mar'],
  ])('reads %s to %s on %s as %s', (startDate, endDate, today, range) => {
    expect(formatDayMonthRange(startDate, endDate, today)).toBe(range);
  });
});
