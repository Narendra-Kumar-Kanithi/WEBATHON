// ===========================
// UPDATED DASHBOARD MODULE
// With Backend Integration
// ===========================

/**
 * Load Dashboard from Backend
 */
function loadDashboard() {
  const user = getCurrentUser();
  if (!user) return;

  makeAuthenticatedRequest('/grievances.php?action=get_user_grievances')
    .then(data => {
      if (data.status === 'success') {
        const grievances = data.data.grievances;

        // Calculate stats
        const total = grievances.length;
        const pending = grievances.filter(g => g.status === 'pending').length;
        const inProgress = grievances.filter(g => g.status === 'in-progress').length;
        const resolved = grievances.filter(g => g.status === 'resolved').length;

        // Update stats
        document.getElementById('totalGrievances').textContent = total;
        document.getElementById('pendingGrievances').textContent = pending;
        document.getElementById('inProgressGrievances').textContent = inProgress;
        document.getElementById('resolvedGrievances').textContent = resolved;

        // Display recent grievances
        displayRecentGrievances(grievances.slice(-5).reverse());
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Display Recent Grievances
 */
function displayRecentGrievances(grievances) {
  const container = document.getElementById('recentGrievances');
  
  if (!container) return;

  if (grievances.length === 0) {
    container.innerHTML = '<p class="empty-state">No grievances yet. <a href="grievance.html">Submit one</a></p>';
    return;
  }

  container.innerHTML = grievances.map(grievance => `
    <div class="grievance-item ${grievance.status}">
      <div class="grievance-header">
        <h3 class="grievance-title">${grievance.title}</h3>
        <span class="status-badge ${grievance.status}">${grievance.status.replace('-', ' ').toUpperCase()}</span>
      </div>
      <div class="grievance-meta">
        <span>ID: ${grievance.grievance_id}</span>
        <span>Category: ${grievance.category}</span>
        <span>Priority: ${grievance.priority}</span>
        <span>${new Date(grievance.created_at).toLocaleDateString()}</span>
      </div>
      <p class="grievance-meta">${grievance.description.substring(0, 100)}...</p>
    </div>
  `).join('');
}

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('recentGrievances')) {
    loadDashboard();
  }
});
