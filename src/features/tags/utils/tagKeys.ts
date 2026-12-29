import { normalizeCatalogText } from '../../catalog/utils/catalogKeys';

export function buildTagKey(name: string): string {
  return normalizeCatalogText(name);
}