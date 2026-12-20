import { formatRiel, formatUsd } from './format';

const ORDER_TYPE_LABEL = {
  takeaway: 'ខ្ចប់ (Takeaway)',
  dine_in: 'នៅហាង (Dine-in)',
  delivery: 'ដឹកជញ្ជូន (Delivery)',
};

export async function sendTelegramMessage(token, chatId, text) {
  const cleanToken = (token || '').trim();
  const cleanChatId = (chatId || '').trim();
  if (!cleanToken || !cleanChatId) return { ok: false, skipped: true };

  try {
    const res = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cleanChatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    return await res.json();
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function sendTelegramOrderNotification(order, settings) {
  const token = settings?.telegramBotToken;
  const chatId = settings?.telegramChatId;
  if (!token || !chatId) return { ok: false, skipped: true };

  const qNum = `#${String(order.queueNumber || 1).padStart(3, '0')}`;
  const typeText = ORDER_TYPE_LABEL[order.orderType] || 'ខ្ចប់';
  const tableText = order.tableLabel ? ` (${order.tableLabel})` : '';
  const payText =
    order.paymentMethod === 'khqr'
      ? 'KHQR / ស្កេន QR'
      : order.paymentMethod === 'split'
      ? `បង់បំបែក (${formatRiel(order.splitCashRiel)} + KHQR ${formatRiel(order.splitKhqrRiel)})`
      : 'សាច់ប្រាក់';

  const itemLines = order.items
    .map((entry) => {
      const opts = [
        entry.size ? `Size ${entry.size}` : '',
        entry.serving || '',
        entry.sweetness || '',
        entry.ice || '',
      ]
        .filter(Boolean)
        .join(' • ');
      const toppings =
        entry.toppings?.length > 0
          ? `\n   └ + ${entry.toppings.map((t) => t.name).join(', ')}`
          : '';
      const note = entry.note ? `\n   └ 📝 "${entry.note}"` : '';
      return `• <b>${entry.item.name}</b> x${entry.qty} — ${formatRiel(
        entry.unitPrice * entry.qty
      )}\n   <i>${opts}</i>${toppings}${note}`;
    })
    .join('\n');

  const lines = [
    `☕ <b>${settings.shopNameKh} — កុម្ម៉ង់ថ្មី ${qNum}</b>`,
    `🧾 វិក្កយបត្រ: <code>${order.orderNumber}</code>`,
    `📍 ប្រភេទ: ${typeText}${tableText} | 👤 ${order.staffName || 'Cashier'}`,
    order.customerPhone ? `📱 អតិថិជន: ${order.customerPhone}` : '',
    `──────────────────`,
    itemLines,
    `──────────────────`,
    order.discountAmount > 0 ? `🏷 បញ្ចុះតម្លៃ: -${formatRiel(order.discountAmount)}` : '',
    `💰 <b>សរុប: ${formatRiel(order.total)}</b> (${formatUsd(order.total, settings.exchangeRate)})`,
    `💳 ទូទាត់: ${payText}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendTelegramMessage(token, chatId, lines);
}
