# BIT Mesra Placement Portal — MVP

A responsive React + TypeScript + Firebase starter for invite-only placement tracking.

## Included
- Email/password sign-in and invitation-only account creation
- Three roles: `admin`, `coordinator`, `viewer`
- Live Firestore listeners for students, offers, companies and activity
- Student directory and multiple offers per student
- On-campus / off-campus, internship / 6-month internship / FTE / PPO fields
- CTC, base, variable, stipend, location, joining date and offer status
- Dashboard with unique placed-student counts and branch-wise statistics
- Company directory and company-wise offer counts
- Activity history
- Excel export (Students, Offers, Companies, Activity)

## 1. Create Firebase project
1. Go to https://console.firebase.google.com/ and create a project.
2. Add a Web App and copy its config.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. Create a **Cloud Firestore** database.
5. Copy `.env.example` to `.env` and fill in the Web App config values.

## 2. Publish Firestore security rules
In Firebase Console → Firestore Database → Rules, paste the contents of `firestore.rules` and publish.

The rules restrict reads to active accounts, writes to admins/coordinators, and invitation management to admins. Viewer accounts are read-only.

## 3. Bootstrap the first admin
The first admin must be created once by the project owner:
1. In Firebase Console → Authentication → Users, click **Add user** and create the first admin email/password.
2. Copy that user's UID.
3. In Firestore, create a document in collection `users` with document ID equal to that UID and fields:
   - `email`: the same email, lowercase string
   - `displayName`: admin's display name
   - `role`: `admin`
   - `active`: `true`
4. Sign in through the portal.
5. Use **Invite team members** to create invitations for coordinators and viewers.

This one-time bootstrap is deliberately manual so no public user can grant themselves admin access.

## 4. Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## 5. Deploy
Build with `npm run build`, then deploy the `dist` directory to Firebase Hosting, Vercel or another static host. Configure the same `VITE_FIREBASE_*` environment variables in the hosting provider.

## Invitation flow
The admin creates an invitation by email and role. The invited person opens the portal, chooses **Accept invitation**, and registers with that exact email. An invitation can be used once. Share the portal URL yourself; the MVP does not send invitation emails.

## Data model
- `users/{uid}` — profile, role, active flag
- `invites/{email}` — one-time invited email and assigned role
- `students/{autoId}` — student profile
- `offers/{autoId}` — one opportunity/offer record; a student can have many
- `companies/{autoId}` — company directory
- `activity/{autoId}` — append-only audit events

## Important before production
- This is an MVP starter, not a deployed live portal. Firebase project credentials and hosting access were not provided.
- Review Firestore rules with your institution's IT/security team before real student data is entered.
- Restrict access to approved institutional accounts, use strong passwords/MFA where available, and define data retention and consent policies.
- The current UI allows admins to invite users and coordinators to edit operational records. Admin-only deletion controls are shown in the UI.
- For a production rollout, add server-side invitation email delivery, stronger audit enforcement via Cloud Functions, pagination, duplicate student-ID validation, CSV import, backups, and institutional SSO if available.
