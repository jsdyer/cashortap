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

// Convert entered dollars to whole cents, without floating-point multiplication.
export function price(text) {
  const s = text.trim().replace(",", ".");
  if (!s) return null;
  if (!/^(?:[0-9]+(?:\.[0-9]{0,2})?|\.[0-9]{1,2})$/.test(s)) return NaN;
  const [whole, part = ""] = s.split(".");
  const cents = Number(whole + part.padEnd(2,"0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : NaN;
}

export function basket(entries) {
  let cash = 0, spent = 0, bills = 0, missing = 0;
  for (const [,isCash,cents] of entries) {
    if (isCash) cash++;
    if (cents === null) missing++;
    else {
      if (!(Number.isSafeInteger(cents) && cents > 0)) throw new RangeError("Invalid price");
      spent += cents;
      if (isCash) bills += cents;
    }
  }
  if (!Number.isSafeInteger(spent)) throw new RangeError("Total too high");
  const count = entries.length;
  return {
    count, cash, missing,
    spent: missing ? null : spent,
    bills: missing ? null : bills,
    volume: count ? cash / count * 100 : null,
    value: !missing && spent ? bills / spent * 100 : null,
  };
}

export function difference(start, end) {
  return start == null || end == null ? null : Math.round((end - start) * 10) / 10;
}

export function pair(rows, a, b, methodIndex) {
  const find = (year, mode) => rows.find(r => r[0] === year && r[1] === mode);
  const metric = (title, key, mode="volume", dollars=false) => {
    const first = find(a,mode)[key], last = find(b,mode)[key];
    return {title, first, last, dollars, delta:difference(first,last)};
  };
  return [
    metric("Share of purchases", methodIndex + 2),
    metric("Share of dollars", methodIndex + 2,"value"),
    metric("People carrying cash",11),
    metric("Average cash on hand",12,"volume",true),
  ];
}

// Begin with the familiar opening question, then draw other years without replacement.
export function deck(years, first, random=Math.random) {
  const rest = years.filter(y => y !== first);
  for (let n=rest.length-1; n>0; n--) {
    const other = Math.floor(random() * (n+1));
    [rest[n], rest[other]] = [rest[other], rest[n]];
  }
  return [first,...rest];
}
