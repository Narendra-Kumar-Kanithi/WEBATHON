// ===========================
// MY GRIEVANCES MODULE
// ===========================

function loadMyGrievances() {
  const user = getCurrentUser();
  if (!user) return;

  const userGrievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');
  displayGrievancesList(userGrievances);

  // Setup filters
  document.getElementById('searchInput')?.addEventListener('input', filterGrievances);
  document.getElementById('statusFilter')?.addEventListener('change', filterGrievances);
  document.getElementById('categoryFilter')?.addEventListener('change', filterGrievances);
}

function displayGrievancesList(grievances) {
  const container = document.getElementById('grievancesList');

  if (!container) return;

  if (grievances.length === 0) {
    container.innerHTML = '<p class="empty-state">No grievances found. <a href="grievance.html">Submit a new grievance</a></p>';
    return;
  }

  container.innerHTML = grievances.map(grievance => `
    <div class="grievance-item ${grievance.status}" onclick="showGrievanceDetail('${grievance.id}')">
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

function filterGrievances() {
  const user = getCurrentUser();
  if (!user) return;

  let grievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');

  const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const statusFilter = document.getElementById('statusFilter')?.value || '';
  const categoryFilter = document.getElementById('categoryFilter')?.value || '';

  grievances = grievances.filter(g => {
    const matchesSearch = g.title.toLowerCase().includes(searchTerm) || g.id.toLowerCase().includes(searchTerm);
    const matchesStatus = statusFilter === '' || g.status === statusFilter;
    const matchesCategory = categoryFilter === '' || g.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  displayGrievancesList(grievances);
}

function showGrievanceDetail(grievanceId) {
  const user = getCurrentUser();
  if (!user) return;

  const userGrievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');
  const grievance = userGrievances.find(g => g.id === grievanceId);

  if (!grievance) return;

  const detail = document.getElementById('grievanceDetail');
  if (!detail) return;

  document.getElementById('detailTitle').textContent = grievance.title;
  document.getElementById('detailId').textContent = grievance.id;
  document.getElementById('detailStatus').textContent = grievance.status.replace('-', ' ').toUpperCase();
  document.getElementById('detailStatus').className = `status-badge ${grievance.status}`;
  document.getElementById('detailCategory').textContent = grievance.category;
  document.getElementById('detailPriority').textContent = grievance.priority;
  document.getElementById('detailDate').textContent = grievance.submittedDate;
  document.getElementById('detailUpdated').textContent = grievance.updatedDate;
  document.getElementById('detailAssigned').textContent = grievance.assignedTo || 'Pending Allocation';
  document.getElementById('detailAssigned').style.color = grievance.assignedTo ? '#27ae60' : '#7f8c8d';
  document.getElementById('detailAssigned').style.fontWeight = grievance.assignedTo ? 'bold' : 'normal';
  document.getElementById('detailDescription').textContent = grievance.description;

  // Display Attachments
  const attachmentsContainer = document.getElementById('detailAttachments');
  if (attachmentsContainer) {
    attachmentsContainer.innerHTML = ''; // Clear previous
    if (grievance.attachments && grievance.attachments.length > 0) {
      grievance.attachments.forEach(src => {
        // Check if it's an image or other file type (simplified logic)
        if (src.startsWith('data:image')) {
          const img = document.createElement('img');
          img.src = src;
          img.className = 'attachment-thumb';
          img.onclick = () => window.open(src, '_blank');
          attachmentsContainer.appendChild(img);
        } else {
          const link = document.createElement('a');
          link.href = src;
          link.textContent = 'Download Attachment';
          link.className = 'attachment-link';
          link.download = 'attachment';
          attachmentsContainer.appendChild(link);
        }
      });
    } else {
      attachmentsContainer.innerHTML = '<p class="no-attachments">No attachments</p>';
    }
  }

  // Generate Activity Log / Comments
  let commentsHtml = '';

  // 1. Initial Submission Log
  commentsHtml += `
    <div class="comment-item">
      <div class="comment-meta">
        <span><strong>System</strong></span>
        <span>${grievance.submittedDate}</span>
      </div>
      <p class="comment-text">Grievance submitted successfully.</p>
    </div>
  `;

  // 2. Dynamic History (Assigned, Updated, etc.)
  if (grievance.history && grievance.history.length > 0) {
    grievance.history.forEach(log => {
      commentsHtml += `
        <div class="comment-item" style="border-left: 3px solid #667eea; background: #f8f9fa;">
          <div class="comment-meta">
            <span><strong>${log.by || 'Admin'}</strong></span>
            <span>${log.date}</span>
          </div>
          <p class="comment-text">${log.message || log.action}</p>
        </div>
      `;
    });
  }

  document.getElementById('detailComments').innerHTML = commentsHtml;

  detail.classList.remove('hidden');
}

function closeDetail() {
  document.getElementById('grievanceDetail').classList.add('hidden');
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('grievancesList')) {
    loadMyGrievances();
  }
});
