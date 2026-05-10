const API_BASE_URL = '/api';

// Toast Notification System
const showToast = (message, type = 'success') => {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

// Form Validation Utils
const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validatePassword = (password) => {
  // Min 8 chars, 1 uppercase, 1 number
  return password.length >= 8 && /[A-Z]/.test(password) && /\d/.test(password);
};

// Login Logic
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const identifier = document.getElementById('identifier').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe')?.checked || false;
    const errorEl = document.getElementById('loginError');
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    if (!identifier || !password) {
      errorEl.textContent = 'Please fill in all fields.';
      errorEl.classList.add('visible');
      return;
    }

    errorEl.classList.remove('visible');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email_or_username: identifier, password, rememberMe })
      });

      const data = await response.json();

      if (response.ok) {
        showToast(data.message, 'success');
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        // Redirect to dashboard/feed based on role
        setTimeout(() => {
          if (data.user.role === 'admin') {
            window.location.href = 'admin_orders.html';
          } else if (data.user.role === 'chef') {
            window.location.href = 'chef.html';
          } else {
            window.location.href = 'index.html';
          }
        }, 1000);
      } else {
        errorEl.textContent = data.message;
        errorEl.classList.add('visible');
        showToast(data.message, 'error');
      }
    } catch (error) {
      console.error('Login error:', error);
      showToast('An error occurred during login. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log In';
    }
  });
}

// Signup Logic
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const role = document.getElementById('role')?.value || 'customer';
    const errorEl = document.getElementById('signupError');
    const submitBtn = signupForm.querySelector('button[type="submit"]');

    if (!username || !email || !password || !confirmPassword) {
      errorEl.textContent = 'Please fill in all fields.';
      errorEl.classList.add('visible');
      return;
    }

    if (!validateEmail(email)) {
      errorEl.textContent = 'Please enter a valid email address.';
      errorEl.classList.add('visible');
      return;
    }

    if (!validatePassword(password)) {
      errorEl.textContent = 'Password must be at least 8 characters long, contain 1 uppercase letter and 1 number.';
      errorEl.classList.add('visible');
      return;
    }

    if (password !== confirmPassword) {
      errorEl.textContent = 'Passwords do not match.';
      errorEl.classList.add('visible');
      return;
    }

    errorEl.classList.remove('visible');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, role })
      });

      const data = await response.json();

      if (response.ok) {
        showToast(data.message, 'success');
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setTimeout(() => {
          if (data.user.role === 'admin') window.location.href = 'admin_orders.html';
          else if (data.user.role === 'chef') window.location.href = 'chef.html';
          else window.location.href = 'index.html';
        }, 1000);
      } else {
        errorEl.textContent = data.message;
        errorEl.classList.add('visible');
        showToast(data.message, 'error');
      }
    } catch (error) {
      console.error('Signup error:', error);
      showToast('An error occurred during registration. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
}
