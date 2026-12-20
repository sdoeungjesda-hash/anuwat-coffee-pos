const GAS_URL_KEY = 'anuwat_gas_url';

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

async function postGas(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export const posApi = {
  async bootstrap(fallbackMenuItems) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      const res = await fetch(`${gasUrl}?action=bootstrap`);
      const data = await res.json();
      if (Array.isArray(data.menuItems) && data.menuItems.length === 0 && fallbackMenuItems) {
        await postGas(gasUrl, { action: 'seedMenu', menuItems: fallbackMenuItems });
        data.menuItems = fallbackMenuItems;
      }
      return data;
    }
    const res = await fetch('/api/bootstrap');
    if (!res.ok) throw new Error('Bootstrap failed');
    return res.json();
  },

  async getOrders() {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      const res = await fetch(`${gasUrl}?action=orders`);
      return res.json();
    }
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error('Orders fetch failed');
    return res.json();
  },

  async createOrder(order) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'createOrder', order });
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    return res.json();
  },

  async updateOrderStatus(id, status) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'updateOrderStatus', id, status });
    }
    return fetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  },

  async deleteOrder(id) {
    const gasUrl = getGoogleSheetUrl();
    if (gasUrl) {
      return postGas(gasUrl, { action: 'deleteOrder', id });
    }
    return fetch(`/api/orders/${id}`, { method: 'DELETE' });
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
