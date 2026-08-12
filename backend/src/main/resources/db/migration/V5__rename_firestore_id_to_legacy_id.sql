ALTER TABLE performances
RENAME COLUMN firestore_id TO legacy_id;

ALTER INDEX IF EXISTS idx_performances_user_firestore_id
RENAME TO idx_performances_user_legacy_id;
