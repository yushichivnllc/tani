/** Keep the original index so deleting a filtered entry removes the right record. */
export function filterDownloadHistory<T extends { name: string; epName?: string }>(downloads: T[], query: string): { item: T; index: number }[] {
  const normalized = query.trim().toLocaleLowerCase('vi-VN');
  return downloads.map((item, index) => ({ item, index })).filter(({ item }) => !normalized || `${item.name} ${item.epName || ''}`.toLocaleLowerCase('vi-VN').includes(normalized));
}
