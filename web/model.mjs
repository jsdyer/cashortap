export function hundred(values) {
  const total = values.reduce((s, n) => s + (n ?? 0), 0);
  if (!total) return [];
  const exact = values.map((n) => (100 * (n ?? 0)) / total);
  const counts = exact.map(Math.floor);
  const left = 100 - counts.reduce((s, n) => s + n, 0);
  const order = exact
    .map((n, i) => [i, n - counts[i]])
    .sort((a, b) => b[1] - a[1]);
  for (const [i] of order.slice(0, left)) counts[i]++;
  return counts.flatMap((count, i) => Array(count).fill(i));
}
