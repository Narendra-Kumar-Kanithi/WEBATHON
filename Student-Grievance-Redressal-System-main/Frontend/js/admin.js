// ===========================
// ADMIN DASHBOARD MODULE
// ===========================

let allGrievances = [];
let adminChartInstances = {};

function loadAdminDashboard() {
  // Get all grievances from localStorage
  allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');

  // Calculate statistics
  const total = allGrievances.length;
  const pending = allGrievances.filter(g => g.status === 'pending').length;
  const inProgress = allGrievances.filter(g => g.status === 'in-progress').length;
  const users = Object.keys(localStorage).filter(k => k.startsWith('grievances_')).length;

  // Update stats
  document.getElementById('totalGrievances').textContent = total;
  document.getElementById('pendingCount').textContent = pending;
  document.getElementById('inProgressCount').textContent = inProgress;
  document.getElementById('totalUsers').textContent = users;

  // Display recent grievances
  displayRecentGrievancesAdmin(allGrievances.slice(-10).reverse());

  // Initialize charts
  initializeCharts();
}

function displayRecentGrievancesAdmin(grievances) {
  const tbody = document.getElementById('grievancesList');

  if (!tbody) return;

  if (grievances.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No grievances yet</td></tr>';
    return;
  }

  tbody.innerHTML = grievances.map(grievance => `
    <tr>
      <td>${grievance.id}</td>
      <td>${grievance.title.substring(0, 30)}...</td>
      <td>${grievance.category}</td>
      <td><span class="status-badge ${grievance.status}">${grievance.status.replace('-', ' ').toUpperCase()}</span></td>
      <td><strong>${grievance.priority}</strong></td>
      <td>${grievance.submittedDate}</td>
      <td>
        <button class="btn btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.9rem;" onclick="updateGrievanceStatus('${grievance.id}')">
          Update
        </button>
      </td>
    </tr>
  `).join('');
}

function initializeCharts() {
  // Category Chart
  const categoryCtx = document.getElementById('categoryChart');
  const statusCtx = document.getElementById('statusChart');

  if (!categoryCtx || !statusCtx) return;

  // Calculate category distribution
  const categories = {};
  allGrievances.forEach(g => {
    categories[g.category] = (categories[g.category] || 0) + 1;
  });

  // Calculate status distribution
  const statuses = {};
  allGrievances.forEach(g => {
    statuses[g.status] = (statuses[g.status] || 0) + 1;
  });

  // Destroy existing charts if they exist
  if (adminChartInstances.categoryChart) {
    adminChartInstances.categoryChart.destroy();
  }
  if (adminChartInstances.statusChart) {
    adminChartInstances.statusChart.destroy();
  }

  // Category Chart
  adminChartInstances.categoryChart = new Chart(categoryCtx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(categories),
      datasets: [{
        data: Object.values(categories),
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

  // Status Chart
  adminChartInstances.statusChart = new Chart(statusCtx, {
    type: 'bar',
    data: {
      labels: Object.keys(statuses).map(s => s.replace('-', ' ').toUpperCase()),
      datasets: [{
        label: 'Count',
        data: Object.values(statuses),
        backgroundColor: [
          '#fff3cd',
          '#cfe2ff',
          '#d1e7dd'
        ]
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

function updateGrievanceStatus(grievanceId) {
  const newStatus = prompt('Enter new status (pending/in-progress/resolved/rejected):', 'in-progress');

  if (!newStatus) return;

  const validStatuses = ['pending', 'in-progress', 'resolved', 'rejected'];
  if (!validStatuses.includes(newStatus)) {
    alert('Invalid status. Use: pending, in-progress, resolved, or rejected');
    return;
  }

  // Find and update grievance
  const grievance = allGrievances.find(g => g.id === grievanceId);
  if (grievance) {
    grievance.status = newStatus;
    grievance.updatedDate = new Date().toLocaleDateString();

    localStorage.setItem('grievances', JSON.stringify(allGrievances));
    alert('Grievance status updated successfully!');
    loadAdminDashboard();
  }
}

function exportToExcel() {
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');

  if (allGrievances.length === 0) {
    alert('No data to export!');
    return;
  }

  // Define CSV headers
  const headers = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Date Submitted', 'Description'];

  // Map data to CSV rows
  const rows = allGrievances.map(g => [
    g.id,
    `"${g.title.replace(/"/g, '""')}"`, // Escape quotes
    g.category,
    g.priority,
    g.status,
    g.submittedDate,
    `"${g.description.replace(/"/g, '""').replace(/\n/g, ' ')}"` // Escape quotes and newlines
  ]);

  // Combine headers and rows
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  // Create download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', 'grievances_export.csv');
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('grievancesList')) {
    loadAdminDashboard();
  }
});
