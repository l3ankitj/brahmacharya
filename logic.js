// Date and streak rules. No DOM access, so it can be tested with Node.
// Dates are local calendar days written as "YYYY-MM-DD".

export function dayKey(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

// Day arithmetic in UTC, so daylight saving changes can't shift a result.
const toNumber = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

export const daysBetween = (from, to) => toNumber(to) - toNumber(from);

// A day counts once it is over. A slip day never counts.
export function streakStats(start, slips, today) {
  const offsets = [...new Set(slips)]
    .map((s) => daysBetween(start, s))
    .filter((n) => n >= 0 && n <= daysBetween(start, today))
    .sort((a, b) => a - b);
  const total = Math.max(0, daysBetween(start, today));
  let runStart = 0;
  let best = 0;
  for (const slip of offsets) {
    best = Math.max(best, slip - runStart);
    runStart = slip + 1;
  }
  const current = Math.max(0, total - runStart);
  best = Math.max(best, current);
  const clean = total - offsets.filter((n) => n < total).length;
  return { current, best, clean };
}
