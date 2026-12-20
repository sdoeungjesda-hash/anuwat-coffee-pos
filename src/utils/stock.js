// Auto-deduct ingredients per order (same rules as server/index.js).
const PER_CUP = {
  coffee: { 'ing-coffee': 18, 'ing-cond': 40 },
  matcha: { 'ing-matcha': 8, 'ing-milk': 120 },
  passion: { 'ing-passion': 60 },
  milktea: { 'ing-tea': 10 },
  pearl: { 'ing-tea': 10, 'ing-pearl': 40 },
  lemon: { 'ing-tea': 10 },
};

export function calcUsage(items = []) {
  const usage = {};
  const add = (id, n) => {
    usage[id] = (usage[id] || 0) + n;
  };
  for (const entry of items) {
    const qty = entry.qty || 1;
    add('ing-cup', qty);
    const rules = PER_CUP[entry.item?.categoryId] || {};
    for (const [id, per] of Object.entries(rules)) add(id, per * qty);
    if (
      entry.item?.categoryId !== 'pearl' &&
      Array.isArray(entry.toppings) &&
      entry.toppings.some((t) => t.id === 'pearl')
    ) {
      add('ing-pearl', 40 * qty);
    }
  }
  return usage;
}

// Returns { next, changed, lowNow } — lowNow = ingredients that just crossed min level.
export function applyUsage(ingredients, items) {
  const usage = calcUsage(items);
  const changed = [];
  const lowNow = [];
  const next = ingredients.map((ing) => {
    const used = usage[ing.id];
    if (!used) return ing;
    const stock = Math.max(0, Number(ing.stock) - used);
    const updated = { ...ing, stock };
    changed.push(updated);
    if (Number(ing.stock) > Number(ing.minStock) && stock <= Number(ing.minStock)) lowNow.push(updated);
    return updated;
  });
  return { next, changed, lowNow };
}
