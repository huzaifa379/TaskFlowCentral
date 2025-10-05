# Task Submit Web App

A professional full-stack task submission platform with member registration, admin approval workflow, and JWT authentication.

## Overview

This application provides two portals:
- **Member Portal**: For registered users to submit tasks with file uploads
- **Admin Dashboard**: For administrators to manage user registrations, view all tasks, and configure settings

## Features

### Authentication
- User registration with approval workflow
- Registration confirmation message displayed after submission (no auto-redirect to login)
- JWT-based authentication
- Role-based access control (admin/member)
- Dynamic role management (admins can promote/demote users)

### Member Portal
- Submit tasks with full name, WhatsApp number, Gmail, and optional notes
- Upload multiple PDF files (max 20MB total)
- View personal task history

### Admin Dashboard
- Approve or reject pending registration requests with color-coded buttons (green for approve, red for reject)
- View and manage all members
- Promote members to admin role or demote admins to member role
- View and manage all submitted tasks
- Search functionality by WhatsApp number, name, or email
- Toggle "Add Note" feature on/off for members
- Delete users and tasks with confirmation dialogs (red delete buttons)
- Protection against self-demotion (admins cannot demote themselves)

## Architecture

### Frontend (React + TypeScript)
- **Pages**: Login, Register, MemberPortal, AdminDashboard
- **Components**: 
  - Shared: ConfirmDialog, StatusBadge, AddTaskDialog
  - Admin views: PendingRequests, AllMembers, AllTasks, SettingsView
- **Styling**: Tailwind CSS with light theme (white, soft grey, light blue palette)
- **State Management**: TanStack Query for server state
- **Routing**: Wouter with protected routes

### Backend (Express + Node.js)
- RESTful API with JWT authentication
- In-memory storage (MemStorage) for data persistence
- File upload handling with Multer (local storage)
- Password hashing with bcrypt

### Data Models
- **User**: id, fullName, whatsappNumber, email, password (hashed), role, status, createdAt
- **Task**: id, userId, fullName, whatsappNumber, gmail, note, files[], createdAt
- **AppSettings**: id, noteFeatureEnabled

## Design Theme

Light, elegant theme following design_guidelines.md:
- Primary color: Soft blue (#38A0FF)
- Background: Soft white with blue undertone
- Cards: Pure white with subtle shadows
- Status colors: Green (approved), Amber (pending), Grey (rejected)
- Action button colors: Green for approve/success actions, Red for delete/reject actions
- Typography: Inter font family
- Spacing: Consistent 4/6/8/12/16px scale

## Default Admin Account

To access the admin dashboard initially, a default admin account needs to be created:
- Email: admin@tasksubmit.com
- Password: admin123
- Role: admin
- Status: approved

## API Endpoints

### Authentication
- POST /api/auth/register - Register new user
- POST /api/auth/login - Login user

### Users
- GET /api/users - Get all users (admin)
- GET /api/users/pending - Get pending users (admin)
- POST /api/users/:id/approve - Approve user (admin)
- POST /api/users/:id/reject - Reject user (admin)
- PUT /api/users/:id/role - Update user role (admin) - Promotes/demotes user with validation
- DELETE /api/users/:id - Delete user (admin)

### Tasks
- GET /api/tasks - Get all tasks (admin)
- GET /api/tasks/my-tasks - Get current user's tasks (member)
- POST /api/tasks - Create new task with file upload (member)
- DELETE /api/tasks/:id - Delete task (admin)

### Settings
- GET /api/settings - Get app settings
- PUT /api/settings - Update app settings (admin)

## User Preferences

- Clean, minimal UI with professional aesthetics
- No dark mode (light theme only as per requirements)
- Responsive design for all devices
- Smooth transitions and interactions
- Confirmation dialogs before destructive actions
- Clear status indicators and feedback

## Recent Changes

- 2025-10-05: Initial project setup with complete frontend and schema definition
  - Implemented all React components for both Member Portal and Admin Dashboard
  - Configured light-themed design system with Tailwind CSS
  - Set up protected routes with role-based access control
  - Added role management feature (promote/demote admin)
  - Implemented registration success message (replaces auto-redirect)
  - Updated button colors: green for approve actions, red for delete/reject actions
  - Added self-demotion prevention for admin users
  - Added backend validation for role updates (user existence check, self-demotion block)
