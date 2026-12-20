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
  const typeText = ORDER_TYPE_LABEL[order.orderType] || 'នៅហាង';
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

export async function sendTelegramExpenseNotification(expenseOrList, settings) {
  const token = settings?.telegramBotToken;
  const chatId = settings?.telegramChatId;
  if (!token || !chatId) return { ok: false, skipped: true };

  const list = Array.isArray(expenseOrList) ? expenseOrList : [expenseOrList];
  if (list.length === 0) return { ok: false, skipped: true };

  const first = list[0];
  const payText = first.paymentMethod === 'khqr' ? 'KHQR / ធនាគារ' : 'សាច់ប្រាក់';

  if (list.length === 1) {
    const lines = [
      `💸 <b>${settings.shopNameKh} — កត់ត្រាចំណាយទិញចូល</b>`,
      `📂 ប្រភេទ: ${first.category}`,
      `📝 មុខទំនិញ: <b>${first.title}</b>`,
      `💰 ទឹកប្រាក់: <b>-${formatRiel(first.amountRiel)}</b> (${formatUsd(
        first.amountRiel,
        settings.exchangeRate
      )})`,
      `💳 បង់តាម: ${payText}`,
      first.note ? `🗒 ចំណាំ: <i>${first.note}</i>` : '',
    ]
      .filter(Boolean)
      .join('\n');
    return sendTelegramMessage(token, chatId, lines);
  }

  const totalRiel = list.reduce((s, ex) => s + (Number(ex.amountRiel) || 0), 0);
  const itemLines = list
    .map(
      (ex, idx) =>
        `${idx + 1}. <b>${ex.title}</b> (${ex.category}) — -${formatRiel(ex.amountRiel)} (${formatUsd(
          ex.amountRiel,
          settings.exchangeRate
        )})`
    )
    .join('\n');

  const lines = [
    `💸 <b>${settings.shopNameKh} — កត់ត្រាចំណាយទិញចូល (${list.length} មុខ)</b>`,
    `──────────────────`,
    itemLines,
    `──────────────────`,
    `💰 <b>សរុបរួម: -${formatRiel(totalRiel)} (${formatUsd(totalRiel, settings.exchangeRate)})</b>`,
    `💳 បង់តាម: ${payText}`,
    first.note ? `🗒 ចំណាំ: <i>${first.note}</i>` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return sendTelegramMessage(token, chatId, lines);
}

export async function sendTelegramDailySummary(summary, settings) {
  const token = settings?.telegramBotToken;
  const chatId = settings?.telegramChatId;
  if (!token || !chatId) return { ok: false, skipped: true };

  const netProfit = summary.totalRevenue - summary.totalExpenses;
  const cashInHand = summary.cashSales - summary.cashExpenses;
  const lines = [
    `📊 <b>${settings.shopNameKh} — សង្ខេបបញ្ជី (${summary.periodLabel})</b>`,
    `──────────────────`,
    `🟢 <b>ចំណូលលក់សរុប:</b> ${formatRiel(summary.totalRevenue)} (${formatUsd(
      summary.totalRevenue,
      settings.exchangeRate
    )})`,
    `   • វិក្កយបត្រ: ${summary.orderCount} | កែវសរុប: ${summary.totalCups} កែវ`,
    `   • សាច់ប្រាក់: ${formatRiel(summary.cashSales)} | KHQR: ${formatRiel(summary.khqrSales)}`,
    `🔴 <b>ចំណាយទិញចូលសរុប:</b> -${formatRiel(summary.totalExpenses)} (${formatUsd(
      summary.totalExpenses,
      settings.exchangeRate
    )})`,
    `   • បង់សាច់ប្រាក់: ${formatRiel(summary.cashExpenses)} | KHQR: ${formatRiel(summary.khqrExpenses)}`,
    `──────────────────`,
    `🔵 <b>ចំណេញសុទ្ធ (Net Profit): ${formatRiel(netProfit)}</b> (${formatUsd(
      netProfit,
      settings.exchangeRate
    )})`,
    `💵 សាច់ប្រាក់សុទ្ធក្នុងដៃ: <b>${formatRiel(cashInHand)}</b>`,
  ].join('\n');

  return sendTelegramMessage(token, chatId, lines);
}

export async function sendTelegramLowStock(list, settings) {
  if (!list.length) return { ok: false, skipped: true };
  const lines = [
    `⚠️ <b>${settings.shopNameKh || 'Coffee+'} — ស្តុកជិតអស់</b>`,
    ...list.map((i) => `• ${i.name}: <b>${Math.round(i.stock)} ${i.unit}</b> (អប្បបរមា ${i.minStock})`),
  ].join('\n');
  return sendTelegramMessage(settings?.telegramBotToken, settings?.telegramChatId, lines);
}
