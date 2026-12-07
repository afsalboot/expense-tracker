/** Keeps the top N categories and folds the rest into "Other". */
export const foldCategories = (rows, max = 6) => {
  if (rows.length <= max) return rows.map((r) => ({ name: r.name, total: r.total, color: r.color }));
  const head = rows.slice(0, max - 1).map((r) => ({ name: r.name, total: r.total, color: r.color }));
  const rest = rows.slice(max - 1).reduce((s, r) => s + r.total, 0);
  return [...head, { name: "All other", total: rest, color: "#94a3b8" }];
};
