<?php
/**
 * Authentication API
 * Handles login, register, logout
 * File: api/auth.php
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

session_start();

require_once '../config/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$action = isset($_GET['action']) ? $_GET['action'] : '';
$data = json_decode(file_get_contents('php://input'), true);

switch ($action) {
    case 'login':
        handleLogin($conn, $data);
        break;
    
    case 'register':
        handleRegister($conn, $data);
        break;
    
    case 'logout':
        handleLogout();
        break;
    
    case 'get_user':
        getUser($conn);
        break;
    
    default:
        sendResponse('error', 'Invalid action');
}

/**
 * Handle User Login
 */
function handleLogin($conn, $data) {
    if (!isset($data['email']) || !isset($data['password']) || !isset($data['role'])) {
        sendResponse('error', 'Email, password, and role are required');
    }

    $email = trim($data['email']);
    $password = $data['password'];
    $role = trim($data['role']);

    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendResponse('error', 'Invalid email format');
    }

    // Query user with matching email and role
    $sql = "SELECT id, full_name, email, password, role, phone, roll_number, status FROM users WHERE email = ? AND role = ?";
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        sendResponse('error', 'Database error: ' . $conn->error);
    }

    $stmt->bind_param('ss', $email, $role);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows !== 1) {
        sendResponse('error', 'Invalid email or role');
    }

    $user = $result->fetch_assoc();
    $stmt->close();

    // Check if user is active
    if ($user['status'] !== 'active') {
        sendResponse('error', 'Your account is inactive or blocked');
    }

    // Verify password
    if (!verifyPassword($password, $user['password'])) {
        // Log failed attempt
        logAdminAction($conn, null, 'failed_login', null, "Failed login attempt for: $email");
        sendResponse('error', 'Invalid password');
    }

    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['name'] = $user['full_name'];
    $_SESSION['login_time'] = time();

    // Unset password from response
    unset($user['password']);

    sendResponse('success', 'Login successful', [
        'user' => $user,
        'token' => session_id()
    ]);
}

/**
 * Handle User Registration
 */
function handleRegister($conn, $data) {
    $required = ['full_name', 'email', 'password', 'confirm_password', 'role'];
    foreach ($required as $field) {
        if (!isset($data[$field]) || empty($data[$field])) {
            sendResponse('error', ucfirst(str_replace('_', ' ', $field)) . ' is required');
        }
    }

    $full_name = trim($data['full_name']);
    $email = trim($data['email']);
    $password = $data['password'];
    $confirm_password = $data['confirm_password'];
    $role = trim($data['role']);
    $phone = isset($data['phone']) ? trim($data['phone']) : null;

    // Validation
    if (strlen($full_name) < 3) {
        sendResponse('error', 'Full name must be at least 3 characters');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendResponse('error', 'Invalid email format');
    }

    if (strlen($password) < 6) {
        sendResponse('error', 'Password must be at least 6 characters');
    }

    if ($password !== $confirm_password) {
        sendResponse('error', 'Passwords do not match');
    }

    if (!in_array($role, ['student', 'faculty', 'admin'])) {
        sendResponse('error', 'Invalid role selected');
    }

    // Check if email already exists
    $sql = "SELECT id FROM users WHERE email = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('s', $email);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows > 0) {
        sendResponse('error', 'Email already registered');
    }
    $stmt->close();

    // Hash password
    $hashed_password = hashPassword($password);

    // Insert user
    $sql = "INSERT INTO users (full_name, email, password, role, phone, status) VALUES (?, ?, ?, ?, ?, 'active')";
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        sendResponse('error', 'Database error: ' . $conn->error);
    }

    $stmt->bind_param('sssss', $full_name, $email, $hashed_password, $role, $phone);
    
    if (!$stmt->execute()) {
        sendResponse('error', 'Registration failed: ' . $stmt->error);
    }

    $user_id = $conn->insert_id;
    $stmt->close();

    // Create user preferences
    $sql = "INSERT INTO user_preferences (user_id) VALUES (?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $stmt->close();

    // Auto-login
    $_SESSION['user_id'] = $user_id;
    $_SESSION['email'] = $email;
    $_SESSION['role'] = $role;
    $_SESSION['name'] = $full_name;
    $_SESSION['login_time'] = time();

    sendResponse('success', 'Registration successful', [
        'user' => [
            'id' => $user_id,
            'full_name' => $full_name,
            'email' => $email,
            'role' => $role,
            'phone' => $phone
        ],
        'token' => session_id()
    ]);
}

/**
 * Handle Logout
 */
function handleLogout() {
    session_destroy();
    sendResponse('success', 'Logout successful');
}

/**
 * Get Current User
 */
function getUser($conn) {
    if (!isset($_SESSION['user_id'])) {
        sendResponse('error', 'Not authenticated');
    }

    $user_id = $_SESSION['user_id'];
    $sql = "SELECT id, full_name, email, role, phone, roll_number FROM users WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $stmt->close();

    if ($result->num_rows !== 1) {
        sendResponse('error', 'User not found');
    }

    $user = $result->fetch_assoc();
    sendResponse('success', 'User retrieved', ['user' => $user]);
}

/**
 * Log admin action
 */
function logAdminAction($conn, $admin_id, $action, $grievance_id, $details) {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $sql = "INSERT INTO admin_logs (admin_id, action, grievance_id, details, ip_address) VALUES (?, ?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    if ($stmt) {
        $stmt->bind_param('isiss', $admin_id, $action, $grievance_id, $details, $ip);
        $stmt->execute();
        $stmt->close();
    }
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
