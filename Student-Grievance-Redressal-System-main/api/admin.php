<?php
/**
 * Admin API
 * Handles admin-specific operations
 * File: api/admin.php
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

session_start();

require_once '../config/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'admin') {
    sendResponse('error', 'Unauthorized access');
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$data = json_decode(file_get_contents('php://input'), true);

switch ($action) {
    case 'dashboard_stats':
        getDashboardStats($conn);
        break;
    
    case 'assign_grievance':
        assignGrievance($conn, $data);
        break;
    
    case 'get_users':
        getUsers($conn);
        break;
    
    case 'get_reports':
        getReports($conn);
        break;
    
    case 'block_user':
        blockUser($conn, $data);
        break;
    
    case 'get_category_distribution':
        getCategoryDistribution($conn);
        break;
    
    case 'get_status_distribution':
        getStatusDistribution($conn);
        break;
    
    default:
        sendResponse('error', 'Invalid action');
}

/**
 * Get Dashboard Statistics
 */
function getDashboardStats($conn) {
    $stats = [];

    // Total grievances
    $result = $conn->query("SELECT COUNT(*) as total FROM grievances");
    $stats['total_grievances'] = $result->fetch_assoc()['total'];

    // Grievances by status
    $result = $conn->query("SELECT status, COUNT(*) as count FROM grievances GROUP BY status");
    $stats['by_status'] = [];
    while ($row = $result->fetch_assoc()) {
        $stats['by_status'][$row['status']] = $row['count'];
    }

    // Total users
    $result = $conn->query("SELECT COUNT(*) as total FROM users WHERE role IN ('student', 'faculty')");
    $stats['total_users'] = $result->fetch_assoc()['total'];

    // Average resolution time
    $result = $conn->query("SELECT AVG(DATEDIFF(resolved_at, created_at)) as avg_days FROM grievances WHERE status = 'resolved'");
    $row = $result->fetch_assoc();
    $stats['avg_resolution_days'] = round($row['avg_days'] ?? 0, 1);

    // Resolution rate
    $result = $conn->query("SELECT COUNT(*) as total FROM grievances");
    $total = $result->fetch_assoc()['total'];
    
    $result = $conn->query("SELECT COUNT(*) as resolved FROM grievances WHERE status = 'resolved'");
    $resolved = $result->fetch_assoc()['resolved'];
    
    $stats['resolution_rate'] = $total > 0 ? round(($resolved / $total) * 100, 1) : 0;

    sendResponse('success', 'Stats retrieved', $stats);
}

/**
 * Assign Grievance to Handler
 */
function assignGrievance($conn, $data) {
    if (!isset($data['grievance_id']) || !isset($data['assign_to_id'])) {
        sendResponse('error', 'Grievance ID and handler ID are required');
    }

    $grievance_id = trim($data['grievance_id']);
    $assign_to = (int)$data['assign_to_id'];
    $admin_id = $_SESSION['user_id'];

    // Verify assigned user is admin or faculty
    $sql = "SELECT role FROM users WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $assign_to);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$user || !in_array($user['role'], ['admin', 'faculty'])) {
        sendResponse('error', 'Invalid handler');
    }

    // Update grievance
    $sql = "UPDATE grievances SET assigned_to = ?, status = 'in-progress' WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('is', $assign_to, $grievance_id);
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Failed to assign grievance');
    }
    $stmt->close();

    // Log action
    $sql = "SELECT id FROM grievances WHERE grievance_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('s', $grievance_id);
    $gid = $stmt->get_result()->fetch_assoc()['id'];
    $stmt->close();

    $update_text = "Grievance assigned to handler";
    $status = 'in-progress';
    $sql = "INSERT INTO grievance_updates (grievance_id, updated_by, update_text, status_change) VALUES (?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('iiss', $gid, $admin_id, $update_text, $status);
    $stmt->execute();
    $stmt->close();

    sendResponse('success', 'Grievance assigned successfully');
}

/**
 * Get All Users
 */
function getUsers($conn) {
    $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
    $role = isset($_GET['role']) ? $_GET['role'] : '';
    $limit = 20;
    $offset = ($page - 1) * $limit;

    $sql = "SELECT id, full_name, email, role, phone, status, created_at FROM users";
    $params = [];
    $types = '';

    if (!empty($role)) {
        $sql .= " WHERE role = ?";
        $params[] = $role;
        $types = 's';
    }

    $sql .= " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    $params[] = $limit;
    $params[] = $offset;
    $types .= 'ii';

    $stmt = $conn->prepare($sql);
    
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    
    $stmt->execute();
    $users = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    sendResponse('success', 'Users retrieved', ['users' => $users]);
}

/**
 * Get Reports
 */
function getReports($conn) {
    $from_date = isset($_GET['from']) ? $_GET['from'] : date('Y-m-01');
    $to_date = isset($_GET['to']) ? $_GET['to'] : date('Y-m-d');

    $reports = [];

    // Grievances by category
    $sql = "SELECT category, COUNT(*) as count FROM grievances WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY category";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ss', $from_date, $to_date);
    $stmt->execute();
    $reports['by_category'] = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    // Grievances by priority
    $sql = "SELECT priority, COUNT(*) as count FROM grievances WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY priority";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ss', $from_date, $to_date);
    $stmt->execute();
    $reports['by_priority'] = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    // Daily grievances
    $sql = "SELECT DATE(created_at) as date, COUNT(*) as count FROM grievances WHERE DATE(created_at) BETWEEN ? AND ? GROUP BY DATE(created_at) ORDER BY date";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ss', $from_date, $to_date);
    $stmt->execute();
    $reports['daily'] = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    sendResponse('success', 'Reports retrieved', $reports);
}

/**
 * Block/Unblock User
 */
function blockUser($conn, $data) {
    if (!isset($data['user_id']) || !isset($data['action'])) {
        sendResponse('error', 'User ID and action are required');
    }

    $user_id = (int)$data['user_id'];
    $action = $data['action']; // 'block' or 'unblock'
    $admin_id = $_SESSION['user_id'];

    if ($user_id === $admin_id) {
        sendResponse('error', 'Cannot block yourself');
    }

    $status = ($action === 'block') ? 'blocked' : 'active';

    $sql = "UPDATE users SET status = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('si', $status, $user_id);
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Failed to update user status');
    }
    $stmt->close();

    sendResponse('success', 'User status updated successfully');
}

/**
 * Get Category Distribution
 */
function getCategoryDistribution($conn) {
    $sql = "SELECT category, COUNT(*) as count FROM grievances GROUP BY category";
    $result = $conn->query($sql);
    
    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    sendResponse('success', 'Category distribution', ['distribution' => $data]);
}

/**
 * Get Status Distribution
 */
function getStatusDistribution($conn) {
    $sql = "SELECT status, COUNT(*) as count FROM grievances GROUP BY status";
    $result = $conn->query($sql);
    
    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    sendResponse('success', 'Status distribution', ['distribution' => $data]);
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
