// ===========================
// AUTHENTICATION MODULE
// ===========================

const API_BASE_URL = 'http://localhost:5000/api';

// Check if user is logged in
function isLoggedIn() {
  return localStorage.getItem('authToken') !== null;
}

// Get current user data
function getCurrentUser() {
  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
}

// Handle Login
function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;

  // Attempt to find real user from storage first
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const foundUser = users.find(u => u.email === email && u.role === role);

  let userData;

  if (foundUser) {
    userData = foundUser;
  } else {
    // Fallback/Simulate login if not found (or for demo purposes)
    let name = email.split('@')[0];
    if (role === 'admin') {
      name = 'Administrator';
    }

    userData = {
      email: email,
      role: role,
      name: name,
      fullName: name,
      id: 'USR-' + Date.now(),
      // Add current date if creating new
      joinedDate: new Date().toLocaleDateString()
    };

    // Optional: Add this "adhoc" user to global list so they persist?
    // users.push(userData);
    // localStorage.setItem('users', JSON.stringify(users));
  }

  // Store auth data
  localStorage.setItem('authToken', 'token_' + Date.now());
  localStorage.setItem('currentUser', JSON.stringify(userData));

  alert('Login successful!');

  // Redirect based on role
  if (role === 'admin') {
    window.location.href = 'admin.html';
  } else {
    window.location.href = 'dashboard.html';
  }
}

// Handle Register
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

  // Save to global users list (for Admin Panel)
  let users = JSON.parse(localStorage.getItem('users') || '[]');

  // Check duplicate email
  if (users.some(u => u.email === email)) {
    alert('User with this email already exists!');
    return;
  }

  const userData = {
    fullName: fullName,
    email: email,
    role: role,
    id: 'USR-' + Date.now(),
    joinedDate: new Date().toLocaleDateString()
  };

  users.push(userData);
  localStorage.setItem('users', JSON.stringify(users));

  // No Auto-login, redirect to login page
  alert('Registration successful! Please login with your credentials.');
  window.location.href = 'login.html';
}

// Logout
function logout() {
  if (confirm('Are you sure you want to logout?')) {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
  }
}

// Protect pages - redirect if not authenticated or authorized
function requireAuth(requiredRole = null) {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  const user = getCurrentUser();
  if (requiredRole && user.role !== requiredRole) {
    alert('Unauthorized access!');
    if (user.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'dashboard.html';
    }
  }
}

// ... existing code ...

// Load user info in pages
function loadUserInfo() {
  const user = getCurrentUser();
  if (user) {
    const userNameElements = document.querySelectorAll('#userName, #displayName');
    const userEmailElements = document.querySelectorAll('#userEmail, #displayEmail');
    const userRoleElements = document.querySelectorAll('#userRole');
    const adminNameElement = document.getElementById('adminName');
    const adminEmailElement = document.getElementById('adminEmail');
    const welcomeMsgElement = document.getElementById('welcomeMessage');

    userNameElements.forEach(el => {
      if (el) el.textContent = user.fullName || user.name;
    });

    userEmailElements.forEach(el => {
      if (el) el.textContent = user.email;
    });

    userRoleElements.forEach(el => {
      if (el) el.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
    });

    if (adminNameElement) adminNameElement.textContent = user.fullName || user.name || 'Administrator';
    if (adminEmailElement) adminEmailElement.textContent = user.email;
    if (welcomeMsgElement) welcomeMsgElement.textContent = `Welcome, ${user.fullName || user.name}`;
  }
}

// Call this on page load for protected pages
document.addEventListener('DOMContentLoaded', () => {
  const currentPath = window.location.pathname;

  // Public pages
  if (currentPath.includes('login.html') ||
    currentPath.includes('register.html') ||
    currentPath.includes('index.html')) {
    // If already logged in, redirect to dashboard
    if (isLoggedIn()) {
      const user = getCurrentUser();
      // Optional: Auto-redirect if trying to access login page while logged in
      // if (user.role === 'admin') window.location.href = 'admin.html';
      // else window.location.href = 'dashboard.html';
    }
    return;
  }

  // Admin pages
  if (currentPath.includes('admin') || currentPath.includes('admin-')) {
    requireAuth('admin');
  }
  // Student pages
  else if (currentPath.includes('dashboard') ||
    currentPath.includes('grievance') ||
    currentPath.includes('profile')) {
    requireAuth(); // Generic auth check, or strict 'student' check if preferred
  }

  // Load user info
  loadUserInfo();
});
