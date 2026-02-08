// ===========================
// TRACKING MODULE
// ===========================

function searchGrievance() {
  const grievanceId = document.getElementById('grievanceIdInput').value.trim().toUpperCase();

  if (!grievanceId) {
    alert('Please enter a grievance ID');
    return;
  }

  // Search in global storage (more reliable)
  let grievance = null;
  const allGrievances = JSON.parse(localStorage.getItem('grievances') || '[]');
  grievance = allGrievances.find(g => g.id === grievanceId);

  // Fallback to user storage if not found (just in case)
  if (!grievance) {
    const user = getCurrentUser();
    if (user) {
      const userGrievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');
      grievance = userGrievances.find(g => g.id === grievanceId);
    }
  }

  if (!grievance) {
    document.getElementById('notFound').classList.remove('hidden');
    document.getElementById('trackingResult').classList.add('hidden');
    return;
  }

  // Hide not found message
  document.getElementById('notFound').classList.add('hidden');

  // Generate realistic status progression
  let timelineStates = {
    submitted: true,
    acknowledged: grievance.status !== 'pending',
    assigned: grievance.status === 'in-progress' || grievance.status === 'resolved',
    resolved: grievance.status === 'resolved'
  };

  // Calculate progress
  let progress = 25;
  if (timelineStates.acknowledged) progress = 50;
  if (timelineStates.assigned) progress = 75;
  if (timelineStates.resolved) progress = 100;

  // Get status colors
  let statusColor = 'pending';
  if (grievance.status === 'in-progress') statusColor = 'in-progress';
  if (grievance.status === 'resolved') statusColor = 'resolved';

  // Display tracking info
  document.getElementById('trackTitle').textContent = grievance.title;
  document.getElementById('trackStatus').textContent = grievance.status.replace('-', ' ').toUpperCase();
  document.getElementById('trackStatus').className = `status-badge ${statusColor}`;
  document.getElementById('trackId').textContent = grievance.id;
  document.getElementById('trackCategory').textContent = grievance.category;
  document.getElementById('trackPriority').textContent = grievance.priority.toUpperCase();
  document.getElementById('trackDate').textContent = grievance.submittedDate;
  document.getElementById('trackIncidentDate').textContent = grievance.date; // Incident Date

  // Helper: Calculate estimated resolution date based on priority
  function calculateEstimatedDate(submittedDate, priority) {
    const date = new Date(submittedDate);
    let daysToAdd = 14; // Default Low

    const p = priority ? priority.toLowerCase() : 'low';

    if (p === 'high') {
      daysToAdd = 3;
    } else if (p === 'medium') {
      daysToAdd = 7;
    } else {
      daysToAdd = 14;
    }

    date.setDate(date.getDate() + daysToAdd);
    return date.toLocaleDateString();
  }
  // Calculate Resolution SLA based on Priority
  let slaDays = 7; // Default Medium
  if (grievance.priority === 'high') slaDays = 3;
  if (grievance.priority === 'low') slaDays = 14;

  if (grievance.status === 'resolved') {
    document.getElementById('trackResolutionTime').textContent = `Resolved on ${grievance.updatedDate}`;
    document.getElementById('trackResolutionTime').style.color = 'green';
  } else {
    document.getElementById('trackResolutionTime').textContent = `${slaDays} Days (Estimated)`;
  }

  // Timeline Logic
  document.getElementById('timelineSubmitted').textContent = grievance.submittedDate;
  document.getElementById('timelineSubmitted').parentElement.previousElementSibling.classList.add('completed');

  // Acknowledged
  const ackElem = document.getElementById('timelineAcknowledged');
  if (grievance.status !== 'pending') {
    ackElem.classList.remove('hidden');
    ackElem.querySelector('.timeline-dot').classList.add('completed');
    // For demo, assume ACK happens same day or next day
    ackElem.querySelector('p').textContent = `Processed on ${grievance.updatedDate}`;
  } else {
    ackElem.classList.remove('hidden');
    ackElem.querySelector('.timeline-dot').classList.remove('completed');
    ackElem.querySelector('p').textContent = 'Pending Review';
  }

  // Assigned
  const assignElem = document.getElementById('timelineAssigned');
  if (grievance.status === 'in-progress' || grievance.status === 'resolved') {
    assignElem.classList.remove('hidden');
    assignElem.querySelector('.timeline-dot').classList.add('completed');
    assignElem.querySelector('p').textContent = `Investigation Started`;
  } else {
    assignElem.classList.remove('hidden');
    assignElem.querySelector('.timeline-dot').classList.remove('completed');
    assignElem.querySelector('p').textContent = 'Pending Assignment';
  }

  // Resolved
  const resolveElem = document.getElementById('timelineResolved');
  if (grievance.status === 'resolved') {
    resolveElem.classList.remove('hidden');
    resolveElem.querySelector('.timeline-dot').classList.add('completed');
    resolveElem.querySelector('p').textContent = `Resolved on ${grievance.updatedDate}`;
  } else {
    resolveElem.classList.remove('hidden');
    resolveElem.querySelector('.timeline-dot').classList.remove('completed');
    resolveElem.querySelector('p').textContent = `Est. Completion within ${slaDays} days`;
  }

  // Progress bar
  document.getElementById('progressFill').style.width = progress + '%';
  document.getElementById('progressText').textContent = `${progress}% Complete`;

  // Attachments
  const attachmentsContainer = document.getElementById('trackAttachments');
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
      attachmentsContainer.innerHTML = '<p class="no-attachments">No attachments uploaded</p>';
    }
  }

  // Notes
  const notes = generateStatusNotes(grievance);
  document.getElementById('trackNotes').innerHTML = notes;

  // Show result
  document.getElementById('trackingResult').classList.remove('hidden');
}

function generateStatusNotes(grievance) {
  let notes = '';

  notes += `
    <div class="note-item">
      <div class="note-date">${grievance.submittedDate} - System</div>
      <div class="note-text">Grievance received and registered in the system.</div>
    </div>
  `;

  if (grievance.status !== 'pending') {
    const ackDate = new Date(grievance.submittedDate);
    ackDate.setDate(ackDate.getDate() + 1);

    notes += `
      <div class="note-item">
        <div class="note-date">${ackDate.toLocaleDateString()} - Support Team</div>
        <div class="note-text">Your grievance has been acknowledged and added to the processing queue.</div>
      </div>
    `;
  }

  if (grievance.status === 'in-progress' || grievance.status === 'resolved') {
    const assignDate = new Date(grievance.submittedDate);
    assignDate.setDate(assignDate.getDate() + 3);

    notes += `
      <div class="note-item">
        <div class="note-date">${assignDate.toLocaleDateString()} - Admin</div>
        <div class="note-text">Your grievance has been assigned to a handler for investigation.</div>
      </div>
    `;
  }

  if (grievance.status === 'resolved') {
    const resolveDate = new Date(grievance.submittedDate);
    resolveDate.setDate(resolveDate.getDate() + 7);

    notes += `
      <div class="note-item">
        <div class="note-date">${resolveDate.toLocaleDateString()} - Admin</div>
        <div class="note-text">Your grievance has been resolved. Please contact support if you have any further concerns.</div>
      </div>
    `;
  }

  return notes;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('grievanceIdInput')) {
    document.getElementById('grievanceIdInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') searchGrievance();
    });
  }
});
