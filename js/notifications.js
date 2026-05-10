// Requires Socket.IO client library to be loaded in HTML
const socket = io();

socket.on('connect', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.id) {
        socket.emit('join', { user_id: user.id });
    }
});

socket.on('notification', (data) => {
    // We reuse the showToast function from app.js / auth.js if available
    if (typeof showToast === 'function') {
        showToast(data.message, 'success');
    } else {
        alert("Notification: " + data.message);
    }
    
    // Update bell counter
    const badge = document.getElementById('notificationBadge');
    if (badge) {
        let count = parseInt(badge.textContent || 0) + 1;
        badge.textContent = count;
        badge.style.display = 'block';
    }
});
