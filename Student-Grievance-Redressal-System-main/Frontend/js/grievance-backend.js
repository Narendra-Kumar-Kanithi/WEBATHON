// ===========================
// UPDATED GRIEVANCE MODULE
// With Backend Integration
// ===========================

/**
 * Handle Grievance Submission with Backend
 */
function handleSubmitGrievance(event) {
  event.preventDefault();

  const grievanceTitle = document.getElementById('grievanceTitle').value;
  const category = document.getElementById('category').value;
  const priority = document.getElementById('priority').value;
  const grievanceDate = document.getElementById('grievanceDate').value;
  const description = document.getElementById('description').value;
  const contactPreference = document.querySelector('input[name="contact"]:checked').value;

  if (!grievanceTitle || !category || !grievanceDate || !description) {
    showError('Please fill in all required fields');
    return;
  }

  // Show loading state
  const btn = event.target.querySelector('button[type="submit"]');
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Submitting...';

  // Send to backend
  makeAuthenticatedRequest('/grievances.php?action=submit', {
    method: 'POST',
    body: JSON.stringify({
      title: grievanceTitle,
      category: category,
      priority: priority,
      date_of_incident: grievanceDate,
      description: description,
      contact_preference: contactPreference
    })
  })
  .then(data => {
    btn.disabled = false;
    btn.textContent = originalText;

    if (data.status === 'success') {
      // Show success message
      document.getElementById('successMessage').classList.remove('hidden');
      document.getElementById('grievanceId').textContent = `Grievance ID: ${data.data.grievance_id}`;
      
      // Reset form
      document.getElementById('grievanceForm').reset();
      document.getElementById('errorMessage').classList.add('hidden');

      console.log('Grievance submitted:', data);
    } else {
      showError(data.message);
    }
  })
  .catch(error => {
    btn.disabled = false;
    btn.textContent = originalText;
    showError('Error submitting grievance: ' + error);
    console.error('Error:', error);
  });
}

/**
 * Show error message
 */
function showError(message) {
  const errorMessage = document.getElementById('errorMessage');
  if (errorMessage) {
    document.getElementById('errorText').textContent = message;
    errorMessage.classList.remove('hidden');
  }
}

/**
 * Load user's grievances from backend
 */
function loadMyGrievances() {
  const user = getCurrentUser();
  if (!user) return;

  makeAuthenticatedRequest('/grievances.php?action=get_user_grievances')
    .then(data => {
      if (data.status === 'success') {
        displayGrievancesList(data.data.grievances);
        setupFilters(data.data.grievances);
      } else {
        console.error('Error loading grievances:', data.message);
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Display grievances list
 */
function displayGrievancesList(grievances) {
  const container = document.getElementById('grievancesList');
  
  if (!container) return;

  if (grievances.length === 0) {
    container.innerHTML = '<p class="empty-state">No grievances found. <a href="grievance.html">Submit a new grievance</a></p>';
    return;
  }

  container.innerHTML = grievances.map(grievance => `
    <div class="grievance-item ${grievance.status}" onclick="showGrievanceDetail('${grievance.grievance_id}')">
      <div class="grievance-item-header">
        <h3 class="grievance-item-title">${grievance.title}</h3>
        <span class="status-badge ${grievance.status}">${grievance.status.replace('-', ' ').toUpperCase()}</span>
      </div>
      <div class="grievance-item-meta">
        <span>📋 ${grievance.grievance_id}</span>
        <span>📁 ${grievance.category}</span>
        <span>⚡ ${grievance.priority}</span>
        <span>📅 ${new Date(grievance.created_at).toLocaleDateString()}</span>
      </div>
      <p class="grievance-item-description">${grievance.description.substring(0, 150)}...</p>
    </div>
  `).join('');
}

/**
 * Setup filters
 */
function setupFilters(allGrievances) {
  document.getElementById('searchInput')?.addEventListener('input', () => filterGrievances(allGrievances));
  document.getElementById('statusFilter')?.addEventListener('change', () => filterGrievances(allGrievances));
  document.getElementById('categoryFilter')?.addEventListener('change', () => filterGrievances(allGrievances));
}

/**
 * Filter grievances
 */
function filterGrievances(grievances) {
  const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const statusFilter = document.getElementById('statusFilter')?.value || '';
  const categoryFilter = document.getElementById('categoryFilter')?.value || '';

  let filtered = grievances.filter(g => {
    const matchesSearch = g.title.toLowerCase().includes(searchTerm) || g.grievance_id.toLowerCase().includes(searchTerm);
    const matchesStatus = statusFilter === '' || g.status === statusFilter;
    const matchesCategory = categoryFilter === '' || g.category === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });

  displayGrievancesList(filtered);
}

/**
 * Show grievance detail
 */
function showGrievanceDetail(grievanceId) {
  makeAuthenticatedRequest(`/grievances.php?action=get_detail&id=${grievanceId}`)
    .then(data => {
      if (data.status === 'success') {
        const grievance = data.data.grievance;
        const updates = data.data.updates;

        document.getElementById('detailTitle').textContent = grievance.title;
        document.getElementById('detailId').textContent = grievance.grievance_id;
        document.getElementById('detailStatus').textContent = grievance.status.replace('-', ' ').toUpperCase();
        document.getElementById('detailStatus').className = `status-badge ${grievance.status}`;
        document.getElementById('detailCategory').textContent = grievance.category;
        document.getElementById('detailPriority').textContent = grievance.priority;
        document.getElementById('detailDate').textContent = new Date(grievance.created_at).toLocaleDateString();
        document.getElementById('detailUpdated').textContent = new Date(grievance.updated_at).toLocaleDateString();
        document.getElementById('detailAssigned').textContent = grievance.assigned_name || 'Pending Allocation';
        document.getElementById('detailDescription').textContent = grievance.description;

        // Display updates
        const commentsHtml = updates.map(update => `
          <div class="comment-item">
            <div class="comment-meta">
              <span><strong>${update.full_name}</strong></span>
              <span>${new Date(update.created_at).toLocaleDateString()}</span>
            </div>
            <p class="comment-text">${update.update_text}</p>
          </div>
        `).join('');
        
        document.getElementById('detailComments').innerHTML = commentsHtml;
        
        document.getElementById('grievanceDetail').classList.remove('hidden');
      } else {
        alert('Error loading grievance: ' + data.message);
      }
    })
    .catch(error => console.error('Error:', error));
}

/**
 * Close detail
 */
function closeDetail() {
  document.getElementById('grievanceDetail').classList.add('hidden');
}

/**
 * Character count listeners
 */
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('grievancesList')) {
    loadMyGrievances();
  }

  const titleInput = document.getElementById('grievanceTitle');
  const titleCount = document.getElementById('titleCount');
  
  if (titleInput) {
    titleInput.addEventListener('input', () => {
      titleCount.textContent = titleInput.value.length + '/100';
    });
  }

  const descInput = document.getElementById('description');
  const descCount = document.getElementById('descriptionCount');
  
  if (descInput) {
    descInput.addEventListener('input', () => {
      descCount.textContent = descInput.value.length + '/2000';
    });
  }
});
