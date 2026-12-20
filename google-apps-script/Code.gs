/**
 * អនុវត្តន៍ កាហ្វេ (AKNUWAT COFFEE) — Google Sheets POS Backend
 * 1. បើក Google Sheet ថ្មី -> Extensions -> Apps Script
 * 2. Paste កូដនេះចូលទាំងអស់ រួច Save
 * 3. Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone
 * 4. Copy Web App URL យកទៅដាក់ក្នុង Settings របស់កម្មវិធី POS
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

  // Seed default ingredients if empty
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

  // Seed default staff if empty
  if (staffSheet.getLastRow() <= 1) {
    staffSheet.appendRow(['1111', 'អ្នកគិតលុយ (Cashier)', 'cashier', true]);
    staffSheet.appendRow(['2222', 'អ្នកឆុង (Barista)', 'barista', true]);
    staffSheet.appendRow(['9999', 'ម្ចាស់ហាង (Manager)', 'manager', true]);
  }

  return { menuSheet, ordersSheet, ingSheet, shiftsSheet, staffSheet, settingsSheet };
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

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'bootstrap';
  const { menuSheet, ordersSheet, ingSheet, shiftsSheet, settingsSheet } = initSheets();

  if (action === 'orders') {
    return jsonOut(getOrdersList(ordersSheet));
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
    shifts,
    ingredients,
    settings,
  });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents || '{}');
  const action = body.action;
  const { menuSheet, ordersSheet, ingSheet, shiftsSheet, settingsSheet } = initSheets();

  if (action === 'createOrder') {
    const o = body.order;
    const todayPrefix = o.createdAt.slice(0, 10);
    const existingOrders = sheetToObjects(ordersSheet);
    const todayCount = existingOrders.filter((r) => String(r.createdAt).startsWith(todayPrefix)).length;
    const queueNumber = todayCount + 1;

    ordersSheet.appendRow([
      o.id,
      o.orderNumber,
      queueNumber,
      o.orderType || 'takeaway',
      o.tableLabel || '',
      o.staffName || 'Cashier',
      JSON.stringify(o.items),
      o.subtotal,
      o.discountAmount || 0,
      o.discountLabel || '',
      o.total,
      o.paymentMethod,
      o.cashReceivedRiel,
      o.changeRiel || 0,
      o.status || 'pending',
      o.shiftId || '',
      o.createdAt,
    ]);

    return jsonOut({ ok: true, order: { ...o, queueNumber } });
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
