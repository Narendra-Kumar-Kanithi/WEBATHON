// ===========================
// ADMIN GRIEVANCES PAGE
// ===========================

function loadAdminGrievances() {
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');
  displayAdminGrievancesList(allGrievances);

  // Setup filters
  document.getElementById('adminSearchInput')?.addEventListener('input', filterAdminGrievances);
  document.getElementById('adminStatusFilter')?.addEventListener('change', filterAdminGrievances);
  document.getElementById('adminCategoryFilter')?.addEventListener('change', filterAdminGrievances);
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

function displayAdminGrievancesList(grievances) {
  const container = document.getElementById('adminGrievancesList');

  if (!container) return;

  if (grievances.length === 0) {
    container.innerHTML = '<p class="empty-state">No grievances found.</p>';
    return;
  }

  container.innerHTML = grievances.map(grievance => `
    <div class="grievance-item ${grievance.status}" onclick="showAdminGrievanceDetail('${grievance.id}')">
      <div class="grievance-item-header">
        <h3 class="grievance-item-title">${grievance.title}</h3>
        <span class="status-badge ${grievance.status}">${grievance.status.replace('-', ' ').toUpperCase()}</span>
      </div>
      <div class="grievance-item-meta">
        <span>📋 ${grievance.id}</span>
        <span>📁 ${grievance.category}</span>
        <span>⚡ ${grievance.priority}</span>
        <span>📅 ${grievance.submittedDate}</span>
      </div>
      <p class="grievance-item-description">${grievance.description.substring(0, 150)}...</p>
    </div>
  `).join('');
}

function filterAdminGrievances() {
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');

  let grievances = allGrievances;

  const searchTerm = document.getElementById('adminSearchInput')?.value.toLowerCase() || '';
  const statusFilter = document.getElementById('adminStatusFilter')?.value || '';
  const categoryFilter = document.getElementById('adminCategoryFilter')?.value || '';

  grievances = grievances.filter(g => {
    const matchesSearch = g.title.toLowerCase().includes(searchTerm) || g.id.toLowerCase().includes(searchTerm);
    const matchesStatus = statusFilter === '' || g.status === statusFilter;
    const matchesCategory = categoryFilter === '' || g.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  displayAdminGrievancesList(grievances);
}

function showAdminGrievanceDetail(grievanceId) {
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');
  const grievance = allGrievances.find(g => g.id === grievanceId);

  if (!grievance) return;

  const detail = document.getElementById('adminGrievanceDetail');
  if (!detail) return;

  document.getElementById('adminDetailTitle').textContent = grievance.title;
  document.getElementById('adminDetailId').textContent = grievance.id;
  document.getElementById('adminDetailStatus').textContent = grievance.status.replace('-', ' ').toUpperCase();
  document.getElementById('adminDetailCategory').textContent = grievance.category;
  document.getElementById('adminDetailPriority').textContent = grievance.priority;
  document.getElementById('adminDetailDate').textContent = grievance.submittedDate;
  document.getElementById('adminDetailDescription').textContent = grievance.description;

  // Show Assigned To
  const assigneeElem = document.getElementById('adminDetailAssignee');
  if (assigneeElem) {
    assigneeElem.textContent = grievance.assignedTo || 'Unassigned';
    assigneeElem.style.color = grievance.assignedTo ? '#2c3e50' : '#7f8c8d';
    assigneeElem.style.fontWeight = grievance.assignedTo ? 'bold' : 'normal';
  }

  // Bind Assign Button
  const assignBtn = document.getElementById('btnAssign');
  if (assignBtn) {
    assignBtn.onclick = () => assignGrievance(grievance.id);
    assignBtn.textContent = grievance.assignedTo ? 'Reassign Handler' : 'Assign Handler';
  }

  // Display Attachments
  const attachmentsContainer = document.getElementById('adminDetailAttachments');
  if (attachmentsContainer) {
    attachmentsContainer.innerHTML = '';
    if (grievance.attachments && grievance.attachments.length > 0) {
      grievance.attachments.forEach(src => {
        if (src.startsWith('data:image')) {
          const img = document.createElement('img');
          img.src = src;
          img.className = 'attachment-thumb';
          img.onclick = () => window.open(src, '_blank');
          attachmentsContainer.appendChild(img);
        } else {
          const link = document.createElement('a');
          link.href = src;
          link.textContent = 'View File';
          link.className = 'attachment-link';
          attachmentsContainer.appendChild(link);
        }
      });
    } else {
      attachmentsContainer.innerHTML = '<p class="no-attachments" style="color: #888; font-style: italic;">No attachments</p>';
    }
  }

  detail.classList.remove('hidden');
}

function closeAdminDetail() {
  document.getElementById('adminGrievanceDetail').classList.add('hidden');
}

function assignGrievance(grievanceId) {
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');
  const grievanceIndex = allGrievances.findIndex(g => g.id === grievanceId);

  if (grievanceIndex === -1) return;

  const grievance = allGrievances[grievanceIndex];
  const currentAssignee = grievance.assignedTo || '';
  const assignee = prompt('Enter name of staff/department to assign:', currentAssignee);

  if (assignee !== null && assignee.trim() !== '') {
    // Update logic
    grievance.assignedTo = assignee;
    grievance.status = 'in-progress';
    grievance.updatedDate = new Date().toLocaleDateString();

    // Add to history
    if (!grievance.history) grievance.history = [];
    grievance.history.push({
      date: new Date().toLocaleDateString(),
      action: `Assigned to ${assignee}`,
      by: 'Admin',
      message: `Your grievance has been assigned to ${assignee} for resolution.`
    });

    // Save Global
    allGrievances[grievanceIndex] = grievance;
    localStorage.setItem('grievances', JSON.stringify(allGrievances));

    // Sync with User Storage (Iterate all users to find owner)
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('grievances_')) {
        let userGrievances = JSON.parse(localStorage.getItem(key));
        let userGIndex = userGrievances.findIndex(g => g.id === grievanceId);
        if (userGIndex !== -1) {
          userGrievances[userGIndex] = grievance; // Update the user's copy
          localStorage.setItem(key, JSON.stringify(userGrievances));
          break;
        }
      }
    }

    alert(`Grievance successfully assigned to ${assignee}`);

    // Refresh UI
    showAdminGrievanceDetail(grievanceId);
    loadAdminGrievances();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('adminGrievancesList')) {
    loadAdminGrievances();
  }
});
