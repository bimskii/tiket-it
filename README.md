# IT Ticketing System

An internal IT helpdesk ticketing application built with Next.js 16 (App Router) + TypeScript + Tailwind v4 + Supabase (Postgres, Auth, Storage) + Vercel.

Roles: **Employee** (`user`) and **Admin/Technician** (`admin`, single combined role).

## Running Locally

1. Run `npm install`.
2. Run `cp .env.example .env.local` and populate the two values from Supabase (see below).
3. Configure Supabase (next section), then run `npm run dev` and open http://localhost:3000.

## Setting Up Supabase

1. Create a new project at supabase.com.
2. **Project Settings > API Keys**: Copy the *Project URL* and *Publishable key* (`sb_publishable_...`) into `.env.local`. The service-role/secret key is **not used** by this application.
3. **SQL Editor**: Execute the contents of `supabase/migrations/0001_init.sql`, followed by `0002_storage.sql` (or run `supabase db push` if using the CLI).
4. **Authentication > Sign In / Providers**: Disable *Allow new users to sign up*. **Required:** Without this setting, anyone who knows the project URL can register via the API.
5. **Authentication > Users > Add user**: Create employee/admin accounts (ensure *Auto Confirm User* is checked). User profiles are automatically generated with the `user` role.
6. **First Admin**: Open `supabase/snippets/buat_admin_pertama.sql`, replace the placeholder email, and execute it manually in the SQL Editor. Afterward, admins can manage other user roles via the **Users** (`Pengguna`) menu.

## Deploying to Vercel

1. Push the repository to GitHub, then click *Add New Project* in Vercel and import the repository (the framework is detected automatically).
2. Configure Environment Variables: Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (matching the values in `.env.local`).
3. Deploy. In Supabase under **Authentication > URL Configuration**, set the Site URL to your Vercel domain.

## Key Structure

* `supabase/migrations/` — Schema, indexes, triggers, RLS policies, storage buckets, and storage policies
* `src/proxy.ts` + `src/lib/supabase/` — Session refreshing (Next.js 16 `proxy`, `getClaims()`)
* `src/lib/auth.ts` — Current user retrieval, `requireUser`/`requireAdmin` guards
* `src/app/(app)/tiket|antrean|kategori|pengguna` — Application pages and server actions
* `src/lib/validation.ts` — Zod validation schemas for all inputs

## Security Model

* Row Level Security (RLS) is enabled on all tables; column-level privileges are restricted (employees cannot modify ticket status/assignment or change user roles).
* Role verification is also enforced on every admin page and server action; the UI is not relied upon for access control.
* Attachments: Stored in a private bucket, max 5 MB per file, restricted to PNG/JPG/WEBP/PDF/TXT formats, path enforced as `<ticket_id>/<uuid>.<ext>`, and downloaded via 10-minute signed URLs.

## MVP Limitations

* Employees cannot edit or close their own tickets; only admins can update ticket statuses.
* Categories are deactivated rather than deleted. Users cannot be deleted from the application (as their tickets remain linked).
* Attachments cannot be deleted from the application; file count limits apply per upload batch rather than per ticket.
* Lists are capped at 100 rows without pagination; search functionality and email notifications are not yet implemented.
