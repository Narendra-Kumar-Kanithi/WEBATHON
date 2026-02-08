<?php
/**
 * Root Index - Redirect to application
 * This helps when accessing http://localhost/gms/ directly
 */

// Redirect to main application
header('Location: login.html', true, 301);
exit;
?>
