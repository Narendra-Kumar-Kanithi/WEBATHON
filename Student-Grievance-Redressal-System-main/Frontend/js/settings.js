// ===========================
// SETTINGS & HELPER MODULE
// ===========================

function saveSettings() {
  const settings = {
    emailNotifications: document.getElementById('emailNotify')?.checked,
    smsNotifications: document.getElementById('smsNotify')?.checked,
    theme: document.getElementById('theme')?.value,
    language: document.getElementById('language')?.value
  };

  localStorage.setItem('appSettings', JSON.stringify(settings));
  alert('Settings saved successfully!');
}

function resetSettings() {
  if (confirm('Reset all settings to default?')) {
    localStorage.removeItem('appSettings');
    alert('Settings reset to defaults.');
    location.reload();
  }
}

function exportData() {
  const user = getCurrentUser();
  const userGrievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');
  
  const dataStr = JSON.stringify(userGrievances, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `grievances_${user.id}.json`;
  link.click();
}

// Utility functions
function formatDate(date) {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase();
}

function generateId() {
  return 'ID-' + Math.random().toString(36).substr(2, 9).toUpperCase();
}
