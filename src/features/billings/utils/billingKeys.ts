import { normalizeCatalogText } from '../../catalog/utils/catalogKeys';

export function buildBillingKey(name: string): string {
  return normalizeCatalogText(name);
}