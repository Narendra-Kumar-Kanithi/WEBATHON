// ===========================
// ADMIN USER MANAGEMENT
// ===========================

function loadUsers() {
    const usersList = document.getElementById('usersList');
    if (!usersList) return;

    // fetch all keys from localstorage
    const users = [];

    // 1. Get currently logged in users (from 'currentUser' if needed, but mainly we want ALL registered users)
    // In this simple LS system, we might only have "currentUser" (the active one) 
    // OR we might have a 'users' array if we implemented a proper user store.
    // CHECK: auth.js auth logic implies we might not be storing ALL users in a single array yet. 
    // Let's assume we need to find them or creating a 'users' key is better.

    // REVISION: The current auth.js (viewed earlier) only stored 'currentUser' and 'authToken'.
    // It didn't seem to store a master list of users. 
    // TO FIX THIS properly, we need to ensure 'register.html' saves to a 'users' array.

    // HOWEVER, for now, let's see if we can find any "users" key or if we need to migrate.
    let allUsers = JSON.parse(localStorage.getItem('users') || '[]');

    // If empty, maybe seeding some mock data for demonstration if user wants "real" feel
    if (allUsers.length === 0) {
        // Temporary fallback or empty state
    }

    if (allUsers.length === 0) {
        usersList.innerHTML = '<tr><td colspan="7" class="empty-state">No registered users found.</td></tr>';
        return;
    }

    usersList.innerHTML = allUsers.map(user => `
    <tr>
      <td>${user.id || 'N/A'}</td>
      <td>${user.fullName || user.name}</td>
      <td>${user.email}</td>
      <td>
        <span class="badge badge-role ${user.role}">${user.role}</span>
      </td>
      <td><span class="status-badge active">Active</span></td>
      <td>${user.joinedDate || new Date().toLocaleDateString()}</td>
      <td>
        <button class="btn btn-sm btn-outline" onclick="editUser('${user.id}')">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteUser('${user.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

function editUser(userId) {
    let allUsers = JSON.parse(localStorage.getItem('users') || '[]');
    const user = allUsers.find(u => u.id === userId);

    if (!user) return;

    const newRole = prompt(`Update role for ${user.fullName} (student/faculty/admin):`, user.role);

    if (newRole && ['student', 'faculty', 'admin'].includes(newRole.toLowerCase())) {
        user.role = newRole.toLowerCase();
        localStorage.setItem('users', JSON.stringify(allUsers));

        // Also update if it's the current user logged in? 
        // Not strictly necessary unless they are editing themselves.

        alert('User role updated successfully!');
        loadUsers();
    } else if (newRole) {
        alert('Invalid role! Please enter student, faculty, or admin.');
    }
}

function deleteUser(userId) {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        let allUsers = JSON.parse(localStorage.getItem('users') || '[]');
        const newUsers = allUsers.filter(u => u.id !== userId);

        localStorage.setItem('users', JSON.stringify(newUsers));
        alert('User deleted successfully.');
        loadUsers();
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', loadUsers);
