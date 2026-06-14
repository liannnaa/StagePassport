package com.stagepassport.backend.service;

import com.stagepassport.backend.dto.performance.PerformanceResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class SqlPerformanceService {

    private final JdbcTemplate jdbcTemplate;

    public SqlPerformanceService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void createFromPerformance(String firebaseUid, PerformanceResponse performance) {
        UUID userId = ensureUser(firebaseUid);
        UUID artistId = ensureArtist(userId, performance.artist());
        UUID venueId = ensureVenue(userId, performance.venue(), performance.city());
        UUID showId = ensureShow(userId, performance.showName(), performance.showId(), venueId, performance.city(), performance.date());
        UUID genreId = ensureGenre(userId, performance.genre(), null);
        UUID subGenreId = ensureGenre(userId, performance.subGenre(), genreId);

        UUID performanceId = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO performances (
                id, user_id, artist_id, show_id, venue_id, genre_id, sub_genre_id,
                billing, raw_date, date_sort_key
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            performanceId,
            userId,
            artistId,
            showId,
            venueId,
            genreId,
            subGenreId,
            performance.billing(),
            performance.date(),
            toSqlDate(performance.date())
        );

        for (String tag : performance.tags()) {
            UUID tagId = ensureTag(userId, tag);

            jdbcTemplate.update("""
                INSERT INTO performance_tags (performance_id, tag_id)
                VALUES (?, ?)
                ON CONFLICT DO NOTHING
                """,
                performanceId,
                tagId
            );
        }

        upsertArtistStats(userId, artistId);
        upsertVenueStats(userId, venueId);
    }

    @Transactional
    public void createManyFromPerformances(
            String firebaseUid,
            List<PerformanceResponse> performances
    ) {
        for (PerformanceResponse performance : performances) {
            createFromPerformance(firebaseUid, performance);
        }
    }

    private UUID ensureUser(String firebaseUid) {
        UUID existing = queryUuid("""
            SELECT id FROM app_users WHERE firebase_uid = ?
            """, firebaseUid);

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO app_users (id, firebase_uid)
            VALUES (?, ?)
            ON CONFLICT (firebase_uid) DO NOTHING
            """,
            id,
            firebaseUid
        );

        UUID saved = queryUuid("SELECT id FROM app_users WHERE firebase_uid = ?", firebaseUid);
        return saved != null ? saved : id;
    }

    private UUID ensureArtist(UUID userId, String name) {
        String normalized = normalize(name);

        UUID existing = queryUuid("""
            SELECT id FROM artists WHERE user_id = ? AND normalized_name = ?
            """, userId, normalized);

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO artists (id, user_id, name, normalized_name)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, normalized_name) DO UPDATE
            SET name = EXCLUDED.name,
                updated_at = CURRENT_TIMESTAMP
            """,
            id,
            userId,
            clean(name),
            normalized
        );

        return queryUuid("""
            SELECT id FROM artists WHERE user_id = ? AND normalized_name = ?
            """, userId, normalized);
    }

    private UUID ensureVenue(UUID userId, String venueName, String city) {
        if (isBlank(venueName) && isBlank(city)) return null;

        String normalizedKey = normalize(venueName) + "-" + normalize(city);

        UUID existing = queryUuid("""
            SELECT id FROM venues WHERE user_id = ? AND normalized_key = ?
            """, userId, normalizedKey);

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO venues (id, user_id, name, city, normalized_key)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (user_id, normalized_key) DO UPDATE
            SET name = EXCLUDED.name,
                city = EXCLUDED.city,
                updated_at = CURRENT_TIMESTAMP
            """,
            id,
            userId,
            clean(venueName),
            clean(city),
            normalizedKey
        );

        return queryUuid("""
            SELECT id FROM venues WHERE user_id = ? AND normalized_key = ?
            """, userId, normalizedKey);
    }

    private UUID ensureShow(UUID userId, String showName, String externalShowId, UUID venueId, String city, String rawDate) {
        UUID existing = queryUuid("""
            SELECT id FROM shows WHERE user_id = ? AND show_id = ?
            """, userId, externalShowId);

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO shows (id, user_id, show_name, show_id, venue_id, city, show_date, raw_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (user_id, show_id) DO UPDATE
            SET show_name = EXCLUDED.show_name,
                venue_id = EXCLUDED.venue_id,
                city = EXCLUDED.city,
                show_date = EXCLUDED.show_date,
                raw_date = EXCLUDED.raw_date,
                updated_at = CURRENT_TIMESTAMP
            """,
            id,
            userId,
            clean(showName),
            externalShowId,
            venueId,
            clean(city),
            toSqlDate(rawDate),
            rawDate
        );

        return queryUuid("""
            SELECT id FROM shows WHERE user_id = ? AND show_id = ?
            """, userId, externalShowId);
    }

    private UUID ensureGenre(UUID userId, String name, UUID parentGenreId) {
        if (isBlank(name)) return null;

        String normalized = normalize(name);

        UUID existing = queryUuid("""
            SELECT id FROM genres
            WHERE user_id = ?
              AND normalized_name = ?
              AND (
                (?::uuid IS NULL AND parent_genre_id IS NULL)
                OR parent_genre_id = ?::uuid
              )
            """,
            userId,
            normalized,
            parentGenreId,
            parentGenreId
        );

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO genres (id, user_id, name, normalized_name, parent_genre_id)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (user_id, normalized_name, parent_genre_id) DO UPDATE
            SET name = EXCLUDED.name,
                updated_at = CURRENT_TIMESTAMP
            """,
            id,
            userId,
            clean(name),
            normalized,
            parentGenreId
        );

        return queryUuid("""
            SELECT id FROM genres
            WHERE user_id = ?
              AND normalized_name = ?
              AND (
                (?::uuid IS NULL AND parent_genre_id IS NULL)
                OR parent_genre_id = ?::uuid
              )
            """,
            userId,
            normalized,
            parentGenreId,
            parentGenreId
        );
    }

    private UUID ensureTag(UUID userId, String name) {
        if (isBlank(name)) return null;

        String normalized = normalize(name);

        UUID existing = queryUuid("""
            SELECT id FROM tags WHERE user_id = ? AND normalized_name = ?
            """, userId, normalized);

        if (existing != null) return existing;

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO tags (id, user_id, name, normalized_name)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, normalized_name) DO UPDATE
            SET name = EXCLUDED.name,
                updated_at = CURRENT_TIMESTAMP
            """,
            id,
            userId,
            clean(name),
            normalized
        );

        return queryUuid("""
            SELECT id FROM tags WHERE user_id = ? AND normalized_name = ?
            """, userId, normalized);
    }

    private void upsertArtistStats(UUID userId, UUID artistId) {
        jdbcTemplate.update("""
            INSERT INTO user_artist_stats (user_id, artist_id, performance_count, latest_performance_date)
            SELECT ?, ?, COUNT(*), MAX(date_sort_key)
            FROM performances
            WHERE user_id = ? AND artist_id = ?
            ON CONFLICT (user_id, artist_id) DO UPDATE
            SET performance_count = EXCLUDED.performance_count,
                latest_performance_date = EXCLUDED.latest_performance_date,
                updated_at = CURRENT_TIMESTAMP
            """,
            userId, artistId, userId, artistId
        );
    }

    private void upsertVenueStats(UUID userId, UUID venueId) {
        if (venueId == null) return;

        jdbcTemplate.update("""
            INSERT INTO user_venue_stats (user_id, venue_id, performance_count, latest_performance_date)
            SELECT ?, ?, COUNT(*), MAX(date_sort_key)
            FROM performances
            WHERE user_id = ? AND venue_id = ?
            ON CONFLICT (user_id, venue_id) DO UPDATE
            SET performance_count = EXCLUDED.performance_count,
                latest_performance_date = EXCLUDED.latest_performance_date,
                updated_at = CURRENT_TIMESTAMP
            """,
            userId, venueId, userId, venueId
        );
    }

    private UUID queryUuid(String sql, Object... args) {
        return jdbcTemplate.query(sql, rs -> rs.next()
                ? (UUID) rs.getObject("id")
                : null,
            args
        );
    }

    private String normalize(String value) {
        if (value == null) return "";

        return value.trim()
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private Date toSqlDate(String rawDate) {
        LocalDate parsed = parseDate(rawDate);
        return parsed == null ? null : Date.valueOf(parsed);
    }

    private LocalDate parseDate(String rawDate) {
        if (rawDate == null || rawDate.isBlank()) return null;

        String[] parts = rawDate.trim().split("-");

        if (parts.length != 3) return null;

        try {
            int month = Integer.parseInt(parts[0]);
            int day = Integer.parseInt(parts[1]);
            int year = Integer.parseInt(parts[2]);

            if (year < 100) year += 2000;

            return LocalDate.of(year, month, day);
        } catch (Exception e) {
            return null;
        }
    }
}