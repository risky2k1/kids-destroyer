/** Narrator line for the gap before an entry; null when there is nothing to say. */
export function autoLead(days: number): string | null {
  if (days <= 0) return null;
  if (days < 14) return `${days} ngày sau.`;
  if (days < 60) return `${Math.floor(days / 7)} tuần sau.`;
  if (days < 200) return `${Math.floor(days / 30)} tháng sau.`;
  return `${days} ngày không ghi gì. Chắc tại mải vui.`;
}
