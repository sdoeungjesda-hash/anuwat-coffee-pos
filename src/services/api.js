const GAS_URL_KEY = 'anuwat_gas_url';
const CACHE_KEY = 'anuwat_pos_cache_v2';
const QUEUE_KEY = 'anuwat_pos_sync_queue_v1';

export function getGoogleSheetUrl() {
  return localStorage.getItem(GAS_URL_KEY) || import.meta.env.VITE_GAS_URL || '';
}

export function setGoogleSheetUrl(url) {
  const trimmed = (url || '').trim();
  if (trimmed) {
    localStorage.setItem(GAS_URL_KEY, trimmed);
  } else {
    localStorage.removeItem(GAS_URL_KEY);
  }
}

export function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeCache(patch) {
  try {
    const prev = readCache() || {};
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...prev, ...patch }));
  } catch {
    // ignore storage quota errors
  }
}

export function getPendingSyncQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function enqueueSync(op) {
  const q = getPendingSyncQueue();
  q.push({ ...op, queuedAt: Date.now() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

async function postGas(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export const posApi = {
  async flushQueue() {
    const queue = getPendingSyncQueue();
    if (queue.length === 0 || !navigator.onLine) return { flushed: 0, remaining: queue.length };

    const remaining = [];
    let flushed = 0;
    const gasUrl = getGoogleSheetUrl();

    for (const op of queue) {
      try {
        if (op.type === 'createOrder') {
          if (gasUrl) await postGas(gasUrl, { action: 'createOrder', order: op.payload });
          else {
            await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(op.payload),
            });
          }
          flushed += 1;
        } else if (op.type === 'addExpense') {
          if (gasUrl) await postGas(gasUrl, { action: 'addExpense', expense: op.payload });
          else {
            await fetch('/api/expenses', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(op.payload),
            });
          }
          flushed += 1;
        } else if (op.type === 'updateOrderStatus') {
          if (gasUrl) await postGas(gasUrl, { action: 'updateOrderStatus', ...op.payload });
          else {
            await fetch(`/api/orders/${op.payload.id}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: op.payload.status }),
            });
          }
          flushed += 1;
        }
      } catch {
        remaining.push(op);
      }
    }

    localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    return { flushed, remaining: remaining.length };
  },

  async bootstrap(fallbackMenuItems) {
    await this.flushQueue();
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      const res = await fetch(`${gasUrl}?action=bootstrap`);
      const data = await res.json();
      if (Array.isArray(data.menuItems) && data.menuItems.length === 0 && fallbackMenuItems) {
        await postGas(gasUrl, { action: 'seedMenu', menuItems: fallbackMenuItems });
        data.menuItems = fallbackMenuItems;
      }
      writeCache(data);
      return data;
    }
    const res = await fetch('/api/bootstrap');
    if (!res.ok) throw new Error('Bootstrap failed');
    const data = await res.json();
    writeCache(data);
    return data;
  },

  async getOrders() {
    await this.flushQueue();
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      const res = await fetch(`${gasUrl}?action=orders`);
      const data = await res.json();
      if (Array.isArray(data)) writeCache({ orders: data });
      return data;
    }
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error('Orders fetch failed');
    const data = await res.json();
    if (Array.isArray(data)) writeCache({ orders: data });
    return data;
  },

  async createOrder(order) {
    const gasUrl = getGoogleSheetUrl();
    try {
      if (!navigator.onLine) throw new Error('Offline');
      if (gasUrl) {
        return await postGas(gasUrl, { action: 'createOrder', order });
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      if (!res.ok) throw new Error('Server error');
      return await res.json();
    } catch {
      enqueueSync({ type: 'createOrder', payload: order });
      return { ok: true, offline: true, order };
    }
  },

  async updateOrderStatus(id, status) {
    const gasUrl = getGoogleSheetUrl();
    try {
      if (!navigator.onLine) throw new Error('Offline');
      if (gasUrl) {
        return await postGas(gasUrl, { action: 'updateOrderStatus', id, status });
      }
      return await fetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
    } catch {
      enqueueSync({ type: 'updateOrderStatus', payload: { id, status } });
      return { ok: true, offline: true };
    }
  },

  async deleteOrder(id) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'deleteOrder', id });
    }
    return fetch(`/api/orders/${id}`, { method: 'DELETE' });
  },

  async addExpense(expense) {
    const gasUrl = getGoogleSheetUrl();
    try {
      if (!navigator.onLine) throw new Error('Offline');
      if (gasUrl) {
        const res = await postGas(gasUrl, { action: 'addExpense', expense });
        if (res && res.ok === false) throw new Error(res.error || 'GAS error');
        return res;
      }
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expense),
      });
      if (!res.ok) throw new Error('Server error');
      return await res.json();
    } catch {
      enqueueSync({ type: 'addExpense', payload: expense });
      return { ok: true, offline: true, expense };
    }
  },

  async deleteExpense(id) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'deleteExpense', id });
    }
    return fetch(`/api/expenses/${id}`, { method: 'DELETE' });
  },

  async addMenuItem(item) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      await postGas(gasUrl, { action: 'addMenu', item });
      const data = await this.bootstrap();
      return data.menuItems;
    }
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    return res.json();
  },

  async updateMenuItem(id, patch) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      await postGas(gasUrl, { action: 'updateMenu', id, patch });
      const data = await this.bootstrap();
      return data.menuItems;
    }
    const res = await fetch(`/api/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return res.json();
  },

  // Fire-and-forget stock write (no re-bootstrap); used for auto-deduction after sales
  async setStockQuiet(list) {
    const gasUrl = getGoogleSheetUrl();
    if (!gasUrl || !navigator.onLine) return;
    for (const ing of list) {
      try {
        await postGas(gasUrl, { action: 'updateIngredient', id: ing.id, patch: { stock: ing.stock } });
      } catch {
        // stock will be corrected on next manual edit
      }
    }
  },

  async deleteMenuItem(id) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      await postGas(gasUrl, { action: 'deleteMenu', id });
      const data = await this.bootstrap();
      return data.menuItems;
    }
    const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async resetMenu() {
    const res = await fetch('/api/menu/reset', { method: 'POST' });
    return res.json();
  },

  async openShift(staffName, openingCash) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      const shift = {
        id: `shift-${Date.now()}`,
        staffName: staffName || 'Cashier',
        openingCash: Number(openingCash) || 0,
        openedAt: new Date().toISOString(),
      };
      await postGas(gasUrl, { action: 'openShift', shift });
      const data = await this.bootstrap();
      return data.shifts;
    }
    const res = await fetch('/api/shifts/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffName, openingCash }),
    });
    return res.json();
  },

  async closeShift(shiftId, closingCash, note) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      await postGas(gasUrl, { action: 'closeShift', id: shiftId, closingCash, note });
      const data = await this.bootstrap();
      return data.shifts;
    }
    const res = await fetch(`/api/shifts/${shiftId}/close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ closingCash, note }),
    });
    return res.json();
  },

  async updateIngredient(id, patch) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      await postGas(gasUrl, { action: 'updateIngredient', id, patch });
      const data = await this.bootstrap();
      return data.ingredients;
    }
    const res = await fetch(`/api/ingredients/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return res.json();
  },

  async saveSettings(settings) {
    writeCache({ settings });
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'saveSettings', settings });
    }
    return fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
  },
};
