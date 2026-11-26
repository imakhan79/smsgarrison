# Institute Management System (IMS) — BRD

Version 2.0 · 13 November 2026 (reformatted from the client's pasted text)

## 1. Introduction

### 1.1 Purpose
Define the business requirements and functional scope for an Institute Management System (IMS): a centralized platform for managing the institute's courses, faculty, students, staff, and financial activities, with restricted, role-based access for four user categories: Administrator, Faculty, Student, Staff.

### 1.2 Project Scope
Restricted to five components:
1. Course Management
2. Faculty Management
3. Student Management
4. Staff Management
5. Finance Management

No additional modules or functionalities are included.

## 2. System Roles and Access Rights

| Role | Access Rights |
|---|---|
| Administrator | Complete access and control over all five components and all associated records and activities. |
| Faculty | View own assigned courses, enrolled students' attendance, own attendance, own salary payment status. Can enter student attendance. |
| Student | View own enrolled courses, own attendance, own fee payment status. |
| Staff | View own attendance and own salary status. |

### 2.1 Administrator
- Create, view, update, and manage all records.
- Manage course, faculty, student, and staff information.
- Manage course assignments.
- Manage attendance records.
- Manage course fees, student fee payments, faculty salaries, and staff salaries.
- Archive discontinued courses.
- Delete courses and historical records of off-boarded faculty, students, and staff.

### 2.2 Faculty
- View their own assigned courses.
- View attendance of students enrolled in their assigned courses.
- Enter student attendance against enrolled course classes.
- View their own attendance records.
- View their own salary payment status.

Restricted to their own information and assigned courses.

### 2.3 Student
- View their own enrolled courses.
- View their own attendance records.
- View their own fee payment status.

Restricted to their own information.

### 2.4 Staff
- View their own attendance records.
- View their own salary payment status.

Restricted to their own information.

## 3. Functional Requirements

### 3.1 Course Management
Objective: manage institute courses, course details, class schedules, and student attendance against the classes of each enrolled course.

| # | Functionality | Description |
|---|---|---|
| 1 | Course Title | Create and maintain course titles. |
| 2 | Course Description | Add and maintain course descriptions. |
| 3 | Course Start Date | Define the commencement date of each course. |
| 4 | Course End Date | Define the completion date of each course. |
| 5 | Class Timings | Define course class schedules, including days and timings. |
| 6 | Student Attendance | Maintain student attendance against individual classes of the respective enrolled courses. |

Access rights:
- Administrator: complete access to course information and management.
- Faculty: view assigned courses and enrolled students' attendance; enter student attendance against course classes.
- Student: view own enrolled courses and attendance.

Course archiving and deletion:
- Discontinued courses can be archived.
- Archived courses can be deleted by the Administrator only.
- Course deletion rights are restricted to the Administrator.

### 3.2 Faculty Management
Objective: manage faculty records throughout their association with the institute.

| # | Functionality | Description |
|---|---|---|
| 1 | Faculty On-boarding | Register and onboard new faculty members. |
| 2 | Faculty Directory | Maintain a centralized directory of faculty members. |
| 3 | Course Assignment | Assign one or more courses to a faculty member. |
| 4 | Faculty Attendance | Maintain faculty attendance records. |
| 5 | Faculty Off-boarding | Manage the off-boarding of faculty members. |

Access rights:
- Administrator: complete access to all faculty records and activities.
- Faculty: view own assigned courses, relevant student attendance, own attendance, own salary payment status.

Historical data: records of off-boarded faculty remain stored; only the Administrator can delete them.

### 3.3 Student Management
Objective: manage student records throughout their association with the institute.

| # | Functionality | Description |
|---|---|---|
| 1 | Student On-boarding | Register and onboard new students. |
| 2 | Student Directory | Maintain a centralized directory of students. |
| 3 | Course Assignment | Assign one or more courses to a student. |
| 4 | Student Off-boarding | Manage student off-boarding. |

Access rights:
- Administrator: complete access to all student records and activities.
- Faculty: view enrolled students' attendance for their assigned courses.
- Student: view own enrolled courses, attendance records, and fee payment status.

Historical data: records of off-boarded students remain stored; only the Administrator can delete them.

### 3.4 Staff Management
Objective: manage the institute's staff records throughout their association with the institute.

| # | Functionality | Description |
|---|---|---|
| 1 | Staff On-boarding | Register and onboard new staff members. |
| 2 | Staff Directory | Maintain a centralized directory of staff members. |
| 3 | Staff Attendance | Maintain staff attendance records. |
| 4 | Staff Off-boarding | Manage staff off-boarding. |

Access rights:
- Administrator: complete access to all staff records and activities.
- Staff: view own attendance records and salary payment status.

Historical data: records of off-boarded staff remain stored; only the Administrator can delete them.

### 3.5 Finance Management
Objective: manage financial records for course fees, student fee payments, faculty salaries, and staff salaries.

| # | Functionality | Description |
|---|---|---|
| 1 | Course Fee Management | Manage the fee structure associated with institute courses. |
| 2 | Faculty Salary Management | Manage faculty salary records and monthly salary payments. |
| 3 | Student Fee Management | Manage student fee records and payment status. |
| 4 | Staff Salary Management | Manage staff salary records and monthly salary payments. |

Fee collection methods: one-time payment, partial payment, installment-based payment.

Salary payments: faculty and staff salaries are paid monthly.

Payment statuses:

| Status | Description |
|---|---|
| Paid | Payment has been fully received or paid. |
| Unpaid | Payment has not been received or paid. |
| Partially Paid | A portion of the total payable amount has been received or paid. |
| Overdue | Payment has passed its applicable due date and remains outstanding. |

Access rights:
- Administrator: complete access to all financial records and activities.
- Faculty: view own salary payment status.
- Student: view own fee payment status.
- Staff: view own salary payment status.

## 4. Attendance Management

### 4.1 Attendance Categories (students, faculty, staff)

| # | Status | Description |
|---|---|---|
| 1 | Present | Individual was present. |
| 2 | Absent | Individual was absent. |
| 3 | Late | Individual arrived late. |

### 4.2 Student Attendance
- Maintained against individual classes of the enrolled course.
- Faculty enter student attendance in the system.
- Faculty view attendance of students enrolled in their assigned courses.
- Students view their own attendance.
- Administrator has complete access.

### 4.3 Faculty Attendance
- Maintained in the system; Administrator manages and views it; faculty view their own.

### 4.4 Staff Attendance
- Maintained in the system; Administrator manages and views it; staff view their own.

## 5. Consolidated Role-Based Access Matrix

| Component | Administrator | Faculty | Student | Staff |
|---|---|---|---|---|
| Course Management | Full Access | Own Courses | Own Courses | No Access |
| Faculty Management | Full Access | Own Course Information | No Access | No Access |
| Student Management | Full Access | Enrolled Students' Attendance | Own Information | No Access |
| Staff Management | Full Access | No Access | No Access | Own Attendance |
| Course Fee Management | Full Access | No Access | No Access | No Access |
| Faculty Salary Management | Full Access | Own Salary Status | No Access | No Access |
| Student Fee Management | Full Access | No Access | Own Fee Status | No Access |
| Staff Salary Management | Full Access | No Access | No Access | Own Salary Status |

Full Access includes viewing and managing the component. All individual access is restricted to the records specified in the role definitions.

## 6. Historical Data Management

| Record Category | Requirement |
|---|---|
| Off-boarded Faculty | Historical records remain stored. |
| Off-boarded Students | Historical records remain stored. |
| Off-boarded Staff | Historical records remain stored. |
| Historical Data Deletion | Only the Administrator can delete historical records. |
| Discontinued Courses | Courses can be archived. |
| Archived Course Deletion | Only the Administrator can delete courses. |

## 7. Scope Exclusions
Out of scope:
1. Learning Management System (LMS)
2. Examination and assessment management
3. Library management
4. Hostel and transport management
5. Parent or guardian portal
6. Online classes and virtual classroom functionality
7. Additional user roles
8. Advanced accounting and general ledger
9. Any other functionality not explicitly defined in this document
