const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) window.location.href = 'login.html';
  const parsed = JSON.parse(user);
  if (parsed.role !== 'chef') window.location.href = 'index.html';
  return parsed;
};
const user = checkAuth();

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) {} 
  finally {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
});

const loadOrders = async () => {
  const loading = document.getElementById('loadingIndicator');
  const container = document.getElementById('ordersContainer');
  loading.style.display = 'block';
  
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/orders`, { 
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok) {
      if (data.orders.length === 0) {
        container.innerHTML = '<div class="glass" style="padding: 2rem; text-align: center;">No active orders right now!</div>';
      } else {
        renderOrders(data.orders, container);
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    loading.style.display = 'none';
  }
};

const renderOrders = (orders, container) => {
  container.innerHTML = orders.map(order => `
    <div class="glass" style="padding: 1.5rem; display: flex; justify-content: space-between; align-items: center; border-radius: var(--radius-md);">
      <div>
        <h3 style="margin-bottom: 0.5rem; color: var(--primary);">#${order._id.slice(-6).toUpperCase()} - ${order.recipe_title}</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem;">Customer: ${order.customer_username}</p>
        <p style="font-weight: 600; margin-top: 0.5rem;">Status: <span style="color: ${order.status === 'Cooking' ? '#f59e0b' : 'inherit'}">${order.status}</span></p>
      </div>
      <div style="display: flex; gap: 1rem;">
        ${order.status === 'Pending' ? `<button class="btn" onclick="updateOrderStatus('${order._id}', 'Cooking')" style="background: #f59e0b;">Start Cooking</button>` : ''}
        ${order.status === 'Cooking' ? `<button class="btn" onclick="updateOrderStatus('${order._id}', 'Completed', '${order.customer_id}')" style="background: var(--success);">Mark Completed</button>` : ''}
      </div>
    </div>
  `).join('');
};

window.updateOrderStatus = async (orderId, newStatus, customerId) => {
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.ok) {
      if (window.socket) {
        window.socket.emit('order_status_update', { order_id: orderId, status: newStatus, customer_id: customerId });
      }
      loadOrders();
    }
  } catch (err) { console.error(err); }
};

// WebSocket integration
window.socket = io();
window.socket.on('connect', () => {
  window.socket.emit('join', { user_id: user.id, role: 'chef' });
});

// Show toast notification
const showToast = (message, color = '#7c3aed') => {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;bottom:2rem;right:2rem;background:${color};color:white;padding:1rem 1.5rem;border-radius:12px;font-weight:600;z-index:9999;max-width:320px;box-shadow:0 4px 20px rgba(0,0,0,0.4);`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
};

// New order pushed from server — reload chef dashboard and alert
window.socket.on('new_order', (order) => {
  showToast(`🆕 New Order: "${order.recipe_title}" from ${order.customer_username}!`, '#7c3aed');
  loadOrders();
});

loadOrders();
