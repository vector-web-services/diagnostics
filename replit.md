# ASD Diagnostics Portal

## Overview

A medical diagnostics portal for autism spectrum disorder (ASD) treatment management. The platform connects parents, medical specialists, and administrators through role-based dashboards. Parents can manage their children's medical records, lab tests, and communicate with specialists. Specialists review cases and order tests. Administrators oversee the entire system.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Build Tool**: Vite

The frontend follows a page-based structure with role-specific dashboards:
- `/dashboard` - Parent portal for managing children's medical records
- `/specialist` - Specialist portal for reviewing assigned cases
- `/admin` - Administrative oversight dashboard

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Passport.js with local strategy (email/password)
- **Session Management**: express-session with cookie-based sessions
- **File Uploads**: Multer for document handling
- **API Pattern**: RESTful endpoints under `/api/` prefix

Key backend modules:
- `server/auth.ts` - Passport authentication setup
- `server/routes.ts` - API route definitions
- `server/storage.ts` - Database access layer
- `server/middleware.ts` - Auth guards (`requireAuth`, `requireRole`)

### Database Schema
PostgreSQL database with Drizzle ORM. Core tables:
- `users` - All user accounts with role field (parent/specialist/concierge/admin)
- `parents` - Extended parent profile information
- `children` - Patient records linked to parents
- `documents` - Medical document uploads
- `labTests` - Lab test orders and results
- `labTestCatalog` - Available lab test types
- `messages` - Communication between users
- `timeline` - Activity log entries
- `consultations` - Scheduled appointments
- `specialistAssignments` - Links specialists to patients

### Authentication Flow
1. User submits credentials to `/api/auth/login`
2. Passport validates against bcrypt-hashed password
3. Session created with 24-hour cookie expiration
4. Role-based redirects: parents → `/dashboard`, specialists → `/specialist`, admins → `/admin`
5. Protected routes use `requireAuth` and `requireRole` middleware

### File Structure
```
client/src/
  layouts/           # Layout components
    BaseLayout.tsx   # Shared base layout with navigation
  roles/             # Role-specific modules (isolated)
    parent/
      pages/         # Parent dashboard pages
        Overview.tsx # Main parent view
      components/    # Parent-specific components
        ChildCard.tsx, AddChildDialog.tsx, EditChildDialog.tsx
    specialist/
      pages/         # Specialist dashboard pages
        Patients.tsx # Main specialist view
      components/    # Specialist-specific components
    admin/
      pages/         # Admin dashboard pages
        Overview.tsx # Main admin view
      components/    # Admin-specific components
    concierge/
      pages/         # Concierge pages (placeholder)
      components/    # Concierge components (placeholder)
  features/
    shared/          # Cross-role shared features
      ContactDialog.tsx
  components/
    ui/              # shadcn/ui components (shared)
  hooks/             # Custom React hooks
  lib/               # API client, utilities
  pages/             # Standalone pages (Login, 404)
server/              # Express backend
shared/              # Shared types and schema
migrations/          # Drizzle database migrations
```

### Role Isolation
Each role (parent, specialist, admin, concierge) has its own isolated folder with:
- `pages/` - Route components for that role
- `components/` - UI components specific to that role
- `index.ts` - Barrel exports for clean imports

This structure ensures editing one role's code doesn't affect others.

## External Dependencies

### Database
- **PostgreSQL** - Primary data store via `DATABASE_URL` environment variable
- **Drizzle ORM** - Type-safe database queries and migrations

### Authentication
- **Passport.js** - Authentication middleware
- **bcrypt** - Password hashing

### UI Framework
- **Radix UI** - Accessible component primitives
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Icon library
- **Framer Motion** - Animations (used in login page)

### Data Fetching
- **TanStack React Query** - Server state management with caching

### Date Handling
- **date-fns** - Date formatting and manipulation with Polish locale support

### Build and Development
- **Vite** - Frontend build tool with HMR
- **esbuild** - Server bundling for production
- **tsx** - TypeScript execution for development

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key (has default for development)

## Admin Dashboard Features

The admin dashboard (`/admin`) provides comprehensive management capabilities:

### User Management
- **View all users**: Parents, specialists, children lists with full details
- **Add users**: Create new users with any role (parent, specialist, concierge, admin)
- **Edit users**: 
  - Edit specialist profiles (name, email, specialty, phone, clinic info)
  - Edit child records (name, DOB, diagnosis, stage)
  - Edit parent profiles (name, email, phone, city, portal access)

### Data Export
- Export CSV reports for parents, children, specialists, and documents

### Specialist Assignments
- Assign specialists to children
- View and manage active assignments

### Lab Test Catalog
- Sync with WooCommerce store
- Manage test categories and pricing

### SMTP Email Configuration
- Configure SMTP settings (host, port, user, password, from email, secure mode)
- Test email functionality to verify configuration
- Stored in settings table for persistence

### Logo Management
- Upload custom logo image (PNG, JPG, GIF, WebP, SVG)
- Logo displayed on login page, sidebar, and mobile header
- Falls back to "ASD Diagnostyka" text when no logo is set
- Logo included in email templates header

## Email Notification System

### Email Templates (server/emailTemplates.ts)
All emails are in Polish with responsive HTML and plain text versions:

**User Account Emails:**
- `welcomeParentEmail` - Sent when admin creates parent account
- `welcomeSpecialistEmail` - Sent when admin creates specialist account
- `passwordResetEmail` - Password reset link

**Communication Emails:**
- `newMessageFromSpecialistEmail` - Specialist sends message to parent
- `newMessageFromParentEmail` - Parent sends message to specialist
- `newMessageFromConciergeEmail` - Concierge sends message to parent

**Lab Test Emails:**
- `labTestAssignedEmail` - New lab test ordered
- `labTestResultsReadyEmail` - Results available
- `labTestPaymentReminderEmail` - Payment reminder

**Clinical Emails:**
- `specialistNotesAddedEmail` - New notes from specialist
- `treatmentStageUpdatedEmail` - Stage changed (Initial/Assessment/Treatment/Follow-up)
- `specialistAssignedEmail` - New specialist assigned to child

**Consultation Emails:**
- `consultationScheduledEmail` - Appointment scheduled
- `consultationReminderEmail` - Upcoming appointment reminder
- `consultationCancelledEmail` - Appointment cancelled

**Document Emails:**
- `documentUploadedEmail` - New document uploaded
- `documentReviewedEmail` - Document reviewed

**Support Emails:**
- `supportRequestConfirmationEmail` - Contact form confirmation
- `supportRequestAdminEmail` - Admin notification of support request
- `adminAlertEmail` - System alerts

### Email Triggers (Automatic)
Emails are sent automatically when:
1. Admin creates new user (welcome email with temporary password)
2. Message is sent between users
3. Lab test is ordered
4. Consultation is scheduled
5. Document is uploaded
6. Specialist is assigned to child
7. Treatment stage is changed
8. Contact form is submitted
9. Document is reviewed/assessed by specialist (PUT /api/documents/:id/review)