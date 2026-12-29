import { Performance } from '../types/performance';

function toFullYear(twoDigitYear: number): number {
    return twoDigitYear >= 70 ? 1900 + twoDigitYear : 2000 + twoDigitYear;
}

export function parseStoredDate(value: string): Date {
    const [month, day, year] = value.split('-').map(Number);

    return new Date(toFullYear(year), month - 1, day);
}

export function toDateSortKey(date: string): string {
    const trimmedDate = date.trim();

    // Handles MM-DD-YY or MM-DD-YYYY
    const dashedParts = trimmedDate.split('-');

    if (dashedParts.length === 3) {
        const [month, day, year] = dashedParts;
        const fullYear = year.length === 2 ? toFullYear(Number(year)) : year;

        return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    return trimmedDate;
}

export function findDateSortKeyFixes(
    performances: Performance[]
): { id: string; dateSortKey: string }[] {
    return performances
        .filter(({ date, dateSortKey }) => dateSortKey && dateSortKey !== toDateSortKey(date))
        .map(({ id, date }) => ({ id, dateSortKey: toDateSortKey(date) }));
}

export function formatStoredDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);

    return `${month}-${day}-${year}`;
}

export function compareStoredDatesDesc(a: string, b: string): number {
    return parseStoredDate(b).getTime() - parseStoredDate(a).getTime();
}

export function compareStoredDatesAsc(a: string, b: string): number {
    return parseStoredDate(a).getTime() - parseStoredDate(b).getTime();
}