package com.stagepassport.backend.service;

import com.stagepassport.backend.dto.catalog.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class SqlCatalogService {

    private final JdbcTemplate jdbcTemplate;

    public SqlCatalogService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void createBilling(String firebaseUid, String name) {
        // Billing is currently stored directly on performances, not normalized.
        // No-op for now unless you add a billings table later.
    }

    @Transactional
    public void createTag(String firebaseUid, String name) {
        UUID userId = ensureUser(firebaseUid);
        ensureTag(userId, name);
    }

    @Transactional
    public void createGenre(String firebaseUid, String name) {
        UUID userId = ensureUser(firebaseUid);
        ensureGenre(userId, name, null);
    }

    @Transactional
    public void createVenue(String firebaseUid, VenueRequest request) {
        UUID userId = ensureUser(firebaseUid);
        ensureVenue(userId, request.venueName(), request.city());
    }

    @Transactional
    public void createSubGenre(String firebaseUid, SubGenreRequest request) {
        UUID userId = ensureUser(firebaseUid);

        UUID parentGenreId = findGenreByNormalizedName(
                userId,
                normalize(request.genreName())
        );

        if (parentGenreId == null && request.genreName() != null) {
            parentGenreId = ensureGenre(userId, request.genreName(), null);
        }

        ensureGenre(userId, request.name(), parentGenreId);
    }

    @Transactional
    public void syncCatalog(String firebaseUid, List<CatalogSyncRowRequest> rows) {
        if (rows == null || rows.isEmpty()) return;

        UUID userId = ensureUser(firebaseUid);

        for (CatalogSyncRowRequest row : rows) {
            if (!isBlank(row.venue()) && !isBlank(row.city())) {
                ensureVenue(userId, row.venue(), row.city());
            }

            UUID genreId = null;

            if (!isBlank(row.genre())) {
                genreId = ensureGenre(userId, row.genre(), null);
            }

            if (!isBlank(row.subGenre())) {
                ensureGenre(userId, row.subGenre(), genreId);
            }

            if (row.tags() != null) {
                for (String tag : row.tags()) {
                    ensureTag(userId, tag);
                }
            }

            // Billing remains no-op unless you create a billings table.
        }
    }

    @Transactional
    public void deleteTag(String firebaseUid, String normalizedName) {
        UUID userId = ensureUser(firebaseUid);

        UUID tagId = queryUuid("""
            SELECT id FROM tags
            WHERE user_id = ?
            AND normalized_name = ?
            """,
            userId,
            normalizedName
        );

        if (tagId == null) return;

        if (isReferenced("""
            SELECT COUNT(*)
            FROM performance_tags
            WHERE tag_id = ?
            """, tagId)) {
            return;
        }

        jdbcTemplate.update("""
            DELETE FROM tags
            WHERE user_id = ?
            AND id = ?
            """, userId, tagId);
    }

    @Transactional
    public void deleteGenre(String firebaseUid, String normalizedName) {
        UUID userId = ensureUser(firebaseUid);

        UUID genreId = findGenreByNormalizedName(userId, normalizedName);
        if (genreId == null) return;

        if (isReferenced("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND (
                genre_id = ?
                OR sub_genre_id = ?
                OR sub_genre_id IN (
                    SELECT id
                    FROM genres
                    WHERE user_id = ?
                    AND parent_genre_id = ?
                )
            )
            """,
            userId,
            genreId,
            genreId,
            userId,
            genreId
        )) {
            return;
        }

        jdbcTemplate.update("""
            DELETE FROM genres
            WHERE user_id = ?
            AND (id = ? OR parent_genre_id = ?)
            """,
            userId,
            genreId,
            genreId
        );
    }

    @Transactional
    public void deleteSubGenre(String firebaseUid, String id) {
        UUID userId = ensureUser(firebaseUid);
        String normalizedId = normalize(id);

        UUID subGenreId = queryUuid("""
            SELECT child.id AS id
            FROM genres child
            JOIN genres parent
              ON child.parent_genre_id = parent.id
            WHERE child.user_id = ?
            AND child.parent_genre_id IS NOT NULL
            AND (
                child.normalized_name = ?
                OR parent.normalized_name || '-' || child.normalized_name = ?
            )
            ORDER BY length(parent.normalized_name || '-' || child.normalized_name) DESC
            LIMIT 1
            """,
            userId,
            normalizedId,
            normalizedId
        );

        if (subGenreId == null) return;

        if (isReferenced("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND sub_genre_id = ?
            """,
            userId,
            subGenreId
        )) {
            return;
        }

        jdbcTemplate.update("""
            DELETE FROM genres
            WHERE user_id = ?
            AND id = ?
            """,
            userId,
            subGenreId
        );
    }

    @Transactional
    public void deleteVenue(String firebaseUid, String normalizedKey) {
        UUID userId = ensureUser(firebaseUid);

        UUID venueId = queryUuid("""
            SELECT id FROM venues
            WHERE user_id = ?
            AND normalized_key = ?
            """,
            userId,
            normalizedKey
        );

        if (venueId == null) return;

        if (isReferenced("""
            SELECT COUNT(*)
            FROM performances
            WHERE user_id = ?
            AND venue_id = ?
            """,
            userId,
            venueId
        ) || isReferenced("""
            SELECT COUNT(*)
            FROM shows
            WHERE user_id = ?
            AND venue_id = ?
            """,
            userId,
            venueId
        )) {
            return;
        }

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

    @Transactional
    public void deleteBilling(String firebaseUid, String normalizedName) {
        // Billing is stored directly on performances in SQL, so deleting a
        // Firestore billing catalog option should not alter performance history.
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

        UUID saved = queryUuid("""
            SELECT id FROM app_users WHERE firebase_uid = ?
            """, firebaseUid);

        return saved != null ? saved : id;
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
            SELECT id FROM venues
            WHERE user_id = ?
            AND normalized_key = ?
            """,
            userId,
            normalizedKey
        );
    }

    private UUID ensureGenre(UUID userId, String name, UUID parentGenreId) {
        if (isBlank(name)) return null;

        String normalized = normalize(name);

        UUID existing = findGenreByNormalizedNameAndParent(
                userId,
                normalized,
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

        return findGenreByNormalizedNameAndParent(userId, normalized, parentGenreId);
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
            SELECT id FROM tags
            WHERE user_id = ?
            AND normalized_name = ?
            """,
            userId,
            normalized
        );
    }

    private UUID findGenreByNormalizedName(UUID userId, String normalizedName) {
        return queryUuid("""
            SELECT id FROM genres
            WHERE user_id = ?
            AND normalized_name = ?
            ORDER BY parent_genre_id NULLS FIRST
            LIMIT 1
            """,
            userId,
            normalizedName
        );
    }

    private UUID findGenreByNormalizedNameAndParent(
            UUID userId,
            String normalizedName,
            UUID parentGenreId
    ) {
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
            normalizedName,
            parentGenreId,
            parentGenreId
        );
    }

    private UUID queryUuid(String sql, Object... args) {
        return jdbcTemplate.query(sql, rs -> rs.next()
                ? (UUID) rs.getObject("id")
                : null,
            args
        );
    }

    private boolean isReferenced(String sql, Object... args) {
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, args);
        return count != null && count > 0;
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
}
