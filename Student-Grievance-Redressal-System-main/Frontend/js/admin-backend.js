// ===========================
// UPDATED ADMIN MODULE
// With Backend Integration
// ===========================

let allGrievances = [];
let adminChartInstances = {};

/**
 * Load Admin Dashboard from Backend
 */
function loadAdminDashboard() {
  makeAuthenticatedRequest('/admin.php?action=dashboard_stats')
    .then(data => {
      if (data.status === 'success') {
        const stats = data.data;

        document.getElementById('totalGrievances').textContent = stats.total_grievances;
        document.getElementById('pendingCount').textContent = stats.by_status['pending'] || 0;
        document.getElementById('inProgressCount').textContent = stats.by_status['in-progress'] || 0;
        document.getElementById('totalUsers').textContent = stats.total_users;

        // Load grievances
        loadAdminGrievances();
        initializeCharts();
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Load Admin Grievances
 */
function loadAdminGrievances() {
  makeAuthenticatedRequest('/grievances.php?action=get_all')
    .then(data => {
      if (data.status === 'success') {
        allGrievances = data.data.grievances;
        displayRecentGrievancesAdmin(allGrievances.slice(-10).reverse());
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Display Recent Grievances (Admin)
 */
function displayRecentGrievancesAdmin(grievances) {
  const tbody = document.getElementById('grievancesList');
  
  if (!tbody) return;

  if (grievances.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No grievances yet</td></tr>';
    return;
  }

  tbody.innerHTML = grievances.map(grievance => `
    <tr>
      <td>${grievance.grievance_id}</td>
      <td>${grievance.title.substring(0, 30)}...</td>
      <td>${grievance.category}</td>
      <td><span class="status-badge ${grievance.status}">${grievance.status.replace('-', ' ').toUpperCase()}</span></td>
      <td><strong>${grievance.priority}</strong></td>
      <td>${new Date(grievance.created_at).toLocaleDateString()}</td>
      <td>
        <button class="btn btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.9rem;" onclick="updateGrievanceStatus('${grievance.grievance_id}')">
          Update
        </button>
      </td>
    </tr>
  `).join('');
}

/**
 * Initialize Charts
 */
function initializeCharts() {
  makeAuthenticatedRequest('/admin.php?action=get_category_distribution')
    .then(data => {
      if (data.status === 'success') {
        const categoryCtx = document.getElementById('categoryChart');
        if (categoryCtx && adminChartInstances.categoryChart) {
          adminChartInstances.categoryChart.destroy();
        }

        const distribution = data.data.distribution;
        const labels = distribution.map(d => d.category);
        const counts = distribution.map(d => d.count);

        adminChartInstances.categoryChart = new Chart(categoryCtx, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: counts,
              backgroundColor: [
                '#667eea',
                '#764ba2',
                '#f39c12',
                '#3498db',
                '#27ae60',
                '#e74c3c'
              ]
            }]
          },
          options: {
            responsive: true,
            plugins: {
              legend: {
                position: 'bottom'
              }
            }
          }
        });
      }
    })
    .catch(error => console.error('Error:', error));

  makeAuthenticatedRequest('/admin.php?action=get_status_distribution')
    .then(data => {
      if (data.status === 'success') {
        const statusCtx = document.getElementById('statusChart');
        if (statusCtx && adminChartInstances.statusChart) {
          adminChartInstances.statusChart.destroy();
        }

        const distribution = data.data.distribution;
        const labels = distribution.map(d => d.status.replace('-', ' ').toUpperCase());
        const counts = distribution.map(d => d.count);

        adminChartInstances.statusChart = new Chart(statusCtx, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [{
              label: 'Count',
              data: counts,
              backgroundColor: '#667eea'
            }]
          },
          options: {
            responsive: true,
            indexAxis: 'y',
            plugins: {
              legend: {
                display: false
              }
            }
          }
        });
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Update Grievance Status
 */
function updateGrievanceStatus(grievanceId) {
  const newStatus = prompt('Enter new status (pending/acknowledged/in-progress/resolved/rejected):', 'in-progress');
  
  if (!newStatus) return;

  const comment = prompt('Add a comment:');
  if (!comment) return;

  const validStatuses = ['pending', 'acknowledged', 'in-progress', 'resolved', 'rejected'];
  if (!validStatuses.includes(newStatus)) {
    alert('Invalid status. Use: pending, acknowledged, in-progress, resolved, or rejected');
    return;
  }

  makeAuthenticatedRequest('/grievances.php?action=update_status', {
    method: 'POST',
    body: JSON.stringify({
      grievance_id: grievanceId,
      status: newStatus,
      comment: comment
    })
  })
  .then(data => {
    if (data.status === 'success') {
      alert('Grievance status updated successfully!');
      loadAdminDashboard();
    } else {
      alert('Error: ' + data.message);
    }
  })
  .catch(error => console.error('Error:', error));
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('grievancesList')) {
    loadAdminDashboard();
  }
});
