export function formatRiel(amount) {
  const rounded = Math.round(Number(amount) || 0);
  return `${rounded.toLocaleString('en-US')} ៛`;
}

export function formatUsd(rielAmount, exchangeRate = 4000) {
  const rate = Number(exchangeRate) || 4000;
  const usd = (Number(rielAmount) || 0) / rate;
  return `$${usd.toFixed(2)}`;
}

export function formatDateTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString('km-KH', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isSameDay(isoA, dateB = new Date()) {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
}

export function isSameMonth(isoA, dateB = new Date()) {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth()
  );
}

export function generateOrderNumber(orders) {
  const today = new Date();
  const ymd = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
  const todayCount = orders.filter((o) => isSameDay(o.createdAt, today)).length + 1;
  return `AC-${ymd}-${String(todayCount).padStart(3, '0')}`;
}
