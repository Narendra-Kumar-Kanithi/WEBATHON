<?php
/**
 * Grievances API
 * Handles grievance submission, retrieval, and updates
 * File: api/grievances.php
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

session_start();

require_once '../config/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    sendResponse('error', 'Not authenticated');
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$data = json_decode(file_get_contents('php://input'), true);

switch ($action) {
    case 'submit':
        submitGrievance($conn, $data);
        break;
    
    case 'get_all':
        getAllGrievances($conn);
        break;
    
    case 'get_user_grievances':
        getUserGrievances($conn);
        break;
    
    case 'get_detail':
        getGrievanceDetail($conn, $_GET['id'] ?? null);
        break;
    
    case 'update_status':
        updateGrievanceStatus($conn, $data);
        break;
    
    case 'add_comment':
        addGrievanceComment($conn, $data);
        break;
    
    case 'search':
        searchGrievances($conn, $_GET['query'] ?? '');
        break;
    
    default:
        sendResponse('error', 'Invalid action');
}

/**
 * Submit New Grievance
 */
function submitGrievance($conn, $data) {
    $required = ['title', 'category', 'priority', 'date_of_incident', 'description'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            sendResponse('error', ucfirst(str_replace('_', ' ', $field)) . ' is required');
        }
    }

    $user_id = $_SESSION['user_id'];
    $title = trim($data['title']);
    $category = trim($data['category']);
    $priority = trim($data['priority']);
    $date_of_incident = trim($data['date_of_incident']);
    $description = trim($data['description']);
    $contact_preference = isset($data['contact_preference']) ? trim($data['contact_preference']) : 'email';

    // Validation
    if (strlen($title) < 5) {
        sendResponse('error', 'Title must be at least 5 characters');
    }

    if (!in_array($category, ['academic', 'disciplinary', 'hostel', 'canteen', 'library', 'other'])) {
        sendResponse('error', 'Invalid category');
    }

    if (!in_array($priority, ['low', 'medium', 'high'])) {
        sendResponse('error', 'Invalid priority');
    }

    if (!in_array($contact_preference, ['email', 'phone', 'both'])) {
        sendResponse('error', 'Invalid contact preference');
    }

    // Validate date
    if (!strtotime($date_of_incident)) {
        sendResponse('error', 'Invalid date format');
    }

    if (strtotime($date_of_incident) > time()) {
        sendResponse('error', 'Date of incident cannot be in future');
    }

    // Generate unique grievance ID
    $grievance_id = 'GMS-' . date('Ymd') . str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);

    // Check if ID already exists
    $sql = "SELECT id FROM grievances WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    while ($stmt && $stmt->execute()) {
        $stmt->bind_param('s', $grievance_id);
        if ($stmt->get_result()->num_rows === 0) break;
        $stmt->close();
        $grievance_id = 'GMS-' . date('Ymd') . str_pad(rand(0, 9999), 4, '0', STR_PAD_LEFT);
        $stmt = $conn->prepare($sql);
    }
    if ($stmt) $stmt->close();

    // Insert grievance
    $sql = "INSERT INTO grievances (user_id, grievance_id, title, category, priority, description, date_of_incident, contact_preference, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')";
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        sendResponse('error', 'Database error: ' . $conn->error);
    }

    $stmt->bind_param('isssssss', $user_id, $grievance_id, $title, $category, $priority, $description, $date_of_incident, $contact_preference);
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Failed to submit grievance: ' . $stmt->error);
    }

    $grievance_db_id = $conn->insert_id;
    $stmt->close();

    // Add initial update/log
    $update_text = "Grievance received and registered in the system";
    $sql = "INSERT INTO grievance_updates (grievance_id, updated_by, update_text, status_change) VALUES (?, ?, ?, 'pending')";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('iis', $grievance_db_id, $user_id, $update_text);
    $stmt->execute();
    $stmt->close();

    sendResponse('success', 'Grievance submitted successfully', [
        'grievance_id' => $grievance_id,
        'db_id' => $grievance_db_id,
        'status' => 'pending'
    ]);
}

/**
 * Get All Grievances (Admin Only)
 */
function getAllGrievances($conn) {
    if ($_SESSION['role'] !== 'admin') {
        sendResponse('error', 'Unauthorized access');
    }

    $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
    $limit = 20;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT g.id, g.grievance_id, g.title, g.category, g.priority, g.status, 
                   g.created_at, u.full_name, u.email
            FROM grievances g
            JOIN users u ON g.user_id = u.id
            ORDER BY g.created_at DESC
            LIMIT ? OFFSET ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ii', $limit, $offset);
    $stmt->execute();
    $result = $stmt->get_result();

    $grievances = [];
    while ($row = $result->fetch_assoc()) {
        $grievances[] = $row;
    }
    $stmt->close();

    // Get total count
    $sql = "SELECT COUNT(*) as total FROM grievances";
    $result = $conn->query($sql);
    $total = $result->fetch_assoc()['total'];

    sendResponse('success', 'Grievances retrieved', [
        'grievances' => $grievances,
        'total' => $total,
        'page' => $page,
        'pages' => ceil($total / $limit)
    ]);
}

/**
 * Get User's Grievances
 */
function getUserGrievances($conn) {
    $user_id = $_SESSION['user_id'];
    
    $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
    $limit = 20;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT id, grievance_id, title, category, priority, status, created_at, updated_at, description
            FROM grievances
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('iii', $user_id, $limit, $offset);
    $stmt->execute();
    $result = $stmt->get_result();

    $grievances = [];
    while ($row = $result->fetch_assoc()) {
        $grievances[] = $row;
    }
    $stmt->close();

    sendResponse('success', 'Grievances retrieved', ['grievances' => $grievances]);
}

/**
 * Get Grievance Detail
 */
function getGrievanceDetail($conn, $grievance_id) {
    if (!$grievance_id) {
        sendResponse('error', 'Grievance ID required');
    }

    $user_id = $_SESSION['user_id'];
    $role = $_SESSION['role'];

    // For non-admin users, only allow viewing own grievances
    if ($role !== 'admin') {
        $sql = "SELECT id FROM grievances WHERE grievance_id = ? AND user_id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param('si', $grievance_id, $user_id);
        $stmt->execute();
        if ($stmt->get_result()->num_rows === 0) {
            sendResponse('error', 'Unauthorized access');
        }
        $stmt->close();
    }

    // Get grievance details
    $sql = "SELECT g.id, g.grievance_id, g.title, g.category, g.priority, g.status, g.description,
                   g.date_of_incident, g.contact_preference, g.created_at, g.updated_at, g.resolved_at,
                   u.full_name, u.email, a.full_name as assigned_name
            FROM grievances g
            JOIN users u ON g.user_id = u.id
            LEFT JOIN users a ON g.assigned_to = a.id
            WHERE g.grievance_id = ?";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('s', $grievance_id);
    $stmt->execute();
    $grievance = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$grievance) {
        sendResponse('error', 'Grievance not found');
    }

    // Get updates
    $sql = "SELECT gu.id, gu.update_text, gu.status_change, gu.created_at, u.full_name
            FROM grievance_updates gu
            JOIN users u ON gu.updated_by = u.id
            WHERE gu.grievance_id = ?
            ORDER BY gu.created_at DESC";
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $grievance['id']);
    $stmt->execute();
    $updates = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    sendResponse('success', 'Grievance retrieved', [
        'grievance' => $grievance,
        'updates' => $updates
    ]);
}

/**
 * Update Grievance Status (Admin Only)
 */
function updateGrievanceStatus($conn, $data) {
    if ($_SESSION['role'] !== 'admin') {
        sendResponse('error', 'Unauthorized access');
    }

    if (!isset($data['grievance_id']) || !isset($data['status']) || !isset($data['comment'])) {
        sendResponse('error', 'Grievance ID, status, and comment are required');
    }

    $grievance_id = trim($data['grievance_id']);
    $status = trim($data['status']);
    $comment = trim($data['comment']);
    $admin_id = $_SESSION['user_id'];

    if (!in_array($status, ['pending', 'acknowledged', 'in-progress', 'resolved', 'rejected'])) {
        sendResponse('error', 'Invalid status');
    }

    // Get grievance
    $sql = "SELECT id FROM grievances WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('s', $grievance_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $stmt->close();

    if ($result->num_rows !== 1) {
        sendResponse('error', 'Grievance not found');
    }

    $grievance = $result->fetch_assoc();
    $gid = $grievance['id'];

    // Update status
    $resolved_at = ($status === 'resolved') ? date('Y-m-d H:i:s') : null;
    $sql = "UPDATE grievances SET status = ?, updated_at = NOW()" . ($resolved_at ? ", resolved_at = ?" : "") . " WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    
    if ($resolved_at) {
        $stmt->bind_param('sss', $status, $resolved_at, $grievance_id);
    } else {
        $stmt->bind_param('ss', $status, $grievance_id);
    }
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Failed to update grievance');
    }
    $stmt->close();

    // Add update log
    $sql = "INSERT INTO grievance_updates (grievance_id, updated_by, update_text, status_change) VALUES (?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('iiss', $gid, $admin_id, $comment, $status);
    $stmt->execute();
    $stmt->close();

    sendResponse('success', 'Grievance status updated successfully');
}

/**
 * Add Comment to Grievance
 */
function addGrievanceComment($conn, $data) {
    if (!isset($data['grievance_id']) || !isset($data['comment'])) {
        sendResponse('error', 'Grievance ID and comment are required');
    }

    $grievance_id = trim($data['grievance_id']);
    $comment = trim($data['comment']);
    $user_id = $_SESSION['user_id'];

    // Check if user is owner or admin
    $sql = "SELECT id, user_id FROM grievances WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('s', $grievance_id);
    $stmt->execute();
    $grievance = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$grievance) {
        sendResponse('error', 'Grievance not found');
    }

    if ($grievance['user_id'] != $user_id && $_SESSION['role'] !== 'admin') {
        sendResponse('error', 'Unauthorized access');
    }

    // Add comment
    $gid = $grievance['id'];
    $sql = "INSERT INTO grievance_updates (grievance_id, updated_by, update_text) VALUES (?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('iis', $gid, $user_id, $comment);
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Failed to add comment');
    }
    $stmt->close();

    sendResponse('success', 'Comment added successfully');
}

/**
 * Search Grievances
 */
function searchGrievances($conn, $query) {
    $user_id = $_SESSION['user_id'];
    $role = $_SESSION['role'];
    
    $search = '%' . $query . '%';

    if ($role === 'admin') {
        $sql = "SELECT id, grievance_id, title, status, category FROM grievances 
                WHERE title LIKE ? OR grievance_id LIKE ? OR description LIKE ?
                LIMIT 20";
    } else {
        $sql = "SELECT id, grievance_id, title, status, category FROM grievances 
                WHERE user_id = ? AND (title LIKE ? OR grievance_id LIKE ? OR description LIKE ?)
                LIMIT 20";
    }

    $stmt = $conn->prepare($sql);
    
    if ($role === 'admin') {
        $stmt->bind_param('sss', $search, $search, $search);
    } else {
        $stmt->bind_param('isss', $user_id, $search, $search, $search);
    }
    
    $stmt->execute();
    $results = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    sendResponse('success', 'Search results', ['results' => $results]);
}

/**
 * Send JSON Response
 */
function sendResponse($status, $message = '', $data = []) {
    $response = [
        'status' => $status,
        'message' => $message
    ];
    
    if (!empty($data)) {
        $response['data'] = $data;
    }
    
    echo json_encode($response);
    exit;
}
?>
