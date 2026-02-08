# Grievance Management System (GMS)

A comprehensive digital platform for managing student and faculty grievances efficiently.

## 📁 Project Structure

```
Frontend/
├── index.html                 # Login Page
├── register.html              # Registration Page
├── dashboard.html             # User Dashboard
├── grievance.html             # Submit Grievance Form
├── mygrievances.html          # View User's Grievances
├── profile.html               # User Profile Management
├── tracking.html              # Track Grievance Status
├── settings.html              # Application Settings
├── admin.html                 # Admin Dashboard
├── admin-grievances.html      # Manage All Grievances (Admin)
├── admin-users.html           # Manage Users (Admin)
├── admin-reports.html         # System Reports (Admin)
├── css/
│   ├── style.css              # Global Styles
│   ├── auth.css               # Authentication Styles
│   ├── dashboard.css          # Dashboard Styles
│   ├── grievance.css          # Grievance Form Styles
│   ├── grievances-list.css    # Grievances List Styles
│   ├── profile.css            # Profile & Modal Styles
│   ├── admin.css              # Admin Panel Styles
│   └── tracking.css           # Tracking Page Styles
├── js/
│   ├── auth.js                # Authentication Module
│   ├── grievance.js           # Grievance Submission Module
│   ├── dashboard.js           # Dashboard Module
│   ├── mygrievances.js        # My Grievances Module
│   ├── profile.js             # Profile Module
│   ├── tracking.js            # Tracking Module
│   ├── admin.js               # Admin Dashboard Module
│   ├── admin-grievances.js    # Admin Grievances Module
│   └── settings.js            # Settings & Utilities
└── README.md                  # Documentation
```

## 🎯 Features

### User Features
- **Authentication**: Secure login and registration for students and faculty
- **Submit Grievance**: Easy-to-use form to submit grievances with categories and priority levels
- **Track Status**: Real-time tracking of grievance processing status
- **View History**: See all previously submitted grievances
- **Profile Management**: Update personal information and preferences
- **Notifications**: Email and SMS notifications for grievance updates

### Admin Features
- **Dashboard**: Overview of all grievances and system statistics
- **Manage Grievances**: View, assign, and update grievance status
- **User Management**: Manage user accounts and permissions
- **Reports**: Generate detailed system reports and analytics
- **Category Charts**: Visual representation of grievance distribution

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- No backend server required (uses localStorage for demo)

### Installation

1. Open `index.html` in your web browser
2. Create an account or use test credentials
3. Start managing grievances!

### Test Credentials

**Student User:**
- Email: test@student.com
- Password: Any password
- Role: Student

**Admin User:**
- Email: test@admin.com
- Password: Any password
- Role: Administrator

## 🎨 Design Features

- **Modern UI**: Clean and intuitive interface
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Dark Mode Ready**: Can be extended to support dark theme
- **Accessibility**: WCAG 2.1 compliant with semantic HTML
- **Interactive Elements**: Smooth animations and transitions

## 🔐 Security Features

- Session management with localStorage
- Role-based access control (Student, Faculty, Admin)
- Password validation
- User authentication check on protected pages
- CSRF protection ready structure

## 💾 Data Storage

Currently uses browser localStorage for demonstration. Can be easily integrated with backend API by modifying:
- `js/auth.js` - Authentication endpoints
- `js/grievance.js` - Grievance submission endpoints
- `js/admin.js` - Admin operations endpoints

## 📱 Pages Overview

### Login & Registration
- **index.html**: Secure login with role selection
- **register.html**: New user registration

### User Dashboard
- **dashboard.html**: Overview of grievances and statistics
- **grievance.html**: Submit new grievance with detailed form
- **mygrievances.html**: List and search user's grievances
- **tracking.html**: Real-time grievance status tracking
- **profile.html**: User profile and account settings
- **settings.html**: Application preferences

### Admin Panel
- **admin.html**: Admin dashboard with charts and statistics
- **admin-grievances.html**: Manage all grievances
- **admin-users.html**: User management
- **admin-reports.html**: System reports and analytics

## 🛠️ Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (ES6)
- **Styling**: CSS Grid, Flexbox
- **Charts**: Chart.js for data visualization
- **Storage**: Browser localStorage (can be replaced with backend API)
- **Responsive**: Mobile-first responsive design

## 📊 Key Functionalities

1. **Grievance Categories**: Academic, Disciplinary, Hostel, Canteen, Library, Other
2. **Priority Levels**: Low, Medium, High
3. **Grievance Status**: Pending, In-Progress, Resolved, Rejected
4. **Advanced Filtering**: Search by title/ID, filter by status and category
5. **Status Timeline**: Visual timeline of grievance processing
6. **Analytics**: Charts and reports for admin users

## 🔄 Integration Points

### For Backend Integration:
1. Replace API_BASE_URL in `js/auth.js` with your backend URL
2. Implement actual API endpoints for:
   - User authentication
   - Grievance submission
   - Grievance retrieval
   - Admin operations

### Example API Structure:
```
POST /api/auth/login
POST /api/auth/register
POST /api/grievances
GET /api/grievances/:userId
GET /api/grievances (admin)
PUT /api/grievances/:id (admin)
```

## 📝 License

This project is part of a hackathon submission. All rights reserved.

## 👥 Support

For issues or feature requests, please contact the development team.

---

**Version**: 1.0.0  
**Last Updated**: 2026-02-07
