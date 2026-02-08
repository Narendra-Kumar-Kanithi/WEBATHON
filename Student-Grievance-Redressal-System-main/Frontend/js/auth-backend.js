// ===========================
// UPDATED AUTHENTICATION MODULE
// With Backend Integration
// ===========================

// Backend API URL - Change this to your XAMPP location
const API_URL = 'http://localhost/gms/api';

// ===========================
// AUTHENTICATION FUNCTIONS
// ===========================

/**
 * Handle Login with Backend
 */
function handleLogin(event) {
  event.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;

  // Show loading state
  const btn = event.target.querySelector('button[type="submit"]');
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Logging in...';

  // Send to backend
  fetch(`${API_URL}/auth.php?action=login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: email,
      password: password,
      role: role
    })
  })
  .then(response => response.json())
  .then(data => {
    btn.disabled = false;
    btn.textContent = originalText;

    if (data.status === 'success') {
      // Store token and user data
      localStorage.setItem('authToken', data.data.token);
      localStorage.setItem('currentUser', JSON.stringify(data.data.user));
      
      alert('Login successful!');
      
      // Redirect based on role
      if (data.data.user.role === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'dashboard.html';
      }
    } else {
      alert('Login failed: ' + data.message);
    }
  })
  .catch(error => {
    btn.disabled = false;
    btn.textContent = originalText;
    alert('Error: ' + error.message);
    console.error('Error:', error);
  });
}

/**
 * Handle Registration with Backend
 */
function handleRegister(event) {
  event.preventDefault();
  
  const fullName = document.getElementById('fullName').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const role = document.getElementById('regRole').value;

  if (password !== confirmPassword) {
    alert('Passwords do not match!');
    return;
  }

  // Show loading state
  const btn = event.target.querySelector('button[type="submit"]');
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Creating account...';

  // Send to backend
  fetch(`${API_URL}/auth.php?action=register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      full_name: fullName,
      email: email,
      password: password,
      confirm_password: confirmPassword,
      role: role
    })
  })
  .then(response => response.json())
  .then(data => {
    btn.disabled = false;
    btn.textContent = originalText;

    if (data.status === 'success') {
      localStorage.setItem('authToken', data.data.token);
      localStorage.setItem('currentUser', JSON.stringify(data.data.user));
      
      alert('Registration successful! Logging in...');
      window.location.href = 'dashboard.html';
    } else {
      alert('Registration failed: ' + data.message);
    }
  })
  .catch(error => {
    btn.disabled = false;
    btn.textContent = originalText;
    alert('Error: ' + error.message);
    console.error('Error:', error);
  });
}

/**
 * Check if user is logged in
 */
function isLoggedIn() {
  return localStorage.getItem('authToken') !== null;
}

/**
 * Get current user from storage
 */
function getCurrentUser() {
  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
}

/**
 * Logout
 */
function logout() {
  if (confirm('Are you sure you want to logout?')) {
    fetch(`${API_URL}/auth.php?action=logout`, {
      method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
      // Clear local storage
      localStorage.removeItem('authToken');
      localStorage.removeItem('currentUser');
      window.location.href = 'login.html';
    })
    .catch(error => {
      // Clear anyway even if fetch fails
      localStorage.removeItem('authToken');
      localStorage.removeItem('currentUser');
      window.location.href = 'login.html';
    });
  }
}

/**
 * Protect pages - redirect to login if not authenticated
 */
function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

/**
 * Load user info in pages
 */
function loadUserInfo() {
  const user = getCurrentUser();
  if (user) {
    // Update all elements that display user info
    const elements = document.querySelectorAll('[data-user-name], #userName, #displayName');
    elements.forEach(el => {
      if (el) el.textContent = user.full_name || user.name;
    });

    const emailElements = document.querySelectorAll('[data-user-email], #userEmail, #displayEmail, #adminEmail');
    emailElements.forEach(el => {
      if (el) el.textContent = user.email;
    });

    const roleElements = document.querySelectorAll('[data-user-role], #userRole');
    roleElements.forEach(el => {
      if (el) el.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    });

    if (user.phone) {
      const phoneElements = document.querySelectorAll('#displayPhone');
      phoneElements.forEach(el => {
        if (el) el.textContent = user.phone;
      });
    }

    if (user.roll_number) {
      const rollElements = document.querySelectorAll('#displayRollNumber');
      rollElements.forEach(el => {
        if (el) el.textContent = user.roll_number;
      });
    }
  }
}

/**
 * Make authenticated API request
 */
function makeAuthenticatedRequest(endpoint, options = {}) {
  const token = localStorage.getItem('authToken');
  
  if (!token) {
    window.location.href = 'login.html';
    return Promise.reject('Not authenticated');
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...options.headers
  };

  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: headers
  }).then(response => response.json());
}

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', () => {
  // Check if page requires auth
  const currentPath = window.location.pathname;
  const isAuthPage = currentPath.includes('index.html') || currentPath.includes('register.html');
  
  if (!isAuthPage && !currentPath.includes('api')) {
    requireAuth();
  }
  
  // Load user info
  loadUserInfo();
});
