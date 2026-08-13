CREATE OR REPLACE FUNCTION assert_stagepassport_owned_performance_refs()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM artists
        WHERE id = NEW.artist_id
        AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'artist_id does not belong to performance user_id';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM shows
        WHERE id = NEW.show_id
        AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'show_id does not belong to performance user_id';
    END IF;

    IF NEW.venue_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM venues
        WHERE id = NEW.venue_id
        AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'venue_id does not belong to performance user_id';
    END IF;

    IF NEW.genre_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM genres
        WHERE id = NEW.genre_id
        AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'genre_id does not belong to performance user_id';
    END IF;

    IF NEW.sub_genre_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM genres
        WHERE id = NEW.sub_genre_id
        AND user_id = NEW.user_id
    ) THEN
        RAISE EXCEPTION 'sub_genre_id does not belong to performance user_id';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_assert_owned_performance_refs
BEFORE INSERT OR UPDATE OF user_id, artist_id, show_id, venue_id, genre_id, sub_genre_id
ON performances
FOR EACH ROW
EXECUTE FUNCTION assert_stagepassport_owned_performance_refs();

CREATE OR REPLACE FUNCTION assert_stagepassport_owned_performance_tag()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM performances p
        JOIN tags t
          ON t.id = NEW.tag_id
         AND t.user_id = p.user_id
        WHERE p.id = NEW.performance_id
    ) THEN
        RAISE EXCEPTION 'tag_id does not belong to performance user_id';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_assert_owned_performance_tag
BEFORE INSERT OR UPDATE OF performance_id, tag_id
ON performance_tags
FOR EACH ROW
EXECUTE FUNCTION assert_stagepassport_owned_performance_tag();
