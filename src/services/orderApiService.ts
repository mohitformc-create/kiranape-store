import { Order, OrderStatus } from '../types';
import { getOrders, saveOrders } from './storageService';
import { API_BASE_URL } from '../config/api';

function cacheOrderLocally(order: Order) {
  try {
    const existing = getOrders();
    const filtered = existing.filter((o) => o.id !== order.id);
    saveOrders([order, ...filtered]);
  } catch (err) {
    console.warn('Failed caching order locally:', err);
  }
}

export interface CreateOrderPayload {
  id?: string;
  orderId?: string;
  customerName?: string;
  fullName?: string;
  phone?: string;
  phoneNumber?: string;
  customerPhone?: string;
  address?: string;
  fullAddress?: string;
  deliveryAddress?: string;
  deliverySlot?: string;
  deliveryLocation?: string;
  deliveryMode?: 'delivery' | 'pickup';
  deliveryChargeRule?: string;
  items?: any[];
  cartItems?: any[];
  itemsCount?: number;
  subtotalOriginal?: number;
  totalSavings?: number;
  deliveryFee?: number;
  finalPayableAmount?: number;
  finalTotal?: number;
  isParchi?: boolean;
  orderType?: 'voice' | 'parchi' | 'cart';
  slipPhoto?: string;
  parchiBase64?: string;
  parchiImageUrl?: string;
  slipImageUrl?: string;
  voiceAudio?: string;
  voiceNoteBase64?: string;
  voiceAudioUrl?: string;
  imageBase64?: string;
  imageUrl?: string;
  notes?: string;
  createdAt?: string;
  timestamp?: number;
}

/**
 * Send Order to Central Server Database (POST /api/orders)
 * Works for both Cart item orders and Parchi photo orders.
 */
export async function sendOrderToCentralServer(payload: CreateOrderPayload): Promise<{
  success: boolean;
  orderId: string;
  order: Order;
  message?: string;
}> {
  try {
    const payloadToSend = {
      id: payload.id || payload.orderId,
      customerName: payload.customerName || payload.fullName || 'Valued Customer',
      phone: payload.phone || payload.phoneNumber || payload.customerPhone || 'Walk-in / Voice Order',
      address: payload.address || payload.fullAddress || payload.deliveryAddress || 'Address via Slip / Counter',
      deliverySlot: payload.deliverySlot || 'Standard Delivery',
      deliveryLocation: payload.deliveryLocation || 'Waidhan, Singrauli',
      items: payload.items || payload.cartItems || [],
      itemsCount: payload.itemsCount || (payload.items ? payload.items.length : 1),
      subtotalOriginal: payload.subtotalOriginal || payload.finalPayableAmount || 0,
      totalSavings: payload.totalSavings || 0,
      deliveryFee: payload.deliveryFee || 0,
      finalPayableAmount: payload.finalPayableAmount || payload.finalTotal || 0,
      paymentMethod: 'Cash on Delivery (COD)',
      isParchi: Boolean(payload.isParchi),
      orderType: payload.orderType || (payload.voiceAudio || payload.voiceNoteBase64 ? 'voice' : (payload.slipPhoto || payload.parchiImageUrl || payload.isParchi ? 'parchi' : 'cart')),
      voiceAudio: payload.voiceAudio || payload.voiceNoteBase64 || payload.voiceAudioUrl,
      voiceNoteBase64: payload.voiceNoteBase64 || payload.voiceAudio,
      slipPhoto: payload.slipPhoto || payload.slipImageUrl || payload.parchiImageUrl || payload.parchiBase64 || payload.imageBase64,
      parchiImageUrl: payload.slipPhoto || payload.slipImageUrl || payload.parchiImageUrl || payload.parchiBase64 || payload.imageBase64,
      notes: payload.notes,
      createdAt: payload.createdAt || new Date().toISOString(),
      timestamp: payload.timestamp || Date.now(),
    };

    const response = await fetch(`${API_BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payloadToSend),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error(`[Order API] Central server rejected order (Status ${response.status}):`, errorText);
      throw new Error(`Server responded with status ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    // Cache locally for instant access & offline support
    if (data.order) {
      cacheOrderLocally(data.order);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('kiranape_orders_updated'));
      }
    }

    return data;
  } catch (error) {
    console.error('[Order API] Error sending order to central server:', error);

    // Fallback: create local order so user order is NEVER lost
    const fallbackId =
      payload.id ||
      payload.orderId ||
      (payload.isParchi ? `PRC-${Math.floor(10000 + Math.random() * 90000)}` : `ORD-${Math.floor(10000 + Math.random() * 90000)}`);

    const fallbackOrder: Order = {
      id: fallbackId,
      customerName: payload.customerName || payload.fullName || 'Valued Customer',
      phone: payload.phone || payload.phoneNumber || payload.customerPhone || '',
      address: payload.address || payload.fullAddress || payload.deliveryAddress || '',
      deliverySlot: payload.deliverySlot || 'Standard Delivery',
      deliveryLocation: payload.deliveryLocation || 'Waidhan, Singrauli',
      items: payload.items || payload.cartItems || [],
      itemsCount: payload.itemsCount || 1,
      subtotalOriginal: payload.subtotalOriginal || payload.finalPayableAmount || 0,
      totalSavings: payload.totalSavings || 0,
      deliveryFee: payload.deliveryFee || 0,
      finalPayableAmount: payload.finalPayableAmount || payload.finalTotal || 0,
      paymentMethod: 'Cash on Delivery (COD)',
      status: 'received',
      statusLabel: 'Pending Confirmation',
      createdAt: payload.createdAt || new Date().toISOString(),
      timestamp: payload.timestamp || Date.now(),
      isParchi: Boolean(payload.isParchi),
      parchiImageUrl: payload.parchiBase64 || payload.imageBase64 || payload.parchiImageUrl,
      voiceNoteBase64: payload.voiceNoteBase64,
    };

    cacheOrderLocally(fallbackOrder);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
    }

    return {
      success: true,
      orderId: fallbackId,
      order: fallbackOrder,
      message: 'Aapka Order Darz Ho Gaya Hai! Kiranape Express jald hi aapke pate par deliver karega.',
    };
  }
}

/**
 * Fetch All Orders from Central Server (GET /api/orders)
 */
export async function fetchCentralOrders(): Promise<Order[]> {
  try {
    let response: Response | null = null;
    try {
      const url = API_BASE_URL ? `${API_BASE_URL}/api/orders` : '/api/orders';
      response = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
    } catch (primaryErr) {
      if (API_BASE_URL) {
        try {
          response = await fetch('/api/orders', {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
          });
        } catch {}
      }
      if (!response) throw primaryErr;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch central orders (status: ${response.status})`);
    }

    const data = await response.json();
    const serverOrders: Order[] = Array.isArray(data) ? data : (data.orders || []);

    // Authoritative Server State: Always sync local cache with central server
    saveOrders(serverOrders);
    return serverOrders;
  } catch (error) {
    console.warn('[Order API] Notice fetching central orders, using local orders cache:', error);
    return getOrders();
  }
}

/**
 * Update Order Status on Central Server (PATCH /api/orders/:id/status)
 */
export async function updateCentralOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      throw new Error(`Server returned status ${response.status}`);
    }

    const data = await response.json();
    if (data.success && data.order) {
      // Update local storage
      const currentOrders = getOrders();
      const updated = currentOrders.map((o) => (o.id === orderId ? { ...o, status, statusLabel: data.order.statusLabel || status } : o));
      saveOrders(updated);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('kiranape_orders_updated'));
      }
      return true;
    }
    return false;
  } catch (error) {
    console.warn('[Order API] Failed to update status on server, updating locally:', error);
    const currentOrders = getOrders();
    const updated = currentOrders.map((o) => (o.id === orderId ? { ...o, status, statusLabel: status } : o));
    saveOrders(updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
    }
    return true;
  }
}

/**
 * Fetch a single order by ID from Central Server (GET /api/orders/:id)
 */
export async function fetchOrderById(orderId: string): Promise<Order | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/${orderId}`, {
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      return data.order || null;
    }
  } catch (err) {
    console.warn('[Order API] Failed fetching single order from server:', err);
  }

  // Fallback to local storage
  const localOrders = getOrders();
  return localOrders.find((o) => o.id === orderId) || null;
}

/**
 * Fetch Product Catalog from Central Server (GET /api/inventory or /api/products)
 */
export async function fetchCentralInventory() {
  const endpoints = ['/api/products', '/api/inventory'];

  for (const ep of endpoints) {
    try {
      const url = API_BASE_URL ? `${API_BASE_URL}${ep}` : ep;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch {}

    // Fallback to relative path if API_BASE_URL failed
    if (API_BASE_URL) {
      try {
        const res = await fetch(ep, { headers: { Accept: 'application/json' } });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return data;
          }
        }
      } catch {}
    }
  }

  return null;
}

/**
 * Save or update product in Central Server Inventory (POST /api/products/update or /api/inventory)
 */
export async function saveProductToCentralInventory(product: any) {
  const endpoints = ['/api/products/update', '/api/inventory'];

  for (const ep of endpoints) {
    try {
      const url = API_BASE_URL ? `${API_BASE_URL}${ep}` : ep;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(product),
      });
      if (res.ok) return true;
    } catch {}

    // Fallback to relative
    if (API_BASE_URL) {
      try {
        const res = await fetch(ep, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(product),
        });
        if (res.ok) return true;
      } catch {}
    }
  }

  return false;
}

/**
 * Bulk save or update products in Central Server Inventory (POST /api/inventory/bulk)
 */
export async function saveBulkProductsToCentralInventory(products: any[]): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/inventory/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ products }),
    });
    return res.ok;
  } catch (err) {
    console.warn('[Inventory API] Failed bulk saving products to central inventory:', err);
    return false;
  }
}

/**
 * Delete product from Central Server Inventory (DELETE /api/inventory/:id)
 */
export async function deleteProductFromCentralInventory(productId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/inventory/${productId}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch (err) {
    console.warn('[Inventory API] Failed deleting product from central inventory:', err);
    return false;
  }
}

/**
 * Wipe all products from Central Server Inventory (DELETE /api/inventory/all)
 */
export async function clearAllProductsFromCentralServer(): Promise<{ success: boolean; count?: number }> {
  const endpoints = ['/api/inventory/all', '/api/products/all'];
  for (const ep of endpoints) {
    try {
      const url = API_BASE_URL ? `${API_BASE_URL}${ep}` : ep;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({ count: 0 }));
        return { success: true, count: data.count };
      }
    } catch {}
  }
  return { success: false };
}

/**
 * Delete single order from Central Server (DELETE /api/orders/:id)
 */
export async function deleteOrderFromCentralServer(orderId: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders/${orderId}`, {
      method: 'DELETE',
    });

    // Update local storage regardless so UI is immediate
    const currentOrders = getOrders();
    const updated = currentOrders.filter((o) => o.id !== orderId);
    saveOrders(updated);

    // Also clean up local parchi orders if matching
    try {
      const rawParchi = localStorage.getItem('kiranape_parchi_orders');
      if (rawParchi) {
        const parsed = JSON.parse(rawParchi);
        const filteredParchi = parsed.filter((p: any) => p.id !== orderId);
        localStorage.setItem('kiranape_parchi_orders', JSON.stringify(filteredParchi));
      }
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    return res.ok;
  } catch (err) {
    console.warn('[Order API] Failed deleting order on server, deleted locally:', err);
    const currentOrders = getOrders();
    saveOrders(currentOrders.filter((o) => o.id !== orderId));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
      window.dispatchEvent(new Event('storage'));
    }
    return true;
  }
}

/**
 * Clear Completed and Cancelled Orders from Central Server (DELETE /api/orders?status=completed_or_cancelled)
 */
export async function clearCompletedOrCancelledOrdersFromCentralServer(): Promise<{
  success: boolean;
  deletedCount: number;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders?status=completed_or_cancelled`, {
      method: 'DELETE',
    });

    const data = await res.json().catch(() => ({ deletedCount: 0 }));

    // Clean up local cache
    const currentOrders = getOrders();
    const activeOnly = currentOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return s !== 'delivered' && s !== 'cancelled';
    });
    saveOrders(activeOnly);

    try {
      const rawParchi = localStorage.getItem('kiranape_parchi_orders');
      if (rawParchi) {
        const parsed = JSON.parse(rawParchi);
        const activeParchi = parsed.filter((p: any) => {
          const s = (p.status || '').toLowerCase();
          return s !== 'delivered' && s !== 'cancelled';
        });
        localStorage.setItem('kiranape_parchi_orders', JSON.stringify(activeParchi));
      }
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    return {
      success: true,
      deletedCount: data.deletedCount || (currentOrders.length - activeOnly.length),
    };
  } catch (err) {
    console.warn('[Order API] Failed clearing completed orders on server, cleared locally:', err);
    const currentOrders = getOrders();
    const activeOnly = currentOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return s !== 'delivered' && s !== 'cancelled';
    });
    saveOrders(activeOnly);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
    }
    return { success: true, deletedCount: currentOrders.length - activeOnly.length };
  }
}

/**
 * Clear ALL Order History from Central Server (DELETE /api/orders?all=true)
 */
export async function clearAllOrdersFromCentralServer(): Promise<{
  success: boolean;
  deletedCount: number;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/orders?all=true`, {
      method: 'DELETE',
    });

    const data = await res.json().catch(() => ({ deletedCount: 0 }));

    // Clear local orders cache
    const currentCount = getOrders().length;
    saveOrders([]);

    try {
      localStorage.setItem('kiranape_parchi_orders', JSON.stringify([]));
      localStorage.setItem('kiranape_voice_orders', JSON.stringify([]));
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    return {
      success: true,
      deletedCount: data.deletedCount || currentCount,
    };
  } catch (err) {
    console.warn('[Order API] Failed clearing all orders on server, cleared locally:', err);
    const currentCount = getOrders().length;
    saveOrders([]);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
    }
    return { success: true, deletedCount: currentCount };
  }
}


