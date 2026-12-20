import { CatalogSyncRow } from '../types/performanceContextTypes';

import { syncCatalogOptions } from './catalogSyncService';

// The performances are already saved here. Throwing would show "Save failed", and a retry would add duplicates.
export async function syncCatalogAfterSave(
  userId: string,
  rows: CatalogSyncRow[]
): Promise<void> {
  try {
    await syncCatalogOptions(userId, rows);
  } catch (error) {
    console.warn('Catalog update failed after a save.', error);
  }
}
