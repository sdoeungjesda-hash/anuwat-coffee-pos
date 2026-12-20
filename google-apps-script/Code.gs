/**
 * អនុវត្តន៍ កាហ្វេ (AKNUWAT COFFEE) — Standardized Google Sheets POS Backend v2
 *
 * របៀប Update លើ Google Sheet ដែលមានស្រាប់ (រក្សា URL ដដែល):
 * 1. បើក Google Sheet -> Extensions -> Apps Script
 * 2. លុបកូដចាស់ទាំងអស់ ហើយ Paste កូដថ្មីនេះចូល រួច Save
 * 3. ចុច Deploy -> Manage deployments -> រូបខ្មៅដៃ (Edit) -> Version: "New version" -> Deploy
 */

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F3EBE1');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i];
    });
    return obj;
  });
}

function jsonOut(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const menuSheet = getOrCreateSheet(ss, 'Menu', [
    'id', 'categoryId', 'name', 'price', 'image', 'available'
  ]);
  const ordersSheet = getOrCreateSheet(ss, 'Orders', [
    'id', 'orderNumber', 'queueNumber', 'orderType', 'tableLabel',
    'staffName', 'itemsJson', 'subtotal', 'discountAmount', 'discountLabel',
    'total', 'paymentMethod', 'cashReceivedRiel', 'changeRiel', 'status',
    'shiftId', 'createdAt'
  ]);
  const orderItemsSheet = getOrCreateSheet(ss, 'Order_Items', [
    'orderId', 'orderNumber', 'date', 'itemId', 'itemName', 'categoryId',
    'size', 'serving', 'sweetness', 'toppings', 'qty', 'unitPrice', 'lineTotal'
  ]);
  const expensesSheet = getOrCreateSheet(ss, 'Expenses', [
    'id', 'date', 'category', 'title', 'amountRiel', 'paymentMethod',
    'note', 'staffName', 'createdAt'
  ]);
  const ingSheet = getOrCreateSheet(ss, 'Ingredients', [
    'id', 'name', 'unit', 'stock', 'minStock'
  ]);
  const shiftsSheet = getOrCreateSheet(ss, 'Shifts', [
    'id', 'staffName', 'openingCash', 'closingCash', 'status', 'note', 'openedAt', 'closedAt'
  ]);
  const staffSheet = getOrCreateSheet(ss, 'Staff', [
    'pin', 'name', 'role', 'active'
  ]);
  const settingsSheet = getOrCreateSheet(ss, 'Settings', ['key', 'value']);

  if (ingSheet.getLastRow() <= 1) {
    const defaults = [
      ['ing-cup', 'កែវប្លាស្ទិក + គម្រប + ទុយោ', 'កែវ', 300, 50],
      ['ing-coffee', 'គ្រាប់កាហ្វេ (Coffee Beans)', 'g', 5000, 1000],
      ['ing-milk', 'ទឹកដោះគោស្រស់ (Fresh Milk)', 'ml', 12000, 2000],
      ['ing-cond', 'ទឹកដោះគោខាប់ (Condensed Milk)', 'g', 6000, 1000],
      ['ing-tea', 'ស្លឹកតែក្រហម / បៃតង', 'g', 3000, 500],
      ['ing-matcha', 'ម្សៅម៉ាឆា (Matcha Powder)', 'g', 1500, 300],
      ['ing-pearl', 'គុជខ្មៅ (Tapioca Pearls)', 'g', 4000, 800],
      ['ing-passion', 'ទឹកផាសិនស្រស់ (Passion Fruit)', 'ml', 5000, 1000],
    ];
    defaults.forEach((r) => ingSheet.appendRow(r));
  }

  if (staffSheet.getLastRow() <= 1) {
    staffSheet.appendRow(['1111', 'អ្នកគិតលុយ (Cashier)', 'cashier', true]);
    staffSheet.appendRow(['2222', 'អ្នកឆុង (Barista)', 'barista', true]);
    staffSheet.appendRow(['9999', 'ម្ចាស់ហាង (Manager)', 'manager', true]);
  }

  return {
    menuSheet,
    ordersSheet,
    orderItemsSheet,
    expensesSheet,
    ingSheet,
    shiftsSheet,
    staffSheet,
    settingsSheet,
  };
}

function getOrdersList(ordersSheet) {
  return sheetToObjects(ordersSheet)
    .map((o) => ({
      ...o,
      queueNumber: Number(o.queueNumber) || 1,
      subtotal: Number(o.subtotal) || 0,
      discountAmount: Number(o.discountAmount) || 0,
      total: Number(o.total) || 0,
      cashReceivedRiel: Number(o.cashReceivedRiel) || 0,
      changeRiel: Number(o.changeRiel) || 0,
      items: o.itemsJson ? JSON.parse(o.itemsJson) : [],
    }))
    .reverse()
    .slice(0, 300);
}

function getExpensesList(expensesSheet) {
  return sheetToObjects(expensesSheet)
    .map((ex) => ({
      ...ex,
      amountRiel: Number(ex.amountRiel) || 0,
    }))
    .reverse()
    .slice(0, 300);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'bootstrap';
  const {
    menuSheet,
    ordersSheet,
    expensesSheet,
    ingSheet,
    shiftsSheet,
    settingsSheet,
  } = initSheets();

  if (action === 'orders') {
    return jsonOut(getOrdersList(ordersSheet));
  }

  if (action === 'expenses') {
    return jsonOut(getExpensesList(expensesSheet));
  }

  const menuItems = sheetToObjects(menuSheet).map((m) => ({
    ...m,
    price: Number(m.price) || 0,
    available: m.available === true || m.available === 'TRUE' || m.available === 1,
  }));

  const ingredients = sheetToObjects(ingSheet).map((i) => ({
    ...i,
    stock: Number(i.stock) || 0,
    minStock: Number(i.minStock) || 0,
  }));

  const shifts = sheetToObjects(shiftsSheet)
    .map((s) => ({
      ...s,
      openingCash: Number(s.openingCash) || 0,
      closingCash: s.closingCash === '' ? null : Number(s.closingCash),
    }))
    .reverse()
    .slice(0, 50);

  const settingsRows = sheetToObjects(settingsSheet);
  let settings = null;
  const appRow = settingsRows.find((r) => r.key === 'app');
  if (appRow && appRow.value) {
    try {
      settings = JSON.parse(appRow.value);
    } catch (_) {}
  }

  return jsonOut({
    menuItems,
    orders: getOrdersList(ordersSheet),
    expenses: getExpensesList(expensesSheet),
    shifts,
    ingredients,
    settings,
  });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents || '{}');
  const action = body.action;
  const {
    menuSheet,
    ordersSheet,
    orderItemsSheet,
    expensesSheet,
    ingSheet,
    shiftsSheet,
    settingsSheet,
  } = initSheets();

  if (action === 'createOrder') {
    const o = body.order;
    const todayPrefix = String(o.createdAt).slice(0, 10);
    const existingOrders = sheetToObjects(ordersSheet);
    const todayCount = existingOrders.filter((r) => String(r.createdAt).startsWith(todayPrefix)).length;
    const queueNumber = todayCount + 1;

    ordersSheet.appendRow([
      o.id,
      o.orderNumber,
      queueNumber,
      o.orderType || 'takeaway',
      o.tableLabel || '',
      o.staffName || 'Owner',
      JSON.stringify(o.items),
      o.subtotal,
      o.discountAmount || 0,
      o.discountLabel || '',
      o.total,
      o.paymentMethod,
      o.cashReceivedRiel,
      o.changeRiel || 0,
      o.status || 'completed',
      o.shiftId || '',
      o.createdAt,
    ]);

    // Write clean itemized rows to Order_Items for accounting & reports
    if (Array.isArray(o.items)) {
      o.items.forEach((entry) => {
        const toppingsText = Array.isArray(entry.toppings)
          ? entry.toppings.map((t) => t.name).join(', ')
          : '';
        orderItemsSheet.appendRow([
          o.id,
          o.orderNumber,
          todayPrefix,
          entry.item ? entry.item.id : '',
          entry.item ? entry.item.name : '',
          entry.item ? entry.item.categoryId : '',
          entry.size || 'M',
          entry.serving || 'ទឹកកក',
          entry.sweetness || '100%',
          toppingsText,
          entry.qty || 1,
          entry.unitPrice || 0,
          (entry.unitPrice || 0) * (entry.qty || 1),
        ]);
      });
    }

    return jsonOut({ ok: true, order: { ...o, queueNumber } });
  }

  if (action === 'addExpense') {
    const ex = body.expense;
    expensesSheet.appendRow([
      ex.id,
      ex.date || String(ex.createdAt).slice(0, 10),
      ex.category || 'ផ្សេងៗ',
      ex.title || '',
      Number(ex.amountRiel) || 0,
      ex.paymentMethod || 'cash',
      ex.note || '',
      ex.staffName || 'Owner',
      ex.createdAt || new Date().toISOString(),
    ]);
    return jsonOut({ ok: true, expense: ex });
  }

  if (action === 'deleteExpense') {
    const rows = expensesSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        expensesSheet.deleteRow(i + 1);
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'updateOrderStatus') {
    const rows = ordersSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        ordersSheet.getRange(i + 1, 15).setValue(body.status);
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'deleteOrder') {
    const rows = ordersSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        ordersSheet.deleteRow(i + 1);
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'seedMenu') {
    if (menuSheet.getLastRow() <= 1 && Array.isArray(body.menuItems)) {
      body.menuItems.forEach((m) => {
        menuSheet.appendRow([m.id, m.categoryId, m.name, m.price, m.image, Boolean(m.available)]);
      });
    }
    return jsonOut({ ok: true });
  }

  if (action === 'addMenu') {
    const m = body.item;
    menuSheet.appendRow([m.id, m.categoryId, m.name, m.price, m.image, Boolean(m.available)]);
    return jsonOut({ ok: true });
  }

  if (action === 'updateMenu') {
    const rows = menuSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        const p = body.patch;
        if (p.categoryId !== undefined) menuSheet.getRange(i + 1, 2).setValue(p.categoryId);
        if (p.name !== undefined) menuSheet.getRange(i + 1, 3).setValue(p.name);
        if (p.price !== undefined) menuSheet.getRange(i + 1, 4).setValue(p.price);
        if (p.image !== undefined) menuSheet.getRange(i + 1, 5).setValue(p.image);
        if (p.available !== undefined) menuSheet.getRange(i + 1, 6).setValue(Boolean(p.available));
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'deleteMenu') {
    const rows = menuSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        menuSheet.deleteRow(i + 1);
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'openShift') {
    const s = body.shift;
    shiftsSheet.appendRow([
      s.id, s.staffName, s.openingCash, '', 'open', '', s.openedAt, ''
    ]);
    return jsonOut({ ok: true });
  }

  if (action === 'closeShift') {
    const rows = shiftsSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        shiftsSheet.getRange(i + 1, 4).setValue(body.closingCash);
        shiftsSheet.getRange(i + 1, 5).setValue('closed');
        shiftsSheet.getRange(i + 1, 6).setValue(body.note || '');
        shiftsSheet.getRange(i + 1, 8).setValue(new Date().toISOString());
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'updateIngredient') {
    const rows = ingSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === body.id) {
        if (body.patch.stock !== undefined) ingSheet.getRange(i + 1, 4).setValue(body.patch.stock);
        break;
      }
    }
    return jsonOut({ ok: true });
  }

  if (action === 'saveSettings') {
    const rows = settingsSheet.getDataRange().getValues();
    let found = false;
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === 'app') {
        settingsSheet.getRange(i + 1, 2).setValue(JSON.stringify(body.settings));
        found = true;
        break;
      }
    }
    if (!found) {
      settingsSheet.appendRow(['app', JSON.stringify(body.settings)]);
    }
    return jsonOut({ ok: true });
  }

  return jsonOut({ ok: false, error: 'Unknown action' });
}

/**
 * ដំណើរការម្តង (Run once) ពី Apps Script editor: setupDailySummary
 * បង្កើតសន្លឹក "Daily_Summary" — សរុបប្រចាំថ្ងៃ (១ ខែចុងក្រោយ): ចំនួនវិក្កយបត្រ, ចំណូល, ចំណាយ, ចំណេញសុទ្ធ
 * ប្រើរូបមន្ត ដូច្នេះអាប់ដេតស្វ័យប្រវត្តិរាល់ពេលមានការលក់ថ្មី។
 */
function setupDailySummary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  initSheets();
  let sh = ss.getSheetByName('Daily_Summary');
  if (sh) ss.deleteSheet(sh);
  sh = ss.insertSheet('Daily_Summary');
  const headers = ['date', 'orders', 'revenueRiel', 'expenseRiel', 'netProfitRiel'];
  sh.appendRow(headers);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F3EBE1');
  sh.setFrozenRows(1);

  const tz = ss.getSpreadsheetTimeZone();
  const day = (col) =>
    'ARRAYFORMULA(IF(ISNUMBER(' + col + '),TEXT(' + col + ',"yyyy-mm-dd"),LEFT(' + col + '&"",10)))';
  const rows = [];
  for (let i = 0; i < 31; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const r = i + 2;
    rows.push([
      Utilities.formatDate(d, tz, 'yyyy-MM-dd'),
      '=SUMPRODUCT((' + day('Orders!Q2:Q5000') + '=A' + r + ')*1)',
      '=SUMPRODUCT((' + day('Orders!Q2:Q5000') + '=A' + r + ')*N(+Orders!K2:K5000))',
      '=SUMPRODUCT((' + day('Expenses!B2:B5000') + '=A' + r + ')*N(+Expenses!E2:E5000))',
      '=C' + r + '-D' + r,
    ]);
  }
  sh.getRange(2, 1, rows.length, 5).setFormulas(rows.map((r) => r.map((c) => c)));
  sh.getRange(2, 1, rows.length, 1).setNumberFormat('@');
  sh.getRange(2, 3, rows.length, 3).setNumberFormat('#,##0 "៛"');
  sh.setColumnWidths(1, 5, 130);
}
