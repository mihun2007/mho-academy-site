# MHO Music Academy - System Architecture

Last reviewed: 2026-06-05  
Website analyzed: https://scmcourse.org  
Local source reviewed: static HTML/JS website using Firebase Authentication, Firestore and Firebase Storage.

## 1. Project Overview

| Item | Details |
|---|---|
| Platform name | MHO Music Academy |
| Purpose | Music course registration, online entrance/practice exams, seminars/news, photo gallery, teacher/admin management |
| Main goal | Simplify teacher work and organize registrations, exams, seminars, announcements and gallery content in one digital platform |
| Main users | Students/cursanti, teachers/admins, pastors who confirm church membership |
| Frontend model | Static multipage website with HTML, Tailwind CSS, custom CSS and vanilla JavaScript modules |
| Backend model | Firebase client SDK directly from browser |
| Firebase project | `mho-music-academy` |
| Main language support | Romanian and Russian via `i18n.js` |
| Public domain | `https://scmcourse.org` |

The current platform is a Firebase-backed static web application. Most pages load Firebase SDK modules directly from `https://www.gstatic.com/firebasejs/10.12.0/...`. Public pages allow students to register for courses, submit exam media and register for seminars. Admin pages are protected with Firebase Auth plus teacher/admin role checks.

## 2. High-Level Architecture

```mermaid
flowchart TD
  PublicUser["Student / Public Visitor"] --> Home["/ index.html"]
  PublicUser --> Register["/register register.html"]
  PublicUser --> ExamHub["/exam exam.html"]
  PublicUser --> News["/noutati noutati.html"]
  PublicUser --> Gallery["/galerie galerie.html"]
  PublicUser --> Login["/login login.html"]

  Pastor["Pastor"] --> Verify["/verify-membership.html?token=..."]

  Teacher["Teacher/Admin"] --> Login
  Login --> FirebaseAuth["Firebase Authentication"]
  FirebaseAuth --> AdminGate["admin-gate.js / requireAdminAccess"]
  AdminGate --> Admin["/admin admin.html + course admin pages"]

  Register --> Firestore["Cloud Firestore"]
  ExamHub --> ExamPages["exam/*.html + exam-page.js"]
  ExamPages --> FirebaseStorage["Firebase Storage"]
  ExamPages --> Firestore
  News --> Firestore
  Gallery --> Firestore
  Gallery --> FirebaseStorage
  Admin --> Firestore
  Admin --> FirebaseStorage
  Verify --> Firestore
```

Core client-side helpers:

| File | Responsibility |
|---|---|
| `firebase-shared.js` | Shared Firebase config, Auth, Firestore, Storage, user profile creation, admin access checks |
| `public-auth.js` | Public navigation auth state and admin link visibility |
| `admin-gate.js` | Protects admin pages and shows admin dashboard only after access is confirmed |
| `membership-verification.js` | Token generation, WhatsApp URL/message construction, pastor phone normalization |
| `exam-config.js` | Exam catalog and per-instrument exam page configuration |
| `exam-page.js` | Reusable exam submission form, file upload and Firestore metadata write |
| `safe-dom.js` | Output escaping and safe URL handling |
| `i18n.js` | Romanian/Russian translation support |

## 3. Public Pages

| Route | Source file | Purpose | Main collections | Storage paths |
|---|---|---|---|---|
| `/` | `index.html` | Home, navigation and quick access | `users` indirectly for auth/admin link visibility | None |
| `/noutati` | `noutati.html` | Public course announcements, seminars and seminar registration | `courseAnnouncements`, `announcements`, `seminars`, `seminarRegistrations`, `presence` | None |
| `/register` | `register.html` | Course registration and membership verification token creation | `registrations`, `membershipVerifications` | None |
| `/exam` | `exam.html` | Exam category/instrument selection hub | None directly; exam pages use Firestore | None directly |
| `/exam/...` | `exam/*.html` + `exam-page.js` | Individual exam upload forms | `exams`, `examAssignments` | `exams/{course}/{instrumentSlug}/{group}/performance/`, `exams/{course}/{instrumentSlug}/{group}/scales/` |
| `/galerie` | `galerie.html` | Public photo gallery grouped by course/year | `gallery` | Reads public image URLs from `gallery/{course}/{year}/` |
| `/login` | `login.html` | Email/password login, Google login, password reset | `users` via shared profile helper | None |
| `/admin` | `admin.html` | Main teacher/admin dashboard | `registrations`, `exams`, `seminarRegistrations`, `seminars`, `courseAnnouncements`, `gallery`, `users` | `gallery/{course}/{year}/` |

### Page Contracts

#### `/`

| Requirement | Details |
|---|---|
| Purpose | Landing/home hub for students, teachers and visitors |
| Main UI sections | Navigation, hero, quick access card grid, footer contacts |
| Forms | None |
| Fields | None |
| Buttons/actions | Register now, view news, quick links to registration/exam/news/gallery/profile/admin |
| Firebase collections used | `users` indirectly through auth/admin link visibility |
| Firebase Storage paths used | None |
| Validation logic | None |
| User flow | Visitor chooses a workflow; authenticated users see profile/admin links where allowed |

#### `/noutati`

| Requirement | Details |
|---|---|
| Purpose | Public course announcements, seminars/events and seminar signup |
| Main UI sections | Navigation, announcements grid, seminars grid, seminar registration modal, footer |
| Forms | Seminar registration modal |
| Fields | First name, last name, email, phone, notes |
| Buttons/actions | Register for course, register for seminar, view external seminar link, submit seminar registration |
| Firebase collections used | Reads `courseAnnouncements`, `announcements`, `seminars`; writes `seminarRegistrations`; updates `presence` for signed-in users |
| Firebase Storage paths used | None |
| Validation logic | Seminar ID must exist; first name, last name and email are required |
| User flow | Visitor views announcements/seminars, opens a seminar modal, submits contact data, receives success/error status |

#### `/register`

| Requirement | Details |
|---|---|
| Purpose | Student course registration and pastor membership verification setup |
| Main UI sections | Navigation, registration form, birth date picker, success modal with course group/exam links |
| Forms | Course registration form |
| Fields | First name, last name, birth date, membership, church, education, pastor name, pastor phone, course type, instrument/voice, group, previous course fields |
| Buttons/actions | Submit registration, select date, join course community link after success, go to exam page |
| Firebase collections used | Writes `registrations`; writes `membershipVerifications` when membership is selected |
| Firebase Storage paths used | None |
| Validation logic | Required fields, minimum age 13, valid membership selection, previous course conditional fields, Dirijor registration window October 1-November 30 |
| User flow | Student completes form, system saves registration, creates verification token if needed, shows next steps |

#### `/exam`

| Requirement | Details |
|---|---|
| Purpose | Exam category/instrument selection page |
| Main UI sections | Navigation, category groups, exam cards for ORNI/Aerofone/Coarde/Dirijor |
| Forms | None on hub page |
| Fields | None on hub page |
| Buttons/actions | Click exam card to open instrument-specific form |
| Firebase collections used | None directly on hub page |
| Firebase Storage paths used | None directly on hub page |
| Validation logic | None on hub page |
| User flow | Student selects course category and instrument/voice, then continues to `exam/*.html` upload form |

#### `/exam/*.html`

| Requirement | Details |
|---|---|
| Purpose | Individual exam submission form |
| Main UI sections | Student info, fixed course/instrument, group/session, assignment/deadline notice, media upload cards, upload progress, status modal |
| Forms | Exam upload form |
| Fields | First name, last name, group/session, performance file, scales file |
| Buttons/actions | Upload performance, upload scales, submit exam |
| Firebase collections used | Reads `examAssignments`; writes `exams` |
| Firebase Storage paths used | `exams/{course}/{instrumentSlug}/{group}/performance/`, `exams/{course}/{instrumentSlug}/{group}/scales/` |
| Validation logic | Required name/group/files, max 50MB per file, accepted `.mp3/.mp4/.mov`, deadline must not be expired |
| User flow | Student selects group, reviews assignment, uploads files, metadata is saved to Firestore, success status is shown |

#### `/galerie`

| Requirement | Details |
|---|---|
| Purpose | Public photo gallery organized by course/year albums |
| Main UI sections | Navigation, album grid, album detail image grid, lightbox, download button |
| Forms | None |
| Fields | None |
| Buttons/actions | Open album, open image lightbox, close lightbox, download photo |
| Firebase collections used | Reads `gallery` |
| Firebase Storage paths used | Reads image URLs that point to `gallery/{course}/{year}/` |
| Validation logic | Safe URL checks; ignores gallery docs without valid image URL |
| User flow | Visitor opens gallery, chooses album, views/downloads photos |

#### `/login`

| Requirement | Details |
|---|---|
| Purpose | Authenticate users and recover passwords |
| Main UI sections | Navigation, login panel, Google sign-in button, password reset modal |
| Forms | Login form, password reset form |
| Fields | Login email, login password, remember me, reset email |
| Buttons/actions | Email/password login, Google login, open reset modal, send reset email, cancel reset, register link |
| Firebase collections used | `users` through `ensureUserProfile()` after Google login/profile creation |
| Firebase Storage paths used | None |
| Validation logic | Email/password required; reset email required and must match email regex; Firebase Auth errors are mapped to user messages |
| User flow | User logs in, optional redirect target is honored; reset modal sends Firebase password reset email |

#### `/admin`

| Requirement | Details |
|---|---|
| Purpose | Protected teacher/admin management dashboard |
| Main UI sections | Access loading screen, navigation, teacher panels, search, statistics, registrations, exams, seminar registrations, seminar management, announcements, gallery management |
| Forms | Add seminar, add course announcement, upload gallery photos |
| Fields | Seminar title/type/start/end/location/description/link; announcement course/date/location/description; gallery course/year/images/folder |
| Buttons/actions | Filter/search, export CSV, WhatsApp pastor verification, delete rows, add seminar, add announcement, upload photos, delete gallery group |
| Firebase collections used | Reads/writes `registrations`, `exams`, `seminarRegistrations`, `seminars`, `courseAnnouncements`, `gallery`; reads `users` for access |
| Firebase Storage paths used | Writes/deletes `gallery/{course}/{year}/`; reads exam file URLs in `exams/**` |
| Validation logic | Authenticated admin/teacher required; form required fields; gallery image type and 10MB max file size |
| User flow | Teacher logs in, admin gate verifies role, dashboard loads realtime data, teacher manages records/content |

## 4. Home Page (`/`)

Source: `index.html`

### Purpose

The home page introduces MHO Music Academy and acts as a central navigation hub for all public and authenticated workflows.

### Main UI Sections

| Section | Details |
|---|---|
| Navigation | Links to Home, Noutati, Inregistrare, Examen, Galerie, Admin when the user has admin access, and Profile when authenticated |
| Hero section | Academy branding, purpose statement, primary CTA to register and secondary CTA to news/seminars |
| Quick access cards | Student registration, exam submission, news/seminars, photo gallery, profile, admin dashboard |
| Footer | Quick links and contact phone numbers |

### Quick Access Cards

| Card | Link | User flow |
|---|---|---|
| Student registration | `register.html` | Student opens registration form |
| Exam submission | `exam.html` | Student selects category/instrument, then uploads exam files |
| News/seminars | `noutati.html` | Visitor views announcements and seminars |
| Photo gallery | `galerie.html` | Visitor browses albums and opens lightbox |
| Profile | `profile.html` | Authenticated user views profile |
| Admin dashboard | `admin.html` | Visible only for admin/teacher users |

### Footer Contacts

| Purpose | Contact |
|---|---|
| General questions | `+373 69 956 831` - Andrei Borinschi |
| Technical assistance | `+373 69 597 497` - Mihail Borinschi |
| Exam questions | `+373 68 947 450` - Cristina Costas |

## 5. Registration Page (`/register`)

Source: `register.html`

### Purpose

Collects student course registrations and, when the student indicates church membership, creates a pastor verification token and pending membership verification record.

### Main Form Fields

| Field | Element / key | Required | Notes |
|---|---|---:|---|
| First name | `firstName` / `firstName` | Yes | Trimmed before save |
| Last name | `lastName` / `lastName` | Yes | Trimmed before save |
| Birth date | `birthDate` | Yes | Hidden ISO field with custom display picker |
| Age validation | calculated | Yes | Student must be at least 13 years old |
| Church membership question | `isChurchMember` / `isChurchMember` | Yes | `yes` creates pending verification token; no maps to not member |
| Church name | `church` / `churchName`, `church` | Yes | Always required in current implementation |
| Education/preparation | `education` / `education`, `studies` | Yes | Free text |
| Pastor full name | `pastorName` | Yes | Used in WhatsApp message |
| Pastor phone | `pastorPhone` | Yes | Normalized for WhatsApp link later |
| Course type | `courseType` | Yes | `ORNI`, `Coarde`, `Aerofone`, `Dirijor` |
| Instrument/voice | `studentInstrument` / `instrumentSlug`, `instrument`, `voice` | Yes | Options generated from `MHO_EXAM_INSTRUMENTS` |
| Group | `studentGroup` | Yes | Standard or Dirijor session options |
| Previous course participation | `previousCourseParticipation` | Yes | Shows additional fields if `yes` |
| Previous course type | `previousCourseType` | Conditional | Required only if student attended previous course |
| Previous course level | `previousCourseLevel` | Conditional | Required only if student attended previous course |
| Dirijor membership checkbox | `dirijorIsMember` | Legacy/hidden | Current logic uses main membership question |

### Course Types and Groups

| Course | Groups in registration flow |
|---|---|
| ORNI, Coarde, Aerofone | `Pentru prima data`, `G`, `B`, `V`, `A`, `Armonie` |
| Dirijor | `Sesia 1 (grupa B)`, `Sesia 2 (grupa A)`, `Sesia 3 (armonie)`, `Sesia 4 (armonie)`, `Sesia 5 (armonie)`, `Sesia 6 (armonie)` |

Special Dirijor mapping to preserve:

| Dirijor session | Logical group |
|---|---|
| Session/Sesia 1 | Group B |
| Session/Sesia 2 | Group A |
| Sessions/Sesiile 3, 4, 5, 6 | Armonie |

### Validation Logic

| Validation | Current behavior |
|---|---|
| Required fields | First name, last name, birth date, church, education, pastor name, pastor phone, course, instrument/voice and group must be present |
| Age | `calculateAge()` must return at least 13 |
| Birth date format | UI accepts/display `DD.MM.YYYY`, stores ISO `YYYY-MM-DD` |
| Dirijor registration window | Dirijor registration is only allowed from October 1 to November 30 of the current year |
| Previous course fields | If previous course participation is `yes`, previous type and level are required |
| Membership selection | `isChurchMember` must be selected |

### Firestore Writes

Primary write:

```js
registrations/{autoId}
```

Sample registration document:

```json
{
  "userId": "firebaseAuthUid-or-null",
  "email": "student@example.com",
  "firstName": "Ion",
  "lastName": "Popescu",
  "birthDate": "2010-05-20",
  "isChurchMember": true,
  "churchName": "Biserica Example",
  "church": "Biserica Example",
  "education": "Scoala muzicala, 2 ani",
  "studies": "Scoala muzicala, 2 ani",
  "pastorName": "Pastor Example",
  "pastorPhone": "+37369123456",
  "courseType": "Dirijor",
  "instrument": "Soprane",
  "instrumentSlug": "dirijor-soprane",
  "voice": "Soprane",
  "studentGroup": "Sesia 1 (grupa B)",
  "hasPreviousCourse": false,
  "previousCourseType": "",
  "previousCourseLevel": "",
  "dirijorIsMember": true,
  "membershipStatus": "pending",
  "verificationToken": "token-string",
  "createdAt": "serverTimestamp",
  "timestamp": "serverTimestamp"
}
```

When the student is a church member, the page also writes:

```js
membershipVerifications/{verificationToken}
```

```json
{
  "token": "token-string",
  "registrationId": "registrationDocId",
  "studentFullName": "Ion Popescu",
  "courseType": "Dirijor",
  "instrument": "Soprane",
  "instrumentSlug": "dirijor-soprane",
  "studentGroup": "Sesia 1 (grupa B)",
  "churchName": "Biserica Example",
  "pastorName": "Pastor Example",
  "pastorPhone": "+37369123456",
  "status": "pending",
  "createdAt": "serverTimestamp"
}
```

### WhatsApp Pastor Verification Flow

1. Student registers and indicates church membership.
2. `register.html` creates `verificationToken`.
3. `registrations/{id}` stores `membershipStatus: "pending"` and `verificationToken`.
4. `membershipVerifications/{token}` stores pastor-facing metadata.
5. Admin dashboard shows a WhatsApp button for pending member registrations with valid pastor phone.
6. `membership-verification.js` builds a WhatsApp URL:

```txt
https://wa.me/{normalizedPastorPhone}?text={encodedBilingualMessage}
```

7. Message contains a verification link:

```txt
https://mhoacademysite.netlify.app/verify-membership.html?token={token}
```

8. Pastor opens the link and confirms or rejects.
9. `verify-membership.html` updates both:
   - `membershipVerifications/{token}.status`
   - `registrations/{registrationId}.membershipStatus`

Membership statuses to preserve:

| Status | Meaning |
|---|---|
| `pending` | Waiting for pastor confirmation |
| `confirmed` | Pastor confirmed membership |
| `rejected` | Pastor rejected membership |
| `not_church_member` | Student is not a church member |

Recommended future normalized status: use `not_member` everywhere, but keep backward compatibility with `not_church_member`.

## 6. Exam Page (`/exam`)

Sources: `exam.html`, `exam-hub.js`, `exam-config.js`, `exam/*.html`, `exam-page.js`

### Purpose

`/exam` is an exam selection page. It displays categories and instrument/voice cards. Each card opens a specific exam form under `exam/{category-instrument}.html`.

### Exam Categories and Links

#### ORNI

| Card | Link |
|---|---|
| Domre | `exam/orni-domre.html` |
| Flaut | `exam/orni-flaut.html` |
| Clarinet | `exam/orni-clarinet.html` |
| Oboi | `exam/orni-oboi.html` |
| Acordeon | `exam/orni-acordeon.html` |
| Balalaici | `exam/orni-balalaici.html` |
| Kontrabas | `exam/orni-kontrabas.html` |

#### Aerofone

| Card | Link |
|---|---|
| Flaut | `exam/aerofone-flaut.html` |
| Clarinet | `exam/aerofone-clarinet.html` |
| Horn | `exam/aerofone-horn.html` |
| Trompeta | `exam/aerofone-trompeta.html` |
| Trombon | `exam/aerofone-trombon.html` |
| Cornet | `exam/aerofone-cornet.html` |
| Baritone | `exam/aerofone-baritone.html` |
| Tuba | `exam/aerofone-tuba.html` |

#### Viori / Coarde

| Card | Link |
|---|---|
| Vioara | `exam/coarde-vioara.html` |
| Viola | `exam/coarde-viola.html` |
| Violoncel | `exam/coarde-violoncel.html` |
| Contrabas | `exam/coarde-contrabas.html` |

#### Dirijor de cor

| Card | Link |
|---|---|
| Soprane | `exam/dirijor-soprane.html` |
| Alt | `exam/dirijor-alt.html` |
| Tenor | `exam/dirijor-tenor.html` |
| Bas | `exam/dirijor-bas.html` |

### Individual Exam Form Behavior

All instrument pages use `exam-page.js` with page-specific config from `exam-config.js`.

| UI element | Behavior |
|---|---|
| Student info | Collects first name and last name |
| Course/instrument | Pre-filled disabled fields from page config |
| Group/session | Required select; ORNI has session-style groups, Dirijor has session/group mapping, others use standard groups |
| Exam assignment | Loads matching `examAssignments` for course/instrument/session and displays teacher instructions |
| Deadline | If assignment deadline expired, disables uploads and submit button |
| Performance upload | Required video/audio interpretation, accepts `.mp3`, `.mp4`, `.mov`, max 50MB |
| Scales upload | Required video/audio scales, accepts `.mp3`, `.mp4`, `.mov`, max 50MB |
| Submission | Uploads files to Storage, saves metadata to Firestore, shows success status/modal |

Current storage paths:

```txt
exams/{course}/{instrumentSlug}/{group}/performance/{timestamp}_{filename}
exams/{course}/{instrumentSlug}/{group}/scales/{timestamp}_{filename}
```

Firestore write:

```js
exams/{autoId}
```

Sample document:

```json
{
  "userId": "firebaseAuthUid-or-null",
  "email": "student@example.com",
  "firstName": "Ion",
  "lastName": "Popescu",
  "course": "ORNI",
  "courseLabel": "ORNI",
  "instrument": "Flaut",
  "instrumentSlug": "orni-flaut",
  "group": "Sesia 1-2",
  "examTitle": "Interpretare Flaut",
  "fileName": "interpretare.mp4",
  "fileURL": "https://firebasestorage.googleapis.com/...",
  "fileSize": 12345678,
  "fileType": "video/mp4",
  "filePath": "exams/ORNI/orni-flaut/Sesia_1-2/performance/...",
  "performanceFileURL": "https://firebasestorage.googleapis.com/...",
  "performanceFileName": "interpretare.mp4",
  "performanceFileSize": 12345678,
  "performanceFileType": "video/mp4",
  "scalesFileURL": "https://firebasestorage.googleapis.com/...",
  "scalesFileName": "game.mp4",
  "scalesFileSize": 12345678,
  "scalesFileType": "video/mp4",
  "scalesFilePath": "exams/ORNI/orni-flaut/Sesia_1-2/scales/...",
  "createdAt": "2026-06-05T10:00:00.000Z",
  "timestamp": "Date"
}
```

Recommended future storage path, especially for mobile:

```txt
exams/{course}/{instrument}/{studentIdOrSubmissionId}/performance/{filename}
exams/{course}/{instrument}/{studentIdOrSubmissionId}/theory/{filename}
```

Theory exam support also exists in the codebase through `theory_exams`, `theory_exam_submissions`, `exam/teorie-*.html` and `admin-theory-exams.js`.

## 7. News and Seminars Page (`/noutati`)

Source: `noutati.html`

### Purpose

Public page for course announcements and seminar/event listings. Visitors can register for seminars without logging in.

### Main UI Sections

| Section | Details |
|---|---|
| Navigation | Public nav links and admin link when authorized |
| Header | Page title and back link |
| Course announcements | Cards from `courseAnnouncements` and legacy `announcements` |
| Seminars/events | Cards from `seminars` |
| Seminar registration modal | Form shown after clicking seminar registration button |
| Footer | Links and contacts |

### Course Announcements

Read collections:

```js
courseAnnouncements
announcements // legacy fallback
```

Fields displayed:

| Field | Purpose |
|---|---|
| `course` | Badge/category |
| `date` | Course date |
| `location` | Location |
| `description` | Announcement text |
| `createdAt` | Sorting |

### Seminars

Read collection:

```js
seminars
```

Fields displayed:

| Field | Purpose |
|---|---|
| `title` | Seminar title |
| `type` | Course/category badge |
| `startDate` | Start date |
| `endDate` | End date |
| `location` | Location |
| `description` | Public summary |
| `link` | Optional external details link |
| `createdAt` | Sorting |

### Seminar Registration Form

Fields:

| Field | Required | Stored as |
|---|---:|---|
| First name | Yes | `firstName` |
| Last name | Yes | `lastName` |
| Email | Yes | `email` |
| Phone | No | `phone` or `null` |
| Notes | No | `notes` or `null` |

Write:

```js
seminarRegistrations/{autoId}
```

Sample document:

```json
{
  "seminarId": "seminarDocId",
  "seminarTitle": "Masterclass ORNI",
  "course": "ORNI",
  "firstName": "Maria",
  "lastName": "Ionescu",
  "email": "maria@example.com",
  "phone": "+37369123456",
  "notes": "Intrebare optionala",
  "createdAt": "serverTimestamp"
}
```

## 8. Gallery Page (`/galerie`)

Source: `galerie.html`

### Purpose

Public photo gallery. Photos are loaded from Firestore metadata and grouped automatically by course and year.

### Behavior

| Feature | Details |
|---|---|
| Albums | Built client-side by grouping `gallery` documents by `course` and `year` |
| Example albums | `ORNI 2025`, `Coarde 2025`, `Aerofone 2026` |
| Image source | Firestore document fields `imageURL`, `url` or `imageUrl` |
| Lightbox | Clicking a photo opens full-size view |
| Download | Lightbox has download button |
| Public read | Gallery collection and storage folder are publicly readable in current rules |

Current Firestore collection:

```js
gallery
```

Sample document:

```json
{
  "course": "ORNI",
  "year": 2025,
  "albumKey": "ORNI_2025",
  "folderPath": "gallery/ORNI/2025",
  "imageURL": "https://firebasestorage.googleapis.com/...",
  "storagePath": "gallery/ORNI/2025/1710000000000_photo.jpg",
  "fileName": "photo.jpg",
  "contentType": "image/jpeg",
  "fileSize": 1234567,
  "createdAt": "serverTimestamp",
  "uploadedAt": "serverTimestamp"
}
```

Recommended Storage path:

```txt
gallery/{course}/{year}/{filename}
```

This is already used by the admin gallery upload flow.

## 9. Login Page (`/login`)

Source: `login.html`

### Purpose

Authenticates students, teachers and admins using Firebase Authentication.

### UI and Auth Features

| Feature | Details |
|---|---|
| Email/password login | Uses `signInWithEmailAndPassword` |
| Remember me | UI checkbox exists; current implementation does not explicitly set Firebase persistence based on it |
| Password reset | Modal form uses `sendPasswordResetEmail` |
| Google login | Uses `signInWithPopup` and `GoogleAuthProvider` |
| Registration link | Points to `signup.html` |
| Redirect support | `?redirect=admin.html` returns user to requested page after login |
| User profile | Google sign-in calls `ensureUserProfile()` to create/update `users/{uid}` |

Firebase Authentication providers:

| Provider | Usage |
|---|---|
| Email/password | Login and signup |
| Google | Social login |

## 10. Admin Dashboard (`/admin`)

Sources: `admin.html`, `admin-gate.js`, `firebase-shared.js`, per-course admin pages.

### Access Protection

Admin access is checked by:

1. Firebase Auth signed-in user.
2. `requireAdminAccess()` in `firebase-shared.js`.
3. `userHasAdminAccess()` checks:
   - teacher email allowlist,
   - `users/{uid}.isAdmin`,
   - `users/{uid}.isTeacher`,
   - `role: "admin"` or `role: "teacher"`,
   - `roles` array containing `admin` or `teacher`.

If not authenticated, the user is redirected to:

```txt
login.html?redirect=admin.html
```

If authenticated but not authorized, the user is redirected to `index.html`.

### Teacher Category Panels

| Panel | Link | Purpose |
|---|---|---|
| ORNI | `admin-orni.html` | Course-specific admin area |
| Coarde | `admin-coarde.html` | Course-specific admin area |
| Aerofone | `admin-aerofone.html` | Course-specific admin area |
| Dirijor | `admin-dirijor.html` | Course-specific admin area |

Each course panel links to sub-sections such as registrations, exams, announcements, gallery, seminars and theory exams.

### Statistics

| Metric | Source |
|---|---|
| Total registrations | `registrations` |
| Total exams | `exams` |
| Seminar registrations | `seminarRegistrations` |

### Registrations Table

Read collection:

```js
registrations
```

Columns:

| Column | Field(s) |
|---|---|
| Name | `firstName`, `lastName` |
| Birth date | `birthDate` |
| Church | `churchName` or `church` |
| Pastor | `pastorName` |
| Pastor phone | `pastorPhone` |
| Membership status | `membershipStatus` inferred with helper |
| WhatsApp verification | Button generated from `pastorPhone` + `verificationToken` |
| Course | `courseType` or `course` |
| Instrument | `instrument`, `instrumentSlug` |
| Group | `studentGroup` or `group` |
| Previous courses | `hasPreviousCourse`, `previousCourseType`, `previousCourseLevel` |
| Registered date | `timestamp` or `createdAt` |
| Actions | Delete, group updates in some flows |

Actions:

| Action | Behavior |
|---|---|
| Filter by course | Tabs: all, ORNI, Coarde, Aerofone, Dirijor |
| Filter by instrument | Select generated from exam config |
| Search | Searches name, course, church, pastor, membership status |
| Export Excel/CSV | Creates UTF-8 CSV with semicolon separator |
| WhatsApp verification | Opens prepared pastor message and stores `whatsappMessageOpenedAt` where implemented |
| Delete | Admin-only deletion |

### Exams Table

Read collection:

```js
exams
```

Columns:

| Column | Field(s) |
|---|---|
| Name | `firstName`, `lastName` |
| Course | `course` or `courseType` |
| Instrument | `instrument` or label from `instrumentSlug` |
| Group | `group` |
| Exam title | `examTitle` |
| Uploaded file | `fileURL` |
| Video/audio interpretation | `performanceFileURL` |
| Submitted date | `timestamp` or `createdAt` |
| Actions | Delete; per-course pages also support review/grade fields |

Actions:

| Action | Behavior |
|---|---|
| Filter by course | Tabs |
| Filter by instrument | Select |
| Export Excel/CSV | Exports exam metadata and file links |
| Delete | Deletes Firestore exam metadata; file deletion may require future improvement |
| Review/grade | Implemented in `admin-course-exams.js` for course-specific exam pages |

### Seminar Registrations Table

Read collection:

```js
seminarRegistrations
```

Columns: name, email, phone, seminar, notes, registered date, actions.

### Seminar Management

Write/read collection:

```js
seminars
```

Admin form fields:

| Field | Stored as |
|---|---|
| Title | `title` |
| Type | `type` |
| Start date | `startDate` |
| End date | `endDate` |
| Location | `location` |
| Description | `description` |
| Optional link | `link` |
| Created date | `createdAt` |

### Course Announcements Management

Write/read collection:

```js
courseAnnouncements
```

Admin form fields:

| Field | Stored as |
|---|---|
| Course type | `course` |
| Date | `date` |
| Location | `location` |
| Description | `description` |
| Created date | `createdAt` |

### Gallery Management

Write/read collection:

```js
gallery
```

Storage:

```txt
gallery/{course}/{year}/{filename}
```

Admin features:

| Feature | Details |
|---|---|
| Upload photos | Multiple image upload |
| Folder upload | Uses browser `webkitdirectory` folder input |
| Course/year selection | Required before upload |
| File validation | JPG, JPEG, PNG, WEBP; max 10MB each |
| Upload progress | Shows total files/bytes and current file |
| Metadata write | Adds one `gallery` document per uploaded image |
| Summary table | Groups uploaded photos by course/year |
| Delete group | Deletes Firestore docs and attempts Storage object deletion |

## 11. Firebase Architecture

### Main Firestore Collections

| Collection | Purpose | Written by | Read by |
|---|---|---|---|
| `registrations` | Student course registrations | `/register` | Admin dashboard, profile/user-specific reads |
| `membershipVerifications` | Pastor verification tokens/status | `/register`, `/verify-membership` | `/verify-membership`, admin |
| `exams` | Exam submission metadata | Exam pages | Admin dashboard, user-specific reads |
| `examAssignments` | Teacher exam instructions/deadlines | Admin assignment pages | Exam pages |
| `seminars` | Public seminar/event records | Admin dashboard/pages | `/noutati`, admin |
| `seminarRegistrations` | Public seminar registrations | `/noutati` modal | Admin |
| `courseAnnouncements` | Public course announcements | Admin | `/noutati`, admin |
| `announcements` | Legacy public announcements | Legacy/admin | `/noutati` fallback |
| `gallery` | Gallery image metadata | Admin gallery upload | `/galerie`, admin |
| `users` | Auth user profiles and roles | Login/signup/shared helper | Auth/profile/admin checks |
| `presence` | Online presence tracking | Public/auth pages | Authenticated users/admin |
| `studentDirectory` | Admin-managed student directory | Admin student tools | Admin only |
| `theory_exams` | Teacher-uploaded theory exam files | Theory admin pages | Theory exam pages/public read |
| `theory_exam_submissions` | Theory exam submissions | Theory exam pages | Admin |
| `courseMaterials` | Course materials | Admin materials pages | Materials pages/public read |
| `examFiles` | Additional exam files, if used | Admin | Public read per rules |

### Recommended Canonical Schemas

#### `registrations`

See sample in Registration section. Keep `courseType`, `instrumentSlug`, `studentGroup`, `membershipStatus`, `verificationToken`, `createdAt`, `timestamp`.

#### `exams`

See sample in Exam section. Recommended future additions:

```json
{
  "status": "submitted",
  "reviewed": false,
  "grade": "",
  "teacherNote": "",
  "reviewedAt": null,
  "updatedAt": "serverTimestamp"
}
```

#### `seminars`

```json
{
  "title": "Seminar de teorie muzicala",
  "type": "ORNI",
  "startDate": "Timestamp or Date",
  "endDate": "Timestamp or Date",
  "location": "Sangerei Noi",
  "description": "Descriere publica",
  "link": "https://example.com",
  "createdAt": "serverTimestamp"
}
```

#### `courseAnnouncements`

```json
{
  "course": "Coarde",
  "date": "Timestamp or Date",
  "location": "Sangerei Noi",
  "description": "Anunt pentru studenti",
  "createdAt": "serverTimestamp"
}
```

#### `gallery`

See sample in Gallery section.

#### `users`

```json
{
  "uid": "firebaseAuthUid",
  "name": "Teacher Name",
  "firstName": "",
  "lastName": "",
  "email": "teacher@example.com",
  "photoURL": "https://...",
  "provider": "google.com",
  "role": "teacher",
  "roles": ["teacher"],
  "isAdmin": false,
  "isTeacher": true,
  "createdAt": "serverTimestamp",
  "updatedAt": "serverTimestamp"
}
```

## 12. Firebase Storage Architecture

| Folder | File types | Upload source | Read permissions | Write permissions |
|---|---|---|---|---|
| `exams/{course}/{instrumentSlug}/{group}/performance/` | MP3, MP4, MOV | Exam pages | Current rules public read; recommended admin/private read | Current rules public write; recommended public create only with validation |
| `exams/{course}/{instrumentSlug}/{group}/scales/` | MP3, MP4, MOV | Exam pages | Current rules public read; recommended admin/private read | Current rules public write; recommended public create only with validation |
| `gallery/{course}/{year}/` | JPG, JPEG, PNG, WEBP | Admin gallery upload | Public read | Admin write |
| `theory_exams/{course}/{session}/{group}/` | PDF/docs/images as uploaded | Admin theory pages | Public read | Admin write |
| `theory_submissions/{...}` | Student theory files | Theory submission pages | Current rules public read/write; recommended admin/private read | Student/public create with validation |
| `course_materials/{course}/{instrument}/{session}/{category}/` | Course files | Admin materials pages | Public read | Admin write |
| `profiles/{uid}/` | Profile images | Profile/user pages | Authenticated read | Authenticated write |
| `seminarFiles/` | Optional future seminar assets | Not currently a core path | Public or authenticated read depending content | Admin write |

Recommended future exam storage structure:

```txt
exams/{course}/{instrument}/{submissionId}/performance/{filename}
exams/{course}/{instrument}/{submissionId}/scales/{filename}
exams/{course}/{instrument}/{submissionId}/theory/{filename}
```

This makes deletion, permissions and mobile synchronization easier.

## 13. Authentication and Access Control

### Current Auth System

| Capability | Implementation |
|---|---|
| Login | Firebase Auth email/password |
| Signup | `signup.html` with Firebase Auth account creation |
| Google login | Firebase Auth Google popup |
| Password reset | Firebase Auth reset email |
| User profile | `users/{uid}` via `ensureUserProfile()` |
| Admin gate | `admin-gate.js` + `requireAdminAccess()` |
| Teacher allowlist | Hard-coded email array in `firebase-shared.js` and rules |
| Roles | `isAdmin`, `isTeacher`, `role`, `roles` |

### Recommended Future Role System

Use custom claims and/or `users/{uid}.roles`:

| Role | Access |
|---|---|
| `admin` | Full dashboard, all courses, all writes/deletes |
| `teacher_orni` | ORNI registrations, exams, seminars, gallery and announcements |
| `teacher_coarde` | Coarde registrations, exams, seminars, gallery and announcements |
| `teacher_aerofone` | Aerofone registrations, exams, seminars, gallery and announcements |
| `teacher_dirijor` | Dirijor registrations, exams, seminars, gallery and announcements |
| `student` | Own profile, own registrations/exams if authenticated |

Recommended role fields:

```json
{
  "roles": ["teacher_orni"],
  "courseAccess": ["ORNI"],
  "isAdmin": false,
  "isTeacher": true
}
```

## 14. Security Rules

### Current Rule Intent

Current Firestore rules broadly follow this model:

| Data | Current intent |
|---|---|
| Registrations | Public create, admin read/update/delete, student can read own |
| Exams | Public create, admin read/update/delete, student can read own |
| Seminars | Public read, admin write |
| Seminar registrations | Public create, admin read/update/delete |
| Course announcements | Public read, admin write |
| Gallery metadata | Public read, admin write |
| Membership verifications | Public create/get, no public list, restricted status update |
| Users | User can read/write own profile, admin can manage |

Current Storage rules:

| Folder | Current rule |
|---|---|
| `gallery/**` | Public read, admin write |
| `exams/**` | Public read/write |
| `theory_exams/**` | Public read, admin write |
| `theory_submissions/**` | Public read/write |
| `course_materials/**` | Public read, admin write |

### Recommended Future Firestore Rules

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }

    function userDoc() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    function hasRole(role) {
      return signedIn() &&
        (userDoc().role == role ||
         userDoc().roles.hasAny([role]) ||
         request.auth.token[role] == true);
    }

    function isAdmin() {
      return hasRole('admin') || hasRole('teacher');
    }

    match /registrations/{id} {
      allow create: if true;
      allow read: if isAdmin() ||
        (signedIn() && (resource.data.userId == request.auth.uid ||
                        resource.data.email == request.auth.token.email));
      allow update, delete: if isAdmin();
    }

    match /exams/{id} {
      allow create: if true;
      allow read: if isAdmin() ||
        (signedIn() && (resource.data.userId == request.auth.uid ||
                        resource.data.email == request.auth.token.email));
      allow update, delete: if isAdmin();
    }

    match /seminars/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /seminarRegistrations/{id} {
      allow create: if true;
      allow read, update, delete: if isAdmin();
    }

    match /courseAnnouncements/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /gallery/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

### Recommended Future Storage Rules

```js
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    function signedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return signedIn() &&
        (request.auth.token.admin == true || request.auth.token.teacher == true);
    }

    match /gallery/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /exams/{allPaths=**} {
      allow create: if request.resource.size < 60 * 1024 * 1024;
      allow read, update, delete: if isAdmin();
    }

    match /course_materials/{allPaths=**} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

Important security recommendation: exam files should not remain publicly readable in a production system because they contain student submissions.

## 15. Mobile App Readiness

The platform is ready to share its backend with a future mobile app. Recommended framework: Flutter for iOS and Android.

### Backend Reuse

The mobile app should use:

| Backend piece | Reuse strategy |
|---|---|
| Firebase project | Same project: `mho-music-academy` |
| Authentication | Same Firebase Auth providers |
| Firestore | Same collections and document schemas |
| Storage | Same folders and naming rules |
| Roles | Same `users` profile and future custom claims |
| Membership verification | Same token documents and verification page or a mobile deep link |

### Mobile Screen Mapping

| Website page | Flutter screen |
|---|---|
| `/` | `HomeScreen` |
| `/register` | `RegisterScreen` |
| `/exam` | `ExamSelectionScreen` |
| `exam/*.html` | `ExamUploadScreen` |
| `/noutati` | `NewsScreen` |
| `/galerie` | `GalleryScreen` |
| `/login` | `LoginScreen` |
| `/admin` | `AdminDashboardScreen` |
| `/verify-membership.html` | `MembershipVerificationScreen` or web deep link |
| `profile.html` | `ProfileScreen` |

### Suggested Flutter Modules

| Module | Responsibility |
|---|---|
| `auth/` | Login, signup, password reset, Google sign-in |
| `registrations/` | Course registration form and validation |
| `exams/` | Exam catalog, assignment/deadline loading, media upload |
| `news/` | Announcements, seminars, seminar registration |
| `gallery/` | Album grouping, photo grid, lightbox/download |
| `admin/` | Admin stats, tables, management forms |
| `shared/` | Firebase config, roles, validators, course/instrument catalog |

### Mobile-Specific Recommendations

| Area | Recommendation |
|---|---|
| Media upload | Compress video/audio before upload |
| Offline support | Cache announcements, seminars, gallery metadata and draft forms |
| Push notifications | Firebase Cloud Messaging for seminar/course/exam reminders |
| Deep links | Support `mho://verify-membership?token=...` and web fallback |
| Background upload | Use resumable uploads and user-visible progress |
| Admin tables | Replace wide tables with filterable cards and detail screens |

## 16. Future Improvements

| Improvement | Value |
|---|---|
| Native mobile app | Better student/admin experience on phones |
| Push notifications | Remind students about seminars, deadlines and verification |
| Better teacher role management | Replace hard-coded email allowlist with roles/custom claims |
| CSV/Excel export improvements | Generate true `.xlsx`, include filters/date ranges, preserve Unicode cleanly |
| Exam grading system | Add grade rubric, teacher comments, pass/fail status and student feedback |
| Student profiles | Let students view registrations, exams and statuses |
| Attendance tracking | Track course/seminar attendance per student/session |
| Automatic WhatsApp/email notifications | Send registration confirmations and pastor verification automatically |
| Offline support | Allow draft registrations/exam metadata offline and sync later |
| Improved media compression | Compress video/audio/images before upload to reduce Storage cost |
| Private exam media | Restrict exam file reads to admins/teachers and the submitting student |
| Cloud Functions | Move sensitive workflows, role assignment and notification sending server-side |
| Data cleanup tools | Delete Storage files when Firestore metadata is deleted |
| Unified status model | Normalize membership status as `pending`, `confirmed`, `rejected`, `not_member` |
| Audit logs | Store admin actions for deletion, grading, role changes and message sending |

## 17. Rebuild Checklist

To rebuild the same platform or create a mobile app, preserve these core contracts:

1. Keep Firebase project/config or migrate data intentionally.
2. Preserve Firestore collections: `registrations`, `exams`, `seminars`, `seminarRegistrations`, `courseAnnouncements`, `gallery`, `users`, `membershipVerifications`.
3. Preserve Storage folder conventions, especially `gallery/{course}/{year}/` and exam upload folders.
4. Preserve course catalog: ORNI, Coarde, Aerofone, Dirijor.
5. Preserve instrument/voice catalog from `/exam`.
6. Preserve age validation: minimum 13 years.
7. Preserve Dirijor session/group mapping.
8. Preserve pastor WhatsApp verification token flow.
9. Preserve admin-only read access to sensitive registrations and exams.
10. Preserve public read access for seminars, announcements and gallery.
