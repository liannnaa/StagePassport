import { Performance } from '../types/performance';

type ShowFields = Pick<Performance, 'showName' | 'date' | 'venue' | 'city'>;

export function slugify(value: string): string {
    const text = value.normalize('NFKC').trim().toLowerCase();
    const slug = text
        .replace(/[^\p{L}\p{M}\p{N}\p{S}\s-]|\|/gu, '')
        .replace(/\s+/g, '-');

    // A name made only of punctuation, like "!!!", still has to identify its show.
    return slug || text;
}

export function buildShowKey(show: Pick<ShowFields, 'showName' | 'date'>): string {
    return `${slugify(show.showName)}|${show.date.trim()}`;
}

export function buildShowId(show: ShowFields): string {
    return `${buildShowKey(show)}|${slugify(show.venue)}|${slugify(show.city)}`;
}

function hasNoVenue(show: ShowFields): boolean {
    return !show.venue.trim() && !show.city.trim();
}

// A show with no venue joins the only concert that shares its name and date.
export function resolveShowIds(shows: ShowFields[]): string[] {
    const venueShowIds = new Map<string, Set<string>>();

    for (const show of shows) {
        if (hasNoVenue(show)) continue;

        const key = buildShowKey(show);
        const ids = venueShowIds.get(key) ?? new Set<string>();
        ids.add(buildShowId(show));
        venueShowIds.set(key, ids);
    }

    return shows.map((show) => {
        const matches = hasNoVenue(show) ? venueShowIds.get(buildShowKey(show)) : undefined;

        return matches?.size === 1 ? [...matches][0] : buildShowId(show);
    });
}

export function findShowIdFixes(
    performances: Performance[]
): Pick<Performance, 'id' | 'showId'>[] {
    const showIds = resolveShowIds(performances);

    return performances
        .map(({ id }, index) => ({ id, showId: showIds[index] }))
        .filter(({ showId }, index) => showId !== performances[index].showId);
}
