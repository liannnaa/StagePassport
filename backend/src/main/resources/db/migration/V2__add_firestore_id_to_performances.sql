ALTER TABLE performances
ADD COLUMN firestore_id VARCHAR(128);

CREATE UNIQUE INDEX idx_performances_user_firestore_id
ON performances(user_id, firestore_id);