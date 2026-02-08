// ===========================
// PROFILE MODULE
// ===========================

function loadProfile() {
  const user = getCurrentUser();
  if (!user) return;

  // Display user info
  const username = user.fullName || user.name || user.email.split('@')[0];

  document.getElementById('userName').textContent = username;
  document.getElementById('userRole').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
  document.getElementById('displayName').textContent = username;
  document.getElementById('displayEmail').textContent = user.email;
  document.getElementById('displayRollNumber').textContent = user.id;

  // Load edit form
  document.getElementById('editName').value = username;
  document.getElementById('editPhone').value = localStorage.getItem(`phone_${user.id}`) || '';
  document.getElementById('editRollNumber').value = user.id;
}

function editProfile() {
  document.getElementById('editModal').classList.remove('hidden');
}

function closeEditModal() {
  document.getElementById('editModal').classList.add('hidden');
}

function saveProfile(event) {
  event.preventDefault();

  const user = getCurrentUser();
  const newName = document.getElementById('editName').value;
  const newPhone = document.getElementById('editPhone').value;

  // Update user data
  user.fullName = newName;
  localStorage.setItem('currentUser', JSON.stringify(user));
  localStorage.setItem(`phone_${user.id}`, newPhone);

  // Update display
  loadProfile();
  closeEditModal();

  alert('Profile updated successfully!');
}

function changePassword() {
  document.getElementById('passwordModal').classList.remove('hidden');
}

function closePasswordModal() {
  document.getElementById('passwordModal').classList.add('hidden');
}

function updatePassword(event) {
  event.preventDefault();

  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmNewPassword').value;

  if (newPassword !== confirmPassword) {
    alert('New passwords do not match!');
    return;
  }

  if (newPassword.length < 6) {
    alert('Password must be at least 6 characters long!');
    return;
  }

  // Simulate password change
  localStorage.setItem('password_changed', 'true');

  alert('Password changed successfully!');
  closePasswordModal();
  document.getElementById('passwordForm').reset();
}

function twoFactorAuth() {
  alert('Two-factor authentication setup coming soon!');
}

function savePreferences() {
  const user = getCurrentUser();
  const checkboxes = document.querySelectorAll('.preference-list input[type="checkbox"]');

  const preferences = {
    emailUpdates: checkboxes[0].checked,
    smsNotifications: checkboxes[1].checked,
    weeklyEmail: checkboxes[2].checked
  };

  localStorage.setItem(`preferences_${user.id}`, JSON.stringify(preferences));
  alert('Preferences saved successfully!');
}

function deleteAccount() {
  if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
    if (confirm('This will permanently delete all your data. Continue?')) {
      const user = getCurrentUser();
      localStorage.removeItem(`grievances_${user.id}`);
      localStorage.removeItem('authToken');
      localStorage.removeItem('currentUser');
      alert('Account deleted successfully.');
      window.location.href = 'login.html';
    }
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('displayName')) {
    loadProfile();
  }
});
