ALTER TABLE genres
DROP CONSTRAINT IF EXISTS genres_user_id_normalized_name_parent_genre_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS ux_genres_top_level
ON genres(user_id, normalized_name)
WHERE parent_genre_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_genres_subgenre
ON genres(user_id, normalized_name, parent_genre_id)
WHERE parent_genre_id IS NOT NULL;