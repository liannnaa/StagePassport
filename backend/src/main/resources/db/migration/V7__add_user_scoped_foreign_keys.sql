ALTER TABLE artists
ADD CONSTRAINT uq_artists_user_id_id UNIQUE (user_id, id);

ALTER TABLE venues
ADD CONSTRAINT uq_venues_user_id_id UNIQUE (user_id, id);

ALTER TABLE shows
ADD CONSTRAINT uq_shows_user_id_id UNIQUE (user_id, id);

ALTER TABLE genres
ADD CONSTRAINT uq_genres_user_id_id UNIQUE (user_id, id);

ALTER TABLE tags
ADD CONSTRAINT uq_tags_user_id_id UNIQUE (user_id, id);

ALTER TABLE performances
ADD CONSTRAINT uq_performances_user_id_id UNIQUE (user_id, id);

ALTER TABLE shows
ADD CONSTRAINT fk_shows_user_venue
FOREIGN KEY (user_id, venue_id)
REFERENCES venues(user_id, id);

ALTER TABLE genres
ADD CONSTRAINT fk_genres_user_parent_genre
FOREIGN KEY (user_id, parent_genre_id)
REFERENCES genres(user_id, id)
ON DELETE CASCADE;

ALTER TABLE performances
ADD CONSTRAINT fk_performances_user_artist
FOREIGN KEY (user_id, artist_id)
REFERENCES artists(user_id, id);

ALTER TABLE performances
ADD CONSTRAINT fk_performances_user_show
FOREIGN KEY (user_id, show_id)
REFERENCES shows(user_id, id)
ON DELETE CASCADE;

ALTER TABLE performances
ADD CONSTRAINT fk_performances_user_venue
FOREIGN KEY (user_id, venue_id)
REFERENCES venues(user_id, id);

ALTER TABLE performances
ADD CONSTRAINT fk_performances_user_genre
FOREIGN KEY (user_id, genre_id)
REFERENCES genres(user_id, id);

ALTER TABLE performances
ADD CONSTRAINT fk_performances_user_sub_genre
FOREIGN KEY (user_id, sub_genre_id)
REFERENCES genres(user_id, id);

ALTER TABLE performance_tags
ADD COLUMN user_id UUID;

UPDATE performance_tags pt
SET user_id = p.user_id
FROM performances p
WHERE p.id = pt.performance_id;

ALTER TABLE performance_tags
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE performance_tags
ADD CONSTRAINT fk_performance_tags_user_performance
FOREIGN KEY (user_id, performance_id)
REFERENCES performances(user_id, id)
ON DELETE CASCADE;

ALTER TABLE performance_tags
ADD CONSTRAINT fk_performance_tags_user_tag
FOREIGN KEY (user_id, tag_id)
REFERENCES tags(user_id, id)
ON DELETE CASCADE;

ALTER TABLE user_artist_stats
ADD CONSTRAINT fk_user_artist_stats_user_artist
FOREIGN KEY (user_id, artist_id)
REFERENCES artists(user_id, id)
ON DELETE CASCADE;

ALTER TABLE user_venue_stats
ADD CONSTRAINT fk_user_venue_stats_user_venue
FOREIGN KEY (user_id, venue_id)
REFERENCES venues(user_id, id)
ON DELETE CASCADE;

CREATE INDEX idx_performance_tags_user_tag
ON performance_tags(user_id, tag_id);
