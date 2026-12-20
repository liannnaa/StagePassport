import { Performance } from '../../features/performances/types/performance';
import {
  parseStoredDate,
  formatStoredDate,
  compareStoredDatesAsc,
  compareStoredDatesDesc,
  findDateSortKeyFixes,
  toDateSortKey,
} from '../../features/performances/utils/dates';

describe('dates utils', () => {
  it('parses a stored date into a Date object', () => {
    const result = parseStoredDate('04-21-26');

    expect(result).toBeInstanceOf(Date);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(3);
    expect(result.getDate()).toBe(21);
  });

  it('formats a Date into stored format', () => {
    expect(formatStoredDate(new Date(2026, 3, 21))).toBe('04-21-26');
  });

  it('sorts descending by stored date', () => {
    expect(compareStoredDatesDesc('04-20-26', '04-21-26')).toBeGreaterThan(0);
    expect(compareStoredDatesDesc('04-21-26', '04-20-26')).toBeLessThan(0);
  });

  it('sorts ascending by stored date', () => {
    expect(compareStoredDatesAsc('04-20-26', '04-21-26')).toBeLessThan(0);
    expect(compareStoredDatesAsc('04-21-26', '04-20-26')).toBeGreaterThan(0);
  });

  it('handles 1900s year parsing correctly for values >= 70', () => {
    const result = parseStoredDate('04-21-70');
    expect(result.getFullYear()).toBe(1970);
  });

  it.each([
    ['04-21-70', '1970-04-21'],
    ['12-31-99', '1999-12-31'],
    ['01-01-00', '2000-01-01'],
    ['04-21-69', '2069-04-21'],
  ])('gives the sort key for %s the right century', (date, expected) => {
    expect(toDateSortKey(date)).toBe(expected);
  });

  it('keeps four-digit years and dates without dashes', () => {
    expect(toDateSortKey('4-7-1998')).toBe('1998-04-07');
    expect(toDateSortKey('1998/04/17')).toBe('1998/04/17');
  });

  it('lists only the performances with a wrong sort key', () => {
    const performance = { date: '04-17-98' } as Performance;

    expect(
      findDateSortKeyFixes([
        { ...performance, id: 'wrong', dateSortKey: '2098-04-17' },
        { ...performance, id: 'correct', dateSortKey: '1998-04-17' },
        { ...performance, id: 'missing' },
      ])
    ).toEqual([{ id: 'wrong', dateSortKey: '1998-04-17' }]);
  });
});