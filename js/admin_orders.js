const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) window.location.href = 'login.html';
  const parsed = JSON.parse(user);
  if (parsed.role !== 'admin') window.location.href = 'index.html';
  return parsed;
};
const user = checkAuth();

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) {} 
  finally {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  }
});

// Add animation keyframe
const style = document.createElement('style');
style.textContent = `
  @keyframes slideUp { from { transform: translateY(20px); opacity:0; } to { transform: translateY(0); opacity:1; } }
  @keyframes highlight { 0%,100% { box-shadow: 0 0 0 rgba(124,58,237,0); } 50% { box-shadow: 0 0 20px rgba(124,58,237,0.6); } }
  .order-card.new { animation: highlight 1.5s ease; }
`;
document.head.appendChild(style);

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
        container.innerHTML = '<div class="glass" style="padding: 2rem; text-align: center; color: var(--text-muted);">No orders placed yet.</div>';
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

const statusColor = (status) => {
  if (status === 'Completed') return '#22c55e';
  if (status === 'Cooking') return '#f59e0b';
  return 'var(--text-secondary)';
};

const statusLabel = (status) => {
  if (status === 'Completed') return '✅ Completed';
  if (status === 'Cooking') return '🍳 Cooking';
  return '⏳ Pending';
};

const renderOrders = (orders, container) => {
  container.innerHTML = orders.map(order => `
    <div class="glass order-card" id="order-${order._id}" style="padding: 1.5rem; display: flex; justify-content: space-between; align-items: center; border-radius: 12px; border: 1px solid var(--border); transition: all 0.3s;">
      <div>
        <h3 style="margin-bottom: 0.4rem; color: var(--primary);">#${order._id.slice(-6).toUpperCase()} — ${order.recipe_title}</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 0.25rem;">👤 Customer: <strong>${order.customer_username}</strong></p>
        <p style="font-size: 0.8rem; color: var(--text-muted);">🕐 ${new Date(order.createdAt).toLocaleString()}</p>
      </div>
      <div>
        <span style="padding: 0.5rem 1.2rem; border-radius: 999px; font-weight: 700; font-size: 0.9rem; border: 2px solid ${statusColor(order.status)}; color: ${statusColor(order.status)}; background: ${statusColor(order.status)}22;">${statusLabel(order.status)}</span>
      </div>
    </div>
  `).join('');
};

// Show a toast notification
const showToast = (message, color = '#22c55e') => {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;bottom:2rem;right:2rem;background:${color};color:white;padding:1rem 1.5rem;border-radius:12px;font-weight:600;z-index:9999;max-width:320px;box-shadow:0 4px 20px rgba(0,0,0,0.4);animation:slideUp 0.3s ease;`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.5s'; setTimeout(() => toast.remove(), 500); }, 4500);
};

// WebSocket integration
window.socket = io();
window.socket.on('connect', () => {
  window.socket.emit('join', { user_id: user.id, role: 'admin' });
});

// New order placed by customer — show in both chef and admin dashboards
window.socket.on('new_order', (order) => {
  showToast(`🆕 New Order: "${order.recipe_title}" from ${order.customer_username}`, '#7c3aed');
  loadOrders();
});

// Chef updated the order status — update admin view
window.socket.on('order_status_update', (order) => {
  if (order.status === 'Completed') {
    showToast(`✅ Completed: "${order.recipe_title}" — Order #${order._id.slice(-6).toUpperCase()}`, '#22c55e');
  } else if (order.status === 'Cooking') {
    showToast(`🍳 Chef is cooking: "${order.recipe_title}"`, '#f59e0b');
  }
  loadOrders();
});

loadOrders();
