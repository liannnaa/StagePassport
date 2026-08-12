package com.stagepassport.backend.service;

import com.stagepassport.backend.dto.performance.PerformanceRequest;
import com.stagepassport.backend.dto.performance.PerformanceResponse;
import com.stagepassport.backend.dto.performance.PerformanceUpdateRequest;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class SqlPerformanceService {

    private final JdbcTemplate jdbcTemplate;

    public SqlPerformanceService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<PerformanceResponse> findByUserId(String firebaseUid) {
        UUID userId = findUser(firebaseUid);

        if (userId == null) {
            return List.of();
        }

        return jdbcTemplate.query("""
            SELECT
                COALESCE(p.firestore_id, p.id::text) AS id,
                COALESCE(a.name, '') AS artist,
                COALESCE(p.billing, '') AS billing,
                COALESCE(v.city, s.city, '') AS city,
                COALESCE(p.raw_date, '') AS date,
                COALESCE(g.name, '') AS genre,
                COALESCE(s.show_id, '') AS show_id,
                COALESCE(s.show_name, '') AS show_name,
                COALESCE(sg.name, '') AS sub_genre,
                COALESCE(v.name, '') AS venue,
                ARRAY(
                    SELECT t.name
                    FROM performance_tags pt
                    JOIN tags t
                      ON t.id = pt.tag_id
                    WHERE pt.performance_id = p.id
                    ORDER BY t.name
                ) AS tags
            FROM performances p
            JOIN artists a
              ON a.id = p.artist_id
            JOIN shows s
              ON s.id = p.show_id
            LEFT JOIN venues v
              ON v.id = p.venue_id
            LEFT JOIN genres g
              ON g.id = p.genre_id
            LEFT JOIN genres sg
              ON sg.id = p.sub_genre_id
            WHERE p.user_id = ?
            ORDER BY p.date_sort_key DESC NULLS LAST,
                     p.raw_date DESC NULLS LAST,
                     p.created_at DESC
            """,
            this::mapPerformance,
            userId
        );
    }

    public List<PerformanceResponse> findByIds(
            String firebaseUid,
            List<String> performanceIds
    ) {
        if (performanceIds == null || performanceIds.isEmpty()) {
            return List.of();
        }

        UUID userId = findUser(firebaseUid);

        if (userId == null) {
            return List.of();
        }

        List<PerformanceResponse> performances = new ArrayList<>();

        for (String performanceId : performanceIds) {
            performances.addAll(jdbcTemplate.query("""
                SELECT
                    COALESCE(p.firestore_id, p.id::text) AS id,
                    COALESCE(a.name, '') AS artist,
                    COALESCE(p.billing, '') AS billing,
                    COALESCE(v.city, s.city, '') AS city,
                    COALESCE(p.raw_date, '') AS date,
                    COALESCE(g.name, '') AS genre,
                    COALESCE(s.show_id, '') AS show_id,
                    COALESCE(s.show_name, '') AS show_name,
                    COALESCE(sg.name, '') AS sub_genre,
                    COALESCE(v.name, '') AS venue,
                    ARRAY(
                        SELECT t.name
                        FROM performance_tags pt
                        JOIN tags t
                          ON t.id = pt.tag_id
                        WHERE pt.performance_id = p.id
                        ORDER BY t.name
                    ) AS tags
                FROM performances p
                JOIN artists a
                  ON a.id = p.artist_id
                JOIN shows s
                  ON s.id = p.show_id
                LEFT JOIN venues v
                  ON v.id = p.venue_id
                LEFT JOIN genres g
                  ON g.id = p.genre_id
                LEFT JOIN genres sg
                  ON sg.id = p.sub_genre_id
                WHERE p.user_id = ?
                AND COALESCE(p.firestore_id, p.id::text) = ?
                """,
                this::mapPerformance,
                userId,
                performanceId
            ));
        }

        return performances;
    }

    @Transactional
    public void createFromPerformance(String firebaseUid, PerformanceResponse performance) {
        UUID userId = ensureUser(firebaseUid);
        UUID existingPerformanceId = findPerformanceIdByFirestoreId(userId, performance.id());

        if (existingPerformanceId != null) {
            updatePerformance(firebaseUid, performance.id(), toPerformanceRequest(performance));
            return;
        }

        UUID artistId = ensureArtist(userId, performance.artist());
        UUID venueId = ensureVenue(userId, performance.venue(), performance.city());
        UUID showId = ensureShow(userId, performance.showName(), performance.showId(), venueId, performance.city(), performance.date());
        UUID genreId = ensureGenre(userId, performance.genre(), null);
        UUID subGenreId = ensureGenre(userId, performance.subGenre(), genreId);

        UUID performanceId = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO performances (
                id, firestore_id, user_id, artist_id, show_id, venue_id, genre_id, sub_genre_id,
                billing, raw_date, date_sort_key
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            performanceId,
            performance.id(),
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

        for (String tag : safeTags(performance.tags())) {
            UUID tagId = ensureTag(userId, tag);
            if (tagId == null) continue;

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

    @Transactional
    public void updatePerformance(
            String firebaseUid,
            String firestorePerformanceId,
            PerformanceRequest request
    ) {
        UUID userId = ensureUser(firebaseUid);
        UUID artistId = ensureArtist(userId, request.artist());
        UUID venueId = ensureVenue(userId, request.venue(), request.city());
        UUID showId = ensureShow(
                userId,
                request.showName(),
                request.showId(),
                venueId,
                request.city(),
                request.date()
        );
        UUID genreId = ensureGenre(userId, request.genre(), null);
        UUID subGenreId = ensureGenre(userId, request.subGenre(), genreId);

        UUID performanceId = findPerformanceIdByFirestoreId(userId, firestorePerformanceId);

        if (performanceId == null) {
            createFromPerformance(firebaseUid, new PerformanceResponse(
                    firestorePerformanceId,
                    request.artist(),
                    request.billing(),
                    request.city(),
                    request.date(),
                    request.genre(),
                    request.showId(),
                    request.showName(),
                    request.subGenre(),
                    request.tags() == null ? List.of() : request.tags(),
                    request.venue()
            ));
            return;
        }

        UUID oldArtistId = queryUuid("""
            SELECT artist_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        UUID oldVenueId = queryUuid("""
            SELECT venue_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        UUID oldShowId = queryUuid("""
            SELECT show_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        jdbcTemplate.update("""
            UPDATE performances
            SET artist_id = ?,
                show_id = ?,
                venue_id = ?,
                genre_id = ?,
                sub_genre_id = ?,
                billing = ?,
                raw_date = ?,
                date_sort_key = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            AND user_id = ?
            """,
            artistId,
            showId,
            venueId,
            genreId,
            subGenreId,
            request.billing(),
            request.date(),
            toSqlDate(request.date()),
            performanceId,
            userId
        );

        jdbcTemplate.update("""
            DELETE FROM performance_tags
            WHERE performance_id = ?
            """,
            performanceId
        );

        for (String tag : safeTags(request.tags())) {
            UUID tagId = ensureTag(userId, tag);
            if (tagId == null) continue;

            jdbcTemplate.update("""
                INSERT INTO performance_tags (performance_id, tag_id)
                VALUES (?, ?)
                ON CONFLICT DO NOTHING
                """,
                performanceId,
                tagId
            );
        }

        if (oldArtistId != null) {
            upsertArtistStats(userId, oldArtistId);
        }

        if (artistId != null) {
            upsertArtistStats(userId, artistId);
        }

        if (oldVenueId != null) {
            upsertVenueStats(userId, oldVenueId);
        }

        if (venueId != null) {
            upsertVenueStats(userId, venueId);
        }

        deleteOrphanArtist(userId, oldArtistId);
        deleteOrphanShow(userId, oldShowId);
        deleteOrphanVenue(userId, oldVenueId);
    }

    @Transactional
    public List<PerformanceResponse> updateManyPerformances(
            String firebaseUid,
            List<PerformanceUpdateRequest> updates
    ) {
        if (updates == null || updates.isEmpty()) {
            return List.of();
        }

        List<String> performanceIds = new ArrayList<>();

        for (PerformanceUpdateRequest update : updates) {
            updatePerformance(firebaseUid, update.id(), update.performance());
            performanceIds.add(update.id());
        }

        return findByIds(firebaseUid, performanceIds);
    }

    @Transactional
    public void deletePerformance(
            String firebaseUid,
            String firestorePerformanceId
    ) {
        UUID userId = ensureUser(firebaseUid);
        UUID performanceId = findPerformanceIdByFirestoreId(userId, firestorePerformanceId);

        if (performanceId == null) {
            return;
        }

        UUID artistId = queryUuid("""
            SELECT artist_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        UUID venueId = queryUuid("""
            SELECT venue_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        UUID showId = queryUuid("""
            SELECT show_id AS id
            FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        jdbcTemplate.update("""
            DELETE FROM performances
            WHERE id = ?
            AND user_id = ?
            """,
            performanceId,
            userId
        );

        if (artistId != null) {
            upsertArtistStats(userId, artistId);
        }

        if (venueId != null) {
            upsertVenueStats(userId, venueId);
        }

        deleteOrphanShow(userId, showId);
        deleteOrphanArtist(userId, artistId);
        deleteOrphanVenue(userId, venueId);
    }

    @Transactional
    public void deleteManyPerformances(
            String firebaseUid,
            List<String> firestorePerformanceIds
    ) {
        if (firestorePerformanceIds == null || firestorePerformanceIds.isEmpty()) {
            return;
        }

        for (String performanceId : firestorePerformanceIds) {
            deletePerformance(firebaseUid, performanceId);
        }
    }

    @Transactional
    public List<PerformanceResponse> updateGenresByArtist(
            String firebaseUid,
            String artistName,
            String genre,
            String subGenre
    ) {
        UUID userId = ensureUser(firebaseUid);
        String normalizedArtistName = normalize(artistName);

        if (normalizedArtistName.isBlank()) {
            return List.of();
        }

        UUID artistId = queryUuid("""
            SELECT id
            FROM artists
            WHERE user_id = ?
            AND normalized_name = ?
            """,
            userId,
            normalizedArtistName
        );

        if (artistId == null) {
            return List.of();
        }

        UUID genreId = ensureGenre(userId, genre, null);
        UUID subGenreId = ensureGenre(userId, subGenre, genreId);
        List<String> changedPerformanceIds = jdbcTemplate.query("""
            SELECT COALESCE(firestore_id, id::text) AS id
            FROM performances
            WHERE user_id = ?
            AND artist_id = ?
            AND (
                genre_id IS DISTINCT FROM ?::uuid
                OR sub_genre_id IS DISTINCT FROM ?::uuid
            )
            ORDER BY date_sort_key DESC NULLS LAST,
                     raw_date DESC NULLS LAST,
                     created_at DESC
            """,
            (rs, rowNum) -> rs.getString("id"),
            userId,
            artistId,
            genreId,
            subGenreId
        );

        jdbcTemplate.update("""
            UPDATE performances
            SET genre_id = ?,
                sub_genre_id = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ?
            AND artist_id = ?
            """,
            genreId,
            subGenreId,
            userId,
            artistId
        );

        return findByIds(firebaseUid, changedPerformanceIds);
    }

    private UUID ensureUser(String firebaseUid) {
        UUID existing = findUser(firebaseUid);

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

    private UUID findUser(String firebaseUid) {
        return queryUuid("""
            SELECT id FROM app_users WHERE firebase_uid = ?
            """, firebaseUid);
    }

    private UUID ensureArtist(UUID userId, String name) {
        String normalized = normalize(name);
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

        if (existing != null) {
            jdbcTemplate.update("""
                UPDATE genres
                SET name = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
                AND id = ?
                """,
                clean(name),
                userId,
                existing
            );

            return existing;
        }

        UUID id = UUID.randomUUID();

        jdbcTemplate.update("""
            INSERT INTO genres (id, user_id, name, normalized_name, parent_genre_id)
            VALUES (?, ?, ?, ?, ?)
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

    private PerformanceResponse mapPerformance(ResultSet rs, int rowNum) throws SQLException {
        return new PerformanceResponse(
                safeString(rs.getString("id")),
                safeString(rs.getString("artist")),
                safeString(rs.getString("billing")),
                safeString(rs.getString("city")),
                safeString(rs.getString("date")),
                safeString(rs.getString("genre")),
                safeString(rs.getString("show_id")),
                safeString(rs.getString("show_name")),
                safeString(rs.getString("sub_genre")),
                readTags(rs),
                safeString(rs.getString("venue"))
        );
    }

    private List<String> readTags(ResultSet rs) throws SQLException {
        java.sql.Array tagsArray = rs.getArray("tags");

        if (tagsArray == null) {
            return List.of();
        }

        Object value = tagsArray.getArray();

        if (value instanceof String[] tags) {
            return Arrays.asList(tags);
        }

        return List.of();
    }

    private String safeString(String value) {
        return value == null ? "" : value;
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

    private UUID findPerformanceIdByFirestoreId(UUID userId, String firestorePerformanceId) {
        return queryUuid("""
            SELECT id
            FROM performances
            WHERE user_id = ?
            AND firestore_id = ?
            """,
            userId,
            firestorePerformanceId
        );
    }

    private PerformanceRequest toPerformanceRequest(PerformanceResponse performance) {
        return new PerformanceRequest(
                performance.artist(),
                performance.venue(),
                performance.city(),
                performance.date(),
                performance.billing(),
                safeTags(performance.tags()),
                performance.genre(),
                performance.subGenre(),
                performance.showName(),
                performance.showId()
        );
    }

    private List<String> safeTags(List<String> tags) {
        if (tags == null) return List.of();

        return tags.stream()
                .filter(tag -> !isBlank(tag))
                .map(String::trim)
                .toList();
    }

    private void deleteOrphanArtist(UUID userId, UUID artistId) {
        if (artistId == null) return;

        Integer count = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND artist_id = ?
            """,
            Integer.class,
            userId,
            artistId
        );

        if (count != null && count == 0) {
            jdbcTemplate.update("""
                DELETE FROM user_artist_stats
                WHERE user_id = ?
                AND artist_id = ?
                """,
                userId,
                artistId
            );

            jdbcTemplate.update("""
                DELETE FROM artists
                WHERE user_id = ?
                AND id = ?
                """,
                userId,
                artistId
            );
        }
    }

    private void deleteOrphanVenue(UUID userId, UUID venueId) {
        if (venueId == null) return;

        Integer performanceCount = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND venue_id = ?
            """,
            Integer.class,
            userId,
            venueId
        );

        Integer showCount = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM shows
            WHERE user_id = ?
            AND venue_id = ?
            """,
            Integer.class,
            userId,
            venueId
        );

        if (
                performanceCount != null &&
                performanceCount == 0 &&
                showCount != null &&
                showCount == 0
        ) {
            jdbcTemplate.update("""
                DELETE FROM user_venue_stats
                WHERE user_id = ?
                AND venue_id = ?
                """,
                userId,
                venueId
            );

            jdbcTemplate.update("""
                DELETE FROM venues
                WHERE user_id = ?
                AND id = ?
                """,
                userId,
                venueId
            );
        }
    }

    private void deleteOrphanShow(UUID userId, UUID showId) {
        if (showId == null) return;

        Integer count = jdbcTemplate.queryForObject("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND show_id = ?
            """,
            Integer.class,
            userId,
            showId
        );

        if (count != null && count == 0) {
            jdbcTemplate.update("""
                DELETE FROM shows
                WHERE user_id = ?
                AND id = ?
                """,
                userId,
                showId
            );
        }
    }
}
