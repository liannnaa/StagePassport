import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

const USERS_COLLECTION = 'users';
const BATCH_WRITE_LIMIT = 450;

// Performances go first, so the catalog repair has nothing to rebuild from.
const USER_COLLECTIONS = [
  'performances',
  'venues',
  'genres',
  'subGenres',
  'billings',
  'tags',
];

export async function deleteUserData(userId: string): Promise<void> {
  for (const name of USER_COLLECTIONS) {
    const snapshot = await getDocs(
      collection(db, USERS_COLLECTION, userId, name)
    );

    for (let index = 0; index < snapshot.docs.length; index += BATCH_WRITE_LIMIT) {
      const batch = writeBatch(db);

      snapshot.docs
        .slice(index, index + BATCH_WRITE_LIMIT)
        .forEach((item) => batch.delete(item.ref));

      await batch.commit();
    }
  }
}
