// ===========================
// GRIEVANCE SUBMISSION MODULE
// ===========================

let grievancesData = [];

// Handle Grievance Submission
async function handleSubmitGrievance(event) {
  event.preventDefault();

  const grievanceTitle = document.getElementById('grievanceTitle').value;
  const category = document.getElementById('category').value;
  const priority = document.getElementById('priority').value;
  const grievanceDate = document.getElementById('grievanceDate').value;
  const description = document.getElementById('description').value;
  const contactPreference = document.querySelector('input[name="contact"]:checked').value;
  const attachmentInput = document.getElementById('attachment');

  if (!grievanceTitle || !category || !grievanceDate || !description) {
    showError('Please fill in all required fields');
    return;
  }

  // Process attachments
  let attachments = [];
  if (attachmentInput.files.length > 0) {
    try {
      attachments = await Promise.all(
        Array.from(attachmentInput.files).map(file => readFileAsBase64(file))
      );
    } catch (error) {
      showError('Error reading files. Please try again.');
      return;
    }
  }

  const grievanceData = {
    id: 'GMS-' + String(Date.now()).slice(-6),
    title: grievanceTitle,
    category: category,
    priority: priority,
    date: grievanceDate,
    description: description,
    contact: contactPreference,
    status: 'pending',
    submittedDate: new Date().toLocaleDateString(),
    updatedDate: new Date().toLocaleDateString(),
    attachments: attachments // Store Base64 strings
  };

  try {
    // Save to localStorage
    let grievances = JSON.parse(localStorage.getItem('grievances') || '[]');
    grievances.push(grievanceData);
    localStorage.setItem('grievances', JSON.stringify(grievances));

    // Get current user
    const user = getCurrentUser();
    let userGrievances = JSON.parse(localStorage.getItem(`grievances_${user.id}`) || '[]');
    userGrievances.push(grievanceData);
    localStorage.setItem(`grievances_${user.id}`, JSON.stringify(userGrievances));

    // Show success message
    document.getElementById('successMessage').classList.remove('hidden');
    document.getElementById('grievanceId').textContent = `Grievance ID: ${grievanceData.id}`;

    // Reset form
    document.getElementById('grievanceForm').reset();
    document.getElementById('errorMessage').classList.add('hidden');

    console.log('Grievance submitted:', grievanceData);
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      showError('Storage limit exceeded. Please try uploading smaller images or fewer files.');
    } else {
      showError('An error occurred while saving. Please try again.');
    }
  }
}

// Helper: Read file as Base64
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

// Show error message
function showError(message) {
  const errorMessage = document.getElementById('errorMessage');
  if (errorMessage) {
    document.getElementById('errorText').textContent = message;
    errorMessage.classList.remove('hidden');
  }
}

// Character count for title
document.addEventListener('DOMContentLoaded', () => {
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
